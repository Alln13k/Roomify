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
    let Some(platform) = value.get("platforms").and_then(|p| p.get("windows-x86_64")) else {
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
    fn diagnostics_distinguish_http_and_invalid_json() {
        assert_eq!(classify(404, b"{}"), Diagnosis::HttpError);
        assert_eq!(classify(500, b"{}"), Diagnosis::HttpError);
        assert_eq!(classify(200, b"not json"), Diagnosis::InvalidManifest);
        assert_eq!(classify(200, b"{}"), Diagnosis::InvalidManifest);
        assert_eq!(classify(200, br#"{"version":"1.0.0","platforms":{"windows-x86_64":{"signature":"sig","url":"https://example.test/x"}}}"#), Diagnosis::Unavailable);
    }
}
