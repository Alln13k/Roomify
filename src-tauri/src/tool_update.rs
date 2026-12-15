use crate::{
    accounts,
    commands::{probe_catalog, AppState},
    providers::{tooling::ToolIdentity, updates::*},
};
#[cfg(windows)]
use crate::{
    commands::begin_authentication,
    providers::{tooling, ConnectionState},
};
use rusqlite::OptionalExtension;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
#[cfg(windows)]
use std::{path::Path, time::Duration};
type Result<T> = std::result::Result<T, String>;
const DB: &str = "Stockage des paramètres indisponible.";
const NETWORK: &str = "Catalogue officiel temporairement indisponible.";
const TRUST: &str = "Outil absent ou modifié. Vérifiez son origine puis approuvez-le dans Comptes.";
#[derive(Serialize, Deserialize)]
#[serde(default)]
struct Saved {
    last_verified: Option<String>,
    policy: Policy,
    latest: Option<String>,
    checked: Option<u64>,
    previous: Option<String>,
    history: Vec<String>,
}
impl Default for Saved {
    fn default() -> Self {
        Self {
            policy: Policy::Notify,
            last_verified: None,
            latest: None,
            checked: None,
            previous: None,
            history: Vec::new(),
        }
    }
}
#[test]
fn fresh_cli_offers_updates_and_keeps_saved_choices() {
    assert_eq!(Saved::default().policy, Policy::Notify);
    assert_eq!(
        serde_json::from_str::<Saved>("{}").unwrap().policy,
        Policy::Notify
    );
    for policy in [Policy::Never, Policy::Notify, Policy::Auto] {
        let value = serde_json::json!({"policy":policy});
        assert_eq!(
            serde_json::from_value::<Saved>(value).unwrap().policy,
            policy
        );
    }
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
#[cfg(windows)]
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
    verified_release(channel, r)
}
fn verified_release(channel: &Channel, r: Release) -> Option<(semver::Version, String)> {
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
#[cfg(windows)]
async fn install(
    window: &tauri::Window,
    root: &Path,
    prefix: &Path,
    version: &semver::Version,
) -> Result<()> {
    let (node, npm, _) = npm_paths().ok_or(TRUST)?;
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
#[cfg(windows)]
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
    let _exclusive = begin_authentication(&state, "update")
        .map_err(|_| "Conversation ou vérification active, mise à jour reportée.")?;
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
        if let Some((_, _, global)) = npm_paths() {
            method = (channel.identify)(path, &global);
            if let Some(prefix) = path
                .strip_prefix(dunce::simplified(&state.root))
                .ok()
                .and_then(|p| p.iter().next())
                .filter(|p| p.to_string_lossy().starts_with("cli-"))
            {
                method = (channel.identify)(path, &dunce::simplified(&state.root).join(prefix));
            }
        } else if (channel.identify)(path, Path::new("")) == Method::Standalone {
            method = Method::Standalone;
        }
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
                if EXCLUDED.contains(&latest.to_string().as_str()) {
                    status.notice = "Version exclue par précaution. Installation suspendue.".into()
                }
                if eligible(status.saved.policy, manual, false, &before, &latest) {
                    let accounts = chat_accounts(&state, &provider)?;
                    let account = {
                        let reports = state.reports.lock().map_err(|_| DB)?;
                        accounts.into_iter().find(|a| {
                            reports.get(&a.id).is_some_and(|r| {
                                r.state == ConnectionState::Connected && !r.models.is_empty()
                            })
                        })
                    }
                    .ok_or("Vérifiez un compte ChatGPT actif avant la mise à jour.")?;
                    if load(&state, &key)?
                        .and_then(|v| serde_json::from_str::<Saved>(&v).ok())
                        .is_none_or(|s| s.policy != status.saved.policy)
                    {
                        return Err("Réglage modifié, installation annulée.".into());
                    }
                    use std::os::windows::fs::OpenOptionsExt;
                    let unlocked = std::fs::OpenOptions::new()
                        .read(true)
                        .share_mode(0)
                        .open(&old.path)
                        .is_ok();
                    let untested = stable(channel.tested).is_none_or(|v| latest > v);
                    let warning = if untested {
                        "Version non testée par Allan. "
                    } else {
                        ""
                    };
                    let next = &latest;
                    let window_ref = &window;
                    let root = &state.root;
                    let provider_id = &provider;
                    let result = stage(root, unlocked, |prefix| async move {
                        install(window_ref, root, &prefix, next).await?;
                        let package = prefix.join("node_modules/@openai");
                        let path = [
                            "codex/node_modules/@openai/codex-win32-x64",
                            "codex-win32-x64",
                            "codex",
                        ]
                        .into_iter()
                        .flat_map(|sub| {
                            ["bin", "codex"].map(|folder| {
                                package
                                    .join(sub)
                                    .join("vendor/x86_64-pc-windows-msvc")
                                    .join(folder)
                                    .join("codex.exe")
                            })
                        })
                        .find(|p| p.is_file())
                        .ok_or(TRUST)?;
                        let path = path.canonicalize().map_err(|_| TRUST)?;
                        if !dunce::simplified(&path).starts_with(dunce::simplified(&prefix)) {
                            return Err(TRUST.into());
                        }
                        let (candidate, identity) = tooling::initialize(
                            provider_id,
                            path,
                            root.clone(),
                            std::env::var_os("SystemRoot").map(PathBuf::from),
                            Some(digest),
                        )
                        .await
                        .map_err(|_| "Empreinte SHA-256 ou version refusée.")?;
                        let version = candidate
                            .detect()
                            .await
                            .ok()
                            .and_then(|r| r.version)
                            .ok_or(TRUST)?;
                        let (models, _) = probe_catalog(candidate.as_ref(), &account.id, true)
                            .await
                            .map_err(|_| {
                                "Test quota, catalogue ou fil en lecture seule en échec."
                            })?;
                        if !compatible(next, &version, true, models.len()) {
                            return Err("Version ou catalogue incompatible.".into());
                        }
                        Ok((candidate, identity, version))
                    })
                    .await;
                    match result {
                        Ok((dir, (candidate, identity, version))) => {
                            let mut registry = state.providers.write().map_err(|_| DB)?;
                            let _path = dir.keep();
                            save(&state, &trusted, &identity)?;
                            if registry.replace(candidate).is_err() {
                                save(&state, &trusted, &old)?;
                                return Err(TRUST.into());
                            }
                            status.saved.previous = Some(before.to_string());
                            status.updated = true;
                            status.installed = Some(version);
                            status.notice=format!("{warning}Codex mis à jour pour Roomify. Version, empreinte, quota, catalogue et Plan vérifiés.");
                        }
                        Err(e) => {
                            status.notice = format!(
                            "{warning}{e} Retour automatique à {before}, outil d’origine conservé."
                        )
                        }
                    }
                    status
                        .saved
                        .history
                        .insert(0, format!("{before} → {latest} · {}", status.notice));
                    status.saved.history.truncate(20);
                }
            }
        } else {
            status.notice = NETWORK.into();
            status.saved.history.insert(
                0,
                format!(
                    "{} → ? · {NETWORK}",
                    status.installed.as_deref().unwrap_or("—")
                ),
            );
            status.saved.history.truncate(20)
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

#[test]
fn fake_channel_requires_stable_windows_asset_with_full_digest() {
    let source = channel("openai.codex").unwrap();
    let fixture = |tag: &str, preview: bool, sha: &str| Release {
        tag_name: tag.into(),
        prerelease: preview,
        draft: false,
        assets: vec![Asset {
            name: source.asset.into(),
            digest: Some(format!("sha256:{sha}")),
        }],
    };
    let hash = "a".repeat(64);
    let valid = verified_release(&source, fixture("rust-v0.177.4", false, &hash)).unwrap();
    assert!(valid.0 > stable("0.177.3").unwrap());
    assert_eq!(valid.1, hash);
    for invalid in [
        fixture("rust-v0.178.0-alpha.1", false, &hash),
        fixture("rust-v0.178.0", true, &hash),
        fixture("rust-v0.178.0", false, "bad"),
    ] {
        assert!(verified_release(&source, invalid).is_none());
    }
}
