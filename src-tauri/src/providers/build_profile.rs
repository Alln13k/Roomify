//! Lecture locale bornée. Aucun chemin, réglage ou contenu TOML arbitraire ne traverse l’IPC.
use serde::{Deserialize, Serialize};
use std::{collections::BTreeMap, fs, io::Read, path::Path};

#[derive(Deserialize, Default)]
struct Config {
    windows: Option<Windows>,
    #[serde(default)]
    projects: BTreeMap<String, Project>,
}
#[derive(Deserialize)]
struct Windows {
    sandbox: Option<String>,
}
#[derive(Deserialize)]
struct Project {
    trust_level: Option<String>,
}

#[derive(Clone, Copy, Debug, Serialize, PartialEq)]
pub struct Profile {
    pub trust: &'static str,
    pub source: &'static str,
    pub sandbox: &'static str,
    pub config: &'static str,
}
impl Default for Profile {
    fn default() -> Self {
        Self {
            trust: "inconnu",
            source: "indisponible",
            sandbox: "indisponible",
            config: "illisible ou non sûr",
        }
    }
}

fn project_key(p: &Path) -> String {
    let key = dunce::simplified(p).to_string_lossy();
    if cfg!(windows) {
        key.to_ascii_lowercase()
    } else {
        key.into_owned()
    }
}

fn inspect(cfg: Config, cwd: &Path, exists: bool) -> Profile {
    let mut entry = None;
    for dir in cwd.ancestors() {
        if dir != cwd && fs::symlink_metadata(dir.join(".git")).is_err() {
            continue;
        }
        let key = project_key(dir);
        let matched = cfg.projects.get(&key).or_else(|| {
            cfg.projects
                .iter()
                .find(|(k, _)| project_key(Path::new(k)) == key)
                .map(|(_, v)| v)
        });
        if let Some(p) = matched {
            entry = Some((p, if dir == cwd { "dossier" } else { "racine Git" }));
            break;
        }
        if fs::symlink_metadata(dir.join(".git")).is_ok() {
            break;
        }
    }
    Profile {
        trust: match entry.and_then(|(p, _)| p.trust_level.as_deref()) {
            Some("trusted") => "oui",
            Some("untrusted") => "non",
            _ => "inconnu",
        },
        source: entry.map(|(_, s)| s).unwrap_or("aucune entrée locale"),
        sandbox: match cfg.windows.and_then(|v| v.sandbox).as_deref() {
            Some("mxc") => "mxc",
            Some("elevated") => "elevated",
            Some("unelevated") => "unelevated",
            None => "absent",
            _ => "inconnu",
        },
        config: if exists { "présent" } else { "absent" },
    }
}
#[cfg(windows)]
fn unique(file: &fs::File) -> bool {
    use std::os::windows::io::AsRawHandle;
    use windows_sys::Win32::Storage::FileSystem::{
        GetFileInformationByHandle, BY_HANDLE_FILE_INFORMATION,
    };
    let mut info = std::mem::MaybeUninit::<BY_HANDLE_FILE_INFORMATION>::uninit();
    // SAFETY: the live file owns the handle, and success initializes the output.
    unsafe {
        if GetFileInformationByHandle(file.as_raw_handle(), info.as_mut_ptr()) == 0 {
            return false;
        }
        let info = info.assume_init();
        info.nNumberOfLinks == 1 && info.dwFileAttributes & 0x400 == 0
    }
}
#[cfg(unix)]
fn unique(file: &fs::File) -> bool {
    use std::os::unix::fs::MetadataExt;
    file.metadata().is_ok_and(|m| m.nlink() == 1)
}

fn open_config(path: &Path) -> Option<fs::File> {
    let mut opts = fs::OpenOptions::new();
    opts.read(true);
    #[cfg(windows)]
    {
        use std::os::windows::fs::OpenOptionsExt;
        opts.share_mode(1).custom_flags(0x00200000); // OPEN_REPARSE_POINT
    }
    opts.open(path).ok()
}
fn read(home: &Path, cwd: &Path, open: impl FnOnce(&Path) -> Option<fs::File>) -> Option<Profile> {
    crate::environment::validate_component(home).ok()?;
    let path = home.join("config.toml");
    let meta = match fs::symlink_metadata(&path) {
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
            return Some(inspect(Config::default(), cwd, false))
        }
        other => other.ok()?,
    };
    if !meta.is_file() {
        return None;
    }
    let file = open(&path)?;
    if !unique(&file) {
        return None;
    }
    const MAX: u64 = 1024 * 1024;
    let mut raw = String::new();
    file.take(MAX + 1).read_to_string(&mut raw).ok()?;
    if raw.len() as u64 > MAX {
        return None;
    }
    let cfg: Config = toml::from_str(&raw).ok()?;
    Some(inspect(cfg, cwd, true))
}

pub fn profile(home: &Path, cwd: &Path) -> Profile {
    read(home, cwd, open_config).unwrap_or_default()
}

#[derive(Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum Action {
    Inspect,
    Probe,
    Trust,
    Mxc,
}
impl Action {
    pub fn edit(self, profile: Profile, cwd: &Path) -> Option<(String, &'static str)> {
        match self {
            Self::Trust
                if profile.source == "aucune entrée locale" && profile.trust == "inconnu" =>
            {
                let quoted = serde_json::to_string(&project_key(cwd)).ok()?;
                Some((format!("projects.{quoted}.trust_level"), "trusted"))
            }
            Self::Mxc if profile.sandbox == "absent" => Some(("windows.sandbox".into(), "mxc")),
            _ => None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn scoped_config_and_explicit_edits() {
        let t = tempfile::tempdir().unwrap();
        let cwd = t.path().join("Test.Équipe");
        fs::create_dir(&cwd).unwrap();
        let config = t.path().join("config.toml");
        // A poisoned sibling must never be opened. No directory enumeration or fallback.
        fs::create_dir(t.path().join("auth.json")).unwrap();
        let empty = profile(t.path(), &cwd);
        assert_eq!(
            (empty.trust, empty.sandbox, empty.config),
            ("inconnu", "absent", "absent")
        );
        assert!(!config.exists());
        assert!(Action::Inspect.edit(empty, &cwd).is_none());
        assert!(Action::Probe.edit(empty, &cwd).is_none());
        assert_eq!(Action::Mxc.edit(empty, &cwd).unwrap().0, "windows.sandbox");
        let key = serde_json::to_string(&project_key(&cwd)).unwrap();
        assert_eq!(
            Action::Trust.edit(empty, &cwd).unwrap().0,
            format!("projects.{key}.trust_level")
        );
        for (level, trust) in [("trusted", "oui"), ("untrusted", "non")] {
            for mode in ["mxc", "elevated", "unelevated"] {
                let text=format!("ignored='PRIVATE'\n[projects.{key}]\ntrust_level='{level}'\n[windows]\nsandbox='{mode}'");
                fs::write(&config, &text).unwrap();
                let p = profile(t.path(), &cwd);
                assert_eq!((p.trust, p.sandbox), (trust, mode));
                assert!(Action::Trust.edit(p, &cwd).is_none());
                assert!(Action::Mxc.edit(p, &cwd).is_none());
                assert!(!serde_json::to_string(&p).unwrap().contains("PRIVATE"));
                assert_eq!(fs::read_to_string(&config).unwrap(), text);
            }
        }
    }
    #[test]
    fn reads_only_config_and_prefers_folder_over_repository() {
        let t = tempfile::tempdir().unwrap();
        let home = t.path().join("account");
        let project = t.path().join("project");
        let cwd = project.join("child");
        fs::create_dir(&home).unwrap();
        fs::create_dir_all(&cwd).unwrap();
        fs::create_dir(project.join(".git")).unwrap();
        let parent = serde_json::to_string(&project_key(&project)).unwrap();
        let child = serde_json::to_string(&project_key(&cwd)).unwrap();
        let config = home.join("config.toml");
        let root = format!("[projects.{parent}]\ntrust_level='trusted'\n");
        fs::write(&config, &root).unwrap();
        let mut paths = Vec::new();
        let p = read(&home, &cwd, |path| {
            paths.push(path.to_owned());
            assert_eq!(path, config);
            open_config(path)
        })
        .unwrap();
        assert_eq!(paths.as_slice(), std::slice::from_ref(&config));
        assert_eq!((p.trust, p.source), ("oui", "racine Git"));
        fs::write(
            &config,
            format!("{root}[projects.{child}]\ntrust_level='untrusted'"),
        )
        .unwrap();
        assert_eq!(profile(&home, &cwd).trust, "non");
    }
    #[test]
    fn no_link_or_malformed_config() {
        let t = tempfile::tempdir().unwrap();
        let config = t.path().join("config.toml");
        let sentinel = t.path().join("auth.json");
        fs::write(&sentinel, "[windows]\nsandbox='mxc'").unwrap();
        fs::hard_link(&sentinel, &config).unwrap();
        assert_eq!(profile(t.path(), t.path()), Profile::default());
        fs::remove_file(&config).unwrap();
        #[cfg(unix)]
        {
            std::os::unix::fs::symlink(&sentinel, &config).unwrap();
            assert_eq!(profile(t.path(), t.path()), Profile::default());
            fs::remove_file(&config).unwrap();
        }
        fs::write(&config, "[broken").unwrap();
        let p = profile(t.path(), t.path());
        assert_eq!(p, Profile::default());
        assert!(Action::Mxc.edit(p, t.path()).is_none());
    }
}
