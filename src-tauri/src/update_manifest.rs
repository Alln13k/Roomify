use serde::Serialize;

pub const LIMIT: usize = 512 * 1024;
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Diagnosis {
    Network,
    HttpError,
    InvalidManifest,
    Unavailable,
}
pub fn classify(status: u16, body: &[u8]) -> Diagnosis {
    classify_for(status, body, "windows-x86_64")
}
pub fn classify_for(status: u16, body: &[u8], target: &str) -> Diagnosis {
    if !(200..300).contains(&status) {
        return Diagnosis::HttpError;
    }
    if body.is_empty() || body.len() > LIMIT {
        return Diagnosis::InvalidManifest;
    }
    let Ok(value) = serde_json::from_slice::<serde_json::Value>(body) else {
        return Diagnosis::InvalidManifest;
    };
    let Some(version) = value.get("version").and_then(|v| v.as_str()) else {
        return Diagnosis::InvalidManifest;
    };
    let Some(platform) = value.get("platforms").and_then(|p| p.get(target)) else {
        return Diagnosis::InvalidManifest;
    };
    if version.is_empty()
        || platform
            .get("signature")
            .and_then(|s| s.as_str())
            .is_none_or(str::is_empty)
        || platform
            .get("url")
            .and_then(|s| s.as_str())
            .is_none_or(str::is_empty)
    {
        return Diagnosis::InvalidManifest;
    }
    Diagnosis::Unavailable
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn desktop_targets_never_substitute_a_different_package() {
        let keys = [
            "darwin-aarch64",
            "darwin-x86_64",
            "linux-x86_64-deb",
            "linux-x86_64-appimage",
            "windows-x86_64",
        ];
        for key in keys {
            let body = serde_json::json!({"version":"0.8.1","platforms":{(key):{"signature":"sig","url":"https://example.test/update"}}}).to_string();
            for requested in keys {
                assert_eq!(
                    classify_for(200, body.as_bytes(), requested),
                    if key == requested {
                        Diagnosis::Unavailable
                    } else {
                        Diagnosis::InvalidManifest
                    }
                );
            }
        }
    }
    #[test]
    fn diagnostics_distinguish_http_and_invalid_json() {
        assert_eq!(classify(404, b"{}"), Diagnosis::HttpError);
        assert_eq!(classify(500, b"{}"), Diagnosis::HttpError);
        assert_eq!(classify(200, b"not json"), Diagnosis::InvalidManifest);
        assert_eq!(classify(200, b"{}"), Diagnosis::InvalidManifest);
        assert_eq!(classify(200, br#"{"version":"1.0.0","platforms":{"windows-x86_64":{"signature":"sig","url":"https://example.test/x"}}}"#), Diagnosis::Unavailable);
    }
}
