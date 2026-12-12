pub mod custom;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use thiserror::Error;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum RegistryError {
    #[error("Identifiant de fournisseur invalide")]
    InvalidId,
    #[error("Fournisseur déjà enregistré")]
    Duplicate,
    #[error("Fournisseur inconnu")]
    Unknown,
}

pub fn valid_id(id: &str) -> bool {
    id.len() <= 80
        && id.split('.').count() >= 2
        && id.split('.').all(|segment| {
            !segment.is_empty()
                && segment
                    .bytes()
                    .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-')
        })
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Capabilities {
    pub account_login: bool,
    pub api_key: bool,
    pub status: bool,
    pub logout: bool,
    pub isolated_config: bool,
    pub quota: bool,
    pub streaming: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Descriptor {
    pub id: String,
    pub name: String,
    pub description: String,
    pub icon: String,
    pub integration_version: String,
    pub available: bool,
    pub capabilities: Capabilities,
    pub installation_url: Option<String>,
}

pub trait Provider: Send + Sync {
    fn descriptor(&self) -> Descriptor;
}

#[derive(Default)]
pub struct Registry {
    entries: BTreeMap<String, Box<dyn Provider>>,
}
impl Registry {
    pub fn register(&mut self, provider: Box<dyn Provider>) -> Result<(), RegistryError> {
        let d = provider.descriptor();
        if !valid_id(&d.id) || d.name.trim().is_empty() || d.name.chars().count() > 100 {
            return Err(RegistryError::InvalidId);
        }
        if self.entries.contains_key(&d.id) {
            return Err(RegistryError::Duplicate);
        }
        self.entries.insert(d.id, provider);
        Ok(())
    }
    pub fn get(&self, id: &str) -> Result<&dyn Provider, RegistryError> {
        if !valid_id(id) {
            return Err(RegistryError::InvalidId);
        }
        self.entries
            .get(id)
            .map(Box::as_ref)
            .ok_or(RegistryError::Unknown)
    }
    pub fn list(&self) -> Vec<Descriptor> {
        self.entries.values().map(|p| p.descriptor()).collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    struct Fake(&'static str);
    impl Provider for Fake {
        fn descriptor(&self) -> Descriptor {
            Descriptor {
                id: self.0.into(),
                name: "Test".into(),
                description: String::new(),
                icon: "terminal".into(),
                integration_version: "1".into(),
                available: false,
                capabilities: Capabilities::default(),
                installation_url: None,
            }
        }
    }
    #[test]
    fn registry_rejects_bad_ids_and_duplicates() {
        let mut r = Registry::default();
        assert_eq!(
            r.register(Box::new(Fake("../bad"))),
            Err(RegistryError::InvalidId)
        );
        assert!(r.register(Box::new(Fake("example.test"))).is_ok());
        assert_eq!(
            r.register(Box::new(Fake("example.test"))),
            Err(RegistryError::Duplicate)
        );
        assert!(matches!(
            r.get("example.missing"),
            Err(RegistryError::Unknown)
        ));
        assert_eq!(
            r.get("example.test").ok().map(|p| p.descriptor().id),
            Some("example.test".into())
        );
        assert_eq!(r.list().len(), 1);
    }
}
