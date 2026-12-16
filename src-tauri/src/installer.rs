//! Windows only. Provider IDs select fixed commands, never shell input.
use crate::providers::terminal::{CLAUDE, CURSOR, GOOGLE};
pub const CODEX: &str = "openai.codex";
pub const GEMINI: &str = "google.gemini";
pub const OPEN_CODE: &str = "opencode.cli";
pub const FREEBUFF: &str = "freebuff.cli";
pub const IDS: [&str; 7] = [CURSOR, GOOGLE, CLAUDE, CODEX, GEMINI, OPEN_CODE, FREEBUFF];
struct Package {
    url: &'static str,
    hash: &'static str,
    file: &'static str,
    version: &'static str,
}
fn package(id: &str) -> Result<Package, &'static str> {
    match id {
 CURSOR => Ok(Package {
url:"https://downloads.cursor.com/lab/2026.12.15-99da7c2/windows/x64/agent-cli-package.zip",
hash:"8065984b38075e46835d7957267cec28d14f0263f2f12aa723fc3c37526c90fa629b86012d0d49cd4c1b28278ceebb86ffdb533806762f0aad19d622a23661f8",
file:"cursor/node.exe",
version:"2026.12.15-99da7c2",
}),
 GOOGLE => Ok(Package {
url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.31-6688508300099584/windows-x64/cli_windows_x64.exe",
hash: "3908c615d207cade5a119d94c91dfd00de7e23013fffa5fc7892911991de0fe9a24bd4b0a68a191fdf0cc510d44eb03dfd1ddd801973ee62bc5218986782a65f",
file: "agy.exe",
version: "1.5.31",
}),
 CLAUDE => Ok(Package {
url: "https://registry.npmjs.org/@anthropic-ai/claude-code-win32-x64/-/claude-code-win32-x64-2.1.347.tgz",
hash: "vzXroKHb0puGbXM+di816WKxdRh307fgvvjmxJKVCR31XqQkgHBW4wSZHAdmRS7nMta+VpZT68+aNmbwk72a8g==",
file: "claude.exe",
version: "2.1.347",
}),
 CODEX => Ok(Package {
url: "https://registry.npmjs.org/@openai/codex/-/codex-0.177.4-win32-x64.tgz",
hash: "0d8b300c6fffe45e84d7f6b9835eb2999579971e7fcdd862634b48306aa3da660e0f6fcb3b7ff29ae6ea8cffc715d31f62fdcbc77d2662bcfc171fd8b1c2fe76",
file: "codex/bin/codex.exe",
version: "0.177.4",
}),
 GEMINI => Ok(Package {
url: "https://registry.npmjs.org/@google/gemini-cli/-/gemini-cli-0.73.0.tgz",
hash: "83984a094f08c4b952f0f4c37f277dd639043bdb7984ceb88e0687aa2b741082ef6f95cfa5a991dbbd434f017c235796b09d73d7cf4378cf647748620860ad09",
file: "gemini/bundle/gemini.js",
version: "0.73.0",
}),
 OPEN_CODE => Ok(Package {
url: "https://registry.npmjs.org/opencode-windows-x64/-/opencode-windows-x64-1.19.6.tgz",
hash: "a82877e213615f8c9a36639f5d95e3c5b6a2e58fc75e04e058a69393fe537c3100b3ed105abf4e16279b254fc9dedbd99c22e4b63b043005c9b28630288da6c6",
file: "opencode.exe",
version: "1.19.6",
}),
 FREEBUFF => Ok(Package {
url: "https://github.com/CodebuffAI/codebuff-community/releases/download/freebuff-v0.2.39/freebuff-win32-x64-baseline.tar.gz",
hash: "0ca33a513ceeb3764f4d3d137c2a7b5d10246db85b2746af147a9bdb67f78693d18380d8e036007192f190db9b09bdf6055cab1235fa6c9a481c4f82fb0a2a13",
file: "freebuff/freebuff.exe",
version: "0.2.39",
}),
 _=>Err("Installation non prise en charge.")
 }
}
fn script(p: &Package) -> String {
    let unpack = match p.file {
        "cursor/node.exe" => r#"& "$env:SystemRoot\System32\tar.exe" -xf download
if ($LASTEXITCODE) {throw 'archive'}
Move-Item dist-package cursor"#
            .to_owned(),
        "agy.exe" => "Move-Item download agy.exe".to_owned(),
        _ => {
            let (members,place) = match p.file {
                "claude.exe"=>("package/claude.exe","Move-Item package/claude.exe claude.exe"),
                "codex/bin/codex.exe"=>("package/vendor/x86_64-pc-windows-msvc","Move-Item package/vendor/x86_64-pc-windows-msvc codex"),
                "opencode.exe"=>("package/bin/opencode.exe","Move-Item package/bin/opencode.exe opencode.exe"),
                "gemini/bundle/gemini.js"=>("package","Move-Item package gemini"),
                _=>("freebuff.exe tree-sitter.wasm", "New-Item -ItemType Directory freebuff | Out-Null\nMove-Item freebuff.exe,tree-sitter.wasm freebuff"),
            };
            format!(
                r#"& "$env:SystemRoot\System32\tar.exe" -xzf download {members}
if ($LASTEXITCODE) {{throw 'archive'}}
{place}"#
            )
        }
    };
    let hash = if p.hash.len() == 128 {
        p.hash.to_owned()
    } else {
        use base64::Engine;
        base64::engine::general_purpose::STANDARD
            .decode(p.hash)
            .unwrap_or_default()
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect()
    };
    format!(
        r#"$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
Write-Host 'Installation de {file} {version}'
Invoke-WebRequest -UseBasicParsing -Uri '{url}' -OutFile download
if ((Get-FileHash download -Algorithm SHA512).Hash -ne '{hash}') {{exit 12}}
{unpack}
Write-Host 'Archive controlee. Verification de la version par Roomify.'
exit 0"#,
        file = p.file,
        version = p.version,
        url = p.url
    )
}
#[cfg(windows)]
pub fn root() -> Option<std::path::PathBuf> {
    std::env::var_os("LOCALAPPDATA")
        .map(std::path::PathBuf::from)
        .filter(|p| p.is_absolute() && !crate::providers::codex_discovery::is_network_path(p))
        .map(|p| p.join("Roomify/tools"))
}
#[cfg(windows)]
pub fn managed_path(id: &str) -> Option<std::path::PathBuf> {
    Some(root()?.join(package(id).ok()?.file))
}

#[cfg(windows)]
#[tauri::command]
pub async fn install_terminal(provider_id: String) -> Result<String, String> {
    install_into(
        provider_id,
        root().ok_or("Profil Windows indisponible")?,
        |info| crate::attachments::confirm("Installer cet outil ?", info),
    )
    .await
}

#[cfg(windows)]
async fn install_into(
    provider_id: String,
    root: std::path::PathBuf,
    consent: impl FnOnce(String) -> bool + Send + 'static,
) -> Result<String, String> {
    use std::path::PathBuf;
    let p = package(&provider_id)?;
    let system = PathBuf::from(std::env::var_os("SystemRoot").ok_or("Windows indisponible")?)
        .join("System32");
    let shell = system.join(r"WindowsPowerShell\v1.0\powershell.exe");
    if !shell.is_file() || (provider_id != GOOGLE && !system.join("tar.exe").is_file()) {
        return Err(
            "PowerShell ou tar absent. Consultez https://learn.microsoft.com/windows/".into(),
        );
    }

    let node = system
        .parent()
        .and_then(|w| w.parent())
        .ok_or("Disque système indisponible")?
        .join(r"Program Files\nodejs\node.exe");
    if provider_id == GEMINI && !node.is_file() {
        return Err(
            "Gemini CLI nécessite Node.js 20+ dans Program Files/nodejs. https://nodejs.org/"
                .into(),
        );
    }
    if provider_id == GEMINI {
        let version = tokio::process::Command::new(&node)
            .env_clear()
            .arg("--version")
            .creation_flags(0x08000000)
            .kill_on_drop(true)
            .output()
            .await
            .map_err(|_| "Node.js inaccessible")?;
        if !version.status.success()
            || !String::from_utf8_lossy(&version.stdout)
                .trim_start_matches('v')
                .split('.')
                .next()
                .and_then(|v| v.parse::<u32>().ok())
                .is_some_and(|v| v >= 20)
        {
            return Err("Gemini CLI nécessite Node.js 20+ · https://nodejs.org/".into());
        }
    }
    let entry = p.file.split('/').next().ok_or("Paquet invalide")?;
    let target = root.join(entry);
    if target.exists() {
        return Err("Outil déjà présent. Vérifiez le dossier Roomify/tools.".into());
    }
    let probe = if provider_id == CURSOR {
        "cursor/node.exe cursor/index.js --version".to_owned()
    } else if provider_id == GEMINI {
        format!("\"{}\" \"{}\" --version", node.display(), p.file)
    } else {
        format!("{} --version", p.file)
    };
    let code = script(&p);
    let info=format!("Installation locale dans {}. Aucun changement de PATH. Téléchargement et vérification SHA-512 avant lancement. Source et commande exacte\n\npowershell.exe -NoProfile -NonInteractive -Command\n{code}\n\n{probe}",target.display());
    let accepted = tokio::task::spawn_blocking(move || consent(info))
        .await
        .map_err(|_| "Confirmation indisponible")?;
    if !accepted {
        return Err("Installation annulée.".into());
    }
    std::fs::create_dir_all(&root).map_err(|_| "Dossier inaccessible.")?;
    let stage = tempfile::tempdir_in(&root).map_err(|_| "Dossier temporaire inaccessible.")?;
    let mut cmd = tokio::process::Command::new(shell);
    clean_environment(&mut cmd, stage.path(), &system);
    cmd.current_dir(stage.path())
        .args(["-NoProfile", "-NonInteractive", "-Command", &code])
        .creation_flags(0x10)
        .kill_on_drop(true);
    let mut child = cmd
        .spawn()
        .map_err(|_| "Impossible de lancer PowerShell.")?;
    let _job = crate::conversation::contain(&child)?;
    let _registration = crate::process::owned::track(&child).ok_or("Suivi impossible")?;
    let status = tokio::time::timeout(std::time::Duration::from_secs(600), child.wait())
        .await
        .map_err(|_| "Délai dépassé.")?
        .map_err(|_| "Terminal interrompu.")?;
    let path = stage.path().join(p.file);
    let version = if status.success() {
        let mut check = if provider_id == GEMINI {
            let mut c = tokio::process::Command::new(node);
            c.arg(&path);
            c
        } else {
            tokio::process::Command::new(&path)
        };
        if provider_id == CURSOR {
            check.arg(stage.path().join("cursor/index.js"));
        }
        // APPDATA/Cursor collides with the extracted "cursor" directory on
        // case-insensitive Windows volumes. Never run a probe in the package tree.
        let profile =
            tempfile::tempdir_in(stage.path()).map_err(|_| "Profil temporaire indisponible.")?;
        clean_environment(&mut check, profile.path(), &system);
        let output = tokio::time::timeout(
            std::time::Duration::from_secs(30),
            check
                .current_dir(profile.path())
                .stdin(std::process::Stdio::null())
                .arg("--version")
                .creation_flags(0x08000000)
                .kill_on_drop(true)
                .output(),
        )
        .await
        .map_err(|_| "Délai de vérification dépassé.")?
        .map_err(|_| "Version inaccessible.")?;
        if !output.status.success() {
            return Err("Vérification de version impossible.".into());
        }
        String::from_utf8_lossy(&output.stdout).into_owned()
    } else {
        String::new()
    };
    verify(status.code(), &version, p.version)?;
    if entry != p.file {
        // Keep the entire distribution, in particular Codex sandbox helpers.
        copy_tree(&stage.path().join(entry), &target)
            .map_err(|_| "Impossible de déplacer le dossier de l’outil.")?;
    } else {
        std::fs::hard_link(path,&target).map_err(|_| {
        "Installation impossible. Un fichier existe déjà ou le disque refuse les liens physiques."
    })?;
    }
    if !root.join(p.file).is_file() {
        return Err("Binaire installé non retrouvé.".into());
    }
    Ok(format!(
        "Version {} installée et vérifiée · {}",
        p.version,
        root.join(p.file).display()
    ))
}

#[cfg(windows)]
fn copy_tree(source: &std::path::Path, target: &std::path::Path) -> std::io::Result<()> {
    for item in walkdir::WalkDir::new(source).follow_root_links(false) {
        let item = item.map_err(std::io::Error::other)?;
        let relative = item
            .path()
            .strip_prefix(source)
            .map_err(std::io::Error::other)?;
        let destination = target.join(relative);
        if item.file_type().is_dir() {
            std::fs::create_dir_all(destination)?;
        } else if item.file_type().is_file() {
            if let Some(parent) = destination.parent() {
                std::fs::create_dir_all(parent)?;
            }
            std::fs::copy(item.path(), destination)?;
        } else {
            return Err(std::io::Error::other("lien ou type de fichier refusé"));
        }
    }
    Ok(())
}
#[cfg(windows)]
fn clean_environment(
    cmd: &mut tokio::process::Command,
    stage: &std::path::Path,
    system: &std::path::Path,
) {
    cmd.env_clear()
        .env("PATH", system)
        .env("TEMP", stage)
        .env("TMP", stage);
    for name in [
        "SystemRoot",
        "WINDIR",
        "ProgramFiles",
        "ProgramData",
        "ComSpec",
        "PATHEXT",
    ] {
        if let Some(value) = std::env::var_os(name) {
            cmd.env(name, value);
        }
    }
    for name in [
        "USERPROFILE",
        "HOME",
        "APPDATA",
        "LOCALAPPDATA",
        "CODEX_HOME",
        "GEMINI_CLI_HOME",
        "CLAUDE_CONFIG_DIR",
        "XDG_CONFIG_HOME",
        "XDG_DATA_HOME",
        "XDG_CACHE_HOME",
    ] {
        cmd.env(name, stage);
    }
}
fn verify(status: Option<i32>, output: &str, expected: &str) -> Result<(), &'static str> {
    match status {
        None => Err("Terminal fermé."),
        Some(12) => Err("Empreinte SHA-512 incorrecte."),
        Some(0)
            if output.trim() == expected
                || output
                    .split(|c: char| !c.is_ascii_digit() && c != '.')
                    .any(|v| v == expected) =>
        {
            Ok(())
        }
        Some(0) => Err("Version inattendue."),
        _ => Err(
            "Échec du téléchargement ou de l’extraction. Consultez la documentation officielle.",
        ),
    }
}
#[test]
fn closed_installer_policy() {
    assert!(package("bad;cmd").is_err());
    for id in IDS {
        let p = package(id).unwrap();
        let s = script(&p);
        assert!(s.contains("Get-FileHash") && s.contains(p.url) && !s.contains("RunAs"));
        assert!(verify(Some(0), p.version, p.version).is_ok());
        for status in [None, Some(12), Some(1), Some(0)] {
            assert!(verify(status, "9.9.9", p.version).is_err());
        }
    }
}

#[cfg(all(test, windows))]
#[tokio::test]
async fn cancelled_install_leaves_no_directory() {
    let dir = tempfile::tempdir().unwrap();
    let target = dir.path().join("tools");
    let result = install_into(CODEX.into(), target.clone(), |info| {
        assert!(info.contains("SHA-512"));
        false
    })
    .await;
    assert_eq!(result.unwrap_err(), "Installation annulée.");
    assert!(!target.exists());
}

#[cfg(all(test, windows))]
#[tokio::test]
async fn windows_packages_without_accounts() {
    if std::env::var("ROOMIFY_TEST_PACKAGES").as_deref() != Ok("1") {
        return;
    }
    let dir = tempfile::tempdir().unwrap();
    let mut failures = Vec::new();
    for id in IDS {
        let result = install_into(id.into(), dir.path().to_owned(), |_| true).await;
        if let Err(error) = result {
            println!("::error::{id} {error}");
            failures.push(id);
        } else {
            println!("::notice::{} {} verified", id, package(id).unwrap().version);
        }
    }
    if !failures.contains(&CURSOR) {
        let path = dir.path().join("cursor/node.exe").canonicalize().unwrap();
        println!("::notice::Cursor checking installed bundle");
        let parent = path.parent().unwrap();
        let names = include_str!("providers/cursor-files.txt")
            .lines()
            .collect::<std::collections::BTreeSet<_>>();
        let mut files = std::collections::BTreeSet::new();
        for entry in walkdir::WalkDir::new(parent) {
            let item = entry.unwrap();
            if item.file_type().is_file() {
                files.insert(
                    item.path()
                        .strip_prefix(parent)
                        .unwrap()
                        .to_string_lossy()
                        .replace('\\', "/"),
                );
            }
        }
        let actual = files
            .iter()
            .map(String::as_str)
            .collect::<std::collections::BTreeSet<_>>();
        println!(
            "::notice::Cursor distribution extra {} missing {}",
            actual.difference(&names).count(),
            names.difference(&actual).count()
        );
        assert!(names == actual);
        let (provider, _) =
            crate::providers::terminal::init(CURSOR, path, dir.path().to_owned(), None)
                .await
                .expect("cursor package");
        println!("::notice::Cursor bundle accepted");
        let account = uuid::Uuid::new_v4().to_string();
        assert!(matches!(
            provider.status(&account).await,
            Ok(crate::providers::ConnectionState::Disconnected)
        ));
        println!("::notice::Cursor status verified without sign-in");
    }
    assert!(failures.is_empty(), "{failures:?}");
    assert!(dir
        .path()
        .join("codex/codex-resources/codex-windows-sandbox-setup.exe")
        .is_file());
}
