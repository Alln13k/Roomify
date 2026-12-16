//! Native sources only. A ticket is scoped to one conversation and carries no file body.
use crate::workspace::{checked, clean};
use base64::{engine::general_purpose::STANDARD, Engine};
use image::ImageFormat;
use sha2::{Digest, Sha256};
use std::{
    collections::HashMap,
    fs::{self, File},
    io::{Cursor, Read, Write},
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, LazyLock, Mutex,
    },
};
use uuid::Uuid;
const BLOCK: usize = 64 * 1024;
const PATH: &str =
    "Chemin inaccessible, protégé ou lié. Sélectionnez les documents autorisés séparément.";
const EXPIRED: &str = "Pièce jointe expirée ou modifiée. Joignez-la à nouveau.";
const FORMAT: &str = "Aperçu indisponible. Le fichier reste accessible par référence.";
const CANCEL: &str = "Préparation annulée.";
type Result<T> = std::result::Result<T, &'static str>;
#[derive(serde::Serialize, Clone, Default)]
pub struct Preview {
    id: String,
    name: String,
    size: u64,
    image: bool,
    preview: String,
    sensitive: bool,
    folder: bool,
    external: bool,
    bytes: usize,
    hash: String,
}
struct Item {
    chat: String,
    info: Preview,
    path: PathBuf,
    app: PathBuf,
    stamp: std::time::SystemTime,
    paste: Option<Arc<tempfile::NamedTempFile>>,
}
static ITEMS: LazyLock<Mutex<HashMap<String, Item>>> = LazyLock::new(Default::default);
#[derive(serde::Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase", deny_unknown_fields)]
pub enum Source {
    Pick {},
    Folders {},
    Drop {
        ticket: String,
    },
    Paste {
        bytes: Vec<u8>,
        first: bool,
        last: bool,
    },
    Remove {
        id: String,
    },
    Thumbnail {
        id: String,
    },
    Cancel {},
    Pin {
        id: String,
    },
    Copy {
        id: String,
    },
}
fn protected(path: &Path) -> bool {
    path.components().any(|c| {
        matches!(
            c.as_os_str()
                .to_string_lossy()
                .to_ascii_lowercase()
                .as_str(),
            ".claude"
                | ".gemini"
                | ".cursor"
                | ".opencode"
                | ".antigravity"
                | ".config"
                | ".local"
                | ".kube"
                | ".gnupg"
                | "oauth_creds.json"
                | "credentials.json"
                | "credentials"
                | "cookies"
                | "login data"
                | ".codex"
                | ".ssh"
                | ".aws"
                | "auth.json"
                | ".npmrc"
                | ".netrc"
                | ".git-credentials"
                | ".git"
        )
    })
}
// A local attachment ticket does not grant permission to send a path.
// Reject environment files even inside folders and even after local consent.
pub(crate) fn environment_file(path: &Path) -> bool {
    path.components().any(|part| {
        let n = part.as_os_str().to_string_lossy().to_ascii_lowercase();
        n == ".env" || n.starts_with(".env.")
    })
}

pub fn check_outbound(paths: &[PathBuf]) -> Result<()> {
    for path in paths {
        if environment_file(path) {
            return Err(PATH);
        }
        if path.is_dir() {
            for entry in entries(path) {
                if environment_file(entry?.path()) {
                    return Err(PATH);
                }
            }
        }
    }
    Ok(())
}

pub(crate) fn sensitive(path: &Path) -> bool {
    let n = path
        .file_name()
        .unwrap_or_default()
        .to_string_lossy()
        .to_lowercase();
    n.starts_with('.')
        || !clean(&n)
        || [".pem", ".key", "secret", "password", "id_rsa", "credential"]
            .iter()
            .any(|p| n.contains(p))
}
fn regular(m: &fs::Metadata) -> Result<()> {
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        if m.file_attributes() & 0x400 != 0 {
            return Err(PATH);
        }
    }
    if m.is_symlink() || !(m.is_dir() || m.is_file()) {
        return Err(PATH);
    }
    Ok(())
}
pub(crate) fn open(path: &Path) -> Result<File> {
    let mut opts = File::options();
    opts.read(true);
    #[cfg(windows)]
    {
        use std::os::windows::fs::OpenOptionsExt;
        opts.custom_flags(0x00200000);
    }
    #[cfg(any(target_os = "macos", target_os = "linux"))]
    {
        use std::os::unix::fs::OpenOptionsExt;
        opts.custom_flags(libc::O_NOFOLLOW);
    }
    let f = opts.open(path).map_err(|_| PATH)?;
    regular(&f.metadata().map_err(|_| PATH)?)?;
    Ok(f)
}
pub(crate) fn validate(path: &Path, app: &Path) -> Result<()> {
    if protected(path)
        || path
            .file_name()
            .and_then(|n| n.to_str())
            .is_none_or(|s| s.contains(':'))
    {
        return Err(PATH);
    }
    regular(&fs::symlink_metadata(path).map_err(|_| PATH)?)?;
    checked(
        if path.is_dir() {
            path
        } else {
            path.parent().ok_or(PATH)?
        },
        app,
    )
    .map_err(|_| PATH)?;
    Ok(())
}
fn entries(path: &Path) -> impl Iterator<Item = Result<walkdir::DirEntry>> {
    walkdir::WalkDir::new(path)
        .follow_root_links(false)
        .into_iter()
        .map(|e| {
            let e = e.map_err(|_| PATH)?;
            regular(&e.metadata().map_err(|_| PATH)?)?;
            if protected(e.path()) || e.file_name().to_str().is_none_or(|n| n.contains(':')) {
                return Err(PATH);
            }
            Ok(e)
        })
}
fn total(path: &Path, stop: &AtomicBool) -> Result<u64> {
    let mut n = 0u64;
    for e in entries(path) {
        if stop.load(Ordering::Relaxed) {
            return Err(CANCEL);
        }
        let m = e?.metadata().map_err(|_| PATH)?;
        if m.is_file() {
            n = n.checked_add(m.len()).ok_or(PATH)?
        }
    }
    Ok(n)
}
fn stream(
    mut r: impl Read,
    mut w: impl Write,
    info: &mut Preview,
    sha: &mut Sha256,
    progress: &mut impl FnMut(usize) -> Result<()>,
) -> Result<()> {
    let mut buf = vec![0u8; BLOCK];
    let mut overlap = Vec::new();
    let mut first = true;
    loop {
        let n = r.read(&mut buf).map_err(|_| PATH)?;
        if n == 0 {
            break;
        }
        let data = &buf[..n];
        progress(n)?;
        sha.update(data);
        w.write_all(data)
            .map_err(|_| "Copie impossible. Vérifiez l’espace disque.")?;
        info.size += n as u64;
        if first && !info.folder {
            info.image = matches!(
                image::guess_format(data),
                Ok(ImageFormat::Png | ImageFormat::Jpeg | ImageFormat::WebP | ImageFormat::Gif)
            );
            if !info.image && !data.contains(&0) {
                info.preview = String::from_utf8_lossy(&data[..n.min(8192)])
                    .chars()
                    .take(2000)
                    .collect()
            }
        }
        first = false;
        if !info.sensitive && !info.image {
            overlap.extend_from_slice(data);
            if !clean(&String::from_utf8_lossy(&overlap)) {
                info.sensitive = true
            }
            overlap.drain(..overlap.len().saturating_sub(64));
        }
    }
    Ok(())
}
fn prepare(
    chat: &str,
    path: &Path,
    app: &Path,
    copy: Option<&Path>,
    paste: Option<Arc<tempfile::NamedTempFile>>,
    mut progress: impl FnMut(usize) -> Result<()>,
) -> Result<Item> {
    if paste.is_none() {
        validate(path, app)?
    }
    let dest = copy.unwrap_or(path);
    let mut info = Preview {
        id: Uuid::new_v4().to_string(),
        name: if paste.is_some() {
            "Presse-papiers".into()
        } else {
            path.file_name()
                .and_then(|s| s.to_str())
                .ok_or(PATH)?
                .into()
        },
        folder: path.is_dir(),
        bytes: serde_json::to_string(&dunce::simplified(dest))
            .map_err(|_| PATH)?
            .len()
            + 1,
        ..Default::default()
    };
    let mut digest = Sha256::new();
    for entry in entries(path) {
        progress(0)?;
        let e = entry?;
        let file = e.path();
        let relative = file.strip_prefix(path).map_err(|_| PATH)?;
        if info.folder {
            digest.update(relative.as_os_str().as_encoded_bytes());
            digest.update([0]);
        }
        if paste.is_none() {
            info.sensitive |= sensitive(file)
        }
        let target = copy.map(|d| {
            if relative.as_os_str().is_empty() {
                d.to_owned()
            } else {
                d.join(relative)
            }
        });
        if let Some(to) = target.as_ref() {
            let parent = to.parent().ok_or(PATH)?;
            checked(parent, app).map_err(|_| PATH)?;
            if e.file_type().is_dir() {
                fs::create_dir(to).map_err(|_| PATH)?
            }
        }
        if e.file_type().is_dir() {
            continue;
        }
        if paste.is_none() {
            validate(file, app)?
        }
        let f = open(file)?;
        let m = f.metadata().map_err(|_| PATH)?;
        let start = info.size;
        if info.folder {
            digest.update(m.len().to_le_bytes());
        }
        if let Some(to) = target {
            stream(
                &f,
                File::create_new(to).map_err(|_| PATH)?,
                &mut info,
                &mut digest,
                &mut progress,
            )?
        } else {
            stream(&f, std::io::sink(), &mut info, &mut digest, &mut progress)?
        }
        if info.size - start != m.len()
            || m.modified().ok() != f.metadata().map_err(|_| PATH)?.modified().ok()
        {
            return Err(EXPIRED);
        }
    }
    if paste.is_some() && !info.image {
        return Err("Le presse-papiers ne contient pas une image compatible.");
    }
    info.hash = format!("{:x}", digest.finalize());
    if info.sensitive {
        info.preview.clear()
    }
    Ok(Item {
        chat: chat.into(),
        info,
        path: dest.into(),
        app: app.into(),
        stamp: fs::metadata(dest)
            .and_then(|m| m.modified())
            .map_err(|_| PATH)?,
        paste,
    })
}
fn thumbnail(path: &Path) -> Result<String> {
    let mut reader = image::ImageReader::new(std::io::BufReader::new(open(path)?))
        .with_guessed_format()
        .map_err(|_| FORMAT)?;
    let mut limits = image::Limits::default();
    limits.max_image_width = Some(16384);
    limits.max_image_height = Some(16384);
    limits.max_alloc = Some(192 * 1024 * 1024);
    reader.limits(limits);
    let pic = reader.decode().map_err(|_| FORMAT)?;
    let mut small = Cursor::new(Vec::new());
    pic.thumbnail(720, 480)
        .write_to(&mut small, ImageFormat::Png)
        .map_err(|_| FORMAT)?;
    Ok(format!(
        "data:image/png;base64,{}",
        STANDARD.encode(small.get_ref())
    ))
}
fn store(items: Vec<Item>, confirm: impl Fn(&str) -> bool) -> Result<Vec<Preview>> {
    if items
        .iter()
        .any(|v| v.info.sensitive && !confirm(&v.info.name))
    {
        return Err("Ajout sensible annulé.");
    }
    let mut store = ITEMS.lock().map_err(|_| EXPIRED)?;
    Ok(items
        .into_iter()
        .map(|v| {
            let p = v.info.clone();
            store.insert(p.id.clone(), v);
            p
        })
        .collect())
}
impl Item {
    fn check(&self) -> Result<()> {
        if self.paste.is_none() {
            validate(&self.path, &self.app)?
        }
        let m = fs::metadata(&self.path).map_err(|_| PATH)?;
        if m.modified().map_err(|_| PATH)? != self.stamp
            || (m.is_file() && m.len() != self.info.size)
        {
            return Err(EXPIRED);
        }
        Ok(())
    }
}
// Directory stamps cannot detect changes in descendants. Re-check the tree
// before handing a live reference to the provider, without reading its body.
pub fn live_references(
    paths: &[PathBuf],
    app: &Path,
    consent: impl FnOnce() -> bool,
) -> Result<()> {
    if paths.is_empty() {
        return Ok(());
    }
    if !consent() {
        return Err(CANCEL);
    }
    for path in paths {
        validate(path, app)?;
        if path.is_dir() {
            for entry in entries(path) {
                entry?;
            }
        }
    }
    Ok(())
}
type Inputs = (
    Vec<String>,
    Vec<String>,
    bool,
    Vec<Arc<tempfile::NamedTempFile>>,
);
pub fn inputs(chat: &str, ids: &[String]) -> Result<Inputs> {
    let store = ITEMS.lock().map_err(|_| EXPIRED)?;
    let mut seen = std::collections::HashSet::new();
    let (mut text, mut images, mut sensitive, mut leases) = (vec![], vec![], false, vec![]);
    for id in ids {
        let v = store
            .get(id)
            .filter(|v| v.chat == chat && seen.insert(id))
            .ok_or(EXPIRED)?;
        v.check()?;
        sensitive |= v.info.sensitive || v.info.folder;
        let path = dunce::simplified(&v.path).to_str().ok_or(PATH)?.to_owned();
        if let Some(temp) = &v.paste {
            leases.push(temp.clone());
            images.push(path)
        } else {
            text.push(path)
        }
    }
    Ok((text, images, sensitive, leases))
}
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
type DropBatch = (String, std::time::Instant, Vec<std::path::PathBuf>);
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
static DROP: Mutex<Option<DropBatch>> = Mutex::new(None);
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
pub fn dropped(paths: Vec<std::path::PathBuf>) -> String {
    let ticket = Uuid::new_v4().to_string();
    if let Ok(mut batch) = DROP.lock() {
        *batch = Some((ticket.clone(), std::time::Instant::now(), paths))
    }
    ticket
}
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
static JOBS: LazyLock<Mutex<HashMap<String, Arc<AtomicBool>>>> = LazyLock::new(Default::default);
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
static CLIP: LazyLock<Mutex<HashMap<String, tempfile::NamedTempFile>>> =
    LazyLock::new(Default::default);
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
pub(crate) fn confirm(title: &str, description: String) -> bool {
    rfd::MessageDialog::new()
        .set_title(title)
        .set_description(description)
        .set_buttons(rfd::MessageButtons::YesNo)
        .show()
        == rfd::MessageDialogResult::Yes
}
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
#[tauri::command]
pub async fn attachment(
    state: tauri::State<'_, crate::commands::AppState>,
    window: tauri::Window,
    chat: String,
    source: Source,
) -> Result<Vec<Preview>> {
    if Uuid::parse_str(&chat).is_err() {
        return Err(EXPIRED);
    }
    let mut copy = false;
    let mut paste = None;
    let paths: Vec<PathBuf> = match source {
        Source::Cancel {} => {
            if let Some(flag) = JOBS.lock().map_err(|_| EXPIRED)?.get(&chat) {
                flag.store(true, Ordering::Relaxed)
            }
            CLIP.lock().map_err(|_| EXPIRED)?.remove(&chat);
            return Ok(vec![]);
        }
        Source::Remove { id } => {
            ITEMS
                .lock()
                .map_err(|_| EXPIRED)?
                .retain(|k, v| *k != id || v.chat != chat);
            return Ok(vec![]);
        }
        Source::Thumbnail { id } => {
            let lookup = || ITEMS.lock().map_err(|_| EXPIRED);
            let path = {
                let map = lookup()?;
                let item = map
                    .get(&id)
                    .filter(|v| v.chat == chat && v.info.image && !v.info.sensitive)
                    .ok_or(EXPIRED)?;
                item.check()?;
                if !item.info.preview.is_empty() {
                    return Ok(vec![item.info.clone()]);
                }
                item.path.clone()
            };
            static DECODER: tokio::sync::Semaphore = tokio::sync::Semaphore::const_new(1);
            let _permit = DECODER.acquire().await.map_err(|_| FORMAT)?;
            let preview = tauri::async_runtime::spawn_blocking(move || thumbnail(&path))
                .await
                .map_err(|_| FORMAT)??;
            let mut map = lookup()?;
            // Keep at most eight decoded previews. Tickets and file references are independent.
            if map
                .values()
                .filter(|item| item.info.image && !item.info.preview.is_empty())
                .count()
                >= 8
            {
                if let Some(old) = map
                    .values_mut()
                    .find(|item| item.info.image && !item.info.preview.is_empty())
                {
                    old.info.preview = String::new()
                }
            }
            let item = map.get_mut(&id).ok_or(EXPIRED)?;
            item.check()?;
            item.info.preview = preview;
            return Ok(vec![item.info.clone()]);
        }
        Source::Pin { id } => {
            let path = {
                let map = ITEMS.lock().map_err(|_| EXPIRED)?;
                let item = map
                    .get(&id)
                    .filter(|v| {
                        v.chat == chat && !v.info.external && !v.info.sensitive && v.paste.is_none()
                    })
                    .ok_or(EXPIRED)?;
                item.check()?;
                item.path.clone()
            };
            let db = state.db.lock().map_err(|_| EXPIRED)?;
            crate::workspace::apply(
                &db,
                &state.root,
                crate::workspace::Action::Attach {
                    id: chat,
                    folder: path.is_dir(),
                },
                Some(path),
            )
            .map_err(|_| PATH)?;
            return Ok(vec![]);
        }
        Source::Copy { id } => {
            let map = ITEMS.lock().map_err(|_| EXPIRED)?;
            let item = map
                .get(&id)
                .filter(|v| v.chat == chat && v.info.external)
                .ok_or(EXPIRED)?;
            item.check()?;
            copy = true;
            vec![item.path.clone()]
        }
        Source::Drop { ticket } => {
            DROP.lock()
                .map_err(|_| EXPIRED)?
                .take()
                .filter(|(k, t, _)| *k == ticket && t.elapsed().as_secs() < 10)
                .ok_or(EXPIRED)?
                .2
        }
        Source::Pick {} => rfd::AsyncFileDialog::new()
            .pick_files()
            .await
            .unwrap_or_default()
            .into_iter()
            .map(|f| f.path().to_owned())
            .collect(),
        Source::Folders {} => rfd::AsyncFileDialog::new()
            .pick_folders()
            .await
            .unwrap_or_default()
            .into_iter()
            .map(|f| f.path().to_owned())
            .collect(),
        Source::Paste { bytes, first, last } => {
            let mut clips = CLIP.lock().map_err(|_| EXPIRED)?;
            if first {
                clips.insert(
                    chat.clone(),
                    tempfile::Builder::new()
                        .prefix("roomify-")
                        .suffix(".png")
                        .tempfile_in(&state.root)
                        .map_err(|_| PATH)?,
                );
            }
            clips
                .get_mut(&chat)
                .ok_or(EXPIRED)?
                .write_all(&bytes)
                .map_err(|_| PATH)?;
            if !last {
                return Ok(vec![]);
            }
            let file = clips.remove(&chat).ok_or(EXPIRED)?;
            let path = file.path().to_owned();
            paste = Some(Arc::new(file));
            vec![path]
        }
    };
    if paths.is_empty() {
        return Ok(vec![]);
    }
    let folder:String=state.db.lock().map_err(|_|EXPIRED)?.query_row("SELECT folder FROM conversations JOIN projects ON project=projects.id WHERE conversations.id=?",[&chat],|r|r.get(0)).map_err(|_|EXPIRED)?;
    let app = state.root.clone();
    let stop = Arc::new(AtomicBool::new(false));
    {
        let mut jobs = JOBS.lock().map_err(|_| EXPIRED)?;
        if jobs.contains_key(&chat) {
            return Err("Préparation en cours.");
        }
        jobs.insert(chat.clone(), stop.clone());
    }
    let key = chat.clone();
    let result = tauri::async_runtime::spawn_blocking(move || {
        job(
            window,
            chat,
            folder,
            app,
            stop,
            Selection { paths, copy, paste },
        )
    })
    .await;
    JOBS.lock().map_err(|_| EXPIRED)?.remove(&key);
    result.map_err(|_| PATH)?
}
#[cfg(test)]
fn read(chat: &str, path: &Path, app: &Path) -> Result<Item> {
    prepare(chat, path, app, None, None, |_| Ok(()))
}
#[cfg(test)]
fn decode(chat: &str, _name: String, data: Vec<u8>, paste: bool) -> Result<Item> {
    if !paste {
        image::guess_format(&data).map_err(|_| FORMAT)?;
    }
    let mut tmp = tempfile::NamedTempFile::new().unwrap();
    tmp.write_all(&data).unwrap();
    let path = tmp.path().to_owned();
    let mut item = prepare(
        chat,
        &path,
        Path::new("."),
        None,
        Some(Arc::new(tmp)),
        |_| Ok(()),
    )?;
    item.info.preview = thumbnail(&path)?;
    Ok(item)
}
#[test]
fn explicit_files_only() {
    let d = std::env::current_dir()
        .unwrap()
        .join(Uuid::new_v4().to_string());
    let app = d.join("app");
    let dir = d.join("docs");
    std::fs::create_dir_all(&app).unwrap();
    std::fs::create_dir(&dir).unwrap();
    let p = dir.join(".env");
    std::fs::write(app.join("hidden.txt"), "private").unwrap();
    assert!(read("a", &app.join("hidden.txt"), &app).is_err());
    std::fs::write(&p, "EXAMPLE=demo").unwrap();
    assert!(serde_json::from_str::<Source>(r#"{"kind":"pick","path":"a"}"#).is_err());
    assert!(store(vec![read("a", &p, &app).unwrap()], |_| false).is_err());
    let live = std::slice::from_ref(&dir);
    assert_eq!(live_references(live, &app, || false), Err(CANCEL));
    live_references(live, &app, || true).unwrap();
    let protected = dir.join(".codex");
    fs::create_dir(&protected).unwrap();
    assert_eq!(live_references(live, &app, || true), Err(PATH));
    fs::remove_dir(&protected).unwrap();
    let digest = read("a", &p, &app).unwrap().info.hash;
    assert_eq!(digest, format!("{:x}", Sha256::digest(b"EXAMPLE=demo")));
    let ids = [
        store(vec![read("a", &p, &app).unwrap()], |_| true).unwrap()[0]
            .id
            .clone(),
    ];
    assert!(inputs("b", &ids).is_err());
    let refs = inputs("a", &ids).unwrap();
    assert_eq!(refs.0, [dunce::simplified(&p).to_str().unwrap()]);
    assert!(refs.2);
    assert_eq!(fs::read_to_string(&refs.0[0]).unwrap(), "EXAMPLE=demo");
    assert!(decode("a", "doc".into(), b"%PDF-example".to_vec(), false).is_err());
    assert!(decode("a", "doc".into(), b"text".to_vec(), true).is_err());
    for f in [
        ImageFormat::Png,
        ImageFormat::Jpeg,
        ImageFormat::Gif,
        ImageFormat::WebP,
    ] {
        let mut c = Cursor::new(vec![]);
        image::DynamicImage::new_rgb8(2, 2)
            .write_to(&mut c, f)
            .unwrap();
        assert!(
            decode("a", "image".into(), c.into_inner(), true)
                .unwrap()
                .info
                .image
        );
    }
    std::fs::remove_dir_all(d).unwrap()
}
#[test]
fn sparse_two_gib_and_one_byte_streams_with_bounded_reads() {
    let path = std::env::current_dir()
        .unwrap()
        .join(Uuid::new_v4().to_string());
    let root = tempfile::tempdir_in(std::env::current_dir().unwrap()).unwrap();
    let p = root.path().join("large");
    let size = 2_147_483_649;
    File::create(&p).unwrap().set_len(size).unwrap();
    fs::create_dir(&path).unwrap();
    let mut count = 0u64;
    let item = prepare("chat", &p, &path, None, None, |n| {
        assert!(n <= BLOCK);
        count += n as u64;
        Ok(())
    })
    .unwrap();
    assert_eq!(item.info.size, size);
    assert_eq!(count, size);
    assert_eq!(item.info.hash.len(), 64);
    assert!(item.info.bytes < 1024);
    assert!(item.info.preview.is_empty());
    fs::remove_dir(path).unwrap()
}
#[test]
fn directory_over_4096_and_cancellation() {
    let dir = tempfile::tempdir_in(std::env::current_dir().unwrap()).unwrap();
    let app = dir.path().join("app");
    let docs = dir.path().join("docs");
    fs::create_dir(&app).unwrap();
    fs::create_dir(&docs).unwrap();
    for i in 0..4097 {
        fs::write(docs.join(i.to_string()), "a").unwrap()
    }
    let stop = AtomicBool::new(false);
    assert_eq!(total(&docs, &stop), Ok(4097));
    assert_eq!(read("chat", &docs, &app).unwrap().info.size, 4097);
    stop.store(true, Ordering::Relaxed);
    assert_eq!(total(&docs, &stop), Err(CANCEL));
    let mut chunks = 0;
    let result = stream(
        std::io::repeat(0).take(4 * BLOCK as u64),
        std::io::sink(),
        &mut Preview::default(),
        &mut Sha256::new(),
        &mut |_| {
            chunks += 1;
            if chunks == 2 {
                Err(CANCEL)
            } else {
                Ok(())
            }
        },
    );
    assert_eq!(result, Err(CANCEL));
    assert_eq!(chunks, 2);
}

#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
struct Selection {
    paths: Vec<PathBuf>,
    copy: bool,
    paste: Option<Arc<tempfile::NamedTempFile>>,
}
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
fn job(
    window: tauri::Window,
    chat: String,
    folder: String,
    app: PathBuf,
    stop: Arc<AtomicBool>,
    selection: Selection,
) -> Result<Vec<Preview>> {
    use tauri::Emitter;
    let Selection {
        paths,
        copy,
        mut paste,
    } = selection;
    let project = checked(Path::new(&folder), &app).map_err(|_| PATH)?;
    let mut sum = 0u64;
    for p in &paths {
        if paste.is_none() {
            validate(p, &app)?
        }
        sum = sum.checked_add(total(p, &stop)?).ok_or(PATH)?;
    }
    let mut done = 0u64;
    let mut last = None;
    let mut progress = |n: usize| {
        if stop.load(Ordering::Relaxed) {
            return Err(CANCEL);
        }
        done += n as u64;
        if last.is_none_or(|t: std::time::Instant| t.elapsed().as_millis() >= 80)
            || (n > 0 && done == sum)
        {
            last = Some(std::time::Instant::now());
            let _ = window.emit("roomify-progress", (&chat, done, sum));
        }
        Ok(())
    };
    let mut items = vec![];
    let mut temp = None;
    for path in paths {
        let external =
            paste.is_none() && !path.canonicalize().map_err(|_| PATH)?.starts_with(&project);
        let dest = if copy {
            if project.starts_with(path.canonicalize().map_err(|_| PATH)?) {
                return Err(PATH);
            }
            if !external||!confirm("Copier dans le projet",format!("Créer une copie persistante de « {} » dans un nouveau dossier roomify-pieces du projet ? Elle pourra être suivie par Git ou synchronisée. Ne copiez aucun secret.",path.file_name().unwrap_or_default().to_string_lossy())){return Err(CANCEL)}
            let dir = tempfile::Builder::new()
                .prefix("roomify-pieces-")
                .tempdir_in(&project)
                .map_err(|_| PATH)?;
            let to = dir.path().join(path.file_name().ok_or(PATH)?);
            temp = Some(dir);
            Some(to)
        } else {
            None
        };
        let mut item = prepare(
            &chat,
            &path,
            &app,
            dest.as_deref(),
            paste.take(),
            &mut progress,
        )?;
        item.info.external = external && !copy;
        items.push(item)
    }

    progress(0)?;
    if done != sum {
        return Err(EXPIRED);
    }
    let list = store(items, |name| {
        confirm("Document sensible",format!("Joindre « {name} » ? Codex pourra lire des données sensibles et les conserver dans son historique. Vérifiez le contenu avant de confirmer."))
    })?;
    if let Some(dir) = temp {
        let _ = dir.keep();
    }
    Ok(list)
}

/// Approved attachment tickets and validated project references only. Build
/// the exact outbound copy before consent so a later edit cannot change it.
pub struct Review {
    pub documents: Vec<serde_json::Value>,
    pub images: Vec<String>,
}

pub fn review_files(
    paths: &[PathBuf],
    pasted: &[String],
    images_allowed: bool,
    provider: &str,
    approve: impl FnOnce(String) -> bool,
) -> Result<Review> {
    const UNSAFE:&str="Revue refusée. Sélectionnez uniquement des fichiers source ou documents UTF-8 sans secret, sans dossier.";
    const LIMIT: usize = 128 * 1024;
    if paths.len() + pasted.len() > 12 {
        return Err("Maximum de 12 documents par envoi.");
    }
    let mut review = Review {
        documents: vec![],
        images: vec![],
    };
    let mut labels = Vec::new();
    let mut total = 0;
    for (path, paste) in paths
        .iter()
        .map(|p| (p.as_path(), false))
        .chain(pasted.iter().map(|p| (Path::new(p), true)))
    {
        let name = if paste {
            "Presse-papiers"
        } else {
            path.file_name().and_then(|n| n.to_str()).ok_or(UNSAFE)?
        };
        if !paste
            && (protected(path)
                || environment_file(path)
                || sensitive(path)
                || !crate::activity::safe(name)
                || name.contains(char::is_control))
        {
            return Err(UNSAFE);
        }
        let ext = path
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or_default()
            .to_ascii_lowercase();
        let meta = fs::symlink_metadata(path).map_err(|_| PATH)?;
        regular(&meta)?;
        if !meta.is_file() {
            return Err(UNSAFE);
        }
        if paste || matches!(ext.as_str(), "png" | "jpg" | "jpeg" | "gif" | "webp") {
            if !images_allowed {
                return Err("Ce fournisseur ne déclare pas de prise en charge des images.");
            }
            if review.images.len() >= 4 || meta.len() > 12 * 1024 * 1024 {
                return Err("Limite de quatre images, 12 Mio maximum par image.");
            }
            // Rasterize and strip metadata. No file path or original EXIF goes to the API.
            review.images.push(thumbnail(path)?);
            labels.push(format!("• {name} (aperçu PNG)"));
        } else {
            if !matches!(
                ext.as_str(),
                "rs" | "ts"
                    | "tsx"
                    | "js"
                    | "jsx"
                    | "mjs"
                    | "cjs"
                    | "vue"
                    | "svelte"
                    | "css"
                    | "scss"
                    | "html"
                    | "md"
                    | "txt"
                    | "py"
                    | "java"
                    | "c"
                    | "h"
                    | "cpp"
                    | "go"
                    | "cs"
                    | "kt"
                    | "swift"
                    | "rb"
                    | "php"
                    | "sql"
                    | "xml"
                    | "yaml"
                    | "yml"
                    | "toml"
                    | "json"
            ) {
                return Err(UNSAFE);
            }
            let mut body = String::new();
            open(path)?
                .take((LIMIT - total + 1) as u64)
                .read_to_string(&mut body)
                .map_err(|_| UNSAFE)?;
            total += body.len();
            if total > LIMIT {
                return Err("Les documents dépassent 128 Kio au total.");
            }
            if !crate::activity::safe(&body) {
                return Err(UNSAFE);
            }
            labels.push(format!("• {name} ({} octets)", body.len()));
            review
                .documents
                .push(serde_json::json!({"name":name,"content":body}));
        }
    }
    if !approve(format!("Envoyer ces copies à {provider} ?\n{}\n\nLe fournisseur recevra le contenu, sans le chemin local. Vérifiez notamment les secrets visibles sur les images. La réponse ne sera pas conservée dans Roomify.",labels.join("\n"))){return Err("Envoi annulé.");}
    Ok(review)
}

#[test]
fn review_is_bounded_and_frozen_before_native_consent() {
    let dir = tempfile::tempdir().unwrap();
    let file = dir.path().join("view.ts");
    fs::write(&file, "let a = 1").unwrap();
    let files = std::slice::from_ref(&file);
    assert!(review_files(files, &[], false, "test", |_| false).is_err());
    let sent = review_files(files, &[], false, "test", |info| {
        assert!(info.contains("view.ts"));
        fs::write(&file, "changed").unwrap();
        true
    })
    .unwrap();
    assert_eq!(sent.documents[0]["content"], "let a = 1");
    assert!(!sent.documents[0]
        .to_string()
        .contains(dir.path().to_str().unwrap()));
    for text in ["password=synthetic".into(), "a".repeat(131073)] {
        fs::write(&file, text).unwrap();
        assert!(review_files(files, &[], false, "test", |_| panic!()).is_err());
    }
    assert!(review_files(&[dir.path().to_owned()], &[], false, "test", |_| panic!()).is_err());
    assert!(review_files(
        &[dir.path().join("auth.json")],
        &[],
        false,
        "test",
        |_| panic!()
    )
    .is_err());
}

#[test]
fn env_tickets_never_grant_outbound_access() {
    let dir = tempfile::tempdir().unwrap();
    let folder = dir.path().to_owned();
    for file in [".env", ".ENV.production", ".env.local", ".env.staging"] {
        let path = folder.join(file);
        fs::write(&path, "EXAMPLE=demo").unwrap();
        let paths = std::slice::from_ref(&path);
        assert!(check_outbound(paths).is_err());
        assert!(check_outbound(std::slice::from_ref(&folder)).is_err());
        assert!(review_files(paths, &[], false, "test", |_| panic!()).is_err());
        fs::remove_file(path).unwrap();
    }
    assert!(check_outbound(&[folder]).is_ok());
}
