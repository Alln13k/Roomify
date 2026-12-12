#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

#[cfg(any(windows, test))]
mod database;

#[cfg(windows)]
fn main() -> anyhow::Result<()> {
    use tauri::Manager;
    tracing_subscriber::fmt().without_time().init();
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let dir = app.path().app_local_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let mut db = rusqlite::Connection::open(dir.join("roomify.sqlite3"))?;
            database::migrate(&mut db)?;
            if let Some(window) = app.get_webview_window("main") {
                if window_vibrancy::apply_mica(&window, Some(true)).is_err() {
                    tracing::debug!("Mica indisponible");
                }
            }
            Ok(())
        })
        .run(tauri::generate_context!())?;
    Ok(())
}

#[cfg(not(windows))]
fn main() {
    eprintln!("Le client de bureau Roomify cible Windows x64.");
}
