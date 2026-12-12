use anyhow::{ensure, Result};
use rusqlite::{params, Connection};
use serde_json::{json, Value};
use std::{
    fs,
    path::{Path, PathBuf},
};
use uuid::Uuid;

pub fn checked(path: &Path, app: &Path) -> Result<PathBuf> {
    ensure!(
        path.is_absolute() && path.parent().is_some() && path.is_dir(),
        "Dossier invalide"
    );
    #[cfg(windows)]
    ensure!(
        matches!(path.components().next(),Some(std::path::Component::Prefix(p)) if matches!(p.kind(),std::path::Prefix::Disk(_) | std::path::Prefix::VerbatimDisk(_))),
        "Disque local requis"
    );
    for part in path.ancestors() {
        crate::environment::validate_component(part)?;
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
    for p in forbidden {
        let lower = |s: &Path| PathBuf::from(s.to_string_lossy().to_lowercase());
        ensure!(
            !lower(&root).starts_with(lower(&p)) && !lower(&p).starts_with(lower(&root)),
            "Dossier protégé"
        );
    }
    Ok(root)
}
pub fn clean(text: &str) -> bool {
    let s = text.to_ascii_lowercase();
    !s.contains('\0')
        && ![
            "sk-",
            "ghp_",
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
pub fn context(root: &Path, paths: &[String]) -> Result<Vec<(String, String)>> {
    use std::io::Read;
    let mut result = vec![];
    let mut left = 65536;
    ensure!(paths.len() <= 32);
    for name in paths {
        ensure!(name.len() <= 1024 && clean(name) && !name.contains(':'));
        let mut path = root.to_owned();
        for part in Path::new(name).components() {
            let std::path::Component::Normal(part) = part else {
                anyhow::bail!("Chemin hors projet")
            };
            let n = part.to_string_lossy().to_lowercase();
            ensure!(
                !n.starts_with('.')
                    && !n.ends_with(".pem")
                    && !n.ends_with(".key")
                    && !n.contains("credentials")
                    && !n.contains("secret")
                    && n != "id_rsa"
            );
            path.push(part);
            let m = fs::symlink_metadata(&path)?;
            ensure!(!m.is_symlink());
            #[cfg(windows)]
            {
                use std::os::windows::fs::MetadataExt;
                ensure!(m.file_attributes() & 0x400 == 0);
            }
        }
        ensure!(path.canonicalize()?.starts_with(root) && path.is_file());
        let mut body = String::new();
        fs::File::open(path)?
            .take(left + 1)
            .read_to_string(&mut body)?;
        ensure!(body.len() as u64 <= left && clean(&body));
        left -= body.len() as u64;
        result.push((name.clone(), body));
    }
    Ok(result)
}
fn expand(root: &Path, path: &Path, items: &mut Vec<String>, depth: usize) -> Result<()> {
    ensure!(depth <= 8 && items.len() < 32);
    let relative = path
        .strip_prefix(root)?
        .to_str()
        .ok_or_else(|| anyhow::anyhow!("Nom invalide"))?;
    ensure!(!relative.is_empty() && Path::new(relative).components().all(|c|matches!(c,std::path::Component::Normal(n) if !n.to_string_lossy().starts_with('.'))));
    for p in path.ancestors().skip(1).take_while(|p| *p != root) {
        crate::environment::validate_component(p)?;
    }
    if path.is_dir() {
        crate::environment::validate_component(path)?;
        for child in fs::read_dir(path)?.take(33) {
            expand(root, &child?.path(), items, depth + 1)?
        }
    } else {
        items.push(relative.into())
    }
    Ok(())
}
#[derive(serde::Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase", deny_unknown_fields)]
pub enum Action {
    List,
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
    Attach {
        id: String,
        folder: bool,
    },
    Detach {
        id: String,
        name: String,
    },
    History {
        id: String,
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
    match action {
        List => {}
        Create => {
            let Some(dir) = selection else {
                return Ok(Value::Null);
            };
            let path = checked(&dir, app)?;
            let name = path.file_name().and_then(|v| v.to_str()).unwrap_or("");
            ensure!(label(name));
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
            ensure!(
                id_ok(&id) && label(&name) && instructions.len() <= 8192 && clean(&instructions)
            );
            if let Some(a) = &account {
                ensure!(
                    id_ok(a)
                        && db.query_row(
                            "SELECT enabled AND lifecycle='active' FROM accounts WHERE id=?",
                            [a],
                            |r| r.get::<_, bool>(0)
                        )?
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
            ensure!(id_ok(&id) && label(&title));
            db.execute(
                "INSERT INTO conversations(id,project,title) VALUES(?,?,?)",
                params![uid, id, title.trim()],
            )?;
            selected = Some(uid);
        }
        Rename { id, title } => {
            ensure!(id_ok(&id) && label(&title));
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
        History { id } => {
            ensure!(id_ok(&id));
            return rows(db,"SELECT json_object('role',role,'body',body) FROM messages WHERE conversation=? ORDER BY id",&id);
        }
        Search { query } => {
            ensure!(query.len() <= 160);
            return rows(db,"SELECT json_quote(id) FROM conversations c WHERE instr(lower(title),lower(?1)) OR EXISTS(SELECT 1 FROM messages WHERE conversation=c.id AND instr(lower(body),lower(?1)))",&query);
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
                    .or_else(|_| path.strip_prefix(&root))?;
                expand(&root, &root.join(relative), &mut names, 0)?;
                names.sort();
                names.dedup();
                context(&root, &names)?;
            }
            db.execute(
                "UPDATE conversations SET context=? WHERE id=?",
                params![serde_json::to_string(&names)?, id],
            )?;
        }
    }
    let projects=rows(db,"SELECT json_object('id',id,'name',name,'folder',folder,'instructions',instructions,'account',account,'opened',opened,'created',created) FROM projects WHERE ? IS NOT NULL ORDER BY opened DESC,rowid DESC","")?;
    let chats=rows(db,"SELECT json_object('id',id,'project',project,'title',title,'pinned',pinned,'context',json(context),'owner',owner) FROM conversations WHERE ? IS NOT NULL ORDER BY pinned DESC,updated DESC,rowid DESC","")?;
    Ok(json!({"projects":projects,"chats":chats,"selected":selected}))
}
#[cfg(windows)]
#[tauri::command]
pub async fn workspace(
    state: tauri::State<'_, crate::commands::AppState>,
    action: Action,
) -> Result<Value, String> {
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
    let db = state.db.lock().map_err(|_| "Stockage indisponible")?;
    apply(&db,&state.root,action,selection).map_err(|_|"Opération refusée. Vérifiez le dossier local, le compte, le nom et le contexte (32 fichiers texte, 64 Kio, sans données sensibles).".into())
}
#[cfg(test)]
mod tests {
    use super::*;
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
        run(Action::Forget { id: pid })?;
        assert_eq!(run(Action::History { id })?, json!([]));
        assert!(dir.join("test.txt").exists());
        fs::remove_dir_all(root)?;
        Ok(())
    }
}
