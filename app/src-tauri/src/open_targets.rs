//! "Open in Robo-H" launch handling.
//!
//! Paths can reach the app from several places: command-line args, a second
//! instance (clicking the Windows/Linux context-menu entry while Robo-H is
//! already running), or macOS `RunEvent::Opened` (Finder "Open With" / double
//! click). Everything funnels through [`deliver_paths`]:
//!
//! - A folder (project) opens as the workspace root.
//! - A file opens its nearest Robot Framework project root plus the file
//!   itself (markers: `robot.toml`, `robot.args`, `easyrf.toml`, `.git`),
//!   falling back to the file's parent folder.
//!
//! Startup targets are queued until the main window's frontend registers its
//! listener and calls [`take_launch_targets`]; live targets emit `open-target`
//! only after that handshake, so nothing is ever dropped or double-opened.

use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::{Emitter, Manager};

/// A folder or file to open in the workspace.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct OpenTarget {
    /// Absolute project root folder.
    pub root: String,
    /// Absolute file to open inside `root` (None = open the folder only).
    pub file: Option<String>,
}

#[derive(Default)]
struct Inner {
    ready: bool,
    pending: Vec<OpenTarget>,
}

#[derive(Default)]
pub struct LaunchState {
    inner: Mutex<Inner>,
}

const PROJECT_MARKERS: &[&str] = &["robot.toml", "robot.args", "easyrf.toml", ".git"];

/// Strip Apple's process serial number (`-psn_…`), flags and blanks, and
/// resolve relative arguments against `cwd`. Pure for tests.
pub fn paths_from_args(args: &[String], cwd: Option<&Path>) -> Vec<String> {
    let mut out = Vec::new();
    for raw in args {
        let s = raw.trim();
        if s.is_empty() || s == "--" || s.starts_with('-') {
            continue;
        }
        let p = PathBuf::from(s);
        let abs = if p.is_absolute() {
            p
        } else if let Some(cwd) = cwd {
            cwd.join(p)
        } else {
            p
        };
        out.push(abs.to_string_lossy().to_string());
    }
    out
}

/// Make a path absolute without resolving symlinks (keeps user-visible roots
/// stable and avoids Windows `\\?\` prefixes). Pure enough for tests.
fn absolute_path(path: &Path, cwd: Option<&Path>) -> PathBuf {
    if path.is_absolute() {
        path.to_path_buf()
    } else if let Some(cwd) = cwd {
        cwd.join(path)
    } else {
        std::env::current_dir()
            .map(|c| c.join(path))
            .unwrap_or_else(|_| path.to_path_buf())
    }
}

/// Nearest Robot Framework project root for a file: walk up looking for a
/// marker; fall back to the file's parent folder.
fn project_root_for_file(file: &Path) -> PathBuf {
    let mut cur = file.parent();
    while let Some(dir) = cur {
        if PROJECT_MARKERS.iter().any(|m| dir.join(m).exists()) {
            return dir.to_path_buf();
        }
        cur = dir.parent();
    }
    file.parent().unwrap_or(file).to_path_buf()
}

/// Resolve a user/OS supplied path into a workspace root plus optional file.
pub fn resolve_path(path: &str, cwd: Option<&Path>) -> Result<OpenTarget, String> {
    let trimmed = path.trim();
    if trimmed.is_empty() {
        return Err("empty path".into());
    }
    let raw = PathBuf::from(trimmed);
    let abs = absolute_path(&raw, cwd);
    let meta = std::fs::metadata(&abs).map_err(|e| format!("cannot open {}: {e}", abs.display()))?;
    if meta.is_dir() {
        return Ok(OpenTarget {
            root: abs.to_string_lossy().into_owned(),
            file: None,
        });
    }
    let root = project_root_for_file(&abs);
    Ok(OpenTarget {
        root: root.to_string_lossy().into_owned(),
        file: Some(abs.to_string_lossy().into_owned()),
    })
}

fn focus_main(app: &tauri::AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
    }
}

/// Resolve paths and either queue them (frontend not ready yet) or emit them
/// to the main window's `open-target` listener.
pub fn deliver_paths(app: &tauri::AppHandle, paths: &[String]) {
    let targets: Vec<OpenTarget> = paths
        .iter()
        .filter_map(|p| match resolve_path(p, None) {
            Ok(t) => Some(t),
            Err(_) => None,
        })
        .collect();
    if targets.is_empty() {
        return;
    }
    let ready = {
        let state = app.state::<LaunchState>();
        let mut inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
        if inner.ready {
            true
        } else {
            inner.pending.extend(targets.iter().cloned());
            false
        }
    };
    if ready {
        focus_main(app);
        let _ = app.emit_to("main", "open-target", &targets);
    }
}

/// Second-instance plugin callback: `argv` includes the executable at [0].
pub fn deliver_from_second_instance(app: &tauri::AppHandle, argv: &[String], cwd: &str) {
    let args = if argv.is_empty() { &[][..] } else { &argv[1..] };
    let paths = paths_from_args(args, Some(Path::new(cwd)));
    deliver_paths(app, &paths);
}

/// Startup args (`std::env::args().skip(1)`).
pub fn deliver_from_startup(app: &tauri::AppHandle, args: &[String]) {
    let paths = paths_from_args(args, None);
    deliver_paths(app, &paths);
}

/// Frontend handshake: register the listener first, then call this. Marks the
/// main window ready and returns startup targets queued before the handshake.
#[tauri::command]
pub fn take_launch_targets(
    window: tauri::Window,
    state: tauri::State<'_, LaunchState>,
) -> Vec<OpenTarget> {
    if window.label() != "main" {
        return Vec::new();
    }
    let mut inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    inner.ready = true;
    std::mem::take(&mut inner.pending)
}

#[tauri::command]
pub fn resolve_open_target(path: String) -> Result<OpenTarget, String> {
    resolve_path(&path, None)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tmp(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("easyrf-open-target-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn args_skip_flags_blanks_and_psn() {
        let cwd = Path::new("/work");
        let args = vec![
            "-psn_0_12345".to_string(),
            "  ".to_string(),
            "--flag".to_string(),
            "proj".to_string(),
            "/abs/Test.robot".to_string(),
            "--".to_string(),
            "Resources".to_string(),
        ];
        let got = paths_from_args(&args, Some(cwd));
        assert_eq!(got, vec!["/work/proj", "/abs/Test.robot", "/work/Resources"]);
    }

    #[test]
    fn folder_target_opens_itself_as_root() {
        let dir = tmp("folder");
        let t = resolve_path(dir.to_str().unwrap(), None).unwrap();
        assert_eq!(PathBuf::from(&t.root), dir);
        assert!(t.file.is_none());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn file_target_finds_nearest_project_marker() {
        let root = tmp("file");
        std::fs::write(root.join("robot.toml"), "[robot]\n").unwrap();
        let tests = root.join("Tests").join("Suite");
        std::fs::create_dir_all(&tests).unwrap();
        let file = tests.join("Login.robot");
        std::fs::write(&file, "*** Test Cases ***\n").unwrap();
        let t = resolve_path(file.to_str().unwrap(), None).unwrap();
        assert_eq!(PathBuf::from(&t.root), root);
        assert_eq!(t.file.as_deref(), Some(file.to_str().unwrap()));
        // A .resource in Resources resolves to the same root.
        let res_dir = root.join("Resources").join("Pages");
        std::fs::create_dir_all(&res_dir).unwrap();
        let res = res_dir.join("Login.resource");
        std::fs::write(&res, "*** Keywords ***\n").unwrap();
        let t2 = resolve_path(res.to_str().unwrap(), None).unwrap();
        assert_eq!(PathBuf::from(&t2.root), root);
        assert_eq!(t2.file.as_deref(), Some(res.to_str().unwrap()));
        let _ = std::fs::remove_dir_all(&root);
    }

    #[test]
    fn file_target_without_markers_falls_back_to_parent() {
        let dir = tmp("nomarker");
        let file = dir.join("Loose.robot");
        std::fs::write(&file, "*** Test Cases ***\n").unwrap();
        let t = resolve_path(file.to_str().unwrap(), None).unwrap();
        assert_eq!(PathBuf::from(&t.root), dir);
        assert_eq!(t.file.as_deref(), Some(file.to_str().unwrap()));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn relative_and_missing_paths() {
        let dir = tmp("relative");
        let file = dir.join("Rel.robot");
        std::fs::write(&file, "*** Test Cases ***\n").unwrap();
        let t = resolve_path("Rel.robot", Some(&dir)).unwrap();
        assert_eq!(PathBuf::from(&t.root), dir);
        assert!(resolve_path("no-such-file-xyz", Some(&dir)).is_err());
        assert!(resolve_path("   ", Some(&dir)).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn second_instance_skips_program_name() {
        let dir = tmp("second");
        let file = dir.join("A.robot");
        std::fs::write(&file, "*** Test Cases ***\n").unwrap();
        let argv = vec![
            "/Applications/Robo-H.app/Contents/MacOS/Robo-H".to_string(),
            "A.robot".to_string(),
        ];
        let got = paths_from_args(&argv[1..], Some(&dir));
        assert_eq!(got, vec![file.to_str().unwrap()]);
        let _ = std::fs::remove_dir_all(&dir);
    }
}
