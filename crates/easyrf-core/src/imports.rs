use crate::parser::ImportKind;

/// Decide `Resource` vs `Variables` vs `Library` for a drag-dropped source.
/// Rule (from requirements):
/// - `*.resource` / `*.robot` -> Resource (even Endpoints `*.resource` holding variables)
/// - `*.py` providing data (Locators, Constants, payloads, no @keyword) -> Variables
/// - `*.py` providing keywords (@keyword/@library, under Libraries/Keywords|Utilities) -> Library
/// - bare stdlib name (`Browser`, `Collections`) -> Library
pub fn import_kind_for_source(source_path: &str, content_hint: Option<&str>) -> ImportKind {
    let p = source_path.replace('\\', "/");
    let low = p.to_lowercase();

    if low.ends_with(".resource") || low.ends_with(".robot") {
        return ImportKind::Resource;
    }
    // Stdlib / plugin without a path.
    if !p.contains('/') && !p.contains('.') {
        return ImportKind::Library;
    }
    if low.ends_with(".py") {
        let hint = content_hint.unwrap_or("");
        let has_keyword_marker = hint.contains("@keyword")
            || hint.contains("@library")
            || hint.contains("ROBOT_LIBRARY_SCOPE")
            || hint.contains("ROBOT_AUTO_KEYWORDS");
        let looks_like_vars = low.contains("locators/")
            || low.contains("resources/variables/")
            || low.contains("libraries/variables/")
            || low.contains("payload")
            || low.contains("constants")
            || low.contains("validations")
            || low.contains("assertions");
        let looks_like_lib = low.contains("libraries/keywords/")
            || low.contains("libraries/utilities/")
            || low.contains("libraries/scripts/");
        if has_keyword_marker || (looks_like_lib && !looks_like_vars) {
            return ImportKind::Library;
        }
        if looks_like_vars || !has_keyword_marker {
            return ImportKind::Variables;
        }
    }
    ImportKind::Library
}

/// Convert an absolute (or template-relative) source path to a root-relative
/// import path with forward slashes: `POM/...`, `Libraries/...`, ...
pub fn to_root_import(project_root: &str, source_abs_or_rel: &str) -> String {
    let root = project_root.replace('\\', "/");
    let mut s = source_abs_or_rel.replace('\\', "/");
    let root_trimmed = root.trim_end_matches('/');
    if !root_trimmed.is_empty() && root_trimmed != "." {
        if let Some(stripped) = s.strip_prefix(&format!("{root_trimmed}/")) {
            s = stripped.to_string();
        }
    }
    // Drop leading ./ if caller passed a rel path.
    while let Some(stripped) = s.strip_prefix("./") {
        s = stripped.to_string();
    }
    // Absolute source outside any known project root (fallback root "."):
    // salvage a root-relative path by truncating at the first known anchor
    // (POM/, Libraries/, Resources/, Utilities/, Tests/). This keeps
    // drag-drop working for plain checkouts without robot.toml/easyrf.toml.
    let looks_absolute =
        s.starts_with('/') || (s.len() > 2 && s.chars().nth(1) == Some(':'));
    if looks_absolute {
        let low = s.to_lowercase();
        for anchor in ["pom/", "libraries/", "resources/", "utilities/", "tests/"] {
            if let Some(idx) = low.find(anchor) {
                return s[idx..].to_string();
            }
        }
    }
    s
}

pub fn import_statement(kind: &ImportKind, root_rel_path: &str) -> String {
    match kind {
        ImportKind::Resource => format!("Resource    {root_rel_path}"),
        ImportKind::Library => format!("Library     {root_rel_path}"),
        ImportKind::Variables => format!("Variables   {root_rel_path}"),
    }
}

/// Normalize an import path for comparison (slashes + surrounding quotes/space).
fn norm_import_path(p: &str) -> String {
    p.trim()
        .trim_matches('"')
        .trim_matches('\'')
        .trim()
        .replace('\\', "/")
}

/// Split a space-separated remainder on 2+ spaces or tabs (RF cell boundary).
/// Single spaces stay inside the cell (quoted names, multi-word values).
fn split_space_cells(s: &str) -> Vec<String> {
    let mut cells: Vec<String> = Vec::new();
    let mut cur = String::new();
    let mut chars = s.chars().peekable();
    let mut pending_space = false;
    while let Some(c) = chars.next() {
        if c == '\t' {
            cells.push(cur.trim().to_string());
            cur = String::new();
            pending_space = false;
        } else if c == ' ' {
            if pending_space {
                cells.push(cur.trim().to_string());
                cur = String::new();
                while matches!(chars.peek(), Some(' ') | Some('\t')) {
                    chars.next();
                }
                pending_space = false;
            } else {
                pending_space = true;
                cur.push(c);
            }
        } else {
            pending_space = false;
            cur.push(c);
        }
    }
    cells.push(cur.trim().to_string());
    cells.into_iter().filter(|c| !c.is_empty()).collect()
}

/// Parse one Settings line into (kind, path). Handles both layouts:
/// `Resource    POM/A.resource` and `| Resource | POM/A.resource |`
/// (case-insensitive kind, quoted paths, trailing comments/args ignored).
/// Returns None for non-import lines and commented-out paths.
fn parse_import_line(line: &str) -> Option<(String, String)> {
    let t = line.trim();
    if t.is_empty() || t.starts_with('#') || t.starts_with("...") {
        return None;
    }
    if t.starts_with('|') {
        let cells: Vec<String> = t
            .split('|')
            .map(|c| {
                c.trim()
                    .trim_matches('"')
                    .trim_matches('\'')
                    .trim()
                    .to_string()
            })
            .filter(|c| !c.is_empty())
            .collect();
        if cells.len() < 2 {
            return None;
        }
        let kind = cells[0].to_lowercase();
        if kind != "resource" && kind != "library" && kind != "variables" {
            return None;
        }
        let path = cells[1].clone();
        if path.is_empty() || path.starts_with('#') {
            return None;
        }
        return Some((kind, path));
    }
    // Space-separated: first token is the kind, the next cell is the path.
    let mut kind_end = None;
    for (i, c) in t.char_indices() {
        if c == ' ' || c == '\t' {
            kind_end = Some(i);
            break;
        }
    }
    let (kind_raw, rest) = match kind_end {
        Some(i) => (&t[..i], t[i..].trim()),
        None => return None,
    };
    let kind = kind_raw.to_lowercase();
    if kind != "resource" && kind != "library" && kind != "variables" {
        return None;
    }
    if rest.is_empty() {
        return None;
    }
    let cells = split_space_cells(rest);
    let path = cells.first().cloned().unwrap_or_default();
    let path = path.trim_matches('"').trim_matches('\'').trim().to_string();
    if path.is_empty() || path.starts_with('#') {
        return None;
    }
    Some((kind, path))
}

/// Extract the path from a generated `Kind<spaces>Path` statement.
/// Unlike `split_whitespace().last()`, this keeps single spaces inside
/// quoted names (`"POM/Quoted Name.resource"`) intact.
pub fn stmt_path_of(statement: &str) -> String {
    let t = statement.trim();
    let Some(idx) = t.find(|c: char| c == ' ' || c == '\t' || c == '|') else {
        return String::new();
    };
    let rest = t[idx..].trim().trim_matches('|').trim();
    // Statement has no args/comments, but reuse cell splitting so quoted
    // single-space names survive.
    let cells = split_space_cells(rest);
    cells
        .first()
        .cloned()
        .unwrap_or_default()
        .trim_matches('"')
        .trim_matches('\'')
        .trim()
        .to_string()
}

/// True when `content` already imports `path` (any of Resource/Library/Variables).
pub fn has_import(content: &str, path: &str) -> bool {
    let want = norm_import_path(path);
    if want.is_empty() {
        return false;
    }
    content.lines().any(|line| match parse_import_line(line) {
        Some((_, existing)) => norm_import_path(&existing) == want,
        None => false,
    })
}

fn is_settings_header(line: &str) -> bool {
    let low = line.trim().to_lowercase();
    low.contains("***") && low.contains("setting")
}

fn is_piped_imports(content: &str) -> bool {
    content.lines().any(|l| {
        let t = l.trim_start();
        if !t.starts_with('|') {
            return false;
        }
        let low = l.to_lowercase();
        low.contains("resource") || low.contains("library") || low.contains("variables")
    })
}

fn to_pipe_statement(statement: &str) -> String {
    match parse_import_line(statement) {
        Some((kind, path)) => {
            let kind_title = match kind.as_str() {
                "resource" => "Resource",
                "library" => "Library",
                "variables" => "Variables",
                _ => "Resource",
            };
            format!("| {kind_title} | {path} |")
        }
        None => statement.to_string(),
    }
}

/// Insert `statement` into `*** Settings ***` if missing. Creates the section
/// when absent. Appends after the last Settings import, preserving the file's
/// pipe vs space style.
pub fn ensure_import(content: &str, statement: &str) -> String {
    let stmt_path = stmt_path_of(statement);
    if !stmt_path.is_empty() && has_import(content, &stmt_path) {
        return content.to_string();
    }
    // Match the file's own style: piped files get `| Kind | path |`.
    let stmt = if is_piped_imports(content) {
        to_pipe_statement(statement)
    } else {
        statement.to_string()
    };
    let lines: Vec<&str> = content.lines().collect();
    let settings_idx = lines.iter().position(|l| is_settings_header(l));
    let Some(s_idx) = settings_idx else {
        // No Settings section at all: prepend one (keep original body intact).
        if content.is_empty() {
            return format!("*** Settings ***\n{stmt}\n");
        }
        return format!("*** Settings ***\n{stmt}\n\n{content}");
    };
    // End of the Settings section = next `***` header or EOF.
    let mut end_idx = lines.len();
    for (i, l) in lines.iter().enumerate().skip(s_idx + 1) {
        if l.trim().starts_with("***") || is_settings_header(l) {
            end_idx = i;
            break;
        }
    }
    // Last import inside Settings (so the new one groups with its peers).
    let mut last_import: Option<usize> = None;
    for (i, l) in lines.iter().enumerate().skip(s_idx + 1).take(end_idx.saturating_sub(s_idx + 1)) {
        if parse_import_line(l).is_some() {
            last_import = Some(i);
        }
    }
    let mut out: Vec<String> = Vec::with_capacity(lines.len() + 1);
    if let Some(li) = last_import {
        for (i, l) in lines.iter().enumerate() {
            out.push(l.to_string());
            if i == li {
                out.push(stmt.clone());
            }
        }
    } else {
        // Settings exists but holds no imports: insert directly after header.
        for (i, l) in lines.iter().enumerate() {
            out.push(l.to_string());
            if i == s_idx {
                out.push(stmt.clone());
            }
        }
    }
    let mut joined = out.join("\n");
    if content.ends_with('\n') && !joined.ends_with('\n') {
        joined.push('\n');
    }
    joined
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resource_for_resource_files() {
        assert!(matches!(
            import_kind_for_source("POM/Keywords/UI/Pages/Shared/Login.resource", None),
            ImportKind::Resource
        ));
        // Endpoints hold variables but import as Resource.
        assert!(matches!(
            import_kind_for_source("Resources/Variables/Endpoints/Shared/Region_And_Cities.resource", None),
            ImportKind::Resource
        ));
    }

    #[test]
    fn py_vars_vs_lib() {
        assert!(matches!(
            import_kind_for_source("POM/Locators/Shared/Login.py", Some("LOGIN_X = \"//a\"")),
            ImportKind::Variables
        ));
        assert!(matches!(
            import_kind_for_source(
                "Libraries/Keywords/DateFormatter.py",
                Some("@library(scope=\"GLOBAL\")\n@keyword(\"Convert Date Format\")")
            ),
            ImportKind::Library
        ));
        assert!(matches!(import_kind_for_source("Browser", None), ImportKind::Library));
    }

    #[test]
    fn root_import_and_ensure() {
        assert_eq!(
            to_root_import("/proj", "/proj/POM/Keywords/UI/Modules/Login.resource"),
            "POM/Keywords/UI/Modules/Login.resource"
        );
        let src = "*** Settings ***\nResource    POM/Keywords/UI/Pages/Shared/Login.resource\n\n*** Keywords ***\n";
        let out = ensure_import(src, "Resource    POM/Keywords/UI/Pages/Login/Training_Provider.resource");
        assert!(out.contains("Training_Provider.resource"));
        // Dedup: second call is a no-op.
        assert_eq!(ensure_import(&out, "Resource    POM/Keywords/UI/Pages/Login/Training_Provider.resource"), out);
    }

    #[test]
    fn has_import_ignores_kind_and_slashes() {
        let src = "*** Settings ***\nLibrary     POM/Locators/Shared/Login.py\n";
        assert!(has_import(src, "POM/Locators/Shared/Login.py"));
        assert!(has_import(src, "POM\\Locators\\Shared\\Login.py"));
        assert!(!has_import(src, "POM/Keywords/UI/Pages/Login.resource"));
    }

    #[test]
    fn has_import_handles_pipe_quotes_and_comments() {
        // Pipe layout must dedupe (previously split_whitespace never matched).
        let piped = "*** Settings ***\n| Resource | POM/A.resource |\n\n*** Keywords ***\n";
        assert!(has_import(piped, "POM/A.resource"));
        assert!(has_import(piped, "POM\\A.resource"));
        assert!(!has_import(piped, "POM/B.resource"));
        // Quoted single-space names stay one path (last-token split broke these).
        let quoted = "*** Settings ***\nResource    \"POM/Quoted Name.resource\"\n";
        assert!(has_import(quoted, "POM/Quoted Name.resource"));
        assert!(has_import(quoted, "\"POM/Quoted Name.resource\""));
        // Trailing comments/args are not the path (last-token split read them).
        let commented = "*** Settings ***\nResource    POM/A.resource    # shared login\n";
        assert!(has_import(commented, "POM/A.resource"));
        assert!(!has_import(commented, "comment"));
        // Case-insensitive kind + backslashes.
        let lower = "*** Settings ***\nresource    POM\\A.resource\n";
        assert!(has_import(lower, "POM/A.resource"));
        // Commented-out import is not an import.
        let disabled = "*** Settings ***\nResource    # POM/A.resource\n";
        assert!(!has_import(disabled, "POM/A.resource"));
    }

    #[test]
    fn ensure_import_matches_pipe_style_and_case() {
        // Piped file keeps pipe style instead of mixing space form.
        let piped = "*** Settings ***\n| Resource | POM/A.resource |\n\n*** Test Cases ***\nT\n    No Operation\n";
        let out = ensure_import(piped, "Resource    POM/B.resource");
        assert!(out.contains("| Resource | POM/B.resource |"), "got:\n{out}");
        assert_eq!(out.matches("POM/B.resource").count(), 1);
        // Dedup across styles: space statement matches existing pipe import.
        assert_eq!(ensure_import(&out, "Resource    POM/B.resource"), out);
        // Lowercase header still counts as Settings.
        let lower = "*** settings ***\nResource    POM/A.resource\n";
        let out2 = ensure_import(lower, "Resource    POM/B.resource");
        assert!(out2.contains("POM/B.resource"));
        assert!(!out2.starts_with("*** Settings ***\n*** Settings ***"));
    }

    #[test]
    fn to_root_import_salvages_anchors_without_marker() {
        // Absolute drag from a checkout without robot.toml still yields POM/...
        assert_eq!(
            to_root_import(".", "/tmp/checkout/POM/Keywords/UI/Modules/Login.resource"),
            "POM/Keywords/UI/Modules/Login.resource"
        );
        assert_eq!(
            to_root_import(".", "C:/work/proj/Libraries/Keywords/Foo.py"),
            "Libraries/Keywords/Foo.py"
        );
        // Root prefix + ./ handling unchanged.
        assert_eq!(to_root_import("/proj/", "/proj/Tests/Smoke.robot"), "Tests/Smoke.robot");
        assert_eq!(to_root_import("/proj", "./POM/A.resource"), "POM/A.resource");
    }
}
