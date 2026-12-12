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
#[cfg(test)]
mod tests {
    use super::*;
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
