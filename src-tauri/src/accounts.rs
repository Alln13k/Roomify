use crate::providers::{Registry, RegistryError};
use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;
use uuid::Uuid;

#[derive(Debug, thiserror::Error)]
pub enum AccountError {
    #[error("Nom invalide")]
    InvalidName,
    #[error("Identifiant invalide")]
    InvalidId,
    #[error("Compte introuvable")]
    NotFound,
    #[error(transparent)]
    Provider(#[from] RegistryError),
    #[error("Erreur de stockage")]
    Database(#[from] rusqlite::Error),
}
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    pub id: String,
    pub provider_id: String,
    pub display_name: String,
    pub auth_method: String,
    pub position: i64,
    pub enabled: bool,
    pub created_at: String,
    pub lifecycle: String,
    pub updated_at: String,
    pub last_checked_at: Option<String>,
    pub last_used_at: Option<String>,
}
fn read(row: &rusqlite::Row<'_>) -> rusqlite::Result<Account> {
    Ok(Account {
        id: row.get(0)?,
        provider_id: row.get(1)?,
        display_name: row.get(2)?,
        auth_method: row.get(3)?,
        position: row.get(4)?,
        enabled: row.get(5)?,
        created_at: row.get(6)?,
        lifecycle: row.get(7)?,
        updated_at: row.get(8)?,
        last_checked_at: row.get(9)?,
        last_used_at: row.get(10)?,
    })
}
fn name(value: &str) -> Result<&str, AccountError> {
    let value = value.trim();
    if !crate::workspace::clean(value)
        || value.is_empty()
        || value.chars().count() > 100
        || value.chars().any(char::is_control)
    {
        return Err(AccountError::InvalidName);
    }
    Ok(value)
}
fn id(value: &str) -> Result<String, AccountError> {
    let parsed = Uuid::parse_str(value).map_err(|_| AccountError::InvalidId)?;
    if parsed.to_string() != value {
        return Err(AccountError::InvalidId);
    }
    Ok(value.to_owned())
}
pub fn list(db: &Connection) -> Result<Vec<Account>, AccountError> {
    let mut statement=db.prepare("SELECT id, provider_id, display_name, auth_method, position, enabled, created_at, lifecycle, updated_at, last_checked_at, last_used_at FROM accounts ORDER BY position,id")?;
    let rows = statement.query_map([], read)?;
    Ok(rows.collect::<Result<Vec<_>, _>>()?)
}
pub fn get(db: &Connection, account_id: &str) -> Result<Account, AccountError> {
    let account_id = id(account_id)?;
    db.query_row("SELECT id, provider_id, display_name, auth_method, position, enabled, created_at, lifecycle, updated_at, last_checked_at, last_used_at FROM accounts WHERE id=?1",[account_id],read).optional()?.ok_or(AccountError::NotFound)
}
pub fn create(
    db: &Connection,
    registry: &Registry,
    provider_id: &str,
    display_name: &str,
    method: &str,
) -> Result<Account, AccountError> {
    let d = registry.get(provider_id)?.descriptor();
    if d.capabilities.single_account && list(db)?.iter().any(|a| a.provider_id == provider_id) {
        return Err(AccountError::Provider(RegistryError::Duplicate));
    }
    if !d.available
        || (method == "account" && !d.capabilities.account_login)
        || (method == "api_key" && !d.capabilities.api_key)
        || !matches!(method, "account" | "api_key")
    {
        return Err(AccountError::Provider(RegistryError::Unknown));
    }
    let display_name = name(display_name)?;
    let account_id = Uuid::new_v4().to_string();
    db.execute("INSERT INTO accounts (id,provider_id,display_name,auth_method,position,lifecycle) VALUES (?1,?2,?3,?4,COALESCE((SELECT MAX(position)+1 FROM accounts),0),'pending')",params![account_id,provider_id,display_name,method])?;
    get(db, &account_id)
}
pub fn rename(db: &Connection, account_id: &str, display_name: &str) -> Result<(), AccountError> {
    let account_id = id(account_id)?;
    let display_name = name(display_name)?;
    if db.execute("UPDATE accounts SET display_name=?1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?2",params![display_name,account_id])?==0 {return Err(AccountError::NotFound)}
    Ok(())
}
pub fn reorder(db: &mut Connection, ids: &[String]) -> Result<(), AccountError> {
    let tx = db.transaction()?;
    let existing = list(&tx)?;
    let expected: std::collections::BTreeSet<_> = existing.iter().map(|a| a.id.as_str()).collect();
    let actual: std::collections::BTreeSet<_> = ids.iter().map(String::as_str).collect();
    if ids.len() != existing.len() || expected != actual {
        return Err(AccountError::InvalidId);
    }
    for (position, account_id) in ids.iter().enumerate() {
        tx.execute(
            "UPDATE accounts SET position=?1 WHERE id=?2",
            params![position as i64, account_id],
        )?;
    }
    tx.commit()?;
    Ok(())
}

pub fn set_lifecycle(
    db: &Connection,
    account_id: &str,
    lifecycle: &str,
) -> Result<(), AccountError> {
    let account_id = id(account_id)?;
    if !matches!(lifecycle, "pending" | "active" | "cleanup_required") {
        return Err(AccountError::InvalidId);
    }
    if db.execute("UPDATE accounts SET lifecycle=?1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?2",params![lifecycle,account_id])?==0{return Err(AccountError::NotFound)}
    Ok(())
}
pub fn mark_checked(db: &Connection, account_id: &str) -> Result<(), AccountError> {
    let account_id = id(account_id)?;
    if db.execute(
        "UPDATE accounts SET last_checked_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?1",
        [account_id],
    )? == 0
    {
        return Err(AccountError::NotFound);
    }
    Ok(())
}
/// Active ou désactive un compte sans modifier sa session fournisseur.
pub fn set_enabled(db: &Connection, account_id: &str, enabled: bool) -> Result<(), AccountError> {
    let account_id = id(account_id)?;
    if db.execute("UPDATE accounts SET enabled=?1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?2", params![enabled, account_id])? == 0 {
        return Err(AccountError::NotFound);
    }
    Ok(())
}
/// À appeler uniquement après le nettoyage des secrets associés.
pub fn remove_metadata(db: &Connection, account_id: &str) -> Result<(), AccountError> {
    let account_id = id(account_id)?;
    if db.execute("DELETE FROM accounts WHERE id=?1", [account_id])? == 0 {
        return Err(AccountError::NotFound);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        database,
        providers::{Capabilities, Descriptor, Provider},
    };
    struct TestProvider;
    impl Provider for TestProvider {
        fn descriptor(&self) -> Descriptor {
            Descriptor {
                id: "test.provider".into(),
                name: "Test".into(),
                description: String::new(),
                icon: "terminal".into(),
                integration_version: "1".into(),
                available: true,
                availability: "available".into(),
                capabilities: Capabilities {
                    account_login: true,
                    ..Capabilities::default()
                },
                install_command: None,
                installation_url: None,
            }
        }
    }
    fn setup() -> anyhow::Result<(Connection, Registry)> {
        let mut db = Connection::open_in_memory()?;
        database::migrate(&mut db)?;
        let mut registry = Registry::default();
        registry.register(Box::new(TestProvider))?;
        Ok((db, registry))
    }
    #[test]
    fn a_shared_login_has_one_slot_even_when_disabled() -> anyhow::Result<()> {
        struct Shared;
        impl Provider for Shared {
            fn descriptor(&self) -> Descriptor {
                let mut d = TestProvider.descriptor();
                d.capabilities.single_account = true;
                d
            }
        }
        let (db, mut registry) = setup()?;
        registry.replace(Box::new(Shared))?;
        let a = create(&db, &registry, "test.provider", "One", "account")?;
        set_enabled(&db, &a.id, false)?;
        assert!(matches!(
            create(&db, &registry, "test.provider", "Two", "account"),
            Err(AccountError::Provider(RegistryError::Duplicate))
        ));
        remove_metadata(&db, &a.id)?;
        create(&db, &registry, "test.provider", "Two", "account")?;
        Ok(())
    }
    #[test]
    fn three_profiles_same_provider() -> anyhow::Result<()> {
        let (db, registry) = setup()?;
        let root = std::env::temp_dir().join(uuid::Uuid::new_v4().to_string());
        std::fs::create_dir(&root)?;
        let mut homes = std::collections::HashSet::new();
        for _ in 0..3 {
            let a = create(&db, &registry, "test.provider", "Même nom", "account")?;
            assert!(homes.insert(crate::environment::account_home(
                &root,
                "test.provider",
                &a.id
            )?));
        }
        assert_eq!(list(&db)?.len(), 3);
        std::fs::remove_dir_all(root)?;
        Ok(())
    }
    #[test]
    fn independent_accounts_and_order() -> anyhow::Result<()> {
        let (mut db, registry) = setup()?;
        let a = create(&db, &registry, "test.provider", "Personnel", "account")?;
        let b = create(&db, &registry, "test.provider", "Personnel", "account")?;
        assert_ne!(a.id, b.id);
        rename(&db, &a.id, "Travail")?;
        assert_eq!(get(&db, &b.id)?.display_name, "Personnel");
        reorder(&mut db, &[b.id.clone(), a.id.clone()])?;
        assert_eq!(list(&db)?[0].id, b.id);
        assert!(reorder(&mut db, &[a.id.clone(), a.id.clone()]).is_err());
        assert!(rename(&db, &b.id, "   ").is_err());
        set_enabled(&db, &a.id, false)?;
        assert!(!get(&db, &a.id)?.enabled);
        assert!(get(&db, &b.id)?.enabled);
        remove_metadata(&db, &a.id)?;
        assert!(matches!(get(&db, &a.id), Err(AccountError::NotFound)));
        assert_eq!(get(&db, &b.id)?.display_name, "Personnel");
        Ok(())
    }
    #[test]
    fn migrations_preserve_previous_settings() -> anyhow::Result<()> {
        let mut db = Connection::open_in_memory()?;
        db.execute_batch(include_str!("../migrations/001_settings.sql"))?;
        db.pragma_update(None, "user_version", 1)?;
        db.execute("INSERT INTO settings VALUES ('language','fr')", [])?;
        database::migrate(&mut db)?;
        let language: String = db.query_row(
            "SELECT value FROM settings WHERE name='language'",
            [],
            |r| r.get(0),
        )?;
        assert_eq!(language, "fr");
        assert!(list(&db)?.is_empty());
        Ok(())
    }
    #[test]
    fn accounts_survive_reopen() -> anyhow::Result<()> {
        let path = std::env::temp_dir().join(format!("roomify-{}.sqlite3", uuid::Uuid::new_v4()));
        let mut registry = Registry::default();
        registry.register(Box::new(TestProvider))?;
        let mut db = Connection::open(&path)?;
        database::migrate(&mut db)?;
        let a = create(&db, &registry, "test.provider", "Premier", "account")?;
        let b = create(&db, &registry, "test.provider", "Second", "account")?;
        reorder(&mut db, &[b.id.clone(), a.id.clone()])?;
        drop(db);
        let db = Connection::open(&path)?;
        let restored = list(&db)?;
        assert_eq!(restored[0].id, b.id);
        assert_eq!(restored[1].id, a.id);
        drop(db);
        std::fs::remove_file(path)?;
        Ok(())
    }
}
