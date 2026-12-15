//! Only selected public app-server fields cross the IPC boundary.
use crate::{attachments, workspace::clean};
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    collections::HashMap,
    fs,
    io::{Cursor, Read},
    path::{Component, Path},
    time::SystemTime,
};

pub fn safe(s: &str) -> bool {
    let lower = s.to_ascii_lowercase();
    clean(s)
        && ![
            "password",
            "passwd",
            "token",
            "secret",
            "authorization",
            "credential",
            "auth.json",
            "cookie",
            "api-key",
            "api_key",
            "apikey",
            "access-key",
            "private_key",
            "$env:",
            "process.env",
            "printenv",
            "auth_key",
            "set-cookie",
            "passwd",
            "private-key",
            "client_id",
            "connectionstring",
            "service_role",
            "$env",
            "%userprofile%",
            "%appdata%",
            "get-childitem env",
            "/users/",
            "/home/",
            "\\users\\",
            ".env",
            ".ssh",
            "-----begin",
            "@github.com",
            "x-api",
            "ghu_",
            "glpat-",
            "aiza",
            "http://",
            "https://",
        ]
        .iter()
        .any(|k| lower.contains(k))
        && !s
            .split(|c: char| !c.is_ascii_alphanumeric() && c != '_' && c != '-')
            .any(|w| w.len() >= 40)
}
pub fn filtered(s: &str, limit: usize) -> String {
    if !safe(s) {
        return "[contenu masqué]".into();
    }
    let s = &s[..s.floor_char_boundary(limit)];
    s.lines().take(400).collect::<Vec<_>>().join("\n")
}
fn relative(root: &Path, s: &str) -> Option<String> {
    let path = Path::new(s);
    let p = if path.is_absolute() {
        dunce::simplified(path)
            .strip_prefix(dunce::simplified(root))
            .ok()?
    } else {
        path
    };
    let name = p.to_str()?;
    if name.is_empty()
        || name.len() > 512
        || !safe(name)
        || name.contains(':')
        || p.components().any(|c| {
            !matches!(c, Component::Normal(_)) || c.as_os_str().to_string_lossy().starts_with('.')
        })
        || attachments::sensitive(p)
    {
        return None;
    }
    Some(name.to_string())
}
const MAX_IMAGE: u64 = 8 * 1024 * 1024;
fn read(path: &Path, app: &Path) -> Option<Vec<u8>> {
    attachments::validate(path, app).ok()?;
    let file = attachments::open(path).ok()?;
    let m = file.metadata().ok()?;
    if !m.is_file() || m.len() > MAX_IMAGE {
        return None;
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        if m.nlink() != 1 {
            return None;
        }
    }
    let mut buf = Vec::new();
    file.take(MAX_IMAGE + 1).read_to_end(&mut buf).ok()?;
    (buf.len() <= MAX_IMAGE as usize).then_some(buf)
}
fn snapshot(path: &Path, app: &Path) -> Option<String> {
    match fs::symlink_metadata(path) {
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Some("absent".into()),
        Ok(_) => Some(format!("{:x}", Sha256::digest(read(path, app)?))),
        _ => None,
    }
}
fn preview(data: &[u8]) -> Option<Value> {
    if data.len() > MAX_IMAGE as usize {
        return None;
    }
    let mut reader = image::ImageReader::new(Cursor::new(data))
        .with_guessed_format()
        .ok()?;
    let format = reader.format()?;
    if !matches!(
        format,
        image::ImageFormat::Png
            | image::ImageFormat::Jpeg
            | image::ImageFormat::WebP
            | image::ImageFormat::Gif
    ) {
        return None;
    }
    let mut limits = image::Limits::default();
    limits.max_image_width = Some(8192);
    limits.max_image_height = Some(8192);
    limits.max_alloc = Some(96 * 1024 * 1024);
    reader.limits(limits);
    let pic = reader.decode().ok()?;
    let mut png = Cursor::new(Vec::new());
    pic.thumbnail(1024, 768)
        .write_to(&mut png, image::ImageFormat::Png)
        .ok()?;
    Some(
        json!({"src":format!("data:image/png;base64,{}",STANDARD.encode(png.get_ref())),"type":format!("{format:?}"),"width":pic.width(),"height":pic.height()}),
    )
}
fn image_name(name: &str) -> bool {
    matches!(
        name.rsplit('.')
            .next()
            .unwrap_or("")
            .to_ascii_lowercase()
            .as_str(),
        "png" | "jpeg" | "jpg" | "webp" | "gif"
    )
}
#[derive(Default)]
pub struct Activity {
    pub entries: Vec<Value>,
    commands: HashMap<String, usize>,
    before: HashMap<String, String>,
    streams: HashMap<String, String>,
    pub diff: String,
    pub previews: Vec<Value>,
}
impl Activity {
    pub fn push(&mut self, v: Value) {
        if self.entries.len() < 64 {
            self.entries.push(v)
        }
    }
    pub fn chunk(&mut self, id: &str, delta: &str, limit: usize) {
        if !self.commands.contains_key(id) {
            return;
        }
        let s = self.streams.entry(id.to_owned()).or_default();
        if s.len() < limit {
            s.push_str(delta);
            s.truncate(s.floor_char_boundary(limit))
        }
    }
    pub fn event(&mut self, root: &Path, app: &Path, op: &Value, limit: usize) {
        let item = &op["item"];
        let started = op["start"] == true;
        let id = item["id"].as_str().unwrap_or("");
        if id.len() > 128 {
            return;
        }
        match item["type"].as_str() {
            Some("commandExecution") => {
                let time = SystemTime::now()
                    .duration_since(SystemTime::UNIX_EPOCH)
                    .unwrap_or_default()
                    .as_secs();
                let state = match item["status"].as_str() {
                    Some("completed") if item["exitCode"].as_i64().is_some_and(|n| n != 0) => {
                        "Échouée"
                    }
                    Some("completed") => "Réussie",
                    Some("failed") => "Échouée",
                    Some("declined") => "Refusée",
                    _ if started => "En cours",
                    _ => "État inconnu",
                };
                let index = self.commands.get(id).copied();
                if index.is_none() && self.entries.len() >= 64 {
                    return;
                }
                let pos = index.unwrap_or(self.entries.len());
                let start = if started {
                    json!(time)
                } else {
                    self.entries
                        .get(pos)
                        .map(|v| v["start"].clone())
                        .unwrap_or_default()
                };
                let cwd = item["cwd"].as_str().and_then(|d| {
                    if dunce::simplified(Path::new(d)) == dunce::simplified(root) {
                        Some("Projet".to_string())
                    } else {
                        relative(root, d)
                    }
                });
                let streamed = self.streams.remove(id).unwrap_or_default();
                let output = item["aggregatedOutput"]
                    .as_str()
                    .filter(|v| !v.is_empty())
                    .unwrap_or(&streamed);
                let row = json!({"kind":"Commande","state":state,"start":start,"cwd":cwd,"command":item["command"].as_str().map(|s|filtered(s,8192)),"code":item["exitCode"].as_i64(),"duration":item["durationMs"].as_u64(),"output":filtered(output,limit),"cut":output.len()>limit||output.lines().count()>400});
                if index.is_some() {
                    self.entries[pos] = row
                } else {
                    self.commands.insert(id.into(), pos);
                    self.push(row)
                }
                if started {
                    for action in item["commandActions"]
                        .as_array()
                        .into_iter()
                        .flatten()
                        .take(16)
                    {
                        if action["type"] == "read" {
                            if let Some(name) =
                                action["path"].as_str().and_then(|s| relative(root, s))
                            {
                                self.push(json!({"kind":"Lecture demandée","path":name}))
                            }
                        }
                    }
                }
            }
            Some("fileChange") => {
                for change in item["changes"].as_array().into_iter().flatten().take(32) {
                    let Some(name) = change["path"].as_str().and_then(|s| relative(root, s)) else {
                        continue;
                    };
                    let old = root.join(&name);
                    if started {
                        if self.before.len() < 64 {
                            if let Some(h) = snapshot(&old, app) {
                                self.before.insert(name.clone(), h);
                            }
                        }
                        self.push(json!({"kind":"Modification proposée","path":name}));
                        continue;
                    }
                    if item["status"] != "completed" {
                        self.push(json!({"kind":"Modification non appliquée","path":name}));
                        continue;
                    }
                    let to = change
                        .pointer("/kind/move_path")
                        .or_else(|| change.pointer("/kind/movePath"))
                        .and_then(Value::as_str)
                        .and_then(|s| relative(root, s));
                    let dest = to.as_ref().unwrap_or(&name);
                    let after = snapshot(&root.join(dest), app);
                    let prior = self.before.remove(&name);
                    let exists = after.as_deref().is_some_and(|s| s != "absent");
                    let kind = match change["kind"]["type"].as_str() {
                        Some("add") if exists && prior.as_deref() == Some("absent") => "Création",
                        Some("delete")
                            if after.as_deref() == Some("absent")
                                && prior.as_deref().is_some_and(|v| v != "absent") =>
                        {
                            "Suppression"
                        }
                        Some("update")
                            if exists
                                && to.is_some()
                                && prior.as_deref().is_some_and(|v| v != "absent")
                                && snapshot(&old, app).as_deref() == Some("absent") =>
                        {
                            "Renommage"
                        }
                        Some("update")
                            if exists
                                && to.is_none()
                                && prior.as_deref().is_some_and(|v| v != "absent")
                                && prior != after =>
                        {
                            "Modification"
                        }
                        _ => "Changement signalé, non confirmé",
                    };
                    self.push(json!({"kind":kind,"path":name,"to":to,"image":if exists&&image_name(dest){after}else{None},"patch":change["diff"].as_str().map(|s|filtered(s,8192))}));
                }
            }
            Some("imageGeneration") if started => self.push(json!({"kind":"Génération d’image"})),
            Some("imageGeneration") if self.previews.len() < 2 => {
                if let Some(path) = item["savedPath"]
                    .as_str()
                    .and_then(|s| relative(root, s))
                    .filter(|n| image_name(n))
                {
                    if let Some(hash) = snapshot(&root.join(&path), app).filter(|s| s != "absent") {
                        self.push(json!({"kind":"Image dans le projet","path":path,"image":hash}));
                        return;
                    }
                }
                if let Some(pic) = item["result"]
                    .as_str()
                    .and_then(|s| STANDARD.decode(s).ok())
                    .and_then(|v| preview(&v))
                {
                    self.previews.push(pic);
                    self.push(json!({"kind":"Image reçue · aperçu temporaire"}))
                }
            }
            Some("agentMessage") if started => self.push(json!({"kind":"Rédaction"})),
            _ => {}
        }
    }
    pub fn view(&self) -> Value {
        let mut rows = Vec::new();
        let mut size = self.diff.len();
        for entry in &self.entries {
            size += entry.to_string().len();
            if size > 88000 {
                rows.push(json!({"kind":"Activité tronquée"}));
                break;
            }
            rows.push(entry.clone());
        }
        json!({"entries":rows,"diff":self.diff})
    }
    pub fn archive(&self, sensitive: bool, status: &str) -> String {
        let mut v = self.view();
        v["status"] = json!(status);
        if let Some(rows) = v["entries"].as_array_mut() {
            for e in rows {
                if e["state"] == "En cours" {
                    e["state"] = json!("Interrompue")
                }
                if sensitive {
                    *e = json!({"kind":e["kind"]})
                }
            }
        }
        if sensitive {
            v["diff"] = json!("")
        }
        let s = v.to_string();
        if s.len() > 98304 {
            json!({"entries":[],"status":status}).to_string()
        } else {
            s
        }
    }
}
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
#[tauri::command]
pub async fn project_image(
    state: tauri::State<'_, crate::commands::AppState>,
    message: i64,
    index: usize,
    reveal: bool,
) -> Result<Value, String> {
    let error = "Aperçu indisponible ou fichier modifié.";
    let (folder,data):(String,String)=state.db.lock().map_err(|_|error)?.query_row("SELECT folder,activity FROM messages m JOIN conversations c ON m.conversation=c.id JOIN projects p ON p.id=c.project WHERE m.id=?",[message],|r|Ok((r.get(0)?,r.get(1)?))).map_err(|_|error)?;
    let log: Value = serde_json::from_str(&data).map_err(|_| error)?;
    let entry = &log["entries"][index];
    let hash = entry["image"].as_str().ok_or(error)?;
    let root = crate::workspace::checked(Path::new(&folder), &state.root).map_err(|_| error)?;
    let name = relative(
        &root,
        entry["to"]
            .as_str()
            .or_else(|| entry["path"].as_str())
            .ok_or(error)?,
    )
    .ok_or(error)?;
    let path = root.join(name);
    let bytes = read(&path, &state.root).ok_or(error)?;
    if hash != format!("{:x}", Sha256::digest(&bytes)) {
        return Err(error.into());
    }
    let pic = preview(&bytes).ok_or(error)?;
    if reveal {
        let parent = path
            .parent()
            .and_then(|p| dunce::simplified(p).to_str())
            .ok_or(error)?;
        crate::commands::open_fixed(parent)?;
        return Ok(Value::Null);
    }
    Ok(pic)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn changes_require_real_evidence_and_respect_refusals() {
        // Windows TEMP may be inside the protected LocalAppData tree.
        let root = tempfile::tempdir_in(std::env::current_dir().unwrap()).unwrap();
        let app = tempfile::tempdir().unwrap();
        assert!(crate::workspace::checked(root.path(), app.path()).is_ok());
        let mut log = Activity::default();
        let mut pair = |path: &str, action: Value, status: &str, apply: &dyn Fn(), kind: &str| {
            for start in [true, false] {
                if !start {
                    apply()
                }
                log.event(root.path(),app.path(),&json!({"start":start,"item":{"type":"fileChange","status":status,"changes":[{"path":path,"kind":action,"diff":"password: hidden"}]}}),1024);
            }
            let row = log.entries.last().unwrap();
            assert_eq!(row["kind"], kind);
            assert!(!row.to_string().contains("hidden"))
        };
        let a = root.path().join("a.txt");
        let b = root.path().join("b.bin");
        pair(
            "a.txt",
            json!({"type":"add"}),
            "completed",
            &|| fs::write(&a, "one").unwrap(),
            "Création",
        );
        pair(
            "a.txt",
            json!({"type":"update"}),
            "completed",
            &|| fs::write(&a, "two").unwrap(),
            "Modification",
        );
        pair(
            "a.txt",
            json!({"type":"update"}),
            "completed",
            &|| {},
            "Changement signalé, non confirmé",
        );
        pair(
            "a.txt",
            json!({"type":"update"}),
            "declined",
            &|| {},
            "Modification non appliquée",
        );
        pair(
            "a.txt",
            json!({"type":"update","move_path":"b.bin"}),
            "completed",
            &|| fs::rename(&a, &b).unwrap(),
            "Renommage",
        );
        pair(
            "b.bin",
            json!({"type":"update"}),
            "completed",
            &|| fs::write(&b, [0, 1, 2]).unwrap(),
            "Modification",
        );
        pair(
            "b.bin",
            json!({"type":"delete"}),
            "completed",
            &|| fs::remove_file(&b).unwrap(),
            "Suppression",
        );
        for file in [
            "../escape",
            "auth.json",
            ".env",
            ".git/config",
            "private.key",
            "https://example.org",
        ] {
            assert!(relative(root.path(), file).is_none())
        }
    }
    #[test]
    fn bounded_commands_and_real_images() {
        let mut log = Activity::default();
        let root = Path::new("root");
        for start in [true, false] {
            log.event(root,root,&json!({"start":start,"item":{"id":"a","type":"commandExecution","command":"echo value","status":"completed","exitCode":0,"aggregatedOutput":"Bearer private"}}),1024);
        }
        assert_eq!(log.entries.len(), 1);
        assert_eq!(log.entries[0]["code"], 0);
        assert!(!log.archive(false, "ok").contains("private"));
        assert!(!log.archive(true, "ok").contains("echo"));
        assert!(filtered(&"a\n".repeat(900), 2048).lines().count() <= 400);
        assert!(preview(b"<svg/>").is_none());
        let mut bytes = Cursor::new(Vec::new());
        image::DynamicImage::new_rgb8(5, 3)
            .write_to(&mut bytes, image::ImageFormat::Png)
            .unwrap();
        let pic = preview(bytes.get_ref()).unwrap();
        assert_eq!(pic["width"], 5);
        assert_eq!(pic["height"], 3);
        assert!(pic["src"]
            .as_str()
            .unwrap()
            .starts_with("data:image/png;base64,"));
        for _ in 0..500 {
            log.push(json!({"kind":"X".repeat(6000)}))
        }
        assert!(log.archive(false, "ok").len() <= 98304);
    }
}
