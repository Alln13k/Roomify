use serde::Serialize;
#[derive(Debug, Clone, Copy, thiserror::Error, Serialize)]
pub enum Kind {
    #[error("Plafond technique de 4 096 références dépassé.")]
    Count,
    #[error("Plafond technique de 32 Mio dépassé.")]
    Size,
    #[error("Fichier non texte ou binaire.")]
    Binary,
    #[error("Chemin hors du projet.")]
    Outside,
    #[error("Lien symbolique ou jonction refusé.")]
    Link,
    #[error("Fichier ou texte potentiellement sensible.")]
    Sensitive,
    #[error("Dossier protégé ou inaccessible.")]
    Protected,
    #[error("Nom ou identifiant invalide.")]
    Name,
    #[error("Compte indisponible.")]
    Account,
    #[error("Conversation ou projet introuvable.")]
    Missing,
    #[error("Erreur de base de données.")]
    Database,
    #[error("Fichier inaccessible.")]
    Io,
}
#[derive(Debug, Serialize)]
pub struct Failure {
    pub message: String,
    pub code: Kind,
}
impl From<anyhow::Error> for Failure {
    fn from(e: anyhow::Error) -> Self {
        let code = e.downcast_ref::<Kind>().copied().unwrap_or_else(|| {
            if let Some(sql) = e.downcast_ref::<rusqlite::Error>() {
                if matches!(sql, rusqlite::Error::QueryReturnedNoRows) {
                    Kind::Missing
                } else {
                    Kind::Database
                }
            } else if e.downcast_ref::<std::io::Error>().is_some() {
                Kind::Io
            } else {
                Kind::Name
            }
        });
        Self {
            message: code.to_string(),
            code,
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn categories_are_safe() {
        for code in [
            Kind::Count,
            Kind::Size,
            Kind::Binary,
            Kind::Outside,
            Kind::Link,
            Kind::Sensitive,
            Kind::Protected,
            Kind::Name,
            Kind::Account,
            Kind::Missing,
            Kind::Database,
            Kind::Io,
        ] {
            let f = Failure::from(anyhow::Error::new(code));
            assert_eq!(f.message, code.to_string());
            assert!(!serde_json::to_string(&f).unwrap().contains("private"));
        }
    }
}
