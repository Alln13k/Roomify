//! Each integrated provider opts in explicitly. Never accept a command, package or URL via IPC.
use semver::Version;
use serde::{Deserialize, Serialize};
use std::path::Path;
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub enum Policy {
    #[default]
    Notify,
    Auto,
    Never,
}
#[derive(Clone, Copy, Debug, Serialize, PartialEq)]
pub enum Method {
    Npm,
    Standalone,
    Manual,
}
pub struct Channel {
    pub release: &'static str,
    pub asset: &'static str,
    pub tested: &'static str,
    pub minimum: &'static str,
    pub identify: fn(&Path, &Path) -> Method,
}
pub fn channel(provider: &str) -> Option<Channel> {
    match provider {
        "openai.codex" => Some(Channel {
            release: "https://api.github.com/repos/openai/codex/releases/latest",
            asset: "codex-x86_64-pc-windows-msvc.exe",
            tested: "0.177.4",
            minimum: "0.173.0",
            identify: codex,
        }),
        _ => None,
    }
}
fn codex(exe: &Path, prefix: &Path) -> Method {
    let package = prefix.join("node_modules/@openai");
    for sub in [
        "codex/node_modules/@openai/codex-win32-x64",
        "codex-win32-x64",
        "codex",
    ] {
        for folder in ["bin", "codex"] {
            if exe
                == package
                    .join(sub)
                    .join("vendor/x86_64-pc-windows-msvc")
                    .join(folder)
                    .join("codex.exe")
            {
                return Method::Npm;
            }
        }
    }
    if exe
        .to_string_lossy()
        .replace('\\', "/")
        .contains("/.codex/packages/standalone/")
    {
        Method::Standalone
    } else {
        Method::Manual
    }
}
pub fn stable(v: &str) -> Option<Version> {
    Version::parse(v)
        .ok()
        .filter(|v| v.pre.is_empty() && v.build.is_empty())
}
pub fn eligible(
    policy: Policy,
    manual: bool,
    busy: bool,
    installed: &Version,
    latest: &Version,
) -> bool {
    !busy && (manual || policy == Policy::Auto) && latest > installed && latest.pre.is_empty()
}
pub fn compatible(expected: &Version, actual: &str, connected: bool, models: usize) -> bool {
    stable(actual).as_ref() == Some(expected) && connected && models > 0
}
#[test]
fn fake_tools_and_policies() {
    let channel = channel("openai.codex").unwrap();
    let p = Path::new("root/npm");
    assert_eq!((channel.identify)(&p.join("node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe"),p),Method::Npm);
    assert_eq!(
        (channel.identify)(Path::new("elsewhere/codex.exe"), p),
        Method::Manual
    );
    assert_eq!(
        (channel.identify)(
            Path::new("profile/.codex/packages/standalone/releases/b/bin/codex.exe"),
            p
        ),
        Method::Standalone
    );
    let old = stable("0.173.0").unwrap();
    let next = stable("0.177.4").unwrap();
    assert!(stable("0.178.0-rc.1").is_none());
    for policy in [Policy::Auto, Policy::Never, Policy::Notify] {
        assert_eq!(
            serde_json::from_str::<Policy>(&serde_json::to_string(&policy).unwrap()).unwrap(),
            policy
        );
        assert!(!eligible(policy, true, true, &old, &next));
        assert_eq!(
            eligible(policy, false, false, &old, &next),
            policy == Policy::Auto
        );
        assert!(!eligible(policy, true, false, &next, &old));
    }
    assert!(!compatible(&next, "0.177.4", true, 0));
    assert!(!compatible(&next, "0.177.4", false, 1));
    assert!(compatible(&next, "0.177.4", true, 1));
}
