//! Commandes limitées aux données gérées par Roomify.
use crate::{
    accounts::{self, Account},
    providers::{
        self,
        codex_discovery::Candidate,
        tooling::{self, ToolIdentity},
        Descriptor, Registry,
    },
};
use rusqlite::{params, Connection};
use std::{
    collections::{HashMap, HashSet},
    path::PathBuf,
    sync::{Mutex, RwLock},
};

pub struct AppState {
    pub db: Mutex<Connection>,
    pub providers: RwLock<Registry>,
    pub root: PathBuf,
    pub reports: Mutex<HashMap<String, providers::Verification>>,
    candidates: Mutex<HashMap<String, (String, PathBuf)>>,
    authenticating: Mutex<HashSet<String>>,
    restore_errors: Mutex<HashMap<String, String>>,
    restore: tokio::sync::OnceCell<()>,
}
impl AppState {
    pub fn new(db: Connection, root: PathBuf) -> Result<Self, providers::RegistryError> {
        let mut registry = providers::builtins()?;
        registry.replace(Box::new(providers::gemini::Gemini))?;
        providers::compatible::register(&mut registry)?;
        registry.replace(Box::new(providers::compatible::OPEN_CODE))?;
        #[cfg(windows)]
        providers::text::restore(&db, &root, &mut registry);
        #[cfg(windows)]
        if let Some(p) = providers::custom::Profile::load(&root) {
            if registry.get(&p.id).is_err() {
                p.register(&mut registry)?
            }
        }
        Ok(Self {
            db: Mutex::new(db),
            providers: RwLock::new(registry),
            root,
            reports: Mutex::default(),
            candidates: Mutex::new(HashMap::new()),
            authenticating: Mutex::new(HashSet::new()),
            restore_errors: Mutex::default(),
            restore: tokio::sync::OnceCell::new(),
        })
    }
    pub(crate) async fn restore_tools(&self) {
        self.restore
            .get_or_init(|| async {
                let saved: Vec<String> = match self.db.lock() {
                    Ok(db) => {
                        match db
                            .prepare("SELECT value FROM settings WHERE name LIKE 'trusted_tool:%'")
                        {
                            Ok(mut statement) => statement
                                .query_map([], |row| row.get(0))
                                .ok()
                                .map(|rows| rows.filter_map(Result::ok).collect())
                                .unwrap_or_default(),
                            Err(_) => Vec::new(),
                        }
                    }
                    Err(_) => Vec::new(),
                };
                for value in saved {
                    let Ok(identity) = serde_json::from_str::<ToolIdentity>(&value) else {
                        continue;
                    };
                    let root = self.root.clone();
                    let system_root = std::env::var_os("SystemRoot").map(PathBuf::from);
                    match tooling::initialize(
                        &identity.provider_id,
                        PathBuf::from(&identity.path),
                        root,
                        system_root,
                        Some(identity.fingerprint),
                    )
                    .await
                    {
                        Ok((provider, _)) => {
                            if let Ok(mut registry) = self.providers.write() {
                                let _ = registry.replace(provider);
                            }
                        }
                        Err(err) => {
                            if let Ok(mut errors) = self.restore_errors.lock() {
                                errors.insert(
                                    identity.provider_id,
                                    format!("{} · {}", identity.path, err),
                                );
                            }
                        }
                    }
                }
            })
            .await;
    }
}
fn installation_dirs(provider_id: &str) -> Vec<PathBuf> {
    let mut directories: Vec<PathBuf> = std::env::var_os("PATH")
        .map(|value| std::env::split_paths(&value).collect())
        .unwrap_or_default();
    #[cfg(windows)]
    if let Some(path) = crate::installer::managed_path(provider_id) {
        if let Some(dir) = path.parent() {
            directories.push(dir.to_owned());
        }
    }
    if let Some(profile) = std::env::var_os("USERPROFILE") {
        directories.extend(providers::codex_discovery::standalone(
            std::path::Path::new(&profile),
        ));
    }
    if let Some(prefix) = std::env::var_os("NPM_CONFIG_PREFIX") {
        directories.push(prefix.into());
    }
    if let Some(appdata) = std::env::var_os("APPDATA") {
        let npm = PathBuf::from(appdata).join("npm");
        if provider_id == providers::terminal::CLAUDE {
            directories.push(npm.join("node_modules/@anthropic-ai/claude-code-win32-x64"));
            directories.push(npm.join("node_modules/@anthropic-ai/claude-code/node_modules/@anthropic-ai/claude-code-win32-x64"));
        }
        directories.push(npm);
    }
    if provider_id == providers::terminal::GOOGLE {
        if let Some(local) = std::env::var_os("LOCALAPPDATA") {
            directories.push(PathBuf::from(local).join("agy/bin"));
        }
    }
    if provider_id == providers::terminal::CLAUDE {
        if let Some(home) = std::env::var_os("USERPROFILE") {
            directories.push(PathBuf::from(home).join(".local/bin"));
        }
    }
    #[cfg(any(target_os = "macos", target_os = "linux"))]
    {
        directories.push("/usr/local/bin".into());
        if let Some(home) = std::env::var_os("HOME") {
            directories.extend(providers::codex_discovery::standalone(
                std::path::Path::new(&home),
            ));
        }
    }
    directories
}
#[tauri::command]
pub async fn list_providers(state: tauri::State<'_, AppState>) -> Result<Vec<Descriptor>, String> {
    state.restore_tools().await;
    let detected = tokio::task::spawn_blocking(|| {
        #[cfg(windows)]
        let ids = crate::installer::IDS;
        #[cfg(unix)]
        let ids = ["openai.codex"];
        ids.map(|id| {
            let dirs = installation_dirs(id);
            let present = match id {
                "google.gemini" | "freebuff.cli" | "opencode.cli" => {
                    let names: &[&str] = match id {
                        "google.gemini" => &["gemini.exe", "gemini.cmd"],
                        "opencode.cli" => &["opencode.exe", "opencode.cmd"],
                        _ => &["freebuff.exe", "freebuff.cmd"],
                    };
                    dirs.iter().any(|d| {
                        d.is_absolute()
                            && !providers::codex_discovery::is_network_path(d)
                            && names.iter().any(|name| d.join(name).is_file())
                    })
                }
                _ => tooling::discover(id, &dirs).is_ok_and(|tools| !tools.is_empty()),
            };
            #[cfg(windows)]
            let managed = crate::installer::managed_path(id)
                .filter(|p| p.is_file())
                .map(|p| p.display().to_string());
            #[cfg(unix)]
            let managed: Option<String> = None;
            (id, present || managed.is_some(), managed)
        })
    })
    .await
    .map_err(|_| "Détection indisponible.")?;
    state
        .providers
        .read()
        .map(|registry| {
            let mut list = registry.list();
            #[cfg(any(target_os = "macos", target_os = "linux"))]
            list.retain(|p| {
                p.id == "openai.codex" || registry.get(&p.id).is_ok_and(|p| p.text_api().is_some())
            });
            for (id, present, managed) in detected {
                if let Some(item) = list.iter_mut().find(|p| p.id == id) {
                    item.capabilities.cli_installer = cfg!(windows);
                    item.capabilities.cli_present = present;
                    item.capabilities.managed_cli = managed;
                    if item.capabilities.tool_detection && !item.available {
                        item.availability =
                            if present { "installed" } else { "toolMissing" }.into();
                    }
                }
            }
            if let Ok(errors) = state.restore_errors.lock() {
                for item in &mut list {
                    if !item.available {
                        if let Some(message) = errors.get(&item.id) {
                            item.description = message.clone();
                        }
                    }
                }
            }
            list
        })
        .map_err(|_| "Le registre est indisponible.".to_owned())
}
#[tauri::command]
pub fn list_accounts(state: tauri::State<'_, AppState>) -> Result<Vec<Account>, String> {
    let db = state
        .db
        .lock()
        .map_err(|_| "Le stockage des comptes est indisponible.".to_owned())?;
    accounts::list(&db).map_err(|_| "Impossible de lire les comptes.".to_owned())
}
#[tauri::command]
pub async fn discover_provider_tools(
    provider_id: String,
    state: tauri::State<'_, AppState>,
) -> Result<Vec<Candidate>, String> {
    if !state
        .providers
        .read()
        .map_err(|_| "Registre indisponible")?
        .get(&provider_id)
        .is_ok_and(|p| p.descriptor().capabilities.tool_detection)
    {
        return Err("Fournisseur invalide.".into());
    }
    let provider = provider_id.clone();
    let discovered = tokio::task::spawn_blocking(move || {
        let directories = installation_dirs(&provider);
        tooling::discover(&provider, &directories)
    })
    .await
    .map_err(|_| "Recherche interrompue.".to_owned())?
    .map_err(|_| "Recherche indisponible pour ce fournisseur.".to_owned())?;
    let mut candidates = state
        .candidates
        .lock()
        .map_err(|_| "Recherche indisponible.".to_owned())?;
    candidates.retain(|_, (id, _)| id != &provider_id);
    let result = discovered
        .into_iter()
        .take(50)
        .map(|item| {
            candidates.insert(
                item.public.id.clone(),
                (provider_id.clone(), item.executable),
            );
            item.public
        })
        .collect();
    Ok(result)
}
#[tauri::command]
pub async fn approve_provider_tool(
    provider_id: String,
    candidate_id: String,
    consent: Option<bool>,
    state: tauri::State<'_, AppState>,
) -> Result<Descriptor, String> {
    if providers::terminal::supported(&provider_id) && consent != Some(true) {
        return Err("Consentement requis.".into());
    }
    if !providers::valid_id(&provider_id) || uuid::Uuid::parse_str(&candidate_id).is_err() {
        return Err("Sélection invalide.".into());
    }
    let _exclusive = begin_authentication(&state, "update").map_err(|_| "Opération en cours.")?;
    let path = {
        let mut candidates = state
            .candidates
            .lock()
            .map_err(|_| "Sélection indisponible.".to_owned())?;
        let (id, path) = candidates
            .remove(&candidate_id)
            .ok_or("Binaire non approuvé. Relancez la recherche.")?;
        if id != provider_id {
            return Err("Sélection invalide.".into());
        }
        path
    };
    let system_root = std::env::var_os("SystemRoot").map(PathBuf::from);
    let display = path.display().to_string();
    let (provider, identity) =
        tooling::initialize(&provider_id, path, state.root.clone(), system_root, None)
            .await
            .map_err(|err| format!("{err} · {display}"))?;
    crate::tool_update::validate_replacement(&state, &identity, provider.as_ref()).await?;
    let descriptor = provider.descriptor();
    let value = serde_json::to_string(&identity)
        .map_err(|_| "Impossible d’enregistrer l’outil.".to_owned())?;
    {
        let db = state
            .db
            .lock()
            .map_err(|_| "Stockage indisponible.".to_owned())?;
        db.execute("INSERT INTO settings (name,value) VALUES (?1,?2) ON CONFLICT(name) DO UPDATE SET value=excluded.value",params![format!("trusted_tool:{provider_id}"),value]).map_err(|_|"Impossible d’enregistrer l’outil.".to_owned())?;
    }
    state
        .providers
        .write()
        .map_err(|_| "Registre indisponible.".to_owned())?
        .replace(provider)
        .map_err(|_| "Fournisseur inconnu.".to_owned())?;
    Ok(descriptor)
}

#[derive(Debug, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommandError {
    code: &'static str,
    message: &'static str,
}
fn error(code: &'static str, message: &'static str) -> CommandError {
    CommandError { code, message }
}
pub(crate) fn provider_for_account(
    state: &AppState,
    id: &str,
) -> Result<(Account, std::sync::Arc<dyn providers::Provider>), CommandError> {
    let account = {
        let db = state
            .db
            .lock()
            .map_err(|_| error("storage", "Stockage indisponible."))?;
        accounts::get(&db, id).map_err(|_| error("accountNotFound", "Compte introuvable."))?
    };
    let provider = state
        .providers
        .read()
        .map_err(|_| error("providerUnavailable", "Fournisseur indisponible."))?
        .get(&account.provider_id)
        .map_err(|_| error("providerUnavailable", "Fournisseur indisponible."))?;
    if !provider.descriptor().available {
        return Err(error("toolMissing", "Outil indisponible ou à vérifier."));
    }
    Ok((account, provider))
}
pub(crate) struct AuthenticationGuard<'a> {
    set: &'a Mutex<HashSet<String>>,
    account: String,
}
impl Drop for AuthenticationGuard<'_> {
    fn drop(&mut self) {
        if let Ok(mut set) = self.set.lock() {
            set.remove(&self.account);
        }
    }
}
pub(crate) fn begin_authentication<'a>(
    state: &'a AppState,
    account: &str,
) -> Result<AuthenticationGuard<'a>, CommandError> {
    let mut set = state
        .authenticating
        .lock()
        .map_err(|_| error("busy", "Opération indisponible."))?;
    if set.contains("update")
        || (account == "update" && !set.is_empty())
        || !set.insert(account.to_owned())
    {
        return Err(error(
            "busy",
            "Une opération est déjà en cours pour ce compte.",
        ));
    }
    Ok(AuthenticationGuard {
        set: &state.authenticating,
        account: account.to_owned(),
    })
}
fn provider_error(error_value: providers::ProviderError) -> CommandError {
    match error_value {
        providers::ProviderError::Probe(_) => error(
            "changedTool",
            "Vérifiez à nouveau l’outil dans le catalogue.",
        ),
        providers::ProviderError::Busy => {
            error("busy", "Une opération est déjà en cours pour ce compte.")
        }
        providers::ProviderError::Cancelled => error("cancelled", "Connexion annulée."),
        providers::ProviderError::Unsupported => {
            error("unsupported", "Cette opération n’est pas disponible.")
        }
        providers::ProviderError::ToolMissing => error("toolMissing", "Outil introuvable."),
        providers::ProviderError::OperationFailed => error(
            "operationFailed",
            "L’opération a échoué. Vérifiez l’outil et réessayez.",
        ),
    }
}
#[tauri::command]
pub async fn create_account(
    provider_id: String,
    display_name: String,
    method: String,
    state: tauri::State<'_, AppState>,
) -> Result<Account, CommandError> {
    state.restore_tools().await;
    let registry = state
        .providers
        .read()
        .map_err(|_| error("providerUnavailable", "Fournisseur indisponible."))?;
    let db = state
        .db
        .lock()
        .map_err(|_| error("storage", "Stockage indisponible."))?;
    accounts::create(&db, &registry, &provider_id, &display_name, &method).map_err(|e| match e {
        accounts::AccountError::InvalidName => {
            error("invalidName", "Saisissez un nom de 1 à 100 caractères.")
        }
        _ => error("createFailed", "Impossible de préparer ce compte."),
    })
}
#[tauri::command]
pub fn rename_account(
    account_id: String,
    display_name: String,
    state: tauri::State<'_, AppState>,
) -> Result<(), CommandError> {
    let _guard = begin_authentication(&state, &account_id)?;
    let db = state
        .db
        .lock()
        .map_err(|_| error("storage", "Stockage indisponible."))?;
    accounts::rename(&db, &account_id, &display_name).map_err(|e| match e {
        accounts::AccountError::InvalidName => {
            error("invalidName", "Saisissez un nom de 1 à 100 caractères.")
        }
        _ => error("renameFailed", "Impossible de renommer ce compte."),
    })
}
#[tauri::command]
pub fn reorder_accounts(
    ids: Vec<String>,
    state: tauri::State<'_, AppState>,
) -> Result<(), CommandError> {
    let mut db = state
        .db
        .lock()
        .map_err(|_| error("storage", "Stockage indisponible."))?;
    accounts::reorder(&mut db, &ids)
        .map_err(|_| error("reorderFailed", "Impossible de réorganiser les comptes."))
}
#[tauri::command]
pub fn set_account_enabled(
    account_id: String,
    enabled: bool,
    state: tauri::State<'_, AppState>,
) -> Result<(), CommandError> {
    let _guard = begin_authentication(&state, &account_id)?;
    let db = state
        .db
        .lock()
        .map_err(|_| error("storage", "Stockage indisponible."))?;
    accounts::set_enabled(&db, &account_id, enabled)
        .map_err(|_| error("updateFailed", "Impossible de modifier ce compte."))
}
#[tauri::command]
pub async fn authenticate_account(
    account_id: String,
    api_key: Option<String>,
    state: tauri::State<'_, AppState>,
) -> Result<providers::ConnectionState, CommandError> {
    let _guard = begin_authentication(&state, &account_id)?;
    state.restore_tools().await;
    let (account, provider) = provider_for_account(&state, &account_id)?;
    if !account.enabled || account.lifecycle == "cleanup_required" {
        return Err(error("disabled", "Ce compte est désactivé."));
    }

    if account.auth_method == "api_key" && !provider.descriptor().capabilities.api_key {
        return Err(error(
            "invalidMethod",
            "Ce fournisseur ne prend plus en charge la connexion par clé.",
        ));
    }
    if provider.text_api().is_some() {
        crate::environment::account_home(&state.root, &account.provider_id, &account.id)
            .map_err(|_| error("storage", "Dossier de compte indisponible."))?;
    }
    let provided = api_key.map(zeroize::Zeroizing::new);
    if provider.text_api().is_some() && account.auth_method == "api_key" {
        state
            .reports
            .lock()
            .map_err(|_| error("busy", "Cache indisponible."))?
            .remove(&account.id);
        if let Some(key) = &provided {
            if provider
                .login_with_api_key(&account.id, key.as_bytes())
                .await
                .map_err(provider_error)?
                != providers::ConnectionState::Connected
            {
                return Err(error(
                    "verificationFailed",
                    "Clé refusée ou accès non autorisé.",
                ));
            }
        }
    }
    let validated = provider.text_api().is_some() && provided.is_some();
    let result = if account.auth_method == "api_key" {
        let secret_account = account.id.clone();
        let secret = tokio::task::spawn_blocking(move || {
            if let Some(value) = provided {
                crate::secrets::store(&secret_account, value.as_bytes())?;
                Ok(zeroize::Zeroizing::new(value.as_bytes().to_vec()))
            } else {
                crate::secrets::retrieve(&secret_account)
            }
        })
        .await
        .map_err(|_| error("keyring", "Trousseau système indisponible."))?
        .map_err(|_| {
            error(
                "keyring",
                "Clé indisponible ou trousseau système inaccessible.",
            )
        })?;
        if validated {
            Ok(providers::ConnectionState::Connected)
        } else {
            provider.login_with_api_key(&account.id, &secret).await
        }
    } else {
        if provided.is_some() {
            return Err(error(
                "invalidMethod",
                "Méthode d’authentification invalide.",
            ));
        }
        provider.login(&account.id).await
    }
    .map_err(provider_error)?;
    if !matches!(
        result,
        providers::ConnectionState::Connected | providers::ConnectionState::CredentialsStored
    ) {
        return Err(error(
            "verificationFailed",
            "La connexion n’a pas pu être confirmée.",
        ));
    }
    let db = state.db.lock().map_err(|_| {
        error(
            "storage",
            "Connexion effectuée, mais enregistrement impossible.",
        )
    })?;
    accounts::set_lifecycle(&db, &account.id, "active").map_err(|_| {
        error(
            "storage",
            "Connexion effectuée, mais enregistrement impossible.",
        )
    })?;
    accounts::mark_checked(&db, &account.id).map_err(|_| {
        error(
            "storage",
            "Connexion effectuée, mais mise à jour impossible.",
        )
    })?;
    state
        .reports
        .lock()
        .map_err(|_| error("busy", "Cache indisponible."))?
        .insert(
            account.id,
            providers::Verification {
                state: result.clone(),
                models: vec![],
                features: Default::default(),
                windows: vec![],
            },
        );
    Ok(result)
}
#[tauri::command]
pub async fn cancel_authentication(
    account_id: String,
    state: tauri::State<'_, AppState>,
) -> Result<(), CommandError> {
    let (_, provider) = provider_for_account(&state, &account_id)?;
    provider.cancel(&account_id).await.map_err(provider_error)
}
#[tauri::command]
pub async fn check_account_status(
    account_id: String,
    state: tauri::State<'_, AppState>,
) -> Result<providers::Verification, CommandError> {
    let _guard = begin_authentication(&state, &account_id)?;
    state.restore_tools().await;
    let (account, provider) = provider_for_account(&state, &account_id)?;

    if !account.enabled || account.lifecycle == "cleanup_required" {
        return Err(error("disabled", "Vérification indisponible."));
    }
    state
        .reports
        .lock()
        .map_err(|_| error("busy", "Cache indisponible."))?
        .remove(&account.id);
    if provider.text_api().is_some() && account.lifecycle != "active" {
        return Err(error(
            "disconnected",
            "Reconnectez ce profil avant vérification.",
        ));
    }
    let status = provider.verify(&account.id).await.map_err(provider_error)?;
    let db = state
        .db
        .lock()
        .map_err(|_| error("storage", "Stockage indisponible."))?;
    accounts::mark_checked(&db, &account.id)
        .map_err(|_| error("storage", "Impossible d’enregistrer la vérification."))?;
    state
        .reports
        .lock()
        .map_err(|_| error("busy", "Cache indisponible."))?
        .insert(account.id, status.clone());
    Ok(status)
}

#[tauri::command]
pub async fn refresh_catalog(
    account_id: String,
    state: tauri::State<'_, AppState>,
) -> Result<providers::Verification, CommandError> {
    let _guard = begin_authentication(&state, &account_id)?;
    let (account, provider) = provider_for_account(&state, &account_id)?;
    let unavailable = || error("models", "Catalogue indisponible.");
    if !account.enabled || account.lifecycle != "active" {
        return Err(unavailable());
    }
    let (models, features) = probe_catalog(provider.as_ref(), &account.id, false).await?;
    let mut cache = state.reports.lock().map_err(|_| unavailable())?;
    let report = cache.get_mut(&account_id).ok_or_else(unavailable)?;
    report.models = models;
    report.features = features;
    Ok(report.clone())
}
#[tauri::command]
pub async fn disconnect_account(
    account_id: String,
    state: tauri::State<'_, AppState>,
) -> Result<(), CommandError> {
    let _guard = begin_authentication(&state, &account_id)?;
    state.restore_tools().await;
    let (account, provider) = provider_for_account(&state, &account_id)?;

    state
        .reports
        .lock()
        .map_err(|_| error("busy", "Cache indisponible."))?
        .remove(&account.id);
    provider.logout(&account.id).await.map_err(provider_error)?;
    let db = state
        .db
        .lock()
        .map_err(|_| error("storage", "Stockage indisponible."))?;
    if provider.text_api().is_some() {
        accounts::set_lifecycle(&db, &account.id, "pending")
            .map_err(|_| error("storage", "Impossible d’enregistrer la déconnexion."))?;
    }
    accounts::mark_checked(&db, &account.id)
        .map_err(|_| error("storage", "Impossible d’enregistrer la déconnexion."))?;
    Ok(())
}

#[tauri::command]
pub async fn remove_account(
    account_id: String,
    erase_home: bool,
    state: tauri::State<'_, AppState>,
) -> Result<(), CommandError> {
    let _guard = begin_authentication(&state, &account_id)?;
    state.restore_tools().await;
    let (account, provider) = provider_for_account(&state, &account_id)?;
    let cleanup = || error("cleanup", "Nettoyage incomplet. Réessayez la suppression.");
    {
        let db = state.db.lock().map_err(|_| cleanup())?;
        accounts::set_lifecycle(&db, &account_id, "cleanup_required").map_err(|_| cleanup())?;
    }
    provider.logout(&account_id).await.map_err(|_| cleanup())?;
    let root = state.root.clone();
    tokio::task::spawn_blocking(move || {
        if account.auth_method == "api_key" {
            crate::secrets::delete(&account.id).map_err(|_| cleanup())?;
        }
        if erase_home {
            crate::environment::remove_home(&root, &account.provider_id, &account.id)
                .map_err(|_| cleanup())?;
        }
        Ok::<(), CommandError>(())
    })
    .await
    .map_err(|_| cleanup())??;
    let db = state.db.lock().map_err(|_| cleanup())?;
    accounts::remove_metadata(&db, &account_id).map_err(|_| cleanup())
}

#[tauri::command]
pub fn terminal_terms(provider_id: String) -> Result<(), String> {
    open_fixed(match provider_id.as_str() {
        providers::terminal::CLAUDE => "https://code.claude.com/docs/en/legal-and-compliance",
        providers::terminal::CURSOR => "https://cursor.com/terms-of-service",
        providers::terminal::GOOGLE => "https://antigravity.google/terms/",
        _ => return Err("Fournisseur inconnu.".into()),
    })
}
#[tauri::command]
pub async fn revoke_terminal(
    provider_id: String,
    state: tauri::State<'_, AppState>,
) -> Result<(), String> {
    if !providers::terminal::supported(&provider_id) {
        return Err("Fournisseur inconnu.".into());
    }
    state.restore_tools().await;
    let _guard = begin_authentication(&state, "update").map_err(|_| "Opération en cours.")?;
    let mut registry = state
        .providers
        .write()
        .map_err(|_| "Registre indisponible.")?;
    let db = state.db.lock().map_err(|_| "Stockage indisponible.")?;
    db.execute(
        "DELETE FROM settings WHERE name=?1",
        [format!("trusted_tool:{provider_id}")],
    )
    .map_err(|_| "Échec de la révocation.")?;
    registry
        .reset_terminal(&provider_id)
        .map_err(|_| "Fournisseur inconnu.".to_string())
}
#[tauri::command]
pub fn installation_help(
    provider_id: String,
    state: tauri::State<'_, AppState>,
) -> Result<(), String> {
    let url = state
        .providers
        .read()
        .map_err(|_| "Registre inaccessible")?
        .get(&provider_id)
        .map_err(|_| "Fournisseur inconnu")?
        .descriptor()
        .installation_url
        .ok_or("Documentation indisponible")?;
    // Seules les adresses intégrées sont autorisées. Aucun argument de la WebView.
    if !tooling::trusted_documentation(&url) {
        return Err("Adresse non autorisée".into());
    }
    open_fixed(&url)
}
#[tauri::command]
pub fn open_issues() -> Result<(), String> {
    open_fixed("https://github.com/Alln13k/Roomify/issues/new/choose")
}
#[tauri::command]
pub fn open_repository() -> Result<(), String> {
    open_fixed("https://github.com/Alln13k/Roomify")
}
#[cfg(any(target_os = "macos", target_os = "linux"))]
pub(crate) fn open_fixed(url: &str) -> Result<(), String> {
    if std::process::Command::new(if cfg!(target_os = "linux") {
        "/usr/bin/xdg-open"
    } else {
        "/usr/bin/open"
    })
    .arg(url)
    .status()
    .is_ok_and(|s| s.success())
    {
        Ok(())
    } else {
        Err("Ouverture impossible".into())
    }
}
#[cfg(windows)]
pub(crate) fn open_fixed(url: &str) -> Result<(), String> {
    #[link(name = "shell32")]
    extern "system" {
        fn ShellExecuteW(
            hwnd: isize,
            operation: *const u16,
            file: *const u16,
            params: *const u16,
            directory: *const u16,
            show: i32,
        ) -> isize;
    }
    let wide: Vec<_> = url.encode_utf16().chain([0]).collect();
    let null = std::ptr::null();
    // SAFETY: chaîne UTF-16 terminée par zéro, valide pendant l’appel synchrone.
    if unsafe { ShellExecuteW(0, null, wide.as_ptr(), null, null, 1) } <= 32 {
        Err("Ouverture impossible".into())
    } else {
        Ok(())
    }
}

pub(crate) async fn probe_catalog(
    provider: &dyn providers::Provider,
    id: &str,
    validate: bool,
) -> Result<(Vec<String>, providers::Features), CommandError> {
    use std::process::Stdio;
    let unavailable = || error("models", "Catalogue indisponible.");
    if provider.descriptor().capabilities.text_only
        && provider.descriptor().capabilities.model_selection
    {
        let report = provider.verify(id).await.map_err(provider_error)?;
        if report.state != providers::ConnectionState::Connected {
            return Err(error(
                "disconnected",
                "Compte déconnecté. Reconnectez-le avant de choisir un modèle.",
            ));
        }
        return Ok((report.models, report.features));
    }
    if provider.descriptor().capabilities.text_only {
        return Err(unavailable());
    }
    let (mut cmd, _file, _) = provider.session_command(id).await.map_err(provider_error)?;
    #[cfg(windows)]
    cmd.creation_flags(0x08000000);
    #[cfg(any(target_os = "macos", target_os = "linux"))]
    cmd.process_group(0);
    let mut child = cmd
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true)
        .spawn()
        .map_err(|_| unavailable())?;
    #[cfg(windows)]
    let _job = crate::conversation::contain(&child).map_err(|_| unavailable())?;
    let _registration = crate::process::owned::track(&child).ok_or_else(unavailable)?;
    let result = tokio::time::timeout(
        std::time::Duration::from_secs(10),
        providers::codex_rpc::models_only(&mut child, validate),
    )
    .await;
    let _ = child.kill().await;
    let _ = child.wait().await;
    let (models, features) = result.map_err(|_| unavailable())?.map_err(provider_error)?;
    Ok((models, features))
}

#[tauri::command]
pub async fn import_text_provider(state: tauri::State<'_, AppState>) -> Result<bool, String> {
    use providers::text::{Definition, Trust};
    let app = state.root.clone();
    const INVALID: &str = "Définition v3 ou exécutable local invalide.";
    let picked =
        tauri::async_runtime::spawn_blocking(move || -> Result<Option<Trust>, &'static str> {
            let Some(path) = rfd::FileDialog::new()
                .set_title("Définition Roomify texte v3")
                .add_filter("JSON", &["json"])
                .pick_file()
            else {
                return Ok(None);
            };
            let definition = Definition::read(&path, &app).map_err(|_| INVALID)?;
            let Some(path) = rfd::FileDialog::new()
                .set_title("Programme compatible roomify-text/1")
                .add_filter("Application", &["exe"])
                .pick_file()
            else {
                return Ok(None);
            };
            crate::attachments::validate(&path, &app).map_err(|_| INVALID)?;
            let trust = Trust::new(definition, &path).map_err(|_| INVALID)?;
            if !crate::attachments::confirm(
                "Faire confiance à ce programme ?",
                format!("{}\nAucune exécution à l’import.", trust.preview()),
            ) {
                return Ok(None);
            }
            Ok(Some(trust))
        })
        .await
        .map_err(|_| INVALID)??;
    let Some(trust) = picked else {
        return Ok(false);
    };
    let mut registry = state.providers.write().map_err(|_| INVALID)?;
    let db = state.db.lock().map_err(|_| INVALID)?;
    trust.install(&db, &state.root, &mut registry)?;
    Ok(true)
}
