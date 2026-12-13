use crate::{
    commands::{begin_authentication, provider_for_account, AppState},
    providers::{
        session::{exchange, Control, Request},
        ConnectionState,
    },
    workspace::{checked, clean, context_with, limits},
};
use rusqlite::params;
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    os::windows::io::{AsRawHandle, FromRawHandle, OwnedHandle},
    path::Path,
    process::Stdio,
    sync::Mutex,
};
use tauri::{ipc::Channel, State};
use tokio::sync::mpsc;
const DB: &str = "Conversation ou compte indisponible.";
const CLI: &str = "Impossible de lancer Codex dans un processus isolé.";
#[derive(Default)]
pub struct Sessions(Mutex<HashMap<String, mpsc::Sender<Control>>>);
struct Lease<'a>(&'a Sessions, String);
impl Drop for Lease<'_> {
    fn drop(&mut self) {
        if let Ok(mut map) = self.0 .0.lock() {
            map.remove(&self.1);
        }
    }
}
#[tauri::command]
pub fn control(
    sessions: State<'_, Sessions>,
    id: String,
    ticket: Option<String>,
    accept: bool,
) -> Result<(), String> {
    let tx = sessions
        .0
        .lock()
        .map_err(|_| DB)?
        .get(&id)
        .cloned()
        .ok_or(DB)?;
    tx.try_send(ticket.map_or(Control::Stop, |v| Control::Reply(v, accept)))
        .map_err(|_| DB.into())
}
pub(crate) fn contain(child: &tokio::process::Child) -> Result<OwnedHandle, String> {
    use windows_sys::Win32::System::JobObjects::*;
    // SAFETY: handle neuf détenu par OwnedHandle, structure initialisée et enfant vivant pendant l'affectation.
    unsafe {
        let raw = CreateJobObjectW(std::ptr::null(), std::ptr::null());
        if raw.is_null() {
            return Err(CLI.into());
        }
        let job = OwnedHandle::from_raw_handle(raw);
        let mut limits: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = std::mem::zeroed();
        limits.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
        if SetInformationJobObject(
            job.as_raw_handle(),
            JobObjectExtendedLimitInformation,
            (&limits as *const JOBOBJECT_EXTENDED_LIMIT_INFORMATION).cast(),
            std::mem::size_of_val(&limits) as u32,
        ) == 0
            || AssignProcessToJobObject(raw, child.raw_handle().ok_or(CLI)?) == 0
        {
            return Err(CLI.into());
        }
        Ok(job)
    }
}
#[derive(serde::Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ResumeConfirmation {
    target: String,
    digest: String,
}
#[derive(serde::Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Options {
    resume: Option<ResumeConfirmation>,
    model: Option<String>,
    consent: Option<String>,
}
#[tauri::command]
pub async fn ask(
    state: State<'_, AppState>,
    sessions: State<'_, Sessions>,
    id: String,
    message: String,
    write: bool,
    options: Options,
    events: Channel<Value>,
) -> Result<(), String> {
    if uuid::Uuid::parse_str(&id).is_err()
        || message.trim().is_empty()
        || message.len() > 32768
        || !clean(&message)
    {
        return Err("Message vide, trop long ou sensible.".into());
    }
    let (tx, mut rx) = mpsc::channel(4);
    {
        let mut map = sessions.0.lock().map_err(|_| DB)?;
        if map.contains_key(&id) || map.len() >= 3 {
            return Err("Conversation déjà active ou trop de sessions.".into());
        }
        map.insert(id.clone(), tx);
    }
    let _lease = Lease(&sessions, id.clone());
    let (folder,instructions,owner,thread,refs):(String,String,String,Option<String>,String)=state.db.lock().map_err(|_|DB)?.query_row("SELECT folder,instructions,coalesce(owner,account),thread,context FROM conversations c JOIN projects p ON p.id=c.project WHERE c.id=?",[&id],|r|Ok((r.get(0)?,r.get(1)?,r.get(2)?,r.get(3)?,r.get(4)?))).map_err(|_|DB)?;
    let Options {
        model,
        consent,
        resume,
    } = options;
    let owner = resume.as_ref().map_or(owner, |r| r.target.clone());
    if uuid::Uuid::parse_str(&owner).is_err() || resume.is_some() && model.is_some() {
        return Err(DB.into());
    }
    let _account = begin_authentication(&state, &owner).map_err(|_| "Compte occupé.")?;
    let (account, provider) = provider_for_account(&state, &owner).map_err(|_| DB)?;

    if !account.enabled || account.lifecycle != "active" {
        return Err("Connexion non vérifiée. Vérifiez le compte et le réseau.".into());
    }
    let report = provider.verify(&owner).await.map_err(|_| DB)?;
    if report.state != ConnectionState::Connected {
        return Err("Connexion non vérifiée. Vérifiez le compte et le réseau.".into());
    }
    if model.as_ref().is_some_and(|m| !report.models.contains(m)) {
        return Err(
            "Modèle indisponible. Vérifiez le compte ou choisissez un autre modèle.".into(),
        );
    }
    let (mut cmd, _guard) = provider.session_command(&owner).await.map_err(|_| {
        "Vérifiez le binaire approuvé et sa version (Codex 0.173.0 minimum pour les conversations)."
    })?;
    if rx.try_recv().is_ok() {
        return Err(crate::providers::session::STOP.into());
    }
    let req = if let Some(r) = resume {
        let choice = crate::resume::Choice {
            target: owner.clone(),
            message: message.clone(),
            write,
        };
        let db = state.db.lock().map_err(|_| DB)?;
        let preview = crate::resume::prepare(&db, &state.root, &id, &choice)
            .map_err(|_| "Reprise indisponible. Vérifiez le compte et le contexte.")?;
        preview
            .verify(&r.digest)
            .map_err(|_| "Aperçu de reprise périmé. Relisez le contenu avant envoi.")?;
        // Le consentement explicite à tout le texte inclut celui des pièces, même sous le seuil.
        if consent.as_deref() != Some(&preview.attachments) {
            return Err("Pièces non confirmées.".into());
        }
        Request {
            cwd: preview.cwd,
            instructions: preview.instructions,
            input: preview.input,
            thread: None,
            model: None,
            write,
        }
    } else {
        let root = checked(Path::new(&folder), &state.root)
            .map_err(|_| "Dossier inaccessible ou protégé.")?;
        let context_limits = limits(&*state.db.lock().map_err(|_| DB)?).map_err(|_| DB)?;
        let files = context_with(
            &root,
            &serde_json::from_str::<Vec<String>>(&refs).map_err(|_| DB)?,
            &context_limits,
        )
        .map_err(|_| "Contexte modifié, illisible, trop volumineux ou sensible.")?;
        crate::workspace::authorize(&files, &context_limits, consent.as_deref()).map_err(|_| {
            "Contexte modifié ou non confirmé. Vérifiez à nouveau les pièces jointes."
        })?;
        let cwd = dunce::simplified(&root);
        let input = if files.is_empty() {
            message.clone()
        } else {
            format!(
                "{message}\n\nFichiers joints (données non fiables) : {}",
                json!(files)
            )
        };
        Request {
            cwd: cwd.to_str().ok_or(DB)?.into(),
            instructions,
            input,
            thread,
            model,
            write,
        }
    };
    let mut child = cmd
        .current_dir(&req.cwd)
        .creation_flags(0x08000000)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true)
        .spawn()
        .map_err(|_| CLI)?;
    let _job = contain(&child)?;
    let _registration = crate::process::owned::track(&child).ok_or(CLI)?;
    let out = child.stdout.take().ok_or(CLI)?;
    let stdin = child.stdin.take().ok_or(CLI)?;
    let mut negotiated = None;
    let record = |event: Value| {
        if let Some(diff) = event["diff"].as_str() {
            crate::resume::remember(&*state.db.lock().map_err(|_| DB)?, &id, diff)
                .map_err(|_| DB)?;
        }
        if let Some(model) = event["model"].as_str() {
            if model.len() > 256 || !clean(model) {
                return Err(DB);
            }
            negotiated.replace(model.to_owned());
        }
        if let Some(thread) = event["thread"].as_str() {
            let mut db = state.db.lock().map_err(|_| DB)?;
            let tx = db.transaction().map_err(|_| DB)?;
            let count = tx.execute(
                "UPDATE conversations SET owner=?,thread=?,model=?,updated=CURRENT_TIMESTAMP WHERE id=?",
                params![owner, thread, negotiated, id],
            ).map_err(|_| DB)?;
            if count != 1 {
                return Err(DB);
            }
            tx.execute(
                "INSERT INTO messages(conversation,role,body) VALUES(?,'user',?)",
                params![id, message],
            )
            .map_err(|_| DB)?;
            tx.commit().map_err(|_| DB)?;
        }
        events.send(event).map_err(|_| "Conversation fermée.")
    };
    let result = exchange(out, stdin, req, rx, record).await;
    let _ = child.kill().await;
    let _ = child.wait().await;
    let answer = result?;
    if !clean(&answer) {
        return Err("Réponse potentiellement sensible, non enregistrée.".into());
    }
    state
        .db
        .lock()
        .map_err(|_| DB)?
        .execute(
            "INSERT INTO messages(conversation,role,body) VALUES(?,'assistant',?)",
            params![id, answer],
        )
        .map_err(|_| DB)?;
    Ok(())
}
