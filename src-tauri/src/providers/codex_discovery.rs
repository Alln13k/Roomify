//! Recherche de fichiers uniquement. Aucun fichier trouvé n'est exécuté sans accord.
use serde::Serialize;
use std::{
    collections::BTreeSet,
    path::{Path, PathBuf},
};

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Candidate {
    pub id: String,
    pub path: String,
}
#[derive(Clone, Debug)]
pub struct Discovered {
    pub public: Candidate,
    pub executable: PathBuf,
}

pub fn standalone(profile: &Path) -> Vec<PathBuf> {
    if !profile.is_absolute() || is_network_path(profile) {
        return vec![];
    }
    let base = profile.join(".codex/packages/standalone");
    let mut dirs = vec![
        profile.join(".local/bin"),
        profile.join(".codex/bin"),
        base.join("current/bin"),
        base.join("bin"),
    ];
    if let Ok(entries) = std::fs::read_dir(base.join("releases")) {
        for entry in entries.flatten().take(128) {
            if entry.file_type().is_ok_and(|t| t.is_dir()) {
                dirs.push(entry.path().join("bin"));
            }
        }
    }
    dirs
}
pub fn discover(directories: &[PathBuf]) -> Vec<Discovered> {
    let mut seen = BTreeSet::new();
    let mut result = Vec::new();
    for directory in directories {
        if !directory.is_absolute() || is_network_path(directory) {
            continue;
        }
        let mut candidates = vec![directory.join("codex.exe")];
        for package in [
            "node_modules/@openai/codex/node_modules/@openai/codex-win32-x64",
            "node_modules/@openai/codex-win32-x64",
            "node_modules/@openai/codex",
        ] {
            let vendor = directory
                .join(package)
                .join("vendor/x86_64-pc-windows-msvc");
            candidates.push(vendor.join("bin/codex.exe"));
            candidates.push(vendor.join("codex/codex.exe"));
        }
        #[cfg(target_os = "macos")]
        {
            if !cfg!(test) {
                candidates.clear();
            }
            candidates.push(directory.join("codex"));
            for prefix in [directory.join("../lib"), directory.to_path_buf()] {
                for package in [
                    "node_modules/@openai/codex/node_modules/@openai/codex-darwin-x64",
                    "node_modules/@openai/codex-darwin-x64",
                    "node_modules/@openai/codex",
                ] {
                    for sub in ["bin", "codex"] {
                        candidates.push(
                            prefix
                                .join(package)
                                .join("vendor/x86_64-apple-darwin")
                                .join(sub)
                                .join("codex"),
                        );
                    }
                }
            }
        }
        for candidate in candidates {
            let Ok(metadata) = std::fs::symlink_metadata(&candidate) else {
                continue;
            };
            if !metadata.is_file() || metadata.file_type().is_symlink() {
                continue;
            }
            let Ok(path) = candidate.canonicalize() else {
                continue;
            };
            if is_network_path(&path) || !seen.insert(path.clone()) {
                continue;
            }
            let Some(display) = path.to_str() else {
                continue;
            };
            result.push(Discovered {
                public: Candidate {
                    id: uuid::Uuid::new_v4().to_string(),
                    path: display.to_owned(),
                },
                executable: path,
            });
        }
    }
    result
}
fn is_network_path(path: &Path) -> bool {
    let s = path.to_string_lossy().to_ascii_uppercase();
    s.starts_with(r"\\?\UNC\") || (s.starts_with(r"\\") && !s.starts_with(r"\\?\"))
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn discovery_deduplicates_and_ignores_relative_paths() -> anyhow::Result<()> {
        let root = std::env::temp_dir().join(format!("roomify-discovery-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir(&root)?;
        std::fs::write(root.join("codex.exe"), b"test")?;
        let found = discover(&[PathBuf::from("relative"), root.clone(), root.clone()]);
        assert_eq!(found.len(), 1);
        assert!(Path::new(&found[0].public.path).is_absolute());
        std::fs::remove_dir_all(root)?;
        Ok(())
    }
    #[test]
    fn standalone_unicode_and_npm() -> anyhow::Result<()> {
        let root = std::env::temp_dir().join(format!("Équipe Test {}", uuid::Uuid::new_v4()));
        for dir in [".codex/packages/standalone/releases/0.173.0-x86_64-pc-windows-msvc/bin","node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin"]{
let path=root.join(dir);std::fs::create_dir_all(&path)?;std::fs::write(path.join("codex.exe"),b"test")?;
}
        let mut dirs = standalone(&root);
        dirs.push(root.clone());
        assert_eq!(discover(&dirs).len(), 2);
        assert!(is_network_path(Path::new(r"\\?\UNC\server\file")));
        assert!(!is_network_path(Path::new(r"\\?\C:\Équipe Test\codex.exe")));
        std::fs::remove_dir_all(root)?;
        Ok(())
    }
    #[cfg(windows)]
    #[tokio::test]
    async fn canonical_windows_launch() -> anyhow::Result<()> {
        use crate::providers::{codex::CodexProvider, Provider};
        let Some(path) = std::env::var_os("ROOMIFY_TEST_CLI") else {
            return Ok(());
        };
        let dir = std::env::temp_dir().join(format!("Équipe Test {}", uuid::Uuid::new_v4()));
        std::fs::create_dir(&dir)?;
        std::fs::copy(path, dir.join("codex.exe"))?;
        let tool = discover(std::slice::from_ref(&dir)).remove(0);
        assert!(tool.public.path.starts_with(r"\\?\"));
        let provider = CodexProvider::new(
            tool.executable,
            dir.clone(),
            std::env::var_os("SystemRoot").map(PathBuf::from),
        )?;
        assert_eq!(provider.detect().await?.version.as_deref(), Some("0.173.0"));
        std::fs::remove_dir_all(dir)?;
        Ok(())
    }
    #[cfg(unix)]
    #[test]
    fn ignores_symlinked_executable() -> anyhow::Result<()> {
        use std::os::unix::fs::symlink;
        let root = std::env::temp_dir().join(format!("roomify-discovery-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir(&root)?;
        symlink("/bin/true", root.join("codex.exe"))?;
        assert!(discover(std::slice::from_ref(&root)).is_empty());
        std::fs::remove_dir_all(root)?;
        Ok(())
    }
}
