//! Environnements de fournisseurs dérivés exclusivement des identifiants internes.
use crate::providers::valid_id;
use std::{
    fs,
    path::{Path, PathBuf},
};
use uuid::Uuid;

#[derive(Debug, thiserror::Error)]
pub enum EnvironmentError {
    #[error("Identifiant invalide")]
    InvalidId,
    #[error("Le dossier de configuration ne peut pas être utilisé en sécurité")]
    UnsafePath,
    #[error("Impossible d’accéder au dossier de configuration")]
    Io(#[from] std::io::Error),
}
fn validate_component(path: &Path) -> Result<(), EnvironmentError> {
    let meta = fs::symlink_metadata(path)?;
    if meta.file_type().is_symlink() || !meta.is_dir() {
        return Err(EnvironmentError::UnsafePath);
    }
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        const REPARSE: u32 = 0x400;
        if meta.file_attributes() & REPARSE != 0 {
            return Err(EnvironmentError::UnsafePath);
        }
    }
    Ok(())
}
fn ensure_child(parent: &Path, child: &str) -> Result<PathBuf, EnvironmentError> {
    validate_component(parent)?;
    let path = parent.join(child);
    match fs::create_dir(&path) {
        Ok(()) => {}
        Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => {}
        Err(e) => return Err(e.into()),
    };
    validate_component(&path)?;
    if path.canonicalize()?.parent() != Some(parent.canonicalize()?.as_path()) {
        return Err(EnvironmentError::UnsafePath);
    }
    Ok(path)
}
pub fn account_home(
    root: &Path,
    provider_id: &str,
    account_id: &str,
) -> Result<PathBuf, EnvironmentError> {
    if !valid_id(provider_id) {
        return Err(EnvironmentError::InvalidId);
    }
    let parsed = Uuid::parse_str(account_id).map_err(|_| EnvironmentError::InvalidId)?;
    if parsed.to_string() != account_id {
        return Err(EnvironmentError::InvalidId);
    }
    let providers = ensure_child(root, "providers")?;
    let provider = ensure_child(&providers, provider_id)?;
    let accounts = ensure_child(&provider, "accounts")?;
    ensure_child(&accounts, account_id)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn paths_are_stable_separate_and_validated() -> Result<(), Box<dyn std::error::Error>> {
        let root = std::env::temp_dir().join(format!("roomify-env-{}", Uuid::new_v4()));
        fs::create_dir(&root)?;
        let a = Uuid::new_v4().to_string();
        let b = Uuid::new_v4().to_string();
        let first = account_home(&root, "example.provider", &a)?;
        assert_eq!(first, account_home(&root, "example.provider", &a)?);
        assert_ne!(first, account_home(&root, "example.provider", &b)?);
        assert!(account_home(&root, "../escape", &a).is_err());
        assert!(account_home(&root, "example.provider", "../escape").is_err());
        fs::remove_dir_all(root)?;
        Ok(())
    }
    #[cfg(unix)]
    #[test]
    fn rejects_symlink() -> Result<(), Box<dyn std::error::Error>> {
        use std::os::unix::fs::symlink;
        let root = std::env::temp_dir().join(format!("roomify-env-{}", Uuid::new_v4()));
        fs::create_dir(&root)?;
        symlink(std::env::temp_dir(), root.join("providers"))?;
        assert!(account_home(&root, "example.provider", &Uuid::new_v4().to_string()).is_err());
        fs::remove_file(root.join("providers"))?;
        fs::remove_dir(root)?;
        Ok(())
    }
}
