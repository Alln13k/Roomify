//! Official native tools only. No shell, no terminal transcript, no credential IO.
use super::{
    codex_discovery::{Candidate, Discovered},
    session::{Control, Request, LIMIT, STOP},
    tooling::ToolIdentity,
    *,
};
use serde_json::{json, Value};
use std::{path::PathBuf, process::Stdio, sync::Mutex, time::Duration};
use tokio::{
    io::{AsyncBufReadExt, AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt, BufReader},
    process::Command,
    sync::{mpsc, watch},
};
type Result<T> = std::result::Result<T, ProviderError>;
const BAD: ProviderError = ProviderError::OperationFailed;
pub const CURSOR: &str = "cursor.agent";
const CURSOR_NODE: &str = "48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e";
pub const GOOGLE: &str = "google.antigravity";
pub const CLAUDE: &str = "anthropic.claude-code";
pub fn supported(id: &str) -> bool {
    matches!(id, GOOGLE | CLAUDE | CURSOR)
}
fn binary(id: &str) -> &'static str {
    if id == CURSOR {
        "node.exe"
    } else if id == GOOGLE {
        "agy.exe"
    } else {
        "claude.exe"
    }
}
pub fn discover(id: &str, dirs: &[PathBuf]) -> Vec<Discovered> {
    let mut paths = std::collections::BTreeSet::new();
    for dir in dirs {
        if !dir.is_absolute() || dir.to_string_lossy().starts_with(r"\\") {
            continue;
        }
        let path = dir.join(binary(id));
        if id == CURSOR {
            #[cfg(windows)]
            if Some(&path) != crate::installer::managed_path(id).as_ref() {
                continue;
            }
            #[cfg(not(windows))]
            continue;
        }
        if path
            .symlink_metadata()
            .is_ok_and(|m| m.is_file() && !m.is_symlink())
        {
            if let Ok(p) = path.canonicalize() {
                paths.insert(p);
            }
        }
    }
    paths
        .into_iter()
        .filter_map(|path| {
            Some(Discovered {
                public: Candidate {
                    id: uuid::Uuid::new_v4().to_string(),
                    path: path.to_str()?.into(),
                },
                executable: path,
            })
        })
        .collect()
}
async fn guard(t: ToolIdentity) -> Result<std::fs::File> {
    tokio::task::spawn_blocking(move || {
        let path = PathBuf::from(&t.path);
        if path.file_name() != Some(binary(&t.provider_id).as_ref()) {
            return Err(BAD);
        }
        let (f, sha) = super::text::lock(&path)?;
        let expected = match t.provider_id.as_str() {
            CURSOR => {
                verify_cursor_tree(path.parent().ok_or(BAD)?)?;
                CURSOR_NODE
            }
            GOOGLE => "398ebccb80f95b5f181b8217efaa871d32ef98b4675b1d1188327102325e9c8b",
            CLAUDE => "b5a0a64845ce97f00069a31c10278ac5eb66dab56f186e53cd33a12ff66ea7d6",
            _ => return Err(BAD),
        };
        if sha != expected || sha != t.fingerprint {
            return Err(ProviderError::Probe(
                "Version non vérifiée. Utilisez le binaire Windows x64 indiqué dans le catalogue."
                    .into(),
            ));
        }
        Ok(f)
    })
    .await
    .map_err(|_| BAD)?
}
pub async fn init(
    id: &str,
    path: PathBuf,
    root: PathBuf,
    expected: Option<String>,
) -> Result<(Box<dyn Provider>, ToolIdentity)> {
    let t = ToolIdentity {
        provider_id: id.into(),
        path: path.to_str().ok_or(BAD)?.into(),
        fingerprint: expected.unwrap_or_else(|| {
            if id == CURSOR {
                CURSOR_NODE
            } else if id == GOOGLE {
                "398ebccb80f95b5f181b8217efaa871d32ef98b4675b1d1188327102325e9c8b"
            } else {
                "b5a0a64845ce97f00069a31c10278ac5eb66dab56f186e53cd33a12ff66ea7d6"
            }
            .into()
        }),
    };
    let _file = guard(t.clone()).await?;
    Ok((
        Box::new(Native {
            root,
            tool: t.clone(),
            running: Mutex::default(),
        }),
        t,
    ))
}
struct Native {
    root: PathBuf,
    tool: ToolIdentity,
    running: Mutex<BTreeMap<String, watch::Sender<bool>>>,
}
impl Native {
    fn cursor(&self) -> bool {
        self.tool.provider_id == CURSOR
    }
    fn google(&self) -> bool {
        self.tool.provider_id == GOOGLE
    }
    async fn catalog(&self, account: &str) -> Vec<String> {
        if !self.google() && !self.cursor() {
            return ["sonnet", "opus", "haiku"].map(String::from).to_vec();
        }
        let Ok((mut cmd, _guard)) = self.command(account).await else {
            return vec![];
        };
        #[cfg(windows)]
        cmd.creation_flags(0x08000000);
        let Ok(mut child) = cmd
            .arg("models")
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
        else {
            return vec![];
        };
        #[cfg(windows)]
        let Ok(_job) = crate::conversation::contain(&child) else {
            return vec![];
        };
        let Some(_track) = crate::process::owned::track(&child) else {
            return vec![];
        };
        let Some(stdout) = child.stdout.take() else {
            return vec![];
        };
        let read = async {
            let mut data = String::new();
            stdout.take(65537).read_to_string(&mut data).await.ok()?;
            if data.len() > 65536 || !child.wait().await.ok()?.success() {
                return None;
            }
            Some(parse_models(&data))
        };
        tokio::time::timeout(Duration::from_secs(15), read)
            .await
            .ok()
            .flatten()
            .unwrap_or_default()
    }
    async fn command(&self, account: &str) -> Result<(Command, std::fs::File)> {
        let file = guard(self.tool.clone()).await?;
        let home = crate::environment::account_home(&self.root, &self.tool.provider_id, account)
            .map_err(|_| BAD)?;
        let mut cmd = Command::new(&self.tool.path);
        cmd.env_clear().current_dir(&home).kill_on_drop(true);
        for k in [
            "SystemRoot",
            "WINDIR",
            "TEMP",
            "TMP",
            "USERPROFILE",
            "APPDATA",
            "LOCALAPPDATA",
            "ProgramData",
            "ProgramFiles",
        ] {
            if let Some(v) = std::env::var_os(k) {
                cmd.env(k, v);
            }
        }
        if let Some(root) = std::env::var_os("SystemRoot") {
            cmd.env("PATH", PathBuf::from(root).join("System32"));
        }
        if self.cursor() {
            let entry = PathBuf::from(&self.tool.path).with_file_name("index.js");
            cmd.arg(dunce::simplified(&entry))
                .env("NO_COLOR", "1")
                .env("CURSOR_INVOKED_AS", "cursor-agent.cmd")
                .env("CURSOR_CONFIG_DIR", home.join("profile"))
                .env("NO_OPEN_BROWSER", "1");
            for name in ["ComSpec", "PATHEXT"] {
                if let Some(value) = std::env::var_os(name) {
                    cmd.env(name, value);
                }
            }
            for key in [
                "HOME",
                "USERPROFILE",
                "APPDATA",
                "LOCALAPPDATA",
                "XDG_CONFIG_HOME",
                "XDG_DATA_HOME",
                "XDG_CACHE_HOME",
            ] {
                cmd.env(key, &home);
            }
        } else if !self.google() {
            cmd.env("CLAUDE_CONFIG_DIR", home.join("profile"));
        }
        Ok((cmd, file))
    }
    async fn action(&self, a: &str, action: &str) -> Result<ConnectionState> {
        let (tx, mut rx) = watch::channel(false);
        {
            let mut map = self.running.lock().map_err(|_| BAD)?;
            if map.contains_key(a) {
                return Err(ProviderError::Busy);
            }
            map.insert(a.into(), tx);
        }
        let operation = async {
            for op in [action, "status"] {
                let (mut cmd, _file) = self.command(a).await?;
                if self.cursor() {
                    cmd.arg(op);
                    if op == "status" {
                        cmd.args(["--format", "json"]);
                    }
                } else if self.google() {
                    if op == "status" {
                        cmd.args(["login", "--status"]);
                    } else {
                        cmd.arg(op);
                    }
                } else {
                    cmd.args(["auth", op]);
                }
                if op == "login" {
                    // CREATE_NEW_CONSOLE. Leave the console handles to Windows.
                    #[cfg(windows)]
                    cmd.creation_flags(0x10);
                } else {
                    cmd.stdin(Stdio::null())
                        .stdout(Stdio::null())
                        .stderr(Stdio::null());
                    #[cfg(windows)]
                    cmd.creation_flags(0x08000000);
                }
                if self.cursor() && op == "status" {
                    cmd.stdout(Stdio::piped());
                }
                let mut child = cmd.spawn().map_err(|_| BAD)?;
                #[cfg(test)]
                if self.cursor() {
                    println!("::notice::Cursor process launched");
                }
                #[cfg(windows)]
                let _job = crate::conversation::contain(&child).map_err(|_| BAD)?;
                #[cfg(windows)]
                let _tracked = crate::process::owned::track(&child).ok_or(BAD)?;
                if self.cursor() && op == "status" {
                    let mut data = Vec::new();
                    child
                        .stdout
                        .take()
                        .ok_or(BAD)?
                        .take(16385)
                        .read_to_end(&mut data)
                        .await
                        .map_err(|_| BAD)?;
                    if data.len() > 16384 || !child.wait().await.map_err(|_| BAD)?.success() {
                        return Err(BAD);
                    }
                    #[cfg(test)]
                    println!(
                        "::notice::Cursor status JSON received, {} bytes",
                        data.len()
                    );
                    return cursor_status(&data);
                }
                let code = child.wait().await.map_err(|_| BAD)?.code();
                if op == "status" {
                    return match code {
                        Some(0) => Ok(ConnectionState::Connected),
                        Some(1) => Ok(ConnectionState::Disconnected),
                        _ => Err(BAD),
                    };
                }
                if code != Some(0) {
                    return Err(BAD);
                }
            }
            Err(BAD)
        };
        let result = tokio::select! {biased;_=rx.changed()=>Err(ProviderError::Cancelled),r=tokio::time::timeout(Duration::from_secs(if action=="login"{600}else{40}),operation)=>r.unwrap_or(Err(BAD))};
        self.running.lock().map_err(|_| BAD)?.remove(a);
        result
    }
}
async fn verified_catalog(
    state: ConnectionState,
    catalog: impl std::future::Future<Output = Vec<String>>,
) -> Verification {
    let models = if state == ConnectionState::Connected {
        catalog.await
    } else {
        Vec::new()
    };
    Verification {
        state,
        models,
        features: Default::default(),
        windows: vec![],
    }
}

#[tokio::test]
async fn disconnected_verification_never_starts_model_discovery() {
    let report = verified_catalog(ConnectionState::Disconnected, async {
        panic!("no catalog process for disconnected accounts");
    })
    .await;
    assert!(report.models.is_empty());
    assert_eq!(report.state, ConnectionState::Disconnected);
    let connected =
        verified_catalog(ConnectionState::Connected, async { vec!["model".into()] }).await;
    assert_eq!(connected.models, ["model"]);
}

impl Provider for Native {
    fn descriptor(&self) -> Descriptor {
        Descriptor {
            id: self.tool.provider_id.clone(),
            name: if self.cursor() {"Cursor"} else if self.google() {
                "Antigravity CLI"
            } else {
                "Claude Code"
            }
            .into(),
            description: if self.cursor() {"Cursor Agent · Plan en bac à sable, documents sur accord, sans reprise. Un profil, isolation entre connexions non vérifiée."} else if self.google() {
                "Plan · compte Windows partagé avec agy · un seul compte · sans reprise"
            } else {
                "Documents et images sur accord · sans outils ni reprise"
            }
            .into(),
            icon: "terminal".into(),
            integration_version: "1".into(),
            available: true,
            availability: "available".into(),
            capabilities: Capabilities {
                tool_detection: true,
                account_login: true,
                status: true,
                logout: true,
                isolated_config: !self.google() && !self.cursor(),
                single_account: self.google() || self.cursor(),
                model_selection: true,
                cancellation: true,
                sandbox: self.google() || self.cursor(),
                team_plan: !self.google() && !self.cursor(),
                startup_check: true,
                streaming: true,
                documents: true,
                inline_images: !self.google() && !self.cursor(),
                text_only: true,
                ..Default::default()
            },
            install_command: None,
            installation_url: None,
        }
    }
    fn login<'a>(&'a self, a: &'a str) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(self.action(a, "login"))
    }
    fn status<'a>(&'a self, a: &'a str) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(self.action(a, "status"))
    }
    fn verify<'a>(&'a self, a: &'a str) -> ProviderFuture<'a, Verification> {
        Box::pin(async move { Ok(verified_catalog(self.status(a).await?, self.catalog(a)).await) })
    }
    fn logout<'a>(&'a self, a: &'a str) -> ProviderFuture<'a, ()> {
        Box::pin(async move {
            if self.status(a).await? == ConnectionState::Disconnected
                || self.action(a, "logout").await? == ConnectionState::Disconnected
            {
                Ok(())
            } else {
                Err(BAD)
            }
        })
    }
    fn cancel<'a>(&'a self, a: &'a str) -> ProviderFuture<'a, ()> {
        Box::pin(async move {
            self.running
                .lock()
                .map_err(|_| BAD)?
                .get(a)
                .ok_or(BAD)?
                .send(true)
                .map_err(|_| BAD)
        })
    }
    fn session_command<'a>(
        &'a self,
        a: &'a str,
    ) -> ProviderFuture<'a, (Command, std::fs::File, String)> {
        Box::pin(async move {
            let (mut c, f) = self.command(a).await?;
            if self.cursor() {
                c.args([
                    "-p",
                    "--mode",
                    "plan",
                    "--sandbox",
                    "enabled",
                    "--output-format",
                    "stream-json",
                    "--stream-partial-output",
                ]);
                return Ok((c, f, "stream-json".into()));
            }
            c.args([
                "--input-format",
                "stream-json",
                "--output-format",
                "stream-json",
                "--disable-slash-commands",
            ]);
            if self.google() {
                c.args(["--sandbox", "--mode", "plan"]);
            } else {
                c.args([
                    "-p",
                    "--verbose",
                    "--include-partial-messages",
                    "--no-session-persistence",
                    "--safe-mode",
                    "--tools",
                    "",
                    "--strict-mcp-config",
                ]);
            }
            Ok((c, f, "stream-json".into()))
        })
    }
}
const INVALID: &str = "Flux du terminal incomplet ou non reconnu.";
fn parse_models(data: &str) -> Vec<String> {
    data.lines()
        .filter_map(|line| line.split_whitespace().next())
        .filter(|s| {
            s.contains('-')
                && s.len() <= 100
                && crate::workspace::clean(s)
                && s.starts_with(|c: char| c.is_ascii_lowercase())
                && s.bytes()
                    .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || b"._-".contains(&c))
        })
        .take(128)
        .map(String::from)
        .collect()
}
#[test]
fn official_model_rows_only() {
    assert_eq!(
        parse_models("Models\ngemini-4-neon-high  Gemini 4 Neon\n--flag\n../file"),
        ["gemini-4-neon-high"]
    );
}
// Bind the entire Node distribution to the reviewed zip, not just node.exe.
// Reject extra modules and links before hashing the allow-listed files.
fn verify_cursor_tree(dir: &std::path::Path) -> Result<()> {
    use sha2::{Digest, Sha256};
    let mut hash = Sha256::new();
    let mut files = std::collections::BTreeSet::new();
    for entry in walkdir::WalkDir::new(dir).follow_root_links(false) {
        let e = entry.map_err(|_| BAD)?;
        if e.file_type().is_dir() {
            continue;
        }
        if !e.file_type().is_file() {
            return Err(BAD);
        }
        files.insert(
            e.path()
                .strip_prefix(dir)
                .map_err(|_| BAD)?
                .to_str()
                .ok_or(BAD)?
                .replace('\\', "/"),
        );
    }
    #[cfg(test)]
    println!("::notice::Cursor files enumerated");
    let names = include_str!("cursor-files.txt").lines();
    if !files.iter().map(String::as_str).eq(names.clone()) {
        #[cfg(test)]
        println!("::notice::Cursor manifest mismatch ({} files)", files.len());
        return Err(BAD);
    }
    for name in names {
        // Verbatim Windows paths require native separators in nested module names.
        let p = name
            .split('/')
            .fold(dir.to_owned(), |path, segment| path.join(segment));
        if p.canonicalize().map_err(|_| BAD)? != p {
            #[cfg(test)]
            println!("::notice::Cursor path mismatch");
            return Err(BAD);
        }
        hash.update(name.as_bytes());
        hash.update([0]);
        hash.update(super::codex::locked_fingerprint(&p)?.1);
    }
    #[cfg(test)]
    println!("::notice::Cursor files hashed");
    if format!("{:x}", hash.finalize())
        != "4747ea07202c3928b8bb58d341f25bac00d5c3a4d5f2ba6a2b6823122edc3fce"
    {
        return Err(BAD);
    }
    Ok(())
}
fn cursor_status(bytes: &[u8]) -> Result<ConnectionState> {
    #[derive(serde::Deserialize)]
    struct Status {
        #[serde(rename = "isAuthenticated")]
        authenticated: bool,
    }
    let s: Status = serde_json::from_slice(bytes).map_err(|_| BAD)?;
    Ok(if s.authenticated {
        ConnectionState::Connected
    } else {
        ConnectionState::Disconnected
    })
}
pub async fn exchange(
    google: bool,
    out: impl AsyncRead + Unpin,
    stdin: impl AsyncWrite + Unpin,
    req: Request,
    rx: mpsc::Receiver<Control>,
    emit: impl FnMut(Value) -> std::result::Result<(), &'static str>,
) -> std::result::Result<String, &'static str> {
    exchange_for(
        if google { GOOGLE } else { CLAUDE },
        out,
        stdin,
        req,
        rx,
        emit,
    )
    .await
}
pub async fn exchange_for(
    id: &str,
    out: impl AsyncRead + Unpin,
    mut stdin: impl AsyncWrite + Unpin,
    req: Request,
    mut rx: mpsc::Receiver<Control>,
    mut emit: impl FnMut(Value) -> std::result::Result<(), &'static str>,
) -> std::result::Result<String, &'static str> {
    let cursor = id == CURSOR;
    let google = id == GOOGLE;
    if req.write
        || req.full
        || req.probe_only
        || ((google || cursor) && !req.images.is_empty())
        || req
            .model
            .as_ref()
            .is_some_and(|s| s.starts_with('-') || s.is_empty() || s.len() > 100)
        || req.effort.is_some()
    {
        return Err(INVALID);
    }
    let operation = async {
        let content = if req.instructions.is_empty() {
            req.input
        } else {
            format!("{}\n\n{}", req.instructions, req.input)
        };
        let payload = if cursor {
            content
        } else {
            let input = if google {
                json!({"event":"user","message":{"content":content}})
            } else if req.images.is_empty() {
                json!({"type":"user","message":{"role":"user","content":content}})
            } else {
                let mut blocks = vec![json!({"type":"text","text":content})];
                for image in &req.images {
                    let data = image
                        .strip_prefix("data:image/png;base64,")
                        .ok_or(INVALID)?;
                    blocks.push(json!({"type":"image","source":{"type":"base64","media_type":"image/png","data":data}}));
                }
                json!({"type":"user","message":{"role":"user","content":blocks}})
            };
            input.to_string()
        };
        stdin
            .write_all(format!("{payload}\n").as_bytes())
            .await
            .map_err(|_| INVALID)?;
        stdin.shutdown().await.map_err(|_| INVALID)?;
        // Roomify's local continuity key is never sent as a provider session.
        let local = req
            .thread
            .map(|v| uuid::Uuid::parse_str(&v))
            .transpose()
            .map_err(|_| INVALID)?
            .unwrap_or_else(uuid::Uuid::new_v4);
        let mut reader = BufReader::new(out);
        let mut line = Vec::new();
        let mut answer = String::new();
        let mut started = false;
        let mut total = 0;
        for _ in 0..32768 {
            line.clear();
            let n = (&mut reader)
                .take(4_194_305)
                .read_until(b'\n', &mut line)
                .await
                .map_err(|_| INVALID)?;
            total += n;
            if !line.ends_with(b"\n") || n > 4_194_304 || total > 32 * 1024 * 1024 {
                return Err(INVALID);
            }
            let v: Value = serde_json::from_slice(&line).map_err(|_| INVALID)?;
            let kind = v[if google { "event" } else { "type" }]
                .as_str()
                .ok_or(INVALID)?;
            if !google && v["error"] == "rate_limit" {
                return Err(LIMIT);
            }
            if !google && v["error"] == "authentication_failed" {
                return Err(session::OFFLINE);
            }
            let done = kind == "result";
            if v["result"]["error"]
                .as_str()
                .is_some_and(|s| s.starts_with("invalid model selection"))
                || v["error"] == "model_not_found"
            {
                return Err("Modèle refusé ou indisponible pour ce compte.");
            }
            if let Some(model) = v["message"]["model"]
                .as_str()
                .or_else(|| v["event"]["message"]["model"].as_str())
                .or_else(|| v["result"]["model"].as_str())
                .filter(|s| {
                    s.len() <= 128
                        && crate::workspace::clean(s)
                        && s.bytes()
                            .all(|c| c.is_ascii_alphanumeric() || b"._-".contains(&c))
                })
            {
                emit(json!({"model":model}))?;
            }
            if done {
                if let Some(total) = v["result"]["usage"]["total_tokens"].as_u64().or_else(|| {
                    v["usage"]["input_tokens"]
                        .as_u64()?
                        .checked_add(v["usage"]["output_tokens"].as_u64()?)
                }) {
                    emit(json!({"usageTokens":total}))?;
                }
            }
            let delta = match (google, kind) {
                (false, "assistant") if cursor => v["message"]["content"][0]["text"].as_str(),
                (false, "result")
                    if cursor && v["subtype"] == "success" && v["is_error"] == false =>
                {
                    let result = v["result"].as_str().ok_or(INVALID)?;
                    if !answer.is_empty() && result != answer {
                        return Err(INVALID);
                    }
                    Some(result)
                }
                (false, "stream_event") if cursor => None,
                (true, "step_update") if v["step_update"]["step_type"] == "agent_response" => {
                    v["step_update"]["text_delta"].as_str()
                }
                (false, "stream_event")
                    if v["event"]["type"] == "content_block_delta"
                        && v["event"]["delta"]["type"] == "text_delta" =>
                {
                    v["event"]["delta"]["text"].as_str()
                }
                (true, "result") if v["result"]["status"] == "SUCCESS" => {
                    v["result"]["response"].as_str()
                }
                (false, "result") if v["subtype"] == "success" && v["is_error"] == false => {
                    v["result"].as_str()
                }
                (_, "result" | "error" | "control_request") => return Err(INVALID),
                _ => None,
            };
            if let Some(text) = delta.filter(|t| !t.is_empty() && (!done || answer.is_empty())) {
                if answer.len() + text.len() > 1024 * 1024 {
                    return Err(INVALID);
                }
                answer.push_str(text);
                // Inspect the boundary too, a sensitive prefix can span two frames.
                let mut start = answer.len().saturating_sub(text.len() + 128);
                while !answer.is_char_boundary(start) {
                    start += 1;
                }
                if !crate::workspace::clean(&answer[start..]) {
                    return Err(INVALID);
                }
                if !started {
                    emit(json!({"thread":local,"effectiveMode":"text"}))?;
                    started = true;
                }
                emit(json!({"delta":text}))?;
            }
            if done {
                return if started { Ok(answer) } else { Err(INVALID) };
            }
        }
        Err(INVALID)
    };
    tokio::select! {biased;_=rx.recv()=>Err(STOP),r=tokio::time::timeout(Duration::from_secs(600),operation)=>r.map_err(|_|INVALID)?}
}
#[cfg(test)]
mod tests {
    use super::*;
    #[tokio::test]
    async fn cursor_stream_and_status() {
        assert!(matches!(
            cursor_status(br#"{"isAuthenticated":false}"#),
            Ok(ConnectionState::Disconnected)
        ));
        assert!(matches!(
            cursor_status(br#"{"isAuthenticated":true}"#),
            Ok(ConnectionState::Connected)
        ));
        assert!(cursor_status(b"{}").is_err());
        let data = concat!(
            r#"{"type":"assistant","message":{"content":[{"type":"text","text":"ok"}]}}"#,
            "\n",
            r#"{"type":"result","subtype":"success","is_error":false,"result":"ok"}"#,
            "\n"
        );
        let (_tx, rx) = mpsc::channel(1);
        let mut input = vec![];
        let answer = exchange_for(CURSOR, data.as_bytes(), &mut input, req(), rx, |_| Ok(()))
            .await
            .unwrap();
        assert_eq!(answer, "ok");
        assert_eq!(input, b"Salut\n");
        let (_tx, rx) = mpsc::channel(1);
        let mut write = req();
        write.write = true;
        assert!(exchange_for(
            CURSOR,
            data.as_bytes(),
            tokio::io::sink(),
            write,
            rx,
            |_| Ok(())
        )
        .await
        .is_err());
    }
    fn req() -> Request {
        Request {
            probe_only: false,
            profile: Default::default(),
            cwd: String::new(),
            instructions: String::new(),
            input: "Salut".into(),
            thread: None,
            write: false,
            automatic: false,
            full: false,
            model: None,
            effort: None,
            images: vec![],
        }
    }
    #[test]
    fn native_account_limits_and_revocation() -> anyhow::Result<()> {
        let mut db = rusqlite::Connection::open_in_memory()?;
        crate::database::migrate(&mut db)?;
        let mut registry = builtins()?;
        for id in [CLAUDE, GOOGLE, CURSOR] {
            registry.replace(Box::new(Native {
                root: PathBuf::new(),
                tool: ToolIdentity {
                    provider_id: id.into(),
                    path: String::new(),
                    fingerprint: String::new(),
                },
                running: Mutex::default(),
            }))?;
            let first = crate::accounts::create(&db, &registry, id, "A", "account")?;
            for name in ["B", "C"] {
                let next = crate::accounts::create(&db, &registry, id, name, "account");
                if matches!(id, GOOGLE | CURSOR) {
                    assert!(matches!(
                        next,
                        Err(crate::accounts::AccountError::Provider(
                            RegistryError::Duplicate
                        ))
                    ));
                } else {
                    assert_ne!(first.id, next?.id);
                }
            }
            registry.reset_terminal(id)?;
            assert!(!registry.get(id)?.descriptor().available);
            assert!(crate::accounts::create(&db, &registry, id, "D", "account").is_err());
        }
        Ok(())
    }
    #[cfg(windows)]
    #[tokio::test]
    async fn windows_official_disconnected_status() -> anyhow::Result<()> {
        let Some(dir) = std::env::var_os("ROOMIFY_EMPTY_TOOLS") else {
            return Ok(());
        };
        let root = tempfile::tempdir()?;
        for id in [CLAUDE, GOOGLE] {
            let paths = discover(id, &[PathBuf::from(&dir)]);
            assert_eq!(paths.len(), 1);
            let (native, _) = init(
                id,
                paths[0].executable.clone(),
                root.path().to_owned(),
                None,
            )
            .await?;
            let mut profiles = std::collections::BTreeSet::new();
            for _ in 0..if id == GOOGLE { 1 } else { 3 } {
                let account = uuid::Uuid::new_v4().to_string();
                let (command, _guard, _) = native.session_command(&account).await?;
                let cmd = command.as_std();
                if id == CLAUDE {
                    let profile = cmd
                        .get_envs()
                        .find(|(k, _)| *k == "CLAUDE_CONFIG_DIR")
                        .and_then(|(_, v)| v)
                        .unwrap();
                    assert!(profiles.insert(profile.to_os_string()));
                }
                assert_eq!(
                    native.status(&account).await?,
                    ConnectionState::Disconnected
                );
            }
        }
        Ok(())
    }
    #[tokio::test]
    async fn reported_usage_and_refused_model() {
        let (_tx, rx) = mpsc::channel(1);
        let mut events = vec![];
        let result = json!({"event":"result","result":{"status":"SUCCESS","response":"ok","usage":{"total_tokens":12}}});
        let data = format!("{result}\n");
        assert_eq!(
            exchange(true, data.as_bytes(), tokio::io::sink(), req(), rx, |v| {
                events.push(v);
                Ok(())
            })
            .await,
            Ok("ok".into())
        );
        assert!(events.iter().any(|v| v["usageTokens"] == 12));
        let (_tx, rx) = mpsc::channel(1);
        let data = format!(
            "{}\n",
            json!({"event":"result","result":{"status":"ERROR","error":"invalid model selection (--model)"}})
        );
        assert_eq!(
            exchange(true, data.as_bytes(), tokio::io::sink(), req(), rx, |_| Ok(
                ()
            ))
            .await,
            Err("Modèle refusé ou indisponible pour ce compte.")
        );
    }
    #[tokio::test]
    async fn native_streams_only_visible_text() {
        for (google, frame, end) in [
            (
                true,
                json!({"event":"step_update","step_update":{"step_type":"agent_response","text_delta":"ok"}}),
                json!({"event":"result","result":{"status":"SUCCESS","response":"ok"}}),
            ),
            (
                false,
                json!({"type":"stream_event","event":{"type":"content_block_delta","delta":{"type":"text_delta","text":"ok"}}}),
                json!({"type":"result","subtype":"success","is_error":false,"result":"ok"}),
            ),
        ] {
            let (_tx, rx) = mpsc::channel(1);
            let mut events = vec![];
            let output = format!("{frame}\n{end}\n");
            assert_eq!(
                exchange(
                    google,
                    output.as_bytes(),
                    tokio::io::sink(),
                    req(),
                    rx,
                    |v| {
                        events.push(v);
                        Ok(())
                    }
                )
                .await,
                Ok("ok".into())
            );
            assert_eq!(events.len(), 2);
            assert_eq!(events[1], json!({"delta":"ok"}));
            let (_tx, rx) = mpsc::channel(1);
            let partial = format!("{frame}\n");
            assert_eq!(
                exchange(
                    google,
                    partial.as_bytes(),
                    tokio::io::sink(),
                    req(),
                    rx,
                    |_| Ok(())
                )
                .await,
                Err(INVALID)
            );
        }
    }
    #[tokio::test]
    async fn claude_rejects_sensitive_output_split_across_frames() {
        let frames = ["client_", "secret=synthetic"].map(|text|
            json!({"type":"stream_event","event":{"type":"content_block_delta","delta":{"type":"text_delta","text":text}}}).to_string()
        ).join("\n");
        let (_tx, rx) = mpsc::channel(1);
        let mut events = Vec::new();
        let result = exchange(
            false,
            format!("{frames}\n").as_bytes(),
            tokio::io::sink(),
            req(),
            rx,
            |event| {
                events.push(event);
                Ok(())
            },
        )
        .await;
        assert_eq!(result, Err(INVALID));
        assert!(!format!("{events:?}").contains("synthetic"));
    }

    #[tokio::test]
    async fn native_stop_disconnect_limit_crash() {
        for (frame, expect) in [
            (
                r#"{"type":"assistant","error":"authentication_failed"}"#,
                session::OFFLINE,
            ),
            (r#"{"type":"assistant","error":"rate_limit"}"#, LIMIT),
            ("broken", INVALID),
        ] {
            let (_tx, rx) = mpsc::channel(1);
            assert_eq!(
                exchange(
                    false,
                    format!("{frame}\n").as_bytes(),
                    tokio::io::sink(),
                    req(),
                    rx,
                    |_| Ok(())
                )
                .await,
                Err(expect)
            );
        }
        let (tx, rx) = mpsc::channel(1);
        tx.send(Control::Stop).await.unwrap();
        assert_eq!(
            exchange(
                true,
                tokio::io::empty(),
                tokio::io::sink(),
                req(),
                rx,
                |_| Ok(())
            )
            .await,
            Err(STOP)
        );
    }
}
