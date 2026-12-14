use crate::workspace::clean;
use rusqlite::{params, Connection};
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Transfer {
    pub previous: String,
    pub summary: String,
    pub instructions: String,
    pub references: bool,
    pub limited: bool,
    pub reason: Option<String>,
    pub confirmed: bool,
}

pub fn reserve(db: &Connection, id: &str) -> rusqlite::Result<bool> {
    // The caller holds the database mutex. Only two automatic proposals per rolling hour.
    db.execute(
        "DELETE FROM switch_proposals WHERE at<=unixepoch()-3600",
        [],
    )?;
    Ok(db.execute("INSERT INTO switch_proposals(conversation) SELECT ?1 WHERE (SELECT COUNT(*) FROM switch_proposals WHERE conversation=?1)<2",[id])?==1)
}
pub fn available(in_progress: bool, count: usize) -> bool {
    !in_progress && count < 3
}
pub fn threshold(db: &Connection) -> rusqlite::Result<usize> {
    db.query_row("SELECT COALESCE((SELECT CAST(value AS INTEGER) FROM settings WHERE name='transfer_threshold'),16384)",[],|r|r.get(0))
}

pub fn check(bytes: usize, limit: usize, confirmed: bool) -> bool {
    bytes.div_ceil(4) <= limit || confirmed
}

pub fn summary(db: &Connection, id: &str) -> rusqlite::Result<String> {
    let mut st = db
        .prepare("SELECT role,body FROM messages WHERE conversation=? ORDER BY id DESC LIMIT 40")?;
    let mut lines = Vec::new();
    let mut left = 65536usize;
    for (i, row) in st
        .query_map([id], |r| {
            Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?))
        })?
        .enumerate()
    {
        let (role, body) = row?;
        let text = if !clean(&body) {
            "[contenu masqué]"
        } else {
            &body
        };
        if left < 128 {
            break;
        }
        let n = text.floor_char_boundary((left - 64).min(if i < 6 { text.len() } else { 240 }));
        let line = format!(
            "{role} · {}{}",
            &text[..n],
            if n < text.len() { "…" } else { "" }
        );
        left = left.saturating_sub(line.len() + 2);
        lines.push(line);
    }
    lines.reverse();
    Ok(lines.join("\n\n"))
}

pub struct Turn<'a> {
    pub conversation: &'a str,
    pub account: &'a str,
    pub provider: &'a str,
    pub provider_name: &'a str,
    pub label: &'a str,
    pub thread: &'a str,
    pub model: &'a str,
    pub mode: &'a str,
    pub reason: &'a str,
    pub message: &'a str,
}
/// Called only after the provider has confirmed protections and accepted the turn.
pub fn record(db: &mut Connection, t: Turn<'_>) -> rusqlite::Result<()> {
    let tx = db.transaction()?;
    tx.execute("UPDATE provider_sessions SET ended=CURRENT_TIMESTAMP,reason=? WHERE conversation=? AND ended IS NULL AND (account<>? OR thread<>?)",params![t.reason,t.conversation,t.account,t.thread])?;
    tx.execute("INSERT INTO provider_sessions(conversation,account,provider,label,provider_name,thread,model,effective_mode) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(conversation) WHERE ended IS NULL DO UPDATE SET model=excluded.model,effective_mode=excluded.effective_mode,provider_name=excluded.provider_name",params![t.conversation,t.account,t.provider,t.label,t.provider_name,t.thread,t.model,t.mode])?;
    if tx.execute(
        "UPDATE conversations SET owner=?,thread=?,model=?,updated=CURRENT_TIMESTAMP WHERE id=?",
        params![t.account, t.thread, t.model, t.conversation],
    )? != 1
    {
        return Err(rusqlite::Error::QueryReturnedNoRows);
    }
    tx.execute("INSERT INTO messages(conversation,role,body,session,effective_mode,actual_model) SELECT ?1,'user',?2,id,effective_mode,model FROM provider_sessions WHERE conversation=?1 AND ended IS NULL",params![t.conversation,t.message])?;
    tx.execute(
        "UPDATE accounts SET last_used_at=CURRENT_TIMESTAMP WHERE id=?",
        [t.account],
    )?;
    tx.commit()
}

#[test]
fn migration_and_cross_provider_switch() -> anyhow::Result<()> {
    let mut db = Connection::open_in_memory()?;
    db.execute_batch(include_str!("../migrations/002_accounts.sql"))?;
    db.execute_batch(include_str!("../migrations/004_workspace.sql"))?;
    db.execute_batch(include_str!("../migrations/005_model.sql"))?;
    db.execute_batch("PRAGMA user_version=5; INSERT INTO projects(id,name,folder) VALUES('p','P','root'); INSERT INTO conversations(id,project,title,thread,owner) VALUES('c','p','C','old','a'); INSERT INTO messages(conversation,role,body) VALUES('c','user','bonjour'),('c','assistant','password: test');")?;
    crate::database::migrate(&mut db)?;
    assert!(!available(true, 1) && !available(false, 3) && available(false, 2));
    assert!(reserve(&db, "c")? && reserve(&db, "c")? && !reserve(&db, "c")?);
    db.execute("UPDATE switch_proposals SET at=unixepoch()-3601", [])?;
    assert!(reserve(&db, "c")?);
    let s = summary(&db, "c")?;
    assert_eq!(s, summary(&db, "c")?);
    assert!(s.contains("bonjour") && !s.contains("password"));
    assert!(!check(5, 1, false) && check(5, 1, true));
    for (account, provider, thread) in [
        ("b", "one", "new"),
        ("b", "one", "new"),
        ("c", "two", "third"),
    ] {
        record(
            &mut db,
            Turn {
                conversation: "c",
                account,
                provider,
                provider_name: provider,
                label: account,
                thread,
                model: "m",
                mode: "Plan",
                reason: "manuel",
                message: "ok",
            },
        )?;
    }
    let counts:(i32,i32,i32)=db.query_row("SELECT count(*),sum(ended IS NULL),(SELECT count(session) FROM messages) FROM provider_sessions",[],|r|Ok((r.get(0)?,r.get(1)?,r.get(2)?)))?;
    assert_eq!(counts, (3, 1, 5));
    Ok(())
}
