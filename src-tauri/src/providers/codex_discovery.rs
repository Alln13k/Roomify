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

pub fn discover(directories: &[PathBuf]) -> Vec<Discovered> {
    let mut seen = BTreeSet::new();
    let mut result = Vec::new();
    for directory in directories {
        if !directory.is_absolute() || is_network_path(directory) {
            continue;
        }
        let candidates=[directory.join("codex.exe"),
   directory.join("node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe"),
   directory.join("node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe"),
   directory.join("node_modules/@openai/codex/vendor/x86_64-pc-windows-msvc/bin/codex.exe")];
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
    let s = path.to_string_lossy();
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
