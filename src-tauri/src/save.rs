use std::{
    collections::BTreeMap,
    fs, io,
    path::Path,
    time::{SystemTime, UNIX_EPOCH},
};

use serde::{Deserialize, Serialize};

use crate::game::{Galaxy, Mistakes};

#[derive(Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct PerGalaxy<T> {
    mult: T,
    add: T,
}

#[derive(Debug, PartialEq, Serialize, Deserialize)]
pub struct Record {
    stars: u32,
    score: u32,
}

#[derive(Debug, PartialEq, Serialize, Deserialize)]
pub struct Profile {
    id: String,
    name: String,
    avatar: u32,
    ship: u32,
    galaxy: Galaxy,
    records: PerGalaxy<BTreeMap<u32, Record>>,
    /// Absent from the saves of the browser prototype.
    #[serde(default)]
    mistakes: PerGalaxy<Mistakes>,
    /// Absent from the saves of version 0.1.0.
    #[serde(default, rename = "showTable")]
    show_table: bool,
    #[serde(default = "aided_by_default")]
    aided: bool,
    /// Favourite kind of hint, empty when the game chooses.
    #[serde(default)]
    help: PerGalaxy<String>,
}

fn aided_by_default() -> bool {
    true
}

pub fn load(path: &Path) -> io::Result<Vec<Profile>> {
    let raw = match fs::read(path) {
        Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(vec![]),
        other => other?,
    };
    if let Ok(profiles) = serde_json::from_slice(&raw) {
        return Ok(profiles);
    }
    // Keep an unreadable save aside instead of overwriting a child's progress.
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_secs());
    fs::rename(
        path,
        path.with_file_name(format!("profiles-unreadable-{now}.json")),
    )?;
    Ok(vec![])
}

pub fn store(path: &Path, profiles: &[Profile]) -> io::Result<()> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    // Write next to the save then swap, so a crash never leaves half a file.
    let draft = path.with_extension("json.tmp");
    fs::write(&draft, serde_json::to_vec_pretty(profiles)?)?;
    fs::rename(draft, path)
}

#[cfg(test)]
mod tests {
    use super::*;

    const BROWSER_SAVE: &str = r#"[{"id":"x","name":"Zoé","avatar":2,"galaxy":"add","ship":0,
        "records":{"mult":{},"add":{"2":{"stars":1,"score":280}}}}]"#;

    fn folder(name: &str) -> std::path::PathBuf {
        let dir =
            std::env::temp_dir().join(format!("tables-galactiques-{}-{name}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        dir
    }

    #[test]
    fn reads_a_browser_save_and_writes_it_back() {
        let dir = folder("roundtrip");
        let path = dir.join("profiles.json");
        assert!(load(&path).unwrap().is_empty());
        let profiles: Vec<Profile> = serde_json::from_str(BROWSER_SAVE).unwrap();
        store(&path, &profiles).unwrap();
        store(&path, &profiles).unwrap();
        assert_eq!(load(&path).unwrap(), profiles);
        assert!(
            fs::read_to_string(&path)
                .unwrap()
                .contains("\"showTable\": false")
        );
        assert!(profiles[0].aided);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn keeps_an_unreadable_save_aside() {
        let dir = folder("unreadable");
        fs::create_dir_all(&dir).unwrap();
        let path = dir.join("profiles.json");
        fs::write(&path, "{broken").unwrap();
        assert!(load(&path).unwrap().is_empty());
        let kept: Vec<_> = fs::read_dir(&dir)
            .unwrap()
            .map(|f| fs::read_to_string(f.unwrap().path()).unwrap())
            .collect();
        assert_eq!(kept, ["{broken"]);
        fs::remove_dir_all(dir).unwrap();
    }
}
