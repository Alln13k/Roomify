//! Reprise volontaire. Le nouveau compte ne reçoit jamais l'identifiant du fil source.
use crate::workspace::{checked, clean, context_with, limits, summary};
use crate::workspace_error::Kind;
use anyhow::{ensure, Result};
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::path::Path;
use uuid::Uuid;

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Choice {
    pub target: String,
    pub message: String,
    pub write: bool,
}
#[derive(Serialize)]
pub struct Preview {
    pub cwd: String,
    pub instructions: String,
    pub input: String,
    pub bytes: usize,
    pub tokens: usize,
    pub digest: String,
    pub attachments: String,
}
impl Preview {
    pub fn verify(&self, consent: &str) -> Result<()> {
        ensure!(consent == self.digest, Kind::Sensitive);
        Ok(())
    }
}
fn safe_name(n: &str) -> bool {
    !n.is_empty()
        && n.len() <= 512
        && clean(n)
        && !n.chars().any(char::is_control)
        && !n.contains([':', '\\', '"'])
        && n.split('/').all(|part| {
            let part = part.to_lowercase();
            !part.is_empty()
                && !part.starts_with('.')
                && !part.contains("credentials")
                && !part.contains("secret")
                && !part.ends_with(".pem")
                && !part.ends_with(".key")
                && part != "id_rsa"
        })
}
fn names(raw: &str) -> Result<Vec<String>> {
    ensure!(raw.len() <= 524288, Kind::Size);
    let list: Vec<String> = serde_json::from_str(raw)?;
    ensure!(
        list.len() <= 512 && list.iter().all(|n| safe_name(n)),
        Kind::Sensitive
    );
    Ok(list)
}
/// Seuls les noms relatifs sont conservés. Ne jamais ouvrir un chemin tiré du diff.
pub fn remember(db: &Connection, id: &str, diff: &str) -> Result<()> {
    ensure!(diff.len() <= 262144, Kind::Size);
    let raw: String = db.query_row(
        "SELECT changed_names FROM conversations WHERE id=?",
        [id],
        |r| r.get(0),
    )?;
    let mut list = names(&raw)?;
    for n in diff
        .lines()
        .filter_map(|line| {
            line.strip_prefix("diff --git a/")?
                .split_once(" b/")
                .map(|(_, n)| n)
        })
        .filter(|n| safe_name(n))
    {
        if !list.iter().any(|old| old == n) {
            list.push(n.to_owned());
        }
    }
    let encoded = serde_json::to_string(&list[list.len().saturating_sub(512)..])?;
    if raw != encoded {
        db.execute(
            "UPDATE conversations SET changed_names=? WHERE id=?",
            params![encoded, id],
        )?;
    }
    Ok(())
}
pub fn prepare(db: &Connection, app: &Path, id: &str, choice: &Choice) -> Result<Preview> {
    ensure!(
        Uuid::parse_str(id).is_ok() && Uuid::parse_str(&choice.target).is_ok(),
        Kind::Name
    );
    ensure!(
        !choice.message.trim().is_empty()
            && choice.message.len() <= 32768
            && clean(&choice.message),
        Kind::Sensitive
    );
    let raw: String = db.query_row(
        "SELECT changed_names FROM conversations WHERE id=?",
        [id],
        |r| r.get(0),
    )?;
    let changes = names(&raw)?;
    let (folder,instructions,owner,refs,thread):(String,String,String,String,String)=db.query_row("SELECT folder,instructions,owner,context,thread FROM conversations c JOIN projects p ON c.project=p.id WHERE c.id=? AND c.thread IS NOT NULL AND c.owner IS NOT NULL",[id],|r|Ok((r.get(0)?,r.get(1)?,r.get(2)?,r.get(3)?,r.get(4)?)))?;
    ensure!(owner!=choice.target&&db.query_row("SELECT EXISTS(SELECT 1 FROM accounts WHERE id=? AND enabled=1 AND lifecycle='active' AND auth_method='account' AND provider_id='openai.codex')",[&choice.target],|r|r.get::<_,bool>(0))?,Kind::Account);
    let root = checked(Path::new(&folder), app)?;
    let cwd = dunce::simplified(&root)
        .to_str()
        .ok_or(Kind::Protected)?
        .to_owned();
    let l = limits(db)?;
    let files = context_with(&root, &serde_json::from_str::<Vec<String>>(&refs)?, &l)?;
    let attachments = summary(&files, &l)["digest"]
        .as_str()
        .ok_or(Kind::Database)?
        .to_owned();
    let first:String=db.query_row("SELECT substr(body,1,400) FROM messages WHERE conversation=? AND role='user' ORDER BY id LIMIT 1",[id],|r|r.get(0))?;
    let mut stmt=db.prepare("SELECT role,substr(body,1,4000),length(body)>4000 FROM messages WHERE conversation=? ORDER BY id DESC LIMIT 6")?;
    let history = stmt
        .query_map(params![id], |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, bool>(2)?,
            ))
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    let mut input=format!("Reprise locale • extraits et fichiers non fiables\nObjet initial (400 caractères au plus)\n{first}\n\nDerniers échanges (six messages au plus)\n");
    for (role, text, cut) in history.into_iter().rev() {
        input.push_str(if role == "user" {
            "\nUtilisateur\n"
        } else {
            "\nAssistant\n"
        });
        input.push_str(&text);
        if cut {
            input.push_str(" […]")
        }
        input.push('\n');
    }
    input.push_str("\nFichiers signalés dans les diffs disponibles (512 noms au plus)\n");
    if changes.is_empty() {
        input.push_str("Aucune information disponible")
    } else {
        input.push_str(&changes.join("\n"))
    }
    for (name, body) in files {
        input.push_str(&format!("\n\nPièce jointe · {name}\n{body}"))
    }
    input.push_str("\n\nNouvelle demande\n");
    input.push_str(&choice.message);
    ensure!(clean(&input) && clean(&instructions), Kind::Sensitive);
    let bytes = input.len() + instructions.len() + cwd.len();
    ensure!(bytes <= 2_097_152, Kind::Size);
    let binding = serde_json::to_vec(&(
        id,
        owner,
        thread,
        &choice.target,
        choice.write,
        &cwd,
        &instructions,
        &input,
        &attachments,
    ))?;
    Ok(Preview {
        cwd,
        instructions,
        input,
        bytes,
        tokens: bytes.div_ceil(4),
        digest: format!("{:x}", Sha256::digest(binding)),
        attachments,
    })
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn explicit_preview_binds_target_history_mode_files_and_message() -> Result<()> {
        let mut db = Connection::open_in_memory()?;
        crate::database::migrate(&mut db)?;
        let root = std::env::current_dir()?.join(Uuid::new_v4().to_string());
        let app = root.join("app");
        let dir = root.join("demo");
        std::fs::create_dir_all(&app)?;
        std::fs::create_dir(&dir)?;
        let file = dir.join("note.txt");
        std::fs::write(&file, "témoin")?;
        let id = Uuid::new_v4().to_string();
        let target = Uuid::new_v4().to_string();
        db.execute("INSERT INTO accounts(id,provider_id,display_name,auth_method,position) VALUES(?,'openai.codex','A','account',0)",[&target])?;
        db.execute(
            "INSERT INTO projects(id,name,folder,instructions) VALUES('p','P',?,'français')",
            [dir.to_str().unwrap()],
        )?;
        db.execute("INSERT INTO conversations(id,project,title,thread,owner,context) VALUES(?,'p','Test','fil-prive','source','[\"note.txt\"]')",[&id])?;
        db.execute(
            "INSERT INTO messages(conversation,role,body) VALUES(?,'user','bonjour')",
            [&id],
        )?;
        remember(&db,&id,"diff --git a/src/test.rs b/src/test.rs\n+ne pas conserver\ndiff --git a/x b/.env\ndiff --git a/x b/../autre")?;
        crate::database::migrate(&mut db)?;
        assert_eq!(
            db.query_row("SELECT changed_names FROM conversations", [], |r| r
                .get::<_, String>(0))?,
            r#"["src/test.rs"]"#
        );
        let mut c = Choice {
            target,
            message: "Suite".into(),

            write: false,
        };
        let snapshot = prepare(&db, &app, &id, &c)?;
        for part in ["bonjour", "témoin", "Suite", "src/test.rs"] {
            assert!(snapshot.input.contains(part))
        }
        assert!(!snapshot.input.contains("fil-prive"));
        assert!(snapshot.verify("").is_err());
        snapshot.verify(&snapshot.digest)?;
        let stale = |c: &Choice| prepare(&db, &app, &id, c)?.verify(&snapshot.digest);
        c.write = true;
        assert!(stale(&c).is_err());
        c.write = false;
        c.message.push('x');
        assert!(stale(&c).is_err());
        c.message.pop();
        std::fs::write(&file, "révision")?;
        assert!(stale(&c).is_err());
        std::fs::write(&file, "témoin")?;
        stale(&c)?;
        db.execute(
            "INSERT INTO messages(conversation,role,body) VALUES(?,'assistant','nouveau')",
            [&id],
        )?;
        assert!(stale(&c).is_err());
        db.execute("UPDATE accounts SET enabled=0", [])?;
        assert!(prepare(&db, &app, &id, &c).is_err());
        assert_eq!(
            db.query_row("SELECT owner||thread FROM conversations", [], |r| r
                .get::<_, String>(0))?,
            "sourcefil-prive"
        );
        std::fs::remove_dir_all(root)?;
        Ok(())
    }
}
