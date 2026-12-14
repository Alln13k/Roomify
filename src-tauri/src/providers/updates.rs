//! Each integrated provider opts in explicitly. Never accept a command, package or URL via IPC.
use semver::Version;
use serde::{Deserialize, Serialize};
use std::path::Path;
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub enum Policy {
    Notify,
    #[default]
    Auto,
    Never,
}
#[derive(Clone, Copy, Debug, Serialize, PartialEq)]
pub enum Method {
    Npm,
    Standalone,
    Manual,
}
pub struct Channel {
    pub release: &'static str,
    pub asset: &'static str,
    pub tested: &'static str,
    pub minimum: &'static str,
    pub identify: fn(&Path, &Path) -> Method,
}
pub fn channel(provider: &str) -> Option<Channel> {
    match provider {
        "openai.codex" => Some(Channel {
            release: "https://api.github.com/repos/openai/codex/releases/latest",
            asset: "codex-x86_64-pc-windows-msvc.exe",
            tested: "0.177.4",
            minimum: "0.173.0",
            identify: codex,
        }),
        _ => None,
    }
}
fn codex(exe: &Path, prefix: &Path) -> Method {
    let package = prefix.join("node_modules/@openai");
    for sub in [
        "codex/node_modules/@openai/codex-win32-x64",
        "codex-win32-x64",
        "codex",
    ] {
        for folder in ["bin", "codex"] {
            if exe
                == package
                    .join(sub)
                    .join("vendor/x86_64-pc-windows-msvc")
                    .join(folder)
                    .join("codex.exe")
            {
                return Method::Npm;
            }
        }
    }
    if exe
        .to_string_lossy()
        .replace('\\', "/")
        .contains("/.codex/packages/standalone/")
    {
        Method::Standalone
    } else {
        Method::Manual
    }
}
pub fn stable(v: &str) -> Option<Version> {
    Version::parse(v)
        .ok()
        .filter(|v| v.pre.is_empty() && v.build.is_empty())
}
// Exclusion préventive de l'installation automatique suite au signalement RC1.
// Ne bloque pas un outil déjà approuvé ni un ancien compte.
pub const EXCLUDED: &[&str] = &["0.177.3"];

/// Only return an activatable candidate after the isolated install and probe.
/// Dropping the staging directory rolls back all uncommitted changes.
pub async fn stage<T, F, Fut>(
    root: &Path,
    unlocked: bool,
    install_and_probe: F,
) -> Result<(tempfile::TempDir, T), String>
where
    F: FnOnce(std::path::PathBuf) -> Fut,
    Fut: std::future::Future<Output = Result<T, String>>,
{
    if !unlocked {
        return Err("Binaire verrouillé ou inaccessible. Mise à jour reportée.".into());
    }
    let dir = tempfile::Builder::new()
        .prefix("cli-")
        .tempdir_in(root)
        .map_err(|_| "Impossible de créer le dossier de préparation.")?;
    let candidate = install_and_probe(dir.path().to_owned()).await?;
    Ok((dir, candidate))
}
pub fn eligible(
    policy: Policy,
    manual: bool,
    busy: bool,
    installed: &Version,
    latest: &Version,
) -> bool {
    !busy
        && (manual || policy == Policy::Auto)
        && latest > installed
        && latest.pre.is_empty()
        && latest.build.is_empty()
        && !EXCLUDED.contains(&latest.to_string().as_str())
}
pub fn compatible(expected: &Version, actual: &str, connected: bool, models: usize) -> bool {
    stable(actual).as_ref() == Some(expected) && connected && models > 0
}
#[test]
fn fake_tools_and_policies() {
    let channel = channel("openai.codex").unwrap();
    let p = Path::new("root/npm");
    assert_eq!((channel.identify)(&p.join("node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe"),p),Method::Npm);
    assert_eq!(
        (channel.identify)(Path::new("elsewhere/codex.exe"), p),
        Method::Manual
    );
    assert_eq!(
        (channel.identify)(
            Path::new("profile/.codex/packages/standalone/releases/b/bin/codex.exe"),
            p
        ),
        Method::Standalone
    );
    let old = stable("0.173.0").unwrap();
    let next = stable("0.177.4").unwrap();
    assert!(stable("0.178.0-rc.1").is_none());
    for policy in [Policy::Auto, Policy::Never, Policy::Notify] {
        assert_eq!(
            serde_json::from_str::<Policy>(&serde_json::to_string(&policy).unwrap()).unwrap(),
            policy
        );
        assert!(!eligible(policy, true, true, &old, &next));
        assert_eq!(
            eligible(policy, false, false, &old, &next),
            policy == Policy::Auto
        );
        assert!(!eligible(policy, true, false, &next, &old));
    }
    assert!(!compatible(&next, "0.177.4", true, 0));
    assert!(!compatible(&next, "0.177.4", false, 1));
    assert!(compatible(&next, "0.177.4", true, 1));
}

#[tokio::test]
async fn isolated_fake_channel_and_installer() {
    let root = tempfile::tempdir().unwrap();
    let old = root.path().join("old");
    std::fs::write(&old, "0.173.0").unwrap();
    for failure in ["network", "digest", "sandbox", "lock", ""] {
        let result = stage(root.path(), failure != "lock", |path| async move {
            assert_ne!(failure, "lock");
            if failure == "network" {
                return Err("network".to_owned());
            }
            let file = path.join("codex.exe");
            std::fs::write(&file, b"candidate").unwrap();
            use sha2::{Digest, Sha256};
            let expected = Sha256::digest(if failure == "digest" {
                "modified"
            } else {
                "candidate"
            });
            if Sha256::digest(std::fs::read(&file).unwrap()) != expected {
                return Err("digest".to_owned());
            }
            if !compatible(
                &stable("0.177.4").unwrap(),
                "0.177.4",
                failure != "sandbox",
                1,
            ) {
                return Err("sandbox".to_owned());
            }
            Ok(file)
        })
        .await;
        assert_eq!(std::fs::read_to_string(&old).unwrap(), "0.173.0");
        if failure.is_empty() {
            let (_dir, active) = result.unwrap();
            assert_eq!(std::fs::read(active).unwrap(), b"candidate")
        } else {
            assert!(result.is_err());
            assert_eq!(std::fs::read_dir(root.path()).unwrap().count(), 1);
        }
    }
    assert_eq!(Policy::default(), Policy::Auto);
    for tag in ["0.178.0-alpha.1", "0.178.0-beta.2", "0.177.3", "0.173.0"] {
        assert!(!eligible(
            Policy::Auto,
            false,
            false,
            &stable("0.173.0").unwrap(),
            &Version::parse(tag).unwrap()
        ))
    }
}
