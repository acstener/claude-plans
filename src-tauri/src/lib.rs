use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::{
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, Runtime,
};

#[derive(Debug, Serialize, Deserialize)]
pub struct PlanMeta {
    pub name: String,
    pub modified: String,
    pub timestamp: i64, // Unix timestamp for sorting/grouping
    pub size: u64,
}

fn get_plans_dir() -> PathBuf {
    dirs::home_dir()
        .expect("Could not find home directory")
        .join(".claude")
        .join("plans")
}

#[tauri::command]
fn list_plans() -> Result<Vec<PlanMeta>, String> {
    let plans_dir = get_plans_dir();

    if !plans_dir.exists() {
        return Ok(vec![]);
    }

    let mut plans: Vec<PlanMeta> = fs::read_dir(&plans_dir)
        .map_err(|e| e.to_string())?
        .filter_map(|entry| {
            let entry = entry.ok()?;
            let path = entry.path();

            if path.extension()?.to_str()? != "md" {
                return None;
            }

            let metadata = entry.metadata().ok()?;
            let modified = metadata.modified().ok()?;
            let datetime: chrono::DateTime<chrono::Local> = modified.into();

            Some(PlanMeta {
                name: path.file_stem()?.to_str()?.to_string(),
                modified: datetime.format("%b %d").to_string(),
                timestamp: datetime.timestamp(),
                size: metadata.len(),
            })
        })
        .collect();

    // Sort by modification time (newest first)
    plans.sort_by(|a, b| b.timestamp.cmp(&a.timestamp));

    Ok(plans)
}

#[tauri::command]
fn read_plan(name: String) -> Result<String, String> {
    let plans_dir = get_plans_dir();
    let file_path = plans_dir.join(format!("{}.md", name));

    fs::read_to_string(&file_path).map_err(|e| format!("Failed to read plan: {}", e))
}

fn setup_tray<R: Runtime>(app: &tauri::App<R>) -> Result<(), Box<dyn std::error::Error>> {
    let tray = TrayIconBuilder::new()
        .icon(app.default_window_icon().unwrap().clone())
        .icon_as_template(true)
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    if window.is_visible().unwrap_or(false) {
                        let _ = window.hide();
                    } else {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
            }
        })
        .build(app)?;

    // Keep reference
    app.manage(tray);

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![list_plans, read_plan])
        .setup(|app| {
            setup_tray(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
