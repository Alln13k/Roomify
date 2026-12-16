pub mod build_profile;
pub mod codex;
pub mod codex_discovery;
pub mod codex_rpc;
pub mod compatible;
pub mod custom;
pub mod gemini;
pub mod project_agent;
pub mod session;
pub mod terminal;
pub mod text;
pub mod tooling;
pub mod updates;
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
    pub tool_detection: bool,
    #[serde(default)]
    pub cli_installer: bool,
    #[serde(default)]
    pub project_agent: bool,
    #[serde(default)]
    pub documents: bool,
    #[serde(default)]
    pub inline_images: bool,
    #[serde(default)]
    pub agent_runtime: bool,
    #[serde(default)]
    pub cli_present: bool,
    #[serde(default)]
    pub managed_cli: Option<String>,
    pub account_login: bool,
    pub api_key: bool,
    pub status: bool,
    pub logout: bool,
    pub isolated_config: bool,
    pub quota: bool,
    pub streaming: bool,
    #[serde(default)]
    pub text_only: bool,
    #[serde(default)]
    pub single_account: bool,
    #[serde(default)]
    pub team_plan: bool,
    #[serde(default)]
    pub model_selection: bool,
    #[serde(default)]
    pub model_required: bool,
    #[serde(default)]
    pub reasoning: bool,
    #[serde(default)]
    pub resume: bool,
    #[serde(default)]
    pub cancellation: bool,
    #[serde(default)]
    pub diff: bool,
    #[serde(default)]
    pub approvals: bool,
    #[serde(default)]
    pub sandbox: bool,
    #[serde(default)]
    pub files: bool,
    #[serde(default)]
    pub startup_check: bool,
    #[serde(default)]
    pub api_notice: Option<String>,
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
    pub availability: String,
    pub capabilities: Capabilities,
    pub install_command: Option<String>,
    pub installation_url: Option<String>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ConnectionState {
    NotConfigured,
    Checking,
    AuthenticationRequired,
    Authenticating,
    Connected,
    CredentialsStored,
    Disconnected,
    Cancelled,
    ToolMissing,
    ToolIncompatible,
    Unavailable,
    Error,
    Unknown,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Detection {
    pub available: bool,
    pub version: Option<String>,
    pub message: String,
}

#[derive(Debug, Error)]
pub enum ProviderError {
    #[error("Fonctionnalité non disponible")]
    Unsupported,
    #[error("L’outil est introuvable")]
    ToolMissing,
    #[error("L’opération a échoué")]
    OperationFailed,
    #[error("{0}")]
    Probe(String),
    #[error("Une opération est déjà en cours")]
    Busy,
    #[error("Opération annulée")]
    Cancelled,
}

#[derive(Clone, Debug, Serialize)]
pub struct Verification {
    #[serde(flatten)]
    pub features: Features,
    pub state: ConnectionState,
    pub models: Vec<String>,
    pub windows: Vec<QuotaWindow>,
}
#[derive(Clone, Default, Debug, Serialize)]
pub struct Features {
    pub efforts: std::collections::BTreeMap<String, Vec<String>>,
    pub defaults: std::collections::BTreeMap<String, String>,
    pub images: Vec<String>,
    pub automatic: Option<String>,
}
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct QuotaWindow {
    pub primary: bool,
    pub remaining: u64,
    pub minutes: Option<u64>,
    pub reset: Option<u64>,
}
pub type ProviderFuture<'a, T> =
    std::pin::Pin<Box<dyn std::future::Future<Output = Result<T, ProviderError>> + Send + 'a>>;

/// Only built-in adapters can select a network transport. Imported definitions
/// cannot supply an endpoint or opt in to access the keyring.
#[derive(Clone, Copy)]
pub enum TextApi {
    Gemini,
    Compatible(compatible::Endpoint),
}
impl TextApi {
    pub async fn turn(
        self,
        account: &str,
        req: session::Request,
        rx: tokio::sync::mpsc::Receiver<session::Control>,
        emit: impl FnMut(serde_json::Value) -> Result<(), &'static str>,
    ) -> Result<String, &'static str> {
        match self {
            Self::Compatible(api) => api.turn(account, req, rx, emit).await,
            Self::Gemini => gemini::turn(account, req, rx, emit).await,
        }
    }
}

pub trait Provider: Send + Sync {
    fn project_target(&self) -> Option<project_agent::Target> {
        None
    }
    fn agent_command<'a>(
        &'a self,
        _account: &'a str,
        _provider: &'a str,
    ) -> ProviderFuture<'a, (tokio::process::Command, std::fs::File, String)> {
        Box::pin(async { Err(ProviderError::Unsupported) })
    }
    fn text_api(&self) -> Option<TextApi> {
        None
    }
    fn descriptor(&self) -> Descriptor;
    fn session_command<'a>(
        &'a self,
        _account: &'a str,
    ) -> ProviderFuture<'a, (tokio::process::Command, std::fs::File, String)> {
        Box::pin(async { Err(ProviderError::Unsupported) })
    }
    fn detect(&self) -> ProviderFuture<'_, Detection> {
        Box::pin(async { Err(ProviderError::Unsupported) })
    }
    fn login<'a>(&'a self, _account: &'a str) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(async { Err(ProviderError::Unsupported) })
    }
    fn login_with_api_key<'a>(
        &'a self,
        _account: &'a str,
        _secret: &'a [u8],
    ) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(async { Err(ProviderError::Unsupported) })
    }
    fn status<'a>(&'a self, _account: &'a str) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(async { Err(ProviderError::Unsupported) })
    }
    fn verify<'a>(&'a self, _account: &'a str) -> ProviderFuture<'a, Verification> {
        Box::pin(async { Err(ProviderError::Unsupported) })
    }
    fn logout<'a>(&'a self, _account: &'a str) -> ProviderFuture<'a, ()> {
        Box::pin(async { Err(ProviderError::Unsupported) })
    }
    fn cancel<'a>(&'a self, _account: &'a str) -> ProviderFuture<'a, ()> {
        Box::pin(async { Err(ProviderError::Unsupported) })
    }
}

pub async fn prepare_turn(
    provider: &dyn Provider,
    account: &str,
    cwd: &std::path::Path,
    write: bool,
) -> Result<(tokio::process::Command, std::fs::File, String), String> {
    let text_only = provider.descriptor().capabilities.text_only;
    if text_only && write {
        return Err("Écriture indisponible pour ce fournisseur.".into());
    }
    let (mut cmd, guard, version) = provider.session_command(account).await.map_err(|error| {
        if text_only {
            return error.to_string();
        }
        "Vérifiez le binaire approuvé et sa version (Codex 0.173.0 minimum pour les conversations)."
            .to_owned()
    })?;
    if !text_only {
        cmd.current_dir(cwd);
    }
    if write && cfg!(windows) {
        if !session::supports_mxc(&version) {
            return Err(
                "MXC indisponible avec cette version. Codex stable 0.173.0 minimum requis.".into(),
            );
        }
        cmd.args(["-c", r#"windows.sandbox="mxc""#]);
    }
    Ok((cmd, guard, version))
}

pub async fn stream_turn(
    provider: &dyn Provider,
    out: impl tokio::io::AsyncRead + Unpin,
    stdin: impl tokio::io::AsyncWrite + Unpin,
    req: session::Request,
    rx: tokio::sync::mpsc::Receiver<session::Control>,
    record: impl FnMut(serde_json::Value) -> Result<(), &'static str>,
) -> Result<String, &'static str> {
    let id = provider.descriptor().id;
    if id == terminal::CURSOR {
        return terminal::exchange_for(&id, out, stdin, req, rx, record).await;
    }
    if terminal::supported(&id) {
        return terminal::exchange(id == terminal::GOOGLE, out, stdin, req, rx, record).await;
    }
    if provider.descriptor().capabilities.text_only {
        text::exchange(out, stdin, req, rx, record).await
    } else {
        session::exchange(out, stdin, req, rx, record).await
    }
}

#[derive(Default)]
pub struct Registry {
    entries: BTreeMap<String, std::sync::Arc<dyn Provider>>,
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
        self.entries.insert(d.id, std::sync::Arc::from(provider));
        Ok(())
    }
    pub fn get(&self, id: &str) -> Result<std::sync::Arc<dyn Provider>, RegistryError> {
        if !valid_id(id) {
            return Err(RegistryError::InvalidId);
        }
        self.entries.get(id).cloned().ok_or(RegistryError::Unknown)
    }
    pub fn replace(&mut self, provider: Box<dyn Provider>) -> Result<(), RegistryError> {
        let d = provider.descriptor();
        if !valid_id(&d.id) || !self.entries.contains_key(&d.id) {
            return Err(RegistryError::Unknown);
        }
        self.entries.insert(d.id, std::sync::Arc::from(provider));
        Ok(())
    }
    pub fn reset_terminal(&mut self, id: &str) -> Result<(), RegistryError> {
        if !terminal::supported(id) {
            return Err(RegistryError::Unknown);
        }
        self.entries.insert(id.into(), builtins()?.get(id)?);
        Ok(())
    }
    pub fn list(&self) -> Vec<Descriptor> {
        self.entries.values().map(|p| p.descriptor()).collect()
    }
}

struct CatalogProvider(Descriptor);
impl Provider for CatalogProvider {
    fn descriptor(&self) -> Descriptor {
        self.0.clone()
    }
}
/// Les entrées non intégrées ne déclarent aucune capacité opérationnelle.
pub fn builtins() -> Result<Registry, RegistryError> {
    let mut registry = Registry::default();
    for (id, name, description, availability, installation_url) in [
        (
            "openai.codex",
            "OpenAI Codex",
            "Codex CLI ≥ 0.173.0 · Connexion ChatGPT",
            "toolMissing",
            Some("https://developers.openai.com/codex/cli/"),
        ),
        (
            "anthropic.claude-code",
            "Claude Code",
            "Claude Code 2.1.347 · Windows x64 · texte uniquement, sans outils ni reprise.",
            "unavailable",
            Some("https://code.claude.com/docs/en/setup"),
        ),
        (
            terminal::GOOGLE,
            "Antigravity CLI",
            "Google 1.5.31 · Windows x64 · un seul compte Windows partagé, Plan sans reprise.",
            "unavailable",
            Some("https://antigravity.google/docs/install/"),
        ),
        (
            "google.gemini",
            "Gemini",
            "Non disponible · isolation du trousseau Google non établie.",
            "unavailable",
            Some("https://geminicli.com/docs/get-started/installation/"),
        ),
        (
            "cursor.agent",
            "Cursor",
            "Cursor Agent 2026.12.15-99da7c2 · Windows x64 · installation Roomify requise, Plan uniquement.",
            "unavailable",
            Some("https://cursor.com/cli"),
        ),
        (
            "opencode.cli",
            "OpenCode",
            "Non disponible · auth list réussit même sans compte dans OpenCode 1.19.6.",
            "unavailable",
            Some("https://opencode.ai/docs/cli/"),
        ),
        (
            "freebuff.cli",
            "Freebuff",
            "Connexion Roomify non disponible · isolation et statut des comptes non vérifiés.",
            "unavailable",
            Some("https://freebuff.com/"),
        ),
        (
            "custom.provider",
            "Fournisseur personnalisé",
            "Déclaration personnalisée",
            "unavailable",
            None,
        ),
    ] {
        registry.register(Box::new(CatalogProvider(Descriptor {
            id: id.into(),
            name: name.into(),
            description: description.into(),
            icon: "terminal".into(),
            integration_version: "0.1.0".into(),
            available: false,
            availability: availability.into(),
            capabilities: Capabilities {
                single_account: matches!(id, terminal::GOOGLE | terminal::CURSOR),
                tool_detection: id == "openai.codex" || terminal::supported(id),
                ..Capabilities::default()
            },
            install_command: (id == "openai.codex").then(|| "npm install -g @openai/codex".into()),
            installation_url: installation_url.map(str::to_owned),
        })))?;
    }
    Ok(registry)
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
                availability: "planned".into(),
                capabilities: Capabilities::default(),
                install_command: None,
                installation_url: None,
            }
        }
    }
    #[test]
    fn unavailable_clients_do_not_promise_a_launch() {
        let registry = builtins().unwrap();
        for id in [
            "anthropic.claude-code",
            "google.gemini",
            "cursor.agent",
            "opencode.cli",
            "custom.provider",
        ] {
            let item = registry.get(id).unwrap().descriptor();
            assert_eq!(item.availability, "unavailable");
            assert!(!item.available && !item.capabilities.account_login);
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
