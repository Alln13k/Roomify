//! Protocole stdio officiel de Codex app-server. Ne jamais journaliser les messages.
use super::{ConnectionState, ProviderError, QuotaWindow, Verification};
use serde_json::{json, Value};
use std::{path::Path, process::Stdio, time::Duration};
use tokio::{
    io::{AsyncBufReadExt, AsyncWriteExt, BufReader},
    process::Command,
};
const LIMIT: u64 = 64 * 1024;

pub(crate) async fn send(
    stdin: &mut tokio::process::ChildStdin,
    value: &Value,
) -> Result<(), ProviderError> {
    let mut bytes = serde_json::to_vec(value).map_err(|_| ProviderError::OperationFailed)?;
    bytes.push(b'\n');
    stdin
        .write_all(&bytes)
        .await
        .map_err(|_| ProviderError::OperationFailed)?;
    stdin
        .flush()
        .await
        .map_err(|_| ProviderError::OperationFailed)
}
pub(crate) async fn response(
    stdout: &mut BufReader<tokio::process::ChildStdout>,
    id: u64,
) -> Result<Value, ProviderError> {
    for _ in 0..128 {
        let mut line = Vec::new();
        let mut limited = tokio::io::AsyncReadExt::take(&mut *stdout, LIMIT + 1);
        let size = limited
            .read_until(b'\n', &mut line)
            .await
            .map_err(|_| ProviderError::OperationFailed)?;
        if size == 0 || size as u64 > LIMIT || !line.ends_with(b"\n") {
            return Err(ProviderError::OperationFailed);
        }
        let value: Value =
            serde_json::from_slice(&line).map_err(|_| ProviderError::OperationFailed)?;
        if value.get("id").and_then(Value::as_u64) == Some(id) {
            return Ok(value);
        }
    }
    Err(ProviderError::OperationFailed)
}
fn local_account(value: &Value) -> Result<ConnectionState, ProviderError> {
    if value.get("error").is_some() {
        return Err(ProviderError::OperationFailed);
    }
    let account = value
        .get("result")
        .and_then(|v| v.get("account"))
        .ok_or(ProviderError::OperationFailed)?;
    if account.is_null() {
        return Ok(ConnectionState::AuthenticationRequired);
    }
    match account.get("type").and_then(Value::as_str) {
        Some("chatgpt") | Some("apiKey") => Ok(ConnectionState::CredentialsStored),
        _ => Ok(ConnectionState::Unknown),
    }
}
fn online_verified(value: &Value) -> bool {
    value.get("error").is_none()
        && value
            .pointer("/result/rateLimits")
            .is_some_and(Value::is_object)
}
pub fn windows(snapshot: &Value) -> Vec<QuotaWindow> {
    ["primary", "secondary"]
        .into_iter()
        .filter_map(|key| {
            let w = &snapshot[key];
            let remaining = 100u64.checked_sub(w["usedPercent"].as_u64()?)?;
            Some(QuotaWindow {
                primary: key == "primary",
                remaining,
                minutes: w["windowDurationMins"].as_u64(),
                reset: w["resetsAt"].as_u64(),
            })
        })
        .collect()
}
fn page(result: &Value, models: &mut Vec<String>) -> Result<Option<String>, ProviderError> {
    for entry in result["data"]
        .as_array()
        .ok_or(ProviderError::OperationFailed)?
    {
        if entry["hidden"] == true {
            continue;
        }
        if let Some(name) = entry["model"]
            .as_str()
            .filter(|n| !n.trim().is_empty() && n.len() <= 256 && crate::workspace::clean(n))
        {
            if !models.iter().any(|m| m == name) {
                models.push(name.to_owned())
            }
        }
    }
    Ok(result["nextCursor"]
        .as_str()
        .filter(|s| !s.is_empty())
        .map(str::to_owned))
}
fn describe(data: &Value, models: &[String], f: &mut super::Features) {
    for item in data.as_array().into_iter().flatten() {
        let Some(name) = item["model"].as_str() else {
            continue;
        };
        if item["hidden"] == true || !models.iter().any(|m| m == name) {
            continue;
        }
        if item["isDefault"] == true {
            f.automatic = Some(name.into());
        }
        if item["inputModalities"]
            .as_array()
            .is_some_and(|a| a.iter().any(|v| v == "image"))
        {
            f.images.push(name.into());
        }
        let levels: Vec<String> = item["supportedReasoningEfforts"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|v| v["reasoningEffort"].as_str())
            .filter(|s| {
                s.len() <= 32
                    && !s.is_empty()
                    && s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_')
            })
            .map(String::from)
            .collect();
        if let Some(d) = item["defaultReasoningEffort"]
            .as_str()
            .filter(|d| levels.iter().any(|l| l == d))
        {
            f.defaults.insert(name.into(), d.into());
        }
        f.efforts.insert(name.into(), levels);
    }
}
#[test]
fn official_capabilities_only() {
    let mut f = super::Features::default();
    describe(
        &json!([{"model":"a","isDefault":true,"inputModalities":["image"],"defaultReasoningEffort":"high","supportedReasoningEfforts":[{"reasoningEffort":"high"},{"reasoningEffort":"?"}]},{"model":"b","hidden":true}]),
        &["a".into()],
        &mut f,
    );
    assert_eq!(f.images, ["a"]);
    assert_eq!(f.efforts["a"], ["high"]);
    assert_eq!(f.defaults["a"], "high");
    assert!(!f.efforts.contains_key("b"));
}
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
pub async fn models_only(
    child: &mut tokio::process::Child,
    validate: bool,
) -> Result<(Vec<String>, super::Features), ProviderError> {
    let mut w = child.stdin.take().ok_or(ProviderError::OperationFailed)?;
    let mut r = BufReader::new(child.stdout.take().ok_or(ProviderError::OperationFailed)?);
    send(&mut w,&json!({"method":"initialize","id":1,"params":{"clientInfo":{"name":"roomify","version":env!("CARGO_PKG_VERSION")},"capabilities":{"experimentalApi":true}}})).await?;
    if response(&mut r, 1).await?.get("result").is_none() {
        return Err(ProviderError::OperationFailed);
    }
    send(&mut w, &json!({"method":"initialized","params":{}})).await?;
    if validate {
        // Compatibility check for a replacement binary, independent of the cached account status.
        send(&mut w, &json!({"method":"account/rateLimits/read","id":3})).await?;
        let quota = response(&mut r, 3).await?;
        if !online_verified(&quota) || windows(&quota["result"]["rateLimits"]).is_empty() {
            return Err(ProviderError::OperationFailed);
        }
        // No turn, prompt, user project or persistent test thread.
        let scratch = tempfile::tempdir().map_err(|_| ProviderError::OperationFailed)?;
        let cwd = dunce::simplified(scratch.path())
            .to_str()
            .ok_or(ProviderError::OperationFailed)?;
        send(&mut w,&json!({"method":"thread/start","id":4,"params":{"cwd":cwd,"ephemeral":true,"sandbox":"read-only","approvalPolicy":"untrusted","approvalsReviewer":"user"}})).await?;
        let reply = response(&mut r, 4).await?;
        let result = &reply["result"];
        if reply.get("error").is_some()
            || result["cwd"] != cwd
            || result["sandbox"]["type"] != "readOnly"
            || result["sandbox"]["networkAccess"] != false
            || result["approvalPolicy"] != "untrusted"
            || result["approvalsReviewer"] != "user"
            || !result["thread"]["id"]
                .as_str()
                .is_some_and(|id| uuid::Uuid::parse_str(id).is_ok())
        {
            return Err(ProviderError::OperationFailed);
        }
    }
    catalog(&mut w, &mut r).await
}
async fn catalog(
    stdin: &mut tokio::process::ChildStdin,
    stdout: &mut BufReader<tokio::process::ChildStdout>,
) -> Result<(Vec<String>, super::Features), ProviderError> {
    let mut f = super::Features::default();
    let mut models = Vec::new();
    let mut cursor = None;
    for id in 4..68u64 {
        send(stdin,&json!({"id":id,"method":"model/list","params":{"limit":10,"cursor":cursor,"includeHidden":false}})).await?;
        let reply = response(stdout, id).await?;
        cursor = page(&reply["result"], &mut models)?;
        describe(&reply["result"]["data"], &models, &mut f);
        if cursor.is_none() {
            return Ok((models, f));
        }
    }
    Err(ProviderError::OperationFailed)
}
/// Vérifie l'état local et, si demandé, un accès réseau officiel. Les erreurs
/// réseau ne doivent jamais transformer des identifiants présents en déconnexion.
pub async fn account_status(
    executable: &Path,
    env: &[(&str, &std::ffi::OsStr)],
    online: bool,
) -> Result<Verification, ProviderError> {
    let mut cmd = Command::new(executable);
    cmd.args([
        "-c",
        r#"cli_auth_credentials_store="keyring""#,
        "app-server",
    ])
    .env_clear()
    .envs(env.iter().copied())
    .stdin(Stdio::piped())
    .stdout(Stdio::piped())
    .stderr(Stdio::null())
    .kill_on_drop(true);
    #[cfg(windows)]
    cmd.creation_flags(0x08000000);
    #[cfg(any(target_os = "macos", target_os = "linux"))]
    cmd.process_group(0);
    let mut child = cmd.spawn().map_err(|_| ProviderError::OperationFailed)?;
    #[cfg(any(windows, target_os = "macos", target_os = "linux"))]
    let _registration =
        crate::process::owned::track(&child).ok_or(ProviderError::OperationFailed)?;
    let mut stdin = child.stdin.take().ok_or(ProviderError::OperationFailed)?;
    let stdout = child.stdout.take().ok_or(ProviderError::OperationFailed)?;
    let operation = async {
        let mut stdout = BufReader::new(stdout);
        send(&mut stdin,&json!({"method":"initialize","id":1,"params":{"clientInfo":{"name":"roomify","version":"0.2.0"}}})).await?;
        let initialized = response(&mut stdout, 1).await?;
        if initialized.get("result").is_none() {
            return Err(ProviderError::OperationFailed);
        }
        send(&mut stdin, &json!({"method":"initialized","params":{}})).await?;
        send(
            &mut stdin,
            &json!({"method":"account/read","id":2,"params":{"refreshToken":false}}),
        )
        .await?;
        let account = response(&mut stdout, 2).await?;
        let local = local_account(&account)?;
        let chatgpt = account
            .pointer("/result/account/type")
            .and_then(Value::as_str)
            == Some("chatgpt");
        if online && chatgpt {
            send(
                &mut stdin,
                &json!({"method":"account/rateLimits/read","id":3}),
            )
            .await?;
            if let Ok(result) = response(&mut stdout, 3).await {
                if online_verified(&result) {
                    let windows = windows(&result["result"]["rateLimits"]);
                    let (models, features) = tokio::time::timeout(
                        Duration::from_secs(5),
                        catalog(&mut stdin, &mut stdout),
                    )
                    .await
                    .ok()
                    .and_then(Result::ok)
                    .unwrap_or_default();
                    return Ok(Verification {
                        state: ConnectionState::Connected,
                        models,
                        features,
                        windows,
                    });
                }
            }
        }
        Ok(Verification {
            state: local,
            models: vec![],
            features: Default::default(),
            windows: vec![],
        })
    };
    let result = tokio::time::timeout(Duration::from_secs(20), operation)
        .await
        .map_err(|_| ProviderError::OperationFailed)
        .and_then(|v| v);
    let _ = child.kill().await;
    let _ = child.wait().await;
    result
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn account_data_does_not_leak_and_errors_are_not_disconnections() {
        assert_eq!(
            local_account(&json!({"result":{"account":null}})).unwrap(),
            ConnectionState::AuthenticationRequired
        );
        assert_eq!(
            local_account(
                &json!({"result":{"account":{"type":"chatgpt","email":"private@example.test"}}})
            )
            .unwrap(),
            ConnectionState::CredentialsStored
        );
        assert!(local_account(&json!({"error":{"message":"network"}})).is_err());
        assert!(!online_verified(&json!({"result":{}})));
        assert!(online_verified(
            &json!({"result":{"rateLimits":{"limitId":"codex"}}})
        ));
        assert_eq!(
            local_account(&json!({"result":{"account":{"type":"other"}}})).unwrap(),
            ConnectionState::Unknown
        );
    }
    #[cfg(unix)]
    #[tokio::test]
    async fn network_failure_never_becomes_a_verified_connection() -> anyhow::Result<()> {
        use std::{fs, os::unix::fs::PermissionsExt};
        let root = std::env::temp_dir().join(format!("roomify-rpc-{}", uuid::Uuid::new_v4()));
        fs::create_dir(&root)?;
        let executable = root.join("test-server");
        fs::write(
            &executable,
            r##"#!/bin/sh
printf '%s\n' '{"id":1,"result":{}}' '{"id":2,"result":{"account":{"type":"chatgpt","email":"private@example.test"}}}' '{"id":3,"error":{"message":"network"}}'
exec /bin/sleep 30
"##,
        )?;
        fs::set_permissions(&executable, fs::Permissions::from_mode(0o700))?;
        let env = [("CODEX_HOME", root.as_os_str())];
        assert_eq!(
            account_status(&executable, &env, true).await?.state,
            ConnectionState::CredentialsStored
        );
        fs::remove_dir_all(root)?;
        Ok(())
    }
}

#[test]
fn official_windows_only() {
    let q = windows(
        &json!({"primary":{"usedPercent":27,"windowDurationMins":300},"secondary":{"usedPercent":100}}),
    );
    assert_eq!(
        (q[0].remaining, q[0].minutes, q[1].remaining),
        (73, Some(300), 0)
    );
    assert!(windows(&json!({"primary":{"usedPercent":101},"secondary":null})).is_empty());
}
#[test]
fn picker_pages() {
    let mut m = vec![];
    assert_eq!(
        page(
            &json!({"data":[{"model":"a"},{"model":"b","hidden":true}],"nextCursor":"p"}),
            &mut m
        )
        .unwrap()
        .as_deref(),
        Some("p")
    );
    assert!(page(&json!({"data":[{"model":"a"},{"model":"c"}]}), &mut m)
        .unwrap()
        .is_none());
    assert_eq!(m, ["a", "c"]);
}
