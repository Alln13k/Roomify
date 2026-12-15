//! Third-party content stays in memory until a specific review is confirmed.
use crate::{environment::validate_component, workspace::clean};
use anyhow::{ensure, Result};
use serde::Serialize;
use sha2::{Digest, Sha256};
use std::{
    collections::BTreeMap,
    io::{Read, Write},
    path::Path,
};
const MAX_FILE: u64 = 512 * 1024;
const MAX_TOTAL: usize = 4 * 1024 * 1024;
const MAX_FILES: usize = 128;
type Files = BTreeMap<String, String>;
#[cfg(windows)]
pub mod native;

fn github(url: &str) -> Result<String> {
    let path = url
        .strip_prefix("https://github.com/")
        .ok_or_else(|| anyhow::anyhow!("source"))?;
    let parts = path.trim_end_matches('/').split('/').collect::<Vec<_>>();
    ensure!(parts.len() == 2 && parts.iter().all(|s| component(s)));
    Ok(format!(
        "https://codeload.github.com/{}/{}/zip/HEAD",
        parts[0], parts[1]
    ))
}
fn original(id: &str) -> Result<Files> {
    let (label,body)=match id {
      "concise"=>("Réponses concises / Concise answers","Dans la langue de la demande, commence par la réponse directe. Ajoute les réserves indispensables, puis les étapes utiles. Évite de répéter la question."),
      "review"=>("Revue de code / Code review","Relis le changement demandé. Pour chaque anomalie, indique le fichier, le scénario observable et le contrôle qui permettrait de la reproduire. Sépare les incertitudes des constats. Réponds dans la langue de la demande."),
      "tests"=>("Écriture de tests / Test design","Identifie un invariant du comportement demandé. Propose un cas nominal, une limite et un cas de refus. Vérifie que le test échouerait si cet invariant était violé. Indique les contrôles réellement exécutés."),
      _=>anyhow::bail!("unknown")
    };
    let mut files = Files::new();
    add(
        &mut files,
        "SKILL.md",
        format!("---\nname: roomify-{id}\ndescription: {label}\n---\n{body}\n").as_bytes(),
    )?;
    Ok(files)
}

fn component(name: &str) -> bool {
    let stem = name.split('.').next().unwrap_or("").to_ascii_uppercase();
    !stem.is_empty()
        && !name.ends_with('.')
        && name.len() <= 100
        && name
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b"._-".contains(&c))
        && !matches!(
            stem.as_str(),
            "CON"
                | "PRN"
                | "AUX"
                | "NUL"
                | "AUTH"
                | "CREDENTIALS"
                | "SECRETS"
                | "ID_RSA"
                | "ID_ED25519"
        )
        && !["COM", "LPT"].iter().any(|prefix| {
            stem.starts_with(prefix) && stem.len() == 4 && stem.as_bytes()[3].is_ascii_digit()
        })
        && ![".key", ".pem", ".pfx", ".p12", ".env"]
            .iter()
            .any(|x| name.to_ascii_lowercase().ends_with(x))
}
fn add(files: &mut Files, name: &str, source: impl Read) -> Result<()> {
    ensure!(files.len() < MAX_FILES && name.len() <= 200 && name.split('/').all(component));
    ensure!(!files.keys().any(|old| old.eq_ignore_ascii_case(name)));
    let mut body = String::new();
    source.take(MAX_FILE + 1).read_to_string(&mut body)?;
    ensure!(
        body.len() as u64 <= MAX_FILE
            && files.values().map(String::len).sum::<usize>() + body.len() <= MAX_TOTAL
    );
    ensure!(
        clean(&body)
            && !body.contains(['\u{202e}', '\u{202d}', '\u{2066}', '\u{2067}', '\u{2068}'])
    );
    files.insert(name.to_owned(), body);
    Ok(())
}
fn folder(path: &Path) -> Result<Files> {
    validate_component(path)?;
    let mut files = Files::new();
    for (count, item) in walkdir::WalkDir::new(path)
        .follow_root_links(false)
        .into_iter()
        .enumerate()
    {
        ensure!(count <= 256);
        let item = item?;
        if item.file_type().is_dir() {
            validate_component(item.path())?;
            continue;
        }
        ensure!(item.file_type().is_file());
        let name = item
            .path()
            .strip_prefix(path)?
            .iter()
            .map(|p| p.to_str().unwrap_or(""))
            .collect::<Vec<_>>()
            .join("/");
        let file = crate::attachments::open(item.path()).map_err(|_| anyhow::anyhow!("file"))?;
        add(&mut files, &name, file)?;
    }
    Ok(files)
}
fn unpack(bytes: &[u8]) -> Result<Files> {
    ensure!(bytes.len() <= MAX_TOTAL);
    let mut archive = zip::ZipArchive::new(std::io::Cursor::new(bytes))?;
    ensure!(archive.len() <= 256);
    let mut files = Files::new();
    for i in 0..archive.len() {
        let f = archive.by_index(i)?;
        let name = f.name()?.into_owned();
        ensure!(!f.is_symlink() && f.enclosed_name().is_some() && !name.contains('\\'));
        if f.is_dir() {
            continue;
        }
        ensure!(f.size() <= MAX_FILE);
        add(&mut files, &name, f)?;
    }
    if files.contains_key("SKILL.md") {
        return Ok(files);
    }
    let prefix = files
        .keys()
        .next()
        .and_then(|n| n.split_once('/'))
        .map(|(p, _)| format!("{p}/"))
        .ok_or_else(|| anyhow::anyhow!("root"))?;
    ensure!(files.keys().all(|k| k.starts_with(&prefix)));
    Ok(files
        .into_iter()
        .map(|(k, v)| (k[prefix.len()..].into(), v))
        .collect())
}
#[derive(Serialize)]
pub(crate) struct Review {
    name: String,
    description: String,
    hash: String,
    files: Files,
}
fn review(files: Files) -> Result<Review> {
    // One review must correspond to exactly one discovered skill.
    ensure!(!files
        .keys()
        .any(|key| key.to_ascii_lowercase().ends_with("/skill.md")));
    let md = files
        .get("SKILL.md")
        .ok_or_else(|| anyhow::anyhow!("manifest"))?;
    let text = md.replace("\r\n", "\n");
    let (meta, body) = text
        .strip_prefix("---\n")
        .and_then(|s| s.split_once("\n---\n"))
        .ok_or_else(|| anyhow::anyhow!("header"))?;
    ensure!(!body.trim().is_empty());
    let field = |key: &str| -> Result<String> {
        let mut lines = meta.lines().filter_map(|s| s.strip_prefix(key));
        let value = lines.next().unwrap_or("").trim();
        ensure!(!value.is_empty() && lines.next().is_none());
        Ok(value.into())
    };
    let name = field("name:")?;
    let description = field("description:")?;
    ensure!(
        component(&name)
            && name.len() <= 64
            && name
                .bytes()
                .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-')
            && !name.starts_with('-')
            && !name.ends_with('-')
            && !name.contains("--")
    );
    ensure!(description.len() <= 1024 && !matches!(description.as_str(), ">" | "|"));
    let hash = format!("{:x}", Sha256::digest(serde_json::to_vec(&files)?));
    Ok(Review {
        name,
        description,
        hash,
        files,
    })
}
fn install(home: &Path, review: &Review) -> Result<()> {
    validate_component(home)?;
    let skills = home.join("skills");
    if !skills.try_exists()? {
        std::fs::create_dir(&skills)?;
    }
    validate_component(&skills)?;
    let target = skills.join(&review.name);
    ensure!(!target.try_exists()?);
    let dir = tempfile::tempdir_in(home)?;
    for (name, body) in &review.files {
        let path = dir.path().join(name);
        std::fs::create_dir_all(path.parent().unwrap())?;
        std::fs::File::create_new(path)?.write_all(body.as_bytes())?;
    }
    ensure!(folder(dir.path())? == review.files);
    std::fs::rename(dir.path(), target)?;
    Ok(())
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn zip_keeps_all_files_for_review_and_rejects_nested_skills() -> Result<()> {
        let mut archive = zip::ZipWriter::new(std::io::Cursor::new(Vec::new()));
        for (name, body) in original("review")? {
            archive.start_file(
                format!("main/{name}"),
                zip::write::SimpleFileOptions::default(),
            )?;
            archive.write_all(body.as_bytes())?;
        }
        archive.start_file(
            "main/scripts/example.sh",
            zip::write::SimpleFileOptions::default(),
        )?;
        archive.write_all(b"echo example")?;
        let bytes = archive.finish()?.into_inner();
        let mut files = unpack(&bytes)?;
        assert_eq!(files.len(), 2);
        assert_eq!(review(files.clone())?.name, "roomify-review");
        files.insert("scripts/SKILL.md".into(), files["SKILL.md"].clone());
        assert!(review(files).is_err());
        Ok(())
    }
    #[test]
    fn github_is_public_https_only_and_originals_require_review() {
        for id in ["concise", "review", "tests"] {
            assert!(review(original(id).unwrap()).is_ok());
        }
        assert_eq!(
            github("https://github.com/example/demo").unwrap(),
            "https://codeload.github.com/example/demo/zip/HEAD"
        );
        for input in [
            "http://github.com/u/r",
            "https://github.com/u/..",
            "https://github.com/u/r?token=a",
            "https://github.com/u/r/tree/main",
            "https://github.com.evil/u/r",
        ] {
            assert!(github(input).is_err());
        }
    }
    #[test]
    fn reviewed_files_are_isolated_and_never_executed() -> Result<()> {
        let a = tempfile::tempdir()?;
        let b = tempfile::tempdir()?;
        let mut files = Files::new();
        add(
            &mut files,
            "SKILL.md",
            &b"---\nname: test-skill\ndescription: test\n---\nTest"[..],
        )?;
        let first = review(files.clone())?;
        add(&mut files, "scripts/example.sh", &b"echo test"[..])?;
        let r = review(files)?;
        assert_ne!(first.hash, r.hash);
        assert!(!a.path().join("skills").exists());
        install(a.path(), &r)?;
        assert!(!b.path().join("skills").exists());
        assert_eq!(folder(&a.path().join("skills/test-skill"))?, r.files);
        assert!(install(a.path(), &r).is_err());
        Ok(())
    }
    #[test]
    fn reject_unsafe_names_binary_and_oversize() {
        for path in [
            "../bad",
            "AUX.txt",
            "a/../x",
            "c:/a",
            "a\\b",
            "auth.json",
            "x.key",
            ".env",
            "LPT1",
        ] {
            assert!(add(&mut Files::new(), path, &b"text"[..]).is_err());
        }
        assert!(add(&mut Files::new(), "x", &b"\x00"[..]).is_err());
        assert!(add(
            &mut Files::new(),
            "x",
            &vec![b'a'; MAX_FILE as usize + 1][..]
        )
        .is_err());
        assert!(unpack(b"invalid").is_err());
    }
}
