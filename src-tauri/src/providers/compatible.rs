//! OpenAI-compatible text endpoints. No tool calls, remote URLs from IPC,
//! redirects, project paths, cookies or HTTP response bodies in errors.
use super::*;
use reqwest::{header::HeaderValue, Client};
use serde_json::{json, Value};
use session::{LIMIT, OFFLINE, STOP};
use zeroize::Zeroizing;
const BAD: &str = "Service texte indisponible ou réponse incomplète.";
const REFUSED: &str = "Modèle refusé ou indisponible pour ce compte.";
type Reply<T> = Result<T, &'static str>;

#[derive(Clone, Copy)]
pub struct Endpoint {
    id: &'static str,
    name: &'static str,
    root: &'static str,
    local: bool,
    check_key: bool,
}
pub const OPEN_CODE: Endpoint = Endpoint::remote(
    "opencode.cli",
    "OpenCode",
    "https://opencode.ai/inference/openai/v1",
);
impl Endpoint {
    fn opencode(self) -> bool {
        self.id == OPEN_CODE.id
    }

    const fn remote(id: &'static str, name: &'static str, root: &'static str) -> Self {
        Self {
            id,
            name,
            root,
            local: false,
            check_key: false,
        }
    }
    const fn local(id: &'static str, name: &'static str, root: &'static str) -> Self {
        Self {
            id,
            name,
            root,
            local: true,
            check_key: false,
        }
    }
    fn secret(self, account: &str) -> Reply<Zeroizing<Vec<u8>>> {
        if self.local {
            Ok(Zeroizing::new(vec![]))
        } else {
            crate::secrets::retrieve(account).map_err(|_| OFFLINE)
        }
    }
    fn client(self, key: &[u8]) -> Reply<Client> {
        let mut builder = Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .connect_timeout(std::time::Duration::from_secs(8))
            .timeout(std::time::Duration::from_secs(120));
        if self.opencode() && !(key.starts_with(b"oc_sk_") || key.starts_with(b"sk-")) {
            return Err(OFFLINE);
        }
        if self.local {
            if !key.is_empty() || !self.root.starts_with("http://127.0.0.1:") {
                return Err(BAD);
            }
            builder = builder.no_proxy();
        } else {
            if key.is_empty() || key.len() > 8192 || !key.iter().all(u8::is_ascii_graphic) {
                return Err(OFFLINE);
            }
            let mut raw = Zeroizing::new(b"Bearer ".to_vec());
            raw.extend_from_slice(key);
            let mut token = HeaderValue::from_bytes(&raw).map_err(|_| OFFLINE)?;
            token.set_sensitive(true);
            let mut headers = reqwest::header::HeaderMap::new();
            headers.insert(reqwest::header::AUTHORIZATION, token);
            builder = builder.https_only(true).default_headers(headers);
        }
        builder.build().map_err(|_| BAD)
    }
    async fn catalog(self, key: &[u8]) -> Reply<Vec<String>> {
        let client = self.client(key)?;
        // OpenRouter serves the catalog to anonymous users too.
        if self.check_key {
            let check = receive(client.get(format!("{}/key", self.root)), false).await?;
            if !check["data"].is_object() {
                return Err(OFFLINE);
            }
        }
        let v = if self.opencode() {
            // The public model list is not proof of authentication. Do not
            // deserialize the credential metadata returned by Console.
            let status = client
                .get("https://opencode.ai/console/api/v2/me")
                .send()
                .await
                .map_err(|_| BAD)?
                .status()
                .as_u16();
            match status {
                200 => {}
                401 | 403 => return Err(OFFLINE),
                429 => return Err(LIMIT),
                _ => return Err(BAD),
            }
            let public = Client::builder()
                .https_only(true)
                .redirect(reqwest::redirect::Policy::none())
                .timeout(std::time::Duration::from_secs(30))
                .build()
                .map_err(|_| BAD)?;
            receive(public.get("https://opencode.ai/inference/v1/models"), false).await?
        } else {
            receive(client.get(format!("{}/models", self.root)), false).await?
        };
        self.parse_models(&v, key)
    }
    fn parse_models(self, v: &Value, key: &[u8]) -> Reply<Vec<String>> {
        let mut list = v["data"]
            .as_array()
            .ok_or(BAD)?
            .iter()
            .filter(|m| {
                !self.opencode()
                    || m.pointer("/api/responses/base_url").and_then(Value::as_str)
                        == Some(self.root)
            })
            .filter(|m| m.pointer("/capabilities/completion_chat") != Some(&Value::Bool(false)))
            .filter_map(|m| m["id"].as_str())
            .filter(|m| valid_model(m, key))
            .map(String::from)
            .collect::<Vec<_>>();
        list.sort();
        list.dedup();
        if list.is_empty() {
            return Err("Aucun modèle utilisable. Vérifiez le serveur et son catalogue.");
        }
        Ok(list)
    }
    async fn check(self, key: &[u8]) -> Result<Verification, ProviderError> {
        let (state, models) = match self.catalog(key).await {
            Ok(list) => (ConnectionState::Connected, list),
            Err(OFFLINE) => (ConnectionState::Disconnected, vec![]),
            Err(message) => return Err(ProviderError::Probe(message.into())),
        };
        Ok(Verification {
            state,
            models,
            windows: vec![],
            features: Default::default(),
        })
    }
    pub async fn turn(
        self,
        account: &str,
        req: session::Request,
        mut rx: tokio::sync::mpsc::Receiver<session::Control>,
        mut emit: impl FnMut(Value) -> Reply<()>,
    ) -> Reply<String> {
        if req.write
            || req.full
            || req.probe_only
            || !req.images.is_empty()
            || req.effort.is_some()
            || req.automatic
        {
            return Err(BAD);
        }
        let key = self.secret(account)?;
        let model = req.model.filter(|m| valid_model(m, &key)).ok_or(REFUSED)?;
        let mut messages = vec![];
        if !req.instructions.is_empty() {
            messages.push(json!({"role":"system","content":req.instructions}));
        }
        messages.push(json!({"role":"user","content":req.input}));
        let client = self.client(&key)?;
        let request = if self.opencode() {
            client
                .post(format!("{}/responses", self.root))
                .json(&json!({"model":model,"input":messages,"stream":false,"store":false}))
        } else {
            client
                .post(format!("{}/chat/completions", self.root))
                .json(&json!({"model":model,"messages":messages,"stream":false}))
        };
        let v = tokio::select! {biased;_=rx.recv()=>return Err(STOP),r=receive(request,true)=>r?};
        let text = if self.opencode() {
            response_text(&v)?
        } else {
            let choice = &v["choices"][0];
            let msg = &choice["message"];
            if choice["finish_reason"] != "stop"
                || msg["role"] != "assistant"
                || !msg["tool_calls"].is_null()
                || !msg["function_call"].is_null()
            {
                return Err(BAD);
            }
            msg["content"].as_str().ok_or(BAD)?.to_owned()
        };
        if text.trim().is_empty() || text.len() > 1024 * 1024 || !safe(&text, &key) {
            return Err(BAD);
        }
        let actual = v["model"]
            .as_str()
            .filter(|s| valid_model(s, &key))
            .unwrap_or_default();
        emit(
            json!({"thread":req.thread.unwrap_or_else(||uuid::Uuid::new_v4().to_string()),"effectiveMode":"text","model":actual,"usageTokens":v["usage"]["total_tokens"].as_u64()}),
        )?;
        emit(json!({"delta":text}))?;
        Ok(text)
    }
}
fn response_text(v: &Value) -> Reply<String> {
    if v["status"] != "completed" || !v["error"].is_null() {
        return Err(BAD);
    }
    let mut answer = String::new();
    for item in v["output"].as_array().ok_or(BAD)? {
        if item["type"] == "reasoning" {
            continue;
        }
        if item["type"] != "message" || item["role"] != "assistant" {
            return Err(BAD);
        }
        for part in item["content"].as_array().ok_or(BAD)? {
            if part["type"] != "output_text" {
                return Err(BAD);
            }
            answer.push_str(part["text"].as_str().ok_or(BAD)?);
        }
    }
    if answer.trim().is_empty() {
        return Err(BAD);
    }
    Ok(answer)
}
fn safe(s: &str, key: &[u8]) -> bool {
    crate::workspace::clean(s)
        && (key.is_empty() || !s.as_bytes().windows(key.len()).any(|w| w == key))
}
fn valid_model(s: &str, key: &[u8]) -> bool {
    !s.is_empty()
        && s.len() <= 180
        && !s.starts_with('-')
        && !s.contains("..")
        && s.bytes()
            .all(|c| c.is_ascii_alphanumeric() || b"/._:-@".contains(&c))
        && safe(s, key)
}
async fn receive(request: reqwest::RequestBuilder, chat: bool) -> Reply<Value> {
    let mut res = request.send().await.map_err(|_| BAD)?;
    let status = res.status().as_u16();
    match status {
        401 => return Err(OFFLINE),
        429 => return Err(LIMIT),
        403 | 404 if chat => return Err(REFUSED),
        200 | 400 | 422 => {}
        _ => return Err(BAD),
    }
    let mut buf = Vec::new();
    while let Some(bytes) = res.chunk().await.map_err(|_| BAD)? {
        if buf.len() + bytes.len() > 8 * 1024 * 1024 {
            return Err(BAD);
        }
        buf.extend_from_slice(&bytes);
    }
    let value: Value = serde_json::from_slice(&buf).map_err(|_| BAD)?;
    if status == 200 && value["error"].is_null() {
        return Ok(value);
    }
    if chat && (value["error"]["param"] == "model" || value["error"]["code"] == "model_not_found") {
        return Err(REFUSED);
    }
    Err(BAD)
}
impl Provider for Endpoint {
    fn project_target(&self) -> Option<project_agent::Target> {
        project_agent::Target::from_origin(self.root)
    }
    fn descriptor(&self) -> Descriptor {
        Descriptor {
            id: self.id.into(),
            name: self.name.into(),
            description: if self.project_target().is_some() {
                format!("{} · chat avec documents sur accord · agent Plan/Build via la CLI Codex approuvée avec un modèle compatible Responses et outils",self.name)
            } else {
                format!(
                    "{} · documents sur accord, sans outils · tours indépendants",
                    self.name
                )
            },
            icon: "terminal".into(),
            integration_version: "1".into(),
            available: true,
            availability: "available".into(),
            capabilities: Capabilities {
                account_login: self.local,
                api_key: !self.local,
                status: true,
                logout: true,
                isolated_config: !self.local,
                single_account: self.local,
                model_selection: true,
                model_required: true,
                project_agent: self.project_target().is_some(),
                team_plan: true,
                startup_check: true,
                cancellation: true,
                documents: true,
                inline_images: false,
                text_only: true,
                api_notice: Some(if self.opencode() {
                    "Clé API OpenCode Console uniquement, stockée dans le trousseau. Vérification du statut sans génération. Modèles Responses, facturation selon votre offre. La CLI OpenCode indépendante ne reçoit pas cette clé.".into()
                } else if self.local {
                    format!("Serveur local {} sans clé. Un profil par serveur. Vérifiez le processus qui écoute sur ce port avant l'envoi. La déconnexion ne l'arrête pas.",self.root)
                } else {
                    format!("Clé au trousseau système. Messages transmis à {} et potentiellement facturés. Vérification du catalogue sans génération.",self.root)
                }),
                ..Default::default()
            },
            install_command: None,
            installation_url: match self.id {
                "opencode.cli" => Some("https://opencode.ai/docs/cli/".into()),
                "ollama.local" => Some("https://ollama.com/download".into()),
                "lmstudio.local" => Some("https://lmstudio.ai/download".into()),
                _ => None,
            },
        }
    }
    fn text_api(&self) -> Option<TextApi> {
        Some(TextApi::Compatible(*self))
    }
    fn login<'a>(&'a self, _: &'a str) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(async move {
            if !self.local {
                return Err(ProviderError::Unsupported);
            }
            Ok(self.check(&[]).await?.state)
        })
    }
    fn login_with_api_key<'a>(
        &'a self,
        _: &'a str,
        key: &'a [u8],
    ) -> ProviderFuture<'a, ConnectionState> {
        Box::pin(async move {
            if self.local {
                return Err(ProviderError::Unsupported);
            }
            Ok(self.check(key).await?.state)
        })
    }
    fn verify<'a>(&'a self, id: &'a str) -> ProviderFuture<'a, Verification> {
        Box::pin(async move {
            let key = self
                .secret(id)
                .map_err(|_| ProviderError::OperationFailed)?;
            self.check(&key).await
        })
    }
    fn logout<'a>(&'a self, id: &'a str) -> ProviderFuture<'a, ()> {
        Box::pin(async move {
            if self.local {
                Ok(())
            } else {
                crate::secrets::delete(id).map_err(|_| ProviderError::OperationFailed)
            }
        })
    }
}
pub fn register(registry: &mut Registry) -> Result<(), RegistryError> {
    for endpoint in ENDPOINTS {
        registry.register(Box::new(*endpoint))?;
    }
    Ok(())
}
const ENDPOINTS: &[Endpoint] = &[
    Endpoint::local("lmstudio.local", "LM Studio", "http://127.0.0.1:1234/v1"),
    Endpoint::remote("xai.chat", "xAI", "https://api.x.ai/v1"),
    Endpoint::remote("together.chat", "Together", "https://api.together.ai/v1"),
    Endpoint::remote("groq.chat", "Groq", "https://api.groq.com/openai/v1"),
    Endpoint::remote("deepseek.chat", "DeepSeek", "https://api.deepseek.com"),
    Endpoint::remote("mistral.chat", "Mistral", "https://api.mistral.ai/v1"),
    Endpoint {
        check_key: true,
        ..Endpoint::remote(
            "openrouter.chat",
            "OpenRouter",
            "https://openrouter.ai/api/v1",
        )
    },
    Endpoint::local("ollama.local", "Ollama", "http://127.0.0.1:11434/v1"),
];

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Read, Write};

    fn serve(status: u16, body: Value) -> (Endpoint, std::thread::JoinHandle<String>) {
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let root =
            Box::leak(format!("http://{}/v1", listener.local_addr().unwrap()).into_boxed_str());
        let handle = std::thread::spawn(move || {
            let (mut client, _) = listener.accept().unwrap();
            client
                .set_read_timeout(Some(std::time::Duration::from_secs(3)))
                .unwrap();
            let mut data = Vec::new();
            let mut chunk = [0; 4096];
            loop {
                let n = client.read(&mut chunk).unwrap();
                assert_ne!(n, 0);
                data.extend_from_slice(&chunk[..n]);
                let raw = String::from_utf8_lossy(&data);
                if let Some((headers, payload)) = raw.split_once("\r\n\r\n") {
                    let len = headers
                        .to_ascii_lowercase()
                        .lines()
                        .find_map(|line| {
                            line.strip_prefix("content-length: ")?.parse::<usize>().ok()
                        })
                        .unwrap_or_default();
                    if payload.len() >= len {
                        break;
                    }
                }
            }
            let body = body.to_string();
            write!(client,"HTTP/1.1 {status} Test\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",body.len()).unwrap();
            String::from_utf8(data).unwrap()
        });
        (Endpoint::local("example.local", "Test", root), handle)
    }
    fn request() -> session::Request {
        session::Request {
            probe_only: false,
            profile: Default::default(),
            cwd: "C:/private-project".into(),
            instructions: String::new(),
            input: "Salut".into(),
            thread: None,
            write: false,
            automatic: false,
            full: false,
            model: Some("local:7b".into()),
            effort: None,
            images: vec![],
        }
    }

    #[tokio::test]
    async fn local_catalog_deduplicates_and_rejects_unsafe_models() {
        let (api, h) = serve(
            200,
            json!({"data":[{"id":"local:7b"},{"id":"../x"},{"id":"local:7b"},{"id":"a","capabilities":{"completion_chat":false}}]}),
        );
        assert_eq!(api.catalog(&[]).await.unwrap(), ["local:7b"]);
        assert!(h.join().unwrap().starts_with("GET /v1/models "));
        for (code, err) in [(401, OFFLINE), (429, LIMIT), (302, BAD), (500, BAD)] {
            let (api, h) = serve(code, json!({"error":"discard this"}));
            assert_eq!(api.catalog(&[]).await, Err(err));
            h.join().unwrap();
        }
        let (api, h) = serve(200, json!({"data":[]}));
        assert!(api.catalog(&[]).await.is_err());
        h.join().unwrap();
    }
    #[tokio::test]
    async fn chat_reports_only_final_text_actual_model_and_usage() {
        let (api, h) = serve(
            200,
            json!({"model":"actual:v1","usage":{"total_tokens":37},"choices":[{"finish_reason":"stop","message":{"role":"assistant","content":"Bonjour","reasoning":"private"}}]}),
        );
        let (_tx, rx) = tokio::sync::mpsc::channel(1);
        let mut events = vec![];
        assert_eq!(
            api.turn("", request(), rx, |e| {
                events.push(e);
                Ok(())
            })
            .await
            .unwrap(),
            "Bonjour"
        );
        let raw = h.join().unwrap();
        assert!(raw.starts_with("POST /v1/chat/completions "));
        assert!(!raw.to_lowercase().contains("authorization") && !raw.contains("private-project"));
        assert!(raw.contains("local:7b"));
        assert_eq!(events[0]["usageTokens"], 37);
        assert_eq!(events[0]["model"], "actual:v1");
        assert!(!format!("{events:?}").contains("private"));
    }
    #[tokio::test]
    async fn rejects_tools_partial_responses_and_cancellation() {
        for (code, body, expected) in [
            (400, json!({"error":{"param":"model"}}), REFUSED),
            (200, json!({"choices":[{"finish_reason":"length"}]}), BAD),
            (
                200,
                json!({"choices":[{"finish_reason":"stop","message":{"role":"assistant","tool_calls":[{}],"content":"test"}}]}),
                BAD,
            ),
        ] {
            let (api, h) = serve(code, body);
            let (_tx, rx) = tokio::sync::mpsc::channel(1);
            assert_eq!(
                api.turn("", request(), rx, |_| panic!()).await,
                Err(expected)
            );
            h.join().unwrap();
        }
        let api = Endpoint::local("test.local", "Test", "http://127.0.0.1:1");
        let (tx, rx) = tokio::sync::mpsc::channel(1);
        tx.send(session::Control::Stop).await.unwrap();
        assert_eq!(api.turn("", request(), rx, |_| panic!()).await, Err(STOP));
    }
    #[test]
    fn only_fixed_remote_clients_accept_sensitive_headers() {
        let mut registry = builtins().unwrap();
        register(&mut registry).unwrap();
        let key = b"synthetic-check-only";
        assert!(!valid_model("reflected-synthetic-check-only", key));
        for api in ENDPOINTS {
            if api.local {
                assert!(api.client(key).is_err());
                continue;
            }
            assert!(api.root.starts_with("https://"));
            let r = api.client(key).unwrap().get(api.root).build().unwrap();
            assert!(!format!("{r:?}").contains("synthetic-check-only"));
            assert!(api.client(&[]).is_err());
        }
    }
}

#[test]
fn opencode_checks_credential_kind_and_response_route() {
    assert!(OPEN_CODE.client(b"oc_at_synthetic").is_err());
    assert!(OPEN_CODE.client(b"oc_sk_synthetic").is_ok());
    let list = json!({"data":[
        {"id":"a","api":{"responses":{"base_url":OPEN_CODE.root}}},
        {"id":"b","api":{"responses":{"base_url":"https://example.com"}}},
        {"id":"c","api":{"messages":{"base_url":OPEN_CODE.root}}}
    ]});
    assert_eq!(OPEN_CODE.parse_models(&list, b"test").unwrap(), ["a"]);
    assert!(OPEN_CODE
        .parse_models(&json!({"data":[]}), b"test")
        .is_err());
    let mut response = json!({"status":"completed","output":[{"type":"reasoning","text":"hidden"},{"type":"message","role":"assistant","content":[{"type":"output_text","text":"visible"}]}]});
    assert_eq!(response_text(&response).unwrap(), "visible");
    response["status"] = json!("incomplete");
    assert!(response_text(&response).is_err());
    response["status"] = json!("completed");
    response["output"][0]["type"] = json!("function_call");
    assert!(response_text(&response).is_err());
}
