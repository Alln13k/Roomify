//! Adaptateur Codex en construction. Aucune connexion n'est exposée à l'interface tant
//! que le cycle complet et l'isolation sous Windows n'ont pas été validés.
use super::{
    Capabilities, ConnectionState, Descriptor, Detection, Provider, ProviderError, ProviderFuture,
};
use crate::{environment, process};
use std::{
    path::{Path, PathBuf},
    time::Duration,
};

pub struct CodexProvider {
    executable: PathBuf,
    data_root: PathBuf,
    system_root: Option<PathBuf>,
}
impl CodexProvider {
    /// `executable` et `data_root` sont résolus par le backend, jamais fournis par la WebView.
    pub fn new(
        executable: PathBuf,
        data_root: PathBuf,
        system_root: Option<PathBuf>,
    ) -> Result<Self, ProviderError> {
        if !executable.is_absolute() || !data_root.is_absolute() {
            return Err(ProviderError::OperationFailed);
        }
        Ok(Self {
            executable,
            data_root,
            system_root,
        })
    }
    async fn execute(
        &self,
        args: &[&str],
        home: &Path,
    ) -> Result<process::ProcessOutput, ProviderError> {
        let mut env = vec![("CODEX_HOME", home.as_os_str())];
        if let Some(path) = &self.system_root {
            env.push(("SYSTEMROOT", path.as_os_str()))
        }
        process::run(
            Path::new(&self.executable),
            args,
            &env,
            None,
            Duration::from_secs(8),
        )
        .await
        .map_err(|_| ProviderError::OperationFailed)
    }
}
fn compatible(version: &str) -> bool {
    version.trim() == "codex-cli 0.177.3"
}
fn status(success: bool, output: &[u8]) -> ConnectionState {
    let output = String::from_utf8_lossy(output);
    if success
        && output
            .lines()
            .any(|line| line.trim() == "Logged in using ChatGPT")
    {
        ConnectionState::CredentialsStored
    } else if !success && output.lines().any(|line| line.trim() == "Not logged in") {
        ConnectionState::AuthenticationRequired
    } else {
        ConnectionState::Unknown
    }
}
impl Provider for CodexProvider {
    fn descriptor(&self) -> Descriptor {
        Descriptor {
            id: "openai.codex".into(),
            name: "OpenAI Codex".into(),
            description: "Assistant de développement OpenAI".into(),
            icon: "terminal".into(),
            integration_version: "0.1.0".into(),
            available: false,
            capabilities: Capabilities::default(),
            installation_url: Some("https://developers.openai.com/codex/cli/".into()),
        }
    }
    fn detect(&self) -> ProviderFuture<'_, Detection> {
        Box::pin(async move {
            let output = self.execute(&["--version"], &self.data_root).await?;
            let version = String::from_utf8_lossy(&output.stdout).trim().to_owned();
            let candidate = output.success && compatible(&version);
            Ok(Detection {
                available: false,
                version: Some(version),
                message: if candidate {
                    "Outil détecté, intégration en cours de validation"
                } else {
                    "Version non vérifiée"
                }
                .into(),
            })
        })
    }
    fn status<'a>(&'a self, account: &'a str) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(async move {
            let home = environment::account_home(&self.data_root, "openai.codex", account)
                .map_err(|_| ProviderError::OperationFailed)?;
            let output = self
                .execute(
                    &[
                        "-c",
                        r#"cli_auth_credentials_store="keyring""#,
                        "login",
                        "status",
                    ],
                    &home,
                )
                .await?;
            Ok(status(output.success, &output.stderr))
        })
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn accepts_only_known_version_and_sanitizes_status() {
        assert!(compatible("codex-cli 0.177.3\n"));
        assert!(!compatible("codex-cli 0.178.0"));
        assert_eq!(
            status(true, b"Logged in using ChatGPT\n"),
            ConnectionState::CredentialsStored
        );
        assert_eq!(
            status(false, b"Not logged in\n"),
            ConnectionState::AuthenticationRequired
        );
        assert_eq!(
            status(false, b"Error checking login status: network"),
            ConnectionState::Unknown
        );
        assert_eq!(
            status(true, b"API key configured - sk-secret"),
            ConnectionState::Unknown
        );
    }
}
