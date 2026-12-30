mod game;
mod save;

use std::path::PathBuf;

use game::{Galaxy, Mistakes, Question};
use save::Profile;
use tauri::{AppHandle, Manager};

/// Far more than anyone can answer in one race.
const QUESTIONS_PER_RACE: usize = 200;

fn save_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    Ok(dir.join("profiles.json"))
}

#[tauri::command]
fn load_profiles(app: AppHandle) -> Result<Vec<Profile>, String> {
    save::load(&save_path(&app)?).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_profiles(app: AppHandle, profiles: Vec<Profile>) -> Result<(), String> {
    save::store(&save_path(&app)?, &profiles).map_err(|e| e.to_string())
}

#[tauri::command]
fn race_questions(galaxy: Galaxy, table: u32, holes: bool, mistakes: Mistakes) -> Vec<Question> {
    game::draw(galaxy, table, holes, &mistakes, QUESTIONS_PER_RACE)
}

pub fn run() {
    tauri::Builder::default()
        // Two copies running at once would overwrite each other's progress.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .invoke_handler(tauri::generate_handler![
            load_profiles,
            save_profiles,
            race_questions
        ])
        .run(tauri::generate_context!())
        .expect("error while running the application");
}
