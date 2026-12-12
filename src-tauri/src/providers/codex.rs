//! Adaptateur Codex en construction. Aucune connexion n'est exposée à l'interface tant
//! que le cycle complet et l'isolation sous Windows n'ont pas été validés.
use super::{
    Capabilities, ConnectionState, Descriptor, Detection, Provider, ProviderError, ProviderFuture,
};
use crate::{environment, process};
use std::{
    collections::HashMap,
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
    time::Duration,
};

pub struct CodexProvider {
    executable: PathBuf,
    fingerprint: [u8; 32],
    data_root: PathBuf,
    system_root: Option<PathBuf>,
    running: Arc<Mutex<HashMap<String, Option<tokio::sync::watch::Sender<bool>>>>>,
    process_limit: tokio::sync::Semaphore,
}
fn locked_fingerprint(path: &Path) -> Result<(std::fs::File, [u8; 32]), ProviderError> {
    use sha2::{Digest, Sha256};
    use std::io::Read;
    let mut options = std::fs::OpenOptions::new();
    options.read(true);
    #[cfg(windows)]
    {
        use std::os::windows::fs::OpenOptionsExt;
        options.share_mode(1);
    }
    let mut file = options.open(path).map_err(|_| ProviderError::ToolMissing)?;
    if !file
        .metadata()
        .map_err(|_| ProviderError::OperationFailed)?
        .is_file()
    {
        return Err(ProviderError::OperationFailed);
    }
    let mut hasher = Sha256::new();
    let mut buffer = [0u8; 64 * 1024];
    loop {
        let count = file
            .read(&mut buffer)
            .map_err(|_| ProviderError::OperationFailed)?;
        if count == 0 {
            break;
        }
        hasher.update(&buffer[..count]);
    }
    Ok((file, hasher.finalize().into()))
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
        let executable = executable
            .canonicalize()
            .map_err(|_| ProviderError::ToolMissing)?;
        let (_, fingerprint) = locked_fingerprint(&executable)?;
        Ok(Self {
            executable,
            fingerprint,
            data_root,
            system_root,
            running: Arc::new(Mutex::new(HashMap::new())),
            process_limit: tokio::sync::Semaphore::new(3),
        })
    }
    async fn verify_executable(&self) -> Result<std::fs::File, ProviderError> {
        let path = self.executable.clone();
        let expected = self.fingerprint;
        let (file, actual) = tokio::task::spawn_blocking(move || locked_fingerprint(&path))
            .await
            .map_err(|_| ProviderError::OperationFailed)??;
        if actual != expected {
            return Err(ProviderError::OperationFailed);
        }
        Ok(file)
    }
    pub fn identity(&self) -> (PathBuf, String) {
        let fingerprint = self
            .fingerprint
            .iter()
            .map(|byte| format!("{byte:02x}"))
            .collect();
        (self.executable.clone(), fingerprint)
    }
    fn execution_environment(&self, home: &Path) -> Vec<(&'static str, std::ffi::OsString)> {
        let mut env = vec![("CODEX_HOME", home.as_os_str().to_os_string())];
        if let Some(path) = &self.system_root {
            env.push(("SYSTEMROOT", path.as_os_str().to_os_string()));
        }
        #[cfg(windows)]
        for key in [
            "TEMP",
            "TMP",
            "USERPROFILE",
            "APPDATA",
            "LOCALAPPDATA",
            "HOMEDRIVE",
            "HOMEPATH",
        ] {
            if let Some(value) = std::env::var_os(key) {
                env.push((key, value));
            }
        }
        env
    }
    async fn execute_for(
        &self,
        args: &[&str],
        home: &Path,
        timeout: Duration,
    ) -> Result<process::ProcessOutput, ProviderError> {
        let _permit = self
            .process_limit
            .acquire()
            .await
            .map_err(|_| ProviderError::OperationFailed)?;
        let _executable_guard = self.verify_executable().await?;
        let values = self.execution_environment(home);
        let env: Vec<_> = values
            .iter()
            .map(|(key, value)| (*key, value.as_os_str()))
            .collect();
        process::run(Path::new(&self.executable), args, &env, None, timeout)
            .await
            .map_err(|_| ProviderError::OperationFailed)
    }
    async fn execute_api_login(
        &self,
        home: &Path,
        secret: &[u8],
    ) -> Result<process::ProcessOutput, ProviderError> {
        let _permit = self
            .process_limit
            .acquire()
            .await
            .map_err(|_| ProviderError::OperationFailed)?;
        let _executable_guard = self.verify_executable().await?;
        let values = self.execution_environment(home);
        let env: Vec<_> = values
            .iter()
            .map(|(key, value)| (*key, value.as_os_str()))
            .collect();
        process::run(
            &self.executable,
            &[
                "-c",
                r#"cli_auth_credentials_store="keyring""#,
                "login",
                "--with-api-key",
            ],
            &env,
            Some(secret),
            Duration::from_secs(30),
        )
        .await
        .map_err(|_| ProviderError::OperationFailed)
    }
    async fn execute_login(
        &self,
        home: &Path,
        mut cancel: tokio::sync::watch::Receiver<bool>,
    ) -> Result<process::ProcessOutput, ProviderError> {
        if *cancel.borrow() {
            return Err(ProviderError::Cancelled);
        }
        let _permit = tokio::select! {
            result=self.process_limit.acquire()=>result.map_err(|_|ProviderError::OperationFailed)?,
            _=cancel.changed()=>return Err(ProviderError::Cancelled),
        };
        let _executable_guard = self.verify_executable().await?;
        let values = self.execution_environment(home);
        let env: Vec<_> = values
            .iter()
            .map(|(key, value)| (*key, value.as_os_str()))
            .collect();
        process::run_cancellable(
            &self.executable,
            &["-c", r#"cli_auth_credentials_store="keyring""#, "login"],
            &env,
            None,
            Duration::from_secs(300),
            cancel,
        )
        .await
        .map_err(|error| match error {
            process::ProcessError::Cancelled => ProviderError::Cancelled,
            _ => ProviderError::OperationFailed,
        })
    }
}
fn compatible(version: &str) -> bool {
    version.trim() == "codex-cli 0.177.3"
}
fn status(success: bool, output: &[u8]) -> ConnectionState {
    let output = String::from_utf8_lossy(output);
    if success
        && output.lines().any(|line| {
            line.trim() == "Logged in using ChatGPT" || line.starts_with("API key configured - ")
        })
    {
        ConnectionState::CredentialsStored
    } else if !success && output.lines().any(|line| line.trim() == "Not logged in") {
        ConnectionState::AuthenticationRequired
    } else {
        ConnectionState::Unknown
    }
}
struct Lease {
    account: String,
    running: Arc<Mutex<HashMap<String, Option<tokio::sync::watch::Sender<bool>>>>>,
}
impl Drop for Lease {
    fn drop(&mut self) {
        if let Ok(mut running) = self.running.lock() {
            running.remove(&self.account);
        }
    }
}
impl CodexProvider {
    fn acquire(
        &self,
        account: &str,
        cancellable: bool,
    ) -> Result<(Lease, tokio::sync::watch::Receiver<bool>), ProviderError> {
        let parsed = uuid::Uuid::parse_str(account).map_err(|_| ProviderError::OperationFailed)?;
        if parsed.to_string() != account {
            return Err(ProviderError::OperationFailed);
        }
        let mut running = self
            .running
            .lock()
            .map_err(|_| ProviderError::OperationFailed)?;
        if running.contains_key(account) {
            return Err(ProviderError::Busy);
        }
        let (sender, receiver) = tokio::sync::watch::channel(false);
        running.insert(account.to_owned(), cancellable.then_some(sender));
        Ok((
            Lease {
                account: account.to_owned(),
                running: Arc::clone(&self.running),
            },
            receiver,
        ))
    }
    async fn require_supported(&self) -> Result<(), ProviderError> {
        let output = self
            .execute_for(&["--version"], &self.data_root, Duration::from_secs(8))
            .await?;
        if output.success && compatible(&String::from_utf8_lossy(&output.stdout)) {
            Ok(())
        } else {
            Err(ProviderError::OperationFailed)
        }
    }
    async fn local_status(&self, account: &str) -> Result<ConnectionState, ProviderError> {
        let home = environment::account_home(&self.data_root, "openai.codex", account)
            .map_err(|_| ProviderError::OperationFailed)?;
        let output = self
            .execute_for(
                &[
                    "-c",
                    r#"cli_auth_credentials_store="keyring""#,
                    "login",
                    "status",
                ],
                &home,
                Duration::from_secs(8),
            )
            .await?;
        Ok(status(output.success, &output.stderr))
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
            available: true,
            availability: "available".into(),
            capabilities: Capabilities {
                tool_detection: true,
                account_login: true,
                api_key: true,
                status: true,
                logout: true,
                isolated_config: true,
                ..Capabilities::default()
            },
            install_command: Some("npm install -g @openai/codex@0.177.3".into()),
            installation_url: Some("https://developers.openai.com/codex/cli/".into()),
        }
    }
    fn detect(&self) -> ProviderFuture<'_, Detection> {
        Box::pin(async move {
            let output = self
                .execute_for(&["--version"], &self.data_root, Duration::from_secs(8))
                .await?;
            let version = String::from_utf8_lossy(&output.stdout).trim().to_owned();
            let candidate = output.success && compatible(&version);
            Ok(Detection {
                available: candidate,
                version: Some(version),
                message: if candidate {
                    "Version détectée"
                } else {
                    "Version non vérifiée"
                }
                .into(),
            })
        })
    }
    fn status<'a>(&'a self, account: &'a str) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(async move {
            let (_lease, _cancel) = self.acquire(account, false)?;
            self.require_supported().await?;
            self.local_status(account).await
        })
    }
    fn login<'a>(&'a self, account: &'a str) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(async move {
            let (_lease, cancelled) = self.acquire(account, true)?;
            self.require_supported().await?;
            if *cancelled.borrow() {
                return Err(ProviderError::Cancelled);
            }
            let home = environment::account_home(&self.data_root, "openai.codex", account)
                .map_err(|_| ProviderError::OperationFailed)?;
            let output = self.execute_login(&home, cancelled.clone()).await?;
            if !output.success {
                return Err(ProviderError::OperationFailed);
            }
            if *cancelled.borrow() {
                return Err(ProviderError::Cancelled);
            }
            match self.local_status(account).await? {
                ConnectionState::CredentialsStored => Ok(ConnectionState::Connected),
                _ => Err(ProviderError::OperationFailed),
            }
        })
    }
    fn login_with_api_key<'a>(
        &'a self,
        account: &'a str,
        secret: &'a [u8],
    ) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(async move {
            let (_lease, _cancel) = self.acquire(account, false)?;
            if secret.is_empty() || secret.len() > 8192 || secret.contains(&0) {
                return Err(ProviderError::OperationFailed);
            }
            self.require_supported().await?;
            let home = environment::account_home(&self.data_root, "openai.codex", account)
                .map_err(|_| ProviderError::OperationFailed)?;
            let output = self.execute_api_login(&home, secret).await?;
            if !output.success {
                return Err(ProviderError::OperationFailed);
            }
            self.local_status(account).await
        })
    }
    fn verify<'a>(&'a self, account: &'a str) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(async move {
            let (_lease, _cancel) = self.acquire(account, false)?;
            self.require_supported().await?;
            let home = environment::account_home(&self.data_root, "openai.codex", account)
                .map_err(|_| ProviderError::OperationFailed)?;
            let _permit = self
                .process_limit
                .acquire()
                .await
                .map_err(|_| ProviderError::OperationFailed)?;
            let _executable_guard = self.verify_executable().await?;
            let values = self.execution_environment(&home);
            let env: Vec<_> = values
                .iter()
                .map(|(key, value)| (*key, value.as_os_str()))
                .collect();
            super::codex_rpc::account_status(&self.executable, &env, true).await
        })
    }
    fn logout<'a>(&'a self, account: &'a str) -> ProviderFuture<'a, ()> {
        Box::pin(async move {
            let (_lease, _cancel) = self.acquire(account, false)?;
            self.require_supported().await?;
            let home = environment::account_home(&self.data_root, "openai.codex", account)
                .map_err(|_| ProviderError::OperationFailed)?;
            let output = self
                .execute_for(
                    &["-c", r#"cli_auth_credentials_store="keyring""#, "logout"],
                    &home,
                    Duration::from_secs(30),
                )
                .await?;
            if output.success {
                Ok(())
            } else {
                Err(ProviderError::OperationFailed)
            }
        })
    }
    fn cancel<'a>(&'a self, account: &'a str) -> ProviderFuture<'a, ()> {
        Box::pin(async move {
            let running = self
                .running
                .lock()
                .map_err(|_| ProviderError::OperationFailed)?;
            let sender = running
                .get(account)
                .and_then(Option::as_ref)
                .ok_or(ProviderError::Unsupported)?;
            sender
                .send(true)
                .map_err(|_| ProviderError::OperationFailed)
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
            ConnectionState::CredentialsStored
        );
    }
    #[cfg(unix)]
    #[tokio::test]
    async fn status_uses_a_generated_account_directory_and_limits_claims() -> anyhow::Result<()> {
        use std::{fs, os::unix::fs::PermissionsExt};
        let root = std::env::temp_dir().join(format!("roomify-codex-{}", uuid::Uuid::new_v4()));
        fs::create_dir(&root)?;
        let script = root.join("test-codex");
        fs::write(&script,"#!/bin/sh\nif [ \"$1\" = \"--version\" ]; then echo 'codex-cli 0.177.3'; exit 0; fi\nprintf '%s' \"$CODEX_HOME\" >&1\nprintf '%s\\n' 'Logged in using ChatGPT' >&2\n")?;
        fs::set_permissions(&script, fs::Permissions::from_mode(0o700))?;
        let provider = CodexProvider::new(script, root.clone(), None)?;
        let a = uuid::Uuid::new_v4().to_string();
        let b = uuid::Uuid::new_v4().to_string();
        let (first, second) = tokio::join!(provider.status(&a), provider.status(&b));
        assert_eq!(first?, ConnectionState::CredentialsStored);
        assert_eq!(second?, ConnectionState::CredentialsStored);
        assert!(root
            .join("providers/openai.codex/accounts")
            .join(a)
            .is_dir());
        assert!(root
            .join("providers/openai.codex/accounts")
            .join(b)
            .is_dir());
        assert!(provider.status("../outside").await.is_err());
        fs::remove_dir_all(root)?;
        Ok(())
    }
    #[cfg(unix)]
    #[tokio::test]
    async fn cancellation_releases_the_account_operation() -> anyhow::Result<()> {
        use std::{fs, os::unix::fs::PermissionsExt};
        let root = std::env::temp_dir().join(format!("roomify-cancel-{}", uuid::Uuid::new_v4()));
        fs::create_dir(&root)?;
        let script = root.join("test-codex");
        fs::write(
            &script,
            "#!/bin/sh\nif [ \"$1\" = \"--version\" ]; then echo 'codex-cli 0.177.3'; exit 0; fi\nprintf '%s' $$ > \"$CODEX_HOME/started\"\nexec /bin/sleep 30\n",
        )?;
        fs::set_permissions(&script, fs::Permissions::from_mode(0o700))?;
        let provider = std::sync::Arc::new(CodexProvider::new(script, root.clone(), None)?);
        let account = uuid::Uuid::new_v4().to_string();
        let copy = provider.clone();
        let account_copy = account.clone();
        let login = tokio::spawn(async move { copy.login(&account_copy).await });
        tokio::time::timeout(Duration::from_secs(2), async {
            loop {
                if root
                    .join("providers/openai.codex/accounts")
                    .join(&account)
                    .join("started")
                    .is_file()
                {
                    break Ok::<(), ProviderError>(());
                }
                tokio::time::sleep(Duration::from_millis(10)).await
            }
        })
        .await??;
        assert!(matches!(
            provider.status(&account).await,
            Err(ProviderError::Busy)
        ));
        let pid = fs::read_to_string(
            root.join("providers/openai.codex/accounts")
                .join(&account)
                .join("started"),
        )?;
        provider.cancel(&account).await?;
        assert!(matches!(login.await?, Err(ProviderError::Cancelled)));
        assert!(!Path::new("/proc").join(pid).exists());
        assert!(!provider
            .running
            .lock()
            .map_err(|_| ProviderError::OperationFailed)?
            .contains_key(&account));
        fs::remove_dir_all(root)?;
        Ok(())
    }
    #[cfg(unix)]
    #[tokio::test]
    async fn api_key_is_passed_via_stdin_not_arguments() -> anyhow::Result<()> {
        use std::{fs, os::unix::fs::PermissionsExt};
        let root = std::env::temp_dir().join(format!("roomify-key-test-{}", uuid::Uuid::new_v4()));
        fs::create_dir(&root)?;
        let executable = root.join("test-codex");
        fs::write(
            &executable,
            r##"#!/bin/sh
if [ "$1" = "--version" ]; then echo 'codex-cli 0.177.3'; exit 0; fi
if [ "$4" = "--with-api-key" ]; then
 IFS= read -r key || :
 [ "$key" = "fixture-secret" ] || exit 1
 printf '%s' "$*" > "$CODEX_HOME/arguments"
 exit 0
fi
if [ "$4" = "status" ]; then echo 'API key configured - [redacted]' >&2; exit 0; fi
exit 1
"##,
        )?;
        fs::set_permissions(&executable, fs::Permissions::from_mode(0o700))?;
        let provider = CodexProvider::new(executable, root.clone(), None)?;
        let id = uuid::Uuid::new_v4().to_string();
        assert_eq!(
            provider.login_with_api_key(&id, b"fixture-secret").await?,
            ConnectionState::CredentialsStored
        );
        let args = fs::read_to_string(
            root.join("providers/openai.codex/accounts")
                .join(id)
                .join("arguments"),
        )?;
        assert!(!args.contains("fixture-secret"));
        fs::remove_dir_all(root)?;
        Ok(())
    }
    #[cfg(unix)]
    #[tokio::test]
    async fn two_simulated_logins_and_logout_remain_isolated() -> anyhow::Result<()> {
        use std::{fs, os::unix::fs::PermissionsExt};
        let root = std::env::temp_dir().join(format!("roomify-isolation-{}", uuid::Uuid::new_v4()));
        fs::create_dir(&root)?;
        let executable = root.join("test-codex");
        fs::write(
            &executable,
            r##"#!/bin/sh
if [ "$1" = "--version" ]; then echo 'codex-cli 0.177.3'; exit 0; fi
if [ "$3" = "login" ] && [ -z "$4" ]; then : > "$CODEX_HOME/logged-in"; exit 0; fi
if [ "$3" = "login" ] && [ "$4" = "status" ]; then
 if [ -f "$CODEX_HOME/logged-in" ]; then echo 'Logged in using ChatGPT' >&2; exit 0; fi
 echo 'Not logged in' >&2; exit 1
fi
if [ "$3" = "logout" ]; then /bin/rm -f "$CODEX_HOME/logged-in"; exit 0; fi
exit 1
"##,
        )?;
        fs::set_permissions(&executable, fs::Permissions::from_mode(0o700))?;
        let provider = CodexProvider::new(executable, root.clone(), None)?;
        let a = uuid::Uuid::new_v4().to_string();
        let b = uuid::Uuid::new_v4().to_string();
        let (first, second) = tokio::join!(provider.login(&a), provider.login(&b));
        assert_eq!(first?, ConnectionState::Connected);
        assert_eq!(second?, ConnectionState::Connected);
        provider.logout(&a).await?;
        assert_eq!(
            provider.status(&a).await?,
            ConnectionState::AuthenticationRequired
        );
        assert_eq!(
            provider.status(&b).await?,
            ConnectionState::CredentialsStored
        );
        fs::remove_dir_all(root)?;
        Ok(())
    }
    #[cfg(unix)]
    #[tokio::test]
    async fn refuses_changed_binary_before_starting_it() -> anyhow::Result<()> {
        use std::{fs, os::unix::fs::PermissionsExt};
        let root = std::env::temp_dir().join(format!("roomify-binary-{}", uuid::Uuid::new_v4()));
        fs::create_dir(&root)?;
        let executable = root.join("test-codex");
        fs::write(&executable, "#!/bin/sh\necho 'codex-cli 0.177.3'\n")?;
        fs::set_permissions(&executable, fs::Permissions::from_mode(0o700))?;
        let provider = CodexProvider::new(executable.clone(), root.clone(), None)?;
        fs::write(&executable, "#!/bin/sh\ntouch should-not-run\n")?;
        assert!(provider.detect().await.is_err());
        fs::remove_dir_all(root)?;
        Ok(())
    }
}
