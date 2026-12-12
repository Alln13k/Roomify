//! Commandes limitées aux données gérées par Roomify.
use crate::{
    accounts::{self, Account},
    providers::{self, Descriptor, Registry},
};
use rusqlite::Connection;
use std::sync::Mutex;

pub struct AppState {
    pub db: Mutex<Connection>,
    pub providers: Registry,
}
impl AppState {
    pub fn new(db: Connection) -> Result<Self, providers::RegistryError> {
        Ok(Self {
            db: Mutex::new(db),
            providers: providers::builtins()?,
        })
    }
}
#[tauri::command]
pub fn list_providers(state: tauri::State<'_, AppState>) -> Vec<Descriptor> {
    state.providers.list()
}
#[tauri::command]
pub fn list_accounts(state: tauri::State<'_, AppState>) -> Result<Vec<Account>, String> {
    let db = state
        .db
        .lock()
        .map_err(|_| "Le stockage des comptes est indisponible.".to_owned())?;
    accounts::list(&db).map_err(|_| "Impossible de lire les comptes.".to_owned())
}
