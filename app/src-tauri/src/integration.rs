//! OS integration for "Open in Robo-H" — the VS Code-style shell command and
//! file-manager context menu. File associations themselves are declared in the
//! app bundle (`tauri.conf.json` fileAssociations + `Info.plist` for Finder
//! folders); this module installs the optional extras at runtime:
//!
//! - `roboh` CLI launcher (macOS / Linux)
//! - "Open in Robo-H" context menu entries (Windows registry; Linux Nautilus
//!   script + KDE service menu + MIME/desktop entries)
//!
//! Everything is per-user (no admin) and removable from Settings.

use serde::Serialize;
use std::path::{Path, PathBuf};

const CLI_MARKER: &str = "Robo-H CLI launcher";
const MENU_MARKER: &str = "Robo-H file manager integration";
const DESKTOP_MARKER: &str = "X-RoboH-Integration=true";

#[derive(Debug, Clone, Serialize)]
pub struct IntegrationStatus {
    pub platform: String,
    pub app_path: String,
    pub cli_path: String,
    pub cli_supported: bool,
    pub cli_installed: bool,
    pub cli_in_path: bool,
    pub context_menu_supported: bool,
    /// True on macOS: Finder "Open With" comes from the app bundle itself.
    pub context_menu_builtin: bool,
    pub context_menu_installed: bool,
}

/// POSIX single-quote escaping for shell scripts.
pub fn sh_quote(s: &str) -> String {
    format!("'{}'", s.replace('\'', "'\\''"))
}

/// Quote one argument for a freedesktop `.desktop` `Exec=` line.
pub fn desktop_quote(s: &str) -> String {
    format!(
        "\"{}\"",
        s.replace('\\', "\\\\")
            .replace('"', "\\\"")
            .replace('`', "\\`")
            .replace('$', "\\$")
    )
}

pub fn macos_cli_script(exe: &Path) -> String {
    if let Some(app) = macos_bundle_path(exe) {
        let q = sh_quote(&app.to_string_lossy());
        format!(
            "#!/bin/sh\n# {CLI_MARKER}\n# Open projects, .robot and .resource files in Robo-H.\nif [ \"$#\" -eq 0 ]; then\n  exec open -a {q}\nelse\n  exec open -a {q} \"$@\"\nfi\n"
        )
    } else {
        format!(
            "#!/bin/sh\n# {CLI_MARKER}\nexec {} \"$@\"\n",
            sh_quote(&exe.to_string_lossy())
        )
    }
}

#[cfg_attr(target_os = "macos", allow(dead_code))]
pub fn linux_cli_script(exe: &Path) -> String {
    format!(
        "#!/bin/sh\n# {CLI_MARKER}\nexec {} \"$@\"\n",
        sh_quote(&exe.to_string_lossy())
    )
}

/// `Some(.app bundle)` when `exe` lives at `Foo.app/Contents/MacOS/Foo`.
pub fn macos_bundle_path(exe: &Path) -> Option<PathBuf> {
    let macos_dir = exe.parent()?;
    if macos_dir.file_name()? != "MacOS" {
        return None;
    }
    let contents = macos_dir.parent()?;
    if contents.file_name()? != "Contents" {
        return None;
    }
    let bundle = contents.parent()?;
    if bundle.extension()? != "app" {
        return None;
    }
    Some(bundle.to_path_buf())
}

/// Re-register the app bundle with LaunchServices on every launch.
///
/// macOS caches each app's `Info.plist` document types. The built-in updater
/// replaces the `.app` in place, and that cache can keep the previous
/// version's declaration — so Finder's "Open With" menu won't list Robo-H for
/// `.robot` / `.resource` files until the bundle is registered again. Running
/// `lsregister -f <bundle>` here (≈15 ms) keeps Finder associations fresh
/// after in-place updates and app moves. Best-effort; never blocks launch.
pub fn refresh_bundle_registration(exe: &Path) {
    #[cfg(target_os = "macos")]
    {
        let Some(bundle) = macos_bundle_path(exe) else {
            return;
        };
        const LSREGISTER: &str = "/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister";
        let _ = std::process::Command::new(LSREGISTER)
            .arg("-f")
            .arg(&bundle)
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .status();
    }
    #[cfg(not(target_os = "macos"))]
    let _ = exe;
}

// ---- Windows registry entries (pure, testable on every platform) ----------

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RegValue {
    pub key: String,
    pub name: Option<String>,
    pub value: String,
}

pub fn windows_context_menu_values(exe: &str) -> Vec<RegValue> {
    let icon = format!("\"{exe}\",0");
    let mut out = Vec::new();
    for (key, arg) in [
        (r"Software\Classes\Directory\shell\RoboH", "\"%1\""),
        (r"Software\Classes\Directory\Background\shell\RoboH", "\"%V\""),
        (r"Software\Classes\SystemFileAssociations\.robot\shell\RoboH", "\"%1\""),
        (r"Software\Classes\SystemFileAssociations\.resource\shell\RoboH", "\"%1\""),
    ] {
        out.push(RegValue {
            key: key.to_string(),
            name: None,
            value: "Open in Robo-H".to_string(),
        });
        out.push(RegValue {
            key: key.to_string(),
            name: Some("Icon".to_string()),
            value: icon.clone(),
        });
        out.push(RegValue {
            key: format!("{key}\\command"),
            name: None,
            value: format!("\"{exe}\" {arg}"),
        });
    }
    out
}

pub fn windows_context_menu_keys() -> Vec<String> {
    windows_context_menu_values("x")
        .into_iter()
        .filter(|v| v.name.is_none() && !v.key.ends_with("\\command"))
        .map(|v| v.key)
        .collect()
}

pub fn windows_reg_add_args(v: &RegValue) -> Vec<String> {
    let mut args = vec!["add".to_string(), v.key.clone()];
    match &v.name {
        Some(name) => {
            args.push("/v".to_string());
            args.push(name.clone());
        }
        None => args.push("/ve".to_string()),
    }
    args.push("/d".to_string());
    args.push(v.value.clone());
    args.push("/f".to_string());
    args
}

pub fn linux_mime_xml() -> String {
    format!(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!-- {MENU_MARKER} -->\n<mime-info xmlns=\"http://www.freedesktop.org/standards/shared-mime-info\">\n  <mime-type type=\"text/x-robotframework-suite\">\n    <comment>Robot Framework test suite</comment>\n    <glob pattern=\"*.robot\"/>\n    <sub-class-of type=\"text/plain\"/>\n  </mime-type>\n  <mime-type type=\"text/x-robotframework-resource\">\n    <comment>Robot Framework resource file</comment>\n    <glob pattern=\"*.resource\"/>\n    <sub-class-of type=\"text/plain\"/>\n  </mime-type>\n</mime-info>\n"
    )
}

pub fn linux_desktop_entry(exe: &Path) -> String {
    format!(
        "[Desktop Entry]\nType=Application\nName=Robo-H\nComment=Robot Framework workspace\nExec={} %F\nTerminal=false\nCategories=Development;IDE;\nMimeType=text/x-robotframework-suite;text/x-robotframework-resource;inode/directory;\nStartupNotify=true\n{DESKTOP_MARKER}\n",
        desktop_quote(&exe.to_string_lossy())
    )
}

pub fn linux_nautilus_script(exe: &Path) -> String {
    format!(
        "#!/bin/sh\n# {MENU_MARKER}\n# Open the selected files/folders in Robo-H.\nif [ -n \"$NAUTILUS_SCRIPT_SELECTED_FILE_PATHS\" ]; then\n  printf '%s\\n' \"$NAUTILUS_SCRIPT_SELECTED_FILE_PATHS\" | while IFS= read -r p; do\n    [ -n \"$p\" ] && {} \"$p\" >/dev/null 2>&1\n  done\nfi\n",
        sh_quote(&exe.to_string_lossy())
    )
}

pub fn linux_kde_service_menu(exe: &Path) -> String {
    format!(
        "[Desktop Entry]\nType=Service\n{DESKTOP_MARKER}\nServiceTypes=KonqPopupMenu/Plugin\nMimeType=all/allfiles;inode/directory;\nActions=openInRoboH;\nX-KDE-Priority=TopLevel\n\n[Desktop Action openInRoboH]\nName=Open in Robo-H\nExec={} %F\n",
        desktop_quote(&exe.to_string_lossy())
    )
}

fn home_dir() -> Option<PathBuf> {
    #[cfg(target_os = "windows")]
    {
        std::env::var_os("USERPROFILE").map(PathBuf::from)
    }
    #[cfg(not(target_os = "windows"))]
    {
        std::env::var_os("HOME").map(PathBuf::from)
    }
}

fn file_has_marker(path: &Path, marker: &str) -> bool {
    std::fs::read_to_string(path)
        .map(|s| s.contains(marker))
        .unwrap_or(false)
}

fn path_in_env_dir(dir: &Path) -> bool {
    let Some(path) = std::env::var_os("PATH") else {
        return false;
    };
    let norm = |p: &Path| p.to_string_lossy().trim_end_matches(['/', '\\']).to_string();
    let want = norm(dir);
    std::env::split_paths(&path).any(|p| norm(&p) == want)
}

#[cfg(target_os = "macos")]
mod imp {
    use super::*;

    fn dir_writable(dir: &Path) -> bool {
        if !dir.is_dir() {
            return false;
        }
        let probe = dir.join(format!(".roboh-write-test-{}", std::process::id()));
        match std::fs::OpenOptions::new().write(true).create_new(true).open(&probe) {
            Ok(_) => {
                let _ = std::fs::remove_file(&probe);
                true
            }
            Err(_) => false,
        }
    }

    fn cli_path() -> PathBuf {
        for dir in ["/usr/local/bin", "/opt/homebrew/bin"] {
            let p = PathBuf::from(dir);
            if dir_writable(&p) {
                return p.join("roboh");
            }
        }
        home_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join(".local")
            .join("bin")
            .join("roboh")
    }

    pub fn status(exe: &Path) -> IntegrationStatus {
        let cli = cli_path();
        let cli_installed = file_has_marker(&cli, CLI_MARKER);
        IntegrationStatus {
            platform: "macos".into(),
            app_path: exe.to_string_lossy().into_owned(),
            cli_path: cli.to_string_lossy().into_owned(),
            cli_supported: true,
            cli_installed,
            cli_in_path: cli.parent().map(path_in_env_dir).unwrap_or(false),
            context_menu_supported: false,
            context_menu_builtin: true,
            context_menu_installed: true,
        }
    }

    pub fn install_cli(exe: &Path) -> Result<(), String> {
        let path = cli_path();
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| format!("cannot create {}: {e}", parent.display()))?;
        }
        if path.exists() && !file_has_marker(&path, CLI_MARKER) {
            return Err(format!(
                "{} already exists and is not a Robo-H launcher — remove it first",
                path.display()
            ));
        }
        std::fs::write(&path, macos_cli_script(exe)).map_err(|e| format!("cannot write {}: {e}", path.display()))?;
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o755))
            .map_err(|e| format!("cannot chmod {}: {e}", path.display()))?;
        Ok(())
    }

    pub fn uninstall_cli() -> Result<(), String> {
        let path = cli_path();
        if path.exists() {
            if !file_has_marker(&path, CLI_MARKER) {
                return Err(format!("{} is not a Robo-H launcher — left untouched", path.display()));
            }
            std::fs::remove_file(&path).map_err(|e| format!("cannot remove {}: {e}", path.display()))?;
        }
        Ok(())
    }

    pub fn install_context_menu(_exe: &Path) -> Result<(), String> {
        // Finder "Open With → Robo-H" is provided by CFBundleDocumentTypes in
        // Info.plist (project folders, .robot, .resource). Nothing to install.
        Ok(())
    }

    pub fn uninstall_context_menu() -> Result<(), String> {
        Ok(())
    }
}

#[cfg(target_os = "windows")]
mod imp {
    use super::*;
    use std::process::Command;

    fn run_reg(args: &[String]) -> Result<(), String> {
        let out = Command::new("reg.exe")
            .args(args)
            .output()
            .map_err(|e| format!("cannot run reg.exe: {e}"))?;
        if out.status.success() {
            Ok(())
        } else {
            let msg = String::from_utf8_lossy(&out.stderr).trim().to_string();
            Err(if msg.is_empty() { format!("reg.exe failed ({})", out.status) } else { msg })
        }
    }

    fn query_key(key: &str) -> bool {
        Command::new("reg.exe")
            .args(["query", key, "/ve"])
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false)
    }

    pub fn status(exe: &Path) -> IntegrationStatus {
        let exe_s = exe.to_string_lossy().into_owned();
        IntegrationStatus {
            platform: "windows".into(),
            app_path: exe_s.clone(),
            cli_path: String::new(),
            cli_supported: false,
            cli_installed: false,
            cli_in_path: false,
            context_menu_supported: true,
            context_menu_builtin: false,
            context_menu_installed: query_key(r"Software\Classes\Directory\shell\RoboH"),
        }
    }

    pub fn install_cli(_exe: &Path) -> Result<(), String> {
        Err("The roboh command is not available on Windows — use the file manager context menu.".into())
    }

    pub fn uninstall_cli() -> Result<(), String> {
        Ok(())
    }

    pub fn install_context_menu(exe: &Path) -> Result<(), String> {
        let exe_s = exe.to_string_lossy();
        for v in windows_context_menu_values(&exe_s) {
            run_reg(&windows_reg_add_args(&v))?;
        }
        Ok(())
    }

    pub fn uninstall_context_menu() -> Result<(), String> {
        for key in windows_context_menu_keys() {
            // The parent keys below are still removed if a value is missing.
            let sub = format!(r"HKCU\{key}\command");
            let _ = run_reg(&["delete".into(), sub, "/f".into()]);
            let _ = run_reg(&["delete".into(), format!(r"HKCU\{key}"), "/f".into()]);
        }
        Ok(())
    }
}

#[cfg(all(unix, not(target_os = "macos")))]
mod imp {
    use super::*;
    use std::process::Command;

    fn data_dir() -> PathBuf {
        home_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join(".local")
            .join("share")
    }

    fn cli_path() -> PathBuf {
        home_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join(".local")
            .join("bin")
            .join("roboh")
    }

    fn desktop_path() -> PathBuf {
        data_dir().join("applications").join("roboh.desktop")
    }
    fn mime_path() -> PathBuf {
        data_dir().join("mime").join("packages").join("roboh.xml")
    }
    fn nautilus_path() -> PathBuf {
        data_dir()
            .join("nautilus")
            .join("scripts")
            .join("Open in Robo-H")
    }
    fn kde_path() -> PathBuf {
        data_dir().join("kio").join("servicemenus").join("roboh.desktop")
    }

    fn write_with_dir(path: &Path, body: &str, exec: bool) -> Result<(), String> {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| format!("cannot create {}: {e}", parent.display()))?;
        }
        std::fs::write(path, body).map_err(|e| format!("cannot write {}: {e}", path.display()))?;
        if exec {
            use std::os::unix::fs::PermissionsExt;
            std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o755))
                .map_err(|e| format!("cannot chmod {}: {e}", path.display()))?;
        }
        Ok(())
    }

    fn refresh_caches() {
        let _ = Command::new("update-mime-database")
            .arg(data_dir().join("mime"))
            .status();
        let _ = Command::new("update-desktop-database")
            .arg(data_dir().join("applications"))
            .status();
    }

    pub fn status(exe: &Path) -> IntegrationStatus {
        let cli = cli_path();
        let installed = file_has_marker(&desktop_path(), DESKTOP_MARKER)
            && file_has_marker(&nautilus_path(), MENU_MARKER);
        IntegrationStatus {
            platform: "linux".into(),
            app_path: exe.to_string_lossy().into_owned(),
            cli_path: cli.to_string_lossy().into_owned(),
            cli_supported: true,
            cli_installed: file_has_marker(&cli, CLI_MARKER),
            cli_in_path: cli.parent().map(path_in_env_dir).unwrap_or(false),
            context_menu_supported: true,
            context_menu_builtin: false,
            context_menu_installed: installed,
        }
    }

    pub fn install_cli(exe: &Path) -> Result<(), String> {
        let path = cli_path();
        if path.exists() && !file_has_marker(&path, CLI_MARKER) {
            return Err(format!(
                "{} already exists and is not a Robo-H launcher — remove it first",
                path.display()
            ));
        }
        write_with_dir(&path, &linux_cli_script(exe), true)
    }

    pub fn uninstall_cli() -> Result<(), String> {
        let path = cli_path();
        if path.exists() {
            if !file_has_marker(&path, CLI_MARKER) {
                return Err(format!("{} is not a Robo-H launcher — left untouched", path.display()));
            }
            std::fs::remove_file(&path).map_err(|e| format!("cannot remove {}: {e}", path.display()))?;
        }
        Ok(())
    }

    pub fn install_context_menu(exe: &Path) -> Result<(), String> {
        write_with_dir(&mime_path(), &linux_mime_xml(), false)?;
        write_with_dir(&desktop_path(), &linux_desktop_entry(exe), false)?;
        write_with_dir(&nautilus_path(), &linux_nautilus_script(exe), true)?;
        write_with_dir(&kde_path(), &linux_kde_service_menu(exe), false)?;
        refresh_caches();
        Ok(())
    }

    pub fn uninstall_context_menu() -> Result<(), String> {
        for (path, marker) in [
            (desktop_path(), DESKTOP_MARKER),
            (mime_path(), MENU_MARKER),
            (nautilus_path(), MENU_MARKER),
            (kde_path(), DESKTOP_MARKER),
        ] {
            if path.exists() && file_has_marker(&path, marker) {
                let _ = std::fs::remove_file(&path);
            }
        }
        refresh_caches();
        Ok(())
    }
}

#[tauri::command]
pub fn integration_status() -> Result<IntegrationStatus, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    Ok(imp::status(&exe))
}

#[tauri::command]
pub fn integration_install_cli() -> Result<IntegrationStatus, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    imp::install_cli(&exe)?;
    Ok(imp::status(&exe))
}

#[tauri::command]
pub fn integration_uninstall_cli() -> Result<IntegrationStatus, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    imp::uninstall_cli()?;
    Ok(imp::status(&exe))
}

#[tauri::command]
pub fn integration_install_context_menu() -> Result<IntegrationStatus, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    imp::install_context_menu(&exe)?;
    Ok(imp::status(&exe))
}

#[tauri::command]
pub fn integration_uninstall_context_menu() -> Result<IntegrationStatus, String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    imp::uninstall_context_menu()?;
    Ok(imp::status(&exe))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shell_quote_handles_spaces_and_quotes() {
        assert_eq!(sh_quote("/Users/me/My App"), "'/Users/me/My App'");
        assert_eq!(sh_quote("it's"), "'it'\\''s'");
    }

    #[test]
    fn mac_bundle_detection() {
        let exe = Path::new("/Applications/Robo-H.app/Contents/MacOS/Robo-H");
        assert_eq!(macos_bundle_path(exe), Some(PathBuf::from("/Applications/Robo-H.app")));
        assert_eq!(macos_bundle_path(Path::new("/tmp/dev/easyrf-app")), None);
    }

    #[test]
    fn mac_cli_script_prefers_open_a_for_bundles() {
        let bundle = Path::new("/Applications/Robo-H.app/Contents/MacOS/Robo-H");
        let script = macos_cli_script(bundle);
        assert!(script.contains("open -a '/Applications/Robo-H.app'"), "got: {script}");
        assert!(script.contains(CLI_MARKER));
        let dev = macos_cli_script(Path::new("/tmp/dev/easyrf-app"));
        assert!(dev.contains("exec '/tmp/dev/easyrf-app' \"$@\""), "got: {dev}");
    }

    #[test]
    fn windows_entries_cover_folders_and_robot_files() {
        let vals = windows_context_menu_values(r"C:\Program Files\Robo-H\Robo-H.exe");
        let keys: Vec<&str> = vals.iter().map(|v| v.key.as_str()).collect();
        assert!(keys.contains(&r"Software\Classes\Directory\shell\RoboH"));
        assert!(keys.contains(&r"Software\Classes\Directory\Background\shell\RoboH"));
        assert!(keys.contains(&r"Software\Classes\SystemFileAssociations\.robot\shell\RoboH"));
        assert!(keys.contains(&r"Software\Classes\SystemFileAssociations\.resource\shell\RoboH"));
        let cmd = vals
            .iter()
            .find(|v| v.key.ends_with(r"Directory\shell\RoboH\command"))
            .unwrap();
        assert_eq!(cmd.value, r#""C:\Program Files\Robo-H\Robo-H.exe" "%1""#);
        let bg = vals
            .iter()
            .find(|v| v.key.ends_with(r"Directory\Background\shell\RoboH\command"))
            .unwrap();
        assert_eq!(bg.value, r#""C:\Program Files\Robo-H\Robo-H.exe" "%V""#);
        // command subkeys are not treated as top-level keys for deletion
        assert_eq!(windows_context_menu_keys().len(), 4);
    }

    #[test]
    fn reg_add_args_use_default_or_named_value() {
        let def = windows_reg_add_args(&RegValue {
            key: "K".into(),
            name: None,
            value: "V".into(),
        });
        assert_eq!(def, vec!["add", "K", "/ve", "/d", "V", "/f"]);
        let named = windows_reg_add_args(&RegValue {
            key: "K".into(),
            name: Some("Icon".into()),
            value: "I".into(),
        });
        assert_eq!(named, vec!["add", "K", "/v", "Icon", "/d", "I", "/f"]);
    }

    #[test]
    fn linux_desktop_files_cover_mime_types_and_menus() {
        let exe = Path::new("/opt/Robo H/roboh");
        let desktop = linux_desktop_entry(exe);
        assert!(desktop.contains("Exec=\"/opt/Robo H/roboh\" %F"));
        assert!(desktop.contains("MimeType=text/x-robotframework-suite;text/x-robotframework-resource;inode/directory;"));
        assert!(desktop.contains(DESKTOP_MARKER));
        let xml = linux_mime_xml();
        assert!(xml.contains("*.robot") && xml.contains("*.resource"));
        let nautilus = linux_nautilus_script(exe);
        assert!(nautilus.contains("NAUTILUS_SCRIPT_SELECTED_FILE_PATHS"));
        assert!(nautilus.contains("'/opt/Robo H/roboh'"));
        let kde = linux_kde_service_menu(exe);
        assert!(kde.contains("Actions=openInRoboH;"));
        assert!(kde.contains("Exec=\"/opt/Robo H/roboh\" %F"));
    }
}
