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

/// A profile is a declaration, never an executable path or an arbitrary shell command.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Profile {
    schema_version: u8,
    pub id: String,
    pub name: String,
    command: String,
    config_variable: String,
    arguments: Vec<String>,
}

impl Profile {
    fn parse(bytes: &[u8]) -> Option<Self> {
        if bytes.len() > 16384 {
            return None;
        }
        let p: Self = serde_json::from_slice(bytes).ok()?;
        (p.schema_version == 2
            && p.id.starts_with("custom.")
            && p.id != "custom.provider"
            && valid_id(&p.id)
            && p.command == "codex.exe"
            && p.config_variable == "CODEX_HOME"
            && p.arguments == ["app-server"]
            && p.name.trim() == p.name
            && !p.name.is_empty()
            && p.name.chars().count() <= 60
            && p.name
                .chars()
                .all(|c| c.is_alphanumeric() || " -_".contains(c))
            && crate::workspace::clean(&p.name))
        .then_some(p)
    }
    pub fn load(root: &std::path::Path) -> Option<Self> {
        use std::io::Read;
        crate::environment::validate_component(root).ok()?;
        let path = root.join("provider.json");
        let meta = std::fs::symlink_metadata(&path).ok()?;
        if !meta.is_file() || meta.len() > 16384 {
            return None;
        }
        #[cfg(windows)]
        {
            use std::os::windows::fs::MetadataExt;
            if meta.file_attributes() & 0x400 != 0 {
                return None;
            }
        }
        let mut bytes = Vec::new();
        std::fs::File::open(path)
            .ok()?
            .take(16385)
            .read_to_end(&mut bytes)
            .ok()?;
        Self::parse(&bytes)
    }
    pub fn register(self, registry: &mut super::Registry) -> Result<(), super::RegistryError> {
        let mut d = registry.get("openai.codex")?.descriptor();
        d.id = self.id;
        d.name = format!("{} · Codex", self.name);
        d.description = "Profil local · approuvez le binaire Codex officiel".into();
        registry.register(Box::new(super::CatalogProvider(d)))
    }
}
#[test]
fn executable_profile_allowlist() {
    let bytes = include_bytes!("../../../docs/provider.codex.json");
    assert!(Profile::parse(bytes).is_some());
    for (k, v) in [
        ("command", "other.exe"),
        ("configVariable", "PATH"),
        ("id", "custom../"),
        ("shell", "cmd"),
        ("name", "token=bad"),
    ] {
        let mut data: serde_json::Value = serde_json::from_slice(bytes).unwrap();
        data[k] = v.into();
        assert!(Profile::parse(&serde_json::to_vec(&data).unwrap()).is_none());
    }
    let mut data: serde_json::Value = serde_json::from_slice(bytes).unwrap();
    data["arguments"] = serde_json::json!(["app-server", "--extra"]);
    assert!(Profile::parse(&serde_json::to_vec(&data).unwrap()).is_none());
}
