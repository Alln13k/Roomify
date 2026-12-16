//! Use the approved Codex app-server as an optional project runtime.
//! Neither endpoint nor command line is chosen by the WebView.
use super::{session, Provider};
use serde_json::Value;
use tokio::{
    io::{AsyncRead, AsyncWrite},
    sync::mpsc,
};
const KEY_ENV: &str = "ROOMIFY_PROVIDER_API_KEY";
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Target {
    id: &'static str,
    base: &'static str,
    keyed: bool,
}

// Only documented Responses endpoints. No user-supplied server or API path.
const ROUTES: &[(&str, &str, bool)] = &[
    (
        "roomify_opencode",
        "https://opencode.ai/inference/openai/v1",
        true,
    ),
    ("roomify_ollama", "http://127.0.0.1:11434/v1", false),
    ("roomify_studio", "http://127.0.0.1:1234/v1", false),
    ("roomify_openrouter", "https://openrouter.ai/api/v1", true),
    ("roomify_groq", "https://api.groq.com/openai/v1", true),
    ("roomify_xai", "https://api.x.ai/v1", true),
    ("roomify_mistral", "https://api.mistral.ai/v1", true),
    ("roomify_together", "https://api.together.ai/v1", true),
];
impl Target {
    pub fn from_origin(root: &str) -> Option<Self> {
        ROUTES
            .iter()
            .find(|r| r.1 == root)
            .map(|&(id, base, keyed)| Self { id, base, keyed })
    }
    pub(super) fn id(self) -> &'static str {
        self.id
    }
    fn config(self) -> String {
        let auth = if self.keyed {
            format!(r#",env_key="{KEY_ENV}""#)
        } else {
            String::new()
        };
        format!(
            r#"model_providers.{}={{name="Roomify",base_url="{}",wire_api="responses",requires_openai_auth=false{auth}}}"#,
            self.id, self.base
        )
    }
    fn configure(self, cmd: &mut tokio::process::Command, key: &[u8]) -> Result<(), &'static str> {
        if self.keyed {
            if key.is_empty() || key.len() > 8192 || !key.iter().all(u8::is_ascii_graphic) {
                return Err(session::OFFLINE);
            }
            cmd.env(
                KEY_ENV,
                std::str::from_utf8(key).map_err(|_| session::OFFLINE)?,
            );
        } else if !key.is_empty() {
            return Err(session::OFFLINE);
        }
        for setting in [
            &format!("model_provider=\"{}\"", self.id()),
            &self.config(),
            "analytics.enabled=false",
            "check_for_update_on_startup=false",
            "history.persistence=\"none\"",
            "web_search=\"disabled\"",
            "features.shell_snapshot=false",
            "features.hooks=false",
            "features.codex_hooks=false",
            "features.plugins=false",
            "features.apps=false",
            "shell_environment_policy.inherit=\"core\"",
            "shell_environment_policy.exclude=[\"ROOMIFY_PROVIDER_API_KEY\"]",
        ] {
            cmd.args(["-c", setting]);
        }
        Ok(())
    }
    pub(super) fn verify(self, result: &Value) -> Result<(), &'static str> {
        if result["modelProvider"] != self.id() {
            return Err("Le moteur n’a pas confirmé le fournisseur choisi. Envoi annulé.");
        }
        Ok(())
    }
    pub async fn prepare(
        self,
        runtime: &dyn Provider,
        account: &str,
        provider: &str,
        req: &session::Request,
    ) -> Result<(tokio::process::Command, std::fs::File, String), String> {
        if !runtime.descriptor().capabilities.agent_runtime
            || req.full
            || req.automatic
            || req.thread.is_some()
            || req.model.as_ref().is_none_or(|m| m.is_empty())
        {
            return Err("Agent indisponible. Vérifiez le moteur et le modèle.".into());
        }
        let (mut cmd, guard, version) = runtime
            .agent_command(account, provider)
            .await
            .map_err(|_| "Vérifiez la CLI Codex approuvée.")?;
        // A project must not supply configuration, startup commands or a
        // competing route to a subprocess which receives an API key.
        if self.keyed && has_project_config(std::path::Path::new(&req.cwd)) {
            return Err("Configuration Codex du projet détectée ou inaccessible. Utilisez le chat direct pour protéger la clé.".into());
        }
        let secret = if self.keyed {
            crate::secrets::retrieve(account).map_err(|_| session::OFFLINE)?
        } else {
            zeroize::Zeroizing::new(Vec::new())
        };
        self.configure(&mut cmd, &secret)?;
        cmd.current_dir(&req.cwd);
        if req.write && cfg!(windows) {
            if !session::supports_mxc(&version) {
                return Err("Bac à sable Windows incompatible.".into());
            }
            cmd.args(["-c", r#"windows.sandbox="mxc""#]);
        }
        Ok((cmd, guard, version))
    }
    pub async fn exchange(
        self,
        out: impl AsyncRead + Unpin,
        input: impl AsyncWrite + Unpin,
        req: session::Request,
        rx: mpsc::Receiver<session::Control>,
        emit: impl FnMut(Value) -> Result<(), &'static str>,
    ) -> Result<String, &'static str> {
        session::routed(out, input, req, rx, emit, cfg!(windows), Some(self)).await
    }
}
#[test]
fn routes_are_closed_and_must_be_confirmed() {
    use serde_json::json;
    for origin in [
        "https://example.com/v1",
        "http://127.0.0.1:1234/v1/other",
        "http://localhost:11434/v1",
    ] {
        assert!(Target::from_origin(origin).is_none());
    }
    for &(_, url, keyed) in ROUTES {
        let target = Target::from_origin(url).unwrap();
        assert!(target.verify(&json!({"modelProvider":target.id()})).is_ok());
        assert!(target.verify(&json!({"modelProvider":"openai"})).is_err());
        assert!(target.verify(&json!({})).is_err());
        assert!(target.config().contains("requires_openai_auth=false"));
        assert_eq!(target.config().contains("env_key"), keyed);
        let mut cmd = tokio::process::Command::new("not-executed");
        let fixture = b"synthetic-agent-secret";
        assert!(target
            .configure(&mut cmd, if keyed { fixture } else { &[] })
            .is_ok());
        let args = cmd
            .as_std()
            .get_args()
            .map(|a| a.to_string_lossy())
            .collect::<Vec<_>>()
            .join(" ");
        assert!(!args.contains("synthetic-agent-secret"));
        assert!(args.contains("shell_environment_policy.exclude"));
        assert_eq!(cmd.as_std().get_envs().any(|(n, _)| n == KEY_ENV), keyed);
        assert!(target
            .configure(&mut cmd, if keyed { &[] } else { fixture })
            .is_err());
    }
}

fn has_project_config(cwd: &std::path::Path) -> bool {
    for dir in cwd.ancestors() {
        // Include hidden files and broken symlinks. Do not open configuration.
        if !matches!(dir.join(".codex/config.toml").symlink_metadata(),Err(e) if e.kind()==std::io::ErrorKind::NotFound)
        {
            return true;
        }
        if dir.join(".git").exists() {
            break;
        }
    }
    false
}

#[test]
fn keyed_runtime_refuses_custom_project_config() {
    let test = tempfile::tempdir().unwrap();
    let dir = test.path();
    std::fs::create_dir(dir.join(".git")).unwrap();
    std::fs::create_dir(dir.join("nested")).unwrap();
    assert!(!has_project_config(dir));
    std::fs::create_dir(dir.join(".codex")).unwrap();
    std::fs::write(dir.join(".codex/config.toml"), "").unwrap();
    assert!(has_project_config(&dir.join("nested")));
}
