//! Windows only. Provider IDs select fixed commands, never shell input.
use crate::providers::terminal::{CLAUDE, GOOGLE};
struct Package {
    url: &'static str,
    hash: &'static str,
    file: &'static str,
    version: &'static str,
}
fn package(id: &str) -> Result<Package, &'static str> {
    match id{
 GOOGLE=>Ok(Package{url:"https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.31-6688508300099584/windows-x64/cli_windows_x64.exe",hash:"3908c615d207cade5a119d94c91dfd00de7e23013fffa5fc7892911991de0fe9a24bd4b0a68a191fdf0cc510d44eb03dfd1ddd801973ee62bc5218986782a65f",file:"agy.exe",version:"1.5.31"}),
 CLAUDE=>Ok(Package{url:"https://registry.npmjs.org/@anthropic-ai/claude-code-win32-x64/-/claude-code-win32-x64-2.1.347.tgz",hash:"vzXroKHb0puGbXM+di816WKxdRh307fgvvjmxJKVCR31XqQkgHBW4wSZHAdmRS7nMta+VpZT68+aNmbwk72a8g==",file:"claude.exe",version:"2.1.347"}),
 _=>Err("Installation non prise en charge.")
 }
}
fn script(p: &Package) -> String {
    let unpack = if p.file == "agy.exe" {
        "Move-Item download agy.exe".to_owned()
    } else {
        r#"& "$env:SystemRoot\System32\tar.exe" -xzf download package/claude.exe
if ($LASTEXITCODE) {throw 'archive'}
Move-Item package/claude.exe claude.exe"#
            .into()
    };
    let hash = if p.file == "agy.exe" {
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
Write-Host 'Installation de {file} {version}'
Invoke-WebRequest -UseBasicParsing -Uri '{url}' -OutFile download
if ((Get-FileHash download -Algorithm SHA512).Hash -ne '{hash}') {{exit 12}}
{unpack}
& '.\{file}' --version
exit $LASTEXITCODE"#,
        file = p.file,
        version = p.version,
        url = p.url
    )
}
#[cfg(windows)]
#[tauri::command]
pub async fn install_terminal(provider_id: String) -> Result<String, String> {
    use std::path::PathBuf;
    let p = package(&provider_id)?;
    let system = PathBuf::from(std::env::var_os("SystemRoot").ok_or("Windows indisponible")?)
        .join("System32");
    let shell = system.join(r"WindowsPowerShell\v1.0\powershell.exe");
    if !shell.is_file() || (provider_id == CLAUDE && !system.join("tar.exe").is_file()) {
        return Err(
            "PowerShell ou tar absent. Consultez https://learn.microsoft.com/windows/".into(),
        );
    }
    let root =
        PathBuf::from(std::env::var_os("LOCALAPPDATA").ok_or("Profil Windows indisponible")?)
            .join("Roomify/tools");
    let target = root.join(p.file);
    let code = script(&p);
    let info=format!("Installation locale dans {}. Aucun changement de PATH. Téléchargement et vérification SHA-512 avant lancement. Source et commande exacte\n\npowershell.exe -NoProfile -NonInteractive -Command\n{code}",target.display());
    let accepted = tokio::task::spawn_blocking(move || {
        crate::attachments::confirm("Installer cet outil ?", info)
    })
    .await
    .map_err(|_| "Confirmation indisponible")?;
    if !accepted {
        return Err("Installation annulée.".into());
    }
    std::fs::create_dir_all(&root).map_err(|_| "Dossier inaccessible.")?;
    let stage = tempfile::tempdir_in(&root).map_err(|_| "Dossier temporaire inaccessible.")?;
    let mut cmd = tokio::process::Command::new(shell);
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
        let output = tokio::time::timeout(
            std::time::Duration::from_secs(30),
            tokio::process::Command::new(&path)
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
    std::fs::hard_link(path, target).map_err(|_| {
        "Installation impossible. Un fichier existe déjà ou le disque refuse les liens physiques."
    })?;
    Ok(format!(
        "Version {} installée. Vérifiez le binaire avant connexion.",
        p.version
    ))
}
fn verify(status: Option<i32>, output: &str, expected: &str) -> Result<(), &'static str> {
    match status {
        None => Err("Terminal fermé."),
        Some(12) => Err("Empreinte SHA-512 incorrecte."),
        Some(0)
            if output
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
    for id in [GOOGLE, CLAUDE] {
        let p = package(id).unwrap();
        let s = script(&p);
        assert!(s.contains("Get-FileHash") && s.contains(p.url) && !s.contains("RunAs"));
        assert!(verify(Some(0), p.version, p.version).is_ok());
        for status in [None, Some(12), Some(1), Some(0)] {
            assert!(verify(status, "9.9.9", p.version).is_err());
        }
    }
}
