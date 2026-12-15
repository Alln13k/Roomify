//! Les clés API de Roomify sont conservées dans le trousseau système.
use zeroize::Zeroizing;

#[derive(Debug, thiserror::Error)]
pub enum SecretError {
    #[error("Identifiant de compte invalide")]
    InvalidAccount,
    #[error("Clé API invalide")]
    InvalidSecret,
    #[error("Le trousseau système est inaccessible")]
    Unavailable,
}
fn entry(account_id: &str) -> Result<keyring::Entry, SecretError> {
    let id = uuid::Uuid::parse_str(account_id).map_err(|_| SecretError::InvalidAccount)?;
    if id.to_string() != account_id {
        return Err(SecretError::InvalidAccount);
    }
    keyring::Entry::new("Roomify API", account_id).map_err(|_| SecretError::Unavailable)
}
pub fn store(account_id: &str, secret: &[u8]) -> Result<(), SecretError> {
    if secret.is_empty() || secret.len() > 8192 || secret.contains(&0) {
        return Err(SecretError::InvalidSecret);
    }
    entry(account_id)?
        .set_secret(secret)
        .map_err(|_| SecretError::Unavailable)
}
pub fn retrieve(account_id: &str) -> Result<Zeroizing<Vec<u8>>, SecretError> {
    entry(account_id)?
        .get_secret()
        .map(Zeroizing::new)
        .map_err(|_| SecretError::Unavailable)
}
pub fn delete(account_id: &str) -> Result<(), SecretError> {
    match entry(account_id)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(_) => Err(SecretError::Unavailable),
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rejects_invalid_account_and_invalid_key_without_accessing_keyring() {
        assert!(matches!(
            store("../bad", b"secret"),
            Err(SecretError::InvalidAccount)
        ));
        assert!(matches!(
            store(&uuid::Uuid::new_v4().to_string(), b""),
            Err(SecretError::InvalidSecret)
        ));
    }
}
