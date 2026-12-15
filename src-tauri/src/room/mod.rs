//! Plan-only teams. No project paths, no writable session or automatic approvals.
mod engine;
use crate::{
    commands::{begin_authentication, provider_for_account, AppState},
    providers::{self, session, ConnectionState, Provider},
};
use engine::{Agent, Delivery, Mission, Outcome, BLOCK, LIMIT, STOP};
use serde_json::Value;
use std::{
    collections::HashSet,
    process::Stdio,
    sync::{Arc, Mutex},
};
use tauri::{ipc::Channel, State};
use tokio::sync::{mpsc, watch};

#[derive(Default)]
pub struct Room(Mutex<Option<watch::Sender<bool>>>);
struct Lease<'a>(&'a Room);
impl Drop for Lease<'_> {
    fn drop(&mut self) {
        if let Ok(mut slot) = self.0 .0.lock() {
            slot.take();
        }
    }
}
#[tauri::command]
pub fn stop_room(room: State<'_, Room>) -> Outcome<()> {
    if let Some(tx) = room.0.lock().map_err(|_| BLOCK)?.as_ref() {
        tx.send_replace(true);
    }
    Ok(())
}
#[tauri::command]
pub async fn start_room(
    state: State<'_, AppState>,
    room: State<'_, Room>,
    mission: Mission,
    events: Channel<Value>,
) -> Outcome<()> {
    let mut mission = mission;
    mission.validate()?;
    let (tx, rx) = watch::channel(false);
    {
        let mut slot = room.0.lock().map_err(|_| BLOCK)?;
        if slot.is_some() {
            return Err("busy");
        }
        *slot = Some(tx);
    }
    let _lease = Lease(&room);
    let mut ids = HashSet::new();
    let mut leases = vec![];
    let mut agents = vec![];
    for a in &mission.agents {
        if ids.insert(a.account.clone()) {
            leases.push(begin_authentication(&state, &a.account).map_err(|_| "busy")?);
        }
        let (account, p) = provider_for_account(&state, &a.account).map_err(|_| "offline")?;
        let caps = p.descriptor().capabilities;
        if !account.enabled || account.lifecycle != "active" || !caps.team_plan {
            return Err("offline");
        }
        let cache = state.reports.lock().map_err(|_| BLOCK)?;
        let report = cache.get(&a.account).ok_or("offline")?;
        if report.state != ConnectionState::Connected {
            return Err("offline");
        }
        if report.windows.iter().any(|w| w.remaining == 0) {
            mission.limited.insert(a.account.clone());
        }
        if (caps.model_required && a.model.is_none())
            || a.model.as_ref().is_some_and(|m| !report.models.contains(m))
            || a.effort.as_ref().is_some_and(|e| {
                !a.model
                    .as_ref()
                    .and_then(|m| report.features.efforts.get(m))
                    .is_some_and(|v| v.contains(e))
            })
        {
            return Err("model");
        }
        agents.push((a.clone(), p));
    }
    engine::execute(
        mission,
        rx,
        |v| events.send(v).map_err(|_| STOP),
        |i, prompt| {
            let (a, p) = agents[i].clone();
            turn(p, a, prompt)
        },
    )
    .await
}

async fn turn(p: Arc<dyn Provider>, a: Agent, prompt: String) -> Outcome<Delivery> {
    let isolated = tempfile::tempdir().map_err(|_| BLOCK)?;
    let dir = isolated.path().canonicalize().map_err(|_| BLOCK)?;
    let cwd = dunce::simplified(&dir);
    let req = session::Request {
        probe_only: false,
        profile: Default::default(),
        cwd: cwd.to_str().ok_or(BLOCK)?.into(),
        instructions: String::new(),
        input: prompt,
        thread: None,
        write: false,
        automatic: false,
        full: false,
        model: a.model,
        effort: a.effort,
        images: vec![],
    };
    let (_tx, rx) = mpsc::channel(1);
    let mut model = None;
    let mut usage = None;
    let mut partial = false;
    let record = |v: Value| {
        partial |= v.get("delta").is_some();
        if v.get("approval").is_some() || v.get("questions").is_some() || v.get("diff").is_some() {
            return Err("permission");
        }
        if let Some(m) = v["model"].as_str().filter(|s| !s.is_empty()) {
            model = Some(m.to_string());
        }
        if let Some(n) = v["usageTokens"].as_u64() {
            usage = Some(n);
        }
        Ok(())
    };
    let result = if let Some(api) = p.text_api() {
        api.turn(&a.account, req, rx, record).await
    } else {
        let (mut cmd, _file, _) = providers::prepare_turn(p.as_ref(), &a.account, cwd, false)
            .await
            .map_err(|_| BLOCK)?;
        if p.descriptor().capabilities.text_only {
            if let Some(m) = &req.model {
                cmd.arg("--model").arg(m);
            }
        }
        #[cfg(windows)]
        cmd.creation_flags(0x08000000);
        #[cfg(unix)]
        cmd.process_group(0);
        let mut child = cmd
            .kill_on_drop(true)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|_| BLOCK)?;
        #[cfg(windows)]
        let _job = crate::conversation::contain(&child).map_err(|_| BLOCK)?;
        let _registered = crate::process::owned::track(&child).ok_or(BLOCK)?;
        let out = child.stdout.take().ok_or(BLOCK)?;
        let input = child.stdin.take().ok_or(BLOCK)?;
        let answer = providers::stream_turn(p.as_ref(), out, input, req, rx, record).await;
        let _ = child.kill().await;
        let _ = child.wait().await;
        answer
    };
    let text = result.map_err(|e| match e {
        session::LIMIT if !partial => LIMIT,
        session::OFFLINE if !partial => "offline",
        "permission" => "permission",
        _ => BLOCK,
    })?;
    Ok(Delivery { text, model, usage })
}
