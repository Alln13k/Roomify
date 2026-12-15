//! Text-only child transport. No command, arguments, file access or environment from JSON.
use super::{
    session::{Control, Request, LIMIT, STOP},
    Capabilities, ConnectionState, Descriptor, Provider, ProviderError as Error, ProviderFuture,
    Verification,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    path::{Path, PathBuf},
    process::Stdio,
    sync::Mutex,
    time::Duration,
};
use tokio::{
    io::{AsyncBufReadExt, AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt, BufReader},
    process::Command,
    sync::{mpsc, watch},
};
type Result<T> = std::result::Result<T, Error>;
const BAD: Error = Error::OperationFailed;
const INVALID: &str = "Réponse du fournisseur texte incomplète ou invalide.";
use super::session::OFFLINE;
#[derive(Serialize, Deserialize, Clone)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Definition {
    schema_version: u8,
    id: String,
    name: String,
    protocol: String,
}
impl Definition {
    pub fn read(path: &Path, app: &Path) -> Result<Self> {
        use std::io::Read;
        if path.extension().and_then(|v| v.to_str()) != Some("json")
            || crate::attachments::sensitive(path)
        {
            return Err(BAD);
        }
        crate::attachments::validate(path, app).map_err(|_| BAD)?;
        let mut bytes = Vec::new();
        crate::attachments::open(path)
            .map_err(|_| BAD)?
            .take(4097)
            .read_to_end(&mut bytes)
            .map_err(|_| BAD)?;
        Self::parse(&bytes)
    }

    pub fn parse(bytes: &[u8]) -> Result<Self> {
        if bytes.len() > 4096 {
            return Err(BAD);
        }
        let d: Self = serde_json::from_slice(bytes).map_err(|_| BAD)?;
        if d.schema_version != 3
            || d.protocol != "roomify-text/1"
            || !d.id.starts_with("custom.text.")
            || !super::valid_id(&d.id)
            || !crate::workspace::clean(&d.id)
            || d.name.is_empty()
            || d.name.trim() != d.name
            || d.name.len() > 60
            || !d
                .name
                .chars()
                .all(|c| c.is_alphanumeric() || " -_".contains(c))
            || !crate::workspace::clean(&d.name)
        {
            return Err(BAD);
        }
        Ok(d)
    }
}
#[derive(Serialize, Deserialize, Clone)]
#[serde(deny_unknown_fields)]
pub struct Trust {
    pub definition: Definition,
    path: PathBuf,
    digest: String,
}
pub(super) fn lock(path: &Path) -> Result<(std::fs::File, String)> {
    if !path.is_absolute()
        || !crate::workspace::clean(&path.to_string_lossy())
        || !path.is_file()
        || path.extension().and_then(|v| v.to_str()) != Some("exe")
        || path.to_str().is_none_or(|s| {
            s.chars().any(|c| {
                c.is_control() || matches!(c,'\u{202a}'..='\u{202e}'|'\u{2066}'..='\u{2069}')
            })
        })
    {
        return Err(BAD);
    }
    #[cfg(windows)]
    if !matches!(dunce::simplified(path).components().next(),Some(std::path::Component::Prefix(p)) if matches!(p.kind(),std::path::Prefix::Disk(_)))
    {
        return Err(BAD);
    }
    if path.canonicalize().map_err(|_| BAD)? != path {
        return Err(BAD);
    }
    let (file, hash) = super::codex::locked_fingerprint(path)?;
    Ok((file, hash.iter().map(|b| format!("{b:02x}")).collect()))
}
pub fn restore(db: &rusqlite::Connection, root: &Path, registry: &mut super::Registry) {
    let Ok(mut query) = db.prepare("SELECT name,value FROM settings WHERE name GLOB 'text_tool:*'")
    else {
        return;
    };
    let Ok(rows) = query.query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?)))
    else {
        return;
    };
    for (key, value) in rows.flatten() {
        let Ok(trust) = serde_json::from_str::<Trust>(&value) else {
            continue;
        };
        if key != format!("text_tool:{}", trust.id()) {
            continue;
        }
        if let Ok(p) = trust.provider(root.to_owned()) {
            let _ = registry.register(p);
        }
    }
}
impl Trust {
    pub fn install(
        self,
        db: &rusqlite::Connection,
        root: &Path,
        registry: &mut super::Registry,
    ) -> std::result::Result<(), &'static str> {
        const INVALID: &str = "Enregistrement impossible.";
        let id = self.id().to_owned();
        let value = serde_json::to_string(&self).map_err(|_| INVALID)?;
        let provider = self.provider(root.to_owned()).map_err(|_| INVALID)?;
        let occupied: bool = db
            .query_row(
                "SELECT EXISTS(SELECT 1 FROM accounts WHERE provider_id=?)",
                [&id],
                |r| r.get(0),
            )
            .map_err(|_| INVALID)?;
        if occupied || registry.get(&id).is_ok() {
            return Err("Identifiant déjà utilisé. Choisissez un nouvel identifiant.");
        }
        db.execute(
            "INSERT INTO settings (name,value) VALUES (?,?)",
            rusqlite::params![format!("text_tool:{id}"), value],
        )
        .map_err(|_| INVALID)?;
        registry.register(provider).map_err(|_| INVALID)
    }

    pub fn new(definition: Definition, path: &Path) -> Result<Self> {
        let path = path.canonicalize().map_err(|_| BAD)?;
        let (_, digest) = lock(&path)?;
        Ok(Self {
            definition,
            path,
            digest,
        })
    }
    pub fn id(&self) -> &str {
        &self.definition.id
    }
    pub fn preview(&self) -> String {
        format!("{} ({}) · roomify-text/1\n{}\nSHA-256 {}\nArguments fixes : --roomify-text-v1 puis login, status, logout ou chat.\nProfil séparé par compte. Programme natif avec vos droits Windows, sans confinement de ses propres accès. N'autorisez qu'un éditeur fiable.",self.definition.name,self.id(),dunce::simplified(&self.path).display(),self.digest)
    }
    pub fn provider(self, root: PathBuf) -> Result<Box<dyn Provider>> {
        Definition::parse(&serde_json::to_vec(&self.definition).map_err(|_| BAD)?)?;
        Ok(Box::new(Text {
            root,
            trust: self,
            running: Mutex::default(),
        }))
    }
}
struct Text {
    root: PathBuf,
    trust: Trust,
    running: Mutex<HashMap<String, watch::Sender<bool>>>,
}
impl Text {
    async fn command(
        &self,
        account: &str,
        action: &'static str,
    ) -> Result<(Command, std::fs::File)> {
        let home = crate::environment::account_home(&self.root, self.trust.id(), account)
            .map_err(|_| BAD)?;
        let trust = self.trust.clone();
        let guard = tokio::task::spawn_blocking(move || {
            let (guard, digest) = lock(&trust.path)?;
            if digest != trust.digest {
                return Err(Error::Probe(
                    "Empreinte modifiée. Vérifiez le programme avant de le réimporter.".into(),
                ));
            }
            #[cfg(all(windows, not(test)))]
            if !crate::attachments::confirm(
                "Autoriser cette exécution ?",
                format!("Action : {action}\n{}", trust.preview()),
            ) {
                return Err(Error::Cancelled);
            }
            Ok(guard)
        })
        .await
        .map_err(|_| BAD)??;
        let mut cmd = Command::new(&self.trust.path);
        cmd.args(["--roomify-text-v1", action])
            .current_dir(&home)
            .env_clear()
            .kill_on_drop(true);
        for key in [
            "ROOMIFY_HOME",
            "USERPROFILE",
            "HOME",
            "APPDATA",
            "LOCALAPPDATA",
            "TEMP",
            "TMP",
        ] {
            cmd.env(key, &home);
        }
        #[cfg(windows)]
        {
            cmd.creation_flags(0x08000000);
            if let Some(root) = std::env::var_os("SystemRoot") {
                cmd.env("SystemRoot", root);
            }
        }
        Ok((cmd, guard))
    }
    async fn auth(&self, account: &str, action: &'static str) -> Result<ConnectionState> {
        let (cancel, mut rx) = watch::channel(false);
        {
            let mut map = self.running.lock().map_err(|_| BAD)?;
            if map.contains_key(account) {
                return Err(Error::Busy);
            }
            map.insert(account.to_owned(), cancel);
        }
        let result = self.run_account_action(account, action, &mut rx).await;
        self.running.lock().map_err(|_| BAD)?.remove(account);
        result
    }
    async fn run_account_action(
        &self,
        account: &str,
        action: &'static str,
        rx: &mut watch::Receiver<bool>,
    ) -> Result<ConnectionState> {
        let (mut cmd, _guard) = self.command(account, action).await?;
        if *rx.borrow() {
            return Err(Error::Cancelled);
        }
        let mut child = cmd
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|_| BAD)?;
        #[cfg(windows)]
        let _job = crate::conversation::contain(&child).map_err(|_| BAD)?;
        #[cfg(windows)]
        let _tracked = crate::process::owned::track(&child).ok_or(BAD)?;
        let mut out = child.stdout.take().ok_or(BAD)?.take(65);
        let mut bytes = Vec::new();
        let response = async {
            if out.read_to_end(&mut bytes).await.map_err(|_| BAD)? > 64
                || !child.wait().await.map_err(|_| BAD)?.success()
            {
                return Err(BAD);
            }
            let line = bytes.strip_suffix(b"\n").unwrap_or(&bytes);
            match line.strip_suffix(b"\r").unwrap_or(line) {
                b"connected" if action != "logout" => Ok(ConnectionState::Connected),
                b"disconnected" if action != "login" => Ok(ConnectionState::Disconnected),
                _ => Err(BAD),
            }
        };
        let timeout = Duration::from_secs(if action == "login" { 180 } else { 20 });
        let result = tokio::select! {
            _=rx.changed()=>Err(Error::Cancelled),
            _=tokio::time::sleep(timeout)=>Err(BAD),
            result=response=>result,
        };
        if result.is_err() {
            let _ = child.kill().await;
            let _ = child.wait().await;
        }
        result
    }
}
impl Provider for Text {
    fn descriptor(&self) -> Descriptor {
        Descriptor {
            id: self.trust.id().into(),
            name: format!("{} · Texte", self.trust.definition.name),
            description: "Texte uniquement · vérification manuelle · programme approuvé".into(),
            icon: "terminal".into(),
            integration_version: "3".into(),
            available: true,
            availability: "available".into(),
            capabilities: Capabilities {
                account_login: true,
                status: true,
                logout: true,
                isolated_config: true,
                streaming: true,
                cancellation: true,
                text_only: true,
                ..Default::default()
            },
            install_command: None,
            installation_url: None,
        }
    }
    fn login<'a>(&'a self, a: &'a str) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(self.auth(a, "login"))
    }
    fn status<'a>(&'a self, a: &'a str) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(self.auth(a, "status"))
    }
    fn verify<'a>(&'a self, a: &'a str) -> ProviderFuture<'a, Verification> {
        Box::pin(async move {
            Ok(Verification {
                state: self.status(a).await?,
                models: vec![],
                features: Default::default(),
                windows: vec![],
            })
        })
    }
    fn logout<'a>(&'a self, a: &'a str) -> ProviderFuture<'a, ()> {
        Box::pin(async move { self.auth(a, "logout").await.map(|_| ()) })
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
            let (c, f) = self.command(a, "chat").await?;
            Ok((c, f, "roomify-text/1".into()))
        })
    }
}
#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "camelCase", deny_unknown_fields)]
enum Frame {
    Started { thread: uuid::Uuid },
    Delta { text: String },
    Done {},
    Limit {},
    Disconnected {},
}
pub async fn exchange(
    r: impl AsyncRead + Unpin,
    mut w: impl AsyncWrite + Unpin,
    req: Request,
    mut controls: mpsc::Receiver<Control>,
    mut emit: impl FnMut(Value) -> std::result::Result<(), &'static str>,
) -> std::result::Result<String, &'static str> {
    if req.write
        || req.full
        || !req.images.is_empty()
        || req.model.is_some()
        || req.effort.is_some()
    {
        return Err(INVALID);
    }
    let previous = req
        .thread
        .map(|v| uuid::Uuid::parse_str(&v))
        .transpose()
        .map_err(|_| INVALID)?;
    let mut reader = BufReader::new(r);
    let operation = async {
        let mut line = serde_json::to_vec(
            &json!({"message":req.input,"instructions":req.instructions,"thread":previous}),
        )
        .map_err(|_| INVALID)?;
        line.push(b'\n');
        w.write_all(&line).await.map_err(|_| INVALID)?;
        w.shutdown().await.map_err(|_| INVALID)?;
        let mut answer = String::new();
        let mut started = false;
        for _ in 0..32768 {
            line.clear();
            let n = (&mut reader)
                .take(65537)
                .read_until(b'\n', &mut line)
                .await
                .map_err(|_| INVALID)?;
            if n > 65536 || !line.ends_with(b"\n") {
                return Err(INVALID);
            }
            match serde_json::from_slice(&line).map_err(|_| INVALID)? {
                Frame::Started { thread }
                    if !started && !thread.is_nil() && previous.is_none_or(|p| p == thread) =>
                {
                    started = true;
                    emit(json!({"thread":thread,"effectiveMode":"text"}))?
                }
                Frame::Delta { text }
                    if started && !text.is_empty() && answer.len() + text.len() <= 1024 * 1024 =>
                {
                    answer.push_str(&text);
                    emit(json!({"delta":text}))?
                }
                Frame::Done {} if started && !answer.is_empty() => return Ok(answer),
                Frame::Limit {} => return Err(LIMIT),
                Frame::Disconnected {} => return Err(OFFLINE),
                _ => return Err(INVALID),
            }
        }
        Err(INVALID)
    };
    tokio::select! {biased; _=controls.recv()=>Err(STOP),result=tokio::time::timeout(Duration::from_secs(600),operation)=>result.map_err(|_|INVALID)?}
}

#[cfg(test)]
mod tests {
    use super::*;
    const DOC: &[u8] = include_bytes!("../../../docs/provider.text.json");
    fn request() -> Request {
        Request {
            probe_only: false,
            profile: Default::default(),
            cwd: "private".into(),
            instructions: "visible".into(),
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
    fn trust_reopens_without_execution_or_account_reassignment() -> anyhow::Result<()> {
        let dir = tempfile::tempdir_in(std::env::current_dir()?)?;
        let root = dir.path().join("app");
        let files = dir.path().join("imports");
        std::fs::create_dir(&root)?;
        std::fs::create_dir(&files)?;
        let file = files.join("provider.json");
        std::fs::write(&file, DOC)?;
        let sensitive = files.join("credentials.json");
        std::fs::write(&sensitive, DOC)?;
        assert!(Definition::read(&sensitive, &root).is_err());
        let exe = files.join("program.exe");
        std::fs::write(&exe, b"inert test file")?;
        let trust = Trust::new(Definition::read(&file, &root)?, &exe)?;
        let mut db = rusqlite::Connection::open_in_memory()?;
        crate::database::migrate(&mut db)?;
        let mut registry = super::super::builtins()?;
        trust
            .clone()
            .install(&db, &root, &mut registry)
            .map_err(anyhow::Error::msg)?;
        crate::accounts::create(&db, &registry, trust.id(), "Compte A", "account")?;
        let mut reopened = super::super::builtins()?;
        restore(&db, &root, &mut reopened);
        let caps = reopened.get(trust.id())?.descriptor().capabilities;
        assert!(caps.text_only && caps.streaming && !caps.quota && !caps.api_key);
        assert!(trust.install(&db, &root, &mut reopened).is_err());
        Ok(())
    }
    #[test]
    fn strict_text_declaration() {
        assert!(Definition::parse(DOC).is_ok());
        for (k, v) in [
            ("schemaVersion", json!(2)),
            ("arguments", json!(["cat"])),
            ("path", json!("program.exe")),
            ("env", json!({})),
            ("protocol", json!("shell")),
            ("id", json!("custom.text../bad")),
            ("id", json!("openai.codex")),
            ("name", json!("a\nb")),
        ] {
            let mut value: Value = serde_json::from_slice(DOC).unwrap();
            value[k] = v;
            assert!(Definition::parse(&serde_json::to_vec(&value).unwrap()).is_err());
        }
        assert!(Definition::parse(&[0; 4097]).is_err());
    }
    #[tokio::test]
    async fn limit_logout_crash_partial_output_and_untrusted_frames() {
        let (_tx, rx) = mpsc::channel(1);
        let mut seen = false;
        let bytes=b"{\"type\":\"started\",\"thread\":\"12345678-2222-4444-8888-222222222222\"}\n{\"type\":\"delta\",\"text\":\"avant panne\"}\n";
        assert_eq!(
            exchange(&bytes[..], tokio::io::sink(), request(), rx, |e| {
                seen |= e["delta"] == "avant panne";
                Ok(())
            })
            .await,
            Err(INVALID)
        );
        assert!(seen);
        for (frame, err) in [
            ("limit", LIMIT),
            ("disconnected", OFFLINE),
            ("done", INVALID),
            ("command", INVALID),
        ] {
            let (_tx, rx) = mpsc::channel(1);
            let data = format!("{{\"type\":\"{frame}\"}}\n");
            assert_eq!(
                exchange(
                    data.as_bytes(),
                    tokio::io::sink(),
                    request(),
                    rx,
                    |_| panic!()
                )
                .await,
                Err(err)
            );
        }
    }
    #[tokio::test]
    async fn native_text_client_two_homes_stream_stop_and_fingerprint() -> anyhow::Result<()> {
        let root = tempfile::tempdir()?;
        let src = root.path().join("client.rs");
        let exe = root.path().join("client.exe");
        std::fs::write(
            &src,
            r##"
 use std::{env,fs,io};
 fn main(){
 assert_eq!(env::var("ROOMIFY_HOME").unwrap(), env::var("HOME").unwrap());
 assert!(env::var_os("PATH").is_none());
 assert_eq!(env::args().nth(1).unwrap(),"--roomify-text-v1");
 match env::args().nth(2).unwrap().as_str(){
 "login"=>fs::write("active",[]).unwrap(),
 "logout"=>fs::remove_file("active").unwrap(),
 "status"=>(),
 "chat"=>{
 let mut buf=String::new();
 io::stdin().read_line(&mut buf).unwrap();
 assert!(!buf.contains("private")&&buf.contains("visible")&&buf.contains("Salut"));
 println!(r#"{{"type":"started","thread":"12345678-2222-4444-8888-222222222222"}}"#);
 println!(r#"{{"type":"delta","text":"Bon"}}"#);
 if fs::metadata("wait").is_ok(){std::thread::park();}
 println!(r#"{{"type":"delta","text":"jour"}}"#);
 println!(r#"{{"type":"done"}}"#);
 return
 },
 _=>panic!()
 }
 println!("{}",if fs::metadata("active").is_ok(){"connected"}else{"disconnected"});
 }
 "##,
        )?;
        assert!(std::process::Command::new("rustc")
            .current_dir(root.path())
            .arg(src)
            .arg("-o")
            .arg(&exe)
            .status()?
            .success());
        let p = Trust::new(Definition::parse(DOC)?, &exe)?.provider(root.path().to_owned())?;
        let a = uuid::Uuid::new_v4().to_string();
        let b = uuid::Uuid::new_v4().to_string();
        assert!(matches!(p.login(&a).await?, ConnectionState::Connected));
        assert!(matches!(p.status(&b).await?, ConnectionState::Disconnected));
        p.login(&b).await?;
        let c = uuid::Uuid::new_v4().to_string();
        assert!(matches!(p.status(&c).await?, ConnectionState::Disconnected));
        p.login(&c).await?;
        p.logout(&a).await?;
        assert!(matches!(p.status(&a).await?, ConnectionState::Disconnected));
        assert!(matches!(p.status(&c).await?, ConnectionState::Connected));
        p.logout(&c).await?;
        assert!(matches!(p.status(&c).await?, ConnectionState::Disconnected));
        assert!(matches!(
            p.verify(&b).await?.state,
            ConnectionState::Connected
        ));
        for stop in [false, true] {
            let (mut cmd, _guard, _) = p.session_command(&b).await?;
            if stop {
                std::fs::write(
                    crate::environment::account_home(root.path(), &p.descriptor().id, &b)?
                        .join("wait"),
                    [],
                )?;
            }
            let mut child = cmd.stdin(Stdio::piped()).stdout(Stdio::piped()).spawn()?;
            #[cfg(windows)]
            let _job = crate::conversation::contain(&child).map_err(anyhow::Error::msg)?;
            let (tx, rx) = mpsc::channel(1);
            let mut events = vec![];
            let result = exchange(
                child.stdout.take().unwrap(),
                child.stdin.take().unwrap(),
                request(),
                rx,
                |v| {
                    if stop && v["delta"] == "Bon" {
                        tx.try_send(Control::Stop).unwrap()
                    }
                    events.push(v);
                    Ok(())
                },
            )
            .await;
            let _ = child.kill().await;
            child.wait().await?;
            assert!(child.try_wait()?.is_some());
            assert_eq!(events[1]["delta"], "Bon");
            if stop {
                assert_eq!(result, Err(STOP));
            } else {
                assert_eq!(result, Ok("Bonjour".into()));
            }
        }
        std::fs::write(&exe, b"modified")?;
        assert!(p.session_command(&b).await.is_err());
        Ok(())
    }
}
