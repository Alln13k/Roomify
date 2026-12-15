//! Portable logical backup. Never attach a user-supplied database or import SQL.
use crate::workspace::{checked, clean};
use anyhow::{ensure, Result};
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use uuid::Uuid;
const MAX: u64 = 128 * 1024 * 1024;
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Archive {
    version: u8,
    projects: Vec<Project>,
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Project {
    name: String,
    chats: Vec<Chat>,
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Chat {
    title: String,
    pinned: bool,
    updated: String,
    messages: Vec<Message>,
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Message {
    role: String,
    body: String,
    created: String,
}

fn validate(a: &Archive) -> Result<()> {
    let name = |s: &str| {
        !s.trim().is_empty() && s.len() <= 160 && clean(s) && !s.chars().any(char::is_control)
    };
    let date = |s: &str| {
        s.len() == 19
            && s.bytes().enumerate().all(|(i, b)| match i {
                4 | 7 => b == b'-',
                10 => b == b' ',
                13 | 16 => b == b':',
                _ => b.is_ascii_digit(),
            })
    };
    ensure!(a.version == 1 && !a.projects.is_empty() && a.projects.len() <= 1000);
    for p in &a.projects {
        ensure!(name(&p.name));
        for c in &p.chats {
            ensure!(name(&c.title) && date(&c.updated));
            for m in &c.messages {
                ensure!(
                    matches!(m.role.as_str(), "user" | "assistant")
                        && clean(&m.body)
                        && date(&m.created)
                );
            }
        }
    }
    Ok(())
}
fn export(db: &Connection) -> Result<Vec<u8>> {
    let mut a = Archive {
        version: 1,
        projects: vec![],
    };
    let mut projects = db.prepare("SELECT id,name FROM projects ORDER BY rowid")?;
    let mut chats = db.prepare(
        "SELECT id,title,pinned,updated FROM conversations WHERE project=? ORDER BY rowid",
    )?;
    let mut messages =
        db.prepare("SELECT role,body,created FROM messages WHERE conversation=? ORDER BY id")?;
    let mut ps = projects.query([])?;
    let mut budget = MAX as usize;
    while let Some(p) = ps.next()? {
        let mut project = Project {
            name: p.get(1)?,
            chats: vec![],
        };
        let mut cs = chats.query([p.get::<_, String>(0)?])?;
        while let Some(c) = cs.next()? {
            let mut chat = Chat {
                title: c.get(1)?,
                pinned: c.get(2)?,
                updated: c.get(3)?,
                messages: vec![],
            };
            let mut ms = messages.query([c.get::<_, String>(0)?])?;
            while let Some(m) = ms.next()? {
                let body: String = m.get(1)?;
                ensure!(budget >= body.len() + 64);
                budget -= body.len() + 64;
                chat.messages.push(Message {
                    role: m.get(0)?,
                    body,
                    created: m.get(2)?,
                });
            }
            project.chats.push(chat);
        }
        a.projects.push(project);
    }
    validate(&a)?;
    let data = serde_json::to_vec(&a)?;
    ensure!(data.len() as u64 <= MAX);
    Ok(data)
}
fn decode(bytes: &[u8]) -> Result<Archive> {
    ensure!(bytes.len() as u64 <= MAX);
    let a = serde_json::from_slice(bytes)?;
    validate(&a)?;
    Ok(a)
}
fn restore(db: &mut Connection, root: &Path, a: Archive, folders: &[PathBuf]) -> Result<()> {
    ensure!(folders.len() == a.projects.len());
    let tx = db.transaction()?;
    for (p, folder) in a.projects.into_iter().zip(folders) {
        let path = checked(folder, root)?;
        let id = Uuid::new_v4().to_string();
        tx.execute(
            "INSERT INTO projects(id,name,folder) VALUES(?,?,?)",
            params![
                id,
                p.name,
                path.to_str().ok_or_else(|| anyhow::anyhow!("folder"))?
            ],
        )?;
        for c in p.chats {
            let chat = Uuid::new_v4().to_string();
            tx.execute(
                "INSERT INTO conversations(id,project,title,pinned,updated) VALUES(?,?,?,?,?)",
                params![chat, id, c.title, c.pinned, c.updated],
            )?;
            for m in c.messages {
                tx.execute(
                    "INSERT INTO messages(conversation,role,body,created) VALUES(?,?,?,?)",
                    params![chat, m.role, m.body, m.created],
                )?;
            }
        }
    }
    tx.commit()?;
    Ok(())
}

#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
#[tauri::command]
pub async fn portable_archive(
    state: tauri::State<'_, crate::commands::AppState>,
    importing: bool,
    english: bool,
) -> Result<bool, ()> {
    use std::io::{Read, Write};
    let dialog = rfd::AsyncFileDialog::new().add_filter("Roomify", &["roomify"]);
    if !importing {
        let Some(file) = dialog.set_file_name("Roomify.roomify").save_file().await else {
            return Ok(false);
        };
        let path = file.path();
        if path.extension().and_then(|s| s.to_str()) != Some("roomify") {
            return Err(());
        }
        let parent = path.parent().ok_or(())?;
        crate::attachments::validate(parent, &state.root).map_err(|_| ())?;
        let bytes = {
            let db = state.db.lock().map_err(|_| ())?;
            export(&db).map_err(|_| ())?
        };
        let mut tmp = tempfile::NamedTempFile::new_in(parent).map_err(|_| ())?;
        tmp.write_all(&bytes).map_err(|_| ())?;
        tmp.as_file().sync_all().map_err(|_| ())?;
        tmp.persist_noclobber(path).map_err(|_| ())?;
        return Ok(true);
    }
    let Some(file) = dialog.pick_file().await else {
        return Ok(false);
    };
    crate::attachments::validate(file.path(), &state.root).map_err(|_| ())?;
    let mut bytes = Vec::new();
    crate::attachments::open(file.path())
        .map_err(|_| ())?
        .take(MAX + 1)
        .read_to_end(&mut bytes)
        .map_err(|_| ())?;
    let archive = decode(&bytes).map_err(|_| ())?;
    let mut folders = vec![];
    for project in &archive.projects {
        let prompt = if english {
            "Choose an unregistered folder for"
        } else {
            "Choisissez un dossier non enregistré pour"
        };
        let Some(folder) = rfd::AsyncFileDialog::new()
            .set_title(format!("{prompt} · {}", project.name))
            .pick_folder()
            .await
        else {
            return Ok(false);
        };
        folders.push(folder.path().to_owned());
    }
    let mut db = state.db.lock().map_err(|_| ())?;
    restore(&mut db, &state.root, archive, &folders).map_err(|_| ())?;
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn portable_roundtrip_excludes_links_and_rolls_back_conflicts() -> Result<()> {
        let root = tempfile::tempdir_in(std::env::current_dir()?)?;
        let app = root.path().join("app");
        let folder = root.path().join("project");
        std::fs::create_dir(&app)?;
        std::fs::create_dir(&folder)?;
        let mut db = Connection::open_in_memory()?;
        crate::database::migrate(&mut db)?;
        db.execute_batch("INSERT INTO projects(id,name,folder,instructions) VALUES('p','Example','excluded-path','excluded-instructions');
        INSERT INTO conversations(id,project,title,thread,owner,pinned) VALUES('c','p','Chat','excluded-thread','excluded-owner',1);
        INSERT INTO messages(conversation,role,body) VALUES('c','assistant','witness');
        INSERT INTO settings VALUES('excluded','excluded-setting');")?;
        let data = export(&db)?;
        assert!(!std::str::from_utf8(&data)?.contains("excluded"));
        let mut bad = decode(&data)?;
        bad.projects.extend(decode(&data)?.projects);
        assert!(restore(&mut db, &app, bad, &[folder.clone(), folder.clone()]).is_err());
        assert_eq!(
            db.query_row("SELECT count(*) FROM projects", [], |r| r
                .get::<_, usize>(0))?,
            1
        );
        restore(&mut db, &app, decode(&data)?, &[folder])?;
        assert_eq!(db.query_row("SELECT body FROM messages JOIN conversations ON conversations.id=conversation WHERE owner IS NULL AND thread IS NULL AND pinned=1",[],|r|r.get::<_,String>(0))?,"witness");
        Ok(())
    }
    #[test]
    fn rejects_unknown_fields_and_sensitive_content() {
        for input in [
            r#"{"version":1,"projects":[{"name":"test","chats":[],"owner":"no"}]}"#,
            r#"{"version":1,"projects":[{"name":"password: fake","chats":[]}]}"#,
            r#"{"version":2,"projects":[]}"#,
        ] {
            assert!(decode(input.as_bytes()).is_err());
        }
    }
}
