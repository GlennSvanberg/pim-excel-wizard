#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod drop_launch_mode;

use base64::{engine::general_purpose::STANDARD, Engine};
use std::path::Path;
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

#[derive(Clone)]
struct LaunchState {
    paths: Vec<String>,
}

#[tauri::command]
fn get_launch_paths(state: tauri::State<LaunchState>) -> Vec<String> {
    state.paths.clone()
}

#[tauri::command]
fn get_drop_launch_mode() -> String {
    drop_launch_mode::read_from_registry()
}

/// Save workbook via native dialog + disk write (avoids WebView → plugin-fs binary IPC edge cases).
#[tauri::command]
async fn save_excel_workbook(
    app: tauri::AppHandle,
    default_name: String,
    contents_base64: String,
) -> Result<(), String> {
    let contents = STANDARD
        .decode(contents_base64.trim())
        .map_err(|e| format!("Invalid workbook data: {e}"))?;

    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "Main window not found".to_string())?;

    let path = app
        .dialog()
        .file()
        .set_parent(&window)
        .set_title("Save Excel file")
        .set_file_name(&default_name)
        .add_filter("Excel workbook", &["xlsx"])
        .blocking_save_file()
        .ok_or_else(|| "Save cancelled".to_string())?;

    let path = path.into_path().map_err(|e| e.to_string())?;
    std::fs::write(&path, contents).map_err(|e| e.to_string())?;
    Ok(())
}

fn normalize_arg(arg: &str) -> String {
    arg.trim().trim_matches('"').to_string()
}

fn main() {
    let paths: Vec<String> = std::env::args()
        .skip(1)
        .map(|s| normalize_arg(&s))
        .filter(|s| !s.is_empty() && !s.starts_with('-'))
        .filter(|p| Path::new(p).is_file())
        .collect();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .manage(LaunchState { paths })
        .invoke_handler(tauri::generate_handler![
            get_launch_paths,
            get_drop_launch_mode,
            save_excel_workbook
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
