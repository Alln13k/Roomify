#![cfg_attr(windows, windows_subsystem = "windows")]

#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
pub mod accounts;
#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
pub mod activity;
#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
mod archive;
#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
pub mod attachments;
#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
pub mod continuity;
#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
mod database;
#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
pub mod environment;
#[cfg(any(windows, test))]
mod installer;
#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
pub mod process;
#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
pub mod providers;
#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
pub mod workspace;
#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
pub mod workspace_error;

#[cfg(windows)]
mod build_assistant;
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
mod commands;
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
mod conversation;
mod room;
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
pub mod secrets;
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
mod tool_update;
mod transcript;
mod update_diagnostics;
#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
pub mod update_manifest;

#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
fn main() -> anyhow::Result<()> {
    use tauri::Manager;
    tracing_subscriber::fmt().without_time().init();
    let builder = tauri::Builder::default();
    let builder = builder.plugin(
        tauri_plugin_updater::Builder::new()
            .default_version_comparator(|current, remote| stable_update(&current, &remote.version))
            .build(),
    );
    builder
        .on_window_event(|window, event| {
            use tauri::{DragDropEvent, Emitter, WindowEvent};
            if let WindowEvent::DragDrop(d) = event {
                let status = match d {
                    DragDropEvent::Enter { .. } => "enter".to_owned(),
                    DragDropEvent::Drop { paths, .. } => attachments::dropped(paths.clone()),
                    DragDropEvent::Leave => "leave".into(),
                    _ => return,
                };
                let _ = window.emit("roomify-drop", status);
            }
        })
        .invoke_handler(tauri::generate_handler![
            update_diagnostics::diagnose_update_server,
            #[cfg(unix)]
            restart_after_update,
            #[cfg(windows)]
            tool_update::tool_update,
            commands::installation_help,
            #[cfg(windows)]
            installer::install_terminal,
            commands::open_repository,
            commands::open_issues,
            attachments::attachment,
            commands::list_providers,
            #[cfg(windows)]
            commands::import_text_provider,
            #[cfg(windows)]
            commands::terminal_terms,
            #[cfg(windows)]
            commands::revoke_terminal,
            workspace::workspace,
            archive::portable_archive,
            transcript::export_markdown,
            conversation::ask,
            room::start_room,
            room::stop_room,
            activity::project_image,
            #[cfg(windows)]
            conversation::full_access,
            #[cfg(windows)]
            build_assistant::build_diagnostic,
            conversation::control,
            commands::list_accounts,
            commands::discover_provider_tools,
            commands::approve_provider_tool,
            commands::create_account,
            commands::rename_account,
            commands::reorder_accounts,
            commands::set_account_enabled,
            commands::authenticate_account,
            commands::cancel_authentication,
            commands::check_account_status,
            commands::refresh_catalog,
            commands::remove_account,
            commands::disconnect_account
        ])
        .setup(|app| {
            let previous = app.path().app_local_data_dir()?.join("roomify.sqlite3");
            let root = app.path().local_data_dir()?.join("Roomify");
            let db = database::open_data(&root, &previous)?;
            app.manage(room::Room::default());
            app.manage(conversation::Sessions::default());
            app.manage(commands::AppState::new(db, root)?);
            #[cfg(windows)]
            if let Some(window) = app.get_webview_window("main") {
                if window_vibrancy::apply_mica(&window, Some(true)).is_err() {
                    tracing::debug!("Mica indisponible");
                }
            }
            Ok(())
        })
        .build(tauri::generate_context!())?
        .run(|_, event| {
            if matches!(event, tauri::RunEvent::Exit) {
                process::owned::shutdown()
            }
        });
    Ok(())
}

#[cfg(not(any(windows, target_os = "macos", target_os = "linux")))]
fn main() {
    eprintln!("Le client de bureau Roomify cible Windows x64, macOS Intel et Linux x64.");
}

#[cfg(unix)]
#[tauri::command]
fn restart_after_update(app: tauri::AppHandle) {
    app.request_restart();
}

// Les CLI de console doivent démarrer sans créer de fenêtre Windows.
#[cfg(windows)]
pub fn background_command(program: &std::path::Path) -> std::process::Command {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x08000000;
    let mut command = std::process::Command::new(program);
    command.creation_flags(CREATE_NO_WINDOW);
    command
}

#[cfg(any(windows, target_os = "macos", target_os = "linux", test))]
fn stable_update(current: &semver::Version, next: &semver::Version) -> bool {
    next.pre.is_empty() && next > current
}
#[test]
fn stable_replaces_rc() {
    let rc = semver::Version::parse("0.3.0-rc.3").unwrap();
    let stable = semver::Version::parse("0.3.0").unwrap();
    let validation = semver::Version::parse("0.4.0-validation.1").unwrap();
    assert!(semver::Version::parse("0.4.0-rc.6").unwrap() < validation);
    assert!(!stable_update(&stable, &validation));
    assert!(stable_update(
        &validation,
        &semver::Version::parse("0.4.0").unwrap()
    ));
    assert!(rc < stable && stable_update(&rc, &stable));
    assert!(!stable_update(
        &semver::Version::parse("0.2.0").unwrap(),
        &rc
    ));
    {
        let _plugin = tauri_plugin_updater::Builder::new()
            .default_version_comparator(|v, r| stable_update(&v, &r.version))
            .build::<tauri::Wry>();
    }
}
