//! Google AI Studio. No shell, tools, redirects, project path or raw HTTP diagnostics.
use super::*;
use reqwest::{header::HeaderValue, Client};
use serde_json::{json, Value};
use session::{LIMIT, OFFLINE, STOP};
pub const ID: &str = "google.gemini";
const ROOT: &str = "https://generativelanguage.googleapis.com/v1beta/models";
const BAD: &str = "Réponse Gemini indisponible ou incomplète.";
const REFUSED: &str = "Modèle refusé ou indisponible pour cette clé Gemini.";
pub struct Gemini;
fn client(key: &[u8]) -> Result<Client, &'static str> {
    let mut h = HeaderValue::from_bytes(key).map_err(|_| OFFLINE)?;
    h.set_sensitive(true);
    let mut headers = reqwest::header::HeaderMap::new();
    headers.insert("x-goog-api-key", h);
    Client::builder()
        .https_only(true)
        .redirect(reqwest::redirect::Policy::none())
        .default_headers(headers)
        .timeout(std::time::Duration::from_secs(90))
        .build()
        .map_err(|_| BAD)
}
fn valid(s: &str) -> bool {
    s.starts_with("gemini-")
        && s.len() < 128
        && s.bytes()
            .all(|c| c.is_ascii_alphanumeric() || b".-_".contains(&c))
}
fn models(v: &Value) -> Vec<String> {
    v["models"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|m| {
            m["supportedGenerationMethods"]
                .as_array()
                .is_some_and(|a| a.iter().any(|x| x == "generateContent"))
        })
        .filter_map(|m| m["name"].as_str()?.strip_prefix("models/"))
        .filter(|s| valid(s))
        .map(String::from)
        .collect()
}
async fn send(r: reqwest::RequestBuilder, chat: bool) -> Result<Value, &'static str> {
    let mut response = r.send().await.map_err(|_| BAD)?;
    match response.status().as_u16() {
        200 => {}
        429 => return Err(LIMIT),
        400 | 403 | 404 if chat => return Err(REFUSED),
        400 | 401 | 403 => return Err(OFFLINE),
        _ => return Err(BAD),
    }
    let mut data = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|_| BAD)? {
        if data.len() + chunk.len() > 2097152 {
            return Err(BAD);
        }
        data.extend_from_slice(&chunk);
    }
    serde_json::from_slice(&data).map_err(|_| BAD)
}
async fn check(key: &[u8]) -> Result<Verification, ProviderError> {
    let result = async {
        let v = send(client(key)?.get(ROOT).query(&[("pageSize", "1000")]), false).await?;
        Ok::<_, &str>(models(&v))
    }
    .await;
    let (state, list) = match result {
        Ok(m) if !m.is_empty() => (ConnectionState::Connected, m),
        Err(OFFLINE) => (ConnectionState::Disconnected, vec![]),
        _ => return Err(ProviderError::OperationFailed),
    };
    Ok(Verification {
        state,
        models: list,
        windows: vec![],
        features: Default::default(),
    })
}
impl Provider for Gemini {
    fn descriptor(&self) -> Descriptor {
        Descriptor {
            id: ID.into(),
            name: "Gemini · Google AI Studio".into(),
            description: "Clé API · texte seul, sans accès aux fichiers · tours indépendants"
                .into(),
            icon: "terminal".into(),
            integration_version: "1".into(),
            available: true,
            availability: "available".into(),
            capabilities: Capabilities {
                api_key: true,
                status: true,
                logout: true,
                isolated_config: true,
                text_only: true,
                ..Default::default()
            },
            install_command: None,
            installation_url: None,
        }
    }
    fn login_with_api_key<'a>(
        &'a self,
        _: &'a str,
        key: &'a [u8],
    ) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(async move { Ok(check(key).await?.state) })
    }
    fn verify<'a>(&'a self, id: &'a str) -> ProviderFuture<'a, Verification> {
        Box::pin(async move {
            let key = crate::secrets::retrieve(id).map_err(|_| ProviderError::OperationFailed)?;
            check(&key).await
        })
    }
    fn logout<'a>(&'a self, id: &'a str) -> ProviderFuture<'a, ()> {
        Box::pin(
            async move { crate::secrets::delete(id).map_err(|_| ProviderError::OperationFailed) },
        )
    }
}
pub async fn turn(
    id: &str,
    r: session::Request,
    mut rx: tokio::sync::mpsc::Receiver<session::Control>,
    mut emit: impl FnMut(Value) -> Result<(), &'static str>,
) -> Result<String, &'static str> {
    if r.write || r.full || !r.images.is_empty() || r.effort.is_some() {
        return Err(BAD);
    }
    let model = r
        .model
        .filter(|m| valid(m))
        .ok_or("Choisissez un modèle Gemini.")?;
    let key = crate::secrets::retrieve(id).map_err(|_| OFFLINE)?;
    let mut payload = json!({"contents":[{"role":"user","parts":[{"text":r.input}]}]});
    if !r.instructions.is_empty() {
        payload["systemInstruction"] = json!({"parts":[{"text":r.instructions}]});
    }
    let request = client(&key)?
        .post(format!("{ROOT}/{model}:generateContent"))
        .json(&payload);
    let v = tokio::select! {biased;_=rx.recv()=>return Err(STOP),v=send(request,true)=>v?};
    let c = &v["candidates"][0];
    if c["finishReason"] != "STOP" {
        return Err(BAD);
    }
    let text: String = c["content"]["parts"]
        .as_array()
        .ok_or(BAD)?
        .iter()
        .filter(|p| p["thought"] != true)
        .filter_map(|p| p["text"].as_str())
        .collect();
    if text.is_empty()
        || !crate::workspace::clean(&text)
        || text
            .as_bytes()
            .windows(key.len().max(1))
            .any(|w| w == key.as_slice())
    {
        return Err(BAD);
    }
    let actual = v["modelVersion"]
        .as_str()
        .filter(|m| valid(m))
        .unwrap_or_default();
    emit(
        json!({"thread":r.thread.unwrap_or_else(||uuid::Uuid::new_v4().to_string()),"effectiveMode":"text","model":actual,"usageTokens":v["usageMetadata"]["totalTokenCount"].as_u64()}),
    )?;
    emit(json!({"delta":text}))?;
    Ok(text)
}
#[test]
fn three_independent_profiles() -> anyhow::Result<()> {
    let mut db = rusqlite::Connection::open_in_memory()?;
    crate::database::migrate(&mut db)?;
    let mut registry = builtins()?;
    registry.replace(Box::new(Gemini))?;
    let mut ids = std::collections::BTreeSet::new();
    for label in ["A", "B", "C"] {
        let account = crate::accounts::create(&db, &registry, ID, label, "api_key")?;
        assert!(ids.insert(account.id));
    }
    assert_eq!(crate::accounts::list(&db)?.len(), 3);
    Ok(())
}
#[test]
fn filters_catalog_and_redacts_header() {
    let key = "synthetic-key-for-test";
    let req = client(key.as_bytes()).unwrap().get(ROOT).build().unwrap();
    assert!(!format!("{req:?}").contains(key));
    assert!(models(&json!({})).is_empty());
    assert_eq!(
        models(
            &json!({"models":[{"name":"models/gemini-1","supportedGenerationMethods":["generateContent"]},{"name":"models/gemini-../x","supportedGenerationMethods":["generateContent"]},{"name":"models/gemini-2"}]})
        ),
        ["gemini-1"]
    );
}
