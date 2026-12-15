//! The WebView supplies database identifiers, never a path, command or TOML value.
use crate::{
    commands::{begin_authentication, provider_for_account, AppState},
    providers::{
        build_profile::{profile, Action},
        codex_rpc::{response, send},
        session::{exchange, Request},
        Provider,
    },
};
use serde_json::{json, Value};
use std::{
    fs,
    os::windows::fs::{MetadataExt, OpenOptionsExt},
    path::{Path, PathBuf},
    process::Stdio,
    time::Duration,
};
use tokio::{io::BufReader, process::Child, sync::mpsc};
type Result<T> = std::result::Result<T, String>;
const INVALID: &str = "Vérifiez le compte actif et le dossier de cette conversation.";
const CLI: &str = "Contrôle Codex indisponible. Vérifiez la version et l’installation de la CLI.";
const REFUSED: &str =
    "Codex n’a pas confirmé le réglage. Relisez le profil et vérifiez les règles du poste.";
const UNSAFE: &str = "Profil absent, inaccessible ou redirigé. Vérifiez le compte dans Roomify.";
const CHANGED: &str = "Réglage déjà présent, inaccessible ou modifié. Relisez le diagnostic.";

// Keep every account-directory component pinned while we read or ask Codex to write.
fn pin_home(root: &Path, account: &str) -> Result<(PathBuf, Vec<fs::File>)> {
    if uuid::Uuid::parse_str(account)
        .map(|v| v.to_string())
        .as_deref()
        != Ok(account)
    {
        return Err(INVALID.into());
    }
    let mut dir = root.to_path_buf();
    let mut locks = Vec::new();
    for segment in ["", "providers", "openai.codex", "accounts", account] {
        if !segment.is_empty() {
            dir.push(segment)
        }
        let file = fs::OpenOptions::new()
            .read(true)
            .share_mode(3)
            .custom_flags(0x02200000)
            .open(&dir)
            .map_err(|_| UNSAFE)?;
        let meta = file.metadata().map_err(|_| UNSAFE)?;
        if !meta.is_dir() || meta.file_attributes() & 0x400 != 0 {
            return Err(UNSAFE.into());
        }
        locks.push(file);
    }
    Ok((dir, locks))
}

async fn write_one(child: &mut Child, edit: (String, &'static str), home: &Path) -> Result<()> {
    let mut w = child.stdin.take().ok_or(CLI)?;
    let mut r = BufReader::new(child.stdout.take().ok_or(CLI)?);
    send(&mut w,&json!({"id":1,"method":"initialize","params":{"clientInfo":{"name":"roomify","version":env!("CARGO_PKG_VERSION")}}})).await.map_err(|_|CLI)?;
    if !response(&mut r, 1).await.map_err(|_| CLI)?["result"].is_object() {
        return Err(CLI.into());
    }
    send(&mut w, &json!({"method":"initialized","params":{}}))
        .await
        .map_err(|_| CLI)?;
    let path = home.join("config.toml");
    send(&mut w,&json!({"method":"config/value/write","id":2,"params":{"filePath":path.to_str().ok_or(UNSAFE)?,"keyPath":edit.0,"value":edit.1,"mergeStrategy":"replace"}})).await.map_err(|_|REFUSED)?;
    let reply = response(&mut r, 2).await.map_err(|_| REFUSED)?;
    if reply["result"]["status"] != "ok" && reply["result"]["status"] != "okOverridden" {
        return Err(REFUSED.into());
    }
    Ok(())
}

async fn launch(
    provider: &dyn Provider,
    id: &str,
    cwd: &Path,
    mxc: bool,
) -> Result<(Child, fs::File, String)> {
    if provider.descriptor().capabilities.text_only {
        return Err(CLI.into());
    }
    let (mut cmd, file, version) = provider.session_command(id).await.map_err(|_| CLI)?;
    if mxc {
        cmd.args(["-c", r#"windows.sandbox="mxc""#]);
    }
    let child = cmd
        .current_dir(cwd)
        .creation_flags(0x08000000)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true)
        .spawn()
        .map_err(|_| CLI)?;
    Ok((child, file, version))
}

#[tauri::command]
pub async fn build_diagnostic(
    state: tauri::State<'_, AppState>,
    id: String,
    account_id: String,
    action: Action,
    mxc: bool,
    automatic: bool,
) -> Result<Value> {
    let (folder,owner):(String,String)=state.db.lock().map_err(|_|INVALID)?.query_row("SELECT folder,coalesce(owner,?2) FROM conversations c JOIN projects p ON p.id=c.project WHERE c.id=?1 AND (owner IS NULL OR owner=?2)",rusqlite::params![id,account_id],|row|Ok((row.get(0)?,row.get(1)?))).map_err(|_|INVALID)?;
    let _lease = begin_authentication(&state, &owner)
        .map_err(|_| "Compte occupé. Attendez la fin de la génération.")?;
    let (account, provider) = provider_for_account(&state, &owner).map_err(|_| INVALID)?;
    if account.provider_id != "openai.codex" || !account.enabled || account.lifecycle != "active" {
        return Err(INVALID.into());
    }
    let dir = crate::workspace::checked(Path::new(&folder), &state.root).map_err(|_| INVALID)?;
    let cwd = dunce::simplified(&dir);
    let (home, _locks) = pin_home(&state.root, &owner)?;
    let before = profile(&home, cwd);
    let mut result = json!({"profile":before,"accountId":owner,"cwd":cwd,"home":home,"policy":if automatic{"on-request"}else{"untrusted"},"sandbox":"non interrogé","readiness":"non interrogé","version":"non interrogée","cause":null,"probe":false});
    if action == Action::Inspect {
        return Ok(result);
    }
    if before.config == "illisible ou non sûr" {
        return Err(UNSAFE.into());
    }
    let changing = matches!(action, Action::Trust | Action::Mxc);
    if changing {
        let edit = action.edit(before, cwd).ok_or(CHANGED)?;
        let reason=match action{
        Action::Trust=>"Faire confiance uniquement à ce dossier ? Codex pourra charger sa configuration locale, qui peut lancer des programmes. Refusez si vous ne maîtrisez pas son contenu.",
        Action::Mxc=>"Enregistrer windows.sandbox = \"mxc\" pour tous les projets de ce compte ? Ce mode exige un Windows compatible et peut être interdit par votre organisation.",
        _=>return Err(INVALID.into()),
    };
        let prompt=format!("{reason}\n\nCompte : {}\nProjet : {}\nFichier : {}\n\nUn seul réglage sera demandé à Codex, puis vérifié sans envoyer votre brouillon. Aucune élévation.",account.display_name,cwd.display(),home.join("config.toml").display());
        let agreed = tauri::async_runtime::spawn_blocking(move || {
            crate::attachments::confirm("Confirmer dans le profil Codex isolé", prompt)
        })
        .await
        .map_err(|_| INVALID)?;
        if !agreed {
            return Err("Annulé. Aucun réglage envoyé à Codex.".into());
        }
        if action == Action::Mxc {
            let trial = probe(provider.as_ref(), &owner, cwd, &home, automatic, true);
            let d = tokio::time::timeout(Duration::from_secs(35), trial)
                .await
                .map_err(|_| CLI)??;
            if d["readiness"] != "ready"
                || d["sandbox"] != "workspaceWrite"
                || !d["cause"].is_null()
            {
                return Err(
                    "MXC temporaire n’a pas confirmé les protections. Aucun réglage enregistré."
                        .into(),
                );
            }
        }
        let scratch = tempfile::tempdir().map_err(|_| CLI)?;
        let (mut child, _file, _version) =
            launch(provider.as_ref(), &owner, scratch.path(), false).await?;
        let _job = crate::conversation::contain(&child)?;
        let _tracking = crate::process::owned::track(&child).ok_or(CLI)?;
        if action.edit(profile(&home, cwd), cwd) != Some(edit.clone()) {
            return Err(CHANGED.into());
        }
        let written =
            tokio::time::timeout(Duration::from_secs(30), write_one(&mut child, edit, &home)).await;
        let _ = child.kill().await;
        let _ = child.wait().await;
        written.map_err(|_| REFUSED)??;
        let after = profile(&home, cwd);
        if (action == Action::Trust && after.trust != "oui")
            || (action == Action::Mxc && after.sandbox != "mxc")
        {
            return Err(REFUSED.into());
        }
        result["profile"] = json!(after);
        result["saved"] = json!(true);
    }
    // Verify in a fresh process, with no transient override masking a persisted setting.
    let temporary = mxc && !changing;
    let check = probe(provider.as_ref(), &owner, cwd, &home, automatic, temporary);
    match tokio::time::timeout(Duration::from_secs(35), check).await {
        Ok(Ok(data)) => {
            let fields = data.as_object().ok_or(INVALID)?;
            result
                .as_object_mut()
                .ok_or(INVALID)?
                .extend(fields.clone());
            result["probe"] = json!(true);
            result["temporaryMxc"] = json!(temporary);
        }
        _ => {
            result["cause"]=json!("Le démarrage du fil de vérification a échoué. Vérifiez la CLI, la compatibilité Windows et les règles du poste. Aucune écriture de projet confirmée.");
        }
    }
    Ok(result)
}
async fn probe(
    provider: &dyn Provider,
    owner: &str,
    cwd: &Path,
    home: &Path,
    automatic: bool,
    temporary: bool,
) -> Result<Value> {
    let (mut child, _file, version) = launch(provider, owner, cwd, temporary).await?;
    let _job = crate::conversation::contain(&child)?;
    let _tracking = crate::process::owned::track(&child).ok_or(CLI)?;
    let r = child.stdout.take().ok_or(CLI)?;
    let w = child.stdin.take().ok_or(CLI)?;
    let (_tx, rx) = mpsc::channel(1);
    let req = Request {
        probe_only: true,
        full: false,
        profile: profile(home, cwd),
        cwd: cwd.to_str().ok_or(INVALID)?.into(),
        instructions: String::new(),
        input: String::new(),
        thread: None,
        write: true,
        automatic,
        model: None,
        effort: None,
        images: vec![],
    };
    let mut diagnostic = None;
    let _ = exchange(r, w, req, rx, |v| {
        if let Some(d) = v.get("diagnostic") {
            diagnostic = Some(d.clone());
        }
        Ok(())
    })
    .await;
    let _ = child.kill().await;
    let _ = child.wait().await;
    let mut data = diagnostic.ok_or(CLI)?;
    data["version"] = json!(version);
    Ok(data)
}
