//! Fabrique des détecteurs et adaptateurs intégrés.
use super::{
    codex::CodexProvider,
    codex_discovery::{self, Discovered},
    Provider, ProviderError,
};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ToolIdentity {
    pub provider_id: String,
    pub path: String,
    pub fingerprint: String,
}

pub fn discover(
    provider_id: &str,
    directories: &[PathBuf],
) -> Result<Vec<Discovered>, ProviderError> {
    #[cfg(any(target_os = "macos", target_os = "linux"))]
    if provider_id != "openai.codex" {
        return Err(ProviderError::Unsupported);
    }
    if super::terminal::supported(provider_id) {
        return Ok(super::terminal::discover(provider_id, directories));
    }
    match provider_id {
        "openai.codex" => Ok(codex_discovery::discover(directories)),
        id if id.starts_with("custom.") && super::valid_id(id) => {
            Ok(codex_discovery::discover(directories))
        }
        _ => Err(ProviderError::Unsupported),
    }
}
/// Ne pas appeler avec un chemin fourni directement par la WebView.
pub async fn initialize(
    provider_id: &str,
    path: PathBuf,
    root: PathBuf,
    system_root: Option<PathBuf>,
    expected: Option<String>,
) -> Result<(Box<dyn Provider>, ToolIdentity), ProviderError> {
    #[cfg(any(target_os = "macos", target_os = "linux"))]
    if provider_id != "openai.codex" {
        return Err(ProviderError::Unsupported);
    }
    if super::terminal::supported(provider_id) {
        return super::terminal::init(provider_id, path, root, expected).await;
    }
    let custom = if provider_id == "openai.codex" {
        None
    } else {
        Some(
            super::custom::Profile::load(&root)
                .filter(|p| p.id == provider_id)
                .ok_or(ProviderError::Unsupported)?,
        )
    };
    let mut provider =
        tokio::task::spawn_blocking(move || CodexProvider::new(path, root, system_root))
            .await
            .map_err(|_| ProviderError::OperationFailed)??;
    if let Some(p) = custom {
        provider.provider_id = p.id;
        provider.provider_name = format!("{} · Codex", p.name);
    }
    let (path, fingerprint) = provider.identity();
    if expected.as_ref().is_some_and(|value| value != &fingerprint) {
        return Err(ProviderError::Probe("Empreinte modifiée. Binaire non approuvé. Vérifiez sa provenance avant de le sélectionner à nouveau.".into()));
    }
    let detection = provider.detect().await?;
    provider.sessions = detection
        .version
        .as_ref()
        .and_then(|v| super::codex::parse_version(format!("codex-cli {v}").as_bytes()))
        .is_some_and(|v| v >= [0, 173, 0]);
    provider.report = format!("{} · {}", detection.message, path.display());
    if !detection.available {
        return Err(ProviderError::OperationFailed);
    }
    let path = path
        .to_str()
        .ok_or(ProviderError::OperationFailed)?
        .to_owned();
    Ok((
        Box::new(provider),
        ToolIdentity {
            provider_id: provider_id.into(),
            path,
            fingerprint,
        },
    ))
}

pub fn trusted_documentation(url: &str) -> bool {
    matches!(
        url,
        "https://developers.openai.com/codex/cli/"
            | "https://code.claude.com/docs/en/setup"
            | "https://antigravity.google/docs/install/"
            | "https://opencode.ai/docs/cli/"
            | "https://geminicli.com/docs/get-started/installation/"
            | "https://freebuff.com/"
            | "https://ollama.com/download"
            | "https://lmstudio.ai/download"
    )
}
