#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod supervisor;

use supervisor::DesktopSupervisorState;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::Manager;

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let open_item = MenuItem::with_id(app, "open", "Open Sharedots Desktop", true, None::<&str>)?;
            let pause_item = MenuItem::with_id(app, "pause", "Toggle Compute Pause", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open_item, &pause_item, &quit_item])?;

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&menu)
                .show_menu_on_left_click(false)
                .tooltip("Sharedots Desktop");

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }

            let _tray = tray_builder
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    "pause" => {
                        if let Some(state) = app.try_state::<DesktopSupervisorState>() {
                            let currently_paused = state.supervisor.is_paused();
                            state.toggle_pause(!currently_paused);
                        }
                    }
                    "quit" => {
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            let is_vis = window.is_visible().unwrap_or(false);
                            if is_vis {
                                let _ = window.hide();
                            } else {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    }
                })
                .build(app)?;

            Ok(())
        })
        .manage(DesktopSupervisorState::new())
        .invoke_handler(tauri::generate_handler![
            commands::get_worker_status,
            commands::get_host_info,
            commands::join_room,
            commands::disconnect_room,
            commands::toggle_pause,
            commands::update_limits,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Sharedots desktop application");
}
