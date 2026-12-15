use anyhow::{ensure, Result};
use rusqlite::Connection;

const MIGRATIONS: &[&str] = &[
    include_str!("../migrations/001_settings.sql"),
    include_str!("../migrations/002_accounts.sql"),
    include_str!("../migrations/003_account_lifecycle.sql"),
    include_str!("../migrations/004_workspace.sql"),
    include_str!("../migrations/005_model.sql"),
    include_str!("../migrations/006_sessions.sql"),
    include_str!("../migrations/007_activity.sql"),
];

pub fn migrate(db: &mut Connection) -> Result<()> {
    let current: usize = db.pragma_query_value(None, "user_version", |r| r.get(0))?;
    if current < MIGRATIONS.len()
        && (current > 0
            || db.query_row(
                "SELECT EXISTS(SELECT 1 FROM sqlite_schema WHERE type='table')",
                [],
                |r| r.get::<_, bool>(0),
            )?)
    {
        if let Some(path) = db.path().filter(|s| !s.is_empty()) {
            let folder = std::path::Path::new(path)
                .parent()
                .ok_or_else(|| anyhow::anyhow!("Dossier de sauvegarde absent"))?;
            let tmp = tempfile::Builder::new()
                .prefix(".backup-")
                .tempfile_in(folder)?;
            db.backup(
                rusqlite::MAIN_DB,
                tmp.path(),
                None::<fn(rusqlite::backup::Progress)>,
            )?;
            let check = Connection::open_with_flags(
                tmp.path(),
                rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY,
            )?;
            ensure!(
                check.query_row("PRAGMA quick_check", [], |r| r.get::<_, String>(0))? == "ok",
                "Sauvegarde invalide"
            );
            drop(check);
            tmp.as_file().sync_all()?;
            tmp.persist_noclobber(folder.join(format!(
                "roomify-before-v{current}-{}.sqlite3",
                uuid::Uuid::new_v4()
            )))?;
        }
    }
    let tx = db.transaction()?;
    let version: usize = tx.pragma_query_value(None, "user_version", |row| row.get(0))?;
    ensure!(
        version <= MIGRATIONS.len(),
        "Schéma plus récent que Roomify"
    );
    for sql in &MIGRATIONS[version..] {
        tx.execute_batch(sql)?;
    }
    tx.pragma_update(None, "user_version", MIGRATIONS.len())?;
    tx.commit()?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn preserves_settings() -> Result<()> {
        let mut db = Connection::open_in_memory()?;
        migrate(&mut db)?;
        db.execute("INSERT INTO settings VALUES ('language','fr')", [])?;
        migrate(&mut db)?;
        let value: String = db.query_row("SELECT value FROM settings", [], |row| row.get(0))?;
        assert_eq!(value, "fr");
        Ok(())
    }
    #[test]
    fn rejects_newer_schema() -> Result<()> {
        let mut db = Connection::open_in_memory()?;
        db.pragma_update(None, "user_version", 999)?;
        assert!(migrate(&mut db).is_err());
        Ok(())
    }
}

/// Installe une copie cohérente de l'ancienne base, sans remplacer une base existante.
pub fn open_data(root: &std::path::Path, old: &std::path::Path) -> Result<Connection> {
    use rusqlite::{OpenFlags, MAIN_DB};
    use std::{fs, io::ErrorKind};
    fs::create_dir_all(root)?;
    crate::environment::validate_component(root)?;
    let target = root.join("roomify.sqlite3");
    if !target.exists() && old.is_file() {
        let temporary = root.join(format!(".migration-{}.sqlite3", uuid::Uuid::new_v4()));
        let copy_result = (|| -> Result<()> {
            let source = Connection::open_with_flags(old, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
            source.backup(MAIN_DB, &temporary, None::<fn(rusqlite::backup::Progress)>)?;
            let mut backup = Connection::open(&temporary)?;
            migrate(&mut backup)?;
            drop(backup);
            match fs::hard_link(&temporary, &target) {
                Ok(()) => {}
                Err(error) if error.kind() == ErrorKind::AlreadyExists => {}
                Err(error) => return Err(error.into()),
            }
            Ok(())
        })();
        if temporary.exists() {
            fs::remove_file(&temporary)?;
        }
        copy_result?;
    }
    let mut db = Connection::open(target)?;
    let mode: String = db.query_row("PRAGMA journal_mode=WAL", [], |r| r.get(0))?;
    ensure!(
        mode.eq_ignore_ascii_case("wal"),
        "Journal SQLite indisponible"
    );
    db.pragma_update(None, "foreign_keys", true)?;
    migrate(&mut db)?;
    Ok(db)
}

#[cfg(test)]
mod migration_tests {
    use super::*;
    #[test]
    fn snapshot_preserves_wal_before_upgrade_and_is_not_repeated() -> Result<()> {
        let dir = tempfile::tempdir()?;
        let path = dir.path().join("roomify.sqlite3");
        let old = Connection::open(&path)?;
        old.execute_batch("PRAGMA journal_mode=WAL; CREATE TABLE settings(name TEXT PRIMARY KEY,value TEXT); PRAGMA user_version=1; INSERT INTO settings VALUES('language','en');")?;
        let db = open_data(dir.path(), &path)?;
        drop(old);
        drop(db);
        drop(open_data(dir.path(), &path)?);
        let snapshots = std::fs::read_dir(dir.path())?
            .filter_map(|e| e.ok())
            .filter(|e| {
                e.file_name()
                    .to_string_lossy()
                    .starts_with("roomify-before-")
            })
            .collect::<Vec<_>>();
        assert_eq!(snapshots.len(), 1);
        let saved = Connection::open(snapshots[0].path())?;
        assert_eq!(
            saved.query_row("PRAGMA user_version", [], |r| r.get::<_, usize>(0))?,
            1
        );
        assert_eq!(
            saved.query_row("SELECT value FROM settings", [], |r| r.get::<_, String>(0))?,
            "en"
        );
        Ok(())
    }
    #[test]
    fn copies_existing_database_without_overwriting() -> Result<()> {
        let root = std::env::temp_dir().join(format!("roomify-migrate-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir(&root)?;
        let old = root.join("old.sqlite3");
        let db = Connection::open(&old)?;
        db.execute_batch(include_str!("../migrations/001_settings.sql"))?;
        db.pragma_update(None, "user_version", 1)?;
        db.execute("INSERT INTO settings VALUES ('language','fr')", [])?;
        drop(db);
        let destination = root.join("new");
        let db = open_data(&destination, &old)?;
        let language: String = db.query_row(
            "SELECT value FROM settings WHERE name='language'",
            [],
            |r| r.get(0),
        )?;
        assert_eq!(language, "fr");
        db.execute("UPDATE settings SET value='en' WHERE name='language'", [])?;
        drop(db);
        let db = open_data(&destination, &old)?;
        let language: String = db.query_row(
            "SELECT value FROM settings WHERE name='language'",
            [],
            |r| r.get(0),
        )?;
        assert_eq!(language, "en");
        assert!(old.exists());
        drop(db);
        std::fs::remove_dir_all(root)?;
        Ok(())
    }
}

#[test]
fn upgrade_rc2_model() -> Result<()> {
    let mut db = Connection::open_in_memory()?;
    for sql in &MIGRATIONS[..4] {
        db.execute_batch(sql)?;
    }
    db.execute_batch("PRAGMA user_version=4; INSERT INTO projects(id,name,folder) VALUES('p','P','x');INSERT INTO conversations(id,project,title) VALUES('c','p','C');INSERT INTO messages(conversation,role,body) VALUES('c','user','bonjour');")?;
    migrate(&mut db)?;
    assert_eq!(
        db.query_row("SELECT model FROM conversations", [], |r| r
            .get::<_, Option<String>>(0))?,
        None
    );
    db.execute("UPDATE conversations SET model='test-model'", [])?;
    migrate(&mut db)?;
    assert_eq!(
        db.query_row(
            "SELECT model||body FROM conversations JOIN messages ON conversation=conversations.id",
            [],
            |r| r.get::<_, String>(0)
        )?,
        "test-modelbonjour"
    );
    Ok(())
}

#[test]
fn reopen_031_profiles_projects_history() -> Result<()> {
    let mut db = Connection::open_in_memory()?;
    for sql in &MIGRATIONS[..5] {
        db.execute_batch(sql)?;
    }
    db.execute_batch("PRAGMA user_version=5;
 INSERT INTO accounts(id,provider_id,display_name,auth_method,position) VALUES('a','openai.codex','A','account',0);
 INSERT INTO projects(id,name,folder,account) VALUES('p','Projet','x','a');
 INSERT INTO conversations(id,project,title,owner,model,context) VALUES('c','p','C','a','test','[\"doc.txt\"]');
 INSERT INTO messages(conversation,role,body) VALUES('c','user','témoin');")?;
    migrate(&mut db)?;
    assert_eq!(db.query_row("SELECT display_name||name||title||model||context||body FROM messages m JOIN conversations c ON m.conversation=c.id JOIN projects p ON c.project=p.id JOIN accounts a ON c.owner=a.id AND p.account=a.id WHERE m.created IS NOT NULL",[],|r|r.get::<_,String>(0))?,"AProjetCtest[\"doc.txt\"]témoin");
    Ok(())
}
#[test]
fn rc2_reopen_preserves_profiles_models_and_pins() -> Result<()> {
    let path = std::env::temp_dir().join(uuid::Uuid::new_v4().to_string());
    let db = Connection::open(&path)?;
    for sql in &MIGRATIONS[..5] {
        db.execute_batch(sql)?
    }
    db.execute_batch("PRAGMA user_version=5; INSERT INTO accounts(id,provider_id,display_name,auth_method,position) VALUES('a','openai.codex','A','account',0); INSERT INTO projects(id,name,folder,account) VALUES('p','Projet','x','a'); INSERT INTO conversations(id,project,title,owner,model,context,pinned) VALUES('c','p','C','a','test','[\"doc.txt\"]',1); INSERT INTO messages(conversation,role,body) VALUES('c','user','témoin');")?;
    drop(db);
    let mut db = Connection::open(&path)?;
    migrate(&mut db)?;
    assert_eq!(db.query_row("SELECT display_name||name||title||model||context||body||pinned FROM messages m JOIN conversations c ON m.conversation=c.id JOIN projects p ON c.project=p.id JOIN accounts a ON c.owner=a.id AND p.account=a.id",[],|r|r.get::<_,String>(0))?,"AProjetCtest[\"doc.txt\"]témoin1");
    drop(db);
    std::fs::remove_file(path)?;
    Ok(())
}

#[test]
fn reopens_v040_with_account_session_and_activity() -> Result<()> {
    let mut db = Connection::open_in_memory()?;
    for migration in &MIGRATIONS[..7] {
        db.execute_batch(migration)?;
    }
    db.pragma_update(None, "user_version", 7)?;
    db.execute_batch(
        "INSERT INTO accounts(id,provider_id,display_name,auth_method,position)
         VALUES ('a','openai.codex','Atelier','account',0);
         INSERT INTO projects(id,name,folder,account) VALUES ('p','Studio','local','a');
         INSERT INTO conversations(id,project,title) VALUES ('c','p','Essai');
         INSERT INTO provider_sessions(id,conversation,account,thread) VALUES(1,'c','a','test');
         INSERT INTO messages(conversation,session,role,body,activity,effective_mode,actual_model)
         VALUES ('c',1,'assistant','bonjour','{}','Plan','test-model');",
    )?;
    migrate(&mut db)?;
    let result: String = db.query_row(
        "SELECT a.display_name || p.name || c.title || m.body || m.activity || m.effective_mode || m.actual_model
         FROM accounts a JOIN projects p ON p.account=a.id
         JOIN conversations c ON c.project=p.id
         JOIN provider_sessions s ON s.conversation=c.id AND s.account=a.id
         JOIN messages m ON m.session=s.id AND m.conversation=c.id",
        [],
        |row| row.get(0),
    )?;
    assert_eq!(result, "AtelierStudioEssaibonjour{}Plantest-model");
    Ok(())
}
