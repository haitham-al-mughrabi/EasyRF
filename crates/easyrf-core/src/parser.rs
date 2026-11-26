/// Minimal line-based Robot Framework parser (no Python dependency).
/// Handles `*** Settings ***`, `*** Keywords ***`, continuation lines (`...`).
#[derive(Debug, Clone, PartialEq)]
pub enum ImportKind {
    Resource,
    Library,
    Variables,
}

#[derive(Debug, Clone)]
pub struct Import {
    pub kind: ImportKind,
    pub path: String,
}

#[derive(Debug, Clone)]
pub struct Keyword {
    pub name: String,
    pub doc_type: Option<String>,
}

fn current_section(header: &str) -> Option<&str> {
    let h = header.trim().trim_start_matches('*').trim_end_matches('*').trim().to_lowercase();
    if h.contains("setting") {
        Some("settings")
    } else if h.contains("keyword") {
        Some("keywords")
    } else if h.contains("variable") {
        Some("variables")
    } else if h.contains("test case") {
        Some("tests")
    } else {
        None
    }
}

pub fn parse_imports(content: &str) -> Vec<Import> {
    let mut out = Vec::new();
    let mut section = String::new();
    for raw in content.lines() {
        let line = raw.trim();
        if line.starts_with("***") {
            section = current_section(line).unwrap_or("").to_string();
            continue;
        }
        if section != "settings" || line.is_empty() || line.starts_with('#') {
            continue;
        }
        // Split first token (setting name) from the rest.
        let mut parts = line.split_whitespace();
        let key = parts.next().unwrap_or("").to_lowercase();
        let rest: Vec<&str> = parts.collect();
        if rest.is_empty() {
            continue;
        }
        // Paths may be followed by args (e.g. Library with args); first token is the path.
        let path = rest[0].trim_matches('"').to_string();
        match key.as_str() {
            "resource" => out.push(Import { kind: ImportKind::Resource, path }),
            "library" => out.push(Import { kind: ImportKind::Library, path }),
            "variables" => out.push(Import { kind: ImportKind::Variables, path }),
            _ => {}
        }
    }
    out
}

pub fn parse_keywords(content: &str) -> Vec<Keyword> {
    let mut out = Vec::new();
    let mut section = String::new();
    let mut current: Option<Keyword> = None;
    for raw in content.lines() {
        let line = raw.trim_end();
        if line.trim().starts_with("***") {
            if let Some(k) = current.take() {
                out.push(k);
            }
            section = current_section(line.trim()).unwrap_or("").to_string();
            continue;
        }
        if section != "keywords" {
            continue;
        }
        if line.trim().is_empty() || line.trim_start().starts_with('#') {
            continue;
        }
        // New keyword = non-indented, non-continuation line.
        let is_continuation = line.trim_start().starts_with("...");
        let is_indented = raw.starts_with(' ') || raw.starts_with('\t');
        if !is_continuation && !is_indented {
            if let Some(k) = current.take() {
                out.push(k);
            }
            current = Some(Keyword { name: line.trim().to_string(), doc_type: None });
        } else if let Some(k) = current.as_mut() {
            let t = line.trim().trim_start_matches("...").trim();
            if t.to_lowercase().starts_with("type:") {
                k.doc_type = Some(t.to_string());
            }
        }
    }
    if let Some(k) = current.take() {
        out.push(k);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_sample_module_imports() {
        let src = r#"*** Settings ***
Resource    POM/Keywords/UI/Pages/Shared/Login.resource
Resource    POM/Keywords/UI/Pages/Login/Training_Provider.resource
"#;
        let imports = parse_imports(src);
        assert_eq!(imports.len(), 2);
        assert!(matches!(imports[0].kind, ImportKind::Resource));
    }

    #[test]
    fn parses_keyword_names_and_types() {
        let src = "*** Keywords ***\nLogin As Training Provider\n    [Documentation]\n    ...    Type: [Module-Keyword]\n";
        let kws = parse_keywords(src);
        assert_eq!(kws.len(), 1);
        assert_eq!(kws[0].name, "Login As Training Provider");
        assert!(kws[0].doc_type.as_deref().unwrap_or("").contains("Module"));
    }
}
