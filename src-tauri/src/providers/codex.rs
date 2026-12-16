//! Adaptateur officiel Codex CLI.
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
    pub(crate) provider_id: String,
    pub(crate) provider_name: String,
    executable: PathBuf,
    pub(crate) report: String,
    pub(crate) sessions: bool,
    fingerprint: [u8; 32],
    data_root: PathBuf,
    system_root: Option<PathBuf>,
    running: Arc<Mutex<HashMap<String, Option<tokio::sync::watch::Sender<bool>>>>>,
    process_limit: tokio::sync::Semaphore,
}
pub(super) fn locked_fingerprint(path: &Path) -> Result<(std::fs::File, [u8; 32]), ProviderError> {
    use sha2::{Digest, Sha256};
    use std::io::Read;
    let mut options = std::fs::OpenOptions::new();
    options.read(true);
    #[cfg(windows)]
    {
        use std::os::windows::fs::OpenOptionsExt;
        options.share_mode(1);
    }
    let mut file = options.open(path).map_err(file_error)?;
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
        let executable = executable.canonicalize().map_err(file_error)?;
        let (_, fingerprint) = locked_fingerprint(&executable)?;
        Ok(Self {
            provider_id: "openai.codex".into(),
            provider_name: "OpenAI Codex".into(),
            executable,
            report: String::new(),
            sessions: false,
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
            return Err(ProviderError::Probe(
                "Empreinte modifiée. Vérifiez la provenance et approuvez à nouveau le binaire."
                    .into(),
            ));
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
        #[cfg(any(target_os = "macos", target_os = "linux"))]
        {
            env.push((
                "PATH",
                "/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin".into(),
            ));
            #[cfg(target_os = "linux")]
            for key in [
                "DBUS_SESSION_BUS_ADDRESS",
                "XDG_RUNTIME_DIR",
                "DISPLAY",
                "WAYLAND_DISPLAY",
                "XAUTHORITY",
            ] {
                if let Some(value) = std::env::var_os(key) {
                    env.push((key, value));
                }
            }
            for key in ["HOME", "TMPDIR", "LANG"] {
                if let Some(value) = std::env::var_os(key) {
                    env.push((key, value));
                }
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
            .map_err(|err| {
                ProviderError::Probe(match err {
                    process::ProcessError::Start => {
                        "Exécutable non lançable. Vérifiez les droits et l’architecture.".into()
                    }
                    process::ProcessError::Timeout => {
                        format!("Délai dépassé ({} s).", timeout.as_secs())
                    }
                    _ => "Sortie illisible ou trop volumineuse.".into(),
                })
            })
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
fn file_error(error: std::io::Error) -> ProviderError {
    if error.kind() == std::io::ErrorKind::NotFound {
        ProviderError::ToolMissing
    } else {
        ProviderError::Probe("Exécutable inaccessible. Vérifiez les droits.".into())
    }
}
const MINIMUM: [u32; 3] = [0, 57, 0];
pub(super) fn parse_version(bytes: &[u8]) -> Option<[u32; 3]> {
    let raw = std::str::from_utf8(bytes)
        .ok()?
        .trim()
        .strip_prefix("codex-cli ")?;
    let mut parts = raw.split('.');
    let mut version = [0; 3];
    for item in &mut version {
        let part = parts.next()?;
        *item = part.parse().ok()?;
        if item.to_string() != part {
            return None;
        }
    }
    parts.next().is_none().then_some(version)
}
fn analyze(output: process::ProcessOutput) -> Result<Detection, ProviderError> {
    let parsed = parse_version(&output.stdout);
    let version = parsed.map(|[a, b, c]| format!("{a}.{b}.{c}"));
    let summary = if output.stderr.is_empty() {
        "vide"
    } else if output.stderr.starts_with(b"WARNING:") {
        "avertissement (contenu masqué)"
    } else {
        "message présent (contenu masqué)"
    };
    let details = format!(
        "Version : {} · Code de sortie : {} · stderr : {}",
        version.as_deref().unwrap_or("inconnue"),
        output.code.map_or("indisponible".into(), |c| c.to_string()),
        summary
    );
    let reason = match parsed {
        _ if !output.success => "Échec de --version (code de retour non nul ou arrêt anormal).",
        None => "Sortie illisible. Format attendu : codex-cli X.Y.Z (version stable).",
        Some(v) if v < MINIMUM => "Version trop ancienne. Minimum 0.57.0 pour account/read avec refreshToken et le trousseau isolé.",
        Some(v) => {
            let warning = if matches!(v, [0, 173, 0] | [0, 177, 3] | [0,177,4]) {
                if cfg!(target_os="linux") {"Connexion Linux à valider"} else if cfg!(target_os="macos") {"Connexion macOS à valider"} else {"Connexion Windows à valider"}
            } else {
                "Attention : version non testée par Roomify"
            };
            return Ok(Detection {
                available: true,
                version,
                message: format!("{details} · {warning}"),
            });
        }
    };
    Err(ProviderError::Probe(format!("{reason} {details}")))
}
fn status(success: bool, output: &[u8]) -> ConnectionState {
    let output = String::from_utf8_lossy(output);
    if success
        && output.lines().any(|line| {
            line.trim() == "Logged in using ChatGPT"
                || line.starts_with("API key configured - ")
                || line.starts_with("Logged in using an API key - ")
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
        self.detect().await.map(|_| ())
    }
    async fn local_status(&self, account: &str) -> Result<ConnectionState, ProviderError> {
        let home = environment::account_home(&self.data_root, &self.provider_id, account)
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
    fn session_command<'a>(
        &'a self,
        account: &'a str,
    ) -> ProviderFuture<'a, (tokio::process::Command, std::fs::File, String)> {
        self.agent_command(account, &self.provider_id)
    }
    fn agent_command<'a>(
        &'a self,
        account: &'a str,
        provider: &'a str,
    ) -> ProviderFuture<'a, (tokio::process::Command, std::fs::File, String)> {
        Box::pin(async move {
            let version = self
                .detect()
                .await?
                .version
                .ok_or(ProviderError::Unsupported)?;
            let parsed = parse_version(format!("codex-cli {version}").as_bytes())
                .ok_or(ProviderError::Unsupported)?;
            if parsed < [0, 173, 0] {
                return Err(ProviderError::Unsupported);
            }
            let home = environment::account_home(&self.data_root, provider, account)
                .map_err(|_| ProviderError::OperationFailed)?;
            let guard = self.verify_executable().await?;
            let mut cmd = tokio::process::Command::new(&self.executable);
            cmd.env_clear()
                .envs(self.execution_environment(&home))
                .args([
                    "-c",
                    r#"cli_auth_credentials_store="keyring""#,
                    "app-server",
                ]);
            Ok((cmd, guard, version))
        })
    }

    fn descriptor(&self) -> Descriptor {
        Descriptor {
            id: self.provider_id.clone(),
            name: self.provider_name.clone(),
            description: format!("Connexion ChatGPT · {}", self.report),
            icon: "terminal".into(),
            integration_version: "0.1.0".into(),
            available: true,
            availability: "available".into(),
            capabilities: Capabilities {
                tool_detection: true,
                account_login: true,
                // The old official login reads stdin and persists CLI credentials.
                // Do not offer it under the environment-only policy.
                api_key: false,
                status: true,
                logout: true,
                isolated_config: true,
                streaming: self.sessions,
                agent_runtime: self.sessions && self.provider_id == "openai.codex",
                text_only: false,
                quota: self.sessions,
                model_selection: self.sessions,
                reasoning: self.sessions,
                resume: self.sessions,
                cancellation: self.sessions,
                diff: self.sessions,
                approvals: self.sessions,
                sandbox: self.sessions,
                files: self.sessions,
                team_plan: self.sessions,
                startup_check: true,
                ..Default::default()
            },
            install_command: Some("npm install -g @openai/codex".into()),
            installation_url: Some("https://developers.openai.com/codex/cli/".into()),
        }
    }
    fn detect(&self) -> ProviderFuture<'_, Detection> {
        Box::pin(async move {
            let output = self
                .execute_for(&["--version"], &self.data_root, Duration::from_secs(8))
                .await?;
            analyze(output)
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
            let home = environment::account_home(&self.data_root, &self.provider_id, account)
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
            let home = environment::account_home(&self.data_root, &self.provider_id, account)
                .map_err(|_| ProviderError::OperationFailed)?;
            let output = self.execute_api_login(&home, secret).await?;
            if !output.success {
                return Err(ProviderError::OperationFailed);
            }
            self.local_status(account).await
        })
    }
    fn verify<'a>(&'a self, account: &'a str) -> ProviderFuture<'a, super::Verification> {
        Box::pin(async move {
            let (_lease, _cancel) = self.acquire(account, false)?;
            self.require_supported().await?;
            let home = environment::account_home(&self.data_root, &self.provider_id, account)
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
            let home = environment::account_home(&self.data_root, &self.provider_id, account)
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
    fn checks_protocol_floor_and_sanitizes_status() {
        let probe = |s: &str, code| {
            analyze(process::ProcessOutput {
                success: code == 0,
                code: Some(code),
                stdout: s.as_bytes().to_vec(),
                stderr: b"secret".to_vec(),
            })
        };
        for v in ["0.57.0", "0.173.0", "0.177.3", "0.178.0", "1.0.0"] {
            let result = probe(&format!("codex-cli {v}\r\n"), 0).unwrap();
            assert_eq!(result.version.as_deref(), Some(v));
            assert!(!result.message.contains("secret"));
        }
        assert!(probe("codex-cli 0.178.0", 0)
            .unwrap()
            .message
            .contains("non testée"));
        for v in ["0.56.99", "0.173.0-alpha", "0.57", "0.57.0 extra", "bad"] {
            assert!(probe(&format!("codex-cli {v}"), 0).is_err());
        }
        let err = probe("codex-cli 0.173.0", 2).unwrap_err().to_string();
        assert!(err.contains("non nul") && !err.contains("secret"));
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
            "#!/bin/sh\nif [ \"$1\" = \"--version\" ]; then echo 'codex-cli 0.177.3'; exit 0; fi\nprintf '%s' $$ > \"$CODEX_HOME/starting\" && /bin/mv \"$CODEX_HOME/starting\" \"$CODEX_HOME/started\"\nexec /bin/sleep 30\n",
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
        assert!(pid.parse::<u32>()? > 0);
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
