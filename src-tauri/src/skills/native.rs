use super::*;
use crate::{
    commands::{begin_authentication, provider_for_account, AppState},
    providers::{
        codex_rpc::{response, send},
        Provider,
    },
};
use serde_json::{json, Value};
use std::{
    process::Stdio,
    sync::Mutex,
    time::{Duration, Instant},
};
use tokio::io::BufReader;
struct Pending {
    ticket: String,
    account: String,
    package: Review,
    created: Instant,
    existing: bool,
}
static PENDING: Mutex<Option<Pending>> = Mutex::new(None);

async fn rpc(provider: &dyn Provider, id: &str, method: &str, params: Value) -> Result<Value> {
    let (mut cmd, _guard, _) = provider
        .session_command(id)
        .await
        .map_err(|_| anyhow::anyhow!("CLI"))?;
    let temp = tempfile::tempdir()?;
    let mut child = cmd
        .current_dir(temp.path())
        .creation_flags(0x08000000)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true)
        .spawn()?;
    let _job = crate::conversation::contain(&child).map_err(|_| anyhow::anyhow!("job"))?;
    let _registration =
        crate::process::owned::track(&child).ok_or_else(|| anyhow::anyhow!("track"))?;
    let result=tokio::time::timeout(Duration::from_secs(15),async{
        let mut w=child.stdin.take().ok_or_else(||anyhow::anyhow!("pipe"))?;
        let mut r=BufReader::new(child.stdout.take().ok_or_else(||anyhow::anyhow!("pipe"))?);
        let failure=|_|anyhow::anyhow!("protocol");
        send(&mut w,&json!({"method":"initialize","id":1,"params":{"clientInfo":{"name":"roomify","version":env!("CARGO_PKG_VERSION")}}})).await.map_err(failure)?;
        ensure!(response(&mut r,1).await.map_err(failure)?.get("result").is_some());
        send(&mut w,&json!({"method":"initialized","params":{}})).await.map_err(failure)?;
        let params=if method=="skills/list"{json!({"cwds":[dunce::simplified(temp.path())],"forceReload":true})}else{params};
        send(&mut w,&json!({"method":method,"id":2,"params":params})).await.map_err(failure)?;
        response(&mut r,2).await.map_err(failure)?.get("result").cloned().ok_or_else(||anyhow::anyhow!("result"))
    }).await;
    let _ = child.kill().await;
    let _ = child.wait().await;
    result?
}
fn skill_path(home: &Path, name: &str) -> Result<std::path::PathBuf> {
    ensure!(component(name));
    let root = home.join("skills");
    validate_component(&root)?;
    let dir = root.join(name);
    validate_component(&dir)?;
    Ok(dir)
}
async fn toggle(provider: &dyn Provider, id: &str, path: &Path, enabled: bool) -> Result<Value> {
    let manifest = path.join("SKILL.md");
    crate::attachments::open(&manifest).map_err(|_| anyhow::anyhow!("manifest"))?;
    let out = rpc(
        provider,
        id,
        "skills/config/write",
        json!({"path":dunce::simplified(&manifest),"enabled":enabled}),
    )
    .await?;
    ensure!(out["effectiveEnabled"] == enabled);
    Ok(json!(true))
}
async fn handle(state: &AppState, id: &str, action: &str, value: &str) -> Result<Value> {
    let _lease = begin_authentication(state, id).map_err(|_| anyhow::anyhow!("busy"))?;
    let (account, provider) =
        provider_for_account(state, id).map_err(|_| anyhow::anyhow!("account"))?;
    ensure!(
        account.provider_id == "openai.codex" && account.enabled && account.lifecycle == "active"
    );
    let home = crate::environment::account_home(&state.root, "openai.codex", id)?;
    let provider = provider.as_ref();
    match action {
        "list" => {
            let result = rpc(provider, id, "skills/list", Value::Null).await?;
            let mut list = vec![];
            let group = &result["data"][0];
            for entry in group["skills"]
                .as_array()
                .ok_or_else(|| anyhow::anyhow!("list"))?
            {
                let name = entry["name"].as_str().unwrap_or("");
                let description = entry["description"].as_str().unwrap_or("");
                if !clean(name) || !clean(description) {
                    continue;
                }
                let path = Path::new(entry["path"].as_str().unwrap_or(""));
                let owned = skill_path(&home, name).is_ok_and(|dir| {
                    dunce::simplified(&dir.join("SKILL.md")) == dunce::simplified(path)
                });
                list.push(json!({"name":name,"description":description,"scope":entry["scope"],"enabled":entry["enabled"],"owned":owned}));
            }
            return Ok(
                json!({"entries":list,"incomplete":group["errors"].as_array().is_some_and(|e|!e.is_empty())}),
            );
        }
        "disable" => return toggle(provider, id, &skill_path(&home, value)?, false).await,
        "confirm" => {
            let item = PENDING
                .lock()
                .map_err(|_| anyhow::anyhow!("busy"))?
                .take()
                .ok_or_else(|| anyhow::anyhow!("review"))?;
            ensure!(
                item.account == id
                    && item.ticket == value
                    && item.created.elapsed() < Duration::from_secs(900)
            );
            let name = &item.package.name;
            if item.existing {
                ensure!(folder(&skill_path(&home, name)?)? == item.package.files);
            }
            // Record the approved fingerprint before making anything discoverable.
            {
                let db = state.db.lock().map_err(|_| anyhow::anyhow!("database"))?;
                db.execute(
                    "INSERT OR REPLACE INTO settings(name,value) VALUES(?,?)",
                    rusqlite::params![format!("skill:{id}:{name}"), item.package.hash],
                )?;
            }
            if !item.existing {
                install(&home, &item.package)?;
            }
            let path = skill_path(&home, name)?;
            let outcome = toggle(provider, id, &path, true).await;
            if outcome.is_err() && !item.existing && folder(&path)? == item.package.files {
                // A failed activation must not leave the new directory in Codex discovery.
                let rollback = tempfile::tempdir_in(&home)?;
                std::fs::rename(&path, rollback.path().join(name))?;
            }
            return outcome;
        }
        "cancel" => {
            let mut guard = PENDING.lock().map_err(|_| anyhow::anyhow!("busy"))?;
            if guard.as_ref().is_some_and(|item| item.account == id) {
                *guard = None
            }
            return Ok(Value::Null);
        }
        _ => {}
    }
    let files = match action {
        "original" => original(value)?,
        "inspect" => folder(&skill_path(&home, value)?)?,
        "folder" | "zip" => {
            let dialog = rfd::AsyncFileDialog::new();
            let selected = if action == "folder" {
                dialog.pick_folder().await
            } else {
                dialog.add_filter("ZIP", &["zip"]).pick_file().await
            };
            let Some(selected) = selected else {
                return Ok(Value::Null);
            };
            let path = selected.path();
            crate::attachments::validate(path, &state.root).map_err(|_| anyhow::anyhow!("path"))?;
            if action == "folder" {
                folder(path)?
            } else {
                let mut bytes = vec![];
                crate::attachments::open(path)
                    .map_err(|_| anyhow::anyhow!("file"))?
                    .take(MAX_TOTAL as u64 + 1)
                    .read_to_end(&mut bytes)?;
                unpack(&bytes)?
            }
        }
        "github" => {
            let client = reqwest::Client::builder()
                .redirect(reqwest::redirect::Policy::none())
                .timeout(Duration::from_secs(30))
                .build()?;
            let mut response = client.get(github(value)?).send().await?;
            ensure!(response.status().is_success());
            let mut bytes = vec![];
            while let Some(chunk) = response.chunk().await? {
                ensure!(bytes.len() + chunk.len() <= MAX_TOTAL);
                bytes.extend_from_slice(&chunk);
            }
            unpack(&bytes)?
        }
        _ => anyhow::bail!("action"),
    };
    let package = review(files)?;
    ensure!(action != "inspect" || package.name == value);
    let ticket = uuid::Uuid::new_v4().to_string();
    let mut json = serde_json::to_value(&package)?;
    json["ticket"] = json!(ticket);
    *PENDING.lock().map_err(|_| anyhow::anyhow!("busy"))? = Some(Pending {
        ticket,
        account: id.to_owned(),
        package,
        created: Instant::now(),
        existing: action == "inspect",
    });
    Ok(json)
}
#[tauri::command]
pub async fn manage_skills(
    state: tauri::State<'_, AppState>,
    account: String,
    action: String,
    value: String,
) -> Result<Value, ()> {
    handle(&state, &account, &action, &value)
        .await
        .map_err(|_| ())
}
