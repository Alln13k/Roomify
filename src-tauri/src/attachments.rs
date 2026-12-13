//! Only native pickers/drop events introduce paths. WebView sees opaque, conversation-bound tickets.
use crate::workspace::{checked, clean};
use base64::{engine::general_purpose::STANDARD, Engine};
use image::ImageFormat;
use std::{
    collections::HashMap,
    io::{Cursor, Read},
    path::Path,
    sync::{LazyLock, Mutex},
};
use uuid::Uuid;
const MAX: usize = 32 * 1024 * 1024;
const SIZE: &str = "Plafond technique des pièces jointes : 32 Mio ou 4096 fichiers.";
const FORMAT: &str = "Format refusé. Utilisez du texte UTF-8, PNG, JPEG, GIF ou WebP.";
const PATH: &str = "Fichier inaccessible, chemin protégé ou lien interdit.";
const EXPIRED: &str = "Pièce jointe expirée ou inconnue.";
type Result<T> = std::result::Result<T, &'static str>;
#[derive(serde::Serialize, Clone)]
pub struct Preview {
    id: String,
    name: String,
    size: usize,
    image: bool,
    preview: String,
    sensitive: bool,
}
struct Item {
    chat: String,
    info: Preview,
    body: String,
}
static ITEMS: LazyLock<Mutex<HashMap<String, Item>>> = LazyLock::new(Default::default);
#[derive(serde::Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase", deny_unknown_fields)]
pub enum Source {
    Pick {},
    Drop { ticket: String },
    Paste { bytes: Vec<u8> },
    Remove { id: String },
}
fn url(mime: &str, data: &[u8]) -> String {
    format!("data:{mime};base64,{}", STANDARD.encode(data))
}
fn decode(chat: &str, name: String, data: Vec<u8>, paste: bool) -> Result<Item> {
    if data.len() > MAX {
        return Err(SIZE);
    }
    let mut info = Preview {
        id: Uuid::new_v4().to_string(),
        name,
        size: data.len(),
        preview: String::new(),
        image: false,
        sensitive: false,
    };
    let lower = info.name.to_lowercase();
    info.sensitive = lower.starts_with('.')
        || [".key", ".pem", "secret", "password", "id_rsa", "credential"]
            .iter()
            .any(|s| lower.contains(s))
        || !clean(&info.name);
    let body = if let Ok(format) = image::guess_format(&data) {
        if !matches!(
            format,
            ImageFormat::Png | ImageFormat::Jpeg | ImageFormat::WebP | ImageFormat::Gif
        ) {
            return Err(FORMAT);
        }
        let mut reader = image::ImageReader::with_format(Cursor::new(&data), format);
        let mut limits = image::Limits::default();
        limits.max_image_width = Some(16384);
        limits.max_image_height = Some(16384);
        limits.max_alloc = Some(192 * 1024 * 1024);
        reader.limits(limits);
        let pic = reader
            .decode()
            .map_err(|_| "Image invalide ou trop grande (16 384 px, 192 Mio décodés).")?;
        let mut small = Cursor::new(Vec::new());
        pic.thumbnail(720, 480)
            .write_to(&mut small, ImageFormat::Png)
            .map_err(|_| FORMAT)?;
        info.image = true;
        info.preview = url("image/png", small.get_ref());
        url(format.to_mime_type(), &data)
    } else {
        if paste
            || data.starts_with(b"%PDF")
            || data.starts_with(b"PK\x03\x04")
            || [
                ".pdf", ".zip", ".tar", ".gz", ".exe", ".png", ".jpg", ".jpeg", ".gif", ".webp",
            ]
            .iter()
            .any(|s| lower.ends_with(s))
        {
            return Err(FORMAT);
        }
        let s = String::from_utf8(data).map_err(|_| FORMAT)?;
        if s.chars().any(|c| c.is_control() && !c.is_whitespace()) {
            return Err(FORMAT);
        }
        info.sensitive |= !clean(&s);
        if !info.sensitive {
            info.preview = s.chars().take(2000).collect()
        }
        s
    };
    Ok(Item {
        chat: chat.into(),
        info,
        body,
    })
}
fn read(chat: &str, path: &Path, app: &Path) -> Result<Item> {
    let parent = path.parent().ok_or(PATH)?;
    checked(parent, app).map_err(|_| PATH)?;
    let name = path.file_name().and_then(|n| n.to_str()).ok_or(PATH)?;
    if name.contains(':')
        || path.components().any(|p| {
            matches!(
                p.as_os_str()
                    .to_string_lossy()
                    .to_ascii_lowercase()
                    .as_str(),
                ".codex"
                    | ".ssh"
                    | ".aws"
                    | "auth.json"
                    | ".npmrc"
                    | ".netrc"
                    | ".git-credentials"
                    | ".git"
            )
        })
    {
        return Err(PATH);
    }
    let mut options = std::fs::File::options();
    options.read(true);
    #[cfg(windows)]
    {
        use std::os::windows::fs::OpenOptionsExt;
        options.custom_flags(0x00200000);
    }
    if path.is_symlink() || !path.is_file() {
        return Err(PATH);
    }
    let f = options.open(path).map_err(|_| PATH)?;
    let m = f.metadata().map_err(|_| PATH)?;
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        if m.file_attributes() & 0x400 != 0 {
            return Err(PATH);
        }
    }
    if m.len() > MAX as u64 {
        return Err(SIZE);
    }
    let mut bytes = vec![];
    f.take(MAX as u64 + 1)
        .read_to_end(&mut bytes)
        .map_err(|_| PATH)?;
    decode(chat, name.into(), bytes, false)
}
fn store(items: Vec<Item>, confirm: impl Fn(&str) -> bool) -> Result<Vec<Preview>> {
    if items
        .iter()
        .any(|v| v.info.sensitive && !confirm(&v.info.name))
    {
        return Err("Ajout sensible annulé.");
    }
    let mut store = ITEMS.lock().map_err(|_| EXPIRED)?;
    if store.len() + items.len() > 4096
        || store
            .values()
            .chain(&items)
            .map(|v| v.info.size + v.info.preview.len())
            .sum::<usize>()
            > MAX * 2
        || store
            .values()
            .chain(&items)
            .map(|v| v.info.size)
            .sum::<usize>()
            > MAX
    {
        return Err(SIZE);
    }
    Ok(items
        .into_iter()
        .map(|v| {
            let p = v.info.clone();
            store.insert(p.id.clone(), v);
            p
        })
        .collect())
}
type Inputs = (Vec<(String, String)>, Vec<String>, bool);
pub fn inputs(chat: &str, ids: &[String]) -> Result<Inputs> {
    let store = ITEMS.lock().map_err(|_| EXPIRED)?;
    let mut seen = std::collections::HashSet::new();
    let mut sensitive = false;
    let (mut text, mut images) = (vec![], vec![]);
    for id in ids {
        let v = store
            .get(id)
            .filter(|v| v.chat == chat && seen.insert(id))
            .ok_or(EXPIRED)?;
        sensitive |= v.info.sensitive;
        if v.info.image {
            images.push(v.body.clone())
        } else {
            text.push((v.info.name.clone(), v.body.clone()))
        }
    }
    Ok((text, images, sensitive))
}
#[cfg(windows)]
type DropBatch = (String, std::time::Instant, Vec<std::path::PathBuf>);
#[cfg(windows)]
static DROP: Mutex<Option<DropBatch>> = Mutex::new(None);
#[cfg(windows)]
pub fn dropped(paths: Vec<std::path::PathBuf>) -> String {
    let ticket = Uuid::new_v4().to_string();
    if let Ok(mut batch) = DROP.lock() {
        *batch = Some((ticket.clone(), std::time::Instant::now(), paths))
    }
    ticket
}
#[cfg(windows)]
#[tauri::command]
pub async fn attachment(
    state: tauri::State<'_, crate::commands::AppState>,
    chat: String,
    source: Source,
) -> Result<Vec<Preview>> {
    if Uuid::parse_str(&chat).is_err() {
        return Err(EXPIRED);
    }
    let paths = match source {
        Source::Remove { id } => {
            ITEMS
                .lock()
                .map_err(|_| EXPIRED)?
                .retain(|k, v| *k != id || v.chat != chat);
            return Ok(vec![]);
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
        Source::Paste { bytes } => {
            return store(
                vec![decode(&chat, "Presse-papiers".into(), bytes, true)?],
                |_| false,
            )
        }
    };
    let root = state.root.clone();
    tauri::async_runtime::spawn_blocking(move||{
 let mut items=vec![];let mut total=0;
 for path in paths{let item=read(&chat,&path,&root)?;total+=item.info.size+item.info.preview.len();if total>MAX*2||items.len()>=4096{return Err(SIZE)}items.push(item)}
 store(items,|name|rfd::MessageDialog::new().set_title("Document sensible").set_description(format!("Joindre « {name} » ? Son contenu sera transmis à Codex lors de l’envoi et peut être conservé dans son historique. Ne partagez aucun secret.")).set_buttons(rfd::MessageButtons::YesNo).show()==rfd::MessageDialogResult::Yes)
 }).await.map_err(|_|PATH)?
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
    let ids = [
        store(vec![read("a", &p, &app).unwrap()], |_| true).unwrap()[0]
            .id
            .clone(),
    ];
    assert!(inputs("b", &ids).is_err());
    assert_eq!(inputs("a", &ids).unwrap().0[0].1, "EXAMPLE=demo");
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
