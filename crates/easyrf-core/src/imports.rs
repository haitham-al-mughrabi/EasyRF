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
    if let Some(stripped) = s.strip_prefix(&format!("{root_trimmed}/")) {
        s = stripped.to_string();
    }
    // Drop leading ./ if caller passed a rel path.
    while let Some(stripped) = s.strip_prefix("./") {
        s = stripped.to_string();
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

/// Normalize an import path for comparison (slashes + case on case-insensitive matches).
fn norm_import_path(p: &str) -> String {
    p.trim().replace('\\', "/")
}

/// True when `content` already imports `path` (any of Resource/Library/Variables).
pub fn has_import(content: &str, path: &str) -> bool {
    let want = norm_import_path(path);
    content.lines().any(|line| {
        let t = line.trim();
        if !(t.starts_with("Resource") || t.starts_with("Library") || t.starts_with("Variables")) {
            return false;
        }
        match t.split_whitespace().last() {
            Some(existing) => norm_import_path(existing) == want,
            None => false,
        }
    })
}

/// Insert `statement` into `*** Settings ***` if missing. Creates the section
/// when absent. Keeps it simple: appends after the last Settings import.
pub fn ensure_import(content: &str, statement: &str) -> String {
    let stmt_path = statement.split_whitespace().last().unwrap_or("");
    if has_import(content, stmt_path) {
        return content.to_string();
    }
    if !content.contains("*** Settings ***") {
        return format!("*** Settings ***\n{statement}\n\n{content}");
    }
    let mut out = Vec::new();
    let mut inserted = false;
    let mut in_settings = false;
    let lines: Vec<&str> = content.lines().collect();
    for (i, line) in lines.iter().enumerate() {
        if line.trim().starts_with("***") {
            // Leaving Settings section: flush before the next header.
            if in_settings && !inserted {
                out.push(statement.to_string());
                inserted = true;
            }
            in_settings = line.trim().to_lowercase().contains("setting");
            out.push(line.to_string());
            continue;
        }
        if in_settings {
            let t = line.trim();
            let is_import = t.starts_with("Resource") || t.starts_with("Library") || t.starts_with("Variables");
            let next_is_header = lines.get(i + 1).map(|l| l.trim().starts_with("***")).unwrap_or(true);
            let next_blank_or_end = lines.get(i + 1).map(|l| l.trim().is_empty()).unwrap_or(true);
            out.push(line.to_string());
            if is_import && next_is_header {
                out.push(statement.to_string());
                inserted = true;
            } else if t.is_empty() && next_blank_or_end && !inserted {
                // keep scanning; insertion happens at section end
            }
            continue;
        }
        out.push(line.to_string());
    }
    if !inserted {
        // Settings was last section: append.
        out.push(statement.to_string());
    }
    out.join("\n")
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
}
