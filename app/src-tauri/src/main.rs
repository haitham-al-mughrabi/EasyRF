use easyrf_core::{imports, layers, parser};
use base64::Engine as _;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

mod bridge;

#[derive(Debug, Serialize, Deserialize)]
struct TreeNode {
    path: String,
    name: String,
    is_dir: bool,
    children: Option<Vec<TreeNode>>,
}

fn build_tree(path: &Path, depth: usize) -> TreeNode {
    let name = path.file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_else(|| path.to_string_lossy().to_string());
    // Don't follow symlinked dirs (prevents infinite loops) and allow deep
    // project layouts — the old `depth < 6` cap made level 7+ appear empty.
    let is_symlink = std::fs::symlink_metadata(path).map(|m| m.file_type().is_symlink()).unwrap_or(false);
    let is_dir = !is_symlink && path.is_dir();
    let children = if is_dir && depth < 20 {
        let mut v = Vec::new();
        if let Ok(rd) = std::fs::read_dir(path) {
            let mut entries: Vec<_> = rd.filter_map(|e| e.ok()).collect();
            entries.sort_by_key(|e| e.file_name());
            for e in entries {
                let p = e.path();
                if let Some(n) = p.file_name().and_then(|s| s.to_str()) {
                    if n == "__pycache__" || n == ".git" || n == "node_modules" || n == "target" || n == ".DS_Store" {
                        continue;
                    }
                }
                v.push(build_tree(&p, depth + 1));
            }
        }
        Some(v)
    } else {
        None
    };
    TreeNode { path: path.to_string_lossy().to_string(), name, is_dir, children }
}

#[tauri::command]
fn list_tree(root: String) -> Result<TreeNode, String> {
    let p = PathBuf::from(&root);
    if !p.exists() {
        return Err(format!("not found: {root}"));
    }
    Ok(build_tree(&p, 0))
}

/// Read a file as UTF-8 text, mapping binary (non-UTF8) content to a
/// friendly message instead of the raw io error
/// ("stream did not contain valid UTF-8").
fn read_text_file(path: &str) -> Result<String, String> {
    std::fs::read_to_string(path).map_err(|e| {
        if e.kind() == std::io::ErrorKind::InvalidData {
            let size = std::fs::metadata(path).map(|m| m.len()).unwrap_or(0);
            format!("binary file ({} bytes) — can't open as text", size)
        } else {
            e.to_string()
        }
    })
}

/// Text reads above this are refused before paying for UTF-8/IPC.
/// KEEP IN SYNC with `LIMITS.backendMaxBytes` in `app/src/limits.ts`.
const MAX_TEXT_FILE_BYTES: u64 = 2 * 1024 * 1024;

#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
    // Guard against accidentally loading huge binaries into the editor.
    if let Ok(m) = std::fs::metadata(&path) {
        if m.len() > MAX_TEXT_FILE_BYTES {
            return Err(format!("file too large ({} bytes) to open in the viewer", m.len()));
        }
    }
    read_text_file(&path)
}

#[tauri::command]
fn read_file_base64(path: String) -> Result<String, String> {
    // Binary preview payloads (PDF-adjacent office files: docx/xlsx). Base64
    // over IPC, capped so a huge workbook can't blow up the webview.
    const CAP: u64 = 15 * 1024 * 1024;
    if let Ok(m) = std::fs::metadata(&path) {
        if m.len() > CAP {
            return Err(format!("file too large ({} bytes) to preview", m.len()));
        }
    }
    let bytes = std::fs::read(&path).map_err(|e| e.to_string())?;
    Ok(base64::engine::general_purpose::STANDARD.encode(&bytes))
}

#[tauri::command]
fn paths_exist(paths: Vec<String>) -> Vec<bool> {
    paths.iter().map(|p| PathBuf::from(p).exists()).collect()
}

/// Program + args to open a path with the OS default handler. Pure for tests.
fn open_program_args(path: &str) -> (String, Vec<String>) {
    #[cfg(target_os = "windows")]
    {
        // `start` is a cmd builtin; the empty title keeps quoted paths working.
        ("cmd".to_string(), vec!["/C".to_string(), "start".to_string(), String::new(), path.to_string()])
    }
    #[cfg(target_os = "macos")]
    {
        ("open".to_string(), vec![path.to_string()])
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        ("xdg-open".to_string(), vec![path.to_string()])
    }
}

/// Program + args to show a path in the file manager (selecting files where
/// the platform supports it). Pure for tests.
fn reveal_program_args(path: &str, is_dir: bool) -> (String, Vec<String>) {
    #[cfg(target_os = "windows")]
    {
        if is_dir {
            ("explorer".to_string(), vec![path.to_string()])
        } else {
            ("explorer".to_string(), vec!["/select,".to_string(), path.to_string()])
        }
    }
    #[cfg(target_os = "macos")]
    {
        if is_dir {
            ("open".to_string(), vec![path.to_string()])
        } else {
            ("open".to_string(), vec!["-R".to_string(), path.to_string()])
        }
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        // No ubiquitous select-file API: reveal files via their parent dir.
        if is_dir {
            ("xdg-open".to_string(), vec![path.to_string()])
        } else {
            let parent = Path::new(path)
                .parent()
                .map(|p| p.to_string_lossy().to_string())
                .filter(|s| !s.is_empty())
                .unwrap_or_else(|| ".".to_string());
            ("xdg-open".to_string(), vec![parent])
        }
    }
}

/// Short basename for user-facing messages (keeps toasts readable instead
/// of dumping the full absolute path).
fn display_basename(path: &str) -> String {
    Path::new(path)
        .file_name()
        .map(|s| s.to_string_lossy().to_string())
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| path.to_string())
}

/// Fallback editor when the OS has no default handler for a file type.
/// macOS `open <file>` exits 1 with kLSApplicationNotFoundErr for unknown
/// extensions (e.g. `.resource`/`.robot` with no associated app). `open -e`
/// forces TextEdit, which always exists. Directories never fall back —
/// `open <dir>` (Finder) always works. Pure for tests.
fn open_fallback_args(path: &str, is_dir: bool) -> Option<(String, Vec<String>)> {
    if is_dir {
        return None;
    }
    #[cfg(target_os = "windows")]
    {
        return Some(("notepad".to_string(), vec![path.to_string()]));
    }
    #[cfg(target_os = "macos")]
    {
        return Some(("open".to_string(), vec!["-e".to_string(), path.to_string()]));
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        return Some(("sensible-editor".to_string(), vec![path.to_string()]));
    }
}

/// Actionable message when no app can open a file (replaces the cryptic
/// `opened failed (exit 1): /abs/path` toast).
fn friendly_open_error(path: &str, exit_code: i32) -> String {
    let base = display_basename(path);
    let ext = Path::new(path)
        .extension()
        .and_then(|s| s.to_str())
        .map(|e| format!(".{e}"))
        .unwrap_or_default();
    if ext.is_empty() {
        format!("No app can open “{base}” (exit {exit_code}). Reveal it in the file manager or open it inside EasyRF.")
    } else {
        format!("No app is associated with “{ext}” files (“{base}”, exit {exit_code}) — opened with the system text editor when possible. Otherwise use Reveal in Finder / open it inside EasyRF.")
    }
}

async fn spawn_detached(prog: &str, args: &[String], what: &str, path: &str) -> Result<String, String> {
    let status = tokio::process::Command::new(prog)
        .args(args)
        .status()
        .await
        .map_err(|e| format!("{what} failed: {e}"))?;
    if status.success() {
        Ok(format!("{what}: {path}"))
    } else {
        Err(format!("{what} failed (exit {}): {path}", status.code().unwrap_or(-1)))
    }
}

/// http(s) URLs are opened with the OS default handler (browser). Pure guard.
/// Only plain URLs are allowed: no whitespace, quotes, or shell metachars
/// (notably `&`, which `cmd /C start` would interpret on Windows).
fn is_openable_url(path: &str) -> bool {
    let lower = path.to_ascii_lowercase();
    (lower.starts_with("http://") || lower.starts_with("https://"))
        && !path.chars().any(|c| c.is_whitespace() || "\"'`&|<>^$;\\".contains(c))
}

/// Download a remote audio file (Quran recitation) into the temp dir with
/// curl retries + resume, returning the local path for stall-free local
/// playback. Stable filename per URL, so replays hit the cache instead of
/// re-downloading. Same URL guard as open_path (no shell metachars).
#[tauri::command]
async fn download_audio(url: String) -> Result<String, String> {
    if !is_openable_url(&url) {
        return Err("refused url".to_string());
    }
    // FNV-1a 64-bit hash for a stable, filesystem-safe cache name.
    let mut h: u64 = 0xcbf29ce484222325;
    for b in url.bytes() {
        h = h.wrapping_mul(0x100000001b3) ^ b as u64;
    }
    let dest = std::env::temp_dir().join(format!("easyrf-quran-{h:016x}.mp3"));
    if let Ok(m) = dest.metadata() {
        if m.len() > 1024 {
            return Ok(dest.to_string_lossy().to_string());
        }
    }
    let status = tokio::process::Command::new("curl")
        .arg("-sS")
        .arg("-L")
        .arg("--retry")
        .arg("4")
        .arg("--retry-all-errors")
        .arg("--retry-delay")
        .arg("2")
        .arg("-C")
        .arg("-")
        .arg("-m")
        .arg("300")
        .arg("-o")
        .arg(&dest)
        .arg(&url)
        .status()
        .await
        .map_err(|e| format!("could not start curl (is it installed?): {e}"))?;
    if !status.success() {
        return Err(format!("download failed (exit {})", status.code().unwrap_or(-1)));
    }
    Ok(dest.to_string_lossy().to_string())
}

/// Open a file or folder with the OS default handler (replaces the shell
/// plugin's `open`, whose default scope rejects plain file paths).
/// http(s) URLs open in the default browser (e.g. remote audio).
/// Files with no associated app (notably `.resource`/`.robot` on macOS,
/// where `open` exits 1 with kLSApplicationNotFoundErr) fall back to the
/// system text editor instead of surfacing `opened failed (exit 1): …`.
#[tauri::command]
async fn open_path(path: String) -> Result<String, String> {
    if is_openable_url(&path) {
        let (prog, args) = open_program_args(&path);
        return spawn_detached(&prog, &args, "opened", &path).await;
    }
    let pb = PathBuf::from(&path);
    if !pb.exists() {
        return Err(format!("not found: {}", display_basename(&path)));
    }
    let is_dir = pb.is_dir();
    let (prog, args) = open_program_args(&path);
    let status = tokio::process::Command::new(&prog)
        .args(&args)
        .status()
        .await
        .map_err(|e| format!("could not launch opener: {e}"))?;
    if status.success() {
        return Ok(format!("opened: {path}"));
    }
    let code = status.code().unwrap_or(-1);
    if !is_dir {
        if let Some((fprog, fargs)) = open_fallback_args(&path, false) {
            if let Ok(fstatus) = tokio::process::Command::new(&fprog).args(&fargs).status().await {
                if fstatus.success() {
                    return Ok(format!("opened with text editor: {}", display_basename(&path)));
                }
            }
        }
    }
    Err(friendly_open_error(&path, code))
}

/// Add the owner/group/other execute bits to a file (shell scripts).
/// Unix: ORs 0o111 into the existing mode (never clears bits). Other
/// platforms: no-op success (no execute-bit concept).
#[tauri::command]
fn make_executable(path: String) -> Result<String, String> {
    let p = PathBuf::from(&path);
    if !p.exists() {
        return Err(format!("not found: {path}"));
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let m = std::fs::metadata(&p).map_err(|e| e.to_string())?;
        let mut perms = m.permissions();
        perms.set_mode(perms.mode() | 0o111);
        std::fs::set_permissions(&p, perms).map_err(|e| e.to_string())?;
    }
    Ok(format!("executable: {path}"))
}

/// Show a file or folder in the system file manager (selects the file on
/// macOS/Windows). Replaces the shell plugin's `open` for reveal actions.
#[tauri::command]
async fn reveal_in_manager(path: String) -> Result<String, String> {
    let p = PathBuf::from(&path);
    if !p.exists() {
        return Err(format!("not found: {path}"));
    }
    let (prog, args) = reveal_program_args(&path, p.is_dir());
    spawn_detached(&prog, &args, "revealed", &path).await
}

#[derive(Serialize)]
struct FileInfo {
    path: String,
    name: String,
    /// Lowercase extension without the dot ("" when none).
    extension: String,
    is_dir: bool,
    size: u64,
    /// Seconds since the Unix epoch (None when the platform won't say).
    modified: Option<i64>,
    created: Option<i64>,
}

fn sys_secs(t: std::io::Result<std::time::SystemTime>) -> Option<i64> {
    t.ok()?
        .duration_since(std::time::UNIX_EPOCH)
        .ok()
        .map(|d| d.as_secs() as i64)
}

/// One entry of a flat directory listing (see `list_dir`).
#[derive(Serialize)]
struct DirListEntry {
    name: String,
    path: String,
    is_dir: bool,
    /// File size in bytes (0 for directories).
    size: u64,
    /// Seconds since the Unix epoch (None when the platform won't say).
    modified: Option<i64>,
    /// Direct child count for directories (0 for files).
    child_count: usize,
    /// Up to 6 direct subdirectory names (sorted), for directories.
    subfolders: Vec<String>,
}

/// Flat one-level directory listing for the folder manager view: dirs
/// first, then files, each group sorted case-insensitively by name.
/// Dotfiles are included (they are real project files); `.DS_Store`
/// noise is skipped.
#[tauri::command]
fn list_dir(path: String) -> Result<Vec<DirListEntry>, String> {
    let dir = PathBuf::from(&path);
    if !dir.is_dir() {
        return Err(format!("not a directory: {path}"));
    }
    let mut out = Vec::new();
    let rd = std::fs::read_dir(&dir).map_err(|e| e.to_string())?;
    for e in rd {
        let e = e.map_err(|e| e.to_string())?;
        let p = e.path();
        let name = p
            .file_name()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_default();
        if name == ".DS_Store" {
            continue;
        }
        let m = std::fs::symlink_metadata(&p).ok();
        let is_dir = p.is_dir();
        // One shallow peek per directory so rows can show "N items" plus
        // the first subfolders without follow-up IPC. Capped and failure-
        // tolerant: huge/unreadable dirs just report less.
        let (child_count, subfolders) = if is_dir {
            match std::fs::read_dir(&p) {
                Ok(rd) => {
                    let mut names: Vec<String> = Vec::new();
                    let mut count = 0usize;
                    for e in rd.flatten() {
                        let nm = e.file_name().to_string_lossy().to_string();
                        if nm == ".DS_Store" {
                            continue;
                        }
                        count += 1;
                        if names.len() < 6 && e.path().is_dir() {
                            names.push(nm);
                        }
                    }
                    names.sort_by_key(|n| n.to_lowercase());
                    (count, names)
                }
                Err(_) => (0, Vec::new()),
            }
        } else {
            (0, Vec::new())
        };
        out.push(DirListEntry {
            path: p.to_string_lossy().to_string(),
            name,
            is_dir,
            size: if is_dir { 0 } else { m.as_ref().map(|m| m.len()).unwrap_or(0) },
            modified: m.as_ref().and_then(|m| sys_secs(m.modified())),
            child_count,
            subfolders,
        });
    }
    out.sort_by(|a, b| {
        b.is_dir
            .cmp(&a.is_dir)
            .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    Ok(out)
}

/// Filesystem metadata for the details viewer: works for text and binary
/// files alike (unlike the text readers, which refuse non-UTF8 content).
#[tauri::command]
fn file_info(path: String) -> Result<FileInfo, String> {
    let p = PathBuf::from(&path);
    let m = std::fs::metadata(&p).map_err(|e| e.to_string())?;
    let name = p
        .file_name()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| path.clone());
    let extension = p
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_lowercase();
    Ok(FileInfo {
        path,
        name,
        extension,
        is_dir: m.is_dir(),
        size: m.len(),
        modified: sys_secs(m.modified()),
        created: sys_secs(m.created()),
    })
}

#[derive(Serialize, Debug)]
struct OpenedFile {
    content: String,
    /// Some(size) when the file is binary (non-UTF8): content is empty and
    /// the IDE shows a placeholder instead of an error toast.
    #[serde(default)]
    binary: Option<u64>,
    diagnostics: Vec<Diag>,
    keywords: Vec<ParsedKw>,
    imports: Vec<ParsedImport>,
    tests: Vec<TestListEntry>,
}

/// Single-round-trip file open: one disk read, then parse/validate in memory.
/// `project_root` is the IDE's opened project (if any); it lets root-relative
/// imports resolve even in projects without marker files.
#[tauri::command]
fn open_file_full(path: String, project_root: Option<String>) -> Result<OpenedFile, String> {
    if let Ok(m) = std::fs::metadata(&path) {
        if m.len() > MAX_TEXT_FILE_BYTES {
            return Err(format!("file too large ({} bytes) to open in the viewer", m.len()));
        }
    }
    // Binary files (e.g. generated test fixtures) open to a placeholder:
    // report the size, keep content empty, never error the toast path.
    let content = match std::fs::read_to_string(&path) {
        Ok(c) => c,
        Err(e) if e.kind() == std::io::ErrorKind::InvalidData => {
            let size = std::fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
            return Ok(OpenedFile {
                content: String::new(),
                binary: Some(size),
                diagnostics: Vec::new(),
                keywords: Vec::new(),
                imports: Vec::new(),
                tests: Vec::new(),
            });
        }
        Err(e) => return Err(e.to_string()),
    };
    let root_opt = project_root
        .as_deref()
        .filter(|s| !s.trim().is_empty())
        .map(Path::new);
    let is_py = path.ends_with(".py");
    let is_rf = path.ends_with(".resource") || path.ends_with(".robot");
    let diagnostics = if is_rf { validate_content(&path, &content, root_opt) } else { Vec::new() };
    let (keywords, imports) = if is_py {
        let syms = parser::parse_py_symbols(&content);
        (
            syms.keywords.into_iter().map(|k| ParsedKw {
                name: k.name, doc_type: Some("Library-Keyword".into()),
                line: k.line, args: k.args, doc: k.doc,
            }).collect(),
            Vec::new(),
        )
    } else if is_rf {
        (
            parser::parse_keywords(&content).into_iter().map(|k| ParsedKw {
                name: k.name, doc_type: k.doc_type, line: k.line, args: k.args, doc: k.doc,
            }).collect(),
            parser::parse_imports(&content).into_iter().map(|i| ParsedImport {
                kind: match i.kind { parser::ImportKind::Resource => "Resource".into(), parser::ImportKind::Library => "Library".into(), parser::ImportKind::Variables => "Variables".into() },
                path: i.path, line: i.line,
            }).collect(),
        )
    } else {
        (Vec::new(), Vec::new())
    };
    let tests = if path.ends_with(".robot") {
        parser::parse_tests(&content).into_iter().map(|t| TestListEntry { name: t.name, line: t.line, tags: t.tags.into_iter().take(10).collect() }).collect()
    } else {
        Vec::new()
    };
    Ok(OpenedFile { content, binary: None, diagnostics, keywords, imports, tests })
}

#[tauri::command]
fn write_file(path: String, content: String) -> Result<(), String> {
    let normalized = content.replace("\r\n", "\n");
    std::fs::write(&path, normalized).map_err(|e| e.to_string())
}

#[derive(Serialize)]
struct ParsedFile {
    keywords: Vec<ParsedKw>,
    imports: Vec<ParsedImport>,
}
#[derive(Serialize, Debug)]
struct ParsedKw {
    name: String,
    #[serde(rename = "docType")]
    doc_type: Option<String>,
    line: usize,
    args: Vec<String>,
    #[serde(default)]
    doc: String,
}
#[derive(Serialize, Debug)]
struct ParsedImport {
    kind: String,
    path: String,
    line: usize,
}

#[tauri::command]
fn parse_file(path: String) -> Result<ParsedFile, String> {
    let content = read_text_file(&path)?;
    if path.ends_with(".py") {
        // Library/variables files: outline + hover from the symbol scan.
        let syms = parser::parse_py_symbols(&content);
        return Ok(ParsedFile {
            keywords: syms.keywords.into_iter().map(|k| ParsedKw {
                name: k.name,
                doc_type: Some("Library-Keyword".into()),
                line: k.line,
                args: k.args,
                doc: k.doc,
            }).collect(),
            imports: Vec::new(),
        });
    }
    Ok(ParsedFile {
        keywords: parser::parse_keywords(&content).into_iter().map(|k| ParsedKw { name: k.name, doc_type: k.doc_type, line: k.line, args: k.args, doc: k.doc }).collect(),
        imports: parser::parse_imports(&content).into_iter().map(|i| ParsedImport {
            kind: match i.kind { parser::ImportKind::Resource => "Resource".into(), parser::ImportKind::Library => "Library".into(), parser::ImportKind::Variables => "Variables".into() },
            path: i.path,
            line: i.line,
        }).collect(),
    })
}

#[tauri::command]
fn validate_layer(file: String, project_root: Option<String>) -> Result<Vec<Diag>, String> {
    let content = read_text_file(&file)?;
    let root_opt = project_root
        .as_deref()
        .filter(|s| !s.trim().is_empty())
        .map(Path::new);
    Ok(validate_content(&file, &content, root_opt))
}

#[derive(Debug, Serialize)]
struct FileDiags {
    file: String,
    diagnostics: Vec<Diag>,
}

/// Project-wide health check: layer violations + missing import targets in
/// every `.robot`/`.resource` file (current-file diagnostics miss unopened
/// files). Returns only files that have issues, sorted by path.
#[tauri::command]
fn validate_project(project_root: String) -> Result<Vec<FileDiags>, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let mut files = Vec::new();
    collect_index_files(&root, &root, &mut files, 2000);
    let mut out = Vec::new();
    for f in files {
        let ext = f.extension().and_then(|s| s.to_str()).unwrap_or("");
        if ext != "resource" && ext != "robot" {
            continue;
        }
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        let diags = validate_content(&f.to_string_lossy(), &content, Some(&root));
        if !diags.is_empty() {
            out.push(FileDiags {
                file: f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/"),
                diagnostics: diags,
            });
        }
    }
    out.sort_by(|a, b| a.file.cmp(&b.file));
    Ok(out)
}

fn resolve_import_stmt(source: &str, hint: Option<&str>) -> Result<(String, String), String> {
    // source may be absolute; rebase to root-rel using project-root heuristic:
    // prefer the EasyRF marker (robot.toml/easyrf.toml), fall back to the
    // broader RF marker (.git/robot.args) so plain checkouts still resolve.
    // `to_root_import` additionally salvages POM/Libraries/... anchors when
    // no marker is found (absolute drag from outside the project).
    let p = PathBuf::from(source);
    let root = find_project_root(&p)
        .or_else(|| find_rf_project_root(&p))
        .unwrap_or_else(|| PathBuf::from("."));
    let rel = imports::to_root_import(&root.to_string_lossy(), &source.replace('\\', "/"));
    if rel.trim().is_empty() {
        return Err("could not resolve import: empty path".to_string());
    }
    // Absolute path that survived anchoring (outside any project layout):
    // refuse to emit a broken absolute import instead of silently writing it.
    let looks_absolute =
        rel.starts_with('/') || (rel.len() > 2 && rel.chars().nth(1) == Some(':'));
    if looks_absolute {
        return Err(format!("source is outside the project, cannot make root-relative: {source}"));
    }
    let kind = imports::import_kind_for_source(&rel, hint);
    let kind_s = match kind {
        parser::ImportKind::Resource => "Resource",
        parser::ImportKind::Library => "Library",
        parser::ImportKind::Variables => "Variables",
    }
    .to_string();
    let stmt = imports::import_statement(&kind, &rel);
    Ok((kind_s, stmt))
}

#[tauri::command]
fn resolve_import(source: String, hint: Option<String>) -> Result<serde_json::Value, String> {
    let (kind_s, stmt) = resolve_import_stmt(&source, hint.as_deref())?;
    Ok(serde_json::json!({ "kind": kind_s, "statement": stmt }))
}

#[derive(Serialize)]
struct PreparedInsert {
    statement: String,
    #[serde(rename = "alreadyImported")]
    already_imported: bool,
    content: String,
}

/// Memory-only drag-drop helper: compute the import for `source`, add it to
/// `content` only when missing, and append `line_text`. Nothing is written to
/// disk — the caller owns saving (avoids clobbering the editor buffer).
#[tauri::command]
fn prepare_insert(content: String, source: String, hint: Option<String>, line_text: String) -> Result<PreparedInsert, String> {
    let (_kind, stmt) = resolve_import_stmt(&source, hint.as_deref())?;
    let stmt_path = imports::stmt_path_of(&stmt);
    let already_imported = imports::has_import(&content, &stmt_path);
    let mut next = if already_imported {
        content
    } else {
        imports::ensure_import(&content, &stmt)
    };
    if !next.ends_with('\n') {
        next.push('\n');
    }
    next.push_str(&line_text);
    if !line_text.ends_with('\n') {
        next.push('\n');
    }
    Ok(PreparedInsert { statement: stmt, already_imported, content: next })
}

#[tauri::command]
fn create_dir(path: String) -> Result<(), String> {
    std::fs::create_dir_all(&path).map_err(|e| e.to_string())
}

fn file_stub(kind: &str, name: &str) -> String {
    match kind {
        "page" => format!(
            "*** Settings ***\nResource    POM/Keywords/UI/Generic/Clickables.resource\nVariables   POM/Locators/Shared/Login.py\n\n\n*** Keywords ***\n{name}\n    [Documentation]    Name: {name}\n    ...    Type: [Single-Action-Keyword]\n    Generic Click Element\n    ...    element_locator=${{LOCATOR}}\n"
        ),
        "module" => format!(
            "*** Settings ***\nResource    POM/Keywords/UI/Pages/Shared/Login.resource\n\n\n*** Keywords ***\n{name}\n    [Documentation]\n    ...    Name: {name}\n    ...    Module: Module\n    ...    Type: [Module-Keyword]\n    # compose Page keywords here\n"
        ),
        "calls" => format!(
            "*** Settings ***\nLibrary    Libraries/Keywords/RobotRequestsManager.py\nResource   Resources/Configurations/RootURLs.resource\nResource   Resources/Configurations/Execution.resource\n\n\n*** Keywords ***\n{name}\n    [Documentation]    Name: {name}\n    ...    Type: [Single-Action Keyword]\n    Send API Request    alias=${{ALIAS}}\n    ...    method=GET\n    ...    endpoint=${{ENDPOINT}}\n"
        ),
        "actions" => format!(
            "*** Settings ***\nLibrary      Collections\nResource     POM/Keywords/API/Calls/Shared/Health.resource\n\n\n*** Keywords ***\n{name}\n    [Documentation]    Name: {name}\n    ...    Type: [API-Action Keyword]\n    # compose Calls keywords here\n"
        ),
        "db-command" => format!(
            "*** Settings ***\nLibrary    DatabaseLibrary\n\n\n*** Keywords ***\n{name}\n    [Documentation]    Name: {name}\n    ...    Type: [Single-Action Keyword]\n    # single DB Query/Insert/Update/Delete here\n"
        ),
        "db-action" => format!(
            "*** Settings ***\nResource     POM/Keywords/DB/Commands/Single.resource\n\n\n*** Keywords ***\n{name}\n    [Documentation]    Name: {name}\n    ...    Type: [DB-Action Keyword]\n    # compose DB Commands here\n"
        ),
        "locators" => format!(
            "# Locators for <Page> — Variables import this file.\n{name}_BUTTON = \"\"\"\n//*[@data-testid=\"example\"]\n\"\"\"\n"
        ),
        "constants" => format!("{name} = {{}}\n"),
        "test" => format!(
            "*** Settings ***\nDocumentation     {name}\nResource    POM/Keywords/UI/Modules/Login.resource\nResource    POM/Keywords/API/Actions/Health.resource\n\n\n*** Test Cases ***\n{name} Smoke\n    [Documentation]    Smoke test composed from Modules/Actions only\n    Log    TODO: implement\n"
        ),
        _ => "*** Settings ***\n\n\n*** Keywords ***\n".to_string(),
    }
}

#[tauri::command]
fn create_file(path: String, template: Option<String>, content: Option<String>) -> Result<(), String> {
    let p = PathBuf::from(&path);
    if p.exists() {
        return Err(format!("already exists: {path}"));
    }
    if let Some(parent) = p.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    // Explicit content (from the New-file dialog) wins over templates so the
    // frontend can craft resource/robot/py stubs with user-chosen imports.
    if let Some(c) = content {
        if !c.trim().is_empty() {
            std::fs::write(&p, c.replace("\r\n", "\n")).map_err(|e| e.to_string())?;
            return Ok(());
        }
    }
    let stem = p
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("New_Keyword")
        .replace(['-', ' '], "_");
    let title = stem.replace('_', " ");
    let content = match template {
        Some(k) => file_stub(&k, &title),
        None => {
            if path.ends_with(".py") {
                file_stub("constants", &stem)
            } else if path.ends_with(".robot") {
                file_stub("test", &title)
            } else {
                file_stub("blank", &title)
            }
        }
    };
    std::fs::write(&p, content).map_err(|e| e.to_string())
}

/// Upper bound for generated test files: 2 GiB. Large enough for upload/
/// attachment limit testing, small enough to avoid accidental disk fill.
const MAX_SIZED_FILE_BYTES: u64 = 2 * 1024 * 1024 * 1024;

#[derive(Serialize)]
struct SizedFileInfo {
    path: String,
    #[serde(rename = "sizeBytes")]
    size_bytes: u64,
}

/// Real magic-byte signatures so generated files pass naive
/// extension/signature checks (e.g. upload validators that peek at the first
/// bytes). Only the head is real — the rest is still filler — but the total
/// stays exactly `size_bytes`.
fn magic_bytes_for_ext(ext: &str) -> Option<&'static [u8]> {
    match ext.trim().to_lowercase().as_str() {
        ".pdf" => Some(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"),
        ".png" => Some(&[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
        ".jpg" | ".jpeg" => Some(&[0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01]),
        ".gif" => Some(b"GIF89a"),
        ".bmp" => Some(b"BM"),
        ".webp" => Some(b"RIFF\x00\x00\x00\x00WEBP"),
        ".avif" => Some(&[0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66]),
        ".tiff" => Some(&[0x49, 0x49, 0x2A, 0x00]),
        ".psd" => Some(b"8BPS"),
        ".ico" => Some(&[0x00, 0x00, 0x01, 0x00]),
        ".heic" => Some(&[0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63]),
        ".zip" | ".docx" | ".xlsx" | ".pptx" | ".odt" | ".ods" | ".epub" | ".apk" | ".jar" => Some(&[0x50, 0x4B, 0x03, 0x04]),
        ".gz" => Some(&[0x1F, 0x8B, 0x08]),
        ".bz2" => Some(b"BZh"),
        ".xz" => Some(&[0xFD, 0x37, 0x7A, 0x58, 0x5A, 0x00]),
        ".7z" => Some(&[0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C]),
        ".rar" => Some(&[0x52, 0x61, 0x72, 0x21, 0x1A, 0x07, 0x00]),
        ".cab" => Some(b"MSCF"),
        ".mp3" => Some(b"ID3"),
        ".ogg" | ".oga" => Some(b"OggS"),
        ".flac" => Some(b"fLaC"),
        ".wav" | ".aiff" => Some(b"RIFF\x00\x00\x00\x00WAVEfmt "),
        ".avi" => Some(b"RIFF\x00\x00\x00\x00AVI "),
        ".mp4" | ".mov" | ".m4v" | ".m4a" => Some(&[0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]),
        ".mkv" | ".webm" => Some(&[0x1A, 0x45, 0xDF, 0xA3]),
        ".flv" => Some(b"FLV"),
        ".wmv" => Some(&[0x30, 0x26, 0xB2, 0x75, 0x8E, 0x66, 0xCF, 0x11]),
        ".doc" | ".xls" | ".ppt" | ".msi" => Some(&[0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]),
        ".exe" => Some(b"MZ"),
        ".ttf" => Some(&[0x00, 0x01, 0x00, 0x00]),
        ".otf" => Some(b"OTTO"),
        ".woff" => Some(b"wOFF"),
        ".woff2" => Some(b"wOF2"),
        ".sqlite" | ".db" => Some(b"SQLite format 3\x00"),
        ".parquet" => Some(b"PAR1"),
        ".rtf" => Some(b"{\\rtf"),
        ".ps" | ".eps" => Some(b"%!PS"),
        _ => None,
    }
}

fn adler32(data: &[u8]) -> u32 {
    let mut a = 1u32;
    let mut b = 0u32;
    for &x in data {
        a = (a + x as u32) % 65521;
        b = (b + a) % 65521;
    }
    (b << 16) | a
}

fn crc32(data: &[u8]) -> u32 {
    static TABLE: std::sync::OnceLock<[u32; 256]> = std::sync::OnceLock::new();
    let t = TABLE.get_or_init(|| {
        let mut t = [0u32; 256];
        for n in 0..256u32 {
            let mut c = n;
            for _ in 0..8 {
                c = if c & 1 == 1 { 0xEDB8_8320 ^ (c >> 1) } else { c >> 1 };
            }
            t[n as usize] = c;
        }
        t
    });
    let mut c = 0xFFFF_FFFFu32;
    for &b in data {
        c = t[((c ^ b as u32) & 0xFF) as usize] ^ (c >> 8);
    }
    c ^ 0xFFFF_FFFF
}

/// 5x7 bitmap font, rows top to bottom, low 5 bits left to right.
/// Lowercase maps to uppercase; anything outside the set draws as '?'.
fn font5x7(ch: u8) -> [u8; 7] {
    match ch.to_ascii_uppercase() {
        b'A' => [0x0E, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11],
        b'B' => [0x1E, 0x11, 0x11, 0x1E, 0x11, 0x11, 0x1E],
        b'C' => [0x0E, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0E],
        b'D' => [0x1E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1E],
        b'E' => [0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x1F],
        b'F' => [0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x10],
        b'G' => [0x0E, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0F],
        b'H' => [0x11, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11],
        b'I' => [0x0E, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0E],
        b'J' => [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0C],
        b'K' => [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
        b'L' => [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1F],
        b'M' => [0x11, 0x1B, 0x15, 0x15, 0x11, 0x11, 0x11],
        b'N' => [0x11, 0x19, 0x19, 0x15, 0x13, 0x13, 0x11],
        b'O' => [0x0E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E],
        b'P' => [0x1E, 0x11, 0x11, 0x1E, 0x10, 0x10, 0x10],
        b'Q' => [0x0E, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0D],
        b'R' => [0x1E, 0x11, 0x11, 0x1E, 0x14, 0x12, 0x11],
        b'S' => [0x0F, 0x10, 0x10, 0x0E, 0x01, 0x01, 0x1E],
        b'T' => [0x1F, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
        b'U' => [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E],
        b'V' => [0x11, 0x11, 0x11, 0x11, 0x11, 0x0A, 0x04],
        b'W' => [0x11, 0x11, 0x11, 0x15, 0x15, 0x1B, 0x11],
        b'X' => [0x11, 0x11, 0x0A, 0x04, 0x0A, 0x11, 0x11],
        b'Y' => [0x11, 0x11, 0x0A, 0x04, 0x04, 0x04, 0x04],
        b'Z' => [0x1F, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1F],
        b'0' => [0x0E, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0E],
        b'1' => [0x04, 0x0C, 0x04, 0x04, 0x04, 0x04, 0x0E],
        b'2' => [0x0E, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1F],
        b'3' => [0x1F, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0E],
        b'4' => [0x02, 0x06, 0x0A, 0x12, 0x1F, 0x02, 0x02],
        b'5' => [0x1F, 0x10, 0x1E, 0x01, 0x01, 0x11, 0x0E],
        b'6' => [0x06, 0x08, 0x10, 0x1E, 0x11, 0x11, 0x0E],
        b'7' => [0x1F, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
        b'8' => [0x0E, 0x11, 0x11, 0x0E, 0x11, 0x11, 0x0E],
        b'9' => [0x0E, 0x11, 0x11, 0x0F, 0x01, 0x02, 0x0C],
        b' ' => [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
        b'-' => [0x00, 0x00, 0x00, 0x1F, 0x00, 0x00, 0x00],
        b'_' => [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x1F],
        b'.' => [0x00, 0x00, 0x00, 0x00, 0x00, 0x0C, 0x0C],
        b':' => [0x00, 0x0C, 0x0C, 0x00, 0x0C, 0x0C, 0x00],
        b'/' => [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
        b'=' => [0x00, 0x00, 0x1F, 0x00, 0x1F, 0x00, 0x00],
        b'+' => [0x00, 0x04, 0x04, 0x1F, 0x04, 0x04, 0x00],
        b',' => [0x00, 0x00, 0x00, 0x00, 0x0C, 0x0C, 0x08],
        b'(' => [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
        b')' => [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
        b'#' => [0x0A, 0x0A, 0x1F, 0x0A, 0x1F, 0x0A, 0x0A],
        b'@' => [0x0E, 0x11, 0x17, 0x15, 0x17, 0x10, 0x0E],
        b'!' => [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
        _ => [0x0E, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04], // '?'
    }
}

/// Canvas for drawing `text` (bytes; `\n` = new row) at integer scale `s`:
///-game- white background, black 5x7 glyphs, returns (w, h, rgb pixels).
fn render_text_canvas(text: &[u8], s: u32) -> (u32, u32, Vec<u8>) {
    let lines: Vec<&[u8]> = text.split(|&b| b == b'\n').collect();
    let cols = lines.iter().map(|l| l.len()).max().unwrap_or(0).max(1) as u32;
    let rows = lines.len().max(1) as u32;
    let m = s.max(1) * 2; // margin
    let w = 2 * m + cols as u32 * 6 * s;
    let h = 2 * m + rows as u32 * 8 * s;
    let mut px = vec![255u8; (w * h * 3) as usize];
    for (r, line) in lines.iter().enumerate() {
        for (c, &b) in line.iter().enumerate() {
            let g = font5x7(b);
            for gy in 0..7u32 {
                for gx in 0..5u32 {
                    if g[gy as usize] & (1 << (4 - gx)) == 0 {
                        continue;
                    }
                    let x0 = m + (c as u32 * 6 + gx) * s;
                    let y0 = m + (r as u32 * 8 + gy) * s;
                    for dy in 0..s {
                        for dx in 0..s {
                            let x = x0 + dx;
                            let y = y0 + dy;
                            let o = ((y * w + x) * 3) as usize;
                            px[o] = 0;
                            px[o + 1] = 0;
                            px[o + 2] = 0;
                        }
                    }
                }
            }
        }
    }
    (w, h, px)
}

/// zlib wrapper around raw scanlines using uncompressed (stored) blocks.
/// Deterministic sizes: 2 header + 5 bytes per block + raw + 4 adler.
fn zlib_stored(raw: &[u8]) -> Vec<u8> {
    let mut z = vec![0x78, 0x01];
    let mut chunks = raw.chunks(65500).peekable();
    while let Some(c) = chunks.next() {
        z.push(if chunks.peek().is_none() { 0x01 } else { 0x00 });
        z.extend_from_slice(&(c.len() as u16).to_le_bytes());
        z.extend_from_slice(&(!(c.len() as u16)).to_le_bytes());
        z.extend_from_slice(c);
    }
    z.extend_from_slice(&adler32(raw).to_be_bytes());
    z
}

fn png_chunk(ty: &[u8; 4], data: &[u8], out: &mut Vec<u8>) {
    out.extend_from_slice(&(data.len() as u32).to_be_bytes());
    out.extend_from_slice(ty);
    out.extend_from_slice(data);
    let mut c = Vec::with_capacity(4 + data.len());
    c.extend_from_slice(ty);
    c.extend_from_slice(data);
    out.extend_from_slice(&crc32(&c).to_be_bytes());
}

/// Smallest-TV-first base PNG (no padding): stored (uncompressed) zlib keeps
/// every length exactly predictable.
fn png_base(w: u32, h: u32, ctype: u8, px: &[u8], plte: Option<&[u8]>) -> Vec<u8> {
    let mut raw = Vec::with_capacity((h as usize) * (1 + px.len() * w as usize));
    for _ in 0..h {
        raw.push(0);
        for _ in 0..w {
            raw.extend_from_slice(px);
        }
    }
    let z = zlib_stored(&raw);
    let mut out = vec![0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
    let mut ihdr = Vec::with_capacity(13);
    ihdr.extend_from_slice(&w.to_be_bytes());
    ihdr.extend_from_slice(&h.to_be_bytes());
    ihdr.extend_from_slice(&[8, ctype, 0, 0, 0]);
    png_chunk(b"IHDR", &ihdr, &mut out);
    if let Some(p) = plte {
        png_chunk(b"PLTE", p, &mut out);
    }
    png_chunk(b"IDAT", &z, &mut out);
    png_chunk(b"IEND", &[], &mut out);
    out
}

/// Truly decodable PNG of exactly `size` bytes: fixed pixels + the embedded
/// text as a `Comment` tEXt chunk + one padding tEXt chunk before IEND.
/// Minimum ~70 bytes (plus the embedded text).
fn build_valid_png(size: u64, embed: &[u8]) -> Result<Vec<u8>, String> {
    const PX_RGB: &[u8] = &[0x12, 0x34, 0x56];
    const PX_G: &[u8] = &[0x77];
    const PX_I: &[u8] = &[0x00];
    const PLTE1: &[u8] = &[0, 0, 0];
    let mut configs: Vec<(u8, u32, u32, &[u8], Option<&[u8]>)> = vec![(2, 1, 1, PX_RGB, None)];
    for w in 1..=16u32 {
        for h in 1..=5u32 {
            if w == 1 && h == 1 {
                continue;
            }
            configs.push((0, w, h, PX_G, None));
        }
    }
    for w in 2..=6u32 {
        for h in 1..=2u32 {
            configs.push((2, w, h, PX_RGB, None));
        }
    }
    for (w, h) in [(1, 1), (2, 1), (1, 2)] {
        configs.push((3, w, h, PX_I, Some(PLTE1)));
    }
    // The embedded text rides in its own Comment chunk (present even when
    // no padding chunk is needed), so every size check below accounts for it.
    let mut embed_chunk = Vec::new();
    if !embed.is_empty() {
        let mut td = Vec::with_capacity(8 + embed.len());
        td.extend_from_slice(b"Comment");
        td.push(0);
        td.extend_from_slice(embed);
        png_chunk(b"tEXt", &td, &mut embed_chunk);
    }
    for (ctype, w, h, px, plte) in configs {
        let base = png_base(w, h, ctype, px, plte);
        let blen = (base.len() + embed_chunk.len()) as u64;
        if blen > size {
            continue;
        }
        let r = (size - blen) as usize;
        let mut out = base[..base.len() - 12].to_vec();
        out.extend_from_slice(&embed_chunk);
        if r == 0 {
            out.extend_from_slice(&base[base.len() - 12..]);
            return Ok(out);
        }
        if r >= 14 {
            let (kw, text_len) = if r >= 19 { (&b"EasyRF"[..], r - 19) } else { (&b"E"[..], r - 14) };
            let mut td = Vec::with_capacity(kw.len() + 1 + text_len);
            td.extend_from_slice(kw);
            td.push(0);
            td.extend(std::iter::repeat(b'n').take(text_len));
            png_chunk(b"tEXt", &td, &mut out);
            out.extend_from_slice(&base[base.len() - 12..]);
            return Ok(out);
        }
    }
    Err(format!("size {size} too small for a valid PNG (min ~70 bytes) — use zeros/random fill"))
}

/// Truly decodable GIF89a of exactly `size` bytes: fixed 1x1 image, the
/// embedded text as the first comment extension, + comment padding.
/// Minimum ~46 bytes (plus the embedded text).
fn build_valid_gif(size: u64, embed: &[u8]) -> Result<Vec<u8>, String> {
    const IMG_1X1: &[u8] = &[
        0x2C, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, // descriptor
        0x02, // lzw min code size
        0x02, 0x44, 0x01, 0x00, // data sub-block + terminator
    ];
    const GCT: &[u8] = &[0x00, 0x00, 0x00, 0xFF, 0xFF, 0xFF];
    const GCE: &[u8] = &[0x21, 0xF9, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00];
    // Comment total for D data bytes: 3 + D + ceil(D/255).
    let comment_total = |d: usize| d + 3 + d.div_ceil(255);
    // One comment carrying an exact byte slice (embedded text).
    let push_data_comment = |out: &mut Vec<u8>, data: &[u8]| {
        out.extend_from_slice(&[0x21, 0xFE]);
        let mut rem = data;
        while !rem.is_empty() {
            let n = rem.len().min(255);
            out.push(n as u8);
            out.extend_from_slice(&rem[..n]);
            rem = &rem[n..];
        }
        out.push(0x00);
    };
    // One comment of D filler bytes, streamed (D can be gigabytes).
    let push_fill_comment = |out: &mut Vec<u8>, d: usize| {
        out.extend_from_slice(&[0x21, 0xFE]);
        let mut rem = d;
        while rem > 0 {
            let n = rem.min(255);
            out.push(n as u8);
            out.extend(std::iter::repeat(b'C').take(n));
            rem -= n;
        }
        out.push(0x00);
    };
    for (gct, gce) in [(false, false), (true, false), (false, true), (true, true)] {
        let mut base = b"GIF89a".to_vec();
        base.extend_from_slice(&[0x01, 0x00, 0x01, 0x00, if gct { 0x80 } else { 0x00 }, 0x00, 0x00]);
        if gct {
            base.extend_from_slice(GCT);
        }
        if gce {
            base.extend_from_slice(GCE);
        }
        base.extend_from_slice(IMG_1X1);
        // NOTE: the 0x3B trailer is appended last, after any comment
        // extensions — a GIF must end with its trailer.
        let blen = (base.len() + 1) as u64;
        if blen > size {
            continue;
        }
        let mut r = (size - blen) as usize;
        let mut out = base;
        if !embed.is_empty() {
            let ecost = comment_total(embed.len());
            if ecost > r {
                continue;
            }
            push_data_comment(&mut out, embed);
            r -= ecost;
        }
        if r == 0 {
            out.push(0x3B);
            return Ok(out);
        }
        if r >= 3 {
            // Find D with comment_total(D) == r.
            let mut d = r.saturating_sub(3);
            loop {
                let t = comment_total(d);
                if t == r {
                    push_fill_comment(&mut out, d);
                    out.push(0x3B);
                    return Ok(out);
                }
                if t < r || d == 0 {
                    break;
                }
                d -= 1;
            }
        }
    }
    Err(format!("size {size} too small for a valid GIF (min ~46 bytes) — use zeros/random fill"))
}

/// Truly decodable 24-bit BMP of exactly `size` bytes: header + gap (carries
/// the embedded text, zero-padded) + noise pixels. Minimum 58 bytes.
fn build_valid_bmp(size: u64, embed: &[u8]) -> Result<Vec<u8>, String> {
    let (w, stride) = if size >= 54 + 768 { (256u32, 768u64) } else { (1, 4) };
    if size < 54 + stride {
        return Err(format!("size {size} too small for a valid BMP (min 58 bytes) — use zeros/random fill"));
    }
    // The header/pixel gap must stay a multiple of the row stride; grow it
    // until the embedded text fits (decoders skip the gap via bfOffBits).
    let mut gap = (size - 54) % stride;
    if !embed.is_empty() {
        while gap < embed.len() as u64 {
            gap += stride;
        }
        if gap > size - 54 - stride {
            return Err(format!("size {size} too small for a valid BMP with embedded text — use zeros/random fill"));
        }
    }
    let data = size - 54 - gap;
    let h = (data / stride) as i32;
    let mut out = Vec::with_capacity(size as usize);
    out.extend_from_slice(b"BM");
    out.extend_from_slice(&(size as u32).to_le_bytes());
    out.extend_from_slice(&[0, 0, 0, 0]);
    out.extend_from_slice(&((54 + gap) as u32).to_le_bytes());
    out.extend_from_slice(&40u32.to_le_bytes());
    out.extend_from_slice(&(w as i32).to_le_bytes());
    out.extend_from_slice(&h.to_le_bytes());
    out.extend_from_slice(&1u16.to_le_bytes());
    out.extend_from_slice(&24u16.to_le_bytes());
    out.extend_from_slice(&0u32.to_le_bytes());
    out.extend_from_slice(&(data as u32).to_le_bytes());
    out.extend_from_slice(&2835i32.to_le_bytes());
    out.extend_from_slice(&2835i32.to_le_bytes());
    out.extend_from_slice(&0u32.to_le_bytes());
    out.extend_from_slice(&0u32.to_le_bytes());
    out.extend_from_slice(embed);
    out.extend(std::iter::repeat(0).take((gap - embed.len() as u64) as usize));
    // Deterministic noise pixels (xorshift64*), rows bottom-up, padded.
    let mut state = 0x2545_F491_4F6C_DD1Du64 ^ size;
    if state == 0 {
        state = 0x9E37_79B9_7F4A_7C15;
    }
    let mut next_byte = || {
        state ^= state >> 12;
        state ^= state << 25;
        state ^= state >> 27;
        state = state.wrapping_mul(0x2545_F491_4F6C_DD1D);
        (state >> 56) as u8
    };
    let row_px = (w as usize) * 3;
    for _ in 0..h {
        for _ in 0..row_px {
            out.push(next_byte());
        }
        for _ in row_px..stride as usize {
            out.push(0);
        }
    }
    Ok(out)
}

/// Truly decodable PNG of exactly `size` bytes with `text` drawn visibly in
/// black 5x7 pixels on white: canvas sized for the text, padding chunk tops
/// up to the exact size. Errors when the text can't fit (with a minimum).
fn draw_text_png(size: u64, text: &[u8]) -> Result<Vec<u8>, String> {
    for s in [8u32, 4, 2, 1] {
        let (w, h, px) = render_text_canvas(text, s);
        let mut raw = Vec::with_capacity((h * (1 + 3 * w)) as usize);
        for y in 0..h {
            raw.push(0);
            let o = (y * w * 3) as usize;
            raw.extend_from_slice(&px[o..o + (w * 3) as usize]);
        }
        let z = zlib_stored(&raw);
        let base_len = 8 + 25 + (z.len() + 12) + 12;
        if base_len as u64 > size {
            continue;
        }
        let r = (size - base_len as u64) as usize;
        if r != 0 && r < 14 {
            continue;
        }
        let mut out = vec![0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
        let mut ihdr = Vec::with_capacity(13);
        ihdr.extend_from_slice(&w.to_be_bytes());
        ihdr.extend_from_slice(&h.to_be_bytes());
        ihdr.extend_from_slice(&[8, 2, 0, 0, 0]);
        png_chunk(b"IHDR", &ihdr, &mut out);
        png_chunk(b"IDAT", &z, &mut out);
        if r >= 14 {
            let (kw, text_len) = if r >= 19 { (&b"EasyRF"[..], r - 19) } else { (&b"E"[..], r - 14) };
            let mut td = Vec::with_capacity(kw.len() + 1 + text_len);
            td.extend_from_slice(kw);
            td.push(0);
            td.extend(std::iter::repeat(b'n').take(text_len));
            png_chunk(b"tEXt", &td, &mut out);
        }
        png_chunk(b"IEND", &[], &mut out);
        return Ok(out);
    }
    let (w1, h1, _) = render_text_canvas(text, 1);
    let min = h1 as u64 * (1 + 3 * w1 as u64) + 68 + 14;
    Err(format!("text too long to draw visibly in {size} bytes (min ~{min}) — shorten it or pick a bigger file"))
}

/// Truly decodable 24-bit BMP of exactly `size` bytes with `text` drawn
/// visibly in black 5x7 pixels on white, top-left with the rows below left
/// blank. Minimum depends on the text length.
fn draw_text_bmp(size: u64, text: &[u8]) -> Result<Vec<u8>, String> {
    for s in [8u32, 4, 2, 1] {
        let (w, h, px) = render_text_canvas(text, s);
        let stride = ((3 * w as u64 + 3) & !3) as u64;
        if size < 54 + stride {
            continue;
        }
        let gap = (size - 54) % stride;
        let data = size - 54 - gap;
        let h_total = data / stride;
        if h_total < h as u64 {
            continue;
        }
        let mut out = Vec::with_capacity(size as usize);
        out.extend_from_slice(b"BM");
        out.extend_from_slice(&(size as u32).to_le_bytes());
        out.extend_from_slice(&[0, 0, 0, 0]);
        out.extend_from_slice(&((54 + gap) as u32).to_le_bytes());
        out.extend_from_slice(&40u32.to_le_bytes());
        out.extend_from_slice(&(w as i32).to_le_bytes());
        out.extend_from_slice(&(h_total as i32).to_le_bytes());
        out.extend_from_slice(&1u16.to_le_bytes());
        out.extend_from_slice(&24u16.to_le_bytes());
        out.extend_from_slice(&0u32.to_le_bytes());
        out.extend_from_slice(&(data as u32).to_le_bytes());
        out.extend_from_slice(&2835i32.to_le_bytes());
        out.extend_from_slice(&2835i32.to_le_bytes());
        out.extend_from_slice(&0u32.to_le_bytes());
        out.extend_from_slice(&0u32.to_le_bytes());
        out.extend(std::iter::repeat(0).take(gap as usize));
        // BMP rows run bottom-up; the text canvas sits at the top.
        for fr in 0..h_total {
            let img_row = h_total - 1 - fr;
            for x in 0..w as u64 {
                if img_row < h as u64 {
                    let o = ((img_row * w as u64 + x) * 3) as usize;
                    out.push(px[o + 2]);
                    out.push(px[o + 1]);
                    out.push(px[o]);
                } else {
                    out.extend_from_slice(&[255, 255, 255]);
                }
            }
            for _ in (3 * w as u64)..stride {
                out.push(0);
            }
        }
        return Ok(out);
    }
    let (w1, h1, _) = render_text_canvas(text, 1);
    let stride1 = ((3 * w1 as u64 + 3) & !3) as u64;
    Err(format!(
        "text too long to draw visibly in {size} bytes (min ~{}) — shorten it or pick a bigger file",
        54 + h1 as u64 * stride1 + stride1
    ))
}

/// Minimal valid 1x1 JPEG body (SOI/EOI excluded, 619 bytes), produced from
/// macOS sips with APP/COM segments stripped. Padded with COM segments.
const JPEG_BASE_BODY: &[u8] = &[
    0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0x01, 0x00, 0x01, 0x03, 0x01, 0x22,
    0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01, 0xFF, 0xC4, 0x00, 0x1F, 0x00,
    0x00, 0x01, 0x05, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07,
    0x08, 0x09, 0x0A, 0x0B, 0xFF, 0xC4, 0x00, 0xB5, 0x10, 0x00, 0x02, 0x01,
    0x03, 0x03, 0x02, 0x04, 0x03, 0x05, 0x05, 0x04, 0x04, 0x00, 0x00, 0x01,
    0x7D, 0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41,
    0x06, 0x13, 0x51, 0x61, 0x07, 0x22, 0x71, 0x14, 0x32, 0x81, 0x91, 0xA1,
    0x08, 0x23, 0x42, 0xB1, 0xC1, 0x15, 0x52, 0xD1, 0xF0, 0x24, 0x33, 0x62,
    0x72, 0x82, 0x09, 0x0A, 0x16, 0x17, 0x18, 0x19, 0x1A, 0x25, 0x26, 0x27,
    0x28, 0x29, 0x2A, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3A, 0x43, 0x44,
    0x45, 0x46, 0x47, 0x48, 0x49, 0x4A, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58,
    0x59, 0x5A, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6A, 0x73, 0x74,
    0x75, 0x76, 0x77, 0x78, 0x79, 0x7A, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88,
    0x89, 0x8A, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9A, 0xA2,
    0xA3, 0xA4, 0xA5, 0xA6, 0xA7, 0xA8, 0xA9, 0xAA, 0xB2, 0xB3, 0xB4, 0xB5,
    0xB6, 0xB7, 0xB8, 0xB9, 0xBA, 0xC2, 0xC3, 0xC4, 0xC5, 0xC6, 0xC7, 0xC8,
    0xC9, 0xCA, 0xD2, 0xD3, 0xD4, 0xD5, 0xD6, 0xD7, 0xD8, 0xD9, 0xDA, 0xE1,
    0xE2, 0xE3, 0xE4, 0xE5, 0xE6, 0xE7, 0xE8, 0xE9, 0xEA, 0xF1, 0xF2, 0xF3,
    0xF4, 0xF5, 0xF6, 0xF7, 0xF8, 0xF9, 0xFA, 0xFF, 0xC4, 0x00, 0x1F, 0x01,
    0x00, 0x03, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07,
    0x08, 0x09, 0x0A, 0x0B, 0xFF, 0xC4, 0x00, 0xB5, 0x11, 0x00, 0x02, 0x01,
    0x02, 0x04, 0x04, 0x03, 0x04, 0x07, 0x05, 0x04, 0x04, 0x00, 0x01, 0x02,
    0x77, 0x00, 0x01, 0x02, 0x03, 0x11, 0x04, 0x05, 0x21, 0x31, 0x06, 0x12,
    0x41, 0x51, 0x07, 0x61, 0x71, 0x13, 0x22, 0x32, 0x81, 0x08, 0x14, 0x42,
    0x91, 0xA1, 0xB1, 0xC1, 0x09, 0x23, 0x33, 0x52, 0xF0, 0x15, 0x62, 0x72,
    0xD1, 0x0A, 0x16, 0x24, 0x34, 0xE1, 0x25, 0xF1, 0x17, 0x18, 0x19, 0x1A,
    0x26, 0x27, 0x28, 0x29, 0x2A, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3A, 0x43,
    0x44, 0x45, 0x46, 0x47, 0x48, 0x49, 0x4A, 0x53, 0x54, 0x55, 0x56, 0x57,
    0x58, 0x59, 0x5A, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6A, 0x73,
    0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7A, 0x82, 0x83, 0x84, 0x85, 0x86,
    0x87, 0x88, 0x89, 0x8A, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99,
    0x9A, 0xA2, 0xA3, 0xA4, 0xA5, 0xA6, 0xA7, 0xA8, 0xA9, 0xAA, 0xB2, 0xB3,
    0xB4, 0xB5, 0xB6, 0xB7, 0xB8, 0xB9, 0xBA, 0xC2, 0xC3, 0xC4, 0xC5, 0xC6,
    0xC7, 0xC8, 0xC9, 0xCA, 0xD2, 0xD3, 0xD4, 0xD5, 0xD6, 0xD7, 0xD8, 0xD9,
    0xDA, 0xE2, 0xE3, 0xE4, 0xE5, 0xE6, 0xE7, 0xE8, 0xE9, 0xEA, 0xF2, 0xF3,
    0xF4, 0xF5, 0xF6, 0xF7, 0xF8, 0xF9, 0xFA, 0xFF, 0xDB, 0x00, 0x43, 0x00,
    0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x03, 0x02, 0x02, 0x03, 0x05, 0x03,
    0x03, 0x03, 0x05, 0x06, 0x05, 0x05, 0x05, 0x05, 0x06, 0x08, 0x06, 0x06,
    0x06, 0x06, 0x06, 0x08, 0x0A, 0x08, 0x08, 0x08, 0x08, 0x08, 0x08, 0x0A,
    0x0A, 0x0A, 0x0A, 0x0A, 0x0A, 0x0A, 0x0A, 0x0C, 0x0C, 0x0C, 0x0C, 0x0C,
    0x0C, 0x0E, 0x0E, 0x0E, 0x0E, 0x0E, 0x0F, 0x0F, 0x0F, 0x0F, 0x0F, 0x0F,
    0x0F, 0x0F, 0x0F, 0x0F, 0xFF, 0xDB, 0x00, 0x43, 0x01, 0x02, 0x02, 0x02,
    0x04, 0x04, 0x04, 0x07, 0x04, 0x04, 0x07, 0x10, 0x0B, 0x09, 0x0B, 0x10,
    0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x10, 0xFF, 0xDD, 0x00, 0x04, 0x00, 0x01, 0xFF, 0xDA, 0x00, 0x0C, 0x03,
    0x01, 0x00, 0x02, 0x11, 0x03, 0x11, 0x00, 0x3F, 0x00, 0xF8, 0xBE, 0x8A,
    0x28, 0xAF, 0xE5, 0x33, 0xFD, 0xFC, 0x3F,
];

/// Truly decodable 1x1 JPEG of exactly `size` bytes: SOI + embedded-text COM
/// + zero COM padding + minimal body + EOI. Minimum 623 bytes (plus text).
fn build_valid_jpeg(size: u64, embed: &[u8]) -> Result<Vec<u8>, String> {
    const BASE_LEN: u64 = 623; // 2 (SOI) + 619 (body) + 2 (EOI)
    if size < BASE_LEN {
        return Err(format!("size {size} too small for a valid JPEG (min 623 bytes) — use zeros/random fill"));
    }
    let mut out = Vec::with_capacity(size as usize);
    out.extend_from_slice(&[0xFF, 0xD8]);
    let mut r = size - BASE_LEN;
    // Embedded text first, in its own COM segment(s) — decoders skip COM.
    if !embed.is_empty() {
        let mut m = embed;
        let mut ecost = 0u64;
        while !m.is_empty() {
            let n = m.len().min(65500);
            ecost += 4 + n as u64;
            m = &m[n..];
        }
        if ecost > r {
            return Err(format!(
                "embedded text ({} bytes + {} COM overhead) doesn't fit in {size} bytes — use a bigger file",
                embed.len(),
                ecost - embed.len() as u64
            ));
        }
        let mut m = embed;
        while !m.is_empty() {
            let n = m.len().min(65500);
            out.extend_from_slice(&[0xFF, 0xFE]);
            out.extend_from_slice(&((n + 2) as u16).to_be_bytes());
            out.extend_from_slice(&m[..n]);
            m = &m[n..];
            r -= 4 + n as u64;
        }
    }
    // r == 0 and r >= 4 are both representable with COM segments; a 1..=3
    // remainder never is (minimum segment is 4 bytes).
    if (1..=3).contains(&r) {
        return Err(format!("size {size} can't form a valid JPEG (try {} or {}) — use zeros/random fill", size - r, size + (4 - r)));
    }
    while r > 0 {
        let mut payload = (r - 4).min(65533) as usize;
        let rem = r as usize - 4 - payload;
        if (1..=3).contains(&rem) {
            // Shrink so the tail lands on 0 instead of an unmakable 1..=3.
            payload -= rem + 4;
        }
        out.extend_from_slice(&[0xFF, 0xFE]);
        out.extend_from_slice(&((payload + 2) as u16).to_be_bytes());
        out.extend(std::iter::repeat(0).take(payload));
        r -= 4 + payload as u64;
    }
    out.extend_from_slice(JPEG_BASE_BODY);
    out.extend_from_slice(&[0xFF, 0xD9]);
    Ok(out)
}

/// Generate a file of *exactly* `size_bytes` bytes (verified after write).
/// Used for upload/attachment limit testing where the size must match the
/// selected value byte-for-byte.
///
/// `fill` selects the content pattern:
/// - `"random"` (default): fast non-crypto PRNG bytes, works for any extension.
/// - `"zeros"`: zero bytes (fastest, highly compressible).
/// - `"ones"`: 0xFF bytes.
/// - `"alternating"`: 0xAA / 0x55 alternating bytes.
/// - `"text"`: repeating ASCII sentence (readable, good for .txt/.log/.md).
/// - `"csv"`: repeating CSV rows (good for .csv/.tsv).
/// - `"json"`: repeating JSON-lines objects (good for .json/.jsonl).
/// - `"custom"`: repeat `pattern` (UTF-8 bytes, 1..1024 bytes) verbatim.
/// - `"image"`: a real decodable image (`.png`/`.jpg`/`.jpeg`/`.gif`/`.bmp`
///   only, max 256 MB) padded to the exact size — renders in the viewer.
///   With `embed_text`, PNG/BMP draw the text visibly in black pixels;
///   JPEG/GIF store it as metadata (COM / comment) instead.
///
/// `magic_header` (default true): prepend the real magic-byte signature for
/// the file extension when one is known (.pdf/.png/.zip/...) so naive
/// upload validators pass — the total size stays exact. Skipped for the
/// image fill (the image already opens with its real signature).
///
/// `overwrite` (default false): allow replacing an existing file.
///
/// `embed_text`: optional UTF-8 text placed at the top of the file; the
/// filler tops up the rest so the total stays exactly `size_bytes`.
/// Only for text files (.txt/.csv/.json/...). With the image fill the
/// text is stored as image metadata (PNG tEXt / JPEG COM / GIF comment /
/// BMP header gap) so the picture stays decodable.
#[tauri::command]
fn generate_sized_file(
    path: String,
    size_bytes: u64,
    fill: Option<String>,
    overwrite: Option<bool>,
    magic_header: Option<bool>,
    pattern: Option<String>,
    embed_text: Option<String>,
) -> Result<SizedFileInfo, String> {
    if size_bytes == 0 {
        return Err("size must be at least 1 byte".into());
    }
    if size_bytes > MAX_SIZED_FILE_BYTES {
        return Err(format!(
            "size too large ({} bytes — max {} bytes / 2 GiB)",
            size_bytes, MAX_SIZED_FILE_BYTES
        ));
    }
    let p = PathBuf::from(&path);
    let overwrite = overwrite.unwrap_or(false);
    if p.exists() && !overwrite {
        return Err(format!("already exists: {path} (tick overwrite to replace it)"));
    }
    if let Some(parent) = p.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
    }
    let mode = fill.as_deref().unwrap_or("random").trim().to_lowercase();
    if !["random", "zeros", "ones", "alternating", "text", "csv", "json", "custom", "image"].contains(&mode.as_str()) {
        return Err(format!(
            "unknown fill pattern: {mode} (expected random, zeros, ones, alternating, text, csv, json, custom or image)"
        ));
    }
    // Valid-image generation builds the whole picture in memory: cap it so
    // a huge size can't spike RAM (streaming fills have no such limit).
    const MAX_IMAGE_BYTES: u64 = 256 * 1024 * 1024;
    if mode == "image" && size_bytes > MAX_IMAGE_BYTES {
        return Err(format!(
            "valid-image fill supports up to 256 MB ({} bytes requested) — use zeros/random fill for larger",
            size_bytes
        ));
    }
    let custom_bytes: Option<Vec<u8>> = if mode == "custom" {
        let raw = pattern.as_deref().unwrap_or("").to_string();
        if raw.is_empty() {
            return Err("custom fill needs a non-empty pattern".into());
        }
        let b = raw.as_bytes().to_vec();
        if b.len() > 1024 {
            return Err("custom pattern too long (max 1024 bytes)".into());
        }
        Some(b)
    } else {
        None
    };
    // Embedded header text: text files only, never with the image fill,
    // and strictly smaller than the file (filler must top something up).
    const TEXT_EMBED_EXTS: &[&str] = &[
        ".txt", ".log", ".md", ".csv", ".tsv", ".json", ".jsonl", ".xml",
        ".html", ".yaml", ".yml", ".toml", ".ini", ".sql",
    ];
    let dot_ext = p
        .extension()
        .and_then(|s| s.to_str())
        .map(|e| format!(".{e}"))
        .unwrap_or_default()
        .to_lowercase();
    let embed: Vec<u8> = match embed_text.as_deref().unwrap_or("") {
        "" => Vec::new(),
        s => {
            // Image fill stores the text as metadata (still exact, still
            // decodable); every other fill needs a text extension.
            if mode != "image" && !TEXT_EMBED_EXTS.contains(&dot_ext.as_str()) {
                return Err("embedded text is only supported for text files (.txt, .csv, .json, …) and valid images".into());
            }
            let b = s.as_bytes().to_vec();
            if b.len() as u64 >= size_bytes {
                return Err(format!(
                    "embedded text ({} bytes) must be smaller than the file size ({} bytes)",
                    b.len(),
                    size_bytes
                ));
            }
            b
        }
    };
    let mut f = std::fs::File::create(&p).map_err(|e| e.to_string())?;
    const CHUNK: u64 = 64 * 1024;
    use std::io::Write;
    // Optional real file signature first, then the embedded text; the
    // filler below tops up to the exact total, so the head is realistic
    // but the size never drifts. Magic is skipped for the image fill —
    // a real image already opens with one.
    let mut remaining = size_bytes;
    if mode != "image" && magic_header.unwrap_or(true) {
        if let Some(sig) = magic_bytes_for_ext(&dot_ext) {
            let n = (sig.len() as u64).min(remaining) as usize;
            if n > 0 {
                f.write_all(&sig[..n]).map_err(|e| e.to_string())?;
                remaining -= n as u64;
            }
        }
    }
    // The image fill embeds the text itself as metadata (tEXt/COM/comment/
    // gap) — writing it here too would exceed the size.
    if !embed.is_empty() && mode != "image" {
        f.write_all(&embed).map_err(|e| e.to_string())?;
        remaining -= embed.len() as u64;
    }
    // Helper: cycle a static byte pattern to fill `remaining` exactly.
    let write_pattern = |pattern: &[u8], f: &mut std::fs::File, remaining: &mut u64| -> Result<(), String> {
        let mut offset = 0usize;
        let mut buf = vec![0u8; CHUNK as usize];
        while *remaining > 0 {
            let n = (*remaining).min(CHUNK) as usize;
            for i in 0..n {
                buf[i] = pattern[(offset + i) % pattern.len()];
            }
            offset = (offset + n) % pattern.len();
            f.write_all(&buf[..n]).map_err(|e| e.to_string())?;
            *remaining -= n as u64;
        }
        Ok(())
    };
    if mode == "zeros" {
        let zeros = vec![0u8; CHUNK as usize];
        while remaining > 0 {
            let n = remaining.min(CHUNK) as usize;
            f.write_all(&zeros[..n]).map_err(|e| e.to_string())?;
            remaining -= n as u64;
        }
    } else if mode == "ones" {
        let ones = vec![0xFFu8; CHUNK as usize];
        while remaining > 0 {
            let n = remaining.min(CHUNK) as usize;
            f.write_all(&ones[..n]).map_err(|e| e.to_string())?;
            remaining -= n as u64;
        }
    } else if mode == "alternating" {
        const PATTERN: &[u8] = &[0xAA, 0x55];
        write_pattern(PATTERN, &mut f, &mut remaining)?;
    } else if mode == "text" {
        const PATTERN: &[u8] = b"The quick brown fox jumps over the lazy dog 0123456789\n";
        write_pattern(PATTERN, &mut f, &mut remaining)?;
    } else if mode == "csv" {
        const PATTERN: &[u8] = b"id,name,email,score\n1,Amina Alami,amina@example.com,95\n2,Youssef Benali,youssef@example.com,88\n3,Salma Haddad,salma@example.com,91\n";
        write_pattern(PATTERN, &mut f, &mut remaining)?;
    } else if mode == "json" {
        const PATTERN: &[u8] = b"{\"id\":1,\"name\":\"Amina\",\"active\":true}\n{\"id\":2,\"name\":\"Youssef\",\"active\":false}\n";
        write_pattern(PATTERN, &mut f, &mut remaining)?;
    } else if mode == "custom" {
        let owned = custom_bytes.unwrap_or_default();
        write_pattern(&owned, &mut f, &mut remaining)?;
    } else if mode == "image" {
        // dot_ext (lowercased) was computed alongside the embed gate above.
        // PNG/BMP draw the text visibly on the pixels (and stay exact);
        // JPEG/GIF carry it as metadata (COM / comment extension).
        let img = match dot_ext.as_str() {
            ".png" => {
                if embed.is_empty() {
                    build_valid_png(size_bytes, &[])?
                } else {
                    draw_text_png(size_bytes, &embed)?
                }
            }
            ".bmp" => {
                if embed.is_empty() {
                    build_valid_bmp(size_bytes, &[])?
                } else {
                    draw_text_bmp(size_bytes, &embed)?
                }
            }
            ".jpg" | ".jpeg" => build_valid_jpeg(size_bytes, &embed)?,
            ".gif" => build_valid_gif(size_bytes, &embed)?,
            _ => {
                return Err(format!(
                    "valid-image fill only supports .png, .jpg, .jpeg, .gif and .bmp (got {dot_ext})"
                ))
            }
        };
        f.write_all(&img).map_err(|e| e.to_string())?;
    } else {
        // Deterministic xorshift64* stream seeded from time + size: fast,
        // dependency-free, good enough for filler bytes.
        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos() as u64)
            .unwrap_or(0x853c_49e6_748f_ea9b);
        let mut state = nanos ^ size_bytes.wrapping_mul(0x9E37_79B9_7F4A_7C15);
        if state == 0 {
            state = 0x2545_F491_4F6C_DD1D;
        }
        let mut buf = vec![0u8; CHUNK as usize];
        while remaining > 0 {
            let n = remaining.min(CHUNK) as usize;
            let mut i = 0;
            while i < n {
                state ^= state >> 12;
                state ^= state << 25;
                state ^= state >> 27;
                let r = state.wrapping_mul(0x2545_F491_4F6C_DD1D);
                let bytes = r.to_le_bytes();
                let take = (n - i).min(8);
                buf[i..i + take].copy_from_slice(&bytes[..take]);
                i += take;
            }
            f.write_all(&buf[..n]).map_err(|e| e.to_string())?;
            remaining -= n as u64;
        }
    }
    f.flush().map_err(|e| e.to_string())?;
    drop(f);
    let actual = std::fs::metadata(&p).map(|m| m.len()).map_err(|e| e.to_string())?;
    if actual != size_bytes {
        let _ = std::fs::remove_file(&p);
        return Err(format!(
            "wrote {actual} bytes, expected {size_bytes} — file removed"
        ));
    }
    Ok(SizedFileInfo { path, size_bytes })
}

#[tauri::command]
fn rename_path(old: String, new: String) -> Result<(), String> {
    if PathBuf::from(&new).exists() {
        return Err(format!("already exists: {new}"));
    }
    if let Some(parent) = PathBuf::from(&new).parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    std::fs::rename(&old, &new).map_err(|e| e.to_string())
}

#[tauri::command]
fn move_path(src: String, dest_dir: String) -> Result<String, String> {
    let name = PathBuf::from(&src)
        .file_name()
        .map(|s| s.to_string_lossy().to_string())
        .ok_or("bad source name")?;
    let dest = PathBuf::from(&dest_dir).join(name);
    if dest.exists() {
        return Err(format!("already exists: {}", dest.display()));
    }
    std::fs::rename(&src, &dest).map_err(|e| e.to_string())?;
    Ok(dest.to_string_lossy().to_string())
}

#[tauri::command]
fn delete_path(path: String) -> Result<(), String> {
    let p = PathBuf::from(&path);
    if p.is_dir() {
        std::fs::remove_dir_all(&p).map_err(|e| e.to_string())
    } else {
        std::fs::remove_file(&p).map_err(|e| e.to_string())
    }
}

fn find_project_root(p: &Path) -> Option<PathBuf> {    let mut cur = if p.is_file() { p.parent()?.to_path_buf() } else { p.to_path_buf() };
    loop {
        if cur.join("robot.toml").exists() || cur.join("easyrf.toml").exists() {
            return Some(cur);
        }
        if !cur.pop() {
            return None;
        }
    }
}

/// Files/dirs that mark a Robot Framework project root when walking up from
/// a file. Broader than `find_project_root` (which locates the EasyRF
/// template tree): plain RF checkouts often carry no EasyRF config files,
/// and `.git` covers those.
fn is_rf_project_marker(dir: &Path) -> bool {
    dir.join("robot.toml").exists()
        || dir.join("robot.args").exists()
        || dir.join("easyrf.toml").exists()
        || dir.join(".git").exists()
}

/// Nearest ancestor dir (starting at the file itself / given dir) that looks
/// like a Robot Framework project root. Used only for import resolution —
/// every candidate path is existence-checked before use.
fn find_rf_project_root(p: &Path) -> Option<PathBuf> {
    let mut cur = if p.is_file() {
        p.parent()?.to_path_buf()
    } else {
        p.to_path_buf()
    };
    loop {
        if is_rf_project_marker(&cur) {
            return Some(cur);
        }
        if !cur.pop() {
            return None;
        }
    }
}

/// Template parts the user can deselect (relative unix-style prefixes).
/// Only sample/test content is excludable — the Generic layer, setup
/// plumbing and configs always ship so new projects stay runnable.
fn template_exclude_prefixes() -> Vec<&'static str> {
    vec![
        // sample suites
        "Tests",
        // sample UI flows
        "POM/Keywords/UI/Pages",
        "POM/Keywords/UI/Modules/Login.resource",
        "POM/Locators/Training_Provider",
        "POM/Locators/Shared/Login.py",
        "POM/Locators/Shared/Main_Page_Navigation.py",
        "POM/Locators/Shared/Shared_Calender.py",
        // sample API flows
        "POM/Keywords/API/Calls",
        "POM/Keywords/API/Actions",
    ]
}

fn copy_dir_all_except(src: &Path, dst: &Path, template_root: &Path, exclude: &[String]) -> std::io::Result<()> {
    std::fs::create_dir_all(dst)?;
    for e in std::fs::read_dir(src)? {
        let e = e?;
        let name = e.file_name();
        if name == "__pycache__" || name == "target" || name == ".git" || name == ".DS_Store" {
            continue;
        }
        let s = e.path();
        let d = dst.join(&name);
        let rel = s
            .strip_prefix(template_root)
            .map(|p| p.to_string_lossy().replace('\\', "/"))
            .unwrap_or_default();
        let skipped = exclude.iter().any(|x| {
            let x = x.trim_matches('/');
            !x.is_empty() && (rel == *x || rel.starts_with(&format!("{x}/")))
        });
        if skipped {
            continue;
        }
        if s.is_dir() {
            copy_dir_all_except(&s, &d, template_root, exclude)?;
        } else {
            std::fs::copy(&s, &d)?;
        }
    }
    Ok(())
}

/// Minimal smoke test used when the samples a suite imports were excluded.
const MINIMAL_SMOKE: &str = r#"*** Settings ***
Documentation     Minimal smoke test — replace with real tests.

*** Test Cases ***
Template Is Alive
    [Documentation]    The scaffold works. Replace with real test cases.
    Log    Template OK    console=True
"#;

/// Implied excludes for the "minimal" kind: the full browser template minus
/// sample flows (the starter smoke is healed by the caller below).
/// Single source of truth — there is no separate template dir to drift
/// (it was byte-identical to this output apart from a stale extra deletion).
fn minimal_excludes() -> Vec<String> {
    template_exclude_prefixes()
        .into_iter()
        .filter(|p| *p != "Tests")
        .map(|s| s.to_string())
        .collect()
}

#[tauri::command]
fn scaffold_new_project(dest: String, template: Option<String>, exclude: Vec<String>) -> Result<(), String> {
    let dst = PathBuf::from(&dest);
    if dst.exists() {
        let non_empty = std::fs::read_dir(&dst)
            .map(|mut r| r.any(|e| e.map(|x| x.file_name() != ".DS_Store").unwrap_or(true)))
            .unwrap_or(true);
        if non_empty {
            return Err(format!("exists and is not empty: {dest} — open it instead, or pick an empty folder"));
        }
    }
    let kind = template.as_deref().unwrap_or("browser");
    // "minimal" reuses the browser template with sample flows stripped, so it
    // can never drift out of sync with the full template.
    let (folder, implied): (&str, Vec<String>) = match kind {
        "minimal" => ("new_project", minimal_excludes()),
        "selenium" => ("new_project_selenium", vec![]),
        "api" => ("new_project_api", vec![]),
        "simple" => ("new_project_simple", vec![]),
        "data" => ("new_project_data", vec![]),
        _ => ("new_project", vec![]),
    };
    let exe_template = std::env::current_exe()
        .ok()
        .and_then(|e| find_project_root(&e))
        .map(|r| r.join("templates").join(folder));
    // Dev fallback: relative to CARGO_MANIFEST_DIR at compile time.
    let template_dir = exe_template.unwrap_or_else(|| {
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join(format!("../../templates/{folder}"))
    });
    if !template_dir.exists() {
        return Err(format!("template not found at {}", template_dir.display()));
    }
    let allowed: std::collections::HashSet<String> = template_exclude_prefixes()
        .into_iter()
        .map(|s| s.to_string())
        .collect();
    let mut skip: Vec<String> = implied;
    skip.extend(
        exclude
            .into_iter()
            .filter(|x| allowed.contains(x.trim_matches('/')))
            .map(|x| x.trim_matches('/').to_string()),
    );
    skip.dedup();
    copy_dir_all_except(&template_dir, &PathBuf::from(&dest), &template_dir, &skip)
        .map_err(|e| e.to_string())?;
    // If sample flows were excluded but the sample suite kept, swap it for a
    // self-contained smoke test so the project still runs out of the box.
    // (The API template names its suite ApiSmoke.robot.)
    let smoke = ["Tests/Smoke.robot", "Tests/ApiSmoke.robot"]
        .iter()
        .map(|s| PathBuf::from(&dest).join(s))
        .find(|p| p.exists());
    let dropped_samples = skip.iter().any(|x| {
        x == "POM/Keywords/UI/Pages"
            || x == "POM/Keywords/UI/Modules/Login.resource"
            || x == "POM/Keywords/API/Calls"
            || x == "POM/Keywords/API/Actions"
    });
    if dropped_samples && !skip.iter().any(|x| x == "Tests") {
        if let Some(smoke) = smoke {
            std::fs::write(&smoke, MINIMAL_SMOKE).map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

fn layer_type_tag(layer: &str) -> &'static str {
    let l = layer.to_lowercase();
    if l.contains("generic") || l.contains("pages") {
        "Single-Action-Keyword"
    } else if l.contains("modules") {
        "Module-Keyword"
    } else if l.contains("calls") {
        "Single-Action Keyword"
    } else if l.contains("db") && l.contains("command") {
        "Single-Action Keyword"
    } else if l.contains("db") {
        "DB-Action Keyword"
    } else if l.contains("test") {
        "Test"
    } else {
        "API-Action Keyword"
    }
}

#[tauri::command]
fn keyword_template(layer: String, name: String) -> Result<String, String> {
    let l = layer.to_lowercase();
    let body = if l.contains("generic") {
        "    Generic Click Element\n    ...    element_locator=${LOCATOR}"
    } else if l.contains("pages") {
        "    Generic Click Element\n    ...    element_locator=${LOCATOR}"
    } else if l.contains("modules") {
        "    # compose Page keywords here"
    } else if l.contains("calls") {
        "    Send API Request    alias=${ALIAS}\n    ...    method=GET\n    ...    endpoint=${ENDPOINT}"
    } else {
        "    # compose Calls keywords here"
    };
    let rtype = layer_type_tag(&layer);
    Ok(format!("{name}\n    [Documentation]    Name: {name}\n    ...    Type: [{rtype}]\n    [Arguments]    ${{args}}\n{body}\n"))
}

#[derive(serde::Deserialize)]
struct BuilderStep {
    keyword: String,
    args: String,
}

/// Build a complete keyword block from structured builder input.
#[tauri::command]
fn keyword_block(
    layer: String,
    name: String,
    doc: String,
    args: String,
    steps: Vec<BuilderStep>,
    returns: String,
) -> Result<String, String> {
    if name.trim().is_empty() {
        return Err("keyword name is empty".into());
    }
    let rtype = layer_type_tag(&layer);
    let doc_line = if doc.trim().is_empty() {
        format!("    [Documentation]    Name: {name}\n    ...    Type: [{rtype}]")
    } else {
        // Extra doc lines become `...` continuations so the block stays valid.
        let mut d = doc.trim().split('\n');
        let first = d.next().unwrap_or("").trim();
        let mut s = format!("    [Documentation]    {first}");
        for rest in d {
            s.push_str(&format!("\n    ...    {}", rest.trim()));
        }
        s
    };
    let mut out = format!("{name}\n{doc_line}\n");
    if !args.trim().is_empty() {
        out.push_str(&format!("    [Arguments]    {}\n", args.trim()));
    }
    if steps.is_empty() {
        out.push_str("    No Operation\n");
    } else {
        for s in steps {
            if s.keyword.trim().is_empty() {
                continue;
            }
            if s.args.trim().is_empty() {
                out.push_str(&format!("    {}\n", s.keyword.trim()));
            } else {
                out.push_str(&format!("    {}    {}\n", s.keyword.trim(), s.args.trim()));
            }
        }
    }
    if !returns.trim().is_empty() {
        out.push_str(&format!("    RETURN    {}\n", returns.trim()));
    }
    Ok(out)
}

#[tauri::command]
fn get_keyword_block(path: String, name: String) -> Result<Option<String>, String> {
    let content = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    Ok(parser::get_keyword_block(&content, &name))
}

#[tauri::command]
fn upsert_keyword_in_file(path: String, target: Option<String>, block: String) -> Result<(), String> {
    let content = std::fs::read_to_string(&path).unwrap_or_default();
    let next = parser::upsert_keyword(&content, target.as_deref(), &block);
    if let Some(parent) = PathBuf::from(&path).parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let normalized = next.replace("\r\n", "\n");
    std::fs::write(&path, normalized).map_err(|e| e.to_string())
}

fn to_root_rel(root: &Path, abs_or_rel: &str) -> String {
    let s = abs_or_rel.replace('\\', "/");
    let r = root.to_string_lossy().replace('\\', "/");
    let rt = r.trim_end_matches('/');
    if let Some(stripped) = s.strip_prefix(&format!("{rt}/")) {
        return stripped.to_string();
    }
    s.trim_start_matches("./").to_string()
}

/// All root-relative import statements needed by `body`: one per distinct
/// source file providing a used keyword or variable. The target file itself
/// is excluded.
#[tauri::command]
fn imports_for_body(project_root: String, target_file: String, body: String) -> Result<Vec<String>, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let target_rel = to_root_rel(&root, &target_file);
    let idx = build_workspace_index(&root);
    let known_kw: Vec<String> = idx.keywords.iter().map(|k| k.name.clone()).collect();
    let used_kw = parser::find_used_keywords(&body, &known_kw);
    let tokens = parser::extract_var_tokens(&body);
    let mut sources: Vec<String> = Vec::new();
    for k in used_kw {
        if let Some(e) = idx.keywords.iter().find(|x| x.name == *k) {
            if e.source != target_rel && !sources.contains(&e.source) {
                sources.push(e.source.clone());
            }
        }
    }
    for t in tokens {
        for v in idx.variables.iter().filter(|x| x.name == t) {
            if v.source != target_rel && !sources.contains(&v.source) {
                sources.push(v.source.clone());
            }
        }
    }
    let mut stmts: Vec<String> = sources
        .iter()
        .filter(|s| {
            // Skip what the target already imports (checked against disk content).
            match std::fs::read_to_string(&target_file) {
                Ok(existing) => !imports::has_import(&existing, s),
                Err(_) => true,
            }
        })
        .map(|s| {
            let kind = imports::import_kind_for_source(s, None);
            imports::import_statement(&kind, s)
        })
        .collect();
    stmts.sort();
    stmts.dedup();
    Ok(stmts)
}

#[tauri::command]
fn apply_import_statements(target_file: String, statements: Vec<String>) -> Result<Vec<String>, String> {
    let content = std::fs::read_to_string(&target_file).map_err(|e| e.to_string())?;
    let mut next = content;
    let mut added: Vec<String> = Vec::new();
    for s in &statements {
        let stmt_path = imports::stmt_path_of(s);
        if imports::has_import(&next, &stmt_path) {
            continue;
        }
        next = imports::ensure_import(&next, s);
        added.push(s.clone());
    }
    std::fs::write(&target_file, next).map_err(|e| e.to_string())?;
    Ok(added)
}

#[derive(Serialize)]
struct PythonInfo {
    python: String,
    robot: bool,
}

#[derive(Serialize)]
struct KwEntry {
    name: String,
    source: String,
    #[serde(rename = "docType")]
    doc_type: Option<String>,
    line: usize,
    args: Vec<String>,
    #[serde(default)]
    doc: String,
}

#[derive(Serialize)]
struct WorkspaceIndex {
    keywords: Vec<KwEntry>,
    variables: Vec<VarEntry>,
}

#[derive(Serialize)]
struct VarEntry {
    name: String,
    source: String,
    line: usize,
    value: String,
}

fn collect_index_files(dir: &Path, root: &Path, out: &mut Vec<PathBuf>, cap: usize) {
    collect_files_with_exts(dir, root, out, cap, &["resource", "robot", "py"]);
}

fn collect_files_with_exts(dir: &Path, root: &Path, out: &mut Vec<PathBuf>, cap: usize, exts: &[&str]) {
    let mut seen = std::collections::HashSet::new();
    collect_index_files_inner(dir, root, out, cap, &mut seen, exts);
}

fn collect_index_files_inner(dir: &Path, root: &Path, out: &mut Vec<PathBuf>, cap: usize, seen: &mut std::collections::HashSet<PathBuf>, exts: &[&str]) {
    // Cycle guard: symlinked dirs (a loop back to an ancestor, a venv-style
    // self-link, ...) would otherwise recurse forever and pin the app at
    // 100% CPU the moment such a folder is opened. Canonical paths make
    // repeats — including cycles through symlinks — detectable.
    let canon = match dir.canonicalize() {
        Ok(c) => c,
        Err(_) => return,
    };
    if !seen.insert(canon) {
        return;
    }
    if out.len() >= cap {
        return;
    }
    let rd = match std::fs::read_dir(dir) {
        Ok(r) => r,
        Err(_) => return,
    };
    let mut entries: Vec<_> = rd.filter_map(|e| e.ok()).collect();
    entries.sort_by_key(|e| e.file_name());
    for e in entries {
        if out.len() >= cap {
            return;
        }
        let name = e.file_name().to_string_lossy().to_string();
        if name == "__pycache__" || name == ".git" || name == "node_modules" || name == "target" || name == "dist" || name == ".DS_Store" || name == "Results" {
            continue;
        }
        let p = e.path();
        if p.is_dir() {
            // Skip virtualenvs / tool state: they contain thousands of
            // third-party .py files that would flood the keyword index and
            // search results. Hidden dirs (.venv, .tox, ...) likewise.
            let lower = name.to_lowercase();
            if name.starts_with('.')
                || lower == "site-packages"
                || lower == ".venv" || lower == "venv" || lower == "env"
                || lower == ".tox" || lower == "__pypackages__"
            {
                continue;
            }
            collect_index_files_inner(&p, root, out, cap, seen, exts);
        } else {
            let ext = p.extension().and_then(|s| s.to_str()).unwrap_or("");
            if exts.contains(&ext) {
                if p.metadata().map(|m| m.len() < 512 * 1024).unwrap_or(false) {
                    out.push(p);
                }
            }
        }
    }
}

fn build_workspace_index(root: &Path) -> WorkspaceIndex {
    let mut files = Vec::new();
    collect_index_files(root, root, &mut files, 2000);
    let mut keywords = Vec::new();
    let mut variables = Vec::new();
    for f in files {
        let rel = f.strip_prefix(root).unwrap_or(&f).to_string_lossy().replace('\\', "/");
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        let ext = f.extension().and_then(|s| s.to_str()).unwrap_or("");
        if ext == "resource" || ext == "robot" {
            for k in parser::parse_keywords(&content) {
                keywords.push(KwEntry { name: k.name, source: rel.clone(), doc_type: k.doc_type, line: k.line, args: k.args, doc: k.doc });
            }
            for v in parser::parse_variables(&content) {
                variables.push(VarEntry { name: v.name, source: rel.clone(), line: v.line, value: v.value });
            }
        } else if ext == "py" {
            let syms = parser::parse_py_symbols(&content);
            for v in syms.variables {
                variables.push(VarEntry { name: format!("${{{}}}", v.name), source: rel.clone(), line: v.line, value: v.value });
            }
            for k in syms.keywords {
                keywords.push(KwEntry { name: k.name, source: rel.clone(), doc_type: Some("Library-Keyword".into()), line: k.line, args: k.args, doc: k.doc });
            }
        }
    }
    keywords.sort_by(|a, b| a.name.cmp(&b.name));
    variables.sort_by(|a, b| a.name.cmp(&b.name));
    WorkspaceIndex { keywords, variables }
}

#[tauri::command]
fn index_workspace(project_root: String) -> Result<WorkspaceIndex, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    Ok(build_workspace_index(&root))
}

#[tauri::command]
async fn detect_python() -> Result<PythonInfo, String> {
    for cand in ["python3", "python", "py"] {
        let probe = tokio::process::Command::new(cand).arg("--version").output().await;
        if probe.is_ok() {
            let robot = tokio::process::Command::new(cand).args(["-c", "import robot"]).output().await.map(|o| o.status.success()).unwrap_or(false);
            return Ok(PythonInfo { python: cand.to_string(), robot });
        }
    }
    Err("no python found".into())
}

/// Build robot/pabot CLI args (everything after `python -m robot|pabot`).
/// Pure helper so arg ordering is unit-testable.
/// Robot requires ALL options before positional suite paths — suites go last,
/// otherwise options are parsed as data sources and the run dies with
/// exit 252 and no output.xml.
fn robot_args(
    suites: &[String],
    extra_vars: &[String],
    log_level: &str,
    out_dir: &str,
    tests: &[String],
    tags_include: &[String],
    tags_exclude: &[String],
    dry_run: bool,
    parallel: u32,
) -> Vec<String> {
    let mut args: Vec<String> = Vec::new();
    if parallel > 1 {
        args.extend(["--processes".into(), parallel.to_string()]);
    }
    args.extend([
        "--pythonpath".into(), ".".into(),
        "--loglevel".into(), log_level.into(),
        "--outputdir".into(), out_dir.into(),
    ]);
    for t in tests {
        if !t.trim().is_empty() {
            args.push("--test".into());
            args.push(t.clone());
        }
    }
    for t in tags_include {
        if !t.trim().is_empty() {
            args.push("--include".into());
            args.push(t.clone());
        }
    }
    for t in tags_exclude {
        if !t.trim().is_empty() {
            args.push("--exclude".into());
            args.push(t.clone());
        }
    }
    for v in extra_vars {
        args.push("--variable".into());
        args.push(v.clone());
    }
    if dry_run {
        args.extend([
            "--dryrun".into(),
            "--output".into(), "NONE".into(),
            "--log".into(), "NONE".into(),
            "--report".into(), "NONE".into(),
        ]);
    }
    for s in suites {
        args.push(s.clone());
    }
    args
}

/// Quote one `--argumentfile` line (Robot format: one argument per line,
/// double quotes group whitespace).
fn argfile_escape(arg: &str) -> String {
    if arg.is_empty() || arg.chars().any(|c| c.is_whitespace() || c == '"' || c == '\'') {
        let mut o = String::with_capacity(arg.len() + 2);
        o.push('"');
        for c in arg.chars() {
            if c == '"' || c == '\\' {
                o.push('\\');
            }
            o.push(c);
        }
        o.push('"');
        o
    } else {
        arg.to_string()
    }
}

/// Oversized CLIs (thousands of `--test` flags) break OS argv limits, so
/// spill the whole argument vector into a `--argumentfile` once it's big.
/// Returns the temp path + file body, or None when direct argv is fine.
/// Pure: unit-tested without spawning anything.
fn spill_argfile(args: &[String]) -> Option<(PathBuf, String)> {
    const LIMIT: usize = 100_000;
    let total: usize = args.iter().map(|a| a.len() + 1).sum();
    if total < LIMIT {
        return None;
    }
    let body = args.iter().map(|a| argfile_escape(a)).collect::<Vec<_>>().join("\n") + "\n";
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let path = std::env::temp_dir().join(format!("easyrf-args-{}-{stamp}.txt", std::process::id()));
    Some((path, body))
}

#[tauri::command]
async fn run_tests(
    project_root: String,
    suites: Vec<String>,
    extra_vars: Vec<String>,
    log_level: Option<String>,
    python: Option<String>,
    output_dir: Option<String>,
    tests: Vec<String>,
    tags_include: Vec<String>,
    tags_exclude: Vec<String>,
    dry_run: bool,
    parallel: u32,
    window: tauri::Window,
    state: tauri::State<'_, RunState>,
) -> Result<String, String> {
    let py = match python {
        Some(p) if !p.trim().is_empty() => p,
        _ => detect_python().await?.python,
    };
    let log_level_s = log_level.clone().unwrap_or_else(|| "INFO".into());
    let out_dir_s = output_dir.clone().unwrap_or_else(|| "Results/Reports".into());
    let mut cmd = tokio::process::Command::new(py);
    #[cfg(not(windows))]
    {
        // Own process group so Stop kills the whole tree (robot + browsers).
        cmd.process_group(0);
    }
    if parallel > 1 {
        cmd.arg("-m").arg("pabot");
    } else {
        cmd.arg("-m").arg("robot");
    }
    cmd.current_dir(&project_root);
    let args = robot_args(
        &suites, &extra_vars, &log_level_s, &out_dir_s,
        &tests, &tags_include, &tags_exclude, dry_run, parallel,
    );
    // Thousands of --test flags blow OS argv limits: spill into a
    // --argumentfile instead. Serial robot only — pabot's own CLI parsing
    // stays on direct argv.
    let argfile: Option<PathBuf> = if parallel <= 1 {
        match spill_argfile(&args) {
            Some((path, body)) => {
                std::fs::write(&path, body).map_err(|e| e.to_string())?;
                cmd.arg("--argumentfile").arg(&path);
                Some(path)
            }
            None => {
                for a in &args {
                    cmd.arg(a);
                }
                None
            }
        }
    } else {
        for a in &args {
            cmd.arg(a);
        }
        None
    };
    let child = cmd.spawn().map_err(|e| e.to_string())?;
    let win_label = window.label().to_string();
    if let Some(pid) = child.id() {
        state.0.lock().await.insert(win_label.clone(), pid);
    }
    let t0 = std::time::Instant::now();
    let out = child.wait_with_output().await.map_err(|e| e.to_string())?;
    let elapsed_secs = t0.elapsed().as_secs_f64();
    state.0.lock().await.remove(&win_label);
    // The argfile carried the whole command: remove it best-effort.
    if let Some(p) = argfile {
        let _ = std::fs::remove_file(&p);
    }
    let mut s = String::new();
    s.push_str(&String::from_utf8_lossy(&out.stdout));
    s.push_str(&String::from_utf8_lossy(&out.stderr));
    // Best-effort run-history record for the reports viewer. Never fails the run.
    // Dry runs write nothing and record nothing.
    if !dry_run {
        let xml = PathBuf::from(&project_root).join(&out_dir_s).join("output.xml");
        let (passed, failed, skipped) = results_summary(xml.to_string_lossy().to_string())
            .map(|r| (r.passed, r.failed, r.skipped))
            .unwrap_or((0, 0, 0));
        let ts = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs() as i64)
            .unwrap_or(0);
        record_run(
            &project_root,
            &RunRecord {
                ts,
                suites: suites.clone(),
                vars: extra_vars.clone(),
                log_level: log_level_s.clone(),
                passed,
                failed,
                skipped,
                elapsed_secs,
                output_xml: xml.to_string_lossy().to_string(),
                code: out.status.code().unwrap_or(-1),
            },
        );
    }
    Ok(s)
}

/// Streaming variant of `run_tests`: same args + `run_id`, emits
/// `run-output` events (`{ run_id, chunk }`) as robot/pabot writes,
/// then returns the full output like `run_tests` (history recorded).
/// The frontend filters by `run_id` so concurrent windows don't mix logs.
#[tauri::command]
async fn run_tests_live(
    project_root: String,
    suites: Vec<String>,
    extra_vars: Vec<String>,
    log_level: Option<String>,
    python: Option<String>,
    output_dir: Option<String>,
    tests: Vec<String>,
    tags_include: Vec<String>,
    tags_exclude: Vec<String>,
    dry_run: bool,
    parallel: u32,
    run_id: String,
    window: tauri::Window,
    state: tauri::State<'_, RunState>,
) -> Result<String, String> {
    use tauri::Emitter;
    let py = match python {
        Some(p) if !p.trim().is_empty() => p,
        _ => detect_python().await?.python,
    };
    let log_level_s = log_level.clone().unwrap_or_else(|| "INFO".into());
    let out_dir_s = output_dir.clone().unwrap_or_else(|| "Results/Reports".into());
    let mut cmd = tokio::process::Command::new(py);
    #[cfg(not(windows))]
    {
        cmd.process_group(0);
    }
    if parallel > 1 {
        cmd.arg("-m").arg("pabot");
    } else {
        cmd.arg("-m").arg("robot");
    }
    cmd.current_dir(&project_root);
    cmd.stdout(std::process::Stdio::piped());
    cmd.stderr(std::process::Stdio::piped());
    let args = robot_args(
        &suites, &extra_vars, &log_level_s, &out_dir_s,
        &tests, &tags_include, &tags_exclude, dry_run, parallel,
    );
    let argfile: Option<PathBuf> = if parallel <= 1 {
        match spill_argfile(&args) {
            Some((path, body)) => {
                std::fs::write(&path, body).map_err(|e| e.to_string())?;
                cmd.arg("--argumentfile").arg(&path);
                Some(path)
            }
            None => {
                for a in &args {
                    cmd.arg(a);
                }
                None
            }
        }
    } else {
        for a in &args {
            cmd.arg(a);
        }
        None
    };
    let mut child = cmd.spawn().map_err(|e| e.to_string())?;
    let win_label = window.label().to_string();
    if let Some(pid) = child.id() {
        state.0.lock().await.insert(win_label.clone(), pid);
    }
    let t0 = std::time::Instant::now();
    let full: std::sync::Arc<tokio::sync::Mutex<String>> = std::sync::Arc::new(tokio::sync::Mutex::new(String::new()));
    let mut stdout = child.stdout.take();
    let mut stderr = child.stderr.take();
    let win_out = window.clone();
    let rid_out = run_id.clone();
    let full_out = full.clone();
    let out_task = tokio::spawn(async move {
        if let Some(o) = stdout.as_mut() {
            use tokio::io::AsyncReadExt;
            let mut buf = [0u8; 8192];
            loop {
                match o.read(&mut buf).await {
                    Ok(0) => break,
                    Ok(n) => {
                        let chunk = String::from_utf8_lossy(&buf[..n]).to_string();
                        {
                            let mut f = full_out.lock().await;
                            f.push_str(&chunk);
                            if f.len() > 200_000 {
                                let cut = f.len() - 200_000;
                                f.drain(..cut);
                            }
                        }
                        let _ = win_out.emit("run-output", serde_json::json!({ "run_id": rid_out, "chunk": chunk }));
                    }
                    Err(_) => break,
                }
            }
        }
    });
    let win_err = window.clone();
    let rid_err = run_id.clone();
    let full_err = full.clone();
    let err_task = tokio::spawn(async move {
        if let Some(e) = stderr.as_mut() {
            use tokio::io::AsyncReadExt;
            let mut buf = [0u8; 8192];
            loop {
                match e.read(&mut buf).await {
                    Ok(0) => break,
                    Ok(n) => {
                        let chunk = String::from_utf8_lossy(&buf[..n]).to_string();
                        {
                            let mut f = full_err.lock().await;
                            f.push_str(&chunk);
                            if f.len() > 200_000 {
                                let cut = f.len() - 200_000;
                                f.drain(..cut);
                            }
                        }
                        let _ = win_err.emit("run-output", serde_json::json!({ "run_id": rid_err, "chunk": chunk }));
                    }
                    Err(_) => break,
                }
            }
        }
    });
    let status = child.wait().await.map_err(|e| e.to_string())?;
    let _ = out_task.await;
    let _ = err_task.await;
    let elapsed_secs = t0.elapsed().as_secs_f64();
    state.0.lock().await.remove(&win_label);
    if let Some(p) = argfile {
        let _ = std::fs::remove_file(&p);
    }
    let s = full.lock().await.clone();
    if !dry_run {
        let xml = PathBuf::from(&project_root).join(&out_dir_s).join("output.xml");
        let (passed, failed, skipped) = results_summary(xml.to_string_lossy().to_string())
            .map(|r| (r.passed, r.failed, r.skipped))
            .unwrap_or((0, 0, 0));
        let ts = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs() as i64)
            .unwrap_or(0);
        record_run(
            &project_root,
            &RunRecord {
                ts,
                suites: suites.clone(),
                vars: extra_vars.clone(),
                log_level: log_level_s.clone(),
                passed,
                failed,
                skipped,
                elapsed_secs,
                output_xml: xml.to_string_lossy().to_string(),
                code: status.code().unwrap_or(-1),
            },
        );
    }
    let _ = window.emit("run-output", serde_json::json!({ "run_id": run_id, "done": true }));
    Ok(s)
}

#[derive(Serialize)]
struct SearchHit {
    file: String,
    line: usize,
    preview: String,
}

#[tauri::command]
fn search_text(project_root: String, query: String, cap: Option<usize>) -> Result<Vec<SearchHit>, String> {
    let q = query.to_lowercase();
    if q.is_empty() {
        return Ok(vec![]);
    }
    let root = PathBuf::from(&project_root);
    let mut files = Vec::new();
    collect_index_files(&root, &root, &mut files, 2000);
    let mut hits = Vec::new();
    let limit = cap.unwrap_or(200);
    for f in files {
        if hits.len() >= limit {
            break;
        }
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        for (idx, line) in content.lines().enumerate() {
            if hits.len() >= limit {
                break;
            }
            if line.to_lowercase().contains(&q) {
                hits.push(SearchHit {
                    file: f.to_string_lossy().to_string(),
                    line: idx + 1,
                    preview: line.trim().chars().take(160).collect(),
                });
            }
        }
    }
    Ok(hits)
}

#[derive(Serialize)]
struct ResultsSummary {
    passed: u32,
    failed: u32,
    skipped: u32,
    suites: Vec<SuiteStat>,
}

#[derive(Serialize)]
struct SuiteStat {
    name: String,
    passed: u32,
    failed: u32,
}

#[tauri::command]
fn list_results(project_root: String) -> Result<Vec<String>, String> {
    let mut out = Vec::new();
    for sub in ["Results/Reports", "Results"] {
        let d = PathBuf::from(&project_root).join(sub);
        let rd = match std::fs::read_dir(&d) {
            Ok(r) => r,
            Err(_) => continue,
        };
        for e in rd.filter_map(|e| e.ok()) {
            let p = e.path();
            if p.is_file() {
                if let Some(n) = p.file_name().and_then(|s| s.to_str()) {
                    if n.ends_with(".xml") || n.ends_with(".html") {
                        out.push(p.to_string_lossy().to_string());
                    }
                }
            }
        }
    }
    out.sort();
    Ok(out)
}

#[tauri::command]
fn results_summary(output_xml: String) -> Result<ResultsSummary, String> {
    use quick_xml::events::Event;
    use quick_xml::reader::Reader;
    let mut reader = Reader::from_file(&output_xml).map_err(|e| e.to_string())?;
    reader.config_mut().trim_text(true);
    let mut buf = Vec::new();
    let mut passed = 0u32;
    let mut failed = 0u32;
    let mut skipped = 0u32;
    let mut suites = Vec::new();
    let mut stack: Vec<(String, u32, u32)> = Vec::new();
    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Empty(ref e)) | Ok(Event::Start(ref e)) => {
                match e.name().as_ref() {
                    "stat" => {
                        let mut p = 0u32;
                        let mut f = 0u32;
                        let mut s = 0u32;
                        for a in e.attributes().filter_map(|a| a.ok()) {
                            let k = a.key.as_ref().to_string();
                            let v = a.value.to_string();
                            match k.as_str() {
                                "pass" => p = v.parse().unwrap_or(0),
                                "fail" => f = v.parse().unwrap_or(0),
                                "skip" => s = v.parse().unwrap_or(0),
                                _ => {}
                            }
                        }
                        passed += p;
                        failed += f;
                        skipped += s;
                    }
                    "suite" => {
                        let mut name = String::new();
                        for a in e.attributes().filter_map(|a| a.ok()) {
                            if a.key.as_ref() == "name" {
                                name = a.value.to_string();
                            }
                        }
                        stack.push((name, 0, 0));
                    }
                    "status" => {
                        let mut status = String::new();
                        for a in e.attributes().filter_map(|a| a.ok()) {
                            if a.key.as_ref() == "status" {
                                status = a.value.to_string();
                            }
                        }
                        if let Some(top) = stack.last_mut() {
                            if status == "PASS" {
                                top.1 += 1;
                            } else if status == "FAIL" {
                                top.2 += 1;
                            }
                        }
                    }
                    _ => {}
                }
            }
            Ok(Event::End(ref e)) if e.name().as_ref() == "suite" => {
                if let Some((name, p, f)) = stack.pop() {
                    if !name.is_empty() {
                        suites.push(SuiteStat { name, passed: p, failed: f });
                    }
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => return Err(e.to_string()),
            _ => {}
        }
        buf.clear();
    }
    Ok(ResultsSummary { passed, failed, skipped, suites })
}

// ---------- Python / environment / project configuration ----------

#[derive(Serialize)]
struct PythonEntry {
    path: String,
    version: String,
    /// "venv" (project .venv), "system" (PATH), or "pyenv" (pyenv-managed).
    source: String,
}

async fn probe_python(cmd: &str, source: &str) -> Option<PythonEntry> {
    let out = tokio::process::Command::new(cmd).arg("--version").output().await.ok()?;
    if !out.status.success() {
        return None;
    }
    let mut v = String::from_utf8_lossy(&out.stdout).trim().to_string();
    if v.is_empty() {
        v = String::from_utf8_lossy(&out.stderr).trim().to_string();
    }
    Some(PythonEntry { path: cmd.to_string(), version: v, source: source.to_string() })
}

/// `pyenv versions --bare`, best effort (empty when pyenv is absent).
async fn pyenv_versions() -> Vec<String> {
    let out = match tokio::process::Command::new("pyenv").args(["versions", "--bare"]).output().await {
        Ok(o) if o.status.success() => o,
        _ => return vec![],
    };
    String::from_utf8_lossy(&out.stdout)
        .lines()
        .map(|l| l.trim().trim_start_matches('*').trim().to_string())
        .filter(|v| !v.is_empty() && !v.contains('/'))
        .collect()
}

#[tauri::command]
async fn list_pythons(project_root: String) -> Result<Vec<PythonEntry>, String> {
    let mut out = Vec::new();
    let mut seen = std::collections::HashSet::new();
    #[cfg(windows)]
    let venv_py = PathBuf::from(&project_root).join(".venv").join("Scripts").join("python.exe");
    #[cfg(not(windows))]
    let venv_py = PathBuf::from(&project_root).join(".venv").join("bin").join("python");
    if venv_py.exists() {
        let s = venv_py.to_string_lossy().to_string();
        if let Some(p) = probe_python(&s, "venv").await {
            seen.insert(s.clone());
            out.push(p);
        }
    }
    for cand in ["python3", "python", "py"] {
        if seen.contains(cand) {
            continue;
        }
        if let Some(p) = probe_python(cand, "system").await {
            seen.insert(cand.to_string());
            out.push(p);
        }
    }
    // pyenv-managed interpreters (pyenv may be absent — then this is empty).
    if let Ok(home) = std::env::var("HOME").or_else(|_| std::env::var("USERPROFILE")) {
        for v in pyenv_versions().await {
            let cand = PathBuf::from(&home)
                .join(".pyenv")
                .join("versions")
                .join(&v)
                .join(if cfg!(windows) { "python.exe" } else { "bin/python" });
            if !cand.exists() {
                continue;
            }
            let s = cand.to_string_lossy().to_string();
            if seen.contains(&s) {
                continue;
            }
            if let Some(p) = probe_python(&s, "pyenv").await {
                seen.insert(s);
                out.push(p);
            }
            if out.len() >= 12 {
                break;
            }
        }
    }
    Ok(out)
}

#[tauri::command]
async fn create_venv(project_root: String, python: String, name: Option<String>) -> Result<String, String> {
    let py = if python.trim().is_empty() { "python3".to_string() } else { python };
    let venv = match name.map(|s| s.trim().to_string()) {
        Some(n) if !n.is_empty() && n != "." && n != ".." && !n.contains('/') && !n.contains('\\') => n,
        _ => ".venv".to_string(),
    };
    let out = tokio::process::Command::new(&py)
        .current_dir(&project_root)
        .arg("-m")
        .arg("venv")
        .arg(&venv)
        .output()
        .await
        .map_err(|e| e.to_string())?;
    if !out.status.success() {
        return Err(format!("venv failed: {}", String::from_utf8_lossy(&out.stderr)));
    }
    #[cfg(windows)]
    let venv_py = PathBuf::from(&project_root).join(&venv).join("Scripts").join("python.exe");
    #[cfg(not(windows))]
    let venv_py = PathBuf::from(&project_root).join(&venv).join("bin").join("python");
    Ok(venv_py.to_string_lossy().to_string())
}

#[tauri::command]
async fn pip_install(python: String, packages: Vec<String>) -> Result<String, String> {
    if packages.is_empty() {
        return Err("no packages given".into());
    }
    let out = tokio::process::Command::new(&python)
        .arg("-m")
        .arg("pip")
        .arg("install")
        .args(&packages)
        .output()
        .await
        .map_err(|e| e.to_string())?;
    let mut s = String::from_utf8_lossy(&out.stdout).to_string();
    s.push_str(&String::from_utf8_lossy(&out.stderr));
    if !out.status.success() {
        return Err(format!("pip failed:\n{s}"));
    }
    Ok(s.chars().rev().take(6000).collect::<String>().chars().rev().collect())
}

#[tauri::command]
async fn robot_version(python: String) -> Result<String, String> {
    let out = tokio::process::Command::new(&python)
        .args(["-m", "robot", "--version"])
        .output()
        .await
        .map_err(|e| e.to_string())?;
    if !out.status.success() {
        return Err("robot not installed for this interpreter".into());
    }
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_string())
}

#[tauri::command]
async fn rfbrowser_init(python: String) -> Result<String, String> {
    // Prefer the rfbrowser console script next to the interpreter, else PATH.
    let sibling = PathBuf::from(&python).parent().map(|d| {
        #[cfg(windows)]
        let n = "rfbrowser.exe";
        #[cfg(not(windows))]
        let n = "rfbrowser";
        d.join(n).to_string_lossy().to_string()
    });
    let mut tried: Vec<String> = Vec::new();
    if let Some(s) = sibling {
        tried.push(s);
    }
    tried.push("rfbrowser".to_string());
    let mut last_err = String::new();
    for bin in tried {
        match tokio::process::Command::new(&bin).arg("init").output().await {
            Ok(out) if out.status.success() => {
                let mut s = String::from_utf8_lossy(&out.stdout).to_string();
                s.push_str(&String::from_utf8_lossy(&out.stderr));
                return Ok(s.chars().rev().take(4000).collect::<String>().chars().rev().collect());
            }
            Ok(out) => {
                last_err = format!("{bin} init failed: {}", String::from_utf8_lossy(&out.stderr));
            }
            Err(e) => {
                last_err = format!("{bin} not runnable: {e}");
            }
        }
    }
    Err(last_err)
}

#[derive(Debug, Serialize, Clone)]
struct EnvPreset {
    name: String,
    #[serde(default)]
    python: String,
    #[serde(default)]
    log_level: String,
    #[serde(default)]
    output_dir: String,
    #[serde(default)]
    suites: Vec<String>,
    #[serde(default)]
    tests: Vec<String>,
    #[serde(default)]
    include_tags: Vec<String>,
    #[serde(default)]
    exclude_tags: Vec<String>,
    #[serde(default)]
    parallel: u32,
    #[serde(default)]
    vars: Vec<String>,
}

impl EnvPreset {
    fn blank(name: &str) -> Self {
        Self {
            name: name.to_string(),
            python: String::new(),
            log_level: String::new(),
            output_dir: String::new(),
            suites: vec!["Tests".to_string()],
            tests: Vec::new(),
            include_tags: Vec::new(),
            exclude_tags: Vec::new(),
            parallel: 0,
            vars: Vec::new(),
        }
    }
}

#[derive(Debug, Serialize, Clone)]
struct VarSet {
    name: String,
    vars: Vec<String>,
}

#[derive(Debug, Serialize, Clone)]
struct EasyRun {
    log_level: String,
    output_dir: String,
    env: String,
    variable_set: String,
    main_library: String,
}

#[derive(Debug, Serialize, Clone)]
struct EasyPython {
    path: String,
}

#[derive(Debug, Serialize, Clone)]
struct EasyrfFile {
    python: EasyPython,
    run: EasyRun,
    variable_sets: Vec<VarSet>,
    envs: Vec<EnvPreset>,
}

fn default_envs() -> Vec<EnvPreset> {
    vec![
        EnvPreset {
            name: "local".into(),
            python: String::new(),
            log_level: "INFO".into(),
            output_dir: "Results/Reports".into(),
            suites: vec!["Tests".into()],
            tests: Vec::new(),
            include_tags: Vec::new(),
            exclude_tags: Vec::new(),
            parallel: 0,
            vars: vec![
                "DEVELOPMENT_ENVIRONMENT:local".into(),
                "EXECUTION_ENV:local".into(),
                "HEADLESS:False".into(),
            ],
        },
        EnvPreset {
            name: "uat".into(),
            python: String::new(),
            log_level: "INFO".into(),
            output_dir: "Results/Reports".into(),
            suites: vec!["Tests".into()],
            tests: Vec::new(),
            include_tags: Vec::new(),
            exclude_tags: Vec::new(),
            parallel: 0,
            vars: vec![
                "DEVELOPMENT_ENVIRONMENT:uat".into(),
                "EXECUTION_ENV:local".into(),
                "HEADLESS:False".into(),
            ],
        },
        EnvPreset {
            name: "stage".into(),
            python: String::new(),
            log_level: "INFO".into(),
            output_dir: "Results/Reports".into(),
            suites: vec!["Tests".into()],
            tests: Vec::new(),
            include_tags: Vec::new(),
            exclude_tags: Vec::new(),
            parallel: 0,
            vars: vec![
                "DEVELOPMENT_ENVIRONMENT:stage".into(),
                "EXECUTION_ENV:local".into(),
                "HEADLESS:True".into(),
            ],
        },
        EnvPreset {
            name: "prod".into(),
            python: String::new(),
            log_level: "WARN".into(),
            output_dir: "Results/Reports".into(),
            suites: vec!["Tests".into()],
            tests: Vec::new(),
            include_tags: Vec::new(),
            exclude_tags: Vec::new(),
            parallel: 0,
            vars: vec![
                "DEVELOPMENT_ENVIRONMENT:prod".into(),
                "EXECUTION_ENV:local".into(),
                "HEADLESS:True".into(),
            ],
        },
    ]
}

impl Default for EasyrfFile {
    fn default() -> Self {
        Self {
            python: EasyPython { path: String::new() },
            run: EasyRun {
                log_level: "INFO".into(),
                output_dir: "Results/Reports".into(),
                env: "local".into(),
                variable_set: "local".into(),
                main_library: "browser".into(),
            },
            variable_sets: vec![VarSet {
                name: "local".into(),
                vars: vec![
                    "DEVELOPMENT_ENVIRONMENT:local".into(),
                    "EXECUTION_ENV:local".into(),
                    "HEADLESS:False".into(),
                ],
            }],
            envs: default_envs(),
        }
    }
}

#[derive(Debug, Serialize, Clone, Default)]
struct RobotTomlView {
    pythonpath: Vec<String>,
    loglevel: Option<String>,
    logtitle: Option<String>,
    outputdir: Option<String>,
    variables: Vec<String>,
}

#[derive(Debug, Serialize)]
struct ShellResult {
    code: i32,
    output: String,
}

// PIDs of in-flight `robot` children, keyed by calling window label, so two
// windows can run suites concurrently and Stop only kills its own run.
// Killing is done by pid so `stop_run` never blocks on the runner's locks.
#[derive(Debug, Default)]
struct RunState(tokio::sync::Mutex<std::collections::HashMap<String, u32>>);

// Pending root folders for freshly opened windows: `open_new_window` stashes
// the target here under the new window's label, and the new window's frontend
// claims it once via `take_initial_root`. Keyed (not global) so concurrent
// window opens never hand each other the wrong folder.
#[derive(Debug, Default)]
struct NewWindowState {
    counter: std::sync::atomic::AtomicU64,
    pending: std::sync::Mutex<std::collections::HashMap<String, String>>,
}

/// Window label for the Nth secondary window (`main` is the first window).
fn workspace_label(n: u64) -> String {
    format!("workspace-{}", n)
}

/// Normalize an `open_new_window` target: trimmed, non-empty.
fn normalize_window_target(path: Option<String>) -> Option<String> {
    path.and_then(|p| {
        let t = p.trim().to_string();
        (!t.is_empty()).then_some(t)
    })
}

#[tauri::command]
async fn open_new_window(
    app: tauri::AppHandle,
    path: Option<String>,
    state: tauri::State<'_, NewWindowState>,
) -> Result<String, String> {
    let n = state
        .counter
        .fetch_add(1, std::sync::atomic::Ordering::Relaxed);
    let label = workspace_label(n);
    if let Some(target) = normalize_window_target(path) {
        let meta = tokio::fs::metadata(&target)
            .await
            .map_err(|e| format!("not a folder: {e}"))?;
        if !meta.is_dir() {
            return Err("not a folder: target is not a directory".into());
        }
        state
            .pending
            .lock()
            .map_err(|_| "window state poisoned".to_string())?
            .insert(label.clone(), target);
    }
    tauri::WebviewWindowBuilder::new(&app, &label, tauri::WebviewUrl::App("index.html".into()))
        .title("EasyRF")
        .inner_size(1400.0, 900.0)
        .build()
        .map_err(|e| e.to_string())?;
    Ok(label)
}

#[tauri::command]
async fn take_initial_root(
    window: tauri::Window,
    state: tauri::State<'_, NewWindowState>,
) -> Result<Option<String>, String> {
    Ok(state
        .pending
        .lock()
        .map_err(|_| "window state poisoned".to_string())?
        .remove(window.label()))
}

// In-flight AI stream requests by stream id, so Stop kills exactly its own
// curl without touching other windows' generations.
#[derive(Debug, Default)]
struct AiRunState(tokio::sync::Mutex<std::collections::HashMap<String, u32>>);

// In-flight shell commands by client run id, so a terminal pane can stop
// exactly its own command (Ctrl+C / Stop) without touching other panes.
#[derive(Debug, Default)]
struct ShellState(tokio::sync::Mutex<std::collections::HashMap<String, u32>>);

#[tauri::command]
async fn stop_run(window: tauri::Window, state: tauri::State<'_, RunState>) -> Result<String, String> {
    let pid = state.0.lock().await.remove(window.label());
    let pid = match pid {
        Some(p) => p,
        None => return Ok("no run in progress".into()),
    };
    kill_tree(pid).await
}

async fn kill_tree(pid: u32) -> Result<String, String> {
    #[cfg(windows)]
    let killer = tokio::process::Command::new("taskkill")
        .args(["/PID", &pid.to_string(), "/T", "/F"])
        .output()
        .await
        .map_err(|e| format!("stop failed: {e}"))?;
    #[cfg(not(windows))]
    let killer = tokio::process::Command::new("kill")
        .args(["-9", &format!("-{pid}")])
        .output()
        .await
        .map_err(|e| format!("stop failed: {e}"))?;
    if killer.status.success() {
        Ok(format!("stopped run (pid {pid})"))
    } else {
        Err(format!(
            "stop failed: {}",
            String::from_utf8_lossy(&killer.stderr).trim()
        ))
    }
}

/// Build the (url, headers, json body) for an AI chat call.
/// Pure: unit-tested without network.
///
/// `temperature` is clamped to 0..=2 (default 0.2), `max_tokens` to 128..=8192
/// (default 1024). `stream` switches OpenAI/Anthropic to SSE and Ollama to
/// NDJSON streaming.
fn ai_request_parts_full(
    provider: &str,
    endpoint: &str,
    model: &str,
    key: &str,
    system: &str,
    prompt: &str,
    temperature: Option<f64>,
    max_tokens: Option<u32>,
    stream: bool,
) -> Result<(String, Vec<String>, String), String> {
    let temp = temperature.unwrap_or(0.2);
    let temp = if temp.is_finite() { temp.clamp(0.0, 2.0) } else { 0.2 };
    // Round to 2 decimals so the body stays stable for tests/caching.
    let temp = (temp * 100.0).round() / 100.0;
    let max_toks = max_tokens.unwrap_or(1024).clamp(128, 8192);
    let ep = endpoint.trim().trim_end_matches('/');
    match provider {
        "ollama" => {
            let url = if ep.is_empty() { "http://localhost:11434/api/generate".into() } else { format!("{ep}/api/generate") };
            let body = serde_json::json!({
                "model": model,
                "prompt": format!("{system}\n\n{prompt}"),
                "stream": stream,
                "options": { "temperature": temp, "num_predict": max_toks },
            });
            Ok((url, vec!["Content-Type: application/json".into()], body.to_string()))
        }
        "openai" | "custom" => {
            if key.trim().is_empty() {
                return Err("an API key is required (enter it in the AI panel — it stays in memory, never saved)".into());
            }
            let base = if ep.is_empty() { "https://api.openai.com".into() } else { ep.to_string() };
            let url = format!("{base}/v1/chat/completions");
            let mut body = serde_json::json!({
                "model": model,
                "temperature": temp,
                "max_tokens": max_toks,
                "stream": stream,
                "messages": [
                    { "role": "system", "content": system },
                    { "role": "user", "content": prompt },
                ],
            });
            // Ask OpenAI-compatible servers to append a usage chunk to the
            // stream so cost tracking sees real token counts.
            if stream {
                if let Some(map) = body.as_object_mut() {
                    map.insert("stream_options".into(), serde_json::json!({"include_usage": true}));
                }
            }
            Ok((url, vec!["Content-Type: application/json".into(), format!("Authorization: Bearer {}", key.trim())], body.to_string()))
        }
        "anthropic" => {
            if key.trim().is_empty() {
                return Err("an API key is required (enter it in the AI panel — it stays in memory, never saved)".into());
            }
            let url = if ep.is_empty() { "https://api.anthropic.com/v1/messages".into() } else { format!("{ep}/v1/messages") };
            let body = serde_json::json!({
                "model": model,
                "max_tokens": max_toks,
                "temperature": temp,
                "stream": stream,
                "system": system,
                "messages": [{ "role": "user", "content": prompt }],
            });
            Ok((url, vec![
                "Content-Type: application/json".into(),
                format!("x-api-key: {}", key.trim()),
                "anthropic-version: 2023-06-01".into(),
            ], body.to_string()))
        }
        other => Err(format!("unknown AI provider: {other}")),
    }
}

/// Legacy 6-arg builder kept for unit tests: defaults temp 0.2 / 1024 tokens.
#[cfg_attr(not(test), allow(dead_code))]
fn ai_request_parts(provider: &str, endpoint: &str, model: &str, key: &str, system: &str, prompt: &str) -> Result<(String, Vec<String>, String), String> {
    ai_request_parts_full(provider, endpoint, model, key, system, prompt, None, None, false)
}

/// Extract the assistant text from a provider response. Kept for unit tests;
/// production paths use `ai_extract_full` (text + usage) directly.
#[cfg_attr(not(test), allow(dead_code))]
fn ai_extract_response(provider: &str, raw: &str) -> Result<String, String> {
    ai_extract_full(provider, raw).map(|(text, _, _)| text)
}

/// Token usage reported by a provider response. Zeros when unreported.
fn ai_extract_usage(provider: &str, v: &serde_json::Value) -> (u32, u32) {
    let num = |p: &str| v.pointer(p).and_then(|x| x.as_u64()).unwrap_or(0).min(u32::MAX as u64) as u32;
    match provider {
        "openai" | "custom" => (num("/usage/prompt_tokens"), num("/usage/completion_tokens")),
        "anthropic" => {
            let out = num("/usage/output_tokens");
            let inp = v
                .pointer("/message/usage/input_tokens")
                .and_then(|x| x.as_u64())
                .unwrap_or(0)
                .min(u32::MAX as u64) as u32;
            (inp.max(num("/usage/input_tokens")), out)
        }
        "ollama" => (num("/prompt_eval_count"), num("/eval_count")),
        _ => (0, 0),
    }
}

/// Fold a streamed usage payload into the running (prompt, completion) totals.
/// Takes the max of each so cumulative reports (Anthropic deltas, Ollama
/// final line, OpenAI usage chunk) converge on the true totals.
fn ai_accumulate_usage(provider: &str, line: &str, acc: &mut (u32, u32)) {
    let t = line.trim();
    if t.is_empty() {
        return;
    }
    let data = if provider == "ollama" {
        t
    } else {
        t.strip_prefix("data:").map(|s| s.trim()).unwrap_or(t)
    };
    if !(data.starts_with('{') && data.ends_with('}')) {
        return;
    }
    if let Ok(v) = serde_json::from_str::<serde_json::Value>(data) {
        let (p, c) = ai_extract_usage(provider, &v);
        if p > 0 || c > 0 {
            acc.0 = acc.0.max(p);
            acc.1 = acc.1.max(c);
        }
    }
}

/// Full extraction: assistant text + reported token usage.
fn ai_extract_full(provider: &str, raw: &str) -> Result<(String, u32, u32), String> {
    let v: serde_json::Value = serde_json::from_str(raw).map_err(|_| {
        let snippet: String = raw.chars().take(300).collect();
        format!("provider returned non-JSON: {snippet}")
    })?;
    if let Some(e) = v.get("error") {
        let msg = e.get("message").and_then(|m| m.as_str()).map(|s| s.to_string())
            .or_else(|| e.as_str().map(|s| s.to_string()));
        if let Some(msg) = msg {
            return Err(msg);
        }
    }
    let text = match provider {
        "ollama" => v.get("response").and_then(|r| r.as_str()).unwrap_or("").to_string(),
        "openai" | "custom" => v.pointer("/choices/0/message/content").and_then(|c| c.as_str()).unwrap_or("").to_string(),
        "anthropic" => v.get("content").and_then(|c| c.as_array())
            .map(|blocks| blocks.iter().filter_map(|b| b.get("text").and_then(|t| t.as_str())).collect::<Vec<_>>().join("\n"))
            .unwrap_or_default(),
        _ => String::new(),
    };
    if text.trim().is_empty() {
        let snippet: String = raw.chars().take(300).collect();
        return Err(format!("empty response from provider: {snippet}"));
    }
    // Cap so a runaway answer can't blow up the UI.
    let clipped: String = text.chars().take(6000).collect();
    let out = if clipped.len() < text.len() { format!("{clipped}\n…(truncated)") } else { clipped };
    let (p, c) = ai_extract_usage(provider, &v);
    Ok((out, p, c))
}

/// Extract a streamed text delta from one SSE/NDJSON line.
/// Returns `Some("")` for keep-alives (caller skips empty), `None` when the
/// line carries no text. Pure: unit-tested.
fn ai_parse_stream_line(provider: &str, line: &str, pending_event: &str) -> Option<String> {
    let t = line.trim();
    if t.is_empty() {
        return None;
    }
    match provider {
        "ollama" => {
            // NDJSON: {"response":"...","done":false}
            let v: serde_json::Value = serde_json::from_str(t).ok()?;
            if v.get("error").is_some() {
                return None;
            }
            v.get("response").and_then(|r| r.as_str()).map(|s| s.to_string())
        }
        "openai" | "custom" => {
            // SSE: `data: {...}` … `data: [DONE]`
            let data = t.strip_prefix("data:").map(|s| s.trim()).unwrap_or(t);
            if data == "[DONE]" {
                return None;
            }
            if !(data.starts_with('{') && data.ends_with('}')) {
                return None;
            }
            let v: serde_json::Value = serde_json::from_str(data).ok()?;
            v.pointer("/choices/0/delta/content")
                .and_then(|c| c.as_str())
                .map(|s| s.to_string())
                .or_else(|| {
                    // Some OpenAI-compatible servers stream `message` instead of `delta`.
                    v.pointer("/choices/0/message/content")
                        .and_then(|c| c.as_str())
                        .map(|s| s.to_string())
                })
        }
        "anthropic" => {
            // SSE: `event: content_block_delta` + `data: {"delta":{"text":"..."}}`
            if t.starts_with("event:") {
                return None;
            }
            let data = t.strip_prefix("data:").map(|s| s.trim()).unwrap_or(t);
            if !(data.starts_with('{') && data.ends_with('}')) {
                return None;
            }
            // Only text deltas carry answer content; ignore pings / stop events.
            if !pending_event.is_empty()
                && pending_event != "content_block_delta"
                && pending_event != "message_delta"
            {
                // Still allow message_delta text (rare), but skip pure stop events.
                if pending_event.contains("stop") || pending_event.contains("ping") {
                    return None;
                }
            }
            let v: serde_json::Value = serde_json::from_str(data).ok()?;
            v.pointer("/delta/text")
                .and_then(|x| x.as_str())
                .map(|s| s.to_string())
        }
        _ => None,
    }
}

#[derive(serde::Serialize)]
struct AiAnswer {
    text: String,
    prompt_tokens: u32,
    completion_tokens: u32,
}

#[tauri::command]
async fn ai_ask(
    provider: String,
    endpoint: String,
    model: String,
    key: String,
    system: String,
    prompt: String,
    temperature: Option<f64>,
    max_tokens: Option<u32>,
    request_id: Option<String>,
    state: tauri::State<'_, AiRunState>,
) -> Result<AiAnswer, String> {
    if prompt.trim().is_empty() {
        return Err("prompt is empty".into());
    }
    let (url, headers, body) = ai_request_parts_full(&provider, &endpoint, &model, &key, &system, &prompt, temperature, max_tokens, false)?;
    // System curl: no new dependencies, no browser CORS issues (notably Anthropic).
    let mut cmd = tokio::process::Command::new("curl");
    // If we time out waiting, dropping the future kills curl (no lingering requests).
    cmd.kill_on_drop(true);
    cmd.arg("-sS").arg("-m").arg("120").arg("-X").arg("POST").arg(&url);
    for h in &headers {
        cmd.arg("-H").arg(h);
    }
    cmd.arg("--data-binary").arg("@-")
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped());
    let mut child = cmd.spawn().map_err(|e| format!("could not start curl (is it installed?): {e}"))?;
    if let (Some(rid), Some(pid)) = (request_id.as_ref(), child.id()) {
        state.0.lock().await.insert(rid.clone(), pid);
    }
    use tokio::io::AsyncWriteExt;
    if let Some(mut stdin) = child.stdin.take() {
        if let Err(e) = stdin.write_all(body.as_bytes()).await {
            if let Some(rid) = request_id.as_ref() {
                state.0.lock().await.remove(rid);
            }
            return Err(e.to_string());
        }
    }
    let out = match tokio::time::timeout(std::time::Duration::from_secs(150), child.wait_with_output()).await {
        Ok(Ok(o)) => o,
        Ok(Err(e)) => {
            if let Some(rid) = request_id.as_ref() {
                state.0.lock().await.remove(rid);
            }
            return Err(e.to_string());
        }
        Err(_) => {
            // Timed out: the future (and its curl child via kill_on_drop) is
            // dropped here, so nothing lingers. Just untrack and report.
            if let Some(rid) = request_id.as_ref() {
                state.0.lock().await.remove(rid);
            }
            return Err("AI request timed out after 150s".to_string());
        }
    };
    if let Some(rid) = request_id.as_ref() {
        state.0.lock().await.remove(rid);
    }
    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr);
        let body_out = String::from_utf8_lossy(&out.stdout);
        let detail = if !body_out.trim().is_empty() { body_out.to_string() } else { err.to_string() };
        return Err(format!("request failed: {}", detail.chars().take(500).collect::<String>()));
    }
    let (text, prompt_tokens, completion_tokens) = ai_extract_full(&provider, &String::from_utf8_lossy(&out.stdout))?;
    Ok(AiAnswer { text, prompt_tokens, completion_tokens })
}

/// Streaming variant of `ai_ask`: same args + `stream_id`, emits `ai-chunk`
/// events (`{ stream_id, chunk }`) as deltas arrive, then a final
/// `{ stream_id, done: true, full }`. The frontend filters by `stream_id`
/// so stale generations are ignored after Stop / new question.
/// Falls back cleanly: on any streaming-protocol failure the caller should
/// retry the blocking `ai_ask` (old backend / odd proxy).
#[tauri::command]
async fn ai_ask_stream(
    provider: String,
    endpoint: String,
    model: String,
    key: String,
    system: String,
    prompt: String,
    temperature: Option<f64>,
    max_tokens: Option<u32>,
    stream_id: String,
    window: tauri::Window,
    state: tauri::State<'_, AiRunState>,
) -> Result<AiAnswer, String> {
    use tauri::Emitter;
    if prompt.trim().is_empty() {
        return Err("prompt is empty".into());
    }
    let (url, headers, body) =
        ai_request_parts_full(&provider, &endpoint, &model, &key, &system, &prompt, temperature, max_tokens, true)?;
    // `-N` disables curl buffering so SSE/NDJSON deltas flush immediately.
    // `kill_on_drop` reaps the child if the command is ever cancelled.
    let mut cmd = tokio::process::Command::new("curl");
    cmd.kill_on_drop(true);
    cmd.arg("-sS")
        .arg("-N")
        .arg("-m")
        .arg("150")
        .arg("-X")
        .arg("POST")
        .arg(&url);
    for h in &headers {
        cmd.arg("-H").arg(h);
    }
    cmd.arg("--data-binary")
        .arg("@-")
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped());
    let mut child = cmd
        .spawn()
        .map_err(|e| format!("could not start curl (is it installed?): {e}"))?;
    if let Some(pid) = child.id() {
        state.0.lock().await.insert(stream_id.clone(), pid);
    }
    use tokio::io::{AsyncBufReadExt, AsyncWriteExt};
    if let Some(mut stdin) = child.stdin.take() {
        stdin.write_all(body.as_bytes()).await.map_err(|e| e.to_string())?;
        // Close stdin so curl sends the request immediately.
        drop(stdin);
    }
    let mut full = String::new();
    let mut pending_event = String::new();
    let mut saw_chunk = false;
    let mut usage = (0u32, 0u32);
    if let Some(stdout) = child.stdout.take() {
        let mut lines = tokio::io::BufReader::new(stdout).lines();
        // Overall timeout: streaming answers must finish within ~170s.
        let deadline = tokio::time::Instant::now() + std::time::Duration::from_secs(170);
        loop {
            let next = tokio::time::timeout_at(deadline, lines.next_line()).await;
            let line = match next {
                Ok(Ok(Some(l))) => l,
                Ok(Ok(None)) => break, // EOF
                _ => break,            // timeout or read error
            };
            let t = line.trim();
            if t.is_empty() {
                continue;
            }
            if t.starts_with("event:") {
                pending_event = t["event:".len()..].trim().to_string();
                continue;
            }
            // Provider usage payloads ride along the stream (Ollama final
            // line, OpenAI usage chunk, Anthropic message_start/delta).
            ai_accumulate_usage(&provider, t, &mut usage);
            // Surface provider errors carried inside the stream.
            if t.contains("\"error\"") && t.contains("{") {
                if let Ok(v) = serde_json::from_str::<serde_json::Value>(
                    t.strip_prefix("data:").map(|s| s.trim()).unwrap_or(t),
                ) {
                    if let Some(e) = v.get("error") {
                        let msg = e
                            .get("message")
                            .and_then(|m| m.as_str())
                            .map(|s| s.to_string())
                            .or_else(|| e.as_str().map(|s| s.to_string()))
                            .unwrap_or_else(|| "provider stream error".to_string());
                        if full.is_empty() {
                            let _ = child.kill().await;
                            state.0.lock().await.remove(&stream_id);
                            return Err(msg);
                        }
                        break;
                    }
                }
            }
            if let Some(delta) = ai_parse_stream_line(&provider, t, &pending_event) {
                if delta.is_empty() {
                    continue;
                }
                full.push_str(&delta);
                // Cap so a runaway stream can't blow up the UI.
                if full.len() > 12000 {
                    full.truncate(12000);
                    full.push_str("\n…(truncated)");
                    let _ = window.emit(
                        "ai-chunk",
                        serde_json::json!({ "stream_id": stream_id, "chunk": "", "done": true, "full": full }),
                    );
                    break;
                }
                saw_chunk = true;
                let _ = window.emit(
                    "ai-chunk",
                    serde_json::json!({ "stream_id": stream_id, "chunk": delta }),
                );
            }
        }
    }
    let status_ok = child.wait().await.map(|s| s.success()).unwrap_or(false);
    state.0.lock().await.remove(&stream_id);
    if !saw_chunk {
        // No deltas parsed (proxy stripped SSE? old Ollama?): fall back to
        // the blocking call so the user still gets an answer.
        if !status_ok {
            return Err("streaming request failed (no data) — retry without streaming".into());
        }
        return Err("streaming gave no deltas — retry without streaming".into());
    }
    let clipped: String = full.chars().take(8000).collect();
    let out = if clipped.len() < full.len() {
        format!("{clipped}\n…(truncated)")
    } else {
        clipped
    };
    let _ = window.emit(
        "ai-chunk",
        serde_json::json!({ "stream_id": stream_id, "done": true, "full": out }),
    );
    Ok(AiAnswer { text: out, prompt_tokens: usage.0, completion_tokens: usage.1 })
}

/// Kill an in-flight `ai_ask_stream` curl by stream id. The frontend also
/// ignores late chunks, so this is purely about freeing the request.
#[tauri::command]
async fn ai_stop(stream_id: String, state: tauri::State<'_, AiRunState>) -> Result<String, String> {
    let pid = state.0.lock().await.remove(&stream_id);
    match pid {
        Some(p) => kill_tree(p).await,
        None => Ok("nothing running".into()),
    }
}

/// List locally installed models for local providers (Ollama `/api/tags`,
/// LM Studio `/v1/models`). Cloud providers return an empty list — the model
/// stays free text. Short timeout; never an error for the UI.
#[tauri::command]
async fn ai_models(provider: String, endpoint: String) -> Result<Vec<String>, String> {
    let ep = endpoint.trim().trim_end_matches('/');
    let url = match provider.as_str() {
        "ollama" => if ep.is_empty() { "http://localhost:11434/api/tags".into() } else { format!("{ep}/api/tags") },
        "lmstudio" => if ep.is_empty() { "http://localhost:1234/v1/models".into() } else { format!("{ep}/v1/models") },
        _ => return Ok(vec![]),
    };
    let out = tokio::process::Command::new("curl")
        .arg("-sS").arg("-m").arg("10").arg(url)
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .output()
        .await
        .map_err(|e| format!("could not start curl: {e}"))?;
    if !out.status.success() {
        return Err("local server not reachable".into());
    }
    let v: serde_json::Value = serde_json::from_str(&String::from_utf8_lossy(&out.stdout))
        .map_err(|_| "unexpected model list response".to_string())?;
    let mut names: Vec<String> = match provider.as_str() {
        "ollama" => v.get("models").and_then(|m| m.as_array()).map(|a| {
            a.iter().filter_map(|m| m.get("name").and_then(|n| n.as_str()).map(|s| s.to_string())).collect()
        }).unwrap_or_default(),
        _ => v.get("data").and_then(|m| m.as_array()).map(|a| {
            a.iter().filter_map(|m| m.get("id").and_then(|n| n.as_str()).map(|s| s.to_string())).collect()
        }).unwrap_or_default(),
    };
    names.sort();
    names.truncate(50);
    Ok(names)
}

/// Minimal round-trip check: tiny prompt, short timeout. Returns a short
/// confirmation with real token counts, or a clean provider error.
#[tauri::command]
async fn ai_test(provider: String, endpoint: String, model: String, key: String) -> Result<String, String> {
    let (url, headers, body) = ai_request_parts_full(
        &provider, &endpoint, &model, &key,
        "Reply with exactly: ok", "ping", Some(0.0), Some(64), false,
    )?;
    let mut cmd = tokio::process::Command::new("curl");
    cmd.arg("-sS").arg("-m").arg("30").arg("-X").arg("POST").arg(&url);
    for h in &headers {
        cmd.arg("-H").arg(h);
    }
    cmd.arg("--data-binary").arg("@-")
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped());
    let mut child = cmd.spawn().map_err(|e| format!("could not start curl (is it installed?): {e}"))?;
    use tokio::io::AsyncWriteExt;
    if let Some(mut stdin) = child.stdin.take() {
        stdin.write_all(body.as_bytes()).await.map_err(|e| e.to_string())?;
    }
    let out = tokio::time::timeout(std::time::Duration::from_secs(35), child.wait_with_output())
        .await
        .map_err(|_| "connection test timed out after 35s".to_string())?
        .map_err(|e| e.to_string())?;
    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr);
        let body_out = String::from_utf8_lossy(&out.stdout);
        let detail = if !body_out.trim().is_empty() { body_out.to_string() } else { err.to_string() };
        return Err(format!("request failed: {}", detail.chars().take(300).collect::<String>()));
    }
    let (text, p, c) = ai_extract_full(&provider, &String::from_utf8_lossy(&out.stdout))?;
    Ok(format!("{} ({}+{} tok)", text.chars().take(120).collect::<String>(), p, c))
}

#[tauri::command]
async fn run_shell(project_root: String, command: String) -> Result<ShellResult, String> {
    shell_exec(project_root, command, None, None).await
}

/// Tracked shell run: the child pid is stored under `run_id` so `stop_shell`
/// can kill exactly this command (terminal Ctrl+C / Stop button).
#[tauri::command]
async fn run_shell_tracked(
    project_root: String,
    command: String,
    run_id: String,
    state: tauri::State<'_, ShellState>,
) -> Result<ShellResult, String> {
    shell_exec(project_root, command, Some(run_id), Some(&state.0)).await
}

/// Kill a tracked shell command started via `run_shell_tracked`.
#[tauri::command]
async fn stop_shell(run_id: String, state: tauri::State<'_, ShellState>) -> Result<String, String> {
    let pid = state.0.lock().await.remove(&run_id);
    match pid {
        Some(p) => kill_tree(p).await,
        None => Ok("nothing running".into()),
    }
}

async fn shell_exec(
    project_root: String,
    command: String,
    run_id: Option<String>,
    shells: Option<&tokio::sync::Mutex<std::collections::HashMap<String, u32>>>,
) -> Result<ShellResult, String> {
    if command.trim().is_empty() {
        return Err("empty command".into());
    }
    #[cfg(windows)]
    let (sh, flag) = ("cmd", "/C");
    #[cfg(not(windows))]
    let (sh, flag) = ("sh", "-c");
    let mut cmd = tokio::process::Command::new(sh);
    cmd.arg(flag)
        .arg(&command)
        .current_dir(&project_root)
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped());
    #[cfg(not(windows))]
    {
        // Own process group so stop_shell kills the whole tree (and so the
        // `kill -PID` group kill below can't hit the app itself).
        cmd.process_group(0);
    }
    let child = cmd.spawn().map_err(|e| e.to_string())?;
    if let (Some(id), Some(map), Some(pid)) = (run_id.as_ref(), shells, child.id()) {
        map.lock().await.insert(id.clone(), pid);
    }
    let out = child.wait_with_output().await.map_err(|e| e.to_string())?;
    if let (Some(id), Some(map)) = (run_id.as_ref(), shells) {
        map.lock().await.remove(id);
    }
    let mut s = String::from_utf8_lossy(&out.stdout).to_string();
    let err = String::from_utf8_lossy(&out.stderr);
    if !err.is_empty() {
        s.push_str(&err);
    }
    // Cap output so a runaway listing can't blow up the UI.
    if s.len() > 20000 {
        let skip = s.len() - 20000;
        s = format!("…(truncated {skip} chars)\n{}", &s[skip..]);
    }
    Ok(ShellResult { code: out.status.code().unwrap_or(-1), output: s })
}

async fn run_git(project_root: &str, args: &[&str]) -> Result<String, String> {
    let out = tokio::process::Command::new("git")
        .current_dir(project_root)
        .args(args)
        .output()
        .await
        .map_err(|e| format!("git not runnable: {e}"))?;
    let mut s = String::from_utf8_lossy(&out.stdout).trim().to_string();
    let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
    if !err.is_empty() {
        if !s.is_empty() {
            s.push('\n');
        }
        s.push_str(&err);
    }
    if !out.status.success() {
        return Err(format!("git {} failed:\n{s}", args.join(" ")));
    }
    Ok(s)
}

/// `git init` + initial commit (+ optional remote) for a fresh scaffold.
#[tauri::command]
async fn git_init(
    project_root: String,
    remote: Option<String>,
    author: Option<String>,
    email: Option<String>,
    branch: Option<String>,
) -> Result<String, String> {
    let mut log = Vec::new();
    // Already a repo (or nested in one)? `git rev-parse` decides: init only when needed.
    let inside = tokio::process::Command::new("git")
        .current_dir(&project_root)
        .args(["rev-parse", "--is-inside-work-tree"])
        .output()
        .await
        .map(|o| o.status.success())
        .unwrap_or(false);
    if !inside {
        // Prefer `init -b <branch>`; fall back to plain init on older git.
        let br = branch.unwrap_or_else(|| "main".to_string());
        let br = br.trim().to_string();
        let init_ok = if br.is_empty() || br == "-" {
            run_git(&project_root, &["init"]).await.is_ok()
        } else {
            run_git(&project_root, &["init", "-b", &br])
                .await
                .map(|_| true)
                .unwrap_or_else(|_| false)
                || run_git(&project_root, &["init"]).await.is_ok()
        };
        if init_ok {
            log.push(format!("initialized git repo{}", if br.is_empty() || br == "-" { String::new() } else { format!(" on branch '{br}'") }));
        } else {
            return Err("git init failed".into());
        }
    } else {
        log.push("already inside a git work tree — skipping init".to_string());
    }
    log.push(run_git(&project_root, &["add", "-A"]).await?);
    let who_name = author.unwrap_or_default();
    let who_email = email.unwrap_or_default();
    let (cname, cemail) = (
        if who_name.trim().is_empty() { "EasyRF".to_string() } else { who_name.trim().to_string() },
        if who_email.trim().is_empty() { "easyrf@local".to_string() } else { who_email.trim().to_string() },
    );
    // Empty repo / nothing to commit is fine (e.g. global excludes).
    match run_git(
        &project_root,
        &[
            "-c",
            &format!("user.name={cname}"),
            "-c",
            &format!("user.email={cemail}"),
            "commit",
            "-m",
            "Initial commit from EasyRF template",
            "--quiet",
        ],
    )
    .await
    {
        Ok(_) => log.push("initial commit created".to_string()),
        Err(e) if e.contains("nothing to commit") => log.push("nothing to commit".to_string()),
        Err(e) => return Err(e),
    }
    if let Some(r) = remote {
        let r = r.trim().to_string();
        if !r.is_empty() {
            log.push(run_git(&project_root, &["remote", "add", "origin", &r]).await?);
            log.push(format!("remote origin -> {r}"));
        }
    }
    Ok(log.join("\n"))
}

#[derive(Debug, Serialize, Clone)]
struct GitFile {
    path: String,
    /// Porcelain XY code, e.g. "M ", " M", "A ", "R ", "??".
    code: String,
}

#[derive(Debug, Serialize)]
struct GitStatus {
    branch: String,
    ahead: usize,
    behind: usize,
    staged: Vec<GitFile>,
    unstaged: Vec<GitFile>,
    untracked: Vec<String>,
    clean: bool,
}

#[derive(Debug, Serialize, Clone)]
struct GitCommit {
    hash: String,
    author: String,
    date: String,
    message: String,
}

#[derive(Debug, Serialize, Clone)]
struct GitBranch {
    name: String,
    current: bool,
}

#[derive(Debug, Serialize, Clone)]
struct GraphCommit {
    hash: String,
    parents: Vec<String>,
    refs: Vec<String>,
    author: String,
    date: String,
    message: String,
}

/// Commit history with parent links + ref decorations for the graph view.
#[tauri::command]
async fn git_graph(project_root: String, cap: Option<usize>) -> Result<Vec<GraphCommit>, String> {
    if !git_in_repo(&project_root) {
        return Err("not a git repository — initialize it first".into());
    }
    let n = cap.unwrap_or(60).clamp(1, 200).to_string();
    let out = run_git(
        &project_root,
        &["log", "--all", "--topo-order", &format!("-n{n}"), "--pretty=format:%H%x1f%P%x1f%D%x1f%an%x1f%ad%x1f%s", "--date=short"],
    )
    .await?;
    Ok(out
        .lines()
        .filter_map(|l| {
            let mut p = l.split('\u{1f}');
            let hash = p.next()?.to_string();
            if hash.is_empty() {
                return None;
            }
            let parents = p.next().unwrap_or("").split_whitespace().map(|s| s.to_string()).collect();
            let refs = p
                .next()
                .unwrap_or("")
                .split(", ")
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect();
            Some(GraphCommit {
                hash,
                parents,
                refs,
                author: p.next().unwrap_or("").to_string(),
                date: p.next().unwrap_or("").to_string(),
                message: p.next().unwrap_or("").to_string(),
            })
        })
        .collect())
}

#[derive(Debug, Serialize, Clone)]
struct GitChangedFile {
    status: String,
    path: String,
    old_path: Option<String>,
}

/// Files touched by one commit (`git show --name-status`).
#[tauri::command]
async fn git_commit_files(project_root: String, hash: String) -> Result<Vec<GitChangedFile>, String> {
    let h = hash.trim();
    if h.is_empty() || h.len() > 40 || !h.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err("invalid commit hash".into());
    }
    let out = run_git(&project_root, &["show", "--no-color", "--format=", "--name-status", h]).await?;
    Ok(out
        .lines()
        .filter_map(|l| {
            let mut p = l.split('\t');
            let code = p.next()?.trim().to_string();
            let status = code.chars().next()?.to_string();
            if !"ADMRC".contains(&status) {
                return None;
            }
            if status == "R" || status == "C" {
                let old = p.next()?.to_string();
                let path = p.next()?.to_string();
                if path.is_empty() {
                    return None;
                }
                Some(GitChangedFile { status, path, old_path: Some(old) })
            } else {
                let path = p.next()?.to_string();
                if path.is_empty() {
                    return None;
                }
                Some(GitChangedFile { status, path, old_path: None })
            }
        })
        .collect())}

fn git_in_repo(project_root: &str) -> bool {
    std::process::Command::new("git")
        .current_dir(project_root)
        .args(["rev-parse", "--is-inside-work-tree"])
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

/// Structured `git status` for the Git panel. Errors when not a repo.
#[tauri::command]
async fn git_status(project_root: String) -> Result<GitStatus, String> {
    if !git_in_repo(&project_root) {
        return Err("not a git repository — initialize it first".into());
    }
    let out = run_git(&project_root, &["status", "--porcelain=v1", "-b", "--untracked-files=normal"]).await?;
    let mut st = GitStatus { branch: String::new(), ahead: 0, behind: 0, staged: vec![], unstaged: vec![], untracked: vec![], clean: true };
    for line in out.lines() {
        if let Some(head) = line.strip_prefix("## ") {
            // e.g. "main...origin/main [ahead 2, behind 1]" or "main" or "No commits yet on main"
            let head = head.strip_prefix("No commits yet on ").unwrap_or(head);
            let branch = head.split("...").next().unwrap_or(head);
            st.branch = branch.trim().to_string();
            for part in head.split([',', '[', ']']) {
                let p = part.trim();
                if let Some(n) = p.strip_prefix("ahead ") {
                    st.ahead = n.trim().parse().unwrap_or(0);
                } else if let Some(n) = p.strip_prefix("behind ") {
                    st.behind = n.trim().parse().unwrap_or(0);
                }
            }
            continue;
        }
        if line.len() < 4 {
            continue;
        }
        let (code, mut path) = line.split_at(2);
        path = path.trim();
        // Renames look like "R  old -> new".
        let path = path.split(" -> ").last().unwrap_or(path).trim().to_string();
        if path.is_empty() {
            continue;
        }
        st.clean = false;
        let x = code.chars().next().unwrap_or(' ');
        let y = code.chars().nth(1).unwrap_or(' ');
        if code == "??" {
            st.untracked.push(path);
        } else {
            if x != ' ' {
                st.staged.push(GitFile { path: path.clone(), code: code.to_string() });
            }
            if y != ' ' {
                st.unstaged.push(GitFile { path, code: code.to_string() });
            }
        }
    }
    st.staged.sort_by(|a, b| a.path.cmp(&b.path));
    st.unstaged.sort_by(|a, b| a.path.cmp(&b.path));
    st.untracked.sort();
    Ok(st)
}

#[tauri::command]
async fn git_log(project_root: String, cap: Option<usize>) -> Result<Vec<GitCommit>, String> {
    if !git_in_repo(&project_root) {
        return Err("not a git repository — initialize it first".into());
    }
    let n = cap.unwrap_or(20).clamp(1, 100).to_string();
    let out = run_git(&project_root, &["log", &format!("-n{n}"), "--pretty=format:%H%x1f%an%x1f%ad%x1f%s", "--date=short"]).await?;
    Ok(out
        .lines()
        .filter_map(|l| {
            let mut p = l.split('\u{1f}');
            Some(GitCommit {
                hash: p.next()?.to_string(),
                author: p.next().unwrap_or("").to_string(),
                date: p.next().unwrap_or("").to_string(),
                message: p.next().unwrap_or("").to_string(),
            })
        })
        .collect())
}

#[tauri::command]
async fn git_stage(project_root: String, paths: Vec<String>) -> Result<String, String> {
    if paths.is_empty() {
        run_git(&project_root, &["add", "-A"]).await
    } else {
        let mut args = vec!["add", "--"];
        args.extend(paths.iter().map(|s| s.as_str()));
        run_git(&project_root, &args).await
    }
}

#[tauri::command]
async fn git_unstage(project_root: String, paths: Vec<String>) -> Result<String, String> {
    if paths.is_empty() {
        run_git(&project_root, &["reset"]).await
    } else {
        let mut args = vec!["reset", "--"];
        args.extend(paths.iter().map(|s| s.as_str()));
        run_git(&project_root, &args).await
    }
}

#[tauri::command]
async fn git_commit(project_root: String, message: String, author: Option<String>, email: Option<String>) -> Result<String, String> {
    let msg = message.trim();
    if msg.is_empty() {
        return Err("commit message is empty".into());
    }
    let who = author.map(|a| a.trim().to_string()).filter(|a| !a.is_empty()).unwrap_or_else(|| "EasyRF".to_string());
    let mail = email.map(|e| e.trim().to_string()).filter(|e| !e.is_empty()).unwrap_or_else(|| "easyrf@local".to_string());
    run_git(
        &project_root,
        &["-c", &format!("user.name={who}"), "-c", &format!("user.email={mail}"), "commit", "-m", msg],
    )
    .await
}

#[tauri::command]
async fn git_push(project_root: String) -> Result<String, String> {
    run_git(&project_root, &["push"]).await
}

#[tauri::command]
async fn git_pull(project_root: String) -> Result<String, String> {
    run_git(&project_root, &["pull", "--ff-only"]).await
}

#[tauri::command]
async fn git_branches(project_root: String) -> Result<Vec<GitBranch>, String> {
    if !git_in_repo(&project_root) {
        return Err("not a git repository — initialize it first".into());
    }
    let out = run_git(&project_root, &["branch", "--format=%(refname:short)%00%(HEAD)"]).await?;
    let mut branches: Vec<GitBranch> = out
        .lines()
        .filter_map(|l| {
            let (name, head) = l.split_once('\0')?;
            let name = name.trim().to_string();
            if name.is_empty() {
                return None;
            }
            Some(GitBranch { name, current: head.trim() == "*" })
        })
        .collect();
    branches.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(branches)
}

#[tauri::command]
async fn git_checkout(project_root: String, branch: String, create: bool) -> Result<String, String> {
    let br = branch.trim();
    if br.is_empty() || br.contains("..") || br.contains('~') || br.contains('^') || br.contains(':') || br.contains(' ') {
        return Err(format!("invalid branch name: {br}"));
    }
    if create {
        run_git(&project_root, &["checkout", "-b", br]).await
    } else {
        run_git(&project_root, &["checkout", br]).await
    }
}

#[tauri::command]
async fn git_diff(project_root: String, path: Option<String>, staged: bool) -> Result<String, String> {
    let mut args: Vec<&str> = vec!["diff", "--no-color"];
    if staged {
        args.push("--staged");
    }
    let owned;
    if let Some(p) = path.as_ref().filter(|p| !p.trim().is_empty()) {
        args.push("--");
        owned = p.clone();
        args.push(&owned);
    }
    let mut s = run_git(&project_root, &args).await?;
    if s.len() > 20000 {
        s = format!("{}…(truncated, {} chars total)", &s[..20000], s.len());
    }
    Ok(s)
}

/// Discard worktree + staged changes for the given paths (unstaged restore
/// to HEAD). Untracked files are never touched — no data loss beyond the
/// confirmed edit loss.
#[tauri::command]
async fn git_discard(project_root: String, paths: Vec<String>) -> Result<String, String> {
    let clean: Vec<&str> = paths.iter().map(|s| s.trim()).filter(|s| !s.is_empty()).collect();
    if clean.is_empty() {
        return Err("no paths given".into());
    }
    let mut args = vec!["restore", "--source=HEAD", "--staged", "--worktree", "--"];
    args.extend(clean);
    run_git(&project_root, &args).await
}

#[derive(Debug, Serialize, Clone)]
struct GitStash {
    index: usize,
    message: String,
}

#[tauri::command]
async fn git_stash_list(project_root: String) -> Result<Vec<GitStash>, String> {
    if !git_in_repo(&project_root) {
        return Err("not a git repository — initialize it first".into());
    }
    let out = run_git(&project_root, &["stash", "list", "--pretty=format:%gd%x1f%s"]).await?;
    Ok(out
        .lines()
        .filter_map(|l| {
            let (name, msg) = l.split_once('\u{1f}').unwrap_or((l, ""));
            let index = name.strip_prefix("stash@{")?.strip_suffix('}')?.parse().ok()?;
            Some(GitStash { index, message: msg.to_string() })
        })
        .collect())
}

#[tauri::command]
async fn git_stash_push(project_root: String, message: Option<String>) -> Result<String, String> {
    let msg = message.map(|m| m.trim().to_string()).filter(|m| !m.is_empty());
    let mut args = vec!["stash", "push", "-u"];
    let owned;
    if let Some(m) = msg.as_ref() {
        args.push("-m");
        owned = m.clone();
        args.push(&owned);
    }
    run_git(&project_root, &args).await
}

#[tauri::command]
async fn git_stash_pop(project_root: String) -> Result<String, String> {
    run_git(&project_root, &["stash", "pop"]).await
}

#[tauri::command]
async fn git_stash_apply(project_root: String, index: Option<usize>) -> Result<String, String> {
    match index {
        Some(i) => run_git(&project_root, &["stash", "apply", &format!("stash@{{{i}}}")]).await,
        None => run_git(&project_root, &["stash", "apply"]).await,
    }
}

#[tauri::command]
async fn git_stash_drop(project_root: String, index: Option<usize>) -> Result<String, String> {
    match index {
        Some(i) => run_git(&project_root, &["stash", "drop", &format!("stash@{{{i}}}")]).await,
        None => run_git(&project_root, &["stash", "clear"]).await,
    }
}

/// Amend the last commit. Empty message keeps the old one (--no-edit).
#[tauri::command]
async fn git_amend(project_root: String, message: Option<String>) -> Result<String, String> {
    let msg = message.map(|m| m.trim().to_string()).filter(|m| !m.is_empty());
    let mut args = vec!["-c", "user.name=EasyRF", "-c", "user.email=easyrf@local", "commit", "--amend"];
    let owned;
    if let Some(m) = msg.as_ref() {
        args.push("-m");
        owned = m.clone();
        args.push(&owned);
    } else {
        args.push("--no-edit");
    }
    run_git(&project_root, &args).await
}

/// Undo the last commit but keep its changes staged.
#[tauri::command]
async fn git_uncommit(project_root: String) -> Result<String, String> {
    run_git(&project_root, &["reset", "--soft", "HEAD~1"]).await
}

#[tauri::command]
async fn git_revert(project_root: String, hash: String) -> Result<String, String> {
    let h = hash.trim();
    if h.is_empty() || h.len() > 40 || !h.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err("invalid commit hash".into());
    }
    run_git(&project_root, &["revert", "--no-edit", h]).await
}

#[tauri::command]
async fn git_fetch(project_root: String) -> Result<String, String> {
    run_git(&project_root, &["fetch"]).await
}

#[tauri::command]
async fn git_push_upstream(project_root: String) -> Result<String, String> {
    run_git(&project_root, &["push", "-u", "origin", "HEAD"]).await
}

#[tauri::command]
async fn git_push_tags(project_root: String) -> Result<String, String> {
    run_git(&project_root, &["push", "--tags"]).await
}

#[derive(Debug, Serialize, Clone)]
struct ApiHeader {
    name: String,
    value: String,
}

/// Split a captured header dump into (status, reason, headers), following
/// redirects by keeping the LAST complete block. Pure: unit-tested.
fn parse_headers_block(raw: &str) -> (u16, String, Vec<ApiHeader>) {
    let mut out = (0u16, String::new(), Vec::new());
    for block in raw.split("\r\n\r\n").filter(|b| !b.trim().is_empty()) {
        let mut lines = block.lines();
        let status_line = lines.next().unwrap_or("");
        let mut parts = status_line.splitn(3, ' ');
        parts.next();
        if let Some(code) = parts.next().and_then(|c| c.parse::<u16>().ok()) {
            let mut headers = Vec::new();
            for l in lines {
                if let Some((n, v)) = l.split_once(':') {
                    let n = n.trim().to_string();
                    if !n.is_empty() {
                        headers.push(ApiHeader { name: n, value: v.trim().to_string() });
                    }
                }
            }
            out = (code, parts.next().unwrap_or("").trim().to_string(), headers);
        }
    }
    out
}

#[derive(Debug, Serialize, Clone)]
struct ApiTimings {
    dns_ms: i64,
    tcp_ms: i64,
    tls_ms: i64,
    ttfb_ms: i64,
    total_ms: i64,
}

#[derive(Debug, Serialize)]
struct ApiResponse {
    status: u16,
    status_text: String,
    elapsed_ms: i64,
    size: usize,
    timings: ApiTimings,
    headers: Vec<ApiHeader>,
    body: String,
}

/// Parse curl -w timing output: "code namelookup connect appconnect starttransfer total".
fn parse_curl_stats(raw: &str) -> (u16, ApiTimings) {
    let parts: Vec<&str> = raw.trim().split_whitespace().collect();
    let num = |i: usize| parts.get(i).and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
    let ms = |s: f64| (s * 1000.0).round() as i64;
    let code = parts.first().and_then(|s| s.parse::<u16>().ok()).unwrap_or(0);
    let (dns, tcp, tls, ttfb, total) = (num(1), num(2), num(3), num(4), num(5));
    (
        code,
        ApiTimings {
            dns_ms: ms(dns),
            tcp_ms: ms(tcp.max(0.0) - dns.max(0.0)),
            tls_ms: ms(tls.max(0.0) - tcp.max(0.0)),
            ttfb_ms: ms(ttfb.max(0.0) - tls.max(tcp).max(0.0)),
            total_ms: ms(total),
        },
    )
}

/// Percent-encode a query key/value (RFC 3986 unreserved set kept as-is).
fn url_encode(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for b in s.bytes() {
        if b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~') {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

fn build_url(base: &str, query: &[(String, String)]) -> String {
    if query.is_empty() {
        return base.to_string();
    }
    let qs: Vec<String> = query
        .iter()
        .filter(|(k, _)| !k.trim().is_empty())
        .map(|(k, v)| format!("{}={}", url_encode(k.trim()), url_encode(v)))
        .collect();
    if qs.is_empty() {
        return base.to_string();
    }
    let sep = if base.contains('?') { "&" } else { "?" };
    format!("{base}{sep}{}", qs.join("&"))
}

/// Send one HTTP request via system curl (no browser CORS limits) and return
/// the response. Used by the Postman-style API client for connection testing.
#[tauri::command]
async fn api_send(
    method: String,
    url: String,
    headers: Vec<(String, String)>,
    query: Vec<(String, String)>,
    body: Option<String>,
    timeout_secs: Option<u64>,
) -> Result<ApiResponse, String> {
    let m = method.trim().to_uppercase();
    if m.is_empty() {
        return Err("HTTP method is required".into());
    }
    let full_url = build_url(url.trim(), &query);
    if !(full_url.starts_with("http://") || full_url.starts_with("https://")) {
        return Err("URL must start with http:// or https://".into());
    }
    let timeout = timeout_secs.unwrap_or(30).clamp(1, 300).to_string();
    let nonce = format!("easyrf-api-{}-{}", std::process::id(), std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0));
    let tmp = std::env::temp_dir();
    let head_path = tmp.join(format!("{nonce}.headers"));
    let body_path = tmp.join(format!("{nonce}.body"));
    let stat_path = tmp.join(format!("{nonce}.stats"));
    let mut cmd = tokio::process::Command::new("curl");
    cmd.arg("-sS")
        .arg("-m").arg(&timeout)
        .arg("-X").arg(&m)
        .arg("--max-redirs").arg("5")
        .arg("-L")
        .arg("-D").arg(&head_path)
        .arg("-o").arg(&body_path)
        .arg("-w").arg("%{http_code} %{time_namelookup} %{time_connect} %{time_appconnect} %{time_starttransfer} %{time_total}");
    let mut owned: Vec<String> = Vec::new();
    for (k, v) in &headers {
        if k.trim().is_empty() {
            continue;
        }
        owned.push(format!("{}: {}", k.trim(), v.trim()));
    }
    for h in &owned {
        cmd.arg("-H").arg(h);
    }
    let mut owned_body = String::new();
    if let Some(b) = body.as_ref().filter(|b| !b.is_empty()) {
        owned_body = b.clone();
        cmd.arg("--data-binary").arg("@-");
        cmd.stdin(std::process::Stdio::piped());
    }
    cmd.arg(&full_url);
    cmd.stdout(std::process::Stdio::piped());
    let mut child = cmd.spawn().map_err(|e| format!("could not start curl (is it installed?): {e}"))?;
    if !owned_body.is_empty() {
        use tokio::io::AsyncWriteExt;
        if let Some(mut stdin) = child.stdin.take() {
            stdin.write_all(owned_body.as_bytes()).await.map_err(|e| e.to_string())?;
        }
    }
    let t0 = std::time::Instant::now();
    let out = tokio::time::timeout(std::time::Duration::from_secs(330), child.wait_with_output())
        .await
        .map_err(|_| "request timed out".to_string())?
        .map_err(|e| e.to_string())?;
    let elapsed_ms = t0.elapsed().as_millis() as i64;
    if !out.status.success() {
        let detail = String::from_utf8_lossy(&out.stderr);
        let _ = std::fs::remove_file(&head_path);
        let _ = std::fs::remove_file(&body_path);
        let _ = std::fs::remove_file(&stat_path);
        return Err(format!("request failed: {}", detail.trim().chars().take(500).collect::<String>()));
    }
    let _ = std::fs::write(&stat_path, &out.stdout);
    // Status + headers (last block wins after redirects).
    let (mut status, status_text, resp_headers) = match std::fs::read_to_string(&head_path) {
        Ok(raw) => parse_headers_block(&raw),
        Err(_) => (0, String::new(), Vec::new()),
    };
    let (w_code, timings) = match std::fs::read_to_string(&stat_path) {
        Ok(raw) => parse_curl_stats(&raw),
        Err(_) => (0, ApiTimings { dns_ms: 0, tcp_ms: 0, tls_ms: 0, ttfb_ms: 0, total_ms: elapsed_ms }),
    };
    if status == 0 {
        status = w_code;
    }
    let elapsed = if timings.total_ms > 0 { timings.total_ms } else { elapsed_ms };
    let body_bytes = std::fs::read(&body_path).unwrap_or_default();
    let _ = std::fs::remove_file(&head_path);
    let _ = std::fs::remove_file(&body_path);
    let _ = std::fs::remove_file(&stat_path);
    let size = body_bytes.len();
    Ok(ApiResponse {
        status,
        status_text,
        elapsed_ms: elapsed,
        size,
        timings,
        headers: resp_headers,
        body: String::from_utf8_lossy(&body_bytes).to_string(),
    })
}

#[tauri::command]
async fn create_stub_file(path: String) -> Result<String, String> {
    let p = PathBuf::from(&path);
    if p.exists() {
        return Ok(format!("already exists: {path}"));
    }
    if let Some(parent) = p.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
    }
    let ext = p.extension().and_then(|s| s.to_str()).unwrap_or("");
    let stub = match ext {
        "resource" => "*** Settings ***\n\n\n*** Keywords ***\n",
        "robot" => "*** Settings ***\n\n\n*** Test Cases ***\n",
        _ => "",
    };
    std::fs::write(&p, stub).map_err(|e| e.to_string())?;
    Ok(format!("created: {path}"))
}

#[derive(Debug, Serialize, Clone)]
struct TodoItem {
    file: String,
    line: usize,
    kind: String,
    text: String,
}

/// Inline-note tracking (# TODO / FIXME / NOTE / HACK / XXX / BUG) across
/// project text files. Powers the Notes panel's TODO tab.
#[tauri::command]
async fn scan_todos(project_root: String, cap: Option<usize>) -> Result<Vec<TodoItem>, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let limit = cap.unwrap_or(500).clamp(1, 2000);
    let mut files = Vec::new();
    collect_files_with_exts(&root, &root, &mut files, 2000, &["robot", "resource", "py", "toml", "md", "sh", "args"]);
    let mut out = Vec::new();
    for f in files {
        if out.len() >= limit {
            break;
        }
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue, // binary / unreadable
        };
        let rel = f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/");
        for (idx, line) in content.lines().enumerate() {
            if out.len() >= limit {
                break;
            }
            let Some(h) = line.find('#') else { continue };
            let after = line[h + 1..].trim_start();
            let word: String = after.chars().take_while(|c| c.is_ascii_alphabetic()).collect();
            let kind = match word.to_uppercase().as_str() {
                "TODO" => "TODO",
                "FIXME" => "FIXME",
                "NOTE" => "NOTE",
                "HACK" => "HACK",
                "XXX" => "XXX",
                "BUG" => "BUG",
                _ => continue,
            };
            let mut text: String = after[word.len()..].trim_start_matches(':').trim().chars().take(200).collect();
            if text.is_empty() {
                text = kind.to_string();
            }
            out.push(TodoItem { file: rel.clone(), line: idx + 1, kind: kind.to_string(), text });
        }
    }
    Ok(out)
}

#[tauri::command]
async fn git_show(project_root: String, hash: String) -> Result<String, String> {
    let h = hash.trim();
    if h.is_empty() || h.len() > 40 || !h.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err("invalid commit hash".into());
    }
    let mut s = run_git(&project_root, &["show", "--no-color", "--stat", "--oneline", h]).await?;
    s.push_str(&run_git(&project_root, &["show", "--no-color", "--format=", h]).await?);
    if s.len() > 20000 {
        s = format!("{}…(truncated, {} chars total)", &s[..20000], s.len());
    }
    Ok(s)
}

/// One commit in a file's timeline. `path` is the file's name *at that
/// commit* (rename-aware via `--follow`); `renamed_from` is set only on the
/// commit that performed the rename. Extra fields are additive: older
/// frontends that only read hash/author/date/message keep working.
#[derive(Debug, Serialize, Clone)]
struct GitFileCommit {
    hash: String,
    author: String,
    date: String,
    message: String,
    path: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    renamed_from: Option<String>,
}

/// Shared validation for repo-relative file paths (no absolutes, no
/// traversal, no URLs). Returns the normalized `a/b/c` form.
fn validate_rel_path(rel_path: &str) -> Result<String, String> {
    let raw = rel_path.trim().replace('\\', "/");
    // Absolute paths are refused before normalization (which would strip
    // the leading slash and disguise them as relative).
    if raw.starts_with('/') {
        return Err("invalid path".into());
    }
    // Windows absolute (`C:/…`) and drive-relative (`C:x`) forms.
    if raw.len() >= 2 && raw.as_bytes()[1] == b':' && raw.as_bytes()[0].is_ascii_alphabetic() {
        return Err("invalid path".into());
    }
    // URLs are refused before normalization collapses the double slash.
    if raw.contains("://") {
        return Err("invalid path".into());
    }
    // Collapse accidental duplicate slashes (drag paths, Windows joins).
    let mut norm = String::with_capacity(raw.len());
    for part in raw.split('/') {
        if part.is_empty() {
            continue;
        }
        if !norm.is_empty() {
            norm.push('/');
        }
        norm.push_str(part);
    }
    if norm.is_empty()
        || norm.starts_with('/')
        || norm == ".."
        || norm.starts_with("../")
        || norm.contains("/../")
        || norm.ends_with("/..")
        || norm.contains("://")
        || norm.contains('\0')
    {
        return Err("invalid path".into());
    }
    // Any `..` segment at all is refused (covers `a/../../evil`).
    if norm.split('/').any(|s| s == "..") {
        return Err("invalid path".into());
    }
    Ok(norm)
}

fn validate_hash(hash: &str) -> Result<String, String> {
    let h = hash.trim().to_string();
    if h.is_empty() || h.len() > 40 || !h.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err("invalid commit hash".into());
    }
    Ok(h)
}

/// Pure parser for `git log --follow --find-renames --name-status` output
/// with `--pretty=format:%H%x1f%an%x1f%ad%x1f%s` (`--date=short`).
/// Header lines contain \x1f; following status lines (`M\tpath`,
/// `R100\told\tnew`, …) belong to the most recent header. The status
/// line matching the queried file (or its rename target) determines
/// `path` / `renamed_from`; commits that git emits without a status block
/// (merges) fall back to the queried path. Pure for unit tests.
fn parse_file_log_with_renames(out: &str, fallback: &str) -> Vec<GitFileCommit> {
    let mut commits: Vec<GitFileCommit> = Vec::new();
    for line in out.lines() {
        if line.contains('\u{1f}') {
            let mut parts = line.split('\u{1f}');
            if let Some(hash) = parts.next() {
                let hash = hash.trim().to_string();
                if hash.is_empty() {
                    continue;
                }
                commits.push(GitFileCommit {
                    hash,
                    author: parts.next().unwrap_or("").to_string(),
                    date: parts.next().unwrap_or("").to_string(),
                    message: parts.next().unwrap_or("").to_string(),
                    path: fallback.to_string(),
                    renamed_from: None,
                });
            }
            continue;
        }
        let t = line.trim();
        if t.is_empty() {
            continue;
        }
        let Some(cur) = commits.last_mut() else { continue };
        // Status lines: `M\tpath`, `A\tpath`, `D\tpath`, `R100\told\tnew`.
        let mut cols = line.split('\t');
        let code = cols.next().unwrap_or("").trim();
        if code.is_empty() {
            continue;
        }
        let status = code.chars().next().unwrap_or(' ');
        if status == 'R' || status == 'C' {
            let old = cols.next().unwrap_or("").trim();
            let new = cols.next().unwrap_or("").trim();
            if new.is_empty() {
                continue;
            }
            // With --follow the log is already scoped to our file's lineage:
            // the last status line for the commit names the file at that
            // commit. Copies are treated like renames for path tracking.
            cur.path = new.to_string();
            if !old.is_empty() && old != new {
                cur.renamed_from = Some(old.to_string());
            }
        } else if let Some(path) = cols.next().map(str::trim).filter(|s| !s.is_empty()) {
            // Single-path status (A/M/D/T/…).
            cur.path = path.to_string();
        }
    }
    commits
}

#[tauri::command]
async fn git_file_log(project_root: String, rel_path: String, cap: Option<usize>) -> Result<Vec<GitFileCommit>, String> {
    if !git_in_repo(&project_root) {
        return Err("not a git repository — initialize it first".into());
    }
    let p = validate_rel_path(&rel_path)?;
    let n = cap.unwrap_or(50).clamp(1, 200).to_string();
    let out = match run_git(
        &project_root,
        &[
            "log",
            &format!("-n{n}"),
            "--follow",
            "--find-renames",
            "--name-status",
            "--pretty=format:%H%x1f%an%x1f%ad%x1f%s",
            "--date=short",
            "--",
            &p,
        ],
    )
    .await
    {
        Ok(o) => o,
        Err(e)
            if e.contains("does not have any commits yet")
                || e.contains("unknown revision")
                || e.contains("bad default revision") =>
        {
            // Fresh repo with zero commits: history is empty, not an error.
            return Ok(Vec::new());
        }
        Err(e) => return Err(e),
    };
    if out.trim().is_empty() {
        // Never committed under this (or any previous) name.
        return Ok(Vec::new());
    }
    Ok(parse_file_log_with_renames(&out, &p))
}

/// Raw bytes of `git show <hash>:<path>` (no UTF-8 mangling, so restores
/// are byte-exact). Falls back to the file's historical name at that
/// commit when the current name does not exist there (rename gap).
async fn git_blob_bytes(project_root: &str, hash: &str, rel: &str) -> Result<Vec<u8>, String> {
    let spec = format!("{hash}:{rel}");
    let direct = tokio::process::Command::new("git")
        .current_dir(project_root)
        .args(["show", &spec])
        .output()
        .await
        .map_err(|e| format!("git not runnable: {e}"))?;
    if direct.status.success() {
        return Ok(direct.stdout);
    }
    // Rename fallback: ask history what the file was called at that commit.
    let n = "50";
    if let Ok(out) = run_git(
        project_root,
        &[
            "log",
            &format!("-n{n}"),
            "--follow",
            "--find-renames",
            "--name-status",
            "--pretty=format:%H",
            "--",
            rel,
        ],
    )
    .await
    {
        let mut want: Option<String> = None;
        let mut cur_hash = String::new();
        for line in out.lines() {
            let t = line.trim();
            if t.is_empty() {
                continue;
            }
            if !t.contains([' ', '\t']) && t.len() >= 7 && t.chars().all(|c| c.is_ascii_hexdigit()) {
                cur_hash = t.to_string();
                continue;
            }
            if cur_hash.starts_with(hash) || hash.starts_with(&cur_hash) {
                let mut cols = line.split('\t');
                let code = cols.next().unwrap_or("").trim();
                let status = code.chars().next().unwrap_or(' ');
                if status == 'R' || status == 'C' {
                    let _old = cols.next().unwrap_or("");
                    if let Some(new) = cols.next().map(str::trim).filter(|s| !s.is_empty()) {
                        want = Some(new.to_string());
                        break;
                    }
                } else if let Some(path) = cols.next().map(str::trim).filter(|s| !s.is_empty()) {
                    want = Some(path.to_string());
                    break;
                }
            }
        }
        if let Some(hist_path) = want.filter(|w| w != rel) {
            let spec2 = format!("{hash}:{hist_path}");
            let retry = tokio::process::Command::new("git")
                .current_dir(project_root)
                .args(["show", &spec2])
                .output()
                .await
                .map_err(|e| format!("git not runnable: {e}"))?;
            if retry.status.success() {
                return Ok(retry.stdout);
            }
        }
    }
    let err = String::from_utf8_lossy(&direct.stderr).trim().to_string();
    Err(if err.is_empty() {
        format!("no such version: {rel} at {hash} (file may not have existed yet)")
    } else {
        format!("git show {hash} failed:\n{err}")
    })
}

/// Upper bound for in-memory history previews. Restores stream raw bytes
/// and are not subject to this cap; only text previews truncate.
const FILE_HISTORY_TEXT_CAP: usize = 500_000;

/// File content at a specific commit (text only). Binary blobs are refused
/// with their size so the UI can offer Restore instead of a garbled view.
#[tauri::command]
async fn git_file_content(project_root: String, rel_path: String, hash: String) -> Result<String, String> {
    if !git_in_repo(&project_root) {
        return Err("not a git repository — initialize it first".into());
    }
    let p = validate_rel_path(&rel_path)?;
    let h = validate_hash(&hash)?;
    let bytes = git_blob_bytes(&project_root, &h, &p).await?;
    if bytes.contains(&0) {
        return Err(format!(
            "binary file at this version ({} bytes) — preview unavailable, use Restore",
            bytes.len()
        ));
    }
    let mut s = String::from_utf8(bytes).map_err(|_| "binary file at this version — preview unavailable, use Restore".to_string())?;
    if s.len() > FILE_HISTORY_TEXT_CAP {
        s.truncate(FILE_HISTORY_TEXT_CAP);
        s.push_str(&format!("\n…(truncated to {} chars for preview)", FILE_HISTORY_TEXT_CAP));
    }
    Ok(s)
}

/// Patch of one commit scoped to the file's lineage (rename-aware via
/// `--follow`). Empty string means the commit touched the file in a way
/// that produces no text diff (binary, mode-only, or merge).
#[tauri::command]
async fn git_file_diff(project_root: String, rel_path: String, hash: String) -> Result<String, String> {
    if !git_in_repo(&project_root) {
        return Err("not a git repository — initialize it first".into());
    }
    let p = validate_rel_path(&rel_path)?;
    let h = validate_hash(&hash)?;
    let mut s = run_git(
        &project_root,
        &[
            "log",
            "--follow",
            "--find-renames",
            "-p",
            "-n1",
            "--no-color",
            "--format=",
            &h,
            "--",
            &p,
        ],
    )
    .await?;
    if s.trim().is_empty() {
        s = "(no text diff for this version — binary, mode-only, or merge change)".to_string();
    } else if s.len() > 20000 {
        s = format!("{}…(truncated, {} chars total)", &s[..20000], s.len());
    }
    Ok(s)
}

/// Restore the worktree file to its content at `hash` (unstaged — the
/// change stays in the worktree for review, nothing is committed).
/// Byte-exact, so binary files restore correctly. Missing parent dirs are
/// recreated (covers the "restore a deleted file" gap).
#[tauri::command]
async fn git_file_restore(project_root: String, rel_path: String, hash: String) -> Result<String, String> {
    if !git_in_repo(&project_root) {
        return Err("not a git repository — initialize it first".into());
    }
    let p = validate_rel_path(&rel_path)?;
    let h = validate_hash(&hash)?;
    let bytes = git_blob_bytes(&project_root, &h, &p).await?;
    // validate_rel_path already refused `..` segments and absolutes, so the
    // join below cannot escape the project root.
    let dest = PathBuf::from(&project_root).join(&p);
    if let Some(parent) = dest.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
    }
    std::fs::write(&dest, &bytes).map_err(|e| e.to_string())?;
    Ok(format!("restored {p} to {h} ({} bytes, unstaged)", bytes.len()))
}

/// Write one committed version to a *new* worktree path (byte-exact, so
/// binary versions work). The destination must be repo-relative and must
/// not exist yet — overwrites are refused so a version can never silently
/// clobber unsaved work.
#[tauri::command]
async fn git_file_save_as(
    project_root: String,
    rel_path: String,
    hash: String,
    dest_rel: String,
) -> Result<String, String> {
    if !git_in_repo(&project_root) {
        return Err("not a git repository — initialize it first".into());
    }
    let p = validate_rel_path(&rel_path)?;
    let h = validate_hash(&hash)?;
    let d = validate_rel_path(&dest_rel)?;
    if d == p {
        return Err("destination is the same file — pick a different name".into());
    }
    let bytes = git_blob_bytes(&project_root, &h, &p).await?;
    let dest = PathBuf::from(&project_root).join(&d);
    if dest.exists() {
        return Err(format!("already exists: {d}"));
    }
    if let Some(parent) = dest.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
    }
    // Re-check after creating parents (a concurrent save could have won).
    if dest.exists() {
        return Err(format!("already exists: {d}"));
    }
    std::fs::write(&dest, &bytes).map_err(|e| e.to_string())?;
    Ok(format!("saved {d} from {h} ({} bytes)", bytes.len()))
}

#[derive(Debug, Serialize, Clone)]
struct GitTag {
    name: String,
    date: String,
}

#[tauri::command]
async fn git_tags(project_root: String) -> Result<Vec<GitTag>, String> {
    if !git_in_repo(&project_root) {
        return Err("not a git repository — initialize it first".into());
    }
    let out = run_git(&project_root, &["tag", "--list", "--format=%(refname:short)%00%(creatordate:short)"]).await?;
    let mut tags: Vec<GitTag> = out
        .lines()
        .filter_map(|l| {
            let (name, date) = l.split_once('\0')?;
            let name = name.trim().to_string();
            if name.is_empty() {
                return None;
            }
            Some(GitTag { name, date: date.trim().to_string() })
        })
        .collect();
    tags.sort_by(|a, b| b.date.cmp(&a.date).then(a.name.cmp(&b.name)));
    Ok(tags)
}

#[tauri::command]
async fn git_create_tag(project_root: String, name: String, message: Option<String>) -> Result<String, String> {
    let n = name.trim();
    if n.is_empty() || n.contains(' ') || n.contains("..") || n.contains('~') || n.contains('^') || n.contains(':') || n.contains('?') || n.contains('*') || n.contains('[') {
        return Err(format!("invalid tag name: {n}"));
    }
    match message.map(|m| m.trim().to_string()).filter(|m| !m.is_empty()) {
        Some(m) => run_git(&project_root, &["tag", "-a", n, "-m", &m]).await,
        None => run_git(&project_root, &["tag", n]).await,
    }
}

#[tauri::command]
async fn git_delete_branch(project_root: String, name: String, force: bool) -> Result<String, String> {
    let n = name.trim();
    if n.is_empty() || n.contains(' ') || n.contains("..") || n.contains('~') || n.contains('^') || n.contains(':') || n.contains('?') || n.contains('*') || n.contains('[') {
        return Err(format!("invalid branch name: {n}"));
    }
    // Refuse to delete the checked-out branch (git itself would also refuse).
    let current = run_git(&project_root, &["rev-parse", "--abbrev-ref", "HEAD"]).await.unwrap_or_default();
    if current.trim() == n {
        return Err("cannot delete the currently checked-out branch".into());
    }
    if force {
        run_git(&project_root, &["branch", "-D", n]).await
    } else {
        run_git(&project_root, &["branch", "-d", n]).await
    }
}

#[derive(Debug, Serialize)]
struct UsageHit {
    file: String,
    line: usize,
    preview: String,
}

#[tauri::command]
fn find_usages(project_root: String, name: String, cap: Option<usize>) -> Result<Vec<UsageHit>, String> {
    if name.trim().is_empty() {
        return Ok(vec![]);
    }
    let root = PathBuf::from(&project_root);
    let mut files = Vec::new();
    collect_index_files(&root, &root, &mut files, 2000);
    let mut hits = Vec::new();
    let limit = cap.unwrap_or(200);
    for f in files {
        if hits.len() >= limit {
            break;
        }
        let ext = f.extension().and_then(|s| s.to_str()).unwrap_or("");
        if ext != "resource" && ext != "robot" {
            continue;
        }
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        for (idx, line) in content.lines().enumerate() {
            if hits.len() >= limit {
                break;
            }
            if parser::line_mentions_keyword(line, &name) {
                hits.push(UsageHit {
                    file: f.to_string_lossy().to_string(),
                    line: idx + 1,
                    preview: line.trim().chars().take(160).collect(),
                });
            }
        }
    }
    Ok(hits)
}

#[derive(Debug, Serialize, Clone)]
struct Diag {
    message: String,
    line: usize,
    /// Absolute path of a file the IDE can create to resolve this diagnostic,
    /// if any (missing import targets). None = no quick fix available.
    #[serde(default)]
    fix: Option<String>,
}

fn validate_content(file: &str, content: &str, project_root: Option<&Path>) -> Vec<Diag> {
    let mut diags: Vec<Diag> = parser::parse_imports(content)
        .into_iter()
        .filter_map(|imp| {
            layers::validate_import(file, &imp.path)
                .map(|err| Diag { message: format!("{} -> {}", imp.path, err), line: imp.line, fix: None })
        })
        .collect();
    for imp in parser::parse_imports(content) {
        if let Some(msg) = check_import_target(file, &imp, project_root) {
            diags.push(Diag {
                message: msg,
                line: imp.line,
                fix: creatable_target(file, &imp.path, project_root).map(|p| p.to_string_lossy().to_string()),
            });
        }
    }
    diags
}

/// Absolute path the IDE can create for a missing import, when the import is
/// a plain root-relative file path (POM/... Resources/... Libraries/...
/// with a file extension). Dynamic, absolute, URL, stdlib and extension-less
/// imports get no quick fix.
fn creatable_target(file: &str, import_path: &str, project_root: Option<&Path>) -> Option<PathBuf> {
    let p = import_path.trim();
    if p.is_empty()
        || p.contains('$')
        || p.starts_with('/')
        || p.contains("://")
        || (p.len() > 2 && p.chars().nth(1) == Some(':'))
        || p.starts_with("./")
        || p.starts_with("../")
    {
        return None;
    }
    // Only real files, not stdlib/plugin names.
    let has_ext = p.rsplit('.').next().map(|e| e.len() <= 9 && e.chars().all(|c| c.is_ascii_alphanumeric())).unwrap_or(false)
        && p.contains('.');
    if !has_ext || !p.contains('/') {
        return None;
    }
    let root = project_root
        .filter(|r| r.is_dir())
        .map(|r| r.to_path_buf())
        .or_else(|| find_rf_project_root(std::path::Path::new(file)))
        .unwrap_or_else(|| std::path::PathBuf::from("."));
    // Don't offer when it already exists (e.g. resolvable only relatively).
    let abs = root.join(p);
    if abs.exists() {
        return None;
    }
    Some(abs)
}

/// Warn when a static import path points at nothing. Resolution order mirrors
/// `resolve_import_path_with_root` (importing file's folder, then the known
/// project root, then marker-based / ancestor folders).
/// Dynamic (`${VAR}`), absolute and URL imports are skipped.
fn check_import_target(file: &str, imp: &parser::Import, project_root: Option<&Path>) -> Option<String> {
    match resolve_import_path_with_root(file, &imp.path, project_root) {
        Some(_) => None,
        None => {
            let p = &imp.path;
            if is_unresolvable_import(&imp.kind, p) {
                return None;
            }
            Some(format!("{p} -> import target not found (checked importing file's folder, the project root and parent folders)"))
        }
    }
}

fn is_unresolvable_import(kind: &parser::ImportKind, p: &str) -> bool {
    use parser::ImportKind;
    if matches!(kind, ImportKind::Library) && !p.contains('/') && !p.contains('\\') && !p.ends_with(".py") {
        return true; // stdlib / plugin name, resolved via PYTHONPATH
    }
    p.contains('$')
        || p.starts_with('/')
        || p.contains("://")
        || (p.len() > 2 && p.chars().nth(1) == Some(':'))
}

/// Resolve a static import to an existing file. Lookup order:
/// 1. the importing file's own folder (plain Robot Framework semantics),
/// 2. an explicitly known project root (the IDE passes the opened project),
/// 3. the nearest ancestor dir carrying a project marker file,
/// 4. any ancestor dir containing the path (unmarked / nested trees).
/// Every candidate is existence-checked; the first hit wins.
/// None for dynamic/absolute/missing targets.
fn resolve_import_path_with_root(
    importing_file: &str,
    import_path: &str,
    project_root: Option<&Path>,
) -> Option<PathBuf> {
    let looks_like_path = import_path.contains('/')
        || import_path.contains('\\')
        || import_path.ends_with(".py")
        || import_path.ends_with(".resource")
        || import_path.ends_with(".robot");
    if !looks_like_path
        || import_path.contains('$')
        || import_path.starts_with('/')
        || import_path.contains("://")
        || (import_path.len() > 2 && import_path.chars().nth(1) == Some(':'))
    {
        return None;
    }
    let importing = PathBuf::from(importing_file);
    let rel = PathBuf::from(import_path);
    // 1) importing file's folder (RF semantics — wins when it matches).
    if let Some(d) = importing.parent() {
        let cand = d.join(&rel);
        if cand.exists() {
            return Some(cand);
        }
    }
    // 2) explicitly known project root (EasyRF root-relative convention).
    if let Some(r) = project_root.filter(|r| r.is_dir()) {
        let cand = r.join(&rel);
        if cand.exists() {
            return Some(cand);
        }
    }
    // 3) nearest ancestor dir with a project marker file.
    if let Some(r) = find_rf_project_root(&importing) {
        let cand = r.join(&rel);
        if cand.exists() {
            return Some(cand);
        }
    }
    // 4) nearest ancestor dir containing the path at all. Starts above the
    // importing file's own folder (already tried in step 1).
    let mut cur = importing.parent()?.to_path_buf();
    for _ in 0..64 {
        if !cur.pop() {
            break;
        }
        let cand = cur.join(&rel);
        if cand.exists() {
            return Some(cand);
        }
    }
    None
}

#[tauri::command]
fn resolve_import_file(importing_file: String, import_path: String, project_root: Option<String>) -> Option<String> {
    let root = project_root
        .as_deref()
        .filter(|s| !s.trim().is_empty())
        .map(Path::new);
    resolve_import_path_with_root(&importing_file, &import_path, root).map(|p| p.to_string_lossy().to_string())
}

/// Names of failed tests in an output.xml (in execution order, deduped).
/// Used for one-click "re-run failures".
#[tauri::command]
fn failed_tests(output_xml: String, cap: Option<usize>) -> Result<Vec<String>, String> {
    let tree = report_tree(output_xml, cap.or(Some(5000)))?;
    let mut out = Vec::new();
    fn walk(s: &ReportSuite, out: &mut Vec<String>) {
        for t in &s.tests {
            if t.status != "PASS" && !out.contains(&t.name) {
                out.push(t.name.clone());
            }
        }
        for sub in &s.suites {
            walk(sub, out);
        }
    }
    walk(&tree.root, &mut out);
    Ok(out)
}

/// Delete one keyword (`kind` = "keyword") or test case (`"test"`) by name.
/// Returns true when something was removed.
#[tauri::command]
fn remove_block(path: String, kind: String, name: String) -> Result<bool, String> {
    let content = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let section = if kind == "test" { "tests" } else { "keywords" };
    let (next, removed) = parser::remove_section_block(&content, section, &name);
    if removed {
        std::fs::write(&path, next).map_err(|e| e.to_string())?;
    }
    Ok(removed)
}

#[derive(Debug, Serialize, Clone)]
struct ReplaceHit {
    file: String,
    line: usize,
    before: String,
    after: String,
}

/// Whole-word, case-sensitive search & replace across .resource/.robot/.py
/// files. With `dry_run` (default true when omitted? no—explicit), only
/// reports matches; otherwise rewrites files and returns what changed.
#[tauri::command]
fn search_replace(
    project_root: String,
    query: String,
    replacement: String,
    case_sensitive: Option<bool>,
    whole_word: Option<bool>,
    dry_run: Option<bool>,
    cap: Option<usize>,
) -> Result<Vec<ReplaceHit>, String> {
    if query.is_empty() {
        return Err("query is empty".into());
    }
    let do_write = !dry_run.unwrap_or(true);
    let case_sensitive = case_sensitive.unwrap_or(true);
    let whole_word = whole_word.unwrap_or(true);
    let limit = cap.unwrap_or(500);
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let is_word = |c: char| c.is_alphanumeric() || c == '_';
    let mut raw_paths = Vec::new();
    collect_index_files(&root, &root, &mut raw_paths, 2000);
    let mut out = Vec::new();
    for f in raw_paths {
        if out.len() >= limit {
            break;
        }
        let ext = f.extension().and_then(|s| s.to_str()).unwrap_or("");
        if !["resource", "robot", "py"].contains(&ext) {
            continue;
        }
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        let rel = f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/");
        let mut changed_lines: Vec<String> = Vec::new();
        let mut file_changed = false;
        for (idx, line) in content.lines().enumerate() {
            if out.len() >= limit {
                break;
            }
            let hay: Vec<char> = if case_sensitive {
                line.chars().collect()
            } else {
                line.to_lowercase().chars().collect()
            };
            let ndl: Vec<char> = if case_sensitive {
                query.chars().collect()
            } else {
                query.to_lowercase().chars().collect()
            };
            if ndl.is_empty() || ndl.len() > hay.len() {
                changed_lines.push(line.to_string());
                continue;
            }
            let mut out_line = String::new();
            let orig: Vec<char> = line.chars().collect();
            let mut i = 0;
            let mut hits = 0;
            while i + ndl.len() <= hay.len() {
                let mut k = 0;
                while k < ndl.len() && hay[i + k] == ndl[k] {
                    k += 1;
                }
                let full = k == ndl.len();
                let bounded = if whole_word && full {
                    let before = if i == 0 { None } else { Some(hay[i - 1]) };
                    let after = hay.get(i + ndl.len()).copied();
                    before.map(|c| !is_word(c)).unwrap_or(true)
                        && after.map(|c| !is_word(c)).unwrap_or(true)
                } else {
                    full
                };
                if bounded {
                    out_line.push_str(&replacement);
                    hits += 1;
                    i += ndl.len();
                } else {
                    // advance by one *original* char; orig/hay lengths may differ only for exotic case mappings — accept the common case
                    out_line.push(orig.get(i).copied().unwrap_or('?'));
                    i += 1;
                }
            }
            while i < orig.len() {
                out_line.push(orig[i]);
                i += 1;
            }
            if hits > 0 {
                file_changed = true;
                for _ in 0..hits.min(5) {
                    if out.len() >= limit {
                        break;
                    }
                    out.push(ReplaceHit {
                        file: rel.clone(),
                        line: idx + 1,
                        before: line.trim().chars().take(140).collect(),
                        after: out_line.trim().chars().take(140).collect(),
                    });
                }
            }
            changed_lines.push(if hits > 0 { out_line } else { line.to_string() });
        }
        if file_changed && do_write {
            let mut text = changed_lines.join("\n");
            if content.ends_with('\n') {
                text.push('\n');
            }
            std::fs::write(&f, text).map_err(|e| e.to_string())?;
        }
    }
    out.sort_by(|a, b| a.file.cmp(&b.file).then(a.line.cmp(&b.line)));
    Ok(out)
}

#[derive(Debug, Serialize, Clone)]
struct ImportRewrite {
    file: String,
    replacements: usize,
}

/// Lexically normalize a path (resolve `.`/`..` without touching the fs).
fn clean_path(p: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for comp in p.components() {
        use std::path::Component::*;
        match comp {
            CurDir => {}
            ParentDir => {
                out.pop();
            }
            _ => out.push(comp.as_os_str()),
        }
    }
    out
}

/// Rewrite import paths that pointed at `old_path` to `new_path`
/// (both absolute or project-root-relative). Matching is resolved the way
/// Robot resolves it: relative to the importing file, then project root.
/// New paths are stored root-relative, per project convention.
#[tauri::command]
fn update_imports(project_root: String, old_path: String, new_path: String) -> Result<Vec<ImportRewrite>, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let absolutize = |p: &str| -> PathBuf {
        let q = PathBuf::from(p);
        if q.is_absolute() {
            q
        } else {
            root.join(q)
        }
    };
    let old_abs = clean_path(&absolutize(&old_path.replace('\\', "/")));
    let new_rel = clean_path(&absolutize(&new_path.replace('\\', "/")))
        .strip_prefix(&root)
        .map(|p| p.to_string_lossy().replace('\\', "/"))
        .unwrap_or_else(|_| new_path.replace('\\', "/"));
    let mut out = Vec::new();
    let mut files = Vec::new();
    collect_index_files(&root, &root, &mut files, 2000);
    for f in files {
        let ext = f.extension().and_then(|s| s.to_str()).unwrap_or("");
        if ext != "resource" && ext != "robot" {
            continue;
        }
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        let mut count = 0;
        let mut changed = false;
        let mut next_lines: Vec<String> = Vec::new();
        let mut in_settings = false;
        for raw in content.lines() {
            let t = raw.trim();
            if t.starts_with("***") {
                in_settings = t.to_lowercase().contains("setting");
                next_lines.push(raw.to_string());
                continue;
            }
            let mut replaced = raw.to_string();
            if in_settings && !t.is_empty() && !t.starts_with('#') && !t.starts_with("...") {
                let mut parts = t.split_whitespace();
                if let (Some(kind), Some(path)) = (parts.next(), parts.next()) {
                    let kl = kind.to_lowercase();
                    if (kl == "resource" || kl == "library" || kl == "variables")
                        && !path.contains('$')
                        && !path.starts_with('/')
                        && !path.contains("://")
                    {
                        let cand = PathBuf::from(&path);
                        let resolved = if cand.is_absolute() {
                            Some(clean_path(&cand))
                        } else if let Some(d) = f.parent() {
                            let p = clean_path(&d.join(&cand));
                            if p.exists() || p == old_abs {
                                Some(p)
                            } else {
                                None
                            }
                        } else {
                            None
                        };
                        let resolved = resolved.or_else(|| {
                            let p = clean_path(&root.join(&PathBuf::from(path)));
                            if p.exists() || p == old_abs {
                                Some(p)
                            } else {
                                None
                            }
                        });
                        if let Some(r) = resolved {
                            let same = r == old_abs;
                            if same && path.replace('\\', "/") != new_rel {
                                replaced = raw.replacen(path, &new_rel, 1);
                                count += 1;
                                changed = true;
                            }
                        }
                    }
                }
            }
            next_lines.push(replaced);
        }
        if changed {
            let mut out_text = next_lines.join("\n");
            if content.ends_with('\n') {
                out_text.push('\n');
            }
            std::fs::write(&f, out_text).map_err(|e| e.to_string())?;
            out.push(ImportRewrite {
                file: f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/"),
                replacements: count,
            });
        }
    }
    out.sort_by(|a, b| a.file.cmp(&b.file));
    Ok(out)
}

/// Append a variable to a file: `NAME    value` under `*** Variables ***`
/// for .resource files (section created if needed), `NAME = value` for .py.
#[tauri::command]
fn add_variable(path: String, name: String, value: String) -> Result<(), String> {
    let name = name.trim();
    let value = value.trim();
    if !(name.starts_with("${") || name.starts_with("@{") || name.starts_with("&{")) || !name.ends_with('}') {
        return Err("variable name must look like ${NAME} (or @{..} / &{..})".into());
    }
    let inner: String = name[2..name.len() - 1].trim().to_string();
    if inner.is_empty() {
        return Err("variable name is empty".into());
    }
    let p = PathBuf::from(&path);
    if let Some(parent) = p.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
    }
    let is_py = path.to_lowercase().ends_with(".py");
    if is_py {
        let mut content = std::fs::read_to_string(&p).unwrap_or_default();
        if !content.is_empty() && !content.ends_with('\n') {
            content.push('\n');
        }
        content.push_str(&format!("{inner} = {value}\n"));
        return std::fs::write(&p, content).map_err(|e| e.to_string());
    }
    let content = std::fs::read_to_string(&p).unwrap_or_default();
    let mut lines: Vec<String> = content.lines().map(|l| l.to_string()).collect();
    let mut header_at: Option<usize> = None;
    let mut in_vars = false;
    for (i, raw) in lines.iter().enumerate() {
        let t = raw.trim();
        if t.starts_with("***") {
            if in_vars {
                break;
            }
            in_vars = t.to_lowercase().contains("variable");
            if in_vars {
                header_at = Some(i);
            }
        }
    }
    let entry = if value.is_empty() { name.to_string() } else { format!("{name}    {value}") };
    if let Some(h) = header_at {
        lines.insert(h + 1, entry);
    } else {
        if !lines.is_empty() && !lines.last().map(|l| l.trim().is_empty()).unwrap_or(true) {
            lines.push(String::new());
        }
        lines.push("*** Variables ***".to_string());
        lines.push(entry);
    }
    let mut out = lines.join("\n");
    if content.ends_with('\n') || content.is_empty() {
        out.push('\n');
    }
    std::fs::write(&p, out).map_err(|e| e.to_string())
}

#[derive(Debug, Serialize, Default)]
struct ProjectStats {
    files: std::collections::BTreeMap<String, usize>,
    keywords_by_layer: std::collections::BTreeMap<String, usize>,
    variables: usize,
    violation_total: usize,
    violations: Vec<Violation>,
}

#[derive(Debug, Serialize)]
struct Violation {
    file: String,
    message: String,
    line: usize,
}

fn layer_label(path: &str) -> &'static str {
    match layers::classify(path) {
        layers::Layer::UiGeneric => "UI · Generic",
        layers::Layer::UiPages => "UI · Pages",
        layers::Layer::UiModules => "UI · Modules",
        layers::Layer::ApiCalls => "API · Calls",
        layers::Layer::ApiActions => "API · Actions",
        layers::Layer::DbCommands | layers::Layer::DbActions | layers::Layer::DbLegacy => "DB",
        layers::Layer::Libraries => "Libraries",
        layers::Layer::Tests => "Tests",
        _ => "Other",
    }
}

#[tauri::command]
fn project_stats(project_root: String) -> Result<ProjectStats, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let idx = build_workspace_index(&root);
    let mut stats = ProjectStats::default();
    let mut files = Vec::new();
    collect_index_files(&root, &root, &mut files, 2000);
    for f in &files {
        let ext = f.extension().and_then(|s| s.to_str()).unwrap_or("").to_string();
        *stats.files.entry(if ext.is_empty() { "?".into() } else { ext }).or_insert(0) += 1;
    }
    for k in &idx.keywords {
        *stats.keywords_by_layer.entry(layer_label(&k.source).to_string()).or_insert(0) += 1;
    }
    stats.variables = idx.variables.len();
    for f in files {
        let ext = f.extension().and_then(|s| s.to_str()).unwrap_or("");
        if ext != "resource" && ext != "robot" {
            continue;
        }
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        let rel = f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/");
        for d in validate_content(&f.to_string_lossy(), &content, Some(&root)) {
            stats.violation_total += 1;
            if stats.violations.len() < 100 {
                stats.violations.push(Violation { file: rel.clone(), message: d.message, line: d.line });
            }
        }
    }
    Ok(stats)
}

#[derive(Debug, Serialize, Clone)]
struct TagFileRef {
    file: String,
    tests: Vec<String>,
}

#[derive(Debug, Serialize)]
struct DiskUsageLargest {
    path: String,
    size: u64,
}

#[derive(Debug, Serialize)]
struct DiskUsage {
    #[serde(rename = "totalBytes")]
    total_bytes: u64,
    #[serde(rename = "fileCount")]
    file_count: usize,
    #[serde(rename = "dirCount")]
    dir_count: usize,
    #[serde(rename = "byExt")]
    by_ext: std::collections::BTreeMap<String, u64>,
    largest: Vec<DiskUsageLargest>,
    truncated: bool,
}

/// Project disk usage for the Performance panel: total bytes, file/dir
/// counts, bytes by extension and the largest files. Skips `.git`,
/// `node_modules` and `target` (tool state, not project content); everything
/// else counts — including `Results/` runner output, which is usually the
/// biggest storage consumer. Capped at 50k files so huge checkouts can't
/// stall the UI.
#[tauri::command]
fn project_disk_usage(project_root: String) -> Result<DiskUsage, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    const CAP_FILES: usize = 50_000;
    const SKIP_DIRS: [&str; 6] = [".git", "node_modules", "target", "__pycache__", ".venv", "venv"];
    let mut total_bytes: u64 = 0;
    let mut file_count: usize = 0;
    let mut dir_count: usize = 0;
    let mut by_ext: std::collections::BTreeMap<String, u64> = std::collections::BTreeMap::new();
    let mut largest: Vec<(PathBuf, u64)> = Vec::new();
    let mut truncated = false;
    let mut stack = vec![root.clone()];
    let mut seen: std::collections::HashSet<PathBuf> = std::collections::HashSet::new();
    while let Some(dir) = stack.pop() {
        let canon = match dir.canonicalize() {
            Ok(c) => c,
            Err(_) => continue,
        };
        if !seen.insert(canon) {
            continue;
        }
        let rd = match std::fs::read_dir(&dir) {
            Ok(r) => r,
            Err(_) => continue,
        };
        for e in rd.filter_map(|x| x.ok()) {
            let name = e.file_name().to_string_lossy().to_string();
            if name == ".DS_Store" {
                continue;
            }
            let p = e.path();
            // Don't follow symlinked dirs (infinite loops).
            let is_symlink = std::fs::symlink_metadata(&p)
                .map(|m| m.file_type().is_symlink())
                .unwrap_or(false);
            if p.is_dir() && !is_symlink {
                if SKIP_DIRS.contains(&name.as_str()) || name == ".git" {
                    continue;
                }
                // Skip hidden venv-style dirs.
                let lower = name.to_lowercase();
                if name.starts_with('.') && (lower == ".tox" || lower == "__pypackages__") {
                    continue;
                }
                dir_count += 1;
                stack.push(p);
            } else if p.is_file() {
                if file_count >= CAP_FILES {
                    truncated = true;
                    stack.clear();
                    break;
                }
                let size = e.metadata().map(|m| m.len()).unwrap_or(0);
                file_count += 1;
                total_bytes = total_bytes.saturating_add(size);
                let ext = p
                    .extension()
                    .and_then(|s| s.to_str())
                    .unwrap_or("")
                    .to_lowercase();
                let key = if ext.is_empty() { "(no ext)".to_string() } else { format!(".{ext}") };
                *by_ext.entry(key).or_insert(0) += size;
                if largest.len() < 20 {
                    largest.push((p, size));
                    if largest.len() == 20 {
                        largest.sort_by_key(|(_, s)| std::cmp::Reverse(*s));
                    }
                } else if size > largest.last().map(|(_, s)| *s).unwrap_or(0) {
                    largest.pop();
                    largest.push((p, size));
                    largest.sort_by_key(|(_, s)| std::cmp::Reverse(*s));
                }
            }
        }
    }
    largest.sort_by_key(|(_, s)| std::cmp::Reverse(*s));
    let largest = largest
        .into_iter()
        .map(|(p, size)| DiskUsageLargest {
            path: p
                .strip_prefix(&root)
                .unwrap_or(&p)
                .to_string_lossy()
                .replace('\\', "/"),
            size,
        })
        .collect();
    Ok(DiskUsage {
        total_bytes,
        file_count,
        dir_count,
        by_ext,
        largest,
        truncated,
    })
}

/// OS + app CPU/RAM snapshot for the Performance panel.
/// Two-step CPU sampling (refresh → 250ms → refresh) so `cpu_usage` is real
/// instead of 0 on first read. All byte counts are bytes.
#[derive(Debug, Serialize)]
struct SystemStats {
    cpu_count: usize,
    #[serde(rename = "cpuUsage")]
    cpu_usage: f32,
    #[serde(rename = "cpuPerCore")]
    cpu_per_core: Vec<f32>,
    #[serde(rename = "memTotal")]
    mem_total: u64,
    #[serde(rename = "memUsed")]
    mem_used: u64,
    #[serde(rename = "memAvailable")]
    mem_available: u64,
    #[serde(rename = "swapTotal")]
    swap_total: u64,
    #[serde(rename = "swapUsed")]
    swap_used: u64,
    uptime: u64,
    os: String,
    #[serde(rename = "osVersion")]
    os_version: Option<String>,
    #[serde(rename = "appPid")]
    app_pid: u32,
    #[serde(rename = "appCpu")]
    app_cpu: f32,
    #[serde(rename = "appMem")]
    app_mem: u64,
    #[serde(rename = "appVirtualMem")]
    app_virtual_mem: u64,
}

#[tauri::command]
async fn system_stats() -> Result<SystemStats, String> {
    use sysinfo::{ProcessesToUpdate, System};
    let mut sys = System::new_all();
    sys.refresh_memory();
    sys.refresh_cpu_usage();
    sys.refresh_processes(ProcessesToUpdate::All, true);
    tokio::time::sleep(std::time::Duration::from_millis(250)).await;
    sys.refresh_cpu_usage();
    // Processes need a second pass too for accurate cpu_usage.
    sys.refresh_processes(ProcessesToUpdate::All, true);
    tokio::time::sleep(std::time::Duration::from_millis(80)).await;
    sys.refresh_processes(ProcessesToUpdate::All, true);
    sys.refresh_memory();

    let cpu_per_core: Vec<f32> = sys.cpus().iter().map(|c| c.cpu_usage()).collect();
    let cpu_count = cpu_per_core.len();
    let cpu_usage = sys.global_cpu_usage();
    let me = std::process::id();
    let (app_cpu, app_mem, app_virtual_mem) = sys
        .process(sysinfo::Pid::from_u32(me))
        .map(|p| (p.cpu_usage(), p.memory(), p.virtual_memory()))
        .unwrap_or((0.0, 0, 0));
    Ok(SystemStats {
        cpu_count,
        cpu_usage,
        cpu_per_core,
        mem_total: sys.total_memory(),
        mem_used: sys.used_memory(),
        mem_available: sys.available_memory(),
        swap_total: sys.total_swap(),
        swap_used: sys.used_swap(),
        uptime: System::uptime(),
        os: std::env::consts::OS.to_string(),
        os_version: System::long_os_version(),
        app_pid: me,
        app_cpu,
        app_mem,
        app_virtual_mem,
    })
}

fn classify_process(name: &str, cmd: &str, pid: u32) -> String {
    if pid == std::process::id() {
        return "app".to_string();
    }
    let n = name.to_lowercase();
    let c = cmd.to_lowercase();
    // Order matters: pabot/robot run *as* python, so check cmd first.
    if c.contains("pabot") {
        return "pabot".to_string();
    }
    if c.contains("robot") || n == "robot" {
        return "robot".to_string();
    }
    if n.contains("python") || c.contains("python") || c.contains("robotidy") || c.contains("robocop") {
        // robocop/robotidy are python CLIs shipped with the RF toolchain.
        if c.contains("robocop") {
            return "robocop".to_string();
        }
        if c.contains("robotidy") {
            return "robotidy".to_string();
        }
        return "python".to_string();
    }
    if n.contains("node") || n.contains("bun") || n.contains("deno") {
        return "node".to_string();
    }
    if n.contains("git") {
        return "git".to_string();
    }
    if n.contains("ollama") || c.contains("ollama") {
        return "ollama".to_string();
    }
    if n == "uv" || n.starts_with("uv-") || c.contains(" pip ") || c.ends_with(" pip") || n == "pip" {
        return "pip".to_string();
    }
    "other".to_string()
}

/// Live process list for the Performance panel: the EasyRF app itself plus
/// everything related to running/templating RF work — python, robot,
/// pabot, robotidy/robocop, node (webview helpers), git, ollama — plus the
/// top other consumers so unknown hogs are still visible. Capped at 60 rows,
/// sorted by RAM desc. `cmd` is truncated to 220 chars to keep IPC small.
#[derive(Debug, Serialize)]
struct ProcessInfo {
    pid: u32,
    #[serde(rename = "ppid")]
    ppid: Option<u32>,
    name: String,
    cmd: String,
    #[serde(rename = "cpuUsage")]
    cpu_usage: f32,
    #[serde(rename = "memBytes")]
    mem_bytes: u64,
    #[serde(rename = "virtualMem")]
    virtual_mem: u64,
    status: String,
    #[serde(rename = "runTime")]
    run_time: u64,
    kind: String,
}

#[tauri::command]
async fn process_snapshot() -> Result<Vec<ProcessInfo>, String> {
    use sysinfo::{ProcessesToUpdate, System};
    let mut sys = System::new_all();
    sys.refresh_processes(ProcessesToUpdate::All, true);
    tokio::time::sleep(std::time::Duration::from_millis(250)).await;
    sys.refresh_processes(ProcessesToUpdate::All, true);
    sys.refresh_cpu_usage();
    let me = std::process::id();
    let mut out: Vec<ProcessInfo> = Vec::new();
    let mut others: Vec<ProcessInfo> = Vec::new();
    for (pid, p) in sys.processes() {
        let pid_u = pid.as_u32();
        let name = p.name().to_string_lossy().to_string();
        let cmd_vec: Vec<String> = p.cmd().iter().map(|s| s.to_string_lossy().to_string()).collect();
        let cmd_full = cmd_vec.join(" ");
        let kind = classify_process(&name, &cmd_full, pid_u);
        let cmd = if cmd_full.len() > 220 {
            format!("{}…", &cmd_full[..220])
        } else {
            cmd_full
        };
        let info = ProcessInfo {
            pid: pid_u,
            ppid: p.parent().map(|x| x.as_u32()),
            name,
            cmd,
            cpu_usage: p.cpu_usage(),
            mem_bytes: p.memory(),
            virtual_mem: p.virtual_memory(),
            status: format!("{:?}", p.status()),
            run_time: p.run_time(),
            kind: kind.clone(),
        };
        if pid_u == me || kind != "other" {
            out.push(info);
        } else {
            others.push(info);
        }
    }
    // Heaviest "other" processes still matter (e.g. a runaway ffmpeg).
    others.sort_by_key(|p| std::cmp::Reverse(p.mem_bytes));
    out.extend(others.into_iter().take(8));
    out.sort_by(|a, b| {
        b.mem_bytes
            .cmp(&a.mem_bytes)
            .then(b.cpu_usage.total_cmp(&a.cpu_usage))
    });
    out.truncate(60);
    Ok(out)
}

#[derive(Debug, Serialize, Clone)]
struct TagInfo {
    tag: String,
    count: usize,
    files: Vec<TagFileRef>,
}

#[tauri::command]
fn project_tags(project_root: String) -> Result<Vec<TagInfo>, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let mut files = Vec::new();
    collect_files_with_exts(&root, &root, &mut files, 2000, &["robot", "resource"]);
    // tag -> (count, file -> tests)
    let mut map: std::collections::BTreeMap<String, std::collections::BTreeMap<String, Vec<String>>> =
        std::collections::BTreeMap::new();
    for f in files {
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        // Skip giant files already filtered by the walker; be defensive anyway.
        if content.len() > 512 * 1024 {
            continue;
        }
        let rel = f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/");
        for t in parser::parse_tests(&content) {
            for tag in t.tags {
                let tag = tag.trim().to_string();
                if tag.is_empty() {
                    continue;
                }
                map.entry(tag).or_default().entry(rel.clone()).or_default().push(t.name.clone());
            }
        }
    }
    let out = map
        .into_iter()
        .map(|(tag, files_map)| {
            let count: usize = files_map.values().map(|v| if v.is_empty() { 1 } else { v.len() }).sum();
            let files = files_map
                .into_iter()
                .map(|(file, mut tests)| {
                    tests.sort();
                    tests.dedup();
                    TagFileRef { file, tests }
                })
                .collect();
            TagInfo { tag, count, files }
        })
        .collect();
    Ok(out)
}

#[derive(Debug, Serialize, Clone)]
struct ImportRef {
    kind: String,
    path: String,
    line: usize,
    broken: bool,
}

#[derive(Debug, Serialize, Clone)]
struct FileImports {
    file: String,
    imports: Vec<ImportRef>,
}

/// Every static import in the project with a broken-target flag, so the
/// Import Graph panel can render the dependency structure without N
/// round-trips (one IPC call instead of one `parse_file` per file).
#[tauri::command]
fn project_imports(project_root: String) -> Result<Vec<FileImports>, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let mut files = Vec::new();
    collect_files_with_exts(&root, &root, &mut files, 2000, &["robot", "resource"]);
    let mut out = Vec::new();
    for f in files {
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        if content.len() > 512 * 1024 {
            continue;
        }
        let abs = f.to_string_lossy().to_string();
        let rel = f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/");
        let mut imports = Vec::new();
        for imp in parser::parse_imports(&content) {
            let kind = match imp.kind {
                parser::ImportKind::Resource => "Resource",
                parser::ImportKind::Library => "Library",
                parser::ImportKind::Variables => "Variables",
            }
            .to_string();
            let broken = resolve_import_path_with_root(&abs, &imp.path, Some(&root)).is_none()
                && !is_unresolvable_import(&imp.kind, &imp.path);
            imports.push(ImportRef { kind, path: imp.path, line: imp.line, broken });
        }
        if !imports.is_empty() {
            out.push(FileImports { file: rel, imports });
        }
    }
    out.sort_by(|a, b| a.file.cmp(&b.file));
    Ok(out)
}

#[derive(Debug, Serialize, Clone)]
struct LibKeyword {
    name: String,
    args: Vec<String>,
    doc: String,
}

#[derive(Debug, Serialize, Clone)]
struct LibSpec {
    name: String,
    version: String,
    doc: String,
    keywords: Vec<LibKeyword>,
}

/// Strip libdoc HTML (`<p>`, `<code>`, `<a>`, …) to plain text for display.
fn strip_libdoc_html(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut in_tag = false;
    for c in s.chars() {
        match c {
            '<' => in_tag = true,
            '>' => in_tag = false,
            _ if !in_tag => out.push(c),
            _ => {}
        }
    }
    out.replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&amp;", "&")
}

/// Library reference via `robot.libdoc --format JSON`: keyword names, arg
/// signatures and plain-text docs for any installed library or .py path.
/// Pure read-only probe — never imports the library into the IDE process.
#[tauri::command]
async fn lib_keywords(python: Option<String>, library: String) -> Result<LibSpec, String> {
    let library = library.trim().to_string();
    if library.is_empty() || library.len() > 200 {
        return Err("library name is empty or too long".to_string());
    }
    if library.contains([';', '&', '|', '`', '$', '"', '\'', '\n', '\r', '*', '?']) {
        return Err("library name contains unsupported characters".to_string());
    }
    let py = match python {
        Some(p) if !p.trim().is_empty() => p,
        _ => detect_python().await?.python,
    };
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let tmp = std::env::temp_dir().join(format!("easyrf-libdoc-{stamp}.json"));
    let tmp_s = tmp.to_string_lossy().to_string();
    let run = tokio::process::Command::new(py)
        .args(["-m", "robot.libdoc", "--format", "JSON", &library, &tmp_s])
        .output()
        .await
        .map_err(|e| format!("failed to run libdoc: {e}"))?;
    let raw = std::fs::read_to_string(&tmp).unwrap_or_default();
    let _ = std::fs::remove_file(&tmp);
    if !run.status.success() {
        let err = String::from_utf8_lossy(&run.stderr).trim().to_string();
        let tail = err.lines().last().unwrap_or("libdoc failed").to_string();
        return Err(tail.chars().take(300).collect());
    }
    let v: serde_json::Value = serde_json::from_str(&raw).map_err(|e| format!("libdoc JSON parse failed: {e}"))?;
    let name = v.get("name").and_then(|x| x.as_str()).unwrap_or(&library).to_string();
    let version = v.get("version").and_then(|x| x.as_str()).unwrap_or("").chars().take(40).collect::<String>();
    let doc = v.get("doc").and_then(|x| x.as_str()).map(strip_libdoc_html).unwrap_or_default();
    let doc = doc.chars().take(1500).collect::<String>().trim().to_string();
    let mut keywords = Vec::new();
    if let Some(arr) = v.get("keywords").and_then(|x| x.as_array()) {
        for k in arr.iter().take(2000) {
            let kname = k.get("name").and_then(|x| x.as_str()).unwrap_or("").to_string();
            if kname.is_empty() {
                continue;
            }
            let mut args = Vec::new();
            if let Some(aarr) = k.get("args").and_then(|x| x.as_array()) {
                for a in aarr.iter().take(25) {
                    let disp = a.get("repr").and_then(|x| x.as_str())
                        .or_else(|| a.get("name").and_then(|x| x.as_str()))
                        .unwrap_or("").to_string();
                    if !disp.is_empty() {
                        args.push(disp.chars().take(80).collect());
                    }
                }
            }
            let kdoc = k.get("doc").and_then(|x| x.as_str()).map(strip_libdoc_html).unwrap_or_default();
            let kdoc = kdoc.chars().take(1200).collect::<String>().trim().to_string();
            keywords.push(LibKeyword { name: kname, args, doc: kdoc });
        }
    }
    keywords.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(LibSpec { name, version, doc, keywords })
}

#[derive(Debug, Serialize, Clone)]
struct UndocItem {
    kind: String,
    name: String,
    file: String,
    line: usize,
}

#[derive(Debug, Serialize, Clone)]
struct DocsCoverage {
    keywords_total: usize,
    keywords_missing: Vec<UndocItem>,
    tests_total: usize,
    tests_missing: Vec<UndocItem>,
}

/// Documentation coverage: keywords and tests without `[Documentation]`.
/// Powers the Docs panel quality gate (one IPC call for the whole project).
#[tauri::command]
fn project_docs(project_root: String) -> Result<DocsCoverage, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let mut files = Vec::new();
    collect_files_with_exts(&root, &root, &mut files, 2000, &["robot", "resource"]);
    let mut cov = DocsCoverage { keywords_total: 0, keywords_missing: Vec::new(), tests_total: 0, tests_missing: Vec::new() };
    for f in files {
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        if content.len() > 512 * 1024 {
            continue;
        }
        let rel = f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/");
        for k in parser::parse_keywords(&content) {
            cov.keywords_total += 1;
            if k.doc.trim().is_empty() && cov.keywords_missing.len() < 300 {
                cov.keywords_missing.push(UndocItem { kind: "keyword".into(), name: k.name, file: rel.clone(), line: k.line });
            }
        }
        for t in parser::parse_tests(&content) {
            cov.tests_total += 1;
            if t.doc.trim().is_empty() && cov.tests_missing.len() < 300 {
                cov.tests_missing.push(UndocItem { kind: "test".into(), name: t.name, file: rel.clone(), line: t.line });
            }
        }
    }
    cov.keywords_missing.sort_by(|a, b| a.file.cmp(&b.file).then(a.line.cmp(&b.line)));
    cov.tests_missing.sort_by(|a, b| a.file.cmp(&b.file).then(a.line.cmp(&b.line)));
    Ok(cov)
}

#[derive(Debug, Serialize, Clone, PartialEq, Eq)]
struct DupeDef {
    file: String,
    line: usize,
}

#[derive(Debug, Serialize, Clone)]
struct DupeGroup {
    kind: String,
    name: String,
    defs: Vec<DupeDef>,
}

/// Duplicate definitions: same keyword (case-insensitive) defined in more
/// than one place, or same test name twice in one suite file. Robot
/// resolves keywords by import order, so dupes are a real correctness risk.
#[tauri::command]
fn project_duplicates(project_root: String) -> Result<Vec<DupeGroup>, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let mut kw_map: std::collections::BTreeMap<String, Vec<DupeDef>> = std::collections::BTreeMap::new();
    for k in build_workspace_index(&root).keywords {
        // Built-ins / stdlib (no source file) can't collide with project code.
        if k.source.is_empty() {
            continue;
        }
        kw_map.entry(k.name.to_lowercase()).or_default().push(DupeDef { file: k.source, line: k.line });
    }
    // Display name: first-seen original casing.
    let mut display: std::collections::HashMap<String, String> = std::collections::HashMap::new();
    let mut files = Vec::new();
    collect_files_with_exts(&root, &root, &mut files, 2000, &["robot", "resource"]);
    for f in &files {
        let content = match std::fs::read_to_string(f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        if content.len() > 512 * 1024 {
            continue;
        }
        for k in parser::parse_keywords(&content) {
            display.entry(k.name.to_lowercase()).or_insert(k.name.clone());
        }
    }
    let mut out = Vec::new();
    for (folded, mut defs) in kw_map {
        // Same file + same line counted once; distinct defs only.
        defs.sort_by(|a, b| a.file.cmp(&b.file).then(a.line.cmp(&b.line)));
        defs.dedup();
        // More than one definition — cross-file collision or a double
        // definition in one file — is a dupe either way.
        if defs.len() > 1 {
            let name = display.remove(&folded).unwrap_or(folded.clone());
            out.push(DupeGroup { kind: "keyword".into(), name, defs });
        }
    }
    // Same test name twice in one file.
    for f in &files {
        if f.extension().and_then(|s| s.to_str()) != Some("robot") {
            continue;
        }
        let content = match std::fs::read_to_string(f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        if content.len() > 512 * 1024 {
            continue;
        }
        let rel = f.strip_prefix(&root).unwrap_or(f).to_string_lossy().replace('\\', "/");
        let mut seen: std::collections::BTreeMap<String, Vec<DupeDef>> = std::collections::BTreeMap::new();
        let mut disp: std::collections::HashMap<String, String> = std::collections::HashMap::new();
        for t in parser::parse_tests(&content) {
            disp.entry(t.name.to_lowercase()).or_insert(t.name.clone());
            seen.entry(t.name.to_lowercase()).or_default().push(DupeDef { file: rel.clone(), line: t.line });
        }
        for (folded, defs) in seen {
            if defs.len() > 1 {
                out.push(DupeGroup { kind: "test".into(), name: disp.remove(&folded).unwrap_or(folded), defs });
            }
        }
    }
    out.sort_by(|a, b| a.kind.cmp(&b.kind).then(a.name.to_lowercase().cmp(&b.name.to_lowercase())));
    Ok(out.into_iter().take(200).collect())
}

#[derive(Debug, Serialize, Clone)]
struct TidyResult {
    formatted: String,
    changed: usize,
}

/// Conservative Robot Framework formatter: trims trailing whitespace,
/// collapses 3+ blank lines to 2, normalizes `***Section***` header
/// spacing, ensures a single trailing newline. Never reorders, aligns or
/// renames anything — safe to run on any file.
#[tauri::command]
fn tidy_robot(content: String) -> Result<TidyResult, String> {
    if content.len() > 512 * 1024 {
        return Err("file too large to tidy".to_string());
    }
    let mut out: Vec<String> = Vec::new();
    let mut blank_run = 0usize;
    let mut changed = 0usize;
    for raw in content.lines() {
        let mut line = raw.trim_end().to_string();
        // Normalize section headers: ***Settings*** / ***  settings  *** -> *** Settings ***
        if line.starts_with("***") && line.ends_with("***") && line.len() > 6 {
            let inner = line[3..line.len() - 3].trim();
            if !inner.is_empty() {
                let norm = format!("*** {inner} ***");
                if norm != line {
                    line = norm;
                }
            }
        }
        if line.trim().is_empty() {
            blank_run += 1;
            if blank_run > 2 {
                changed += 1;
                continue;
            }
            if line != raw {
                changed += 1;
            }
            out.push(String::new());
        } else {
            blank_run = 0;
            if line != raw {
                changed += 1;
            }
            out.push(line);
        }
    }
    let mut formatted = out.join("\n");
    if !formatted.is_empty() {
        formatted.push('\n');
    }
    if formatted != content && !content.ends_with('\n') && !content.is_empty() {
        // EOF-newline fix isn't a per-line change, count it once.
        changed += 1;
    }
    Ok(TidyResult { formatted, changed })
}

#[derive(Debug, Serialize, Clone)]
struct ToolVersions {
    robot: Option<String>,
    robocop: Option<String>,
    robotidy: Option<String>,
    pabot: Option<String>,
}

fn short_version(out: &str) -> Option<String> {
    let first = out.lines().find(|l| !l.trim().is_empty())?.trim().to_string();
    if first.is_empty() { None } else { Some(first.chars().take(120).collect()) }
}

async fn py_module_version(py: &str, module: &str, flag: &str) -> Option<String> {
    let out = tokio::process::Command::new(py)
        .arg("-m")
        .arg(module)
        .arg(flag)
        .output()
        .await
        .ok()?;
    if !out.status.success() && out.stdout.is_empty() && out.stderr.is_empty() {
        return None;
    }
    let combined = format!("{}\n{}", String::from_utf8_lossy(&out.stdout), String::from_utf8_lossy(&out.stderr));
    short_version(&combined)
}

/// Versions of the RF toolchain for the Env/Health panels. Missing tools
/// return None so the UI can offer one-click `pip install`.
#[tauri::command]
async fn tool_versions(python: Option<String>) -> Result<ToolVersions, String> {
    let py = match python {
        Some(p) if !p.trim().is_empty() => p,
        _ => detect_python().await?.python,
    };
    let (robot, robocop, robotidy, pabot) = tokio::join!(
        py_module_version(&py, "robot", "--version"),
        py_module_version(&py, "robocop", "--version"),
        py_module_version(&py, "robotidy", "--version"),
        py_module_version(&py, "pabot", "--version"),
    );
    Ok(ToolVersions { robot, robocop, robotidy, pabot })
}

/// Run Robocop on the project (or a single path) and return raw output
/// truncated to 30k chars. Error tells how to install when missing.
#[tauri::command]
async fn robocop_lint(project_root: String, target: Option<String>, python: Option<String>) -> Result<String, String> {
    let py = match python {
        Some(p) if !p.trim().is_empty() => p,
        _ => detect_python().await?.python,
    };
    let tgt = target.filter(|s| !s.trim().is_empty()).unwrap_or(project_root.clone());
    let out = tokio::process::Command::new(&py)
        .arg("-m")
        .arg("robocop")
        .arg(&tgt)
        .current_dir(&project_root)
        .output()
        .await
        .map_err(|e| {
            if e.kind() == std::io::ErrorKind::NotFound {
                format!("python not found: {py}")
            } else {
                e.to_string()
            }
        })?;
    let mut s = String::new();
    s.push_str(&String::from_utf8_lossy(&out.stdout));
    s.push_str(&String::from_utf8_lossy(&out.stderr));
    if s.trim().is_empty() {
        return Ok("robocop: clean (no issues)".to_string());
    }
    if s.contains("No module named robocop") {
        return Err("robocop is not installed for this Python — pip install robotframework-robocop".to_string());
    }
    Ok(s.chars().take(30000).collect())
}

/// Format Robot content with real Robotidy via a temp file. Returns the
/// formatted text; error tells how to install when missing.
#[tauri::command]
async fn robotidy_format(content: String, python: Option<String>) -> Result<String, String> {
    if content.len() > 512 * 1024 {
        return Err("file too large to format".to_string());
    }
    let py = match python {
        Some(p) if !p.trim().is_empty() => p,
        _ => detect_python().await?.python,
    };
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let tmp = std::env::temp_dir().join(format!("easyrf-tidy-{stamp}.robot"));
    std::fs::write(&tmp, &content).map_err(|e| e.to_string())?;
    let out = tokio::process::Command::new(&py)
        .arg("-m")
        .arg("robotidy")
        .arg(&tmp)
        .output()
        .await
        .map_err(|e| e.to_string())?;
    let stderr = String::from_utf8_lossy(&out.stderr).to_string();
    if !out.status.success() && stderr.contains("No module named robotidy") {
        let _ = std::fs::remove_file(&tmp);
        return Err("robotidy is not installed for this Python — pip install robotidy".to_string());
    }
    let formatted = std::fs::read_to_string(&tmp).map_err(|e| e.to_string())?;
    let _ = std::fs::remove_file(&tmp);
    if !out.status.success() && formatted == content {
        let msg = stderr.trim().lines().next().unwrap_or("robotidy failed").to_string();
        return Err(msg.chars().take(500).collect());
    }
    Ok(formatted)
}

#[derive(Debug, Serialize, Clone)]
struct ReportTest {
    name: String,
    status: String,
    elapsed_ms: i64,
    message: String,
    tags: Vec<String>,
    doc: String,
}

#[derive(Debug, Serialize, Clone, Default)]
struct ReportSuite {
    name: String,
    tests: Vec<ReportTest>,
    suites: Vec<ReportSuite>,
}

#[derive(Debug, Serialize)]
struct ReportTree {
    root: ReportSuite,
    total_tests: usize,
    truncated: bool,
}

fn attr<'a>(e: &'a quick_xml::events::BytesStart, key: &str) -> String {
    e.attributes()
        .filter_map(|a| a.ok())
        .find(|a| a.key.as_ref() == key)
        .map(|a| a.value.to_string())
        .unwrap_or_default()
}

/// Days since 1970-01-01 (Howard Hinnant's algorithm).
fn days_from_civil(y: i64, m: i64, d: i64) -> i64 {
    let y = if m <= 2 { y - 1 } else { y };
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let mp = (m + 9) % 12;
    let doy = (153 * mp + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146097 + doe - 719468
}

/// "20261126 10:30:00.123" (RF <= 6) or "2026-11-26T10:30:00.123456"
/// (RF 7 ISO) -> epoch millis. None on malformed input.
fn rf_time_ms(s: &str) -> Option<i64> {
    let flat: String = s.replace(['-', 'T'], "").replace(' ', "");
    // Now "YYYYMMDDHH:MM:SS[.ffffff]"
    if flat.len() < 14 {
        return None;
    }
    let (date, mut time) = flat.split_at(8);
    let y: i64 = date[0..4].parse().ok()?;
    let m: i64 = date[4..6].parse().ok()?;
    let d: i64 = date[6..8].parse().ok()?;
    let ms: i64 = match time.split_once('.') {
        Some((hms, frac)) => {
            time = hms;
            let mut f = frac.to_string();
            f.truncate(3);
            while f.len() < 3 {
                f.push('0');
            }
            f.parse().ok()?
        }
        None => 0,
    };
    let mut it = time.split(':');
    let hh: i64 = it.next()?.parse().ok()?;
    let mm: i64 = it.next()?.parse().ok()?;
    let ss: i64 = it.next()?.parse().ok()?;
    Some((((days_from_civil(y, m, d) * 24 + hh) * 60 + mm) * 60 + ss) * 1000 + ms)
}

struct TestFrame {
    name: String,
    doc: String,
    tags: Vec<String>,
    status: String,
    start: String,
    end: String,
    /// Direct elapsed (RF 7 `elapsed` attr, seconds) when no end timestamp exists.
    elapsed_ms: Option<i64>,
    message: String,
}

/// Fill a test frame from a `<status>` element, supporting both the legacy
/// `starttime`/`endtime` attributes and the RF 7 `start`/`elapsed` form.
fn capture_status(t: &mut TestFrame, e: &quick_xml::events::BytesStart) {
    t.status = attr(e, "status");
    let mut start = attr(e, "start");
    if start.is_empty() {
        start = attr(e, "starttime");
    }
    t.start = start;
    let end = attr(e, "endtime");
    if !end.is_empty() {
        t.end = end;
        t.elapsed_ms = None;
    } else {
        let el = attr(e, "elapsed");
        t.elapsed_ms = el.parse::<f64>().ok().map(|s| (s * 1000.0).round() as i64);
    }
}

struct SuiteFrame {
    name: String,
    tests: Vec<ReportTest>,
    suites: Vec<ReportSuite>,
}

#[tauri::command]
fn report_tree(output_xml: String, cap: Option<usize>) -> Result<ReportTree, String> {
    use quick_xml::events::Event;
    use quick_xml::reader::Reader;
    let limit = cap.unwrap_or(8000);
    let mut reader = Reader::from_file(&output_xml).map_err(|e| e.to_string())?;
    reader.config_mut().trim_text(true);
    let mut buf = Vec::new();
    let mut stack: Vec<SuiteFrame> = Vec::new();
    let mut root: Option<ReportSuite> = None;
    let mut cur: Option<TestFrame> = None;
    // Element nesting inside the current test, excluding metadata elements.
    // A <status> only belongs to the test itself when this is 0.
    let mut inner_depth: usize = 0;
    let mut in_test_status = false;
    let mut in_doc = false;
    let mut in_tag = false;
    let mut total_tests = 0usize;
    let mut truncated = false;
    // <statistics> and <errors> subtrees (suite stat entries etc.) are metadata.
    let mut skip_depth: usize = 0;
    // Metadata elements whose children belong to the test directly.
    let passthrough = |n: &str| {
        matches!(n, "status" | "tags" | "tag" | "doc" | "msg" | "timeout" | "arguments" | "assign" | "var" | "value")
    };
    loop {
        match reader.read_event_into(&mut buf) {
            Ok(Event::Empty(ref e)) if skip_depth > 0 => {}
            Ok(Event::Start(ref e)) if skip_depth > 0 => {
                skip_depth += 1;
            }
            Ok(Event::End(ref e)) if skip_depth > 0 => {
                skip_depth -= 1;
            }
            Ok(Event::Text(_)) if skip_depth > 0 => {}
            Ok(Event::Empty(ref e)) => match e.name().as_ref() {
                "suite" => {
                    let name = attr(e, "name");
                    stack.push(SuiteFrame { name, tests: Vec::new(), suites: Vec::new() });
                    let frame = stack.pop().unwrap();
                    let node = ReportSuite { name: frame.name, tests: frame.tests, suites: frame.suites };
                    if let Some(parent) = stack.last_mut() {
                        parent.suites.push(node);
                    } else {
                        root = Some(node);
                    }
                }
                "status" => {
                    if cur.is_some() && inner_depth == 0 {
                        if let Some(t) = cur.as_mut() {
                            capture_status(t, e);
                        }
                    }
                }
                _ => {}
            },
            Ok(Event::Start(ref e)) => match e.name().as_ref() {
                "statistics" | "errors" => {
                    skip_depth = 1;
                }
                "suite" => {
                    stack.push(SuiteFrame { name: attr(e, "name"), tests: Vec::new(), suites: Vec::new() });
                }
                "test" => {
                    cur = Some(TestFrame {
                        name: attr(e, "name"),
                        doc: String::new(),
                        tags: Vec::new(),
                        status: "PASS".into(),
                        start: String::new(),
                        end: String::new(),
                        elapsed_ms: None,
                        message: String::new(),
                    });
                    inner_depth = 0;
                }
                "status" => {
                    if cur.is_some() && inner_depth == 0 {
                        if let Some(t) = cur.as_mut() {
                            capture_status(t, e);
                        }
                        in_test_status = true;
                    }
                }
                "doc" => {
                    if cur.is_some() && inner_depth == 0 {
                        in_doc = true;
                    }
                }
                "tag" => {
                    if cur.is_some() {
                        in_tag = true;
                    }
                }
                other => {
                    if cur.is_some() && !passthrough(other) {
                        inner_depth += 1;
                    }
                }
            },
            Ok(Event::Text(ref e)) => {
                let txt = e.xml10_content().to_string();
                if in_test_status {
                    if let Some(t) = cur.as_mut() {
                        if t.message.len() < 3000 {
                            t.message.push_str(&txt);
                        }
                    }
                } else if in_doc {
                    if let Some(t) = cur.as_mut() {
                        t.doc.push_str(&txt);
                    }
                } else if in_tag {
                    let tag = txt.trim().to_string();
                    if !tag.is_empty() {
                        if let Some(t) = cur.as_mut() {
                            t.tags.push(tag);
                        }
                    }
                }
            }
            Ok(Event::End(ref e)) => match e.name().as_ref() {
                "suite" => {
                    if let Some(frame) = stack.pop() {
                        let node = ReportSuite { name: frame.name, tests: frame.tests, suites: frame.suites };
                        if let Some(parent) = stack.last_mut() {
                            parent.suites.push(node);
                        } else {
                            root = Some(node);
                        }
                    }
                }
                "test" => {
                    if let Some(t) = cur.take() {
                        total_tests += 1;
                        if total_tests <= limit {
                            let elapsed_ms = t.elapsed_ms.unwrap_or_else(|| {
                                match (rf_time_ms(&t.start), rf_time_ms(&t.end)) {
                                    (Some(a), Some(b)) => (b - a).max(0),
                                    _ => -1,
                                }
                            });
                            let node = ReportTest {
                                name: t.name,
                                status: t.status,
                                elapsed_ms,
                                message: t.message.trim().to_string(),
                                tags: t.tags,
                                doc: t.doc.trim().to_string(),
                            };
                            if let Some(top) = stack.last_mut() {
                                top.tests.push(node);
                            }
                        } else {
                            truncated = true;
                        }
                    }
                    inner_depth = 0;
                    in_test_status = false;
                    in_doc = false;
                    in_tag = false;
                }
                "status" => {
                    in_test_status = false;
                }
                "doc" => {
                    in_doc = false;
                }
                "tag" => {
                    in_tag = false;
                }
                other => {
                    if cur.is_some() && !passthrough(other) && inner_depth > 0 {
                        inner_depth -= 1;
                    }
                }
            },
            Ok(Event::Eof) => break,
            Err(e) => return Err(e.to_string()),
            _ => {}
        }
        buf.clear();
    }
    Ok(ReportTree { root: root.unwrap_or_default(), total_tests, truncated })
}

#[derive(serde::Deserialize)]
struct TestStep {
    keyword: String,
    args: String,
}
#[tauri::command]
fn test_block(
    name: String,
    doc: String,
    tags: Vec<String>,
    timeout: String,
    setup: String,
    steps: Vec<TestStep>,
    teardown: String,
) -> Result<String, String> {
    if name.trim().is_empty() {
        return Err("test name is empty".into());
    }
    let mut out = format!("{}\n", name.trim());
    let doc = doc.trim();
    out.push_str(&format!("    [Documentation]    {}\n", if doc.is_empty() { name.trim() } else { doc }));
    let tags: Vec<String> = tags.into_iter().map(|t| t.trim().to_string()).filter(|t| !t.is_empty()).collect();
    if !tags.is_empty() {
        out.push_str(&format!("    [Tags]    {}\n", tags.join("    ")));
    }
    if !timeout.trim().is_empty() {
        out.push_str(&format!("    [Timeout]    {}\n", timeout.trim()));
    }
    if !setup.trim().is_empty() {
        out.push_str(&format!("    [Setup]    {}\n", setup.trim()));
    }
    if steps.iter().all(|s| s.keyword.trim().is_empty()) {
        out.push_str("    No Operation\n");
    } else {
        for s in steps {
            if s.keyword.trim().is_empty() {
                continue;
            }
            if s.args.trim().is_empty() {
                out.push_str(&format!("    {}\n", s.keyword.trim()));
            } else {
                out.push_str(&format!("    {}    {}\n", s.keyword.trim(), s.args.trim()));
            }
        }
    }
    if !teardown.trim().is_empty() {
        out.push_str(&format!("    [Teardown]    {}\n", teardown.trim()));
    }
    Ok(out)
}

#[tauri::command]
fn get_test_block(path: String, name: String) -> Result<Option<String>, String> {
    let content = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    Ok(parser::get_test_block(&content, &name))
}

#[tauri::command]
fn upsert_test_in_file(path: String, target: Option<String>, block: String) -> Result<(), String> {
    let content = std::fs::read_to_string(&path).unwrap_or_default();
    let next = parser::upsert_test(&content, target.as_deref(), &block);
    if let Some(parent) = PathBuf::from(&path).parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let normalized = next.replace("\r\n", "\n");
    std::fs::write(&path, normalized).map_err(|e| e.to_string())
}

#[derive(Serialize, Debug)]
struct TestListEntry {
    name: String,
    line: usize,
    tags: Vec<String>,
}

#[derive(Serialize, Debug)]
struct SuiteTests {
    /// Requested suite as given (relative file or folder path).
    suite: String,
    /// Resolved .robot file, project-relative. For a folder suite there is
    /// one entry per .robot file found inside it.
    file: String,
    tests: Vec<TestListEntry>,
    /// True when the path doesn't exist (stale preset, typo).
    missing: bool,
    /// True when the listing was cut by a safety cap (see below) — the
    /// picker shows this instead of silently hiding tests.
    #[serde(default)]
    truncated: bool,
}

/// A runnable suite: a `.robot` file under a `Tests` folder that isn't a
/// suite-initialization file. `__init__.robot` files are executed
/// automatically by Robot and must never be passed as suites; `POM/`,
/// `Resources/` etc. hold keywords, not suites.
fn is_runnable_suite(rel: &str) -> bool {
    let mut parts: Vec<&str> = rel.split('/').collect();
    let file = parts.pop().unwrap_or("");
    if file.eq_ignore_ascii_case("__init__.robot") {
        return false;
    }
    if !file.to_lowercase().ends_with(".robot") {
        return false;
    }
    parts.iter().any(|p| p.eq_ignore_ascii_case("tests"))
}

/// Flat sorted list of runnable suites (see `is_runnable_suite`).
/// The Run panel uses this instead of walking the whole explorer tree, so
/// even thousands of suites stay cheap to discover.
#[derive(Serialize, Debug)]
struct RobotSuites {
    files: Vec<String>,
    truncated: bool,
}

#[tauri::command]
fn list_robot_suites(project_root: String) -> Result<RobotSuites, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    const CAP: usize = 20_000;
    let mut files = Vec::new();
    collect_files_with_exts(&root, &root, &mut files, CAP + 1, &["robot"]);
    files.sort();
    let mut rel: Vec<String> = files
        .into_iter()
        .map(|f| f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/"))
        .filter(|r| is_runnable_suite(r))
        .collect();
    let truncated = rel.len() > CAP;
    if truncated {
        rel.truncate(CAP);
    }
    Ok(RobotSuites { files: rel, truncated })
}

fn tests_of_file(path: &std::path::Path) -> Vec<TestListEntry> {
    let content = match std::fs::read_to_string(path) {
        Ok(c) => c,
        Err(_) => return Vec::new(),
    };
    parser::parse_tests(&content)
        .into_iter()
        .map(|t| TestListEntry { name: t.name, line: t.line, tags: t.tags.into_iter().take(10).collect() })
        .collect()
}

#[tauri::command]
fn list_tests(path: String) -> Result<Vec<TestListEntry>, String> {
    let content = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    Ok(parser::parse_tests(&content)
        .into_iter()
        .map(|t| TestListEntry { name: t.name, line: t.line, tags: t.tags.into_iter().take(10).collect() })
        .collect())
}

/// Tests for whole suites in one round-trip: each entry may be a `.robot`
/// file or a folder (expanded to the `.robot` files inside it, sorted).
/// Powers the Run panel's test picker and `--test` expansion for folders.
///
/// Scale guards (10k-suite projects exist): at most 500 requested suites,
/// 1000 files per folder, 5000 entries total. Anything cut sets
/// `truncated` so the UI warns instead of silently dropping tests.
#[tauri::command]
fn list_suite_tests(project_root: String, suites: Vec<String>) -> Result<Vec<SuiteTests>, String> {
    const MAX_SUITES: usize = 500;
    const MAX_FILES_PER_DIR: usize = 1000;
    const MAX_ENTRIES: usize = 5000;
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let mut out = Vec::new();
    for s in suites.iter().take(MAX_SUITES) {
        if out.len() >= MAX_ENTRIES {
            break;
        }
        let rel = s.trim().trim_start_matches("./");
        if rel.is_empty() {
            continue;
        }
        let abs = root.join(rel);
        if abs.is_file() {
            out.push(SuiteTests {
                suite: rel.to_string(),
                file: rel.to_string(),
                tests: tests_of_file(&abs),
                missing: false,
                truncated: false,
            });
        } else if abs.is_dir() {
            let mut files = Vec::new();
            collect_files_with_exts(&abs, &root, &mut files, MAX_FILES_PER_DIR + 1, &["robot"]);
            files.sort();
            // Suite init files run automatically; passing them as suites is wrong.
            files.retain(|f| {
                f.file_name().and_then(|s| s.to_str()).map(|n| !n.eq_ignore_ascii_case("__init__.robot")).unwrap_or(true)
            });
            let mut cut = files.len() > MAX_FILES_PER_DIR;
            if cut {
                files.truncate(MAX_FILES_PER_DIR);
            }
            if files.is_empty() {
                out.push(SuiteTests { suite: rel.to_string(), file: rel.to_string(), tests: Vec::new(), missing: false, truncated: false });
            }
            for f in files {
                if out.len() >= MAX_ENTRIES {
                    cut = true;
                    break;
                }
                let fr = f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/");
                out.push(SuiteTests { suite: rel.to_string(), file: fr, tests: tests_of_file(&f), missing: false, truncated: false });
            }
            if cut {
                // Mark the whole folder expansion as partial.
                for e in out.iter_mut().rev().take_while(|e| e.suite == rel) {
                    e.truncated = true;
                }
            }
        } else {
            out.push(SuiteTests { suite: rel.to_string(), file: rel.to_string(), tests: Vec::new(), missing: true, truncated: false });
        }
    }
    Ok(out)
}

/// Locator name rules: UPPER_SNAKE at column 0 (`LOGIN_SUBMIT_BUTTON`).
fn sanitize_locator_name(name: &str) -> Result<String, String> {
    let n = name.trim().to_uppercase().replace([' ', '-'], "_");
    if n.len() < 2 {
        return Err("locator name is too short (e.g. LOGIN_SUBMIT_BUTTON)".into());
    }
    let mut chars = n.chars();
    let first = chars.next().unwrap();
    if !first.is_ascii_alphabetic() && first != '_' {
        return Err("locator name must start with a letter or underscore".into());
    }
    if !n.chars().all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_') {
        return Err("locator name may only contain A-Z, 0-9 and underscore".into());
    }
    Ok(n)
}

/// Comma-separated lambda parameter list (`element_tag, index`): valid
/// Python identifiers, unique, at most 6.
fn parse_lambda_params(raw: &str) -> Result<Vec<String>, String> {
    let items: Vec<String> = raw
        .split(',')
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect();
    if items.is_empty() {
        return Err("dynamic locator needs at least one parameter (e.g. index)".into());
    }
    if items.len() > 6 {
        return Err("at most 6 lambda parameters are supported".into());
    }
    let mut seen = std::collections::HashSet::new();
    for it in &items {
        let mut ch = it.chars();
        let first = ch.next().unwrap();
        if !first.is_ascii_alphabetic() && first != '_' {
            return Err(format!("bad parameter name: {it}"));
        }
        if !it.chars().all(|c| c.is_ascii_alphanumeric() || c == '_') {
            return Err(format!("bad parameter name: {it}"));
        }
        if !seen.insert(it.clone()) {
            return Err(format!("duplicate parameter name: {it}"));
        }
    }
    Ok(items)
}

/// A stored locator definition: the raw selector plus lambda parameters
/// (empty for static locators).
#[derive(Serialize)]
struct LocatorDef {
    selector: String,
    params: Vec<String>,
}

/// Parse one `NAME = ...` definition out of a Python locators file.
/// Handles `NAME = """..."""`, `NAME = lambda p, ...: f"""..."""` and
/// plain single-line assignments.
fn parse_locator_def(content: &str, uname: &str) -> Option<LocatorDef> {
    let lines: Vec<&str> = content.lines().collect();
    let mut i = 0;
    while i < lines.len() {
        let l = lines[i];
        if l.starts_with(' ') || l.starts_with('\t') {
            i += 1;
            continue;
        }
        let t = l.trim_start();
        if t.len() < uname.len() || &t[..uname.len()] != uname {
            i += 1;
            continue;
        }
        let rest = t[uname.len()..].trim_start();
        if !rest.starts_with('=') {
            i += 1;
            continue;
        }
        let mut after_eq = rest[1..].trim_start();
        let mut params: Vec<String> = Vec::new();
        if after_eq.starts_with("lambda") {
            after_eq = after_eq["lambda".len()..].trim_start();
            if let Some(colon) = after_eq.find(':') {
                params = after_eq[..colon]
                    .split(',')
                    .map(|s| s.trim().to_string())
                    .filter(|s| !s.is_empty())
                    .collect();
                after_eq = after_eq[colon + 1..].trim_start();
            }
        }
        if let Some(q) = after_eq.find("\"\"\"") {
            let after_open = &after_eq[q + 3..];
            if let Some(end) = after_open.find("\"\"\"") {
                return Some(LocatorDef { selector: after_open[..end].trim().to_string(), params });
            }
            let mut buf = vec![after_open.to_string()];
            let mut j = i + 1;
            while j < lines.len() {
                if let Some(end) = lines[j].find("\"\"\"") {
                    buf.push(lines[j][..end].to_string());
                    return Some(LocatorDef { selector: buf.join("\n").trim().to_string(), params });
                }
                buf.push(lines[j].to_string());
                j += 1;
            }
            return None;
        }
        let v = after_eq.trim();
        if v.is_empty() {
            return None;
        }
        let unq = v.strip_prefix('f').unwrap_or(v).trim_start();
        let inner = if unq.len() >= 2
            && ((unq.starts_with('"') && unq.ends_with('"')) || (unq.starts_with('\'') && unq.ends_with('\'')))
        {
            &unq[1..unq.len() - 1]
        } else {
            v
        };
        return Some(LocatorDef { selector: inner.trim().to_string(), params });
    }
    None
}

/// Read one locator back (for editing in the Locator Builder).
/// Returns null when the file has no such definition.
#[tauri::command]
fn get_locator(path: String, name: String) -> Result<Option<LocatorDef>, String> {
    let uname = sanitize_locator_name(&name)?;
    let content = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    Ok(parse_locator_def(&content, &uname))
}

/// Delete one `NAME = ...` locator definition from a Python locators file.
/// Returns true when something was removed.
#[tauri::command]
fn remove_locator(path: String, name: String) -> Result<bool, String> {
    let uname = sanitize_locator_name(&name)?;
    let content = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let lines: Vec<&str> = content.lines().collect();
    let mut start: Option<usize> = None;
    for (idx, l) in lines.iter().enumerate() {
        if l.starts_with(' ') || l.starts_with('\t') {
            continue;
        }
        let t = l.trim_start();
        if t.len() >= uname.len() && &t[..uname.len()] == uname {
            let rest = t[uname.len()..].trim_start();
            if rest.starts_with('=') {
                start = Some(idx);
                break;
            }
        }
    }
    let s = match start {
        Some(s) => s,
        None => return Ok(false),
    };
    let mut e = s + 1;
    let window: String = lines[s..].join("\n");
    if window.contains("\"\"\"") {
        let mut e2 = s + 1;
        loop {
            let chunk: String = lines[s..e2.min(lines.len())].join("\n");
            if chunk.matches("\"\"\"").count() >= 2 || e2 >= lines.len() {
                break;
            }
            e2 += 1;
        }
        e = e2.min(lines.len());
    } else {
        while e < lines.len() && lines[e - 1].trim_end().ends_with('\\') {
            e += 1;
        }
    }
    let mut owned: Vec<String> = lines.iter().map(|l| l.to_string()).collect();
    // Swallow one preceding blank line so no gap is left behind.
    let mut from = s;
    if from > 0 && owned[from - 1].trim().is_empty() {
        from -= 1;
    }
    owned.drain(from..e);
    let mut out = owned.join("\n");
    if content.ends_with('\n') && !out.is_empty() {
        out.push('\n');
    }
    std::fs::write(&path, out).map_err(|e| e.to_string())?;
    Ok(true)
}
/// Insert or replace one locator definition in a Python locators file
/// (e.g. `POM/Locators/Shared/Login.py`):
/// - static:  `NAME = """\nselector\n"""\n`
/// - dynamic: `NAME = lambda p1, p2: f"""\nselector-template\n"""\n`
///   (callable from Robot as `${NAME('a','b')}`).
/// Existing definitions of the same NAME are replaced in place.
#[tauri::command]
fn upsert_locator_in_file(path: String, name: String, selector: String, params: Option<String>) -> Result<(), String> {
    let uname = sanitize_locator_name(&name)?;
    let sel = selector.trim().replace("\r\n", "\n");
    if sel.is_empty() {
        return Err("locator value is empty".into());
    }
    if sel.contains("\"\"\"") {
        return Err("locator value must not contain triple quotes".into());
    }
    if sel.len() > 4000 {
        return Err("locator value is too long (max 4000 chars)".into());
    }
    let lambda_params: Option<String> = match params {
        Some(p) if !p.trim().is_empty() => Some(parse_lambda_params(&p)?.join(", ")),
        _ => None,
    };
    let block = match &lambda_params {
        Some(p) => format!("{uname} = lambda {p}: f\"\"\"\n{sel}\n\"\"\"\n"),
        None => format!("{uname} = \"\"\"\n{sel}\n\"\"\"\n"),
    };
    let content = std::fs::read_to_string(&path).unwrap_or_default();
    let mut lines: Vec<String> = content.lines().map(|l| l.to_string()).collect();
    // Locate an existing `NAME = ...` definition at column 0.
    let mut start: Option<usize> = None;
    for (i, l) in lines.iter().enumerate() {
        let t = l.trim_start();
        // Column-0 only: indented uses inside lambdas must not match.
        if l.starts_with(' ') || l.starts_with('\t') {
            continue;
        }
        if t.len() < uname.len() {
            continue;
        }
        if &t[..uname.len()] != uname {
            continue;
        }
        let rest = t[uname.len()..].trim_start();
        if rest.starts_with('=') {
            start = Some(i);
            break;
        }
    }
    if let Some(s) = start {
        // End of the old definition: for triple-quoted blocks consume until
        // the closing `"""`; otherwise one line + `\` continuations.
        let mut e = s + 1;
        let window: String = lines[s..].join("\n");
        if window.contains("\"\"\"") {
            let mut e2 = s + 1;
            loop {
                let chunk: String = lines[s..e2.min(lines.len())].join("\n");
                if chunk.matches("\"\"\"").count() >= 2 || e2 >= lines.len() {
                    break;
                }
                e2 += 1;
            }
            e = e2.min(lines.len());
        } else {
            while e < lines.len() && lines[e - 1].trim_end().ends_with('\\') {
                e += 1;
            }
        }
        let block_lines: Vec<String> = block.lines().map(|l| l.to_string()).collect();
        lines.splice(s..e, block_lines);
    } else {
        if !lines.is_empty() && !lines.last().map(|l| l.trim().is_empty()).unwrap_or(true) {
            lines.push(String::new());
        }
        lines.extend(block.lines().map(|l| l.to_string()));
    }
    let mut out = lines.join("\n");
    if !out.ends_with('\n') {
        out.push('\n');
    }
    if let Some(parent) = PathBuf::from(&path).parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
    }
    std::fs::write(&path, out).map_err(|e| e.to_string())
}

#[derive(Debug, Serialize, Clone)]
struct RenameHit {
    file: String,
    replacements: usize,
}

/// Rename a keyword across every .resource/.robot file (whole-token,
/// case-insensitive). Returns per-file replacement counts.
#[tauri::command]
fn rename_keyword(project_root: String, old: String, new: String, dry_run: Option<bool>) -> Result<Vec<RenameHit>, String> {
    if old.trim().is_empty() || new.trim().is_empty() {
        return Err("old and new names are required".into());
    }
    let preview = dry_run.unwrap_or(false);
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let mut files = Vec::new();
    collect_index_files(&root, &root, &mut files, 2000);
    let mut hits = Vec::new();
    for f in files {
        let ext = f.extension().and_then(|s| s.to_str()).unwrap_or("");
        if ext != "resource" && ext != "robot" {
            continue;
        }
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        let (next, n) = parser::rename_keyword_occurrences(&content, old.trim(), new.trim());
        if n > 0 {
            if !preview {
                std::fs::write(&f, next).map_err(|e| e.to_string())?;
            }
            hits.push(RenameHit {
                file: f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/"),
                replacements: n,
            });
        }
    }
    hits.sort_by(|a, b| a.file.cmp(&b.file));
    Ok(hits)
}

#[tauri::command]
fn rename_variable(project_root: String, old: String, new: String, dry_run: Option<bool>) -> Result<Vec<RenameHit>, String> {
    if !parser::is_valid_var_name(&new) {
        return Err("new name must be a plain variable name like BASE_URL or ${BASE_URL}".into());
    }
    let preview = dry_run.unwrap_or(false);
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let old_inner = parser::var_inner(old.trim()).to_string();
    let new_inner = parser::var_inner(new.trim()).to_string();
    if old_inner.is_empty() {
        return Err("old and new names are required".into());
    }
    let mut files = Vec::new();
    collect_index_files(&root, &root, &mut files, 2000);
    let mut hits = Vec::new();
    for f in files {
        let ext = f.extension().and_then(|s| s.to_str()).unwrap_or("");
        if ext != "resource" && ext != "robot" && ext != "py" {
            continue;
        }
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        let (next, n) = if ext == "py" {
            // .py variables files: braced uses + the top-level definition.
            let (step1, n1) = parser::rename_variable_occurrences(&content, &old_inner, &new_inner);
            let (step2, n2) = parser::rename_py_assignment(&step1, &old_inner, &new_inner);
            (step2, n1 + n2)
        } else {
            parser::rename_variable_occurrences(&content, &old_inner, &new_inner)
        };
        if n > 0 {
            if !preview {
                std::fs::write(&f, next).map_err(|e| e.to_string())?;
            }
            hits.push(RenameHit {
                file: f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/"),
                replacements: n,
            });
        }
    }
    hits.sort_by(|a, b| a.file.cmp(&b.file));
    Ok(hits)
}

#[derive(Debug, Serialize, Clone, Default)]
struct OrganizeResult {
    kept: Vec<String>,
    removed: Vec<String>,
}

/// Sort-free cleanup of `*** Settings ***` imports: drops exact duplicates
/// and imports whose keywords/variables are provably unused.
/// Missing targets and stdlib/plugin libraries are always kept.
#[tauri::command]
fn organize_imports(project_root: String, path: String) -> Result<OrganizeResult, String> {
    use parser::ImportKind;
    let root = PathBuf::from(&project_root);
    let content = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let lines: Vec<&str> = content.lines().collect();

    // Provided names per import path (None = cannot verify -> keep).
    let mut provided: std::collections::HashMap<String, (Vec<String>, Vec<String>)> =
        std::collections::HashMap::new();
    let provide_for = |imp_path: &str, importing_file: &str| -> Option<(Vec<String>, Vec<String>)> {
        if imp_path.contains('$') || imp_path.starts_with('/') || imp_path.contains("://") {
            return None;
        }
        if imp_path.len() > 2 && imp_path.chars().nth(1) == Some(':') {
            return None;
        }
        let rel = PathBuf::from(imp_path);
        let cand = root.join(&rel);
        let target = if cand.exists() {
            cand
        } else {
            PathBuf::from(importing_file).parent().map(|d| d.join(&rel)).filter(|p| p.exists())?
        };
        let src = std::fs::read_to_string(&target).ok()?;
        if imp_path.ends_with(".py") {
            let syms = parser::parse_py_symbols(&src);
            Some((
                syms.keywords.into_iter().map(|k| k.name).collect(),
                syms.variables.into_iter().map(|v| format!("${{{}}}", v.name)).collect(),
            ))
        } else {
            Some((
                parser::parse_keywords(&src).into_iter().map(|k| k.name).collect(),
                parser::parse_variables(&src).into_iter().map(|v| v.name).collect(),
            ))
        }
    };

    let mut seen: std::collections::HashSet<String> = std::collections::HashSet::new();
    let mut drop_lines: std::collections::HashSet<usize> = std::collections::HashSet::new();
    let mut kept: Vec<String> = Vec::new();
    let mut removed: Vec<String> = Vec::new();
    let mut in_settings = false;
    let mut skip_continuation = false;
    for (i, raw) in lines.iter().enumerate() {
        let t = raw.trim();
        if t.starts_with("***") {
            in_settings = t.to_lowercase().contains("setting");
            skip_continuation = false;
            continue;
        }
        if !in_settings || t.is_empty() || t.starts_with('#') {
            skip_continuation = false;
            continue;
        }
        if t.starts_with("...") {
            if skip_continuation {
                drop_lines.insert(i);
            }
            continue;
        }
        skip_continuation = false;
        let mut parts = t.split_whitespace();
        let key = parts.next().unwrap_or("").to_lowercase();
        let is_import = matches!(key.as_str(), "resource" | "library" | "variables");
        if !is_import {
            continue;
        }
        let norm = t.split_whitespace().collect::<Vec<_>>().join(" ");
        if !seen.insert(norm) {
            // Exact duplicate import line.
            drop_lines.insert(i);
            skip_continuation = key == "library";
            let p = t.split_whitespace().nth(1).unwrap_or("").to_string();
            if !removed.contains(&p) {
                removed.push(p);
            }
            continue;
        }
        let imp_path = t.split_whitespace().nth(1).unwrap_or("").to_string();
        let kind = match key.as_str() {
            "resource" => ImportKind::Resource,
            "library" => ImportKind::Library,
            _ => ImportKind::Variables,
        };
        let is_stdlib = matches!(kind, ImportKind::Library)
            && !imp_path.contains('/')
            && !imp_path.contains('\\')
            && !imp_path.ends_with(".py");
        if is_stdlib {
            kept.push(imp_path);
            continue;
        }
        let (kws, vars) = match provided.get(&imp_path).cloned() {
            Some(v) => v,
            None => match provide_for(&imp_path, &path) {
                Some(v) => {
                    provided.insert(imp_path.clone(), v.clone());
                    v
                }
                None => {
                    kept.push(imp_path); // unverifiable: keep
                    continue;
                }
            },
        };
        if kws.is_empty() && vars.is_empty() {
            kept.push(imp_path); // nothing extractable: keep
            continue;
        }
        let body_uses_kw = !parser::find_used_keywords(&content, &kws).is_empty();
        let tokens = parser::extract_var_tokens(&content);
        let body_uses_var = vars.iter().any(|v| tokens.contains(v));
        if body_uses_kw || body_uses_var {
            kept.push(imp_path);
        } else {
            drop_lines.insert(i);
            skip_continuation = key == "library";
            removed.push(imp_path);
        }
    }
    if drop_lines.is_empty() {
        return Ok(OrganizeResult { kept, removed });
    }
    let next: Vec<&str> = lines
        .iter()
        .enumerate()
        .filter(|(i, _)| !drop_lines.contains(i))
        .map(|(_, l)| *l)
        .collect();
    let mut out = next.join("\n");
    if content.ends_with('\n') {
        out.push('\n');
    }
    std::fs::write(&path, out).map_err(|e| e.to_string())?;
    Ok(OrganizeResult { kept, removed })
}

#[derive(Debug, Serialize, Clone)]
struct UnusedEntry {    kind: String,
    name: String,
    source: String,
    line: usize,
    occurrences: usize,
}

/// Keywords and variables defined but never used anywhere
/// (a single occurrence = only its own definition).
#[tauri::command]
fn find_unused(project_root: String, cap: Option<usize>) -> Result<Vec<UnusedEntry>, String> {    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let limit = cap.unwrap_or(200);
    let idx = build_workspace_index(&root);
    let mut files: Vec<(String, String)> = Vec::new();
    let mut raw_paths = Vec::new();
    collect_index_files(&root, &root, &mut raw_paths, 2000);
    for f in raw_paths {
        let ext = f.extension().and_then(|s| s.to_str()).unwrap_or("");
        if ext != "resource" && ext != "robot" && ext != "py" {
            continue;
        }
        if let Ok(c) = std::fs::read_to_string(&f) {
            files.push((f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/"), c));
        }
    }
    let mut out = Vec::new();
    // Lowered per-line buffers are built once; a symbol counts as used on the
    // first whole-token hit outside its own definition line.
    let lowered_lines: Vec<(String, Vec<Vec<char>>)> = files
        .iter()
        .map(|(p, c)| (p.clone(), c.to_lowercase().lines().map(|l| l.chars().collect()).collect()))
        .collect();
    let has_use_elsewhere = |source: &str, line: usize, name: &str| -> bool {
        let n: Vec<char> = name.to_lowercase().chars().collect();
        lowered_lines.iter().any(|(p, lines)| {
            lines.iter().enumerate().any(|(i, l)| {
                if p == source && i + 1 == line {
                    return false;
                }
                parser::count_occurrences_chars(l, &n, 1) > 0
            })
        })
    };
    for k in &idx.keywords {
        if out.len() >= limit {
            break;
        }
        if !has_use_elsewhere(&k.source, k.line, &k.name) {
            out.push(UnusedEntry {
                kind: "keyword".into(),
                name: k.name.clone(),
                source: k.source.clone(),
                line: k.line,
                occurrences: 0,
            });
        }
    }
    for v in &idx.variables {
        if out.len() >= limit {
            break;
        }
        if !has_use_elsewhere(&v.source, v.line, &v.name) {
            out.push(UnusedEntry {
                kind: "variable".into(),
                name: v.name.clone(),
                source: v.source.clone(),
                line: v.line,
                occurrences: 0,
            });
        }
    }
    out.sort_by(|a, b| a.source.cmp(&b.source).then(a.name.cmp(&b.name)));
    Ok(out)
}

#[derive(Debug, Serialize, Clone, serde::Deserialize)]
struct RunRecord {
    ts: i64,
    suites: Vec<String>,
    vars: Vec<String>,
    log_level: String,
    passed: u32,
    failed: u32,
    skipped: u32,
    #[serde(default)]
    elapsed_secs: f64,
    output_xml: String,
    code: i32,
}

#[tauri::command]
fn list_runs(project_root: String) -> Result<Vec<RunRecord>, String> {
    let p = PathBuf::from(&project_root).join("Results").join(".easyrf-runs.jsonl");
    let content = match std::fs::read_to_string(&p) {
        Ok(c) => c,
        Err(_) => return Ok(vec![]),
    };
    let mut out = Vec::new();
    for line in content.lines().rev().take(100) {
        if let Ok(r) = serde_json::from_str::<RunRecord>(line) {
            out.push(r);
        }
    }
    Ok(out)
}

fn record_run(project_root: &str, rec: &RunRecord) {
    let dir = PathBuf::from(project_root).join("Results");
    let _ = std::fs::create_dir_all(&dir);
    if let Ok(mut s) = serde_json::to_string(rec) {
        s.push('\n');
        use std::io::Write;
        if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(dir.join(".easyrf-runs.jsonl")) {
            let _ = f.write_all(s.as_bytes());
        }
    }
}

#[derive(Debug, Serialize)]
struct ProjectConfig {
    easyrf: EasyrfFile,
    easyrf_exists: bool,
    robot_toml: Option<RobotTomlView>,
    robot_toml_path: Option<String>,
}

fn parse_envs_value(v: &toml::Value, run_log: &str, run_out: &str) -> Vec<EnvPreset> {
    // Preferred: [envs.local] / [envs.uat] tables.
    if let Some(t) = v.get("envs").and_then(|x| x.as_table()) {
        let mut out = Vec::new();
        for (name, item) in t {
            if let Some(m) = item.as_table() {
                let s = |k: &str| m.get(k).and_then(|x| x.as_str()).map(|x| x.to_string()).unwrap_or_default();
                let arr = |k: &str| {
                    m.get(k)
                        .and_then(|x| x.as_array())
                        .map(|a| a.iter().filter_map(|e| e.as_str().map(|s| s.to_string())).collect())
                        .unwrap_or_default()
                };
                let num = |k: &str| m.get(k).and_then(|x| x.as_integer()).unwrap_or(0).max(0) as u32;
                out.push(EnvPreset {
                    name: name.clone(),
                    python: s("python"),
                    log_level: s("log_level"),
                    output_dir: s("output_dir"),
                    suites: {
                        let a: Vec<String> = arr("suites");
                        if a.is_empty() { vec!["Tests".to_string()] } else { a }
                    },
                    tests: arr("tests"),
                    include_tags: arr("include_tags"),
                    exclude_tags: arr("exclude_tags"),
                    parallel: num("parallel"),
                    vars: arr("vars"),
                });
            }
        }
        if !out.is_empty() {
            out.sort_by(|a, b| a.name.cmp(&b.name));
            // Fill blanks from global run defaults (keeps TOML terse).
            for e in out.iter_mut() {
                if e.log_level.trim().is_empty() {
                    e.log_level = run_log.to_string();
                }
                if e.output_dir.trim().is_empty() {
                    e.output_dir = run_out.to_string();
                }
            }
            return out;
        }
    }
    // Legacy alt: [[envs]] array with `name` fields.
    if let Some(a) = v.get("envs").and_then(|x| x.as_array()) {
        let mut out = Vec::new();
        for e in a {
            if let (Some(name), Some(m)) = (e.get("name").and_then(|x| x.as_str()), e.as_table()) {
                let s = |k: &str| m.get(k).and_then(|x| x.as_str()).map(|x| x.to_string()).unwrap_or_default();
                let arr = |k: &str| {
                    m.get(k)
                        .and_then(|x| x.as_array())
                        .map(|a| a.iter().filter_map(|e| e.as_str().map(|s| s.to_string())).collect())
                        .unwrap_or_default()
                };
                let num = |k: &str| m.get(k).and_then(|x| x.as_integer()).unwrap_or(0).max(0) as u32;
                out.push(EnvPreset {
                    name: name.to_string(),
                    python: s("python"),
                    log_level: if s("log_level").is_empty() { run_log.to_string() } else { s("log_level") },
                    output_dir: if s("output_dir").is_empty() { run_out.to_string() } else { s("output_dir") },
                    suites: {
                        let a: Vec<String> = arr("suites");
                        if a.is_empty() { vec!["Tests".to_string()] } else { a }
                    },
                    tests: arr("tests"),
                    include_tags: arr("include_tags"),
                    exclude_tags: arr("exclude_tags"),
                    parallel: num("parallel"),
                    vars: arr("vars"),
                });
            }
        }
        if !out.is_empty() {
            out.sort_by(|a, b| a.name.cmp(&b.name));
            return out;
        }
    }
    Vec::new()
}

fn synthesize_envs(run_log: &str, run_out: &str, sets: &[VarSet]) -> Vec<EnvPreset> {
    if sets.is_empty() {
        return default_envs();
    }
    sets.iter()
        .map(|s| EnvPreset {
            name: s.name.clone(),
            python: String::new(),
            log_level: run_log.to_string(),
            output_dir: run_out.to_string(),
            suites: vec!["Tests".to_string()],
            tests: Vec::new(),
            include_tags: Vec::new(),
            exclude_tags: Vec::new(),
            parallel: 0,
            vars: s.vars.clone(),
        })
        .collect()
}

/// The env that drives the next run: active `[envs.<run.env>]` with blanks
/// filled from global `[run]` + legacy `variable_sets`. Pure for tests.
#[cfg(test)]
fn resolve_active_env(easyrf: &EasyrfFile) -> EnvPreset {
    let mut base = easyrf
        .envs
        .iter()
        .find(|e| e.name == easyrf.run.env)
        .cloned()
        .unwrap_or_else(|| {
            easyrf.envs.first().cloned().unwrap_or_else(|| EnvPreset::blank(&easyrf.run.env))
        });
    if base.name.trim().is_empty() {
        base.name = if easyrf.run.env.trim().is_empty() { "local".into() } else { easyrf.run.env.clone() };
    }
    if base.log_level.trim().is_empty() {
        base.log_level = easyrf.run.log_level.clone();
    }
    if base.output_dir.trim().is_empty() {
        base.output_dir = easyrf.run.output_dir.clone();
    }
    if base.suites.iter().all(|s| s.trim().is_empty()) {
        base.suites = vec!["Tests".to_string()];
    } else {
        base.suites = base.suites.into_iter().filter(|s| !s.trim().is_empty()).collect();
        if base.suites.is_empty() {
            base.suites = vec!["Tests".to_string()];
        }
    }
    if base.vars.is_empty() {
        // Legacy projects only have variable_sets: inherit the matching set.
        if let Some(s) = easyrf.variable_sets.iter().find(|x| x.name == base.name)
            .or_else(|| easyrf.variable_sets.iter().find(|x| x.name == easyrf.run.variable_set))
            .or_else(|| easyrf.variable_sets.first())
        {
            base.vars = s.vars.clone();
        }
    }
    base
}

fn read_easyrf(root: &Path) -> (EasyrfFile, bool) {
    let p = root.join("easyrf.toml");
    let content = match std::fs::read_to_string(&p) {
        Ok(c) => c,
        Err(_) => return (EasyrfFile::default(), false),
    };
    let v: toml::Value = match toml::from_str(&content) {
        Ok(v) => v,
        Err(_) => return (EasyrfFile::default(), true),
    };
    let get = |table: &str, key: &str, dflt: &str| {
        v.get(table)
            .and_then(|t| t.get(key))
            .and_then(|x| x.as_str())
            .unwrap_or(dflt)
            .to_string()
    };
    let run_log = get("run", "log_level", "INFO");
    let run_out = get("run", "output_dir", "Results/Reports");
    let run_env = get("run", "env", "local");
    let sets = v
        .get("variable_sets")
        .and_then(|x| x.as_array())
        .map(|a| {
            a.iter()
                .filter_map(|e| {
                    Some(VarSet {
                        name: e.get("name")?.as_str()?.to_string(),
                        vars: e
                            .get("vars")?
                            .as_array()?
                            .iter()
                            .filter_map(|x| x.as_str().map(|s| s.to_string()))
                            .collect(),
                    })
                })
                .collect()
        })
        .unwrap_or_else(|| EasyrfFile::default().variable_sets);
    let mut envs = parse_envs_value(&v, &run_log, &run_out);
    if envs.is_empty() {
        envs = synthesize_envs(&run_log, &run_out, &sets);
        // Legacy files point run.env at a DEVELOPMENT_ENVIRONMENT value that
        // may not match any variable_set name — keep it runnable by ensuring
        // the active name exists.
        if !envs.iter().any(|e| e.name == run_env) {
            let mut active = EnvPreset::blank(&run_env);
            active.log_level = run_log.clone();
            active.output_dir = run_out.clone();
            if let Some(s) = sets.iter().find(|x| x.name == get("run", "variable_set", "local"))
                .or_else(|| sets.first())
            {
                active.vars = s.vars.clone();
            }
            envs.push(active);
            envs.sort_by(|a, b| a.name.cmp(&b.name));
        }
    }
    (
        EasyrfFile {
            python: EasyPython { path: get("python", "path", "") },
            run: EasyRun {
                log_level: run_log,
                output_dir: run_out,
                env: run_env,
                variable_set: get("run", "variable_set", "local"),
                main_library: get("run", "main_library", "browser"),
            },
            variable_sets: sets,
            envs,
        },
        true,
    )
}

#[tauri::command]
fn read_project_config(project_root: String) -> Result<ProjectConfig, String> {
    let root = PathBuf::from(&project_root);
    let (easyrf, easyrf_exists) = read_easyrf(&root);
    let mut robot_toml: Option<RobotTomlView> = None;
    let mut robot_toml_path: Option<String> = None;
    for name in ["robot.toml", "pyproject.toml"] {
        let p = root.join(name);
        let content = match std::fs::read_to_string(&p) {
            Ok(c) => c,
            Err(_) => continue,
        };
        let v: toml::Value = match toml::from_str(&content) {
            Ok(v) => v,
            Err(_) => continue,
        };
        // [robot] table (robot.toml) or [tool.robot] (pyproject.toml).
        let t = v
            .get("robot")
            .or_else(|| v.get("tool").and_then(|x| x.get("robot")));
        if let Some(t) = t {
            let strs = |k: &str| {
                t.get(k)
                    .and_then(|x| x.as_array())
                    .map(|a| a.iter().filter_map(|e| e.as_str().map(|s| s.to_string())).collect())
                    .unwrap_or_default()
            };
            let s = |k: &str| t.get(k).and_then(|x| x.as_str()).map(|x| x.to_string());
            robot_toml = Some(RobotTomlView {
                pythonpath: strs("pythonpath"),
                loglevel: s("loglevel"),
                logtitle: s("logtitle"),
                outputdir: s("outputdir"),
                variables: strs("variable"),
            });
            robot_toml_path = Some(p.to_string_lossy().to_string());
            break;
        }
    }
    Ok(ProjectConfig { easyrf, easyrf_exists, robot_toml, robot_toml_path })
}

#[tauri::command]
fn write_easyrf_config(project_root: String, config: serde_json::Value) -> Result<(), String> {
    let root = PathBuf::from(&project_root);
    let p = root.join("easyrf.toml");
    // Merge into existing file to preserve user-managed tables.
    // NOTE: `str::parse::<toml::Value>()` silently yields an empty table on
    // toml 1.x, so use `toml::from_str` explicitly.
    let mut doc: toml::Value = std::fs::read_to_string(&p)
        .ok()
        .and_then(|c| toml::from_str(&c).ok())
        .unwrap_or(toml::Value::Table(toml::map::Map::new()));
    let incoming: toml::Value =
        toml::Value::try_from(&config).map_err(|e| format!("bad config: {e}"))?;
    let table = doc
        .as_table_mut()
        .ok_or("easyrf.toml root must be a table")?;
    for key in ["python", "run", "variable_sets", "envs"] {
        if let Some(t) = incoming.get(key) {
            table.insert(key.to_string(), t.clone());
        }
    }
    std::fs::write(&p, toml::to_string_pretty(&doc).map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())
}

#[derive(Debug, Serialize, Clone)]
struct ExecVar {
    /// Inner name without sigil, e.g. `HEADLESS`.
    name: String,
    /// Full token as declared, e.g. `${HEADLESS}` / `@{BROWSER_ARGS}`.
    token: String,
    /// File default as written, e.g. `${None}`, `chromium`, `60s`.
    default: String,
    line: usize,
}

#[derive(Debug, Serialize)]
struct ExecSchema {
    /// Project-relative path of the schema file, e.g.
    /// `Resources/Configurations/Execution.resource`.
    path: String,
    /// Variables in file order.
    vars: Vec<ExecVar>,
}

/// Execution schema: the controllable `--variable` surface of a project.
///
/// Reads `Resources/Configurations/Execution.resource` (the file whose
/// header says "these values should ONLY be modified using command-line
/// arguments"), falling back to any `Execution.resource` in the workspace.
/// The Env panel renders one typed control per entry; the Runner passes the
/// per-env values back as `--variable NAME:VALUE` — the same flags
/// `run_tests_local.sh` / `robot.args` use.
#[tauri::command]
fn execution_schema(project_root: String) -> Result<ExecSchema, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let mut found: Option<PathBuf> = None;
    for c in [
        "Resources/Configurations/Execution.resource",
        "Resources/Setup/Execution.resource",
        "Execution.resource",
    ] {
        let p = root.join(c);
        if p.is_file() {
            found = Some(p);
            break;
        }
    }
    if found.is_none() {
        let mut files = Vec::new();
        collect_index_files(&root, &root, &mut files, 2000);
        for f in files {
            if f.file_name().and_then(|s| s.to_str()) == Some("Execution.resource") {
                found = Some(f);
                break;
            }
        }
    }
    let path = found.ok_or_else(|| {
        "no Execution.resource found (expected Resources/Configurations/Execution.resource)".to_string()
    })?;
    let content = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let vars = parser::parse_variables(&content)
        .into_iter()
        .map(|v| ExecVar {
            name: parser::var_inner(&v.name).to_string(),
            token: v.name,
            default: v.value,
            line: v.line,
        })
        .collect();
    let rel = path
        .strip_prefix(&root)
        .unwrap_or(&path)
        .to_string_lossy()
        .replace('\\', "/");
    Ok(ExecSchema { path: rel, vars })
}

/// One custom menu entry. A bad accelerator string must never kill the whole
/// menu, so fall back to no accelerator instead of erroring.
fn menu_item(
    app: &tauri::AppHandle,
    id: &str,
    title: &str,
    accel: Option<&str>,
) -> tauri::Result<tauri::menu::MenuItem<tauri::Wry>> {
    use tauri::menu::MenuItem;
    match MenuItem::with_id(app, id, title, true, accel) {
        Ok(it) => Ok(it),
        Err(_) if accel.is_some() => MenuItem::with_id(app, id, title, true, None::<&str>),
        Err(e) => Err(e),
    }
}

/// Native menu bar: File/Edit/Selection/View/Go/Run/Terminal/Window/Help.
/// Custom items carry stable ids; the frontend listens for the `menu-action`
/// event (payload = id) and runs the matching in-app command, so behavior
/// matches the command palette and topbar exactly. Edit/Window entries stay
/// native (predefined) so undo/cut/minimize/etc. keep working in every
/// focused field. macOS additionally gets the standard app menu
/// (About/Settings/Services/Hide/Quit); other platforms get Settings… +
/// Quit at the end of File instead.
fn build_menu(app: &tauri::AppHandle) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    use tauri::menu::{Menu, PredefinedMenuItem, Submenu};

    // ---- File ----
    let file_new_file = menu_item(app, "file-new-file", "New File…", Some("CmdOrCtrl+N"))?;
    let file_new_keyword = menu_item(app, "file-new-keyword", "New Keyword…", None)?;
    let file_new_test = menu_item(app, "file-new-test", "New Test…", None)?;
    let file_new_locator = menu_item(app, "file-new-locator", "New Locator…", None)?;
    let file_new_robot = menu_item(app, "file-new-robot", "New Robot File…", None)?;
    let file_new_resource = menu_item(app, "file-new-resource", "New Resource File…", None)?;
    let file_new_pylib = menu_item(app, "file-new-pylib", "New Python Library…", None)?;
    let file_new_variables = menu_item(app, "file-new-variables", "New Variables File…", None)?;
    let file_new_project = menu_item(app, "file-new-project", "New Project…", None)?;
    let file_new_window = menu_item(app, "file-new-window", "New Window", Some("CmdOrCtrl+Shift+N"))?;
    let file_open = menu_item(app, "file-open", "Open Project…", Some("CmdOrCtrl+O"))?;
    let file_open_folder = menu_item(app, "file-open-folder", "Open Folder…", None)?;
    let file_open_file = menu_item(app, "file-open-file", "Open File…", None)?;
    let file_open_recent = menu_item(app, "file-open-recent", "Open Recent…", Some("Ctrl+R"))?;
    let file_save = menu_item(app, "file-save", "Save", Some("CmdOrCtrl+S"))?;
    let file_save_all = menu_item(app, "file-save-all", "Save All", Some("CmdOrCtrl+Shift+S"))?;
    let file_save_copy = menu_item(app, "file-save-copy", "Save a Copy As…", None)?;
    let file_gen_sized = menu_item(app, "file-gen-sized", "Generate Sized File…", None)?;
    let file_reveal = menu_item(app, "file-reveal", "Reveal in File Manager", None)?;
    let file_copy_path = menu_item(app, "file-copy-path", "Copy Path", None)?;
    // No accelerator: the in-app tab shortcut already closes tabs, and
    // stealing the native close-window key here would fight it.
    let file_close_file = menu_item(app, "file-close-file", "Close File", None)?;
    let file_close_project = menu_item(app, "file-close-project", "Close Project", None)?;
    #[cfg(not(target_os = "macos"))]
    let file_prefs = menu_item(app, "settings", "Settings…", Some("CmdOrCtrl+,"))?;
    #[cfg(not(target_os = "macos"))]
    let file_quit = PredefinedMenuItem::quit(app, None::<&str>)?;
    #[cfg(target_os = "macos")]
    let file_menu = Submenu::with_items(
        app,
        "File",
        true,
        &[
            &file_new_file,
            &file_new_keyword,
            &file_new_test,
            &file_new_locator,
            &PredefinedMenuItem::separator(app)?,
            &file_new_robot,
            &file_new_resource,
            &file_new_pylib,
            &file_new_variables,
            &PredefinedMenuItem::separator(app)?,
            &file_new_project,
            &file_new_window,
            &PredefinedMenuItem::separator(app)?,
            &file_open,
            &file_open_folder,
            &file_open_file,
            &file_open_recent,
            &PredefinedMenuItem::separator(app)?,
            &file_save,
            &file_save_all,
            &file_save_copy,
            &file_gen_sized,
            &PredefinedMenuItem::separator(app)?,
            &file_reveal,
            &file_copy_path,
            &PredefinedMenuItem::separator(app)?,
            &file_close_file,
            &file_close_project,
        ],
    )?;
    #[cfg(not(target_os = "macos"))]
    let file_menu = Submenu::with_items(
        app,
        "File",
        true,
        &[
            &file_new_file,
            &file_new_keyword,
            &file_new_test,
            &file_new_locator,
            &PredefinedMenuItem::separator(app)?,
            &file_new_robot,
            &file_new_resource,
            &file_new_pylib,
            &file_new_variables,
            &PredefinedMenuItem::separator(app)?,
            &file_new_project,
            &file_new_window,
            &PredefinedMenuItem::separator(app)?,
            &file_open,
            &file_open_folder,
            &file_open_file,
            &file_open_recent,
            &PredefinedMenuItem::separator(app)?,
            &file_save,
            &file_save_all,
            &file_save_copy,
            &file_gen_sized,
            &PredefinedMenuItem::separator(app)?,
            &file_reveal,
            &file_copy_path,
            &PredefinedMenuItem::separator(app)?,
            &file_close_file,
            &file_close_project,
            &PredefinedMenuItem::separator(app)?,
            &file_prefs,
            &file_quit,
        ],
    )?;

    // ---- Edit (native + editor find) ----
    let edit_find = menu_item(app, "edit-find", "Find in File…", Some("CmdOrCtrl+F"))?;
    let edit_menu = Submenu::with_items(
        app,
        "Edit",
        true,
        &[
            &PredefinedMenuItem::undo(app, None::<&str>)?,
            &PredefinedMenuItem::redo(app, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::cut(app, None::<&str>)?,
            &PredefinedMenuItem::copy(app, None::<&str>)?,
            &PredefinedMenuItem::paste(app, None::<&str>)?,
            &PredefinedMenuItem::select_all(app, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &edit_find,
        ],
    )?;

    // ---- Selection (forwards to the focused editor) ----
    // Select All intentionally has no accelerator: Edit > Select All already
    // owns it natively.
    let sel_all = menu_item(app, "selection-select-all", "Select All", None)?;
    let sel_expand = menu_item(app, "selection-expand", "Expand Selection", Some("Shift+Alt+Right"))?;
    let sel_shrink = menu_item(app, "selection-shrink", "Shrink Selection", Some("Shift+Alt+Left"))?;
    let sel_copy_down = menu_item(app, "selection-copy-down", "Copy Line Down", Some("Shift+Alt+Down"))?;
    let sel_move_up = menu_item(app, "selection-move-up", "Move Line Up", Some("Alt+Up"))?;
    let sel_move_down = menu_item(app, "selection-move-down", "Move Line Down", Some("Alt+Down"))?;
    let sel_add_next = menu_item(app, "selection-add-next", "Add Next Occurrence", Some("CmdOrCtrl+D"))?;
    let selection_menu = Submenu::with_items(
        app,
        "Selection",
        true,
        &[
            &sel_all,
            &sel_expand,
            &sel_shrink,
            &PredefinedMenuItem::separator(app)?,
            &sel_copy_down,
            &sel_move_up,
            &sel_move_down,
            &PredefinedMenuItem::separator(app)?,
            &sel_add_next,
        ],
    )?;

    // ---- View ----
    let view_palette = menu_item(app, "view-palette", "Command Palette…", Some("CmdOrCtrl+Shift+P"))?;
    let view_explorer = menu_item(app, "view-explorer", "Explorer", Some("CmdOrCtrl+Shift+E"))?;
    let view_search = menu_item(app, "view-search", "Search", Some("CmdOrCtrl+Shift+F"))?;
    let view_git = menu_item(app, "view-git", "Source Control", Some("CmdOrCtrl+Shift+G"))?;
    let view_terminal = menu_item(app, "view-terminal", "Terminal", None)?;
    let view_results = menu_item(app, "view-results", "Results", None)?;
    let view_problems = menu_item(app, "view-problems", "Problems", Some("CmdOrCtrl+Shift+M"))?;
    let view_ai = menu_item(app, "view-ai", "AI Assistant", None)?;
    let view_outline = menu_item(app, "view-outline", "Outline", None)?;
    let view_suites = menu_item(app, "view-suites", "Test Explorer", None)?;
    let view_debug = menu_item(app, "view-debug", "Debug", None)?;
    let view_stats = menu_item(app, "view-stats", "Statistics", None)?;
    let view_split_right = menu_item(app, "view-split-right", "Split Editor Right", None)?;
    let view_split_down = menu_item(app, "view-split-down", "Split Editor Down", None)?;
    let view_close_split = menu_item(app, "view-close-split", "Close Split", None)?;
    let view_zen = menu_item(app, "view-zen", "Toggle Zen Mode", None)?;
    let view_wordwrap = menu_item(app, "view-wordwrap", "Toggle Word Wrap", Some("Alt+Z"))?;
    let view_theme = menu_item(app, "view-theme", "Toggle Theme", None)?;
    let view_appearance = menu_item(app, "view-appearance", "Appearance…", None)?;
    let view_language = menu_item(app, "view-language", "Switch Language (EN/AR)", None)?;
    let view_menu = Submenu::with_items(
        app,
        "View",
        true,
        &[
            &view_palette,
            &PredefinedMenuItem::separator(app)?,
            &view_explorer,
            &view_search,
            &view_git,
            &view_terminal,
            &view_results,
            &view_problems,
            &PredefinedMenuItem::separator(app)?,
            &view_ai,
            &view_outline,
            &view_suites,
            &view_debug,
            &view_stats,
            &PredefinedMenuItem::separator(app)?,
            &view_split_right,
            &view_split_down,
            &view_close_split,
            &PredefinedMenuItem::separator(app)?,
            &view_zen,
            &view_wordwrap,
            &view_theme,
            &view_appearance,
            &view_language,
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::fullscreen(app, None::<&str>)?,
        ],
    )?;

    // ---- Go ----
    let go_file = menu_item(app, "go-file", "Go to File…", Some("CmdOrCtrl+P"))?;
    let go_symbol = menu_item(app, "go-symbol", "Go to Symbol in File…", Some("CmdOrCtrl+Shift+O"))?;
    let go_test = menu_item(app, "go-test", "Go to Test in File…", None)?;
    // Ctrl+G on purpose (matches VS Code): the editor keeps Cmd+G for find-next.
    let go_line = menu_item(app, "go-line", "Go to Line…", Some("Ctrl+G"))?;
    let go_reveal = menu_item(app, "go-reveal", "Reveal in Explorer", None)?;
    let go_menu = Submenu::with_items(
        app,
        "Go",
        true,
        &[
            &go_file,
            &go_symbol,
            &go_test,
            &go_line,
            &PredefinedMenuItem::separator(app)?,
            &go_reveal,
        ],
    )?;

    // ---- Run ----
    let run_open = menu_item(app, "run-open", "Run…", Some("F5"))?;
    let run_file = menu_item(app, "run-file", "Run Current File", Some("CmdOrCtrl+F5"))?;
    let run_all_tests = menu_item(app, "run-all-tests", "Run All Tests", None)?;
    let run_cursor = menu_item(app, "run-cursor", "Run Test at Cursor", None)?;
    let run_by_tag = menu_item(app, "run-by-tag", "Run by Tag…", None)?;
    let run_rerun = menu_item(app, "run-rerun", "Rerun Last", None)?;
    let run_stop = menu_item(app, "run-stop", "Stop", Some("Shift+F5"))?;
    let run_api = menu_item(app, "run-api", "API Client…", None)?;
    let run_env = menu_item(app, "run-env", "Environment…", None)?;
    let run_menu = Submenu::with_items(
        app,
        "Run",
        true,
        &[
            &run_open,
            &run_file,
            &run_all_tests,
            &run_cursor,
            &run_by_tag,
            &run_rerun,
            &run_stop,
            &PredefinedMenuItem::separator(app)?,
            &run_api,
            &run_env,
        ],
    )?;

    // ---- Terminal ----
    let terminal_focus = menu_item(app, "terminal-focus", "Focus Terminal", None)?;
    let terminal_new = menu_item(app, "terminal-new", "New Terminal Tab", None)?;
    let terminal_split = menu_item(app, "terminal-split", "Split Terminal Pane", None)?;
    let terminal_unsplit = menu_item(app, "terminal-unsplit", "Unsplit (Single Pane)", None)?;
    let terminal_clear = menu_item(app, "terminal-clear", "Clear Terminal", None)?;
    let terminal_settings = menu_item(app, "terminal-settings", "Terminal Settings…", None)?;
    let terminal_menu = Submenu::with_items(
        app,
        "Terminal",
        true,
        &[
            &terminal_focus,
            &PredefinedMenuItem::separator(app)?,
            &terminal_new,
            &terminal_split,
            &terminal_unsplit,
            &terminal_clear,
            &PredefinedMenuItem::separator(app)?,
            &terminal_settings,
        ],
    )?;

    // ---- Window (native) ----
    let window_menu = Submenu::with_items(
        app,
        "Window",
        true,
        &[
            &PredefinedMenuItem::minimize(app, None::<&str>)?,
            &PredefinedMenuItem::maximize(app, None::<&str>)?,
            &PredefinedMenuItem::fullscreen(app, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::bring_all_to_front(app, None::<&str>)?,
            &PredefinedMenuItem::close_window(app, None::<&str>)?,
        ],
    )?;

    // ---- Help ----
    let help_about = menu_item(app, "help-about", "About EasyRF", None)?;
    let help_shortcuts = menu_item(app, "help-shortcuts", "Keyboard Shortcuts", None)?;
    let help_docs_robot = menu_item(app, "help-docs-robot", "Robot Framework Docs", None)?;
    let help_docs_browser = menu_item(app, "help-docs-browser", "Browser Library Docs", None)?;
    let help_menu = Submenu::with_items(
        app,
        "Help",
        true,
        &[
            &help_about,
            &help_shortcuts,
            &PredefinedMenuItem::separator(app)?,
            &help_docs_robot,
            &help_docs_browser,
        ],
    )?;

    #[cfg(target_os = "macos")]
    {
        let about = menu_item(app, "about", "About EasyRF", None)?;
        let settings = menu_item(app, "settings", "Settings…", Some("CmdOrCtrl+,"))?;
        let app_menu = Submenu::with_items(
            app,
            "EasyRF",
            true,
            &[
                &about,
                &PredefinedMenuItem::separator(app)?,
                &settings,
                &PredefinedMenuItem::separator(app)?,
                &PredefinedMenuItem::services(app, None::<&str>)?,
                &PredefinedMenuItem::separator(app)?,
                &PredefinedMenuItem::hide(app, None::<&str>)?,
                &PredefinedMenuItem::hide_others(app, None::<&str>)?,
                &PredefinedMenuItem::show_all(app, None::<&str>)?,
                &PredefinedMenuItem::separator(app)?,
                &PredefinedMenuItem::quit(app, None::<&str>)?,
            ],
        )?;
        Menu::with_items(
            app,
            &[&app_menu, &file_menu, &edit_menu, &selection_menu, &view_menu, &go_menu, &run_menu, &terminal_menu, &window_menu, &help_menu],
        )
    }
    #[cfg(not(target_os = "macos"))]
    {
        Menu::with_items(
            app,
            &[&file_menu, &edit_menu, &selection_menu, &view_menu, &go_menu, &run_menu, &terminal_menu, &window_menu, &help_menu],
        )
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            // Native menu bar (File/Edit/…/Help on every platform, plus the
            // app menu on macOS). Custom entries forward to the frontend as
            // `menu-action` events; "open-about" keeps the designed About
            // dialog working.
            let menu = build_menu(app.handle())?;
            app.set_menu(menu)?;
            app.on_menu_event(move |app_handle, event| {
                let id = event.id().as_ref().to_string();
                if id == "about" || id == "help-about" {
                    let _ = tauri::Emitter::emit(app_handle, "open-about", ());
                }
                let _ = tauri::Emitter::emit(app_handle, "menu-action", id);
            });
            Ok(())
        })
        .manage(RunState::default())
        .manage(AiRunState::default())
        .manage(NewWindowState::default())
        .manage(ShellState::default())
        .manage(bridge::BridgeState::new())
        .invoke_handler(tauri::generate_handler![
            list_tree, list_dir, read_file, paths_exist, open_file_full, write_file, parse_file, validate_layer,
            validate_project,
            resolve_import, prepare_insert, scaffold_new_project,
            keyword_template, detect_python, run_tests, run_tests_live, index_workspace,
            list_results, results_summary, search_text,
            create_dir, create_file, generate_sized_file, rename_path, move_path, delete_path,
            list_pythons, create_venv, pip_install, robot_version, rfbrowser_init,
            read_project_config, write_easyrf_config, run_shell, run_shell_tracked, stop_shell,
            read_file_base64, open_path, download_audio, reveal_in_manager, file_info, make_executable,
            keyword_block, get_keyword_block, upsert_keyword_in_file,
            imports_for_body, apply_import_statements,
            find_usages, project_stats, project_tags, project_imports, project_docs, project_duplicates, tidy_robot, robotidy_format, robocop_lint, tool_versions, lib_keywords, report_tree, list_runs,
            project_disk_usage, system_stats, process_snapshot,
            test_block, get_test_block, upsert_test_in_file, list_tests, list_suite_tests, list_robot_suites,
            upsert_locator_in_file, get_locator, remove_locator,
            git_init, stop_run, rename_keyword, rename_variable, organize_imports, find_unused, ai_ask, ai_ask_stream, ai_stop, ai_test, ai_models,
            git_status, git_log, git_stage, git_unstage, git_commit, git_push, git_pull,
            open_new_window, take_initial_root,
            git_branches, git_checkout, git_diff, git_discard,
            git_stash_list, git_stash_push, git_stash_pop, git_stash_drop, git_stash_apply,
            git_amend, git_uncommit, git_revert, git_fetch, git_push_upstream, git_push_tags,
            git_tags, git_create_tag, git_delete_branch, git_file_log,
            git_file_content, git_file_diff, git_file_restore, git_file_save_as,
            git_graph, git_commit_files,
            api_send, create_stub_file, scan_todos, git_show,
            failed_tests, remove_block, resolve_import_file,
            update_imports, add_variable, search_replace, execution_schema,
            bridge::bridge_start, bridge::bridge_status, bridge::bridge_stop, bridge::bridge_request
        ])
        .run(tauri::generate_context!())
        .expect("error while running EasyRF");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn workspace_labels_are_unique_and_prefixed() {
        assert_eq!(workspace_label(0), "workspace-0");
        assert_eq!(workspace_label(41), "workspace-41");
        assert_ne!(workspace_label(1), workspace_label(2));
        assert!(workspace_label(7).starts_with("workspace-"));
    }

    #[test]
    fn normalize_window_target_trims_and_rejects_blanks() {
        assert_eq!(normalize_window_target(Some("  /tmp/x  ".into())), Some("/tmp/x".into()));
        assert_eq!(normalize_window_target(Some("   ".into())), None);
        assert_eq!(normalize_window_target(None), None);
    }

    #[test]
    fn open_and_reveal_build_os_commands() {
        let (prog, args) = open_program_args("/tmp/x.txt");
        assert!(args.iter().any(|a| a == "/tmp/x.txt"));
        let (rprog, rargs) = reveal_program_args("/tmp/x.txt", false);
        assert!(rargs.iter().any(|a| a == "/tmp/x.txt"));
        let (dprog, dargs) = reveal_program_args("/tmp/dir", true);
        assert!(dargs.iter().any(|a| a == "/tmp/dir"));
        // No shell involved: the program is launched directly (no -c/eval).
        for p in [&prog, &rprog, &dprog] {
            assert_ne!(p, "sh");
            assert_ne!(p, "cmd");
        }
        #[cfg(target_os = "macos")]
        {
            assert_eq!(prog, "open");
            assert_eq!(rargs, vec!["-R".to_string(), "/tmp/x.txt".to_string()]);
            assert_eq!(dargs, vec!["/tmp/dir".to_string()]);
        }
        #[cfg(target_os = "windows")]
        {
            assert!(rargs.iter().any(|a| a == "/select,"));
        }
    }

    #[test]
    fn open_fallback_never_uses_shell_and_skips_dirs() {
        // Regression for `opened failed (exit 1): …/Base64.resource` on macOS:
        // `open` exits 1 when no app claims `.resource`, so files must have a
        // text-editor fallback while directories must not.
        assert!(open_fallback_args("/tmp/dir", true).is_none());
        let (prog, args) = open_fallback_args("/tmp/Base64.resource", false)
            .expect("files must have a fallback opener");
        assert_ne!(prog, "sh");
        assert_ne!(prog, "cmd");
        assert!(args.iter().any(|a| a == "/tmp/Base64.resource"));
        #[cfg(target_os = "macos")]
        {
            assert_eq!(prog, "open");
            assert_eq!(args, vec!["-e".to_string(), "/tmp/Base64.resource".to_string()]);
        }
    }

    #[test]
    fn open_errors_are_short_and_actionable() {
        assert_eq!(display_basename("/a/b/Base64.resource"), "Base64.resource");
        let msg = friendly_open_error("/a/b/Base64.resource", 1);
        assert!(msg.contains("Base64.resource"), "must name the file: {msg}");
        assert!(msg.contains(".resource"), "must name the extension: {msg}");
        assert!(!msg.contains("/a/b/"), "must not leak the full path: {msg}");
        assert!(!msg.contains("opened failed (exit 1):"), "must not use the cryptic legacy format: {msg}");
    }

    #[tokio::test]
    async fn open_and_reveal_reject_missing_paths() {
        assert!(open_path("/nonexistent-easyrf-xyz-123".to_string()).await.is_err());
        assert!(reveal_in_manager("/nonexistent-easyrf-xyz-123".to_string()).await.is_err());
    }

    #[test]
    fn read_file_base64_round_trips() {
        let dir = std::env::temp_dir().join(format!("easyrf-b64-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let f = dir.join("a.bin");
        let bytes: Vec<u8> = (0..=255u8).collect();
        std::fs::write(&f, &bytes).unwrap();
        let b64 = read_file_base64(f.to_string_lossy().to_string()).unwrap();
        // 256 bytes -> 344 base64 chars; bytes 0,1,2,3,4,5 encode to AAECAwQF.
        assert_eq!(b64.len(), 344);
        assert!(b64.starts_with("AAECAwQF"));
        assert!(read_file_base64(dir.join("missing.bin").to_string_lossy().to_string()).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn file_info_reports_meta_for_text_and_binary() {
        let dir = std::env::temp_dir().join(format!("easyrf-fileinfo-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let txt = dir.join("note.txt");
        std::fs::write(&txt, "hello").unwrap();
        let info = file_info(txt.to_string_lossy().to_string()).unwrap();
        assert_eq!(info.name, "note.txt");
        assert_eq!(info.extension, "txt");
        assert!(!info.is_dir);
        assert_eq!(info.size, 5);
        assert!(info.modified.is_some());
        // Binary content is fine here — metadata never touches the bytes.
        let bin = dir.join("blob.bin").to_string_lossy().to_string();
        generate_sized_file(bin.clone(), 64, Some("random".into()), None, Some(false), None, None).unwrap();
        let binfo = file_info(bin.clone()).unwrap();
        assert_eq!(binfo.size, 64);
        assert_eq!(binfo.extension, "bin");
        let dinfo = file_info(dir.to_string_lossy().to_string()).unwrap();
        assert!(dinfo.is_dir);
        assert!(file_info(dir.join("missing.txt").to_string_lossy().to_string()).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn robot_args_put_suites_last() {
        // Regression: options after suite paths make Robot exit 252 with no
        // output.xml (it parses `--variable` etc. as data sources).
        let args = robot_args(
            &["Tests/Smoke.robot".into()],
            &["FOO:bar".into()],
            "INFO", "Results/Reports",
            &["My Test".into()], &["smoke".into()], &[], false, 0,
        );
        let suite_pos = args.iter().position(|a| a == "Tests/Smoke.robot").unwrap();
        for opt in ["--test", "--include", "--variable", "--outputdir", "--loglevel", "--pythonpath"] {
            let p = args.iter().position(|a| a == opt).unwrap();
            assert!(p < suite_pos, "{opt} must precede suite paths (got {args:?})");
        }
        assert_eq!(args.last().unwrap(), "Tests/Smoke.robot");
    }

    #[test]
    fn file_stubs_use_root_imports_and_browser() {        let page = file_stub("page", "My Page");
        assert!(page.contains("Resource    POM/Keywords/UI/Generic/Clickables.resource"));
        assert!(page.contains("Single-Action-Keyword"));
        assert!(!page.contains("../"));
        let calls = file_stub("calls", "My Call");
        assert!(calls.contains("Libraries/Keywords/RobotRequestsManager.py"));
        assert!(!calls.to_lowercase().contains("selenium"));
        let test = file_stub("test", "Smoke");
        assert!(test.contains("POM/Keywords/UI/Modules/Login.resource"));
        assert!(test.contains("POM/Keywords/API/Actions/Health.resource"));
        assert!(!test.contains("Calls/"));
        assert!(!test.contains("Pages/"));
    }

    #[test]
    fn report_tree_parses_suites_tests_and_times() {
        let dir = std::env::temp_dir().join(format!("easyrf-report-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let xml = dir.join("output.xml");
        std::fs::write(&xml, r#"<?xml version="1.0" encoding="UTF-8"?>
<robot generator="test" generated="20261126 10:00:00.000">
<suite name="Root" source="/x">
<suite name="Login" source="/y">
<test name="Valid login">
<doc>smoke</doc>
<tags><tag>smoke</tag></tags>
<status status="PASS" starttime="20261126 10:00:00.000" endtime="20261126 10:00:01.500"></status>
</test>
<test name="Bad login">
<kw name="Fail Hard" library="BuiltIn"><status status="FAIL" starttime="20261126 10:00:02.000" endtime="20261126 10:00:02.250">boom</status></kw>
<status status="FAIL" starttime="20261126 10:00:02.000" endtime="20261126 10:00:02.250">boom</status>
</test>
<test name="Quick check">
<status status="PASS" start="20260101T10:00:00.000" elapsed="0.250"/>
</test>
</suite>
<status status="FAIL" starttime="20261126 10:00:00.000" endtime="20261126 10:00:03.000"></status>
</suite>
<statistics><total><stat pass="1" fail="1" skip="0">All Tests</stat></total></statistics>
</robot>"#).unwrap();
        let tree = report_tree(xml.to_string_lossy().to_string(), None).unwrap();
        assert_eq!(tree.total_tests, 3);
        assert!(!tree.truncated);
        assert_eq!(tree.root.name, "Root");
        assert_eq!(tree.root.suites.len(), 1);
        let login = &tree.root.suites[0];
        assert_eq!(login.tests.len(), 3);
        let ok = login.tests.iter().find(|t| t.name == "Valid login").unwrap();
        assert_eq!(ok.status, "PASS");
        assert_eq!(ok.elapsed_ms, 1500);
        assert_eq!(ok.tags, vec!["smoke"]);
        let bad = login.tests.iter().find(|t| t.name == "Bad login").unwrap();
        assert_eq!(bad.status, "FAIL");
        assert_eq!(bad.message, "boom");
        assert_eq!(bad.elapsed_ms, 250);
        let quick = login.tests.iter().find(|t| t.name == "Quick check").unwrap();
        assert_eq!(quick.status, "PASS");
        assert_eq!(quick.elapsed_ms, 250);
        // run-history roundtrip
        record_run("/nonexistent-proj-xyz", &RunRecord {
            ts: 1, suites: vec!["Tests".into()], vars: vec![], log_level: "INFO".into(),
            passed: 1, failed: 1, skipped: 0, elapsed_secs: 12.5,
            output_xml: xml.to_string_lossy().to_string(), code: 1,
        });
        // legacy lines without elapsed_secs still parse (default 0)
        let legacy = r#"{"ts":1,"suites":[],"vars":[],"log_level":"INFO","passed":1,"failed":0,"skipped":0,"output_xml":"x","code":0}"#;
        let rec: RunRecord = serde_json::from_str(legacy).unwrap();
        assert_eq!(rec.elapsed_secs, 0.0);
        // list_runs on missing file is empty, not an error
        assert!(list_runs("/nonexistent-proj-xyz".into()).unwrap().is_empty());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn report_tree_keeps_skip_status_and_reason() {
        let dir = std::env::temp_dir().join(format!("easyrf-skip-report-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let xml = dir.join("output.xml");
        std::fs::write(&xml, r#"<?xml version="1.0" encoding="UTF-8"?>
<robot generator="test" generated="20261126 10:00:00.000">
<suite name="Root" source="/x">
<test name="Skipped one">
<status status="SKIP" starttime="20261126 10:00:00.000" endtime="20261126 10:00:00.100">not ready yet</status>
</test>
</suite>
<statistics><total><stat pass="0" fail="0" skip="1">All Tests</stat></total></statistics>
</robot>"#).unwrap();
        let tree = report_tree(xml.to_string_lossy().to_string(), None).unwrap();
        let t = tree.root.tests.iter().find(|t| t.name == "Skipped one").unwrap();
        assert_eq!(t.status, "SKIP");
        assert_eq!(t.message, "not ready yet");
        let sum = results_summary(xml.to_string_lossy().to_string()).unwrap();
        assert_eq!((sum.passed, sum.failed, sum.skipped), (0, 0, 1));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn report_tree_handles_real_world_fixture() {
        // EASYRF_FIXTURE_OUTPUT_XML=/path/to/output.xml cargo test -p easyrf-app
        let path = match std::env::var("EASYRF_FIXTURE_OUTPUT_XML") {
            Ok(p) => p,
            Err(_) => return,
        };
        let t0 = std::time::Instant::now();
        let tree = report_tree(path, None).unwrap();
        eprintln!(
            "fixture: {} tests, root={} suites={} truncated={} in {:?}",
            tree.total_tests,
            tree.root.name,
            tree.root.suites.len(),
            tree.truncated,
            t0.elapsed()
        );
        assert!(tree.total_tests > 0);
    }

    #[test]
    fn easyrf_config_roundtrip_preserves_other_tables() {
        let dir = std::env::temp_dir().join(format!("easyrf-cfg-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("easyrf.toml"), "[custom]\nkeep_me = true\n").unwrap();
        let cfg = serde_json::json!({
            "python": {"path": "/tmp/py"},
            "run": {"log_level": "DEBUG", "output_dir": "Results/Out", "env": "stage", "variable_set": "stage"},
            "variable_sets": [{"name": "stage", "vars": ["DEVELOPMENT_ENVIRONMENT:stage"]}]
        });
        write_easyrf_config(dir.to_string_lossy().to_string(), cfg).unwrap();
        let (back, exists) = read_easyrf(&dir);
        assert!(exists);
        assert_eq!(back.python.path, "/tmp/py");
        assert_eq!(back.run.env, "stage");
        assert_eq!(back.variable_sets.len(), 1);
        // custom table preserved
        let raw = std::fs::read_to_string(dir.join("easyrf.toml")).unwrap();
        assert!(raw.contains("keep_me"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn envs_parse_from_table_and_resolve_active() {
        let dir = std::env::temp_dir().join(format!("easyrf-envs-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(
            dir.join("easyrf.toml"),
            "[python]\npath = \"/tmp/py\"\n\n[run]\nlog_level = \"INFO\"\noutput_dir = \"Results/Reports\"\nenv = \"uat\"\nvariable_set = \"local\"\nmain_library = \"browser\"\n\n[envs.local]\nvars = [\"DEVELOPMENT_ENVIRONMENT:local\"]\nsuites = [\"Tests\"]\nparallel = 0\n\n[envs.uat]\npython = \"/tmp/uat-py\"\nlog_level = \"DEBUG\"\noutput_dir = \"Results/Uat\"\nsuites = [\"Tests/Smoke.robot\"]\ntests = [\"Smoke\"]\ninclude_tags = [\"smoke\"]\nexclude_tags = [\"wip\"]\nparallel = 2\nvars = [\"DEVELOPMENT_ENVIRONMENT:uat\", \"HEADLESS:True\"]\n",
        )
        .unwrap();
        let (back, exists) = read_easyrf(&dir);
        assert!(exists);
        assert_eq!(back.envs.len(), 2);
        let active = resolve_active_env(&back);
        assert_eq!(active.name, "uat");
        assert_eq!(active.python, "/tmp/uat-py");
        assert_eq!(active.log_level, "DEBUG");
        assert_eq!(active.suites, vec!["Tests/Smoke.robot".to_string()]);
        assert_eq!(active.parallel, 2);
        assert!(active.vars.iter().any(|v| v == "DEVELOPMENT_ENVIRONMENT:uat"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn envs_synthesize_from_legacy_variable_sets() {
        let dir = std::env::temp_dir().join(format!("easyrf-envs-legacy-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(
            dir.join("easyrf.toml"),
            "[run]\nlog_level = \"INFO\"\noutput_dir = \"Results/Reports\"\nenv = \"uat\"\nvariable_set = \"local\"\n\n[[variable_sets]]\nname = \"local\"\nvars = [\"DEVELOPMENT_ENVIRONMENT:uat\"]\n",
        )
        .unwrap();
        let (back, _) = read_easyrf(&dir);
        // Legacy file has no [envs.*]: synthesize so the Env panel still drives runs.
        assert!(!back.envs.is_empty());
        assert!(back.envs.iter().any(|e| e.name == "local"));
        // run.env "uat" doesn't match any set name — ensure the active name exists.
        assert!(back.envs.iter().any(|e| e.name == "uat"));
        let active = resolve_active_env(&back);
        assert_eq!(active.name, "uat");
        assert!(!active.vars.is_empty());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn envs_roundtrip_preserves_table() {
        let dir = std::env::temp_dir().join(format!("easyrf-envs-rt-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("easyrf.toml"), "[custom]\nkeep_me = true\n").unwrap();
        let cfg = serde_json::json!({
            "python": {"path": ""},
            "run": {"log_level": "INFO", "output_dir": "Results/Reports", "env": "stage", "variable_set": "stage", "main_library": "browser"},
            "variable_sets": [{"name": "stage", "vars": ["DEVELOPMENT_ENVIRONMENT:stage"]}],
            "envs": [{"name": "stage", "python": "", "log_level": "DEBUG", "output_dir": "Results/Stage", "suites": ["Tests"], "tests": [], "include_tags": ["smoke"], "exclude_tags": [], "parallel": 2, "vars": ["DEVELOPMENT_ENVIRONMENT:stage"]}]
        });
        write_easyrf_config(dir.to_string_lossy().to_string(), cfg).unwrap();
        let raw = std::fs::read_to_string(dir.join("easyrf.toml")).unwrap();
        assert!(raw.contains("keep_me"));
        let (back, _) = read_easyrf(&dir);
        assert_eq!(back.run.env, "stage");
        let active = resolve_active_env(&back);
        assert_eq!(active.name, "stage");
        assert_eq!(active.log_level, "DEBUG");
        assert_eq!(active.parallel, 2);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn execution_schema_reads_execution_resource() {
        let dir = std::env::temp_dir().join(format!("easyrf-exec-schema-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let exec = dir.join("Resources").join("Configurations");
        std::fs::create_dir_all(&exec).unwrap();
        std::fs::write(
            exec.join("Execution.resource"),
            "*** Settings ***\nDocumentation     props\n\n\n*** Variables ***\n${HEADLESS}    ${None}\n${BROWSER_FAMILY}    chromium\n@{BROWSER_ARGS}    ${None}\n${WINDOW_WIDTH}    1920\n",
        )
        .unwrap();
        let s = execution_schema(dir.to_string_lossy().to_string()).unwrap();
        assert_eq!(s.path, "Resources/Configurations/Execution.resource");
        assert_eq!(s.vars.len(), 4);
        assert_eq!(s.vars[0].name, "HEADLESS");
        assert_eq!(s.vars[0].token, "${HEADLESS}");
        assert_eq!(s.vars[0].default, "${None}");
        assert_eq!(s.vars[1].default, "chromium");
        assert_eq!(s.vars[2].token, "@{BROWSER_ARGS}");
        // Missing file errors instead of returning an empty schema.
        let empty = std::env::temp_dir().join(format!("easyrf-exec-missing-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&empty);
        std::fs::create_dir_all(&empty).unwrap();
        assert!(execution_schema(empty.to_string_lossy().to_string()).is_err());
        let _ = std::fs::remove_dir_all(&dir);
        let _ = std::fs::remove_dir_all(&empty);
    }

    #[test]
    fn list_suite_tests_resolves_files_and_folders() {
        let dir = std::env::temp_dir().join(format!("easyrf-suite-tests-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("Tests").join("Sub")).unwrap();
        std::fs::write(
            dir.join("Tests").join("A.robot"),
            "*** Test Cases ***\nAlpha\n    Log    a\nBeta\n    [Tags]    smoke\n    Log    b\n",
        )
        .unwrap();
        std::fs::write(dir.join("Tests").join("Sub").join("B.robot"), "*** Test Cases ***\nGamma\n    Log    g\n").unwrap();
        // Suite init files are never suites, even inside Tests/.
        std::fs::write(dir.join("Tests").join("__init__.robot"), "*** Settings ***\nDocumentation    init\n").unwrap();
        let root = dir.to_string_lossy().to_string();
        // Single file.
        let one = list_suite_tests(root.clone(), vec!["Tests/A.robot".into()]).unwrap();
        assert_eq!(one.len(), 1);
        assert!(!one[0].missing);
        assert_eq!(one[0].tests.iter().map(|t| t.name.as_str()).collect::<Vec<_>>(), vec!["Alpha", "Beta"]);
        assert_eq!(one[0].tests[1].tags, vec!["smoke"]);
        // Folder expands to the .robot files inside.
        let all = list_suite_tests(root.clone(), vec!["Tests".into()]).unwrap();
        assert_eq!(all.len(), 2);
        assert!(all.iter().any(|e| e.file == "Tests/A.robot" && e.tests.len() == 2));
        assert!(all.iter().any(|e| e.file == "Tests/Sub/B.robot" && e.tests.len() == 1));
        // Missing path is reported, not an error.
        let miss = list_suite_tests(root, vec!["Tests/Nope.robot".into()]).unwrap();
        assert_eq!(miss.len(), 1);
        assert!(miss[0].missing && miss[0].tests.is_empty());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn list_robot_suites_lists_tests_only() {
        let dir = std::env::temp_dir().join(format!("easyrf-robot-suites-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("Tests")).unwrap();
        std::fs::create_dir_all(dir.join("POM").join("Keywords")).unwrap();
        for n in ["Tests/A.robot", "Tests/B.robot", "Tests/notes.txt", "POM/Keywords/C.robot", "POM/Keywords/__init__.robot", "Tests/__init__.robot"] {
            std::fs::write(dir.join(n), "*** Test Cases ***\nT\n    Log    hi\n").unwrap();
        }
        let out = list_robot_suites(dir.to_string_lossy().to_string()).unwrap();
        assert!(!out.truncated);
        // Only runnable suites: under Tests/, no __init__.robot, no non-robot.
        assert_eq!(out.files, vec!["Tests/A.robot".to_string(), "Tests/B.robot".to_string()]);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn argfile_spills_only_when_huge_and_quotes() {
        assert!(spill_argfile(&["--test".into(), "Smoke".into()]).is_none());
        assert_eq!(argfile_escape("plain"), "plain");
        assert_eq!(argfile_escape("My Test"), "\"My Test\"");
        assert_eq!(argfile_escape("a\"b"), "\"a\\\"b\"");
        // Thousands of flags -> one temp file with one arg per line.
        let big: Vec<String> = (0..5000).flat_map(|i| vec!["--test".into(), format!("Test number {i} with a longer name")]).collect();
        let (path, body) = spill_argfile(&big).expect("must spill");
        assert!(path.to_string_lossy().contains("easyrf-args-"));
        assert!(body.contains("--test\n\"Test number 42 with a longer name\"\n"), "got: {}", &body[..80]);
        assert_eq!(body.lines().count(), 10000);
    }

    #[tokio::test]
    async fn shell_runs_and_caps_output() {
        let r = run_shell(".".to_string(), "echo hello-easyrf".to_string()).await.unwrap();
        assert_eq!(r.code, 0);
        assert!(r.output.contains("hello-easyrf"));
        let err = run_shell(".".to_string(), "   ".to_string()).await;
        assert!(err.is_err());
    }

    #[tokio::test]
    async fn shell_exec_tracks_and_releases_pid() {
        let map = tokio::sync::Mutex::new(std::collections::HashMap::new());
        let r = shell_exec(".".to_string(), "echo hi".to_string(), Some("run1".to_string()), Some(&map))
            .await
            .unwrap();
        assert_eq!(r.code, 0);
        assert!(r.output.contains("hi"));
        // pid entry is cleaned up once the command finishes
        assert!(map.lock().await.is_empty());
    }

    #[tokio::test]
    async fn stop_shell_kills_a_running_command() {
        // 'static so the spawned shell task can borrow it.
        let map: &'static tokio::sync::Mutex<std::collections::HashMap<String, u32>> =
            Box::leak(Box::new(tokio::sync::Mutex::new(std::collections::HashMap::new())));
        let handle = tokio::spawn(shell_exec(
            ".".to_string(),
            "sleep 20".to_string(),
            Some("stopme".to_string()),
            Some(&map),
        ));
        // Wait for the child to register (spawn is async).
        let pid = tokio::time::timeout(std::time::Duration::from_secs(5), async {
            loop {
                if let Some(&p) = map.lock().await.get("stopme") {
                    return p;
                }
                tokio::time::sleep(std::time::Duration::from_millis(10)).await;
            }
        })
        .await
        .expect("child should register quickly");
        kill_tree(pid).await.expect("kill must succeed");
        let r = handle.await.expect("task joins").unwrap();
        assert_eq!(r.code, -1);
        assert!(map.lock().await.is_empty());
    }

    #[tokio::test]
    async fn venv_creation_reports_missing_interpreter() {
        // No network, no venv creation: a bogus interpreter must fail cleanly.
        let dir = std::env::temp_dir().join(format!("easyrf-venv-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let err = create_venv(dir.to_string_lossy().to_string(), "definitely-not-python-xyz".into(), None).await;
        assert!(err.is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn pyenv_versions_lists_installed_runtimes() {
        // Runs everywhere: empty vec when pyenv is absent, real entries when present.
        let rt = tokio::runtime::Builder::new_current_thread().enable_all().build().unwrap();
        let vers = rt.block_on(pyenv_versions());
        assert!(vers.iter().all(|v| !v.is_empty() && !v.contains('/')));
    }

    #[tokio::test]
    async fn create_venv_honors_custom_name() {
        let dir = std::env::temp_dir().join(format!("easyrf-venv-name-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let py = create_venv(dir.to_string_lossy().to_string(), "python3".into(), Some("myenv".into())).await;
        match py {
            Ok(p) => {
                assert!(p.contains("myenv"), "got: {p}");
                assert!(PathBuf::from(&p).exists(), "missing: {p}");
            }
            Err(e) => panic!("venv creation failed (needs working python3): {e}"),
        }
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn imports_for_body_finds_all_needed_imports() {
        let dir = std::env::temp_dir().join(format!("easyrf-imports-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(
            dir.join("a.resource"),
            "*** Keywords ***\nHelper Kw\n    Log    hi\n",
        )
        .unwrap();
        std::fs::write(dir.join("vars.py"), "LOGIN_DIV = \"//div\"\n").unwrap();
        std::fs::write(
            dir.join("b.resource"),
            "*** Settings ***\n\n*** Keywords ***\nMain Kw\n    No Operation\n",
        )
        .unwrap();
        let body = "Main Kw\n    Helper Kw\n    ...    element_locator=${LOGIN_DIV}\n";
        let stmts = imports_for_body(
            dir.to_string_lossy().to_string(),
            dir.join("b.resource").to_string_lossy().to_string(),
            body.to_string(),
        )
        .unwrap();
        // a.resource keywords -> Resource, vars.py data -> Variables. b.resource itself excluded.
        assert!(stmts.iter().any(|s| s == "Resource    a.resource"), "got: {stmts:?}");
        assert!(stmts.iter().any(|s| s == "Variables   vars.py"), "got: {stmts:?}");
        assert!(!stmts.iter().any(|s| s.contains("b.resource")));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn scaffold_variants_are_self_contained() {
        // (template, expected UI lib, has BrowserSetup)
        for (tpl, lib, want_browser_setup) in [
            (None, "browser", true),
            (Some("selenium".to_string()), "selenium", false),
            (Some("minimal".to_string()), "minimal", true),
        ] {
            let tag = if want_browser_setup { "b" } else if lib == "selenium" { "s" } else { "m" };
            let dir = std::env::temp_dir().join(format!("easyrf-scaffold-test-{}-{tag}", std::process::id()));
            let _ = std::fs::remove_dir_all(&dir);
            scaffold_new_project(dir.to_string_lossy().to_string(), tpl, vec![]).unwrap();
            // Generic layer matches the chosen library, never the other one.
            let generic = dir.join("POM").join("Keywords").join("UI").join("Generic");
            let files: Vec<_> = std::fs::read_dir(&generic).unwrap().map(|e| e.unwrap().path()).collect();
            assert_eq!(files.len(), 10, "expected 10 generic files");
            for f in &files {
                let c = std::fs::read_to_string(f).unwrap();
                if lib == "selenium" {
                    assert!(
                        !c.contains("Library      Browser"),
                        "selenium file must not import Browser: {}",
                        f.display()
                    );
                }
            }
            let click = std::fs::read_to_string(generic.join("Clickables.resource")).unwrap();
            assert!(click.contains("Generic Click Element"));
            if lib == "selenium" {
                assert!(click.contains("Library      SeleniumLibrary"));
            } else {
                // browser and minimal are Browser-based
                assert!(click.contains("Library      Browser"));
            }
            // Config, deps and entry points exist per variant.
            let (cfg, _) = read_easyrf(&dir);
            // minimal is Browser-based; its easyrf says so.
            let expected_main = if lib == "minimal" { "browser" } else { lib };
            assert_eq!(cfg.run.main_library, expected_main);
            let req = std::fs::read_to_string(dir.join("requirements.txt")).unwrap();
            assert!(req.contains(if lib == "selenium" {
                "robotframework-seleniumlibrary"
            } else {
                "robotframework-browser"
            }));
            assert!(dir.join("run_tests_local.sh").exists());
            if lib != "minimal" {
                assert_eq!(
                    dir.join("Resources").join("Setup").join("BrowserSetup").exists(),
                    want_browser_setup
                );
            } else {
                // minimal keeps the Browser setup; only samples are stripped.
                assert!(dir.join("Resources").join("Setup").join("BrowserSetup").exists());
                assert!(!dir.join("POM").join("Keywords").join("UI").join("Pages").join("Shared").join("Login.resource").exists());
                assert!(!dir.join("POM").join("Keywords").join("API").join("Calls").join("Shared").join("Health.resource").exists());
                let smoke = std::fs::read_to_string(dir.join("Tests").join("Smoke.robot")).unwrap();
                assert!(smoke.contains("Template Is Alive"));
            }
            assert!(dir.join("Tests").join("Smoke.robot").exists());
            assert!(dir
                .join("POM")
                .join("Locators")
                .join("Shared")
                .join("DynamicLocators.py")
                .exists());
            let _ = std::fs::remove_dir_all(&dir);
        }
    }

    #[test]
    fn scaffold_flat_templates_are_valid_and_clean() {
        // (template, smoke suite, expected passing marker)
        for (tpl, suite) in [
            ("simple", "Tests/Smoke.robot"),
            ("data", "Tests/LoginCases.robot"),
        ] {
            let dir = std::env::temp_dir().join(format!("easyrf-scaffold-{tpl}-test-{}", std::process::id()));
            let _ = std::fs::remove_dir_all(&dir);
            scaffold_new_project(dir.to_string_lossy().to_string(), Some(tpl.to_string()), vec![]).unwrap();
            // Flat: no POM at all.
            assert!(!dir.join("POM").exists(), "{tpl} must not contain POM");
            assert!(dir.join(suite).exists(), "{tpl} missing {suite}");
            // No sample excludes apply; suite untouched (not healed).
            let body = std::fs::read_to_string(dir.join(suite)).unwrap();
            assert!(!body.contains("Template Is Alive"), "{tpl} suite was rewritten: {body}");
            // Declared as stdlib-based.
            let (cfg, _) = read_easyrf(&dir);
            assert_eq!(cfg.run.main_library, "stdlib");
            // Zero diagnostics out of the box.
            let diags = validate_project(dir.to_string_lossy().to_string()).unwrap();
            assert!(diags.is_empty(), "{tpl} has diagnostics: {diags:?}");
            let _ = std::fs::remove_dir_all(&dir);
        }
    }

    #[test]
    fn scaffold_api_variant_is_self_contained() {
        let dir = std::env::temp_dir().join(format!("easyrf-scaffold-api-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        scaffold_new_project(dir.to_string_lossy().to_string(), Some("api".to_string()), vec![]).unwrap();
        // No UI layer at all; API stack present.
        assert!(!dir.join("POM").join("Keywords").join("UI").exists());
        assert!(!dir.join("POM").join("Locators").exists());
        assert!(dir.join("POM").join("Keywords").join("API").join("Calls").join("Shared").join("Health.resource").exists());
        assert!(dir.join("POM").join("Keywords").join("API").join("Actions").join("Health.resource").exists());
        assert!(dir.join("POM").join("Keywords").join("DB").join("__init__.robot").exists());
        // Lean library closure: 8 files, no browser libs.
        let libs: Vec<_> = std::fs::read_dir(dir.join("Libraries").join("Keywords")).unwrap().map(|e| e.unwrap().file_name()).collect();
        assert_eq!(libs.len(), 8, "got: {libs:?}");
        assert!(!dir.join("Libraries").join("Keywords").join("BrowserScripting.py").exists());
        // Config + deps are API-flavored.
        let (cfg, _) = read_easyrf(&dir);
        assert_eq!(cfg.run.main_library, "requests");
        let req = std::fs::read_to_string(dir.join("requirements.txt")).unwrap();
        assert!(req.contains("robotframework-requests"));
        assert!(!req.contains("robotframework-browser") && !req.contains("seleniumlibrary"));
        // Smoke suite exercises the API stack.
        let smoke = std::fs::read_to_string(dir.join("Tests").join("ApiSmoke.robot")).unwrap();
        assert!(smoke.contains("Health Check Service Is Up By API"), "got:\n{smoke}");
        assert!(!dir.join("Resources").join("Setup").join("BrowserSetup").exists());
        assert!(dir.join("run_tests_local.sh").exists());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn scaffold_api_excludes_heal_smoke() {
        let dir = std::env::temp_dir().join(format!("easyrf-exclude-api-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        scaffold_new_project(
            dir.to_string_lossy().to_string(),
            Some("api".to_string()),
            vec!["POM/Keywords/API/Calls".into(), "POM/Keywords/API/Actions".into()],
        )
        .unwrap();
        assert!(!dir.join("POM").join("Keywords").join("API").join("Calls").join("Shared").join("Health.resource").exists());
        let smoke = std::fs::read_to_string(dir.join("Tests").join("ApiSmoke.robot")).unwrap();
        assert!(smoke.contains("Template Is Alive"), "got:\n{smoke}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn scaffold_excludes_drop_samples_and_heal_smoke() {
        let dir = std::env::temp_dir().join(format!("easyrf-exclude-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        scaffold_new_project(
            dir.to_string_lossy().to_string(),
            Some("browser".to_string()),
            vec!["POM/Keywords/UI/Pages".into(), "POM/Keywords/API/Calls".into(), "POM/Keywords/API/Actions".into()],
        )
        .unwrap();
        // samples gone (files), core kept — empty parent dirs may remain
        assert!(!dir.join("POM").join("Keywords").join("UI").join("Pages").join("Shared").join("Login.resource").exists());
        assert!(!dir.join("POM").join("Keywords").join("API").join("Calls").join("Shared").join("Health.resource").exists());
        assert!(!dir.join("POM").join("Keywords").join("API").join("Actions").join("Health.resource").exists());
        assert!(dir.join("POM").join("Keywords").join("UI").join("Generic").join("Clickables.resource").exists());
        // smoke swapped for a self-contained one since its imports vanished
        let smoke = std::fs::read_to_string(dir.join("Tests").join("Smoke.robot")).unwrap();
        assert!(smoke.contains("Template Is Alive"), "got:\n{smoke}");
        // unknown exclude tokens are ignored, full scaffold unaffected
        let dir2 = std::env::temp_dir().join(format!("easyrf-exclude-test2-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir2);
        scaffold_new_project(dir2.to_string_lossy().to_string(), Some("browser".to_string()), vec!["Nope/Nothing".into()])
            .unwrap();
        assert!(dir2.join("Tests").join("Smoke.robot").exists());
        assert!(!std::fs::read_to_string(dir2.join("Tests").join("Smoke.robot")).unwrap().contains("Template Is Alive"));
        let _ = std::fs::remove_dir_all(&dir);
        let _ = std::fs::remove_dir_all(&dir2);
    }

    fn scaffold_file_set(root: &std::path::Path) -> std::collections::BTreeSet<String> {
        fn walk(dir: &std::path::Path, root: &std::path::Path, out: &mut std::collections::BTreeSet<String>) {
            for e in std::fs::read_dir(dir).unwrap() {
                let e = e.unwrap();
                let name = e.file_name();
                if name == "__pycache__" || name == "target" || name == ".git" || name == ".DS_Store" {
                    continue;
                }
                let p = e.path();
                if p.is_dir() {
                    walk(&p, root, out);
                } else if p.extension().map(|x| x != "pyc").unwrap_or(true) {
                    out.insert(
                        p.strip_prefix(root)
                            .unwrap()
                            .to_string_lossy()
                            .replace('\\', "/"),
                    );
                }
            }
        }
        let mut out = std::collections::BTreeSet::new();
        walk(root, root, &mut out);
        out
    }

    #[test]
    fn scaffold_minimal_is_new_project_minus_samples() {
        // Single source of truth: "minimal" reuses the browser template with
        // sample flows stripped (no separate dir to drift). Locks the exact
        // delta so a future sample addition fails loudly instead of silently
        // desyncing the minimal variant.
        let mk = |tag: &str, tpl: Option<String>| {
            let dir = std::env::temp_dir().join(format!("easyrf-minimal-parity-{tag}-{}", std::process::id()));
            let _ = std::fs::remove_dir_all(&dir);
            scaffold_new_project(dir.to_string_lossy().to_string(), tpl, vec![]).unwrap();
            dir
        };
        let full_dir = mk("full", Some("browser".to_string()));
        let mini_dir = mk("mini", Some("minimal".to_string()));
        let full = scaffold_file_set(&full_dir);
        let mini = scaffold_file_set(&mini_dir);
        assert!(mini.is_subset(&full), "minimal must be a subset of browser");
        let missing: Vec<_> = full.difference(&mini).cloned().collect();
        // 10 sample files + the Pages shell placeholder (`__init__.robot` is
        // just an "# Init" comment; the empty Pages/Modules/Login/Shared shell
        // *dirs* still ship since the copier creates dirs before skipping).
        // Modules/__init__.robot survives (exact-file exclude, not a prefix).
        let mut expected = vec![
            "POM/Keywords/API/Actions/Health.resource",
            "POM/Keywords/API/Calls/Shared/Health.resource",
            "POM/Keywords/UI/Modules/Login.resource",
            "POM/Keywords/UI/Pages/Login/Coordinator.resource",
            "POM/Keywords/UI/Pages/Login/Shared_Login.resource",
            "POM/Keywords/UI/Pages/Login/Training_Provider.resource",
            "POM/Keywords/UI/Pages/Shared/Login.resource",
            "POM/Keywords/UI/Pages/__init__.robot",
            "POM/Locators/Shared/Login.py",
            "POM/Locators/Shared/Main_Page_Navigation.py",
            "POM/Locators/Shared/Shared_Calender.py",
        ];
        expected.sort();
        let mut missing_sorted = missing.clone();
        missing_sorted.sort();
        assert_eq!(missing_sorted, expected, "minimal drifted from browser-minus-samples");
        // Every shared file is byte-identical except the healed starter smoke.
        for f in mini.intersection(&full) {
            if f == "Tests/Smoke.robot" {
                continue;
            }
            let a = std::fs::read(&full_dir.join(f)).unwrap();
            let b = std::fs::read(&mini_dir.join(f)).unwrap();
            assert_eq!(a, b, "{f} differs between browser and minimal");
        }
        let mini_smoke = std::fs::read_to_string(mini_dir.join("Tests/Smoke.robot")).unwrap();
        assert!(mini_smoke.contains("Template Is Alive"), "got:\n{mini_smoke}");
        let full_smoke = std::fs::read_to_string(full_dir.join("Tests/Smoke.robot")).unwrap();
        assert!(!full_smoke.contains("Template Is Alive"), "full smoke must keep sample imports");
        let _ = std::fs::remove_dir_all(&full_dir);
        let _ = std::fs::remove_dir_all(&mini_dir);
    }

    #[test]
    fn api_curl_stats_parsing() {
        let (code, t) = parse_curl_stats("200 0.012 0.045 0.090 0.210 0.350");
        assert_eq!(code, 200);
        assert_eq!(t.dns_ms, 12);
        assert_eq!(t.tcp_ms, 33);
        assert_eq!(t.tls_ms, 45);
        assert_eq!(t.ttfb_ms, 120);
        assert_eq!(t.total_ms, 350);
        assert_eq!(parse_curl_stats("garbage").0, 0);
    }

    #[test]
    fn api_headers_block_parsing() {
        let raw = "HTTP/1.1 301 Moved\r\nLocation: /b\r\n\r\nHTTP/1.1 200 OK\r\nContent-Type: application/json\r\nX-N: 1\r\n";
        let (code, text, headers) = parse_headers_block(raw);
        assert_eq!(code, 200);
        assert_eq!(text, "OK");
        assert_eq!(headers.len(), 2);
        assert!(headers.iter().any(|h| h.name == "Content-Type" && h.value == "application/json"));
        assert_eq!(parse_headers_block("garbage").0, 0);
    }

    #[test]
    fn api_url_builder_encodes_query() {
        assert_eq!(build_url("https://a/b", &[]), "https://a/b");
        assert_eq!(
            build_url("https://a/b", &[("q".into(), "hello world".into()), ("".into(), "x".into())]),
            "https://a/b?q=hello%20world"
        );
        assert_eq!(
            build_url("https://a/b?x=1", &[("q".into(), "a&b".into())]),
            "https://a/b?x=1&q=a%26b"
        );
        assert_eq!(url_encode("aZ-_.~09"), "aZ-_.~09");
    }

    #[tokio::test]
    async fn api_send_rejects_bad_input_without_network() {
        // No scheme.
        assert!(api_send("GET".into(), "example.com".into(), vec![], vec![], None, None).await.is_err());
        // Empty method.
        assert!(api_send("  ".into(), "https://example.com".into(), vec![], vec![], None, None).await.is_err());
        // Unroutable port fails fast and cleanly (no hang, no panic).
        let err = api_send("GET".into(), "http://127.0.0.1:1/".into(), vec![], vec![], None, Some(5)).await.unwrap_err();
        assert!(!err.is_empty(), "expected a connection error message");
    }

    #[tokio::test]
    async fn git_show_renders_stat_and_diff() {
        if std::process::Command::new("git")
            .arg("--version")
            .output()
            .map(|o| !o.status.success())
            .unwrap_or(true)
        {
            return;
        }
        let dir = std::env::temp_dir().join(format!("easyrf-gitshow-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let root = dir.to_string_lossy().to_string();
        git_init(root.clone(), None, Some("Tester".into()), Some("tester@example.com".into()), Some("main".into())).await.unwrap();
        std::fs::write(dir.join("f.txt"), "one\n").unwrap();
        git_stage(root.clone(), vec!["f.txt".into()]).await.unwrap();
        git_commit(root.clone(), "add f".into(), None, None).await.unwrap();
        let log = git_log(root.clone(), Some(1)).await.unwrap();
        assert_eq!(log.len(), 1);
        let out = git_show(root.clone(), log[0].hash.clone()).await.unwrap();
        assert!(out.contains("f.txt"), "got:\n{out}");
        assert!(out.contains("+one") || out.contains("one"), "got:\n{out}");
        assert!(git_show(root.clone(), "notahash!!".into()).await.is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn git_panel_flow_covers_status_stage_commit_log_branches() {
        if std::process::Command::new("git")
            .arg("--version")
            .output()
            .map(|o| !o.status.success())
            .unwrap_or(true)
        {
            return; // git not available on this machine
        }
        let dir = std::env::temp_dir().join(format!("easyrf-gitflow-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let root = dir.to_string_lossy().to_string();
        // Fresh dir is not a repo.
        assert!(git_status(root.clone()).await.is_err());
        git_init(root.clone(), None, Some("Tester".into()), Some("tester@example.com".into()), Some("main".into())).await.unwrap();
        std::fs::write(dir.join("note.txt"), "hello\n").unwrap();
        let st = git_status(root.clone()).await.unwrap();
        assert_eq!(st.untracked, vec!["note.txt".to_string()]);
        assert!(st.clean == false);
        git_stage(root.clone(), vec!["note.txt".into()]).await.unwrap();
        let st = git_status(root.clone()).await.unwrap();
        assert!(st.staged.iter().any(|f| f.path == "note.txt"));
        git_commit(root.clone(), "add note".into(), None, None).await.unwrap();
        let st = git_status(root.clone()).await.unwrap();
        assert!(st.clean, "got: {st:?}");
        let log = git_log(root.clone(), Some(5)).await.unwrap();
        assert!(log.iter().any(|c| c.message == "add note"), "got: {log:?}");
        // Branch round-trip + diff.
        git_checkout(root.clone(), "feature".into(), true).await.unwrap();
        let branches = git_branches(root.clone()).await.unwrap();
        assert!(branches.iter().any(|b| b.name == "feature" && b.current));
        std::fs::write(dir.join("note.txt"), "hello\nmore\n").unwrap();
        let d = git_diff(root.clone(), Some("note.txt".into()), false).await.unwrap();
        assert!(d.contains("+more"), "got:\n{d}");
        assert!(git_checkout(root.clone(), "bad name!".into(), true).await.is_err());
        // Empty message rejected without touching the repo.
        assert!(git_commit(root.clone(), "   ".into(), None, None).await.is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn git_panel_extras_discard_stash_amend_uncommit() {
        if std::process::Command::new("git")
            .arg("--version")
            .output()
            .map(|o| !o.status.success())
            .unwrap_or(true)
        {
            return; // git not available on this machine
        }
        let dir = std::env::temp_dir().join(format!("easyrf-gitextras-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let root = dir.to_string_lossy().to_string();
        git_init(root.clone(), None, Some("Tester".into()), Some("tester@example.com".into()), Some("main".into())).await.unwrap();
        std::fs::write(dir.join("f.txt"), "one\n").unwrap();
        git_stage(root.clone(), vec!["f.txt".into()]).await.unwrap();
        git_commit(root.clone(), "first".into(), None, None).await.unwrap();
        // Discard restores HEAD content.
        std::fs::write(dir.join("f.txt"), "changed\n").unwrap();
        git_discard(root.clone(), vec!["f.txt".into()]).await.unwrap();
        assert_eq!(std::fs::read_to_string(dir.join("f.txt")).unwrap(), "one\n");
        assert!(git_discard(root.clone(), vec![]).await.is_err());
        // Stash round-trip.
        std::fs::write(dir.join("f.txt"), "changed\n").unwrap();
        git_stash_push(root.clone(), Some("wip".into())).await.unwrap();
        assert_eq!(std::fs::read_to_string(dir.join("f.txt")).unwrap(), "one\n");
        let stashes = git_stash_list(root.clone()).await.unwrap();
        assert_eq!(stashes.len(), 1);
        assert!(stashes[0].message.contains("wip"), "got: {:?}", stashes[0].message);
        git_stash_pop(root.clone()).await.unwrap();
        assert_eq!(std::fs::read_to_string(dir.join("f.txt")).unwrap(), "changed\n");
        assert!(git_stash_list(root.clone()).await.unwrap().is_empty());
        // Apply keeps the stash around.
        git_stash_push(root.clone(), None).await.unwrap();
        git_stash_apply(root.clone(), None).await.unwrap();
        assert_eq!(git_stash_list(root.clone()).await.unwrap().len(), 1);
        git_stash_drop(root.clone(), Some(0)).await.unwrap();
        assert!(git_stash_list(root.clone()).await.unwrap().is_empty());
        // Amend renames the tip commit; uncommit keeps changes staged.
        git_stage(root.clone(), vec!["f.txt".into()]).await.unwrap();
        git_commit(root.clone(), "second".into(), None, None).await.unwrap();
        git_amend(root.clone(), Some("second-amended".into())).await.unwrap();
        let log = git_log(root.clone(), Some(3)).await.unwrap();
        assert!(log.iter().any(|c| c.message == "second-amended"), "got: {log:?}");
        git_uncommit(root.clone()).await.unwrap();
        let st = git_status(root.clone()).await.unwrap();
        assert!(st.staged.iter().any(|f| f.path == "f.txt"), "got: {st:?}");
        let log = git_log(root.clone(), Some(3)).await.unwrap();
        assert!(!log.iter().any(|c| c.message == "second-amended"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn git_file_log_lists_commits_touching_a_path() {
        if std::process::Command::new("git")
            .arg("--version")
            .output()
            .map(|o| !o.status.success())
            .unwrap_or(true)
        {
            return;
        }
        let dir = std::env::temp_dir().join(format!("easyrf-gitfilelog-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let root = dir.to_string_lossy().to_string();
        git_init(root.clone(), None, Some("Tester".into()), Some("tester@example.com".into()), Some("main".into())).await.unwrap();
        std::fs::write(dir.join("a.txt"), "one\n").unwrap();
        std::fs::write(dir.join("b.txt"), "one\n").unwrap();
        git_stage(root.clone(), vec!["a.txt".into(), "b.txt".into()]).await.unwrap();
        git_commit(root.clone(), "add both".into(), None, None).await.unwrap();
        std::fs::write(dir.join("a.txt"), "two\n").unwrap();
        git_stage(root.clone(), vec!["a.txt".into()]).await.unwrap();
        git_commit(root.clone(), "touch a".into(), None, None).await.unwrap();
        let a_log = git_file_log(root.clone(), "a.txt".into(), None).await.unwrap();
        assert_eq!(a_log.len(), 2, "got: {a_log:?}");
        assert_eq!(a_log[0].message, "touch a");
        let b_log = git_file_log(root.clone(), "b.txt".into(), None).await.unwrap();
        assert_eq!(b_log.len(), 1, "got: {b_log:?}");
        let capped = git_file_log(root.clone(), "a.txt".into(), Some(1)).await.unwrap();
        assert_eq!(capped.len(), 1);
        assert!(git_file_log(root.clone(), "../evil.txt".into(), None).await.is_err());
        // Never-committed path: empty history, not an error (untracked gap).
        let missing = git_file_log(root.clone(), "nope.txt".into(), None).await.unwrap();
        assert!(missing.is_empty(), "got: {missing:?}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn file_log_parser_tracks_renames() {
        let out = "aaa111\x1fAlice\x1f2024-01-02\x1frename it\nR100\told.txt\tnew.txt\n\
                   bbb222\x1fBob\x1f2024-01-01\x1fadd it\nA\told.txt\n";
        let commits = parse_file_log_with_renames(out, "new.txt");
        assert_eq!(commits.len(), 2);
        assert_eq!(commits[0].hash, "aaa111");
        assert_eq!(commits[0].path, "new.txt");
        assert_eq!(commits[0].renamed_from.as_deref(), Some("old.txt"));
        assert_eq!(commits[1].path, "old.txt");
        assert!(commits[1].renamed_from.is_none());
    }

    #[test]
    fn rel_path_validation_rejects_escapes() {
        assert!(validate_rel_path("a/b.txt").is_ok());
        assert_eq!(validate_rel_path("a\\b.txt").unwrap(), "a/b.txt");
        for bad in ["", "/", "/abs.txt", "..", "../evil.txt", "a/../../evil", "a/../b.txt", "http://x", "a//b.txt".replace('/', "/").as_str()] {
            // "a//b.txt" normalizes to "a/b.txt" and is fine.
            if bad == "a//b.txt" {
                assert!(validate_rel_path(bad).is_ok(), "should normalize: {bad}");
            } else {
                assert!(validate_rel_path(bad).is_err(), "should reject: {bad}");
            }
        }
        assert!(validate_hash("abc123").is_ok());
        assert!(validate_hash("xyz").is_err());
        assert!(validate_hash("").is_err());
    }

    #[tokio::test]
    async fn git_file_history_follows_renames_and_restores() {
        if std::process::Command::new("git")
            .arg("--version")
            .output()
            .map(|o| !o.status.success())
            .unwrap_or(true)
        {
            return;
        }
        let dir = std::env::temp_dir().join(format!("easyrf-filehist-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let root = dir.to_string_lossy().to_string();
        git_init(root.clone(), None, Some("Tester".into()), Some("tester@example.com".into()), Some("main".into())).await.unwrap();
        std::fs::write(dir.join("old.txt"), "v1\n").unwrap();
        git_stage(root.clone(), vec!["old.txt".into()]).await.unwrap();
        git_commit(root.clone(), "add old".into(), None, None).await.unwrap();
        // Rename via git mv so similarity detection kicks in.
        run_git(&root, &["mv", "old.txt", "new.txt"]).await.unwrap();
        git_commit(root.clone(), "rename old to new".into(), None, None).await.unwrap();
        std::fs::write(dir.join("new.txt"), "v2\n").unwrap();
        git_stage(root.clone(), vec!["new.txt".into()]).await.unwrap();
        git_commit(root.clone(), "bump new".into(), None, None).await.unwrap();

        let log = git_file_log(root.clone(), "new.txt".into(), None).await.unwrap();
        assert_eq!(log.len(), 3, "follow should cross the rename, got: {log:?}");
        assert_eq!(log[0].message, "bump new");
        assert_eq!(log[1].message, "rename old to new");
        assert_eq!(log[1].renamed_from.as_deref(), Some("old.txt"));
        assert_eq!(log[2].path, "old.txt");

        // Content at the oldest commit resolves through the rename.
        let oldest = log[2].hash.clone();
        let content = git_file_content(root.clone(), "new.txt".into(), oldest.clone()).await.unwrap();
        assert_eq!(content, "v1\n", "got: {content:?}");
        let diff = git_file_diff(root.clone(), "new.txt".into(), log[0].hash.clone()).await.unwrap();
        assert!(diff.contains("v2") || diff.contains("new.txt"), "got: {diff:?}");

        // Restore the old version into the worktree (unstaged).
        std::fs::write(dir.join("new.txt"), "v2\n").unwrap();
        let msg = git_file_restore(root.clone(), "new.txt".into(), oldest.clone()).await.unwrap();
        assert!(msg.contains("unstaged"), "got: {msg:?}");
        assert_eq!(std::fs::read_to_string(dir.join("new.txt")).unwrap(), "v1\n");
        let st = git_status(root.clone()).await.unwrap();
        assert!(st.unstaged.iter().any(|f| f.path == "new.txt"), "got: {st:?}");

        // Invalid inputs are refused, not executed.
        assert!(git_file_content(root.clone(), "../evil.txt".into(), oldest.clone()).await.is_err());
        assert!(git_file_restore(root.clone(), "new.txt".into(), "xyz".into()).await.is_err());

        // Save-as writes the old version to a new path (byte-exact).
        let msg = git_file_save_as(root.clone(), "new.txt".into(), oldest.clone(), "old-copy.txt".into())
            .await
            .unwrap();
        assert!(msg.contains("old-copy.txt"), "got: {msg:?}");
        assert_eq!(std::fs::read_to_string(dir.join("old-copy.txt")).unwrap(), "v1\n");
        // Refuses overwrites, self-saves, and escapes.
        assert!(git_file_save_as(root.clone(), "new.txt".into(), oldest.clone(), "old-copy.txt".into()).await.is_err());
        assert!(git_file_save_as(root.clone(), "new.txt".into(), oldest.clone(), "new.txt".into()).await.is_err());
        assert!(git_file_save_as(root.clone(), "new.txt".into(), oldest.clone(), "../evil.txt".into()).await.is_err());
        // Binary blobs round-trip byte-exact through save-as.
        let bin: Vec<u8> = (0u8..=255u8).collect();
        std::fs::write(dir.join("bin.dat"), &bin).unwrap();
        git_stage(root.clone(), vec!["bin.dat".into()]).await.unwrap();
        git_commit(root.clone(), "add binary".into(), None, None).await.unwrap();
        let bin_log = git_file_log(root.clone(), "bin.dat".into(), None).await.unwrap();
        assert!(git_file_content(root.clone(), "bin.dat".into(), bin_log[0].hash.clone()).await.is_err());
        git_file_save_as(root.clone(), "bin.dat".into(), bin_log[0].hash.clone(), "bin-copy.dat".into()).await.unwrap();
        assert_eq!(std::fs::read(dir.join("bin-copy.dat")).unwrap(), bin);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn git_revert_creates_inverse_commit() {
        if std::process::Command::new("git")
            .arg("--version")
            .output()
            .map(|o| !o.status.success())
            .unwrap_or(true)
        {
            return;
        }
        let dir = std::env::temp_dir().join(format!("easyrf-gitrevert-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let root = dir.to_string_lossy().to_string();
        git_init(root.clone(), None, Some("Tester".into()), Some("tester@example.com".into()), Some("main".into())).await.unwrap();
        std::fs::write(dir.join("f.txt"), "one\n").unwrap();
        git_stage(root.clone(), vec!["f.txt".into()]).await.unwrap();
        git_commit(root.clone(), "add f".into(), None, None).await.unwrap();
        let log = git_log(root.clone(), Some(3)).await.unwrap();
        git_revert(root.clone(), log[0].hash.clone()).await.unwrap();
        let log2 = git_log(root.clone(), Some(3)).await.unwrap();
        assert!(log2[0].message.starts_with("Revert"), "got: {:?}", log2[0].message);
        assert!(!dir.join("f.txt").exists(), "revert of an add-commit should delete the file");
        assert!(git_revert(root.clone(), "xyz".into()).await.is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn git_delete_branch_guards_current_and_validates_names() {
        if std::process::Command::new("git")
            .arg("--version")
            .output()
            .map(|o| !o.status.success())
            .unwrap_or(true)
        {
            return;
        }
        let dir = std::env::temp_dir().join(format!("easyrf-gitdelbr-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let root = dir.to_string_lossy().to_string();
        git_init(root.clone(), None, Some("Tester".into()), Some("tester@example.com".into()), Some("main".into())).await.unwrap();
        std::fs::write(dir.join("f.txt"), "one\n").unwrap();
        git_stage(root.clone(), vec!["f.txt".into()]).await.unwrap();
        git_commit(root.clone(), "add f".into(), None, None).await.unwrap();
        git_checkout(root.clone(), "feature".into(), true).await.unwrap();
        // Cannot delete the checked-out branch.
        assert!(git_delete_branch(root.clone(), "feature".into(), false).await.is_err());
        git_checkout(root.clone(), "main".into(), false).await.unwrap();
        assert!(git_delete_branch(root.clone(), "bad name".into(), false).await.is_err());
        git_delete_branch(root.clone(), "feature".into(), false).await.unwrap();
        let names: Vec<String> = git_branches(root.clone()).await.unwrap().into_iter().map(|b| b.name).collect();
        assert!(!names.contains(&"feature".to_string()), "got: {names:?}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn git_tags_roundtrip() {
        if std::process::Command::new("git")
            .arg("--version")
            .output()
            .map(|o| !o.status.success())
            .unwrap_or(true)
        {
            return;
        }
        let dir = std::env::temp_dir().join(format!("easyrf-gittag-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let root = dir.to_string_lossy().to_string();
        git_init(root.clone(), None, Some("Tester".into()), Some("tester@example.com".into()), Some("main".into())).await.unwrap();
        std::fs::write(dir.join("f.txt"), "one\n").unwrap();
        git_stage(root.clone(), vec!["f.txt".into()]).await.unwrap();
        git_commit(root.clone(), "first".into(), None, None).await.unwrap();
        assert!(git_tags(root.clone()).await.unwrap().is_empty());
        git_create_tag(root.clone(), "v0.1  ".into(), Some("first release".into())).await.unwrap();
        let tags = git_tags(root.clone()).await.unwrap();
        assert_eq!(tags.len(), 1);
        assert_eq!(tags[0].name, "v0.1");
        assert!(git_create_tag(root.clone(), "bad name".into(), None).await.is_err());
        // Push tags to a local bare remote and verify arrival.
        let bare = std::env::temp_dir().join(format!("easyrf-gittag-bare-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&bare);
        std::fs::create_dir_all(&bare).unwrap();
        run_git(&bare.to_string_lossy().to_string(), &["init", "--bare", "--quiet"]).await.unwrap();
        run_git(&root, &["remote", "add", "origin", &bare.to_string_lossy()]).await.unwrap();
        git_push_upstream(root.clone()).await.unwrap();
        git_push_tags(root.clone()).await.unwrap();
        let ls = run_git(&bare.to_string_lossy().to_string(), &["tag", "-l"]).await.unwrap();
        assert!(ls.lines().any(|l| l.trim() == "v0.1"), "got: {ls}");
        let _ = std::fs::remove_dir_all(&bare);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn git_init_creates_repo_with_initial_commit() {
        if std::process::Command::new("git")
            .arg("--version")
            .output()
            .map(|o| !o.status.success())
            .unwrap_or(true)
        {
            return; // git not available on this machine
        }
        let dir = std::env::temp_dir().join(format!("easyrf-git-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("a.txt"), "hi\n").unwrap();
        let log = git_init(dir.to_string_lossy().to_string(), None, Some("Tester".into()), Some("tester@example.com".into()), Some("main".into())).await.unwrap();
        assert!(log.contains("initial commit"), "got: {log}");
        assert!(dir.join(".git").exists());
        // branch + author honored
        let head = std::fs::read_to_string(dir.join(".git").join("HEAD")).unwrap_or_default();
        assert!(head.contains("main"), "got: {head}");
        let author = std::process::Command::new("git").current_dir(&dir).args(["log", "-1", "--format=%an <%ae>"]).output().unwrap();
        assert_eq!(String::from_utf8_lossy(&author.stdout).trim(), "Tester <tester@example.com>");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_block_builds_and_upserts_roundtrip() {
        let steps = vec![
            TestStep { keyword: "Login As User".into(), args: "user=bob".into() },
            TestStep { keyword: "".into(), args: "".into() },
        ];
        let b = test_block(
            "Smoke Login".into(),
            "quick smoke".into(),
            vec!["smoke".into(), "fast".into()],
            "5m".into(),
            "Open App".into(),
            steps,
            "Close App".into(),
        )
        .unwrap();
        assert!(b.starts_with("Smoke Login\n"));
        assert!(b.contains("[Tags]    smoke    fast"));
        assert!(b.contains("[Timeout]    5m"));
        assert!(b.contains("[Setup]    Open App"));
        assert!(b.contains("Login As User    user=bob"));
        assert!(b.contains("[Teardown]    Close App"));
        let f = parser::upsert_test("*** Settings ***\n", None, &b);
        assert!(f.contains("*** Test Cases ***"));
        assert_eq!(parser::parse_tests(&f).len(), 1);
    }

    #[cfg(unix)]
    #[tokio::test]
    async fn kill_tree_stops_a_spawned_group() {
        let mut child = tokio::process::Command::new("sleep")
            .arg("60")
            .process_group(0)
            .spawn()
            .expect("sleep must exist");
        let pid = child.id().expect("child has pid");
        let msg = kill_tree(pid).await.expect("kill must succeed");
        assert!(msg.contains(&pid.to_string()), "got: {msg}");
        let status = child.wait().await.expect("reap child");
        assert!(!status.success());
    }

    #[test]
    fn missing_import_targets_are_flagged() {
        let dir = std::env::temp_dir().join(format!("easyrf-missing-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("robot.toml"), "[robot]\n").unwrap();
        std::fs::write(dir.join("real.resource"), "*** Keywords ***\nReal Kw\n    No Operation\n").unwrap();
        let f = dir.join("a.resource");
        std::fs::write(&f, "*** Settings ***\nLibrary    Collections\nResource    real.resource\nResource    nope.resource\nVariables    ${DYNAMIC}/x.py\n").unwrap();
        let diags = validate_content(&f.to_string_lossy(), &std::fs::read_to_string(&f).unwrap(), None);
        let msgs: Vec<&str> = diags.iter().map(|d| d.message.as_str()).collect();
        assert!(msgs.iter().any(|m| m.contains("nope.resource") && m.contains("not found")), "got: {msgs:?}");
        assert!(!msgs.iter().any(|m| m.contains("Collections")), "got: {msgs:?}");
        assert!(!msgs.iter().any(|m| m.contains("DYNAMIC")), "got: {msgs:?}");
        assert!(diags.iter().any(|d| d.message.contains("not found") && d.line == 4), "got: {diags:?}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn rename_keyword_updates_all_files() {
        let dir = std::env::temp_dir().join(format!("easyrf-rename-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(
            dir.join("a.resource"),
            "*** Keywords ***\nOld Name\n    No Operation\n\nOther\n    Old Name\n",
        )
        .unwrap();
        std::fs::write(
            dir.join("b.robot"),
            "*** Test Cases ***\nT\n    Old Name\n    Catalog    x\n",
        )
        .unwrap();
        let hits = rename_keyword(dir.to_string_lossy().to_string(), "Old Name".into(), "New Name".into(), None).unwrap();
        assert_eq!(hits.iter().map(|h| h.replacements).sum::<usize>(), 3);
        // Dry-run reports the same matches without touching files.
        std::fs::write(dir.join("a.resource"), "*** Keywords ***\nOld Name\n    No Operation\n").unwrap();
        let preview = rename_keyword(dir.to_string_lossy().to_string(), "Old Name".into(), "New2".into(), Some(true)).unwrap();
        assert_eq!(preview.iter().map(|h| h.replacements).sum::<usize>(), 1);
        assert!(std::fs::read_to_string(dir.join("a.resource")).unwrap().contains("Old Name"));
        // untouched substring guard: Catalog survived, and the real rename wrote files.
        let bb = std::fs::read_to_string(dir.join("b.robot")).unwrap();
        assert!(bb.contains("Catalog"));
        assert!(bb.contains("New Name"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn organize_imports_drops_dupes_and_unused() {
        let dir = std::env::temp_dir().join(format!("easyrf-organize-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("used.resource"), "*** Keywords ***\nUsed Kw\n    No Operation\n").unwrap();
        std::fs::write(dir.join("unused.resource"), "*** Keywords ***\nUnused Kw\n    No Operation\n").unwrap();
        let f = dir.join("main.resource");
        std::fs::write(
            &f,
            concat!(
                "*** Settings ***\n",
                "Library    Collections\n",
                "Resource    used.resource\n",
                "Resource    used.resource\n",
                "Resource    unused.resource\n",
                "Resource    missing.resource\n",
                "\n*** Keywords ***\nMain\n    Used Kw\n",
            ),
        )
        .unwrap();
        let r = organize_imports(dir.to_string_lossy().to_string(), f.to_string_lossy().to_string()).unwrap();
        // kept: stdlib + used; removed: one dup (counts once) + unused. Missing stays.
        assert!(r.kept.contains(&"Collections".to_string()), "kept: {:?}", r.kept);
        assert!(r.kept.contains(&"used.resource".to_string()), "kept: {:?}", r.kept);
        assert!(r.kept.contains(&"missing.resource".to_string()), "kept: {:?}", r.kept);
        assert!(r.removed.contains(&"used.resource".to_string()), "removed: {:?}", r.removed);
        assert!(r.removed.contains(&"unused.resource".to_string()), "removed: {:?}", r.removed);
        let after = std::fs::read_to_string(&f).unwrap();
        assert!(!after.contains("unused.resource"));
        assert_eq!(after.matches("used.resource").count(), 1);
        assert!(after.contains("Used Kw"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn failed_tests_lists_failures_in_order() {
        let dir = std::env::temp_dir().join(format!("easyrf-failed-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let xml = dir.join("output.xml");
        std::fs::write(&xml, r#"<?xml version="1.0" encoding="UTF-8"?>
<robot generator="test"><suite name="R">
<suite name="S"><test name="T1"><status status="PASS" start="2026-01-01T10:00:00.000" end="2026-01-01T10:00:01.000"/></test><test name="T2"><status status="FAIL" start="2026-01-01T10:00:01.000" end="2026-01-01T10:00:02.000">boom</status></test><test name="T2"><status status="FAIL" start="2026-01-01T10:00:02.000" end="2026-01-01T10:00:03.000">again</status></test></suite>
<status status="FAIL" start="2026-01-01T10:00:00.000" end="2026-01-01T10:00:03.000"/>
</suite></robot>"#).unwrap();
        let failed = failed_tests(xml.to_string_lossy().to_string(), None).unwrap();
        assert_eq!(failed, vec!["T2".to_string()]);
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn find_unused_flags_dead_code_only() {        let dir = std::env::temp_dir().join(format!("easyrf-unused-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(
            dir.join("a.resource"),
            concat!(
                "*** Settings ***\n",
                "Variables    vars.py\n",
                "*** Keywords ***\n",
                "Used Kw\n    Log    ${USED_VAR}\n",
                "Dead Kw\n    No Operation\n",
            ),
        )
        .unwrap();
        std::fs::write(dir.join("vars.py"), "USED_VAR = 1\nDEAD_VAR = 2\n").unwrap();
        std::fs::write(dir.join("t.robot"), "*** Test Cases ***\nT\n    Used Kw\n").unwrap();
        let unused = find_unused(dir.to_string_lossy().to_string(), None).unwrap();
        let names: Vec<String> = unused.iter().map(|u| u.name.clone()).collect();
        assert!(names.contains(&"Dead Kw".to_string()), "got: {names:?}");
        assert!(names.contains(&"${DEAD_VAR}".to_string()), "got: {names:?}");
        assert!(!names.iter().any(|n| n == "Used Kw"), "got: {names:?}");
        assert!(!names.iter().any(|n| n == "${USED_VAR}"), "got: {names:?}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn resolve_import_finds_files_both_ways() {
        let dir = std::env::temp_dir().join(format!("easyrf-resolve-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("sub")).unwrap();
        std::fs::write(dir.join("robot.toml"), "[robot]\n").unwrap();
        std::fs::write(dir.join("root.resource"), "*** Keywords ***\nK\n    No Operation\n").unwrap();
        std::fs::write(dir.join("sub").join("sib.resource"), "*** Keywords ***\nS\n    No Operation\n").unwrap();
        let me = dir.join("sub").join("here.resource").to_string_lossy().to_string();
        // sibling first, then project root
        assert!(resolve_import_file(me.clone(), "sib.resource".into(), None).is_some());
        assert!(resolve_import_file(me.clone(), "root.resource".into(), None).is_some());
        // missing, stdlib, dynamic and absolute forms resolve to nothing
        assert!(resolve_import_file(me.clone(), "nope.resource".into(), None).is_none());
        assert!(resolve_import_file(me.clone(), "Browser".into(), None).is_none());
        assert!(resolve_import_file(me, "${DIR}/x.resource".into(), None).is_none());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn resolve_import_finds_unmarked_tree_via_ancestors() {
        // No robot.toml / easyrf.toml / .git anywhere: plain nested folders.
        let dir = std::env::temp_dir().join(format!("easyrf-resolve-plain-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("POM").join("Keywords").join("UI").join("Generic")).unwrap();
        std::fs::create_dir_all(dir.join("Utilities")).unwrap();
        std::fs::write(dir.join("Utilities").join("AlertIntegration.resource"), "*** Keywords ***\nK\n    No Operation\n").unwrap();
        let me = dir
            .join("POM")
            .join("Keywords")
            .join("UI")
            .join("Generic")
            .join("Alertion.resource")
            .to_string_lossy()
            .to_string();
        // root-style import resolves through the ancestor walk even with no marker files.
        assert!(resolve_import_file(me.clone(), "Utilities/AlertIntegration.resource".into(), None).is_some());
        // … and an explicit project root works even when the file sits nowhere near it.
        let elsewhere = std::env::temp_dir().join(format!("easyrf-resolve-outside-{}.resource", std::process::id()));
        std::fs::write(&elsewhere, "*** Keywords ***\nQ\n    No Operation\n").unwrap();
        let outside = elsewhere.to_string_lossy().to_string();
        assert!(resolve_import_file(outside.clone(), "Utilities/AlertIntegration.resource".into(), None).is_none());
        assert!(resolve_import_file(
            outside,
            "Utilities/AlertIntegration.resource".into(),
            Some(dir.to_string_lossy().to_string())
        )
        .is_some());
        let _ = std::fs::remove_dir_all(&dir);
        let _ = std::fs::remove_file(&elsewhere);
    }

    #[test]
    fn find_rf_project_root_detects_git_and_args_markers() {
        let dir = std::env::temp_dir().join(format!("easyrf-root-markers-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        // .git dir marks a plain RF checkout without EasyRF config files.
        std::fs::create_dir_all(dir.join("sub").join("deep")).unwrap();
        std::fs::create_dir_all(dir.join(".git")).unwrap();
        let deep = dir.join("sub").join("deep").join("a.resource");
        let found = find_rf_project_root(&deep).expect("git-marked root");
        assert_eq!(found, dir);
        // robot.args is a marker too; a deeper nested marker wins.
        std::fs::write(dir.join("sub").join("robot.args"), "").unwrap();
        let found2 = find_rf_project_root(&deep).expect("nested robot.args root");
        assert_eq!(found2, dir.join("sub"));
        // old markers still work.
        std::fs::write(dir.join("robot.toml"), "[robot]\n").unwrap();
        assert_eq!(find_rf_project_root(&deep).unwrap(), dir.join("sub"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn prepare_insert_adds_import_once_then_reports_existing() {
        let content = "*** Settings ***\nDocumentation    T\n\n\n*** Test Cases ***\nT\n    No Operation\n".to_string();
        let src = "POM/Keywords/UI/Modules/Login.resource".to_string();
        let first = prepare_insert(content, src.clone(), None, "Login Module Kw".into()).unwrap();
        assert!(!first.already_imported);
        assert!(first.statement.contains("POM/Keywords/UI/Modules/Login.resource"));
        assert!(first.content.contains("Resource    POM/Keywords/UI/Modules/Login.resource"));
        assert!(first.content.contains("Login Module Kw"));
        // Second insert of another keyword from the same file: no duplicate import.
        let second = prepare_insert(first.content, src, None, "Other Kw".into()).unwrap();
        assert!(second.already_imported);
        let count = second.content.matches("POM/Keywords/UI/Modules/Login.resource").count();
        assert_eq!(count, 1, "import duplicated: {}", second.content);
        assert!(second.content.contains("Other Kw"));
    }

    #[test]
    fn apply_import_statements_returns_only_added() {
        let dir = std::env::temp_dir().join(format!("easyrf-apply-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let f = dir.join("t.robot");
        std::fs::write(&f, "*** Settings ***\nResource    POM/A.resource\n\n*** Test Cases ***\nT\n    No Operation\n").unwrap();
        let fp = f.to_string_lossy().to_string();
        let added = apply_import_statements(fp.clone(), vec![
            "Resource    POM/A.resource".to_string(),
            "Resource    POM/B.resource".to_string(),
        ]).unwrap();
        assert_eq!(added, vec!["Resource    POM/B.resource".to_string()]);
        let on_disk = std::fs::read_to_string(&f).unwrap();
        assert_eq!(on_disk.matches("POM/A.resource").count(), 1);
        assert!(on_disk.contains("POM/B.resource"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn openable_url_guard_allows_plain_https_only() {
        assert!(is_openable_url("https://cdn.mp3quran.net/audio/ibrahim-akhdar/r1/001.mp3"));
        assert!(is_openable_url("http://localhost:1234/file.mp3"));
        assert!(!is_openable_url("/tmp/x.mp3"));
        assert!(!is_openable_url("https://x.test/a?b=1&c=2"));
        assert!(!is_openable_url("https://x.test/a\"b"));
        assert!(!is_openable_url("https://x.test/a b"));
        assert!(!is_openable_url("ftp://x.test/a.mp3"));
    }

    #[test]
    fn ai_builders_cover_all_providers() {
        // OpenAI-shaped.
        let (url, headers, body) = ai_request_parts("openai", "", "gpt-4o-mini", "sk-x", "sys", "hi").unwrap();
        assert_eq!(url, "https://api.openai.com/v1/chat/completions");
        assert!(headers.iter().any(|h| h.starts_with("Authorization: Bearer sk-x")));
        assert!(body.contains("gpt-4o-mini"));
        // Missing key is a clean error, not a doomed request.
        assert!(ai_request_parts("openai", "", "m", "", "s", "p").is_err());
        // Anthropic shape + extraction.
        let (url, headers, _) = ai_request_parts("anthropic", "", "claude-x", "k", "sys", "hi").unwrap();
        assert!(url.contains("anthropic.com/v1/messages"));
        assert!(headers.iter().any(|h| h == "anthropic-version: 2023-06-01"));
        let text = ai_extract_response("anthropic", r#"{"content":[{"type":"text","text":"hello"}]}"#).unwrap();
        assert_eq!(text, "hello");
        // OpenAI error envelope surfaces the message.
        let err = ai_extract_response("openai", r#"{"error":{"message":"bad key"}}"#).unwrap_err();
        assert!(err.contains("bad key"), "got: {err}");
        // Ollama happy path.
        let (_, _, _) = ai_request_parts("ollama", "http://h:11434", "llama3.1", "", "s", "p").unwrap();
        assert_eq!(ai_extract_response("ollama", r#"{"response":"yo"}"#).unwrap(), "yo");
        assert!(ai_request_parts("nope", "", "m", "", "s", "p").is_err());
    }

    #[test]
    fn ai_full_parts_apply_temp_and_stream() {
        let (_, _, body) = ai_request_parts_full("openai", "", "m", "k", "s", "p", Some(0.9), Some(512), false).unwrap();
        assert!(body.contains("\"temperature\":0.9"), "got: {body}");
        assert!(body.contains("\"max_tokens\":512"), "got: {body}");
        assert!(body.contains("\"stream\":false"), "got: {body}");
        // Clamping: temp > 2 folds to 2, tiny max_tokens floors to 128.
        let (_, _, body) = ai_request_parts_full("openai", "", "m", "k", "s", "p", Some(9.0), Some(1), false).unwrap();
        assert!(body.contains("\"temperature\":2.0"), "got: {body}");
        assert!(body.contains("\"max_tokens\":128"), "got: {body}");
        let (_, _, body) = ai_request_parts_full("anthropic", "", "m", "k", "s", "p", Some(0.5), Some(2048), true).unwrap();
        assert!(body.contains("\"stream\":true"), "got: {body}");
        assert!(body.contains("\"temperature\":0.5"), "got: {body}");
        let (_, _, body) = ai_request_parts_full("ollama", "", "m", "", "s", "p", Some(0.7), Some(256), true).unwrap();
        assert!(body.contains("\"stream\":true"), "got: {body}");
        assert!(body.contains("\"temperature\":0.7"), "got: {body}");
    }

    #[test]
    fn ai_stream_line_parsers_cover_providers() {        // OpenAI SSE delta.
        let d = ai_parse_stream_line("openai", r#"data: {"choices":[{"delta":{"content":"hel"}}]}"#, "").unwrap();
        assert_eq!(d, "hel");
        assert!(ai_parse_stream_line("openai", "data: [DONE]", "").is_none());
        // Ollama NDJSON.
        let d = ai_parse_stream_line("ollama", r#"{"response":"hi ","done":false}"#, "").unwrap();
        assert_eq!(d, "hi ");
        // Anthropic text delta (with pending event).
        let d = ai_parse_stream_line(
            "anthropic",
            r#"data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"yo"}}"#,
            "content_block_delta",
        )
        .unwrap();
        assert_eq!(d, "yo");
        // Keep-alives / blanks carry nothing.
        assert!(ai_parse_stream_line("openai", "", "").is_none());
        assert!(ai_parse_stream_line("anthropic", "event: ping", "").is_none());
    }

    #[test]
    fn ai_usage_counts_cover_providers() {
        // Blocking responses.
        let (_, p, c) = ai_extract_full("openai", r#"{"choices":[{"message":{"content":"hi"}}],"usage":{"prompt_tokens":12,"completion_tokens":5,"total_tokens":17}}"#).unwrap();
        assert_eq!((p, c), (12, 5));
        let (_, p, c) = ai_extract_full("anthropic", r#"{"content":[{"type":"text","text":"hi"}],"usage":{"input_tokens":20,"output_tokens":7}}"#).unwrap();
        assert_eq!((p, c), (20, 7));
        let (_, p, c) = ai_extract_full("ollama", r#"{"response":"hi","prompt_eval_count":30,"eval_count":9}"#).unwrap();
        assert_eq!((p, c), (30, 9));
        // Missing usage → zeros, text still extracts.
        let (t, p, c) = ai_extract_full("openai", r#"{"choices":[{"message":{"content":"hi"}}]}"#).unwrap();
        assert_eq!(t, "hi");
        assert_eq!((p, c), (0, 0));
        // Streamed usage payloads accumulate to the max.
        let mut acc = (0u32, 0u32);
        ai_accumulate_usage("anthropic", r#"data: {"type":"message_start","message":{"usage":{"input_tokens":25,"output_tokens":0}}}"#, &mut acc);
        ai_accumulate_usage("anthropic", r#"data: {"type":"message_delta","usage":{"output_tokens":11}}"#, &mut acc);
        assert_eq!(acc, (25, 11));
        let mut acc = (0u32, 0u32);
        ai_accumulate_usage("openai", r#"data: {"choices":[],"usage":{"prompt_tokens":40,"completion_tokens":13}}"#, &mut acc);
        assert_eq!(acc, (40, 13));
        let mut acc = (0u32, 0u32);
        ai_accumulate_usage("ollama", r#"{"response":"","done":true,"prompt_eval_count":50,"eval_count":14}"#, &mut acc);
        assert_eq!(acc, (50, 14));
        // Text deltas are not usage.
        let mut acc = (0u32, 0u32);
        ai_accumulate_usage("openai", r#"data: {"choices":[{"delta":{"content":"hel"}}]}"#, &mut acc);
        assert_eq!(acc, (0, 0));
    }

    #[test]
    fn ai_test_request_validation() {
        // ai_test builds its body through the shared builder: unknown
        // providers and missing keys fail before any network happens.
        assert!(ai_request_parts_full("nope", "", "m", "k", "s", "p", None, None, false).is_err());
        assert!(ai_request_parts_full("openai", "", "m", "", "s", "p", Some(0.0), Some(64), false).is_err());
        let (_, _, body) = ai_request_parts_full("openai", "https://x.test", "m", "k", "s", "p", Some(0.0), Some(64), false).unwrap();
        assert!(body.contains("max_tokens") && body.contains("\"stream\":false"), "got: {body}");
    }

    #[tokio::test]
    async fn ai_models_empty_for_cloud() {
        // Non-local providers short-circuit before any network.
        assert!(ai_models("openai".into(), "".into()).await.unwrap().is_empty());
        assert!(ai_models("anthropic".into(), "https://x.test".into()).await.unwrap().is_empty());
    }

    #[test]
    fn rename_variable_updates_robot_and_py() {
        let dir = std::env::temp_dir().join(format!("easyrf-renamevar-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("v.robot"), "*** Variables ***\n${URL}    x\n\n*** Test Cases ***\nT\n    Log    ${URL} and %{URL}\n").unwrap();
        std::fs::write(dir.join("consts.py"), "URL = \"x\"\nOTHER = URL\n").unwrap();
        // dry run first: reports, writes nothing
        let hits = rename_variable(dir.to_string_lossy().to_string(), "${URL}".into(), "BASE_URL".into(), Some(true)).unwrap();
        assert_eq!(hits.len(), 2, "got: {hits:?}");
        let untouched = std::fs::read_to_string(dir.join("v.robot")).unwrap();
        assert!(untouched.contains("${URL}"));
        // real run
        let hits = rename_variable(dir.to_string_lossy().to_string(), "URL".into(), "${BASE_URL}".into(), Some(false)).unwrap();
        assert!(hits.iter().map(|h| h.replacements).sum::<usize>() == 3, "got: {hits:?}");
        let robot = std::fs::read_to_string(dir.join("v.robot")).unwrap();
        assert!(robot.contains("${BASE_URL}") && robot.contains("%{URL}") && !robot.contains("${URL}    "));
        let py = std::fs::read_to_string(dir.join("consts.py")).unwrap();
        assert!(py.contains("BASE_URL = \"x\""), "got:\n{py}");
        // invalid new name rejected
        assert!(rename_variable(dir.to_string_lossy().to_string(), "URL".into(), "has space".into(), Some(true)).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn validate_project_flags_only_broken_files() {
        let dir = std::env::temp_dir().join(format!("easyrf-validateproj-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("robot.toml"), "[robot]\n").unwrap();
        std::fs::write(dir.join("good.resource"), "*** Keywords ***\nGood Kw\n    No Operation\n").unwrap();
        std::fs::write(dir.join("bad.resource"), "*** Settings ***\nResource    POM/Missing.resource\n").unwrap();
        let out = validate_project(dir.to_string_lossy().to_string()).unwrap();
        assert_eq!(out.len(), 1, "got: {out:?}");
        assert_eq!(out[0].file, "bad.resource");
        assert!(out[0].diagnostics.iter().any(|d| d.message.contains("not found")), "got: {:?}", out[0].diagnostics);
        // missing dir is an error, not an empty list
        assert!(validate_project("/nonexistent-proj-xyz".into()).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn parse_file_handles_py_libraries() {
        let dir = std::env::temp_dir().join(format!("easyrf-parsepy-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let f = dir.join("kw.py");
        std::fs::write(&f, "@keyword(\"Do Thing\")\ndef do_thing(url):\n    \"\"\"Does it.\"\"\"\n    pass\n").unwrap();
        let parsed = parse_file(f.to_string_lossy().to_string()).unwrap();
        assert_eq!(parsed.keywords.len(), 1);
        assert_eq!(parsed.keywords[0].name, "Do Thing");
        assert_eq!(parsed.keywords[0].args, vec!["url"]);
        assert_eq!(parsed.keywords[0].doc, "Does it.");
        assert!(parsed.imports.is_empty());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[cfg(unix)]
    #[test]
    fn collect_index_files_terminates_on_symlink_cycles() {
        use std::os::unix::fs::symlink;
        let dir = std::env::temp_dir().join(format!("easyrf-symlink-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("a").join("b")).unwrap();
        std::fs::write(dir.join("a").join("real.robot"), "*** Test Cases ***\nT\n    No Operation\n").unwrap();
        // Loop back to an ancestor — this used to recurse forever at 100% CPU.
        symlink(dir.join("a"), dir.join("a").join("b").join("loop")).unwrap();
        // And a self-link, for good measure.
        symlink(&dir, dir.join("self")).unwrap();
        let mut files = Vec::new();
        collect_index_files(&dir, &dir, &mut files, 2000);
        assert_eq!(files.len(), 1, "got: {files:?}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn create_file_honors_explicit_content_and_open_full_batches_meta() {
        let dir = std::env::temp_dir().join(format!("easyrf-openfull-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let target = dir.join("Sub").join("Login.resource");
        // Explicit content wins over the template engine.
        create_file(target.to_string_lossy().to_string(), None, Some("*** Keywords ***\nMy Kw\n    Log    hi\n".into())).unwrap();
        assert!(target.exists());
        // Second create must fail (no silent overwrite).
        assert!(create_file(target.to_string_lossy().to_string(), None, Some("x".into())).is_err());
        // Template fallback still works for plain files.
        let blank = dir.join("blank.resource");
        create_file(blank.to_string_lossy().to_string(), None, None).unwrap();
        assert!(std::fs::read_to_string(&blank).unwrap().contains("*** Keywords ***"));
        // One IPC worth of work: content + diagnostics + outline + imports.
        let with_imp = dir.join("suite.robot");
        std::fs::write(&with_imp, "*** Settings ***\nResource    POM/Missing.resource\n\n\n*** Test Cases ***\nSmoke\n    Log    hi\n").unwrap();
        let opened = open_file_full(with_imp.to_string_lossy().to_string(), None).unwrap();
        assert!(opened.content.contains("Smoke"));
        assert!(opened.tests.iter().any(|t| t.name == "Smoke"), "got: {:?}", opened.tests);
        assert!(opened.diagnostics.iter().any(|d| d.message.contains("not found")), "got: {:?}", opened.diagnostics);
        assert!(opened.imports.iter().any(|i| i.path.contains("Missing")), "got: {:?}", opened.imports);
        // Batch existence checks (used to prune closed tabs without N round-trips).
        let found = paths_exist(vec![target.to_string_lossy().to_string(), dir.join("nope.robot").to_string_lossy().to_string()]);
        assert_eq!(found, vec![true, false]);
        // Tags ride along for the explorer outline (capped per test).
        let tagged = dir.join("tagged.robot");
        std::fs::write(&tagged, "*** Test Cases ***\nTagged\n    [Tags]    smoke    fast\n    No Operation\n").unwrap();
        let listed = list_tests(tagged.to_string_lossy().to_string()).unwrap();
        let t = listed.iter().find(|x| x.name == "Tagged").expect("tagged test");
        assert_eq!(t.tags, vec!["smoke", "fast"], "got: {listed:?}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn validate_content_suggests_creating_missing_imports() {        let dir = std::env::temp_dir().join(format!("easyrf-quickfix-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("POM").join("Keywords").join("UI").join("Modules")).unwrap();
        std::fs::write(dir.join("robot.toml"), "[robot]\n").unwrap();
        let file = dir.join("POM").join("Keywords").join("UI").join("Modules").join("M.resource");
        let content = "*** Settings ***\nResource    POM/Keywords/UI/Pages/Shared/Login.resource\nLibrary     Collections\n";
        let diags = validate_content(&file.to_string_lossy(), content, None);
        let missing = diags.iter().find(|d| d.message.contains("not found")).expect("missing-target diag");
        let fix = missing.fix.clone().expect("quick-fix path");
        assert!(fix.ends_with("POM/Keywords/UI/Pages/Shared/Login.resource"), "got: {fix}");
        // Stdlib / dynamic imports get no quick fix.
        let content2 = "*** Settings ***\nLibrary     Collections\nVariables   ${DIR}/x.py\n";
        for d in validate_content(&file.to_string_lossy(), content2, None) {
            assert!(d.fix.is_none(), "unexpected fix: {d:?}");
        }
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn root_relative_imports_validate_in_unmarked_tree() {
        // Mirrors a real project layout with *no* marker files: importing a
        // root-style path must not be flagged when the IDE knows the root,
        // and the ancestor walk covers the no-root case too.
        let dir = std::env::temp_dir().join(format!("easyrf-nomarker-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("POM").join("Keywords").join("UI").join("Generic")).unwrap();
        std::fs::create_dir_all(dir.join("Utilities")).unwrap();
        std::fs::write(dir.join("Utilities").join("AlertIntegration.resource"), "*** Keywords ***\nK\n    No Operation\n").unwrap();
        let file = dir
            .join("POM")
            .join("Keywords")
            .join("UI")
            .join("Generic")
            .join("Alertion.resource");
        let content = "*** Settings ***\nResource    Utilities/AlertIntegration.resource\n\n*** Keywords ***\nK\n    No Operation\n";
        let with_root = validate_content(&file.to_string_lossy(), content, Some(&dir));
        assert!(with_root.is_empty(), "unexpected diags with explicit root: {with_root:?}");
        let inferred = validate_content(&file.to_string_lossy(), content, None);
        assert!(inferred.is_empty(), "unexpected diags via ancestor walk: {inferred:?}");
        // A genuinely missing target is still flagged, with a quick fix under the project root.
        let bad = "*** Settings ***\nResource    Utilities/DoesNotExist.resource\n";
        let diags = validate_content(&file.to_string_lossy(), bad, Some(&dir));
        let m = diags.iter().find(|d| d.message.contains("not found")).expect("missing-target diag");
        let fix = m.fix.clone().expect("quick-fix path");
        assert!(fix.replace('\\', "/").ends_with("Utilities/DoesNotExist.resource"), "got: {fix}");
        assert!(std::path::Path::new(&fix).starts_with(&dir), "fix outside project root: {fix}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn scan_todos_finds_markers_and_skips_noise() {
        let dir = std::env::temp_dir().join(format!("easyrf-todos-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("a.robot"), "*** Test Cases ***\nT\n    Log    x  # TODO: cover edge case\n    # plain comment\n").unwrap();
        std::fs::write(dir.join("b.py"), "# FIXME: handle empty\nURL = \"https://x#fragment\"\n#NOTE no colon\n").unwrap();
        let rt = tokio::runtime::Builder::new_current_thread().enable_all().build().unwrap();
        let items = rt.block_on(scan_todos(dir.to_string_lossy().to_string(), None)).unwrap();
        assert_eq!(items.len(), 3, "got: {items:?}");
        assert!(items.iter().any(|t| t.kind == "TODO" && t.file == "a.robot" && t.line == 3 && t.text.contains("edge")));
        assert!(items.iter().any(|t| t.kind == "FIXME" && t.file == "b.py"));
        assert!(items.iter().any(|t| t.kind == "NOTE" && t.text == "no colon"));
        // fragment-style # in a URL is not a marker
        assert!(!items.iter().any(|t| t.text.contains("fragment")));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn workspace_index_carries_py_signature_and_doc() {
        let dir = std::env::temp_dir().join(format!("easyrf-pydoc-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("kw.py"), "@keyword(\"Do Thing\")\ndef do_thing(url, timeout=30):\n    \"\"\"Do the thing.\"\"\"\n    pass\n").unwrap();
        let idx = build_workspace_index(&dir);
        let kw = idx.keywords.iter().find(|k| k.name == "Do Thing").unwrap();
        assert_eq!(kw.args, vec!["url", "timeout"]);
        assert_eq!(kw.doc, "Do the thing.");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn workspace_index_skips_venvs_and_hidden_dirs() {
        let dir = std::env::temp_dir().join(format!("easyrf-skip-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join(".venv").join("lib")).unwrap();
        std::fs::create_dir_all(dir.join("node_modules")).unwrap();
        std::fs::write(dir.join(".venv").join("lib").join("junk.py"), "def junk_kw():\n    pass\n").unwrap();
        std::fs::write(dir.join("real.resource"), "*** Keywords ***\nReal Kw\n    No Operation\n").unwrap();
        let mut files = Vec::new();
        collect_index_files(&dir, &dir, &mut files, 2000);
        assert_eq!(files.len(), 1, "got: {files:?}");
        let idx = build_workspace_index(&dir);
        assert!(idx.keywords.iter().any(|k| k.name == "Real Kw"));
        assert!(!idx.keywords.iter().any(|k| k.name == "junk_kw"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn upsert_locator_creates_and_replaces_py_blocks() {
        let dir = std::env::temp_dir().join(format!("easyrf-locator-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let p = dir.join("Login.py");
        // create
        upsert_locator_in_file(
            p.to_string_lossy().to_string(),
            "login_submit_button".into(),
            "xpath=//button[@data-testid=\"submit-btn\"]".into(),
            None,
        )
        .unwrap();
        let c = std::fs::read_to_string(&p).unwrap();
        assert!(c.contains("LOGIN_SUBMIT_BUTTON = \"\"\""), "got:\n{c}");
        assert!(c.contains("xpath=//button"), "got:\n{c}");
        // replace in place, other content preserved
        std::fs::write(&p, format!("OTHER = 1\n\n{c}")).unwrap();
        upsert_locator_in_file(
            p.to_string_lossy().to_string(),
            "LOGIN_SUBMIT_BUTTON".into(),
            "css=[data-testid=\"submit-btn\"]".into(),
            None,
        )
        .unwrap();
        let c2 = std::fs::read_to_string(&p).unwrap();
        assert!(c2.contains("OTHER = 1"), "got:\n{c2}");
        assert!(c2.contains("css=[data-testid=\"submit-btn\"]"), "got:\n{c2}");
        assert!(!c2.contains("xpath=//button"), "got:\n{c2}");
        assert_eq!(c2.matches("LOGIN_SUBMIT_BUTTON").count(), 1);
        // validation
        assert!(upsert_locator_in_file(p.to_string_lossy().to_string(), "1bad".into(), "x".into(), None).is_err());
        assert!(upsert_locator_in_file(p.to_string_lossy().to_string(), "OK_NAME".into(), "".into(), None).is_err());
        assert!(upsert_locator_in_file(p.to_string_lossy().to_string(), "OK_NAME".into(), "a \"\"\" b".into(), None).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn get_and_remove_locator_roundtrip() {
        let dir = std::env::temp_dir().join(format!("easyrf-locator-get-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let p = dir.join("Login.py");
        let s = p.to_string_lossy().to_string();
        upsert_locator_in_file(s.clone(), "LOGIN_SUBMIT_BUTTON".into(), "xpath=//button[@id=\"go\"]".into(), None).unwrap();
        upsert_locator_in_file(
            s.clone(),
            "UNIQUE_ELEMENT_BY_ITS_TEXT".into(),
            "//{element_tag}[text()='{element_text}']".into(),
            Some("element_tag, element_text".into()),
        )
        .unwrap();
        // static read
        let got = get_locator(s.clone(), "login_submit_button".into()).unwrap().expect("static");
        assert_eq!(got.selector, "xpath=//button[@id=\"go\"]");
        assert!(got.params.is_empty(), "got: {:?}", got.params);
        // dynamic read (multiline lambda body)
        let dyn_got = get_locator(s.clone(), "UNIQUE_ELEMENT_BY_ITS_TEXT".into()).unwrap().expect("dynamic");
        assert_eq!(dyn_got.selector, "//{element_tag}[text()='{element_text}']");
        assert_eq!(dyn_got.params, vec!["element_tag".to_string(), "element_text".to_string()]);
        // missing → None, blank names rejected
        assert!(get_locator(s.clone(), "NOPE".into()).unwrap().is_none());
        assert!(get_locator(s.clone(), "  ".into()).is_err());
        // remove static, dynamic survives
        assert!(remove_locator(s.clone(), "LOGIN_SUBMIT_BUTTON".into()).unwrap());
        let c = std::fs::read_to_string(&p).unwrap();
        assert!(!c.contains("LOGIN_SUBMIT_BUTTON"), "got:\n{c}");
        assert!(c.contains("UNIQUE_ELEMENT_BY_ITS_TEXT"), "got:\n{c}");
        assert!(!remove_locator(s.clone(), "LOGIN_SUBMIT_BUTTON".into()).unwrap());
        assert!(remove_locator(s, "UNIQUE_ELEMENT_BY_ITS_TEXT".into()).unwrap());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn upsert_locator_supports_dynamic_lambda() {
        let dir = std::env::temp_dir().join(format!("easyrf-locator-dyn-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let p = dir.join("Dyn.py");
        // create dynamic
        upsert_locator_in_file(
            p.to_string_lossy().to_string(),
            "unique_element_by_its_text".into(),
            "//{element_tag}[text()='{element_text}']".into(),
            Some("element_tag, element_text".into()),
        )
        .unwrap();
        let c = std::fs::read_to_string(&p).unwrap();
        assert!(c.contains("UNIQUE_ELEMENT_BY_ITS_TEXT = lambda element_tag, element_text: f\"\"\""), "got:\n{c}");
        assert!(c.contains("//{element_tag}[text()='{element_text}']"), "got:\n{c}");
        // replace dynamic with new template, other content preserved
        upsert_locator_in_file(
            p.to_string_lossy().to_string(),
            "UNIQUE_ELEMENT_BY_ITS_TEXT".into(),
            "//{element_tag}[contains(text(),'{element_text}')][{element_index}]".into(),
            Some("element_tag, element_text, element_index".into()),
        )
        .unwrap();
        let c2 = std::fs::read_to_string(&p).unwrap();
        assert_eq!(c2.matches("UNIQUE_ELEMENT_BY_ITS_TEXT").count(), 1, "got:\n{c2}");
        assert!(c2.contains("lambda element_tag, element_text, element_index: f\"\"\""), "got:\n{c2}");
        // dynamic -> static downgrade replaces the whole lambda block
        upsert_locator_in_file(
            p.to_string_lossy().to_string(),
            "UNIQUE_ELEMENT_BY_ITS_TEXT".into(),
            "//button[@id=\"go\"]".into(),
            None,
        )
        .unwrap();
        let c3 = std::fs::read_to_string(&p).unwrap();
        assert!(!c3.contains("lambda"), "got:\n{c3}");
        assert!(c3.contains("UNIQUE_ELEMENT_BY_ITS_TEXT = \"\"\""), "got:\n{c3}");
        // invalid params rejected; blank params string means static
        upsert_locator_in_file(p.to_string_lossy().to_string(), "X1".into(), "//a".into(), Some("".into())).unwrap();
        let c4 = std::fs::read_to_string(&p).unwrap();
        assert!(c4.contains("X1 = \"\"\""), "got:\n{c4}");
        assert!(upsert_locator_in_file(p.to_string_lossy().to_string(), "X2".into(), "//a".into(), Some("1bad".into())).is_err());
        assert!(upsert_locator_in_file(p.to_string_lossy().to_string(), "X3".into(), "//a".into(), Some("a, a".into())).is_err());
        assert!(upsert_locator_in_file(p.to_string_lossy().to_string(), "X4".into(), "//a".into(), Some("a,b,c,d,e,f,g".into())).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn search_replace_dry_run_then_applies() {
        let dir = std::env::temp_dir().join(format!("easyrf-replace-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(
            dir.join("a.robot"),
            "*** Test Cases ***\nT\n    Old Kw    1\n    Catalog    Old Kw\n",
        )
        .unwrap();
        // dry run: reports whole-word hits only, writes nothing
        let hits = search_replace(
            dir.to_string_lossy().to_string(),
            "Old Kw".into(),
            "New Kw".into(),
            Some(true),
            Some(true),
            Some(true),
            None,
        )
        .unwrap();
        assert_eq!(hits.len(), 2, "got: {hits:?}");
        assert!(std::fs::read_to_string(dir.join("a.robot")).unwrap().contains("Old Kw"));
        // apply
        let hits = search_replace(
            dir.to_string_lossy().to_string(),
            "Old Kw".into(),
            "New Kw".into(),
            Some(true),
            Some(true),
            Some(false),
            None,
        )
        .unwrap();
        assert_eq!(hits.len(), 2);
        let after = std::fs::read_to_string(dir.join("a.robot")).unwrap();
        assert!(after.contains("New Kw") && after.contains("Catalog"));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn update_imports_rewrites_old_paths() {
        let dir = std::env::temp_dir().join(format!("easyrf-update-imp-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("sub")).unwrap();
        std::fs::write(dir.join("sub").join("old.resource"), "*** Keywords ***\nK\n    No Operation\n").unwrap();
        // one root-relative importer, one file-relative importer
        std::fs::write(
            dir.join("a.resource"),
            "*** Settings ***\nResource    sub/old.resource\n\n*** Keywords ***\nA\n    K\n",
        )
        .unwrap();
        std::fs::write(
            dir.join("sub").join("user.resource"),
            "*** Settings ***\nResource    old.resource\n\n*** Keywords ***\nU\n    K\n",
        )
        .unwrap();
        // simulate the move: old gone, new present
        std::fs::rename(dir.join("sub").join("old.resource"), dir.join("sub").join("new.resource")).unwrap();
        let hits = update_imports(
            dir.to_string_lossy().to_string(),
            dir.join("sub").join("old.resource").to_string_lossy().to_string(),
            dir.join("sub").join("new.resource").to_string_lossy().to_string(),
        )
        .unwrap();
        assert_eq!(hits.len(), 2, "got: {hits:?}");
        let a = std::fs::read_to_string(dir.join("a.resource")).unwrap();
        assert!(a.contains("Resource    sub/new.resource"), "got:\n{a}");
        let u = std::fs::read_to_string(dir.join("sub").join("user.resource")).unwrap();
        // rewritten root-relative, per project convention (was file-relative before)
        assert!(u.contains("Resource    sub/new.resource"), "got:\n{u}");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn add_variable_appends_to_both_kinds() {
        let dir = std::env::temp_dir().join(format!("easyrf-addvar-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        // .resource with existing section
        let r = dir.join("v.resource");
        std::fs::write(&r, "*** Settings ***\n\n*** Variables ***\n${A}    1\n").unwrap();
        add_variable(r.to_string_lossy().to_string(), "${B}".into(), "2".into()).unwrap();
        let c = std::fs::read_to_string(&r).unwrap();
        assert!(c.contains("${B}    2"), "got:\n{c}");
        // .resource creating the section
        let r2 = dir.join("w.resource");
        std::fs::write(&r2, "*** Settings ***\n").unwrap();
        add_variable(r2.to_string_lossy().to_string(), "@{LIST}".into(), "a    b".into()).unwrap();
        let c2 = std::fs::read_to_string(&r2).unwrap();
        assert!(c2.contains("*** Variables ***") && c2.contains("@{LIST}"), "got:\n{c2}");
        // .py append + validation
        let p = dir.join("vals.py");
        std::fs::write(&p, "X = 1\n").unwrap();
        add_variable(p.to_string_lossy().to_string(), "${Y}".into(), "{'k': 1}".into()).unwrap();
        assert!(std::fs::read_to_string(&p).unwrap().contains("Y = {'k': 1}"));
        assert!(add_variable(p.to_string_lossy().to_string(), "nope".into(), "1".into()).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn project_tags_aggregates_test_tags() {
        let dir = std::env::temp_dir().join(format!("easyrf-tags-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(
            dir.join("a.robot"),
            "*** Test Cases ***\nLogin\n    [Tags]    smoke    fast\n    No Operation\n\nLogout\n    [Tags]    smoke\n    No Operation\n",
        )
        .unwrap();
        std::fs::write(
            dir.join("b.robot"),
            "*** Test Cases ***\nCheckout\n    [Tags]    reg\n    No Operation\n",
        )
        .unwrap();
        let tags = project_tags(dir.to_string_lossy().to_string()).unwrap();
        let smoke = tags.iter().find(|t| t.tag == "smoke").expect("smoke tag");
        assert_eq!(smoke.count, 2, "got: {tags:?}");
        assert!(smoke.files.iter().any(|f| f.file == "a.robot" && f.tests.len() == 2), "got: {tags:?}");
        let fast = tags.iter().find(|t| t.tag == "fast").expect("fast tag");
        assert_eq!(fast.count, 1);
        assert!(project_tags("/nonexistent-proj-xyz".into()).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn project_imports_flags_broken_targets() {
        let dir = std::env::temp_dir().join(format!("easyrf-imports-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(dir.join("POM")).unwrap();
        std::fs::write(dir.join("POM").join("Shared.resource"), "*** Keywords ***\nShared Kw\n    No Operation\n").unwrap();
        std::fs::write(
            dir.join("suite.robot"),
            "*** Settings ***\nResource    POM/Shared.resource\nResource    POM/Missing.resource\nLibrary     Collections\n\n*** Test Cases ***\nT\n    No Operation\n",
        )
        .unwrap();
        let out = project_imports(dir.to_string_lossy().to_string()).unwrap();
        let suite = out.iter().find(|f| f.file == "suite.robot").expect("suite entry");
        assert_eq!(suite.imports.len(), 3, "got: {suite:?}");
        let shared = suite.imports.iter().find(|i| i.path.contains("Shared")).unwrap();
        assert!(!shared.broken, "got: {suite:?}");
        let missing = suite.imports.iter().find(|i| i.path.contains("Missing")).unwrap();
        assert!(missing.broken, "got: {suite:?}");
        let stdlib = suite.imports.iter().find(|i| i.path == "Collections").unwrap();
        assert!(!stdlib.broken, "stdlib must not count as broken, got: {suite:?}");
        assert!(project_imports("/nonexistent-proj-xyz".into()).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn project_docs_counts_missing_documentation() {
        let dir = std::env::temp_dir().join(format!("easyrf-docs-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(
            dir.join("lib.resource"),
            "*** Keywords ***\nDocumented Kw\n    [Documentation]    Does things.\n    No Operation\n\nBare Kw\n    No Operation\n",
        )
        .unwrap();
        std::fs::write(
            dir.join("suite.robot"),
            "*** Test Cases ***\nHas Doc\n    [Documentation]    Covered.\n    No Operation\n\nNo Doc\n    No Operation\n",
        )
        .unwrap();
        let cov = project_docs(dir.to_string_lossy().to_string()).unwrap();
        assert_eq!(cov.keywords_total, 2, "got: {cov:?}");
        assert_eq!(cov.tests_total, 2, "got: {cov:?}");
        assert!(cov.keywords_missing.iter().any(|x| x.name == "Bare Kw"), "got: {cov:?}");
        assert!(cov.tests_missing.iter().any(|x| x.name == "No Doc"), "got: {cov:?}");
        assert!(!cov.keywords_missing.iter().any(|x| x.name == "Documented Kw"));
        assert!(project_docs("/nonexistent-proj-xyz".into()).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn project_duplicates_finds_keyword_and_test_collisions() {
        let dir = std::env::temp_dir().join(format!("easyrf-dupes-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("a.resource"), "*** Keywords ***\nShared Kw\n    No Operation\n\nUnique A\n    No Operation\n").unwrap();
        std::fs::write(dir.join("b.resource"), "*** Keywords ***\nshared kw\n    No Operation\n").unwrap();
        std::fs::write(
            dir.join("s.robot"),
            "*** Test Cases ***\nSame Name\n    No Operation\n\nSame Name\n    No Operation\n\nOnly Once\n    No Operation\n",
        )
        .unwrap();
        let dupes = project_duplicates(dir.to_string_lossy().to_string()).unwrap();
        let kw = dupes.iter().find(|g| g.kind == "keyword" && g.name.to_lowercase() == "shared kw").expect("kw dupe");
        assert_eq!(kw.defs.len(), 2, "got: {dupes:?}");
        let t = dupes.iter().find(|g| g.kind == "test" && g.name == "Same Name").expect("test dupe");
        assert_eq!(t.defs.len(), 2, "got: {dupes:?}");
        assert!(!dupes.iter().any(|g| g.name == "Unique A" || g.name == "Only Once"), "got: {dupes:?}");
        assert!(project_duplicates("/nonexistent-proj-xyz".into()).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn tidy_robot_normalizes_whitespace_and_headers() {
        let messy = "***Settings***\nResource    X.resource   \n\n\n\n*** Test Cases ***\nT\n    Log    hi";
        let r = tidy_robot(messy.to_string()).unwrap();
        assert!(r.formatted.contains("*** Settings ***"), "got:\n{}", r.formatted);
        assert!(!r.formatted.contains("   \n"), "trailing ws must go");
        assert!(!r.formatted.contains("\n\n\n\n"), "3+ blanks collapse to 2");
        assert!(r.formatted.ends_with('\n'), "EOF newline");
        assert!(r.changed > 0);
        // Idempotent: second run is a no-op.
        let again = tidy_robot(r.formatted.clone()).unwrap();
        assert_eq!(again.formatted, r.formatted);
        assert_eq!(again.changed, 0);
        // Clean input stays untouched.
        let clean = "*** Settings ***\nResource    X.resource\n\n\n*** Test Cases ***\nT\n    Log    hi\n";
        let c = tidy_robot(clean.to_string()).unwrap();
        assert_eq!(c.formatted, clean);
        assert_eq!(c.changed, 0);
        assert!(tidy_robot("x".repeat(600 * 1024)).is_err());
    }

    #[test]
    fn generate_sized_file_writes_exact_bytes() {
        let dir = std::env::temp_dir().join(format!("easyrf-sized-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        // Every fill pattern lands on the exact requested size.
        for (fill, name, size) in [
            ("random", "rand.bin", 1u64),
            ("random", "rand1k.bin", 1024u64),
            ("zeros", "zeros1m.bin", 1024u64 * 1024),
            ("ones", "ones.bin", 4096u64),
            ("alternating", "alt.bin", 4096u64),
            ("text", "lorem.txt", 100 * 1024u64),
            ("csv", "data.csv", 50 * 1024u64),
            ("json", "data.json", 50 * 1024u64),
        ] {
            let p = dir.join(name).to_string_lossy().to_string();
            // Disable magic headers here so filler assertions below see pure patterns.
            let info = generate_sized_file(p.clone(), size, Some(fill.into()), None, Some(false), None, None).unwrap();
            assert_eq!(info.size_bytes, size);
            let actual = std::fs::metadata(&p).unwrap().len();
            assert_eq!(actual, size, "fill={fill} size={size}");
        }
        // Text filler is readable ASCII.
        let txt = std::fs::read_to_string(dir.join("lorem.txt")).unwrap();
        assert!(txt.contains("quick brown fox"));
        assert_eq!(txt.len() as u64, 100 * 1024);
        // Zeros are really zeros; ones are 0xFF; alternating is AA/55.
        let z = std::fs::read(dir.join("zeros1m.bin")).unwrap();
        assert!(z.iter().take(4096).all(|&b| b == 0));
        let o = std::fs::read(dir.join("ones.bin")).unwrap();
        assert!(o.iter().all(|&b| b == 0xFF));
        let a = std::fs::read(dir.join("alt.bin")).unwrap();
        assert!(a.chunks(2).all(|c| c == [0xAA, 0x55]));
        let csv = std::fs::read_to_string(dir.join("data.csv")).unwrap();
        assert!(csv.starts_with("id,name,email,score\n"));
        let json = std::fs::read_to_string(dir.join("data.json")).unwrap();
        assert!(json.contains("\"active\""));
        // Magic header keeps size exact while prefixing a real signature.
        let pdf = dir.join("doc.pdf").to_string_lossy().to_string();
        generate_sized_file(pdf.clone(), 2048, Some("random".into()), None, Some(true), None, None).unwrap();
        let raw = std::fs::read(&pdf).unwrap();
        assert_eq!(raw.len(), 2048);
        assert!(raw.starts_with(b"%PDF-1.4"));
        // No magic when disabled.
        let plain = dir.join("plain.pdf").to_string_lossy().to_string();
        generate_sized_file(plain.clone(), 2048, Some("zeros".into()), None, Some(false), None, None).unwrap();
        let raw2 = std::fs::read(&plain).unwrap();
        assert_eq!(raw2.len(), 2048);
        assert!(!raw2.starts_with(b"%PDF"));
        // Custom pattern repeats verbatim and stays exact (magic off).
        let custom = dir.join("custom.bin").to_string_lossy().to_string();
        generate_sized_file(custom.clone(), 100, Some("custom".into()), None, Some(false), Some("ABC-123-".into()), None).unwrap();
        let raw3 = std::fs::read(&custom).unwrap();
        assert_eq!(raw3.len(), 100);
        assert!(raw3.starts_with(b"ABC-123-ABC-123-"));
        assert!(generate_sized_file(dir.join("nocustom.bin").to_string_lossy().to_string(), 10, Some("custom".into()), None, None, None, None).is_err());
        // New signatures: ttf + sqlite + exe.
        for (name, sig) in [("f.ttf", &[0x00u8, 0x01, 0x00, 0x00] as &[u8]), ("s.db", b"SQLite format 3\x00" as &[u8]), ("e.exe", b"MZ" as &[u8])] {
            let p = dir.join(name).to_string_lossy().to_string();
            generate_sized_file(p.clone(), 64, Some("zeros".into()), None, Some(true), None, None).unwrap();
            let raw = std::fs::read(&p).unwrap();
            assert_eq!(raw.len(), 64);
            assert!(raw.starts_with(sig), "bad sig for {name}");
        }
        // Binary content maps to a friendly error instead of raw UTF-8 noise,
        // and open_file_full reports it as a placeholder (no toast path).
        let bin = dir.join("raw.bin").to_string_lossy().to_string();
        generate_sized_file(bin.clone(), 64, Some("random".into()), None, Some(false), None, None).unwrap();
        let err = read_text_file(&bin).unwrap_err();
        assert!(err.contains("binary file") && err.contains("can't open as text"), "got: {err}");
        let opened = open_file_full(bin.clone(), None).unwrap();
        assert_eq!(opened.binary, Some(64));
        assert!(opened.content.is_empty());
        // Overwrite guard + opt-in replace.
        assert!(generate_sized_file(dir.join("rand.bin").to_string_lossy().to_string(), 8, None, None, None, None, None).is_err());
        generate_sized_file(dir.join("rand.bin").to_string_lossy().to_string(), 16, None, Some(true), Some(false), None, None).unwrap();
        assert_eq!(std::fs::metadata(dir.join("rand.bin")).unwrap().len(), 16);
        // Valid-image fill: exact size AND structurally sound files.
        for (name, size) in [("img.png", 1024u64), ("img.jpg", 2048u64), ("img.gif", 512u64), ("img.bmp", 1024u64)] {
            let p = dir.join(name).to_string_lossy().to_string();
            generate_sized_file(p.clone(), size, Some("image".into()), None, None, None, None).unwrap();
            let raw = std::fs::read(&p).unwrap();
            assert_eq!(raw.len() as u64, size, "image {name} size {size}");
        }
        let png = std::fs::read(dir.join("img.png")).unwrap();
        assert!(png.starts_with(&[0x89, b'P', b'N', b'G']));
        assert!(png.ends_with(&[0x00, 0x00, 0x00, 0x00, b'I', b'E', b'N', b'D', 0xAE, 0x42, 0x60, 0x82]));
        let jpg = std::fs::read(dir.join("img.jpg")).unwrap();
        assert!(jpg.starts_with(&[0xFF, 0xD8]) && jpg.ends_with(&[0xFF, 0xD9]));
        let gif = std::fs::read(dir.join("img.gif")).unwrap();
        assert!(gif.starts_with(b"GIF89a") && gif.ends_with(b"\x3B"));
        let bmp = std::fs::read(dir.join("img.bmp")).unwrap();
        assert!(bmp.starts_with(b"BM"));
        assert_eq!(u32::from_le_bytes(bmp[2..6].try_into().unwrap()) as u64, 1024);
        // 1 MB PNG stays exact too (padding-chunk path).
        generate_sized_file(dir.join("big.png").to_string_lossy().to_string(), 1024 * 1024, Some("image".into()), None, None, None, None).unwrap();
        assert_eq!(std::fs::metadata(dir.join("big.png")).unwrap().len(), 1024 * 1024);
        // Image fill rejects other extensions, tiny sizes and >256 MB.
        assert!(generate_sized_file(dir.join("a.txt").to_string_lossy().to_string(), 100, Some("image".into()), None, None, None, None).is_err());
        assert!(generate_sized_file(dir.join("b.png").to_string_lossy().to_string(), 10, Some("image".into()), None, None, None, None).is_err());
        assert!(generate_sized_file(dir.join("c.png").to_string_lossy().to_string(), 300 * 1024 * 1024, Some("image".into()), None, None, None, None).is_err());
        // JPEG sizes that can't form COM segments error instead of panicking.
        assert!(generate_sized_file(dir.join("j1.jpg").to_string_lossy().to_string(), 624, Some("image".into()), None, None, None, None).is_err());
        assert!(generate_sized_file(dir.join("j2.jpg").to_string_lossy().to_string(), 626, Some("image".into()), None, None, None, None).is_err());
        generate_sized_file(dir.join("j3.jpg").to_string_lossy().to_string(), 66165, Some("image".into()), None, None, None, None).unwrap();
        assert_eq!(std::fs::metadata(dir.join("j3.jpg")).unwrap().len(), 66165);
        // Embedded text rides as image metadata for JPEG/GIF: exact size,
        // still decodable, marker bytes present.
        for name in ["e.jpg", "e.gif"] {
            let p = dir.join(name).to_string_lossy().to_string();
            generate_sized_file(p.clone(), 2048, Some("image".into()), None, None, None, Some("TAG-42".into())).unwrap();
            let raw = std::fs::read(&p).unwrap();
            assert_eq!(raw.len(), 2048, "image {name}");
            assert!(raw.windows(6).any(|w| w == b"TAG-42"), "embed missing in {name}");
        }
        // PNG/BMP draw the text visibly instead of metadata.
        for name in ["e.png", "e.bmp"] {
            let p = dir.join(name).to_string_lossy().to_string();
            generate_sized_file(p.clone(), 2048, Some("image".into()), None, None, None, Some("TAG-42".into())).unwrap();
            assert_eq!(std::fs::metadata(&p).unwrap().len(), 2048, "image {name}");
        }
        let epng = std::fs::read(dir.join("e.png")).unwrap();
        assert!(epng.starts_with(&[0x89, b'P', b'N', b'G']));
        let ejpg = std::fs::read(dir.join("e.jpg")).unwrap();
        assert!(ejpg.starts_with(&[0xFF, 0xD8]) && ejpg.ends_with(&[0xFF, 0xD9]));
        let egif = std::fs::read(dir.join("e.gif")).unwrap();
        assert!(egif.starts_with(b"GIF89a") && egif.ends_with(b"\x3B"));
        let ebmp = std::fs::read(dir.join("e.bmp")).unwrap();
        assert!(ebmp.starts_with(b"BM"));
        // Visible text: PNG/BMP with embed text draw black pixels on white.
        generate_sized_file(dir.join("t.png").to_string_lossy().to_string(), 4096, Some("image".into()), None, None, None, Some("HI".into())).unwrap();
        assert_eq!(std::fs::metadata(dir.join("t.png")).unwrap().len(), 4096);
        generate_sized_file(dir.join("t.bmp").to_string_lossy().to_string(), 4096, Some("image".into()), None, None, None, Some("HI".into())).unwrap();
        assert_eq!(std::fs::metadata(dir.join("t.bmp")).unwrap().len(), 4096);
        // Too-long text for a tiny canvas errors instead of corrupting.
        assert!(generate_sized_file(dir.join("u.png").to_string_lossy().to_string(), 100, Some("image".into()), None, None, None, Some("THIS TEXT IS FAR TOO LONG FOR 100 BYTES".into())).is_err());
        // Image fill + text extension still refuses (wrong format for pixels).
        assert!(generate_sized_file(dir.join("t.txt").to_string_lossy().to_string(), 100, Some("image".into()), None, None, None, Some("hi".into())).is_err());
        // Guards: zero size, oversize, bad fill.
        assert!(generate_sized_file(dir.join("empty.bin").to_string_lossy().to_string(), 0, None, None, None, None, None).is_err());
        assert!(generate_sized_file(
            dir.join("huge.bin").to_string_lossy().to_string(),
            MAX_SIZED_FILE_BYTES + 1,
            None,
            None,
            None,
            None,
            None
        )
        .is_err());
        assert!(generate_sized_file(dir.join("badfill.bin").to_string_lossy().to_string(), 8, Some("mp4".into()), None, None, None, None).is_err());
        // Embedded text lands on top, filler tops up to the exact size.
        generate_sized_file(
            dir.join("note.txt").to_string_lossy().to_string(),
            1024,
            Some("text".into()),
            None,
            None,
            None,
            Some("BUILD_ID=1234\n".into()),
        )
        .unwrap();
        let note = std::fs::read(dir.join("note.txt")).unwrap();
        assert_eq!(note.len(), 1024);
        assert!(note.starts_with(b"BUILD_ID=1234\n"));
        // Too big, and binary extensions refuse embed text.
        assert!(generate_sized_file(dir.join("big.txt").to_string_lossy().to_string(), 8, Some("text".into()), None, None, None, Some("12345678".into())).is_err());
        assert!(generate_sized_file(dir.join("bin.dat").to_string_lossy().to_string(), 64, Some("zeros".into()), None, None, None, Some("hi".into())).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[tokio::test]
    async fn lib_keywords_reads_builtin_spec() {
        // Needs a python with robot installed; skip (don't fail) elsewhere,
        // same as the real-fixture tests.
        let probe = tokio::process::Command::new("python3")
            .args(["-c", "import robot"])
            .output()
            .await;
        let has_robot = probe.map(|o| o.status.success()).unwrap_or(false);
        if !has_robot {
            return;
        }
        let spec = lib_keywords(Some("python3".into()), "BuiltIn".into()).await.expect("libdoc BuiltIn");
        assert!(spec.keywords.iter().any(|k| k.name == "Log"), "got {} kws", spec.keywords.len());
        let log = spec.keywords.iter().find(|k| k.name == "Log").unwrap();
        assert!(!log.doc.is_empty() && !log.doc.contains("<p>") && !log.doc.contains("</"), "doc should be plain text");
        assert!(!log.args.is_empty(), "Log should have args: {log:?}");
        // Rejection paths never spawn a process.
        assert!(lib_keywords(Some("python3".into()), "".into()).await.is_err());
        assert!(lib_keywords(Some("python3".into()), "a;b".into()).await.is_err());
        assert!(lib_keywords(Some("python3".into()), "NoSuchLib_xyz_123".into()).await.is_err());
    }
}

#[cfg(test)]
mod fixture_tests {
    #[test]
    fn find_unused_runs_on_real_fixture() {
        let root = match std::env::var("EASYRF_FIXTURE_ROOT") {
            Ok(p) => p,
            Err(_) => return,
        };
        let t0 = std::time::Instant::now();
        let unused = super::find_unused(root, Some(50)).unwrap();
        eprintln!("fixture: {} unused entries in {:?}", unused.len(), t0.elapsed());
        for u in unused.iter().take(10) {
            eprintln!("  [{}] {} @ {}", u.kind, u.name, u.source);
        }
    }
}
