#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::Path;
use tauri::Manager;

#[derive(Clone)]
struct LaunchState {
    paths: Vec<String>,
}

#[tauri::command]
fn get_launch_paths(state: tauri::State<LaunchState>) -> Vec<String> {
    state.paths.clone()
}

fn main() {
    let paths: Vec<String> = std::env::args()
        .skip(1)
        .filter(|p| {
            let path = Path::new(p);
            path.is_file()
        })
        .collect();

    let hide_window = !paths.is_empty();

    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_process::init())
        .manage(LaunchState { paths })
        .invoke_handler(tauri::generate_handler![get_launch_paths])
        .setup(move |app| {
            if hide_window {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.hide();
                }
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
