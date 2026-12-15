//! Export all persisted turns, independent of the UI's paginated history.
//! Indented code blocks keep model-produced HTML, links and images inert.
use anyhow::{ensure, Result};
use rusqlite::Connection;
use std::io::Write;
const MAX: usize = 16 * 1024 * 1024;

fn render(db: &Connection, id: &str, english: bool) -> Result<Vec<u8>> {
    let mut statement =
        db.prepare("SELECT role,body FROM messages WHERE conversation=?1 ORDER BY id")?;
    let mut rows = statement.query([id])?;
    let mut out = String::from("# Roomify\n");
    let mut count = 0;
    while let Some(row) = rows.next()? {
        let role: String = row.get(0)?;
        let body: String = row.get(1)?;
        ensure!(body.len() <= MAX && crate::workspace::clean(&body));
        let label = match role.as_str() {
            "assistant" => "Assistant",
            "user" if english => "You",
            "user" => "Vous",
            _ => anyhow::bail!("role"),
        };
        count += 1;
        out.push_str(&format!("\n## {count} · {label}\n\n"));
        for line in body.split(['\r', '\n']) {
            ensure!(out.len() + line.len() + 5 <= MAX);
            out.push_str("    ");
            out.push_str(line);
            out.push('\n');
        }
    }
    ensure!(count > 0);
    Ok(out.into_bytes())
}
#[tauri::command]
pub async fn export_markdown(
    state: tauri::State<'_, crate::commands::AppState>,
    id: String,
    english: bool,
) -> Result<bool, ()> {
    let parsed = uuid::Uuid::parse_str(&id).map_err(|_| ())?;
    if parsed.to_string() != id {
        return Err(());
    }
    let Some(file) = rfd::AsyncFileDialog::new()
        .add_filter("Markdown", &["md"])
        .set_file_name("Roomify.md")
        .save_file()
        .await
    else {
        return Ok(false);
    };
    let path = file.path();
    if path.extension().and_then(|s| s.to_str()) != Some("md") {
        return Err(());
    }
    let parent = path.parent().ok_or(())?;
    crate::attachments::validate(parent, &state.root).map_err(|_| ())?;
    let bytes = {
        let db = state.db.lock().map_err(|_| ())?;
        render(&db, &id, english).map_err(|_| ())?
    };
    let mut file = tempfile::NamedTempFile::new_in(parent).map_err(|_| ())?;
    file.write_all(&bytes).map_err(|_| ())?;
    file.as_file().sync_all().map_err(|_| ())?;
    file.persist_noclobber(path).map_err(|_| ())?;
    Ok(true)
}
#[test]
fn export_is_paginated_independent_inert_and_scoped() -> Result<()> {
    let mut db = Connection::open_in_memory()?;
    crate::database::migrate(&mut db)?;
    db.execute_batch("INSERT INTO projects(id,name,folder,instructions) VALUES('p','Example','excluded-path','excluded-instructions');
    INSERT INTO conversations(id,project,title,thread,owner,pinned) VALUES('c','p','Chat','excluded-thread','excluded-owner',1),('d','p','Other',NULL,NULL,0);
    INSERT INTO messages(conversation,role,body) VALUES('d','user','excluded-turn');")?;
    for _ in 0..55 {
        db.execute(
            "INSERT INTO messages(conversation,role,body) VALUES('c','user',?)",
            ["ok\r![link](https://example.invalid)\n<script>"],
        )?;
    }
    let text = String::from_utf8(render(&db, "c", false)?)?;
    assert!(text.contains("## 55 · Vous"));
    assert!(!text.contains("excluded"));
    assert!(text.contains("\n    ![link]") && text.contains("\n    <script>"));
    assert!(String::from_utf8(render(&db, "c", true)?)?.contains("1 · You"));
    db.execute(
        "INSERT INTO messages(conversation,role,body) VALUES('c','assistant','password=synthetic')",
        [],
    )?;
    assert!(render(&db, "c", true).is_err());
    assert!(render(&db, "missing", true).is_err());
    Ok(())
}
