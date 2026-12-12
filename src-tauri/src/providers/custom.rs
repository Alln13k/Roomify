use super::{valid_id, Capabilities};
use serde::Deserialize;

/// Imported metadata is inert and cannot start processes.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CustomProviderConfig {
    pub schema_version: u32,
    pub id: String,
    pub name: String,
    pub description: String,
    pub icon: String,
    pub capabilities: Capabilities,
}
impl CustomProviderConfig {
    pub fn validate(&self) -> Result<(), &'static str> {
        if self.schema_version != 1 {
            return Err("Version de configuration non prise en charge");
        }
        if !self.id.starts_with("custom.") || !valid_id(&self.id) {
            return Err("Identifiant personnalisé invalide");
        }
        if self.name.trim().is_empty()
            || self.name.chars().count() > 100
            || self.name.chars().any(char::is_control)
        {
            return Err("Nom invalide");
        }
        if self.description.chars().count() > 500 || self.description.chars().any(char::is_control)
        {
            return Err("Description invalide");
        }
        if !matches!(self.icon.as_str(), "terminal" | "bot" | "sparkles") {
            return Err("Icône non prise en charge");
        }
        if self.capabilities != Capabilities::default() {
            return Err("Fonctionnalité personnalisée indisponible");
        }
        Ok(())
    }
}

impl super::Registry {
    /// Import de métadonnées uniquement. Aucun chemin ou argument n'est accepté.
    pub fn register_metadata(&mut self, bytes: &[u8]) -> Result<(), &'static str> {
        if bytes.len() > 16384 {
            return Err("Déclaration trop volumineuse");
        }
        let config: CustomProviderConfig =
            serde_json::from_slice(bytes).map_err(|_| "Déclaration JSON invalide")?;
        config.validate()?;
        self.register(Box::new(super::CatalogProvider(super::Descriptor {
            id: config.id,
            name: config.name,
            description: config.description,
            icon: config.icon,
            integration_version: config.schema_version.to_string(),
            available: false,
            availability: "planned".into(),
            capabilities: config.capabilities,
            install_command: None,
            installation_url: None,
        })))
        .map_err(|_| "Identifiant déjà enregistré ou invalide")
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn registry_rejects_duplicate_and_executable_imports() -> anyhow::Result<()> {
        let mut registry = super::super::builtins()?;
        let data = include_bytes!("../../../docs/provider.example.json");
        registry
            .register_metadata(data)
            .map_err(anyhow::Error::msg)?;
        assert!(!registry.get("custom.example")?.descriptor().available);
        assert!(registry.register_metadata(data).is_err());
        let mut value: serde_json::Value = serde_json::from_slice(data)?;
        value["id"] = "custom.other".into();
        value["command"] = "run".into();
        assert!(registry
            .register_metadata(&serde_json::to_vec(&value)?)
            .is_err());
        assert!(registry.get("custom.other").is_err());
        Ok(())
    }
    #[test]
    fn accepts_inert_metadata_only() {
        let c = CustomProviderConfig {
            schema_version: 1,
            id: "custom.example".into(),
            name: "Exemple".into(),
            description: String::new(),
            icon: "terminal".into(),
            capabilities: Capabilities::default(),
        };
        assert!(c.validate().is_ok());
        assert!(CustomProviderConfig {
            id: "openai.codex".into(),
            ..c
        }
        .validate()
        .is_err());
    }
}
