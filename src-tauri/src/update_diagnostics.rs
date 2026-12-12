//! Diagnostic d’échec. Le plugin officiel reste responsable des mises à jour.
use crate::update_manifest::{classify, Diagnosis, LIMIT};
const ENDPOINT: &str = "https://github.com/Alln13k/Roomify/releases/latest/download/latest.json";
#[tauri::command]
pub async fn diagnose_update_server() -> Diagnosis {
    let Ok(client) = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .build()
    else {
        return Diagnosis::Unavailable;
    };
    let Ok(mut response) = client.get(ENDPOINT).send().await else {
        return Diagnosis::Network;
    };
    let status = response.status().as_u16();
    if !(200..300).contains(&status) {
        return Diagnosis::HttpError;
    }
    if response.content_length().is_some_and(|n| n > LIMIT as u64) {
        return Diagnosis::InvalidManifest;
    }
    let mut body = Vec::new();
    loop {
        match response.chunk().await {
            Ok(Some(chunk)) => {
                if body.len().saturating_add(chunk.len()) > LIMIT {
                    return Diagnosis::InvalidManifest;
                }
                body.extend_from_slice(&chunk)
            }
            Ok(None) => break,
            Err(_) => return Diagnosis::Network,
        }
    }
    classify(status, &body)
}
