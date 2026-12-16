//! Protocole app-server v2. Les erreurs brutes et les trames ne sortent jamais du client.
use crate::workspace::clean;
use serde_json::{json, Value};
use std::time::Duration;
use tokio::io::{AsyncBufReadExt, AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt, BufReader};
use tokio::sync::mpsc;
type Result<T> = std::result::Result<T, &'static str>;
const LOST: &str = "Codex ne répond plus. Vérifiez la CLI puis réessayez.";
const INVALID: &str =
    "Protocole ou protections incompatibles. Vérifiez la version de Codex et son bac à sable.";
pub fn supports_mxc(version: &str) -> bool {
    semver::Version::parse(version)
        .is_ok_and(|v| v.pre.is_empty() && v >= semver::Version::new(0, 173, 0))
}
#[test]
fn mxc_version_floor() {
    assert!(supports_mxc("0.177.4") && supports_mxc("0.173.0"));
    assert!(!supports_mxc("0.172.0") && !supports_mxc("unknown"));
}
pub const OFFLINE: &str = "Compte déconnecté. Reconnectez-le avant de réessayer.";
pub const STOP: &str = "Réponse interrompue.";
pub struct Request {
    pub probe_only: bool,
    pub profile: super::build_profile::Profile,
    pub cwd: String,
    pub instructions: String,
    pub input: String,
    pub thread: Option<String>,
    pub write: bool,
    pub automatic: bool,
    pub full: bool,
    pub model: Option<String>,
    pub effort: Option<String>,
    pub images: Vec<String>,
}
fn policy(req: &Request) -> &'static str {
    if req.full && req.write {
        "never"
    } else if req.automatic {
        "on-request"
    } else {
        "untrusted"
    }
}
fn turn_params(req: &Request, thread: &str, model: &str) -> Value {
    let mut input = vec![json!({"type":"text","text":req.input})];
    input.extend(req.images.iter().map(|url| {
        if url.starts_with("data:image/") {
            json!({"type":"image","url":url})
        } else {
            json!({"type":"localImage","path":url})
        }
    }));
    let mut params = json!({"threadId":thread,"input":input,"approvalPolicy":policy(req),"approvalsReviewer":"user"});
    params["collaborationMode"] = json!({"mode":if req.write{"default"}else{"plan"},"settings":{"model":model,"reasoning_effort":req.effort,"developer_instructions":null}});
    if req.write {
        params["sandboxPolicy"] = json!({"type":"workspaceWrite","networkAccess":false,"writableRoots":[],"excludeSlashTmp":true,"excludeTmpdirEnvVar":true});
    }
    if let Some(e) = &req.effort {
        params["effort"] = json!(e)
    }

    params
}
pub enum Control {
    Stop,
    Reply(String, bool),
    Answers(String, Vec<String>),
}
async fn send(w: &mut (impl AsyncWrite + Unpin), value: Value) -> Result<()> {
    let mut bytes = value.to_string().into_bytes();
    bytes.push(b'\n');
    w.write_all(&bytes).await.map_err(|_| LOST)?;
    w.flush().await.map_err(|_| LOST)
}
async fn packet(r: &mut BufReader<impl AsyncRead + Unpin>) -> Result<Value> {
    let mut bytes = Vec::new();
    let n = r
        .take(2_097_153)
        .read_until(b'\n', &mut bytes)
        .await
        .map_err(|_| LOST)?;
    if n == 0 || n > 2097152 {
        return Err(LOST);
    }
    serde_json::from_slice(&bytes).map_err(|_| INVALID)
}
pub const LIMIT: &str = "Limite d’utilisation atteinte. Vérifiez le quota avant de poursuivre.";
#[test]
fn explicit_limits_only() {
    for k in ["usageLimitExceeded", "rateLimitExceeded"] {
        assert_eq!(
            failure(&json!({"turn":{"error":{"codexErrorInfo":k}}})),
            LIMIT
        );
    }
    assert_ne!(failure(&json!("429 quota")), LIMIT);
}
fn failure(value: &Value) -> &'static str {
    let s = value.to_string().to_ascii_lowercase();
    if [
        "contextwindow",
        "context_length",
        "context window",
        "input too long",
        "too many tokens",
        "request too large",
        "payload too large",
        "413",
    ]
    .iter()
    .any(|k| s.contains(k))
    {
        "Le modèle ne peut pas absorber ce contenu. Réduisez le message ou joignez un dossier par référence pour que Codex le lise avec ses outils."
    } else if [
        "/codexErrorInfo",
        "/error/codexErrorInfo",
        "/turn/error/codexErrorInfo",
        "/data/codexErrorInfo",
    ]
    .iter()
    .any(|k| {
        matches!(
            value.pointer(k).and_then(Value::as_str),
            Some("usageLimitExceeded" | "rateLimitExceeded")
        )
    }) {
        LIMIT
    } else if ["unauthorized", "401", "login", "authentication"]
        .iter()
        .any(|k| s.contains(k))
    {
        "Compte déconnecté. Reconnectez-le puis réessayez."
    } else {
        "Codex a échoué. Vérifiez le compte et le bac à sable puis réessayez."
    }
}
// Messages deliberately describe only which check failed, never the received values.
#[cfg(test)]
fn verify_protections(result: &Value, req: &Request) -> Result<()> {
    verify_windows(result, req, "indisponible")
}
#[cfg(test)]
fn verify_windows(result: &Value, req: &Request, readiness: &str) -> Result<()> {
    verify_session(result, req, Some(readiness))
}
fn verify_session(result: &Value, req: &Request, windows: Option<&str>) -> Result<()> {
    if result["approvalPolicy"] != policy(req) || result["approvalsReviewer"] != "user" {
        return Err("Codex n’a pas confirmé la politique d’approbation demandée. Envoi annulé.");
    }
    let mode = if req.write {
        "workspaceWrite"
    } else {
        "readOnly"
    };
    if let Some(readiness) = windows {
        if req.write && readiness == "updateRequired" {
            return Err("Windows · Codex signale que la préparation du bac à sable élevé est absente ou obsolète (updateRequired). Demandez à votre administrateur de vérifier la préparation de Codex et la disponibilité de MXC. Retour en Plan, brouillon conservé.");
        }
        if req.write && result["sandbox"]["type"] == "readOnly" {
            return Err(match readiness{
        "notConfigured" if req.profile.sandbox=="absent"=>"Windows · aucun bac à sable actif et windows.sandbox absent du profil isolé de ce compte. Codex impose la lecture seule. MXC indisponible. Vérifiez la compatibilité de Windows et Codex. Plan actif, brouillon conservé.",
        "notConfigured"=>"Windows · Codex signale qu’aucun bac à sable n’est actif pour ce compte (notConfigured). Codex impose la lecture seule. Vérifiez le mode local et les règles du poste avant de réessayer. Plan actif, brouillon conservé.",

        "ready"=>"Windows · bac à sable prêt, mais Codex a renvoyé la lecture seule. Cause exacte inconnue. Vérifiez les restrictions du projet et comparez avec un fil neuf. Plan actif, brouillon conservé.",
        _=>"Codex a maintenu la lecture seule sans préciser l’état Windows. Le mode Build est suspendu. Revérifiez la compatibilité MXC de votre CLI. Plan actif, brouillon conservé."
        });
        }
        if req.write && readiness != "ready" {
            return Err("MXC indisponible ou non confirmé. Vérifiez la compatibilité Windows et mettez Codex à jour. Retour en Plan.");
        }
    }
    if result["sandbox"]["type"] != mode
        || result["sandbox"]["networkAccess"] != false
        || result["sandbox"]["writableRoots"]
            .as_array()
            .is_some_and(|r| !r.is_empty())
    {
        return Err(
            "Codex n’a pas confirmé les protections du bac à sable demandées. Envoi annulé.",
        );
    }
    if result["cwd"] != req.cwd {
        return Err("Codex n’a pas confirmé le dossier du projet. Envoi annulé.");
    }
    Ok(())
}
pub async fn exchange(
    r: impl AsyncRead + Unpin,
    w: impl AsyncWrite + Unpin,
    req: Request,
    controls: mpsc::Receiver<Control>,
    emit: impl FnMut(Value) -> Result<()>,
) -> Result<String> {
    exchange_platform(r, w, req, controls, emit, cfg!(windows)).await
}
async fn exchange_platform(
    r: impl AsyncRead + Unpin,
    w: impl AsyncWrite + Unpin,
    req: Request,
    controls: mpsc::Receiver<Control>,
    emit: impl FnMut(Value) -> Result<()>,
    windows: bool,
) -> Result<String> {
    routed(r, w, req, controls, emit, windows, None).await
}
pub(super) async fn routed(
    r: impl AsyncRead + Unpin,
    mut w: impl AsyncWrite + Unpin,
    req: Request,
    mut controls: mpsc::Receiver<Control>,
    mut emit: impl FnMut(Value) -> Result<()>,
    windows: bool,
    target: Option<super::project_agent::Target>,
) -> Result<String> {
    let mut reader = BufReader::new(r);
    send(&mut w,json!({"id":1,"method":"initialize","params":{"clientInfo":{"name":"roomify","version":env!("CARGO_PKG_VERSION")},"capabilities":{"experimentalApi":true}}})).await?;
    let mut effective_mode = "";
    let mut thread = String::new();
    let mut turn = String::new();
    let mut text = String::new();
    let mut output = String::new();
    let mut last = tokio::time::Instant::now();
    let mut files = std::collections::HashMap::new();
    let mut phase = 1;
    let mut readiness = "indisponible";
    loop {
        let read = packet(&mut reader);
        let v = tokio::select! {
        c=controls.recv()=>match c{Some(Control::Reply(..)|Control::Answers(..))=>return Err(INVALID),_=>{
        if !turn.is_empty(){
        let _=send(&mut w,json!({"method":"turn/interrupt","id":4,"params":{"threadId":thread,"turnId":turn}})).await;
        let _=tokio::time::timeout(Duration::from_secs(2),async{while let Ok(done)=packet(&mut reader).await{if done["method"]=="turn/completed"{break}}}).await;
        }
        return Err(STOP)
        }},
        v=tokio::time::timeout(Duration::from_secs(if phase!=4{45}else{300}),read)=>v.map_err(|_|LOST)??};
        let p = &v["params"];
        let method = v["method"].as_str().unwrap_or("");
        if method.is_empty() {
            if v["id"] != phase {
                return Err(INVALID);
            }
            if phase != 9 && !v["error"].is_null() {
                let cause = failure(&v["error"]);
                if phase == 2 && req.write {
                    emit(
                        json!({"diagnostic":{"profile":req.profile,"cwd":req.cwd,"policy":policy(&req),"readiness":readiness,"sandbox":"indisponible","cause":"Codex a refusé le démarrage ou la reprise du fil. Vérifiez le dossier et la configuration du système."}}),
                    )?;
                }
                return Err(
                    if phase == 2 && req.thread.is_some() && cause.starts_with("Codex a échoué") {
                        "Reprise Codex impossible. L’historique local reste disponible. Créez une nouvelle conversation."
                    } else {
                        cause
                    },
                );
            }
            let result = &v["result"];
            match phase {
                1 | 9 => {
                    if phase == 1 {
                        send(&mut w, json!({"method":"initialized","params":{}})).await?;
                    }
                    if windows && phase == 1 && req.write {
                        send(
                            &mut w,
                            json!({"method":"windowsSandbox/readiness","params":{},"id":9}),
                        )
                        .await?;
                        phase = 9;
                        continue;
                    }
                    if phase == 9 {
                        // Wait for readiness before opening the thread. Unsupported probes remain informational.
                        readiness = match v["result"]["status"].as_str() {
                            Some("ready") => "ready",
                            Some("notConfigured") => "notConfigured",
                            Some("updateRequired") => "updateRequired",
                            _ => "indisponible",
                        };
                        phase = 1;
                    }
                    // The process already runs in the checked folder. Passing cwd to thread/start
                    // can persist implicit trust in Codex 0.177.4 (thread_processor.rs:1573).
                    // Always require the returned cwd to match before starting any turn.
                    let mut params = json!({"developerInstructions":req.instructions,"approvalPolicy":policy(&req),"approvalsReviewer":"user","sandbox":if req.write{"workspace-write"}else{"read-only"}});
                    if let Some(target) = target {
                        params["modelProvider"] = json!(target.id());
                    }
                    if req.probe_only || target.is_some() {
                        params["ephemeral"] = json!(true);
                    }
                    if let Some(model) = &req.model {
                        params["model"] = json!(model);
                    }
                    let name = if let Some(id) = &req.thread {
                        params["cwd"] = json!(req.cwd);
                        params["threadId"] = json!(id);
                        "thread/resume"
                    } else {
                        "thread/start"
                    };
                    send(&mut w, json!({"method":name,"id":2,"params":params})).await?;
                }
                2 => {
                    if let Some(target) = target {
                        target.verify(result)?;
                    }
                    let protection = verify_session(result, &req, windows.then_some(readiness));
                    if req.write {
                        let sandbox = match result["sandbox"]["type"].as_str() {
                            Some("workspaceWrite") => "workspaceWrite",
                            Some("readOnly") => "readOnly",
                            _ => "indisponible",
                        };
                        emit(
                            json!({"diagnostic":{"profile":req.profile,"cwd":req.cwd,"policy":policy(&req),"readiness":readiness,"sandbox":sandbox,"cause":protection.as_ref().err()}}),
                        )?;
                    }
                    protection?;
                    effective_mode = match result["sandbox"]["type"].as_str() {
                        Some("workspaceWrite") if req.full => "Accès complet",
                        Some("workspaceWrite") => "Build",
                        Some("readOnly") => "Plan",
                        _ => return Err(INVALID),
                    };
                    if req.probe_only {
                        return Ok(String::new());
                    }
                    thread = result["thread"]["id"].as_str().ok_or(INVALID)?.to_owned();
                    if uuid::Uuid::parse_str(&thread).is_err()
                        || req.thread.as_ref().is_some_and(|id| *id != thread)
                    {
                        return Err(INVALID);
                    }
                    if req
                        .model
                        .as_ref()
                        .is_some_and(|m| result["model"].as_str() != Some(m.as_str()))
                    {
                        return Err("Codex n’a pas confirmé le modèle sélectionné. Envoi annulé.");
                    }
                    emit(json!({"model":result["model"].as_str().ok_or(INVALID)?}))?;
                    let params =
                        turn_params(&req, &thread, result["model"].as_str().ok_or(INVALID)?);
                    send(
                        &mut w,
                        json!({"id":3,"method":"turn/start","params":params}),
                    )
                    .await?;
                }
                3 => {
                    turn = result["turn"]["id"].as_str().ok_or(INVALID)?.into();
                    emit(json!({"thread":thread,"effectiveMode":effective_mode}))?;
                }
                _ => return Err(INVALID),
            }
            phase += 1;
            continue;
        }
        if p["threadId"].as_str().is_some_and(|id| id != thread)
            || (!turn.is_empty() && p["turnId"].as_str().is_some_and(|id| id != turn))
        {
            continue;
        }
        if !v["id"].is_null() {
            let ticket = uuid::Uuid::new_v4().to_string();
            if method == "item/tool/requestUserInput" {
                let questions = p["questions"].as_array().ok_or(INVALID)?;
                if questions.iter().any(|q| q["isSecret"] == true)
                    || !clean(&p["questions"].to_string())
                {
                    return Err("Codex demande des informations sensibles. Tour arrêté.");
                }
                emit(json!({"questions":questions,"ticket":ticket}))?;
                let responses = match controls.recv().await {
                    Some(Control::Answers(k, a)) if k == ticket && a.len() == questions.len() => a,
                    _ => return Err(STOP),
                };
                let mut answers = json!({});
                for (q, a) in questions.iter().zip(responses) {
                    if !clean(&a) || a.trim().is_empty() {
                        return Err(INVALID);
                    }
                    answers[q["id"].as_str().ok_or(INVALID)?] = json!({"answers":[a]});
                }
                send(&mut w, json!({"id":v["id"],"result":{"answers":answers}})).await?;
                continue;
            }
            let permission = method == "item/permissions/requestApproval";
            let info = match method {
                "item/commandExecution/requestApproval" => {
                    json!({"commande":p["command"],"dossier":p["cwd"],"motif":p["reason"],"réseau":p["networkApprovalContext"]})
                }
                "item/fileChange/requestApproval" => {
                    json!({"changements":files.get(p["itemId"].as_str().unwrap_or("")),"motif":p["reason"],"dossier":p["grantRoot"]})
                }
                "item/permissions/requestApproval" => {
                    json!({"permissions":p["permissions"],"motif":p["reason"]})
                }
                _ => return Err("Requête Codex non prise en charge. Opération arrêtée."),
            };
            if req.full {
                return Err("Demande de permission supplémentaire refusée. Revenez en Build.");
            }
            if info
                .get("commande")
                .and_then(Value::as_str)
                .is_some_and(|s| !crate::activity::safe(s))
            {
                return Err("Commande sensible refusée.");
            }
            let detail = serde_json::to_string_pretty(&info).map_err(|_| INVALID)?;
            if detail.len() > 65536 || !clean(&detail) {
                return Err("Demande sensible ou trop longue. Opération arrêtée.");
            }
            emit(
                json!({"approval":ticket,"detail":detail,"action":method,"info":info,"policy":policy(&req),"sandbox":if req.write{"workspace-write"}else{"read-only"}}),
            )?;
            let ok = match controls.recv().await {
                Some(Control::Reply(id, ok)) if id == ticket => ok && req.write,
                _ => return Err(STOP),
            };
            let decision = if permission {
                json!({"permissions":if ok{p["permissions"].clone()}else{json!({})},"scope":"turn"})
            } else {
                json!({"decision":if ok{"accept"}else{"decline"}})
            };
            send(&mut w, json!({"id":v["id"],"result":decision})).await?;
            continue;
        }
        // Internal events are consumed by the Rust recorder before IPC.
        if matches!(method, "item/started" | "item/completed")
            && matches!(
                p["item"]["type"].as_str(),
                Some("commandExecution" | "fileChange" | "imageGeneration" | "agentMessage")
            )
        {
            emit(json!({"op":{"start":method=="item/started","item":p["item"]}}))?;
        }
        if method == "turn/plan/updated" {
            if let Some(plan) = p["plan"].as_array() {
                emit(
                    json!({"steps":[plan.iter().filter(|s|s["status"]=="completed").count(),plan.len()]}),
                )?;
            }
        }
        match method {
            "thread/tokenUsage/updated" => {
                if let Some(window) = p["tokenUsage"]["modelContextWindow"]
                    .as_u64()
                    .filter(|v| *v > 0)
                {
                    emit(json!({"contextWindow":window}))?
                }
            }
            "account/rateLimits/updated" if target.is_none() => {
                emit(json!({"windows":super::codex_rpc::windows(&p["rateLimits"])}))?
            }
            "item/completed" if !req.write && p["item"]["type"] == "plan" => {
                let plan = p["item"]["text"]
                    .as_str()
                    .filter(|s| !s.trim().is_empty() && clean(s))
                    .ok_or(INVALID)?;
                text.push_str("\n\n");
                text.push_str(plan);
                emit(json!({"plan":plan,"delta":format!("\n\n{plan}")}))?;
            }
            "item/started" if p["item"]["type"] == "fileChange" => {
                if files.len() >= 32 {
                    return Err(INVALID);
                }
                files.insert(
                    p["item"]["id"].as_str().ok_or(INVALID)?.to_owned(),
                    p["item"]["changes"].clone(),
                );
            }
            "item/agentMessage/delta" => {
                let delta = p["delta"].as_str().ok_or(INVALID)?;
                text.push_str(delta);
                if text.len() > 512 * 1024 {
                    return Err("Réponse trop longue.");
                }
                emit(json!({"delta":delta}))?;
            }
            "turn/diff/updated" => {
                if let Some(diff) = p["diff"]
                    .as_str()
                    .filter(|s| s.len() <= 256 * 1024 && crate::activity::safe(s))
                {
                    emit(json!({"diff":diff}))?
                }
            }
            "item/commandExecution/outputDelta" => {
                if let (Some(id), Some(delta)) = (p["itemId"].as_str(), p["delta"].as_str()) {
                    emit(json!({"chunk":delta,"key":id}))?;
                }
                if output.len() < 65536 {
                    output.push_str(p["delta"].as_str().unwrap_or(""));
                    output.truncate(output.floor_char_boundary(65536));
                    if last.elapsed() >= Duration::from_millis(150)
                        && crate::activity::safe(&output)
                    {
                        emit(json!({"output":output}))?;
                        last = tokio::time::Instant::now()
                    }
                }
            }
            "error" if p["willRetry"] != true => return Err(failure(p)),
            "turn/completed" => {
                if !output.is_empty() && crate::activity::safe(&output) {
                    emit(json!({"output":output}))?
                }
                // Never attribute ChatGPT quota windows to a third-party endpoint.
                if target.is_none() {
                    // Best effort, bounded, using the same isolated child. Never recheck credentials.
                    if let Ok(Ok(snapshot)) = tokio::time::timeout(Duration::from_secs(3), async {
                        send(&mut w, json!({"method":"account/rateLimits/read","id":5})).await?;
                        loop {
                            let v = packet(&mut reader).await?;
                            if v["id"] == 5 {
                                break Ok::<_, &str>(v["result"]["rateLimits"].clone());
                            }
                        }
                    })
                    .await
                    {
                        emit(json!({"windows":super::codex_rpc::windows(&snapshot)}))?
                    }
                }
                return match p["turn"]["status"].as_str() {
                    Some("completed") if !text.is_empty() => Ok(text),
                    Some("interrupted") => Err(STOP),
                    _ => Err(failure(p)),
                };
            }
            _ => {}
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn request() -> Request {
        Request {
            probe_only: false,
            profile: Default::default(),
            cwd: "project".into(),
            instructions: "fr".into(),
            input: "Salut".into(),
            thread: None,
            write: false,
            automatic: false,
            full: false,
            model: None,
            effort: None,
            images: vec![],
        }
    }
    #[tokio::test]
    async fn routed_project_verifies_destination_before_turn_and_never_uses_chatgpt_quota() {
        let target =
            super::super::project_agent::Target::from_origin("http://127.0.0.1:11434/v1").unwrap();
        for correct in [false, true] {
            let mut req = request();
            req.model = Some("test:4b".into());
            let (_tx, rx) = mpsc::channel(1);
            let reply=[
                json!({"id":1,"result":{}}),
                json!({"id":2,"result":{"model":"test:4b","modelProvider":if correct{target.id()}else{"openai"},"thread":{"id":uuid::Uuid::new_v4()},"approvalPolicy":"untrusted","approvalsReviewer":"user","sandbox":{"type":"readOnly","networkAccess":false},"cwd":"project"}}),
                json!({"id":3,"result":{"turn":{"id":"a"}}}),
                json!({"method":"account/rateLimits/updated","params":{"rateLimits":{"primary":{"usedPercent":35}}}}),
                json!({"method":"item/agentMessage/delta","params":{"delta":"bonjour"}}),
                json!({"method":"turn/completed","params":{"turn":{"status":"completed"}}}),
            ].map(|e|format!("{e}\n")).join("");
            let mut output = vec![];
            let res = routed(
                reply.as_bytes(),
                &mut output,
                req,
                rx,
                |e| {
                    assert!(e.get("windows").is_none());
                    Ok(())
                },
                false,
                Some(target),
            )
            .await;
            let sent = String::from_utf8(output).unwrap();
            assert!(sent.contains(target.id()));
            assert!(!sent.contains("account/rateLimits/read"));
            assert_eq!(sent.contains("turn/start"), correct);
            if correct {
                assert_eq!(res.unwrap(), "bonjour");
            } else {
                assert!(res.unwrap_err().contains("fournisseur"));
            }
        }
    }

    #[test]
    fn image_effort_and_unchanged_review_policy() {
        let mut req = request();
        req.effort = Some("high".into());
        req.images = vec!["data:image/png;base64,AAAA".into()];
        let p = turn_params(&req, "id", "model");
        assert_eq!(p["input"][1]["type"], "image");
        assert_eq!(p["input"][1]["url"], req.images[0]);
        assert_eq!(p["effort"], "high");
        assert_eq!(p["approvalPolicy"], "untrusted");
        assert_eq!(p["approvalsReviewer"], "user");
        assert!(turn_params(&request(), "id", "model")
            .get("effort")
            .is_none());
    }
    #[test]
    fn protection_errors_identify_the_failed_check_without_values() {
        let req = request();
        let good = json!({"approvalPolicy":"untrusted","approvalsReviewer":"user","sandbox":{"type":"readOnly","networkAccess":false},"cwd":"project"});
        assert!(verify_protections(&good, &req).is_ok());
        let mut bad = good.clone();
        bad["approvalPolicy"] = json!("never");
        assert!(verify_protections(&bad, &req)
            .unwrap_err()
            .contains("approbation"));
        let mut bad = good.clone();
        bad["sandbox"]["networkAccess"] = json!(true);
        assert!(verify_protections(&bad, &req)
            .unwrap_err()
            .contains("bac à sable"));
        let mut write_request = request();
        write_request.write = true;
        let error = verify_protections(&good, &write_request).unwrap_err();
        assert!(error.contains("mode Build"));
        assert!(error.contains("lecture seule"));
        let mut bad = good;
        bad["cwd"] = json!("private path");
        let error = verify_protections(&bad, &req).unwrap_err();
        assert!(error.contains("dossier"));
        assert!(!error.contains("private path"));
    }
    #[test]
    fn explicit_full_mode_keeps_workspace_sandbox() {
        let mut req = request();
        assert_eq!(policy(&req), "untrusted");
        req.full = true;
        assert_eq!(policy(&req), "untrusted");
        req.write = true;
        let p = turn_params(&req, "id", "m");
        assert_eq!(p["approvalPolicy"], "never");
        assert_eq!(p["sandboxPolicy"]["type"], "workspaceWrite");
        assert_eq!(p["sandboxPolicy"]["networkAccess"], false);
        let r = json!({"approvalPolicy":"never","approvalsReviewer":"user","sandbox":{"type":"workspaceWrite","networkAccess":false},"cwd":"project"});
        assert!(verify_windows(&r, &req, "ready").is_ok());
        assert!(verify_windows(&r, &req, "indisponible").is_err());
        req.full = false;
        assert!(verify_windows(&r, &req, "ready").is_err());
    }
    #[test]
    fn native_plan_and_build_policies() {
        let mut req = request();
        let params = turn_params(&req, "id", "m");
        assert_eq!(params["collaborationMode"]["mode"], "plan");
        assert_eq!(params["collaborationMode"]["settings"]["model"], "m");
        assert!(params["collaborationMode"]["settings"]["developer_instructions"].is_null());
        req.write = true;
        req.automatic = true;
        let params = turn_params(&req, "id", "m");
        assert_eq!(params["collaborationMode"]["mode"], "default");
        assert_eq!(params["sandboxPolicy"]["type"], "workspaceWrite");
        assert_eq!(params["sandboxPolicy"]["excludeTmpdirEnvVar"], true);
        assert_eq!(params["approvalPolicy"], "on-request");
        assert!(failure(&json!("contextWindowExceeded")).contains("référence"));
    }
    #[tokio::test]
    async fn plan_blocks_escalation_and_emits_official_quota() {
        let (io, server) = tokio::io::duplex(8192);
        let (r, w) = tokio::io::split(io);
        let (tx, rx) = mpsc::channel(2);
        let peer = async {
            let mut s = handshake(server).await;
            send(s.get_mut(),json!({"id":12,"method":"item/commandExecution/requestApproval","params":{"command":"write"}})).await.unwrap();
            assert_eq!(
                packet(&mut s).await.unwrap()["result"]["decision"],
                "decline"
            );
            for event in [
                json!({"method":"account/rateLimits/updated","params":{"rateLimits":{"primary":{"usedPercent":35}}}}),
                json!({"method":"item/completed","params":{"item":{"type":"plan","text":"mon plan"}}}),
                json!({"method":"turn/completed","params":{"turn":{"status":"completed"}}}),
            ] {
                send(s.get_mut(), event).await.unwrap()
            }
            assert_eq!(
                packet(&mut s).await.unwrap()["method"],
                "account/rateLimits/read"
            );
            send(
                s.get_mut(),
                json!({"id":5,"result":{"rateLimits":{"primary":{"usedPercent":40}}}}),
            )
            .await
            .unwrap();
        };
        let mut quotas = vec![];
        let run = exchange(r, w, request(), rx, |v| {
            if let Some(id) = v["approval"].as_str() {
                tx.try_send(Control::Reply(id.into(), true)).unwrap()
            }
            if let Some(n) = v.pointer("/windows/0/remaining") {
                quotas.push(n.as_u64().unwrap())
            }
            Ok(())
        });
        let (res, _) = tokio::join!(run, peer);
        assert_eq!(res.unwrap().trim(), "mon plan");
        assert_eq!(quotas, [65, 60]);
    }
    #[tokio::test]
    async fn build_downgrade_reports_only_safe_fields_and_stops_before_turn() {
        let (io, server) = tokio::io::duplex(8192);
        let (r, w) = tokio::io::split(io);
        let (_tx, rx) = mpsc::channel(1);
        let mut req = request();
        req.write = true;
        let mut data = Value::Null;
        let run = exchange_platform(
            r,
            w,
            req,
            rx,
            |v| {
                data = v;
                Ok(())
            },
            true,
        );
        let peer = async {
            let mut s = BufReader::new(server);
            packet(&mut s).await.unwrap();
            send(s.get_mut(), json!({"id":1,"result":{}}))
                .await
                .unwrap();
            packet(&mut s).await.unwrap();
            assert_eq!(
                packet(&mut s).await.unwrap()["method"],
                "windowsSandbox/readiness"
            );
            send(
                s.get_mut(),
                json!({"id":9,"result":{"status":"notConfigured"}}),
            )
            .await
            .unwrap();
            assert_eq!(
                packet(&mut s).await.unwrap()["params"]["sandbox"],
                "workspace-write"
            );
            send(s.get_mut(),json!({"id":2,"result":{"approvalPolicy":"untrusted","approvalsReviewer":"user","sandbox":{"type":"readOnly","networkAccess":false},"private":"REDACT_ME"}})).await.unwrap();
            assert!(packet(&mut s).await.is_err());
        };
        let (res, _) = tokio::join!(run, peer);
        assert!(res.unwrap_err().contains("lecture seule"));
        assert_eq!(data["diagnostic"]["readiness"], "notConfigured");
        assert_eq!(data["diagnostic"]["sandbox"], "readOnly");
        assert!(!data.to_string().contains("REDACT_ME"));
    }
    #[test]
    fn exact_readiness_causes() {
        let mut req = request();
        req.write = true;
        req.profile.sandbox = "absent";
        let r = json!({"approvalPolicy":"untrusted","approvalsReviewer":"user","sandbox":{"type":"readOnly","networkAccess":false},"cwd":"project"});
        for (status, reason) in [
            ("notConfigured", "windows.sandbox absent"),
            ("updateRequired", "administrateur"),
            ("ready", "Cause exacte inconnue"),
            ("indisponible", "sans préciser"),
        ] {
            assert!(verify_windows(&r, &req, status)
                .unwrap_err()
                .contains(reason));
        }
        req.profile.trust = "oui";
        assert!(verify_windows(&r, &req, "notConfigured")
            .unwrap_err()
            .contains("windows.sandbox absent"));
    }
    #[tokio::test]
    async fn probe_has_no_cwd_override_no_prompt_and_never_starts_a_turn() {
        let (io, server) = tokio::io::duplex(8192);
        let (r, w) = tokio::io::split(io);
        let (_tx, rx) = mpsc::channel(1);
        let mut req = request();
        req.write = true;
        req.probe_only = true;
        let mut data = Value::Null;
        let run = exchange_platform(
            r,
            w,
            req,
            rx,
            |v| {
                data = v;
                Ok(())
            },
            true,
        );
        let peer = async {
            let mut s = BufReader::new(server);
            packet(&mut s).await.unwrap();
            send(s.get_mut(), json!({"id":1,"result":{}}))
                .await
                .unwrap();
            packet(&mut s).await.unwrap();
            assert_eq!(
                packet(&mut s).await.unwrap()["method"],
                "windowsSandbox/readiness"
            );
            send(s.get_mut(), json!({"id":9,"result":{"status":"ready"}}))
                .await
                .unwrap();
            let open = packet(&mut s).await.unwrap();
            assert_eq!(open["method"], "thread/start");
            assert!(open["params"].get("cwd").is_none());
            assert_eq!(open["params"]["ephemeral"], true);
            assert!(open["params"].get("input").is_none());
            send(s.get_mut(),json!({"id":2,"result":{"approvalPolicy":"untrusted","approvalsReviewer":"user","cwd":"project","sandbox":{"type":"workspaceWrite","networkAccess":false}}})).await.unwrap();
            assert!(packet(&mut s).await.is_err());
        };
        let (res, _) = tokio::join!(run, peer);
        assert!(res.unwrap().is_empty());
        assert_eq!(data["diagnostic"]["sandbox"], "workspaceWrite");
    }
    #[tokio::test]
    async fn mac_build_checks_sandbox_without_mxc_or_turn() {
        let (io, server) = tokio::io::duplex(8192);
        let (r, w) = tokio::io::split(io);
        let (_tx, rx) = mpsc::channel(1);
        let mut req = request();
        req.write = true;
        req.probe_only = true;
        let mut result = json!({"approvalPolicy":"untrusted","approvalsReviewer":"user","cwd":"project","sandbox":{"type":"workspaceWrite","networkAccess":false}});
        assert!(verify_session(&result, &req, None).is_ok());
        result["sandbox"]["networkAccess"] = json!(true);
        assert!(verify_session(&result, &req, None).is_err());
        result["sandbox"]["networkAccess"] = json!(false);
        result["sandbox"]["type"] = json!("dangerFullAccess");
        let run = exchange_platform(r, w, req, rx, |_| Ok(()), false);
        let peer = async {
            let mut s = BufReader::new(server);
            assert_eq!(packet(&mut s).await.unwrap()["method"], "initialize");
            send(s.get_mut(), json!({"id":1,"result":{}}))
                .await
                .unwrap();
            assert_eq!(packet(&mut s).await.unwrap()["method"], "initialized");
            let open = packet(&mut s).await.unwrap();
            assert_eq!(open["method"], "thread/start");
            assert_eq!(open["params"]["sandbox"], "workspace-write");
            send(s.get_mut(), json!({"id":2,"result":result}))
                .await
                .unwrap();
            assert!(packet(&mut s).await.is_err());
        };
        let (res, _) = tokio::join!(run, peer);
        assert!(res.unwrap_err().contains("protections"));
    }
    async fn handshake(io: tokio::io::DuplexStream) -> BufReader<tokio::io::DuplexStream> {
        let mut client = BufReader::new(io);
        assert_eq!(packet(&mut client).await.unwrap()["method"], "initialize");
        send(client.get_mut(), json!({"id":1,"result":{}}))
            .await
            .unwrap();
        packet(&mut client).await.unwrap();
        let req = packet(&mut client).await.unwrap();
        assert_eq!(req["params"]["sandbox"], "read-only");
        send(client.get_mut(),json!({"id":2,"result":{"model":"test","thread":{"id":uuid::Uuid::new_v4()},"cwd":"project","sandbox":{"type":"readOnly","networkAccess":false},"approvalPolicy":"untrusted","approvalsReviewer":"user"}})).await.unwrap();
        assert_eq!(packet(&mut client).await.unwrap()["method"], "turn/start");
        send(
            client.get_mut(),
            json!({"id":3,"result":{"turn":{"id":"a"}}}),
        )
        .await
        .unwrap();
        client
    }
    #[tokio::test]
    async fn split_events_and_approval() {
        let (io, server) = tokio::io::duplex(8192);
        let (r, w) = tokio::io::split(io);
        let (tx, rx) = mpsc::channel(2);
        let peer = async {
            let mut s = handshake(server).await;
            send(s.get_mut(),json!({"method":"item/commandExecution/requestApproval","params":{"command":"dir"},"id":12})).await.unwrap();
            assert_eq!(
                packet(&mut s).await.unwrap()["result"]["decision"],
                "decline"
            );
            for delta in ["Bon", "jour"] {
                let line = format!(
                    "{}\n",
                    json!({"method":"item/agentMessage/delta","params":{"delta":delta}})
                );
                s.get_mut().write_all(&line.as_bytes()[..8]).await.unwrap();
                tokio::task::yield_now().await;
                s.get_mut().write_all(&line.as_bytes()[8..]).await.unwrap();
            }
            send(
                s.get_mut(),
                json!({"method":"turn/completed","params":{"turn":{"status":"completed"}}}),
            )
            .await
            .unwrap();
        };
        let run = exchange(r, w, request(), rx, |v| {
            if let Some(id) = v["approval"].as_str() {
                tx.try_send(Control::Reply(id.into(), false)).unwrap()
            }
            Ok(())
        });
        let (res, _) = tokio::join!(run, peer);
        assert_eq!(res.unwrap(), "Bonjour");
    }
    #[tokio::test]
    async fn approval_waits_for_reply() {
        let (io, server) = tokio::io::duplex(8192);
        let (r, w) = tokio::io::split(io);
        let (tx, rx) = mpsc::channel(1);
        let (notify, mut ready) = mpsc::channel(1);
        let peer = async {
            let mut s = handshake(server).await;
            send(
                s.get_mut(),
                json!({"method":"item/fileChange/requestApproval","params":{},"id":18}),
            )
            .await
            .unwrap();
            let id = ready.recv().await.unwrap();
            tokio::select! {biased; v=packet(&mut s)=>panic!("premature response {v:?}"),_=tokio::task::yield_now()=>{}}
            tx.send(Control::Reply(id, false)).await.unwrap();
            assert_eq!(
                packet(&mut s).await.unwrap()["result"]["decision"],
                "decline"
            );
        };
        let run = exchange(r, w, request(), rx, |v| {
            if let Some(id) = v["approval"].as_str() {
                notify.try_send(id.to_owned()).unwrap()
            }
            Ok(())
        });
        let (res, _) = tokio::join!(run, peer);
        assert!(res.is_err());
    }
    #[tokio::test]
    async fn selected_model_checked_before_turn() {
        for resume in [false, true] {
            let mut req = request();
            let thread = uuid::Uuid::new_v4().to_string();
            req.model = Some("chosen".into());
            if resume {
                req.thread = Some(thread.clone())
            }
            let (io, server) = tokio::io::duplex(8192);
            let (r, w) = tokio::io::split(io);
            let (_tx, rx) = mpsc::channel(1);
            let peer = async {
                let mut s = BufReader::new(server);
                packet(&mut s).await.unwrap();
                send(s.get_mut(), json!({"id":1,"result":{}}))
                    .await
                    .unwrap();
                packet(&mut s).await.unwrap();
                let v = packet(&mut s).await.unwrap();
                assert_eq!(
                    v["method"],
                    if resume {
                        "thread/resume"
                    } else {
                        "thread/start"
                    }
                );
                assert_eq!(v["params"]["model"], "chosen");
                assert_eq!(v["params"]["approvalPolicy"], "untrusted");
                assert_eq!(v["params"]["sandbox"], "read-only");
                send(s.get_mut(),json!({"id":2,"result":{"model":"different","thread":{"id":thread},"cwd":"project","sandbox":{"type":"readOnly","networkAccess":false},"approvalPolicy":"untrusted","approvalsReviewer":"user"}})).await.unwrap();
                assert!(packet(&mut s).await.is_err());
            };
            let (res, _) = tokio::join!(exchange(r, w, req, rx, |_| Ok(())), peer);
            assert!(res.unwrap_err().contains("modèle"));
        }
    }
    #[tokio::test]
    async fn cancel_turn() {
        let (io, server) = tokio::io::duplex(8192);
        let (r, w) = tokio::io::split(io);
        let (tx, rx) = mpsc::channel(2);
        let peer = async {
            let mut s = handshake(server).await;
            assert_eq!(packet(&mut s).await.unwrap()["method"], "turn/interrupt")
        };
        let run = exchange(r, w, request(), rx, |v| {
            if v.get("thread").is_some() {
                tx.try_send(Control::Stop).unwrap()
            }
            Ok(())
        });
        let (res, _) = tokio::join!(run, peer);
        assert_eq!(res, Err(STOP));
    }
    #[tokio::test]
    async fn partial_stream_then_limit_or_crash() {
        for limit in [true, false] {
            let (io, server) = tokio::io::duplex(8192);
            let (r, w) = tokio::io::split(io);
            let (_tx, rx) = mpsc::channel(1);
            let peer = async {
                let mut s = handshake(server).await;
                send(
                    s.get_mut(),
                    json!({"method":"item/agentMessage/delta","params":{"delta":"début"}}),
                )
                .await
                .unwrap();
                if limit {
                    send(s.get_mut(),json!({"method":"error","params":{"willRetry":false,"error":{"codexErrorInfo":"usageLimitExceeded"}}})).await.unwrap();
                }
            };
            let mut partial = false;
            let run = exchange(r, w, request(), rx, |v| {
                partial |= v["delta"] == "début";
                Ok(())
            });
            let (result, _) = tokio::join!(run, peer);
            assert!(partial && result.is_err());
            assert_eq!(result == Err(LIMIT), limit);
        }
    }
    #[tokio::test]
    async fn errors_hide_remote_content() {
        let (_tx, rx) = mpsc::channel(1);
        let input = b"{\"id\":1,\"error\":{\"message\":\"401 private\"}}\n";
        let err = exchange(&input[..], tokio::io::sink(), request(), rx, |_| Ok(()))
            .await
            .unwrap_err();
        assert!(err.contains("déconnecté") && !err.contains("private"));
    }
    #[cfg(windows)]
    #[tokio::test]
    async fn official_server_without_credentials() -> anyhow::Result<()> {
        use std::process::Stdio;
        let Some(exe) = std::env::var_os("ROOMIFY_TEST_CLI") else {
            return Ok(());
        };
        let path = std::env::temp_dir().join(uuid::Uuid::new_v4().to_string());
        std::fs::create_dir(&path)?;
        let mut child = tokio::process::Command::new(exe)
            .env("CODEX_HOME", &path)
            .current_dir(&path)
            .args([
                "-c",
                r#"cli_auth_credentials_store="keyring""#,
                "app-server",
            ])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .kill_on_drop(true)
            .spawn()?;
        let job = crate::conversation::contain(&child).map_err(anyhow::Error::msg)?;
        let (tx, rx) = mpsc::channel(1);
        let req = Request {
            cwd: path.to_str().unwrap().into(),
            ..request()
        };
        let res = exchange(
            child.stdout.take().unwrap(),
            child.stdin.take().unwrap(),
            req,
            rx,
            |v| {
                assert!(v["model"].is_string());
                Err("verified")
            },
        )
        .await;
        drop(tx);
        drop(job);
        tokio::time::timeout(Duration::from_secs(10), child.wait()).await??;
        drop(child);
        // Windows closes descendant handles asynchronously after Job termination.
        let deadline = tokio::time::Instant::now() + Duration::from_secs(10);
        while let Err(e) = std::fs::remove_dir_all(&path) {
            if !matches!(e.raw_os_error(), Some(5 | 32 | 145))
                || tokio::time::Instant::now() >= deadline
            {
                return Err(anyhow::anyhow!("Cleanup failed ({e}), handshake {res:?}"));
            }
            tokio::time::sleep(Duration::from_millis(100)).await;
        }
        assert!(!path.try_exists()?);
        assert_eq!(res, Err("verified"));
        Ok(())
    }
}
