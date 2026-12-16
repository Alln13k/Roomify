use crate::workspace_error::Kind;
use anyhow::{ensure, Result};
use rusqlite::{params, Connection};
use serde_json::{json, Value};
#[cfg(test)]
use std::fs;
use std::path::{Path, PathBuf};
use uuid::Uuid;

pub fn checked(path: &Path, app: &Path) -> Result<PathBuf> {
    ensure!(
        path.is_absolute() && path.parent().is_some() && path.is_dir(),
        Kind::Protected
    );
    #[cfg(windows)]
    ensure!(
        matches!(path.components().next(),Some(std::path::Component::Prefix(p)) if matches!(p.kind(),std::path::Prefix::Disk(_) | std::path::Prefix::VerbatimDisk(_))),
        "Disque local requis"
    );
    for part in path.ancestors() {
        crate::environment::validate_component(part).map_err(|_| Kind::Link)?;
    }
    let root = path.canonicalize()?;
    let mut forbidden = vec![app.canonicalize()?];
    #[cfg(windows)]
    {
        for k in [
            "SystemRoot",
            "ProgramFiles",
            "ProgramFiles(x86)",
            "ProgramData",
            "APPDATA",
            "LOCALAPPDATA",
        ] {
            if let Some(p) = std::env::var_os(k).and_then(|v| PathBuf::from(v).canonicalize().ok())
            {
                forbidden.push(p)
            }
        }
        forbidden.push(
            std::env::current_exe()?
                .canonicalize()?
                .parent()
                .unwrap()
                .to_owned(),
        );
    }
    #[cfg(unix)]
    forbidden.push(PathBuf::from("/etc"));
    #[cfg(target_os = "macos")]
    {
        forbidden.extend(
            [
                "/System",
                "/Library",
                "/Applications",
                "/usr",
                "/bin",
                "/sbin",
                "/private/etc",
                "/private/var/db",
                "/Volumes",
                "/opt",
                "/dev",
            ]
            .map(PathBuf::from),
        );
        if let Some(home) = std::env::var_os("HOME") {
            let home = PathBuf::from(home);
            for name in ["Library", ".ssh", ".aws", ".codex", ".gnupg", ".config"] {
                forbidden.push(home.join(name));
            }
        }
    }
    #[cfg(target_os = "linux")]
    {
        forbidden.extend(
            [
                "/usr", "/bin", "/lib", "/lib64", "/sbin", "/boot", "/sys", "/proc", "/dev",
                "/run", "/mnt", "/media", "/opt", "/var", "/root",
            ]
            .map(PathBuf::from),
        );
        if let Some(home) = std::env::var_os("HOME") {
            let home = PathBuf::from(home);
            for name in [".ssh", ".aws", ".codex", ".gnupg", ".config", ".local"] {
                forbidden.push(home.join(name));
            }
        }
    }
    for p in forbidden {
        let lower = |s: &Path| PathBuf::from(s.to_string_lossy().to_lowercase());
        ensure!(
            !lower(&root).starts_with(lower(&p)) && !lower(&p).starts_with(lower(&root)),
            Kind::Protected
        );
    }
    Ok(root)
}
#[test]
fn rejects_standalone_google_keys_without_matching_words() {
    let sample = format!("AI{}{}", "za", "X".repeat(35));
    assert!(!clean(&format!("message {sample}.")));
    assert!(clean("Aiza décrit le projet"));
}

pub fn clean(text: &str) -> bool {
    let s = text.to_ascii_lowercase();
    !s.contains('\0')
        && !text.match_indices("AIza").any(|(i, _)| {
            text.as_bytes().get(i + 4..i + 39).is_some_and(|tail| {
                tail.iter()
                    .all(|c| c.is_ascii_alphanumeric() || b"-_".contains(c))
            })
        })
        && ![
            "sk-",
            "ghp_",
            "oc_sk_",
            "oc_at_",
            "gho_",
            "ghs_",
            "xoxb-",
            "xoxp-",
            "akia",
            "id_token",
            "client_secret",
            "api-key",
            "password:",
            "token=",
            "token:",
            "-----begin",
            "ssh-rsa ",
            "github_pat_",
            "bearer ",
            "private key",
            "access_token",
            "refresh_token",
            "api_key",
            "apikey",
            "password=",
            "secret=",
            "authorization:",
            "eyjh",
        ]
        .iter()
        .any(|k| s.contains(k))
        && !text.lines().any(|l| {
            l.trim().split_once('=').is_some_and(|(k, _)| {
                !k.is_empty()
                    && k.bytes()
                        .all(|c| c.is_ascii_uppercase() || c == b'_' || c.is_ascii_digit())
            })
        })
}
// Historical volume policies are only used by migration/regression fixtures.
#[cfg(test)]
pub use legacy::*;
#[cfg(test)]
mod legacy {
    use super::*;
    #[derive(serde::Serialize, serde::Deserialize, Clone)]
    #[serde(rename_all = "camelCase", deny_unknown_fields)]
    pub struct Limits {
        pub files: usize,
        pub bytes: u64,
        pub confirm_tokens: u64,
    }
    impl Default for Limits {
        fn default() -> Self {
            Self {
                files: 128,
                bytes: 524288,
                confirm_tokens: 16384,
            }
        }
    }
    impl Limits {
        pub fn validate(&self) -> Result<()> {
            ensure!(
                (1..=4096).contains(&self.files)
                    && (1024..=33554432).contains(&self.bytes)
                    && self.confirm_tokens > 0
                    && self.confirm_tokens <= 524288,
                Kind::Size
            );
            Ok(())
        }
    }
    pub fn references(files: &[(String, String)]) -> Vec<&str> {
        files.iter().map(|(n, _)| n.as_str()).collect()
    }
    pub fn technical() -> Limits {
        Limits {
            files: 4096,
            bytes: 32 * 1024 * 1024,
            confirm_tokens: 1,
        }
    }
    #[cfg(test)]
    pub fn limits(db: &Connection) -> Result<Limits> {
        use rusqlite::OptionalExtension;
        let v: Option<String> = db
            .query_row(
                "SELECT value FROM settings WHERE name='context_limits'",
                [],
                |r| r.get(0),
            )
            .optional()?;
        let mut value = v
            .map(|v| serde_json::from_str::<Limits>(&v))
            .transpose()?
            .unwrap_or_default();
        // Retire les anciennes préférences de volume, garde les garde-fous Rust.
        value.files = 512;
        value.bytes = 2097152;
        value.validate()?;
        Ok(value)
    }
    pub fn context(root: &Path, paths: &[String]) -> Result<Vec<(String, String)>> {
        context_with(
            root,
            paths,
            &Limits {
                files: 32,
                bytes: 65536,
                confirm_tokens: 16384,
            },
        )
    }
    pub fn context_with(
        root: &Path,
        paths: &[String],
        limits: &Limits,
    ) -> Result<Vec<(String, String)>> {
        use std::io::Read;
        let mut result = vec![];
        let mut left = limits.bytes;
        limits.validate()?;
        ensure!(paths.len() <= limits.files, Kind::Count);
        for name in paths {
            ensure!(name.len() <= 1024 && !name.contains(':'), Kind::Outside);
            ensure!(clean(name), Kind::Sensitive);
            let mut path = root.to_owned();
            for part in Path::new(name).components() {
                let std::path::Component::Normal(part) = part else {
                    anyhow::bail!(Kind::Outside)
                };
                let n = part.to_string_lossy().to_lowercase();
                ensure!(
                    !n.starts_with('.')
                        && !n.ends_with(".pem")
                        && !n.ends_with(".key")
                        && !n.contains("credentials")
                        && !n.contains("secret")
                        && n != "id_rsa",
                    Kind::Sensitive
                );
                path.push(part);
                let m = fs::symlink_metadata(&path)?;
                ensure!(!m.is_symlink(), Kind::Link);
                #[cfg(windows)]
                {
                    use std::os::windows::fs::MetadataExt;
                    ensure!(m.file_attributes() & 0x400 == 0, Kind::Link);
                }
            }
            ensure!(
                path.canonicalize()?.starts_with(root) && path.is_file(),
                Kind::Outside
            );
            let mut body = String::new();
            fs::File::open(path)?
                .take(left + 1)
                .read_to_string(&mut body)
                .map_err(|_| Kind::Binary)?;
            ensure!(!body.contains('\0'), Kind::Binary);
            ensure!(body.len() as u64 <= left, Kind::Size);
            ensure!(clean(&body), Kind::Sensitive);
            left -= body.len() as u64;
            result.push((name.clone(), body));
        }
        Ok(result)
    }
}
pub fn project_refs(root: &Path, app: &Path, data: &str) -> Result<Vec<String>> {
    let names: Vec<String> = serde_json::from_str(data)?;
    for name in &names {
        ensure!(
            clean(name)
                && !name.contains(':')
                && Path::new(name)
                    .components()
                    .all(|c| matches!(c, std::path::Component::Normal(_))),
            Kind::Outside
        );
        crate::attachments::validate(&root.join(name), app).map_err(|_| Kind::Link)?;
    }
    Ok(names)
}
#[derive(serde::Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase", deny_unknown_fields)]
pub enum Action {
    List,
    Preview {
        id: String,
    },
    Create,
    Open {
        id: String,
    },
    Edit {
        id: String,
        name: String,
        instructions: String,
        account: Option<String>,
    },
    Forget {
        id: String,
    },
    New {
        id: String,
        title: String,
    },
    Rename {
        id: String,
        title: String,
    },
    Pin {
        id: String,
    },
    Delete {
        id: String,
    },
    #[serde(skip_deserializing)]
    Attach {
        id: String,
        folder: bool,
    },
    Detach {
        id: String,
        name: String,
    },
    Suggest {
        id: String,
    },
    Transfer {
        id: String,
    },
    Threshold {
        value: Option<usize>,
    },
    History {
        id: String,
    },
    Earlier {
        id: String,
        before: i64,
    },
    Search {
        query: String,
    },
}
fn rows(db: &Connection, sql: &str, arg: &str) -> Result<Value> {
    let mut st = db.prepare(sql)?;
    let list = st
        .query_map([arg], |r| r.get::<_, String>(0))?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(serde_json::from_str(&format!("[{}]", list.join(",")))?)
}
pub fn apply(
    db: &Connection,
    app: &Path,
    action: Action,
    selection: Option<PathBuf>,
) -> Result<Value> {
    use Action::*;
    let uid = Uuid::new_v4().to_string();
    let label = |s: &str| !s.trim().is_empty() && s.len() <= 160 && clean(s);
    let id_ok = |s: &str| Uuid::parse_str(s).is_ok();
    let mut selected = None;
    match &action {
        Action::Rename { id, .. } | Action::Delete { id } | Action::Pin { id } => ensure!(
            db.query_row(
                "SELECT EXISTS(SELECT 1 FROM conversations WHERE id=?)",
                [id],
                |r| r.get::<_, bool>(0)
            )?,
            Kind::Missing
        ),
        Action::New { id, .. } | Action::Forget { id } | Action::Edit { id, .. } => ensure!(
            db.query_row(
                "SELECT EXISTS(SELECT 1 FROM projects WHERE id=?)",
                [id],
                |r| r.get::<_, bool>(0)
            )?,
            Kind::Missing
        ),
        _ => {}
    }
    match action {
        List => {}
        Preview { id } => {
            let (folder,refs):(String,String)=db.query_row("SELECT folder,context FROM conversations JOIN projects ON project=projects.id WHERE conversations.id=?",[id],|r|Ok((r.get(0)?,r.get(1)?)))?;
            let root = checked(Path::new(&folder), app)?;
            let names = project_refs(&root, app, &refs)?;
            let bytes = json!(names).to_string().len();
            return Ok(json!({"files":names.len(),"bytes":bytes,"tokens":bytes.div_ceil(4)}));
        }
        Create => {
            let Some(dir) = selection else {
                return Ok(Value::Null);
            };
            let path = checked(&dir, app)?;
            let name = path.file_name().and_then(|v| v.to_str()).unwrap_or("");
            ensure!(label(name), Kind::Name);
            let path = path
                .to_str()
                .ok_or_else(|| anyhow::anyhow!("Chemin invalide"))?;
            selected=Some(db.query_row("INSERT INTO projects(id,name,folder) VALUES(?1,?2,?3) ON CONFLICT(folder) DO UPDATE SET opened=CURRENT_TIMESTAMP RETURNING id",params![uid,name,path],|r|r.get::<_,String>(0))?);
        }
        Open { id } => {
            ensure!(id_ok(&id));
            let folder: String =
                db.query_row("SELECT folder FROM projects WHERE id=?", [&id], |r| {
                    r.get(0)
                })?;
            checked(Path::new(&folder), app)?;
            db.execute(
                "UPDATE projects SET opened=CURRENT_TIMESTAMP WHERE id=?",
                [&id],
            )?;
            selected = Some(id);
        }
        Edit {
            id,
            name,
            instructions,
            account,
        } => {
            ensure!(id_ok(&id) && label(&name), Kind::Name);
            ensure!(
                instructions.len() <= 8192 && clean(&instructions),
                Kind::Sensitive
            );
            if let Some(a) = &account {
                ensure!(
                    id_ok(a)
                        && db.query_row(
                            "SELECT EXISTS(SELECT 1 FROM accounts WHERE enabled AND lifecycle='active' AND id=?)",
                            [a],
                            |r| r.get::<_, bool>(0)
                        )?,
                    Kind::Account
                );
            }
            ensure!(
                db.execute(
                    "UPDATE projects SET name=?,instructions=?,account=? WHERE id=?",
                    params![name.trim(), instructions, account, id]
                )? == 1
            );
        }
        Forget { id } => {
            ensure!(id_ok(&id));
            db.execute("DELETE FROM projects WHERE id=?", [id])?;
        }
        New { id, title } => {
            ensure!(id_ok(&id) && label(&title), Kind::Name);
            db.execute(
                "INSERT INTO conversations(id,project,title) VALUES(?,?,?)",
                params![uid, id, title.trim()],
            )?;
            selected = Some(uid);
        }
        Rename { id, title } => {
            ensure!(id_ok(&id) && label(&title), Kind::Name);
            db.execute(
                "UPDATE conversations SET title=? WHERE id=?",
                params![title.trim(), id],
            )?;
        }
        Pin { id } => {
            ensure!(id_ok(&id));
            db.execute("UPDATE conversations SET pinned=1-pinned WHERE id=?", [id])?;
        }
        Delete { id } => {
            ensure!(id_ok(&id));
            db.execute("DELETE FROM conversations WHERE id=?", [id])?;
        }
        Suggest { id } => {
            ensure!(id_ok(&id));
            return Ok(json!(crate::continuity::reserve(db, &id)?));
        }
        Transfer { id } => {
            ensure!(id_ok(&id));
            return Ok(
                json!({"summary":crate::continuity::summary(db,&id)?,"threshold":crate::continuity::threshold(db)?}),
            );
        }
        Threshold { value } => {
            if let Some(n) = value {
                ensure!((1..=524288).contains(&n));
                db.execute(
                    "INSERT OR REPLACE INTO settings(name,value) VALUES('transfer_threshold',?)",
                    [n],
                )?;
            }
            return Ok(json!(crate::continuity::threshold(db)?));
        }
        History { .. } | Earlier { .. } => {
            let (id, before) = match action {
                History { id } => (id, i64::MAX),
                Earlier { id, before } => (id, before),
                _ => unreachable!(),
            };
            ensure!(id_ok(&id) && before > 0);
            let mut query=db.prepare("SELECT json_object('messageId',m.id,'mode',m.effective_mode,'model',m.actual_model,'activity',json(m.activity),'role',m.role,'body',m.body,'created',m.created,'session',s.id,'account',s.label,'provider',s.provider_name,'providerId',s.provider,'reason',s.reason) FROM messages m LEFT JOIN provider_sessions s ON s.id=m.session WHERE m.conversation=?1 AND m.id<?2 ORDER BY m.id DESC LIMIT 50")?;
            let mut page = Vec::new();
            for row in query.query_map(rusqlite::params![id, before], |r| r.get::<_, String>(0))? {
                page.push(serde_json::from_str(&row?)?);
            }
            page.reverse();
            return Ok(Value::Array(page));
        }
        Search { query } => {
            ensure!(query.len() <= 160);
            use rusqlite::functions::FunctionFlags;
            db.create_scalar_function(
                "roomify_lower",
                1,
                FunctionFlags::SQLITE_UTF8
                    | FunctionFlags::SQLITE_DETERMINISTIC
                    | FunctionFlags::SQLITE_DIRECTONLY,
                |ctx| Ok(ctx.get::<String>(0)?.to_lowercase()),
            )?;
            return rows(db,"SELECT json_quote(id) FROM conversations c WHERE instr(roomify_lower(title),?1) OR EXISTS(SELECT 1 FROM messages WHERE conversation=c.id AND instr(roomify_lower(body),?1))",&query.to_lowercase());
        }
        Attach { ref id, .. } | Detach { ref id, .. } => {
            ensure!(id_ok(id));
            let (folder,data):(String,String)=db.query_row("SELECT folder,context FROM conversations JOIN projects ON project=projects.id WHERE conversations.id=?",[id],|r|Ok((r.get(0)?,r.get(1)?)))?;
            let mut names: Vec<String> = serde_json::from_str(&data)?;
            if let Detach { ref name, .. } = action {
                names.retain(|n| n != name)
            } else {
                let Some(path) = selection else {
                    return Ok(Value::Null);
                };
                let root = checked(Path::new(&folder), app)?;
                let relative = path
                    .strip_prefix(dunce::simplified(&root))
                    .or_else(|_| path.strip_prefix(&root))
                    .map_err(|_| Kind::Outside)?;
                let name = relative.to_str().ok_or(Kind::Name)?;
                ensure!(!name.is_empty() && clean(name), Kind::Sensitive);
                crate::attachments::validate(&path, app).map_err(|_| Kind::Link)?;
                names.push(name.into());
                names.sort();
                names.dedup();
                project_refs(&root, app, &serde_json::to_string(&names)?)?;
            }
            db.execute(
                "UPDATE conversations SET context=? WHERE id=?",
                params![serde_json::to_string(&names)?, id],
            )?;
        }
    }
    let projects=rows(db,"SELECT json_object('id',id,'name',name,'folder',folder,'instructions',instructions,'account',account,'opened',opened,'created',created) FROM projects WHERE ? IS NOT NULL ORDER BY opened DESC,rowid DESC","")?;
    let chats=rows(db,"SELECT json_object('id',id,'project',project,'title',title,'pinned',pinned,'context',json(context),'owner',owner,'model',model) FROM conversations WHERE ? IS NOT NULL ORDER BY pinned DESC,updated DESC,rowid DESC","")?;
    Ok(json!({"projects":projects,"chats":chats,"selected":selected}))
}
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
#[tauri::command]
pub async fn workspace(
    state: tauri::State<'_, crate::commands::AppState>,
    action: Action,
) -> Result<Value, crate::workspace_error::Failure> {
    let selection = match action {
        Action::Create | Action::Attach { folder: true, .. } => rfd::AsyncFileDialog::new()
            .pick_folder()
            .await
            .map(|p| p.path().to_owned()),
        Action::Attach { folder: false, .. } => rfd::AsyncFileDialog::new()
            .pick_file()
            .await
            .map(|p| p.path().to_owned()),
        _ => None,
    };
    let db = state
        .db
        .lock()
        .map_err(|_| crate::workspace_error::Failure::from(anyhow::Error::new(Kind::Database)))?;
    apply(&db, &state.root, action, selection).map_err(Into::into)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn search_accented_titles_and_messages() -> Result<()> {
        let mut db = Connection::open_in_memory()?;
        crate::database::migrate(&mut db)?;
        db.execute_batch(
            "INSERT INTO projects(id,name,folder) VALUES('p','project','folder');
            INSERT INTO conversations(id,project,title) VALUES('a','p','Équipe');
            INSERT INTO messages(conversation,role,body) VALUES('a','user','façade');",
        )?;
        for query in ["équipe", "FAÇADE"] {
            assert_eq!(
                apply(
                    &db,
                    Path::new("."),
                    Action::Search {
                        query: query.into()
                    },
                    None
                )?,
                json!(["a"])
            );
        }
        Ok(())
    }
    #[test]
    fn history_cursor_handles_new_rows_without_duplicates() -> Result<()> {
        let mut db = Connection::open_in_memory()?;
        crate::database::migrate(&mut db)?;
        let id = Uuid::new_v4().to_string();
        db.execute_batch("INSERT INTO projects(id,name,folder) VALUES('p','example','folder')")?;
        db.execute(
            "INSERT INTO conversations(id,project,title) VALUES(?,'p','test')",
            [&id],
        )?;
        let insert = || {
            db.execute(
                "INSERT INTO messages(conversation,role,body) VALUES(?,'user','test')",
                [&id],
            )
        };
        for _ in 0..103 {
            insert()?;
        }
        let run = |a| apply(&db, Path::new("."), a, None);
        let first = run(Action::History { id: id.clone() })?;
        assert_eq!(first.as_array().unwrap().len(), 50);
        assert_eq!(first[0]["messageId"], 54);
        insert()?;
        let next = run(Action::Earlier {
            id: id.clone(),
            before: 54,
        })?;
        assert_eq!(next[49]["messageId"], 53);
        assert_eq!(next[0]["messageId"], 4);
        let last = run(Action::Earlier { id, before: 4 })?;
        assert_eq!(last.as_array().unwrap().len(), 3);
        assert_eq!(last[0]["messageId"], 1);
        Ok(())
    }
    #[test]
    fn upgrade_and_history() -> Result<()> {
        let mut db = Connection::open_in_memory()?;
        db.execute_batch("PRAGMA foreign_keys=ON;PRAGMA user_version=3;")?;
        for migration in [
            include_str!("../migrations/001_settings.sql"),
            include_str!("../migrations/002_accounts.sql"),
            include_str!("../migrations/003_account_lifecycle.sql"),
        ] {
            db.execute_batch(migration)?
        }
        db.execute("INSERT INTO settings VALUES('theme','dark')", [])?;
        db.execute("INSERT INTO accounts(id,provider_id,display_name,auth_method,position) VALUES('a','openai.codex','A','account',0)",[])?;
        crate::database::migrate(&mut db)?;
        assert_eq!(
            db.query_row("SELECT display_name FROM accounts", [], |r| r
                .get::<_, String>(0))?,
            "A"
        );
        let root = std::env::current_dir()?.join(Uuid::new_v4().to_string());
        let app = root.join("app");
        let dir = root.join("test");
        fs::create_dir_all(&app)?;
        fs::create_dir(&dir)?;
        assert!(checked(&app, &app).is_err());
        assert!(checked(root.ancestors().last().unwrap(), &app).is_err());
        let pid = apply(&db, &app, Action::Create, Some(dir.clone()))?["selected"]
            .as_str()
            .unwrap()
            .to_string();
        let run = |a| apply(&db, &app, a, None);
        let id = run(Action::New {
            id: pid.clone(),
            title: "Discussion".into(),
        })?["selected"]
            .as_str()
            .unwrap()
            .to_string();
        assert_eq!(
            run(Action::Pin { id: id.clone() })?["chats"][0]["pinned"],
            1
        );
        db.execute(
            "INSERT INTO messages(conversation,role,body) VALUES(?,'user','Bonjour')",
            [&id],
        )?;
        assert_eq!(
            run(Action::Search {
                query: "bonjour".into()
            })?,
            json!([id])
        );
        fs::write(dir.join("test.txt"), "exemple")?;
        apply(
            &db,
            &app,
            Action::Attach {
                id: id.clone(),
                folder: false,
            },
            Some(dir.join("test.txt")),
        )?;
        assert!(context(&dir, &["../app".into()]).is_err());
        fs::write(dir.join("test.txt"), "API_KEY=example")?;
        assert!(context(&dir, &["test.txt".into()]).is_err());
        fs::write(dir.join("test.txt"), vec![65; 65537])?;
        assert!(context(&dir, &["test.txt".into()]).is_err());
        #[cfg(unix)]
        std::os::unix::fs::symlink(&app, dir.join("link"))?;
        #[cfg(windows)]
        assert!(std::process::Command::new("cmd.exe")
            .args(["/D", "/C", "mklink", "/J"])
            .arg(dir.join("link"))
            .arg(&app)
            .status()?
            .success());
        assert!(checked(&dir.join("link"), &app).is_err());
        assert!(matches!(
            checked(&dir.join("link"), &app)
                .unwrap_err()
                .downcast_ref::<Kind>(),
            Some(Kind::Link)
        ));
        run(Action::Forget { id: pid })?;
        assert_eq!(run(Action::History { id })?, json!([]));
        assert!(dir.join("test.txt").exists());
        fs::remove_dir_all(root)?;
        Ok(())
    }
}

#[cfg(test)]
pub fn summary(files: &[(String, String)], l: &Limits) -> Value {
    use sha2::{Digest, Sha256};
    let bytes: usize = files.iter().map(|(_, b)| b.len()).sum();
    let digest = format!("{:x}", Sha256::digest(json!(files).to_string()));
    json!({"files":files.len(),"bytes":bytes,"tokens":bytes.div_ceil(4),"threshold":l.confirm_tokens,"digest":digest})
}
#[cfg(test)]
pub fn authorize(files: &[(String, String)], l: &Limits, consent: Option<&str>) -> Result<()> {
    l.validate()?;
    let v = summary(files, l);
    ensure!(files.len() <= l.files, Kind::Count);
    ensure!(v["bytes"].as_u64().unwrap() <= l.bytes, Kind::Size);
    ensure!(
        v["tokens"].as_u64().unwrap() <= l.confirm_tokens || consent == v["digest"].as_str(),
        "Confirmez le contexte actualisé avant envoi."
    );
    Ok(())
}
#[cfg(test)]
mod regression {
    use super::*;
    fn check(result: Result<Value>, code: Kind) {
        assert_eq!(
            crate::workspace_error::Failure::from(result.unwrap_err()).message,
            code.to_string()
        )
    }
    fn run(action: Action, code: Kind) {
        let mut db = Connection::open_in_memory().unwrap();
        crate::database::migrate(&mut db).unwrap();
        db.execute(
            "INSERT INTO projects(id,name,folder) VALUES(?, 'P','x')",
            [ID],
        )
        .unwrap();
        check(apply(&db, Path::new("."), action, None), code);
    }
    const ID: &str = "12345678-1234-1234-1234-123456789abc";
    #[test]
    fn invalid_name() {
        run(
            Action::New {
                id: ID.into(),
                title: " ".into(),
            },
            Kind::Name,
        )
    }
    #[test]
    fn unavailable_account() {
        run(
            Action::Edit {
                id: ID.into(),
                name: "ok".into(),
                instructions: String::new(),
                account: Some(ID.into()),
            },
            Kind::Account,
        )
    }
    #[test]
    fn missing_chat() {
        run(Action::Delete { id: ID.into() }, Kind::Missing)
    }
    #[test]
    fn database_error() {
        check(
            apply(
                &Connection::open_in_memory().unwrap(),
                Path::new("."),
                Action::List,
                None,
            ),
            Kind::Database,
        )
    }
    #[test]
    fn protected_folder() {
        let p = std::env::current_dir().unwrap();
        check(checked(&p, &p).map(|_| Value::Null), Kind::Protected)
    }
    fn sample(data: &[u8], name: &str, n: usize, kind: Kind) {
        let root = std::env::temp_dir()
            .canonicalize()
            .unwrap()
            .join(Uuid::new_v4().to_string());
        fs::create_dir(&root).unwrap();
        fs::write(root.join("f"), data).unwrap();
        check(
            context_with(&root, &vec![name.to_string(); n], &Limits::default())
                .map(|_| Value::Null),
            kind,
        );
        fs::remove_dir_all(root).unwrap();
    }
    #[test]
    fn count() {
        sample(b"x", "f", 129, Kind::Count)
    }
    #[test]
    fn size() {
        sample(&vec![65; 524289], "f", 1, Kind::Size)
    }
    #[test]
    fn outside() {
        sample(b"x", "../f", 1, Kind::Outside)
    }
    #[test]
    fn binary() {
        sample(&[255], "f", 1, Kind::Binary)
    }
    #[test]
    fn sensitive() {
        sample(b"API_KEY=test", "f", 1, Kind::Sensitive)
    }
    #[test]
    fn consent_boundaries() {
        let l = Limits {
            files: 512,
            bytes: 2097152,
            confirm_tokens: 16384,
        };
        let mut f = vec![("x".into(), "a".repeat(1024))];
        assert!(authorize(&f, &l, None).is_ok());
        f[0].1 = "b".repeat(65537);
        assert!(authorize(&f, &l, None).is_err());
        let v = summary(&f, &l);
        assert!(authorize(&f, &l, v["digest"].as_str()).is_ok());
        f = vec![("f".into(), "c".repeat(4096)); 512];
        assert!(authorize(&f, &l, v["digest"].as_str()).is_err());
        assert!(authorize(&f, &l, summary(&f, &l)["digest"].as_str()).is_ok());
        f[0].1.push('x');
        assert!(authorize(&f, &l, summary(&f, &l)["digest"].as_str()).is_err());
        f.push(("z".into(), String::new()));
        assert!(authorize(&f, &l, summary(&f, &l)["digest"].as_str()).is_err());
    }
}

#[test]
fn retired_volume_preferences() -> Result<()> {
    let mut db = Connection::open_in_memory()?;
    crate::database::migrate(&mut db)?;
    db.execute(
        "INSERT INTO settings(name,value) VALUES('context_limits',?)",
        [r#"{"files":1,"bytes":1024,"confirmTokens":50}"#],
    )?;
    let l = limits(&db)?;
    assert_eq!((l.files, l.bytes, l.confirm_tokens), (512, 2097152, 50));
    let files = vec![("test".into(), "a".repeat(1025)); 2];
    assert!(authorize(&files, &l, None).is_err());
    authorize(&files, &l, summary(&files, &l)["digest"].as_str())?;
    Ok(())
}
#[test]
fn no_configurable_limit_or_body_in_references() {
    assert!(serde_json::from_str::<Action>(
        r#"{"kind":"saveLimits","limits":{"files":10,"bytes":4096,"confirmTokens":1}}"#
    )
    .is_err());
    assert_eq!(
        references(&[("src/main.rs".into(), "not embedded".into())]),
        ["src/main.rs"]
    );
    assert!(technical().validate().is_ok());
}
