use crate::{
    accounts,
    commands::{begin_authentication, probe_catalog, AppState},
    providers::{
        tooling::{self, ToolIdentity},
        updates::*,
        ConnectionState,
    },
};
use rusqlite::OptionalExtension;
use serde::{Deserialize, Serialize};
use std::{
    path::{Path, PathBuf},
    time::Duration,
};
type Result<T> = std::result::Result<T, String>;
const DB: &str = "Stockage des paramètres indisponible.";
const NETWORK: &str = "Catalogue officiel temporairement indisponible.";
const TRUST: &str = "Outil absent ou modifié. Vérifiez son origine puis approuvez-le dans Comptes.";
#[derive(Serialize, Deserialize, Default)]
#[serde(default)]
struct Saved {
    last_verified: Option<String>,
    policy: Policy,
    latest: Option<String>,
    checked: Option<u64>,
    previous: Option<String>,
}
#[derive(Serialize)]
pub struct Status {
    #[serde(flatten)]
    saved: Saved,
    installed: Option<String>,
    tested: &'static str,
    minimum: &'static str,
    method: Method,
    newer: bool,
    untested: bool,
    notice: String,
    updated: bool,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Action {
    Read,
    Check,
    Configure { policy: Policy },
    Install,
    Automatic,
}
fn load(state: &AppState, key: &str) -> Result<Option<String>> {
    state
        .db
        .lock()
        .map_err(|_| DB)?
        .query_row("SELECT value FROM settings WHERE name=?", [key], |r| {
            r.get(0)
        })
        .optional()
        .map_err(|_| DB.into())
}
fn save(state: &AppState, key: &str, obj: &impl Serialize) -> Result<()> {
    let value = serde_json::to_string(obj).map_err(|_| DB)?;
    state.db.lock().map_err(|_|DB)?.execute("INSERT INTO settings (name,value) VALUES (?1,?2) ON CONFLICT(name) DO UPDATE SET value=excluded.value",[key,&value]).map_err(|_|DB)?;
    Ok(())
}
#[derive(Deserialize)]
struct Release {
    tag_name: String,
    assets: Vec<Asset>,
    draft: bool,
    prerelease: bool,
}
#[derive(Deserialize)]
struct Asset {
    name: String,
    digest: Option<String>,
}
async fn release(channel: &Channel) -> Option<(semver::Version, String)> {
    let r = reqwest::Client::builder()
        .tls_backend_native()
        .user_agent("Roomify")
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(18))
        .build()
        .ok()?
        .get(channel.release)
        .send()
        .await
        .ok()?
        .error_for_status()
        .ok()?
        .json::<Release>()
        .await
        .ok()?;
    if r.draft || r.prerelease {
        return None;
    }
    let version = stable(r.tag_name.strip_prefix("rust-v")?)?;
    let digest = r
        .assets
        .into_iter()
        .find(|a| a.name == channel.asset)?
        .digest?;
    let sha = digest.strip_prefix("sha256:")?;
    (sha.len() == 64 && sha.bytes().all(|b| b.is_ascii_hexdigit())).then(|| (version, sha.into()))
}
fn npm_paths() -> Option<(PathBuf, PathBuf, PathBuf)> {
    let prefix = PathBuf::from(std::env::var_os("APPDATA")?).join("npm");
    let home = PathBuf::from(std::env::var_os("ProgramFiles")?).join("nodejs");
    let npm = home.join("node_modules/npm/bin/npm-cli.js");
    let node = home.join("node.exe");
    for path in [&prefix, &node, &npm] {
        if !path.is_absolute() || dunce::simplified(&path.canonicalize().ok()?) != path {
            return None;
        }
    }
    Some((node, npm, prefix))
}
async fn install(window: &tauri::Window, root: &Path, version: &semver::Version) -> Result<()> {
    let (node, npm, prefix) = npm_paths().ok_or(TRUST)?;
    let env: Vec<_> = [
        "SystemRoot",
        "TEMP",
        "TMP",
        "LOCALAPPDATA",
        "APPDATA",
        "USERPROFILE",
    ]
    .into_iter()
    .filter_map(|k| std::env::var_os(k).map(|v| (k, v)))
    .collect();
    let package = format!("@openai/codex@{version}");
    let config = root.join("empty-npm-config");
    if config.exists() {
        return Err(TRUST.into());
    }
    use tauri::Emitter;
    // Count completed npm downloads, never infer byte progress from elapsed time.
    let cache = tempfile::Builder::new()
        .prefix("npm-")
        .tempdir_in(root)
        .map_err(|_| TRUST)?;
    let target = format!("{package}-win32-x64");
    let steps = [
        vec!["cache", "add", &package],
        vec!["cache", "add", &target],
        vec![
            "install",
            "--offline",
            "--global",
            "--prefix",
            prefix.to_str().ok_or(TRUST)?,
            &package,
        ],
    ];
    for (n, step) in steps.into_iter().enumerate() {
        let _ = window.emit("roomify-tool-progress", n);
        let mut args = vec![npm.to_str().ok_or(TRUST)?];
        args.extend(step);
        args.extend([
            "--cache",
            cache.path().to_str().ok_or(TRUST)?,
            "--registry=https://registry.npmjs.org/",
            "--userconfig",
            config.to_str().ok_or(TRUST)?,
            "--globalconfig",
            "NUL",
            "--ignore-scripts",
            "--no-audit",
            "--no-fund",
            "--logs-max=0",
        ]);
        if !crate::process::run(
            &node,
            &args,
            &env.iter()
                .map(|(k, v)| (*k, v.as_os_str()))
                .collect::<Vec<_>>(),
            None,
            Duration::from_secs(180),
        )
        .await
        .is_ok_and(|r| r.success)
        {
            return Err("Téléchargement ou installation npm en échec. Vérifiez le réseau, les sessions ouvertes et les droits utilisateur.".into());
        }
    }
    Ok(())
}
fn chat_accounts(state: &AppState, id: &str) -> Result<Vec<accounts::Account>> {
    let db = state.db.lock().map_err(|_| DB)?;
    Ok(accounts::list(&db)
        .map_err(|_| DB)?
        .into_iter()
        .filter(|a| {
            a.enabled
                && a.lifecycle == "active"
                && a.provider_id == id
                && a.auth_method == "account"
        })
        .collect())
}
pub(crate) async fn validate_replacement(
    state: &AppState,
    identity: &ToolIdentity,
    candidate: &dyn crate::providers::Provider,
) -> Result<()> {
    let id = &identity.provider_id;
    let Some(previous) = load(state, &format!("trusted_tool:{id}"))? else {
        return Ok(());
    };
    let old: ToolIdentity = serde_json::from_str(&previous).map_err(|_| DB)?;
    if old.fingerprint == identity.fingerprint {
        return Ok(());
    }
    let accounts = chat_accounts(state, id)?;
    if accounts.is_empty() {
        return Ok(());
    }
    let saved = load(state, &format!("updates:{id}"))?
        .and_then(|v| serde_json::from_str::<Saved>(&v).ok())
        .unwrap_or_default();
    for account in accounts {
        if let Ok((models, _)) = probe_catalog(candidate, &account.id, true).await {
            if !models.is_empty() {
                return Ok(());
            }
        }
    }
    let version = saved
        .last_verified
        .as_deref()
        .and_then(stable)
        .map(|v| v.to_string())
        .unwrap_or_else(|| "précédente".into());
    Err(format!("Auto-test du compte, des quotas ou du catalogue en échec. Empreinte non remplacée. Vérifiez le réseau ou restaurez la version {version} par le canal d’installation initial."))
}
#[tauri::command]
pub async fn tool_update(
    window: tauri::Window,
    state: tauri::State<'_, AppState>,
    provider: String,
    action: Action,
) -> Result<Status> {
    let channel = channel(&provider).ok_or("Fournisseur sans canal intégré.")?;
    let key = format!("updates:{provider}");
    let trusted = format!("trusted_tool:{provider}");
    let mut saved: Saved = load(&state, &key)?
        .map(|s| serde_json::from_str(&s))
        .transpose()
        .map_err(|_| DB)?
        .unwrap_or_default();
    if let Action::Configure { policy } = &action {
        saved.policy = *policy;
        save(&state, &key, &saved)?
    }
    state.restore_tools().await;
    let id = load(&state, &trusted)?.and_then(|v| serde_json::from_str::<ToolIdentity>(&v).ok());
    let current = state
        .providers
        .read()
        .map_err(|_| DB)?
        .get(&provider)
        .map_err(|_| TRUST)?;
    let installed = current.detect().await.ok().and_then(|r| r.version);
    let mut method = Method::Manual;
    if let Some(old) = &id {
        let path = dunce::simplified(Path::new(&old.path));
        method = (channel.identify)(path, &npm_paths().map(|p| p.2).unwrap_or_default());
    }
    let mut status = Status {
        saved,
        installed,
        method,
        minimum: channel.minimum,
        tested: channel.tested,
        newer: false,
        untested: false,
        notice: String::new(),
        updated: false,
    };
    let manual = matches!(action, Action::Install);
    let automatic = matches!(action, Action::Automatic) && status.saved.policy == Policy::Auto;
    if manual || automatic || matches!(action, Action::Check) {
        if let Some((latest, digest)) = release(&channel).await {
            status.saved.latest = Some(latest.to_string());
            status.saved.checked = Some(
                std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap_or_default()
                    .as_secs(),
            );
            save(&state, &key, &status.saved)?;
            if (manual || automatic) && method == Method::Npm {
                let old = id.ok_or(TRUST)?;
                let before = status.installed.as_deref().and_then(stable).ok_or(TRUST)?;
                let _lease=begin_authentication(&state,"update").map_err(|_|"Mise à jour refusée pendant une opération. Réessayez après la génération ou la vérification.")?;
                if eligible(status.saved.policy, manual, false, &before, &latest) {
                    let account = chat_accounts(&state, &provider)?.into_iter().next().ok_or(
                        "Un compte ChatGPT actif est nécessaire pour tester la compatibilité.",
                    )?;
                    let check = state
                        .reports
                        .lock()
                        .map_err(|_| DB)?
                        .get(&account.id)
                        .cloned()
                        .ok_or("Vérifiez le compte avant la mise à jour.")?;
                    if check.state != ConnectionState::Connected || check.models.is_empty() {
                        return Err(
                            "Vérifiez le premier compte ChatGPT actif avant la mise à jour.".into(),
                        );
                    }
                    if load(&state, &key)?
                        .and_then(|v| serde_json::from_str::<Saved>(&v).ok())
                        .is_none_or(|s| s.policy != status.saved.policy)
                    {
                        return Err("Réglage modifié, installation annulée.".into());
                    }
                    status.saved.previous = Some(before.to_string());
                    save(&state, &key, &status.saved)?;
                    let rollback=format!("Outil non activé. Retour dans PowerShell : npm install -g @openai/codex@{before} puis vérifiez l’empreinte dans Comptes.");
                    install(&window, &state.root, &latest)
                        .await
                        .map_err(|e| format!("{e} {rollback}"))?;
                    let (candidate, identity) = tooling::initialize(
                        &provider,
                        PathBuf::from(old.path),
                        state.root.clone(),
                        std::env::var_os("SystemRoot").map(PathBuf::from),
                        Some(digest),
                    )
                    .await
                    .map_err(|_| {
                        format!("Version ou empreinte officielle non confirmée. {rollback}")
                    })?;
                    let version = candidate
                        .detect()
                        .await
                        .ok()
                        .and_then(|r| r.version)
                        .unwrap_or_default();
                    let (models, _) = probe_catalog(candidate.as_ref(), &account.id, true)
                        .await
                        .map_err(|_| rollback.clone())?;
                    if !compatible(
                        &latest,
                        &version,
                        check.state == ConnectionState::Connected,
                        models.len(),
                    ) {
                        return Err(format!("Échec de l’auto-test. {rollback}"));
                    }
                    save(&state, &trusted, &identity)?;
                    state
                        .providers
                        .write()
                        .map_err(|_| DB)?
                        .replace(candidate)
                        .map_err(|_| DB)?;
                    status.updated = true;
                    status.installed = Some(version);
                    let count = models.iter().filter(|m| !check.models.contains(m)).count();
                    status.notice = format!("Codex mis à jour. {count} nouveau(x) modèle(s).");
                }
            }
        } else {
            status.notice = NETWORK.into()
        }
    }
    if let Some(local) = status.installed.as_deref().and_then(stable) {
        status.saved.last_verified = Some(local.to_string());
        save(&state, &key, &status.saved)?;
        status.newer = status
            .saved
            .latest
            .as_deref()
            .and_then(stable)
            .is_some_and(|v| v > local);
        status.untested = stable(channel.tested).is_some_and(|v| local > v)
    } else if id_missing(&state, &trusted)? {
        status.notice = TRUST.into()
    }
    Ok(status)
}
fn id_missing(state: &AppState, key: &str) -> Result<bool> {
    Ok(load(state, key)?.is_some())
}
