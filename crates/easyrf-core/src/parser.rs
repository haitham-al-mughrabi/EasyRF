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
    pub line: usize,
}

#[derive(Debug, Clone, PartialEq)]
pub struct SymDef {
    pub name: String,
    pub line: usize,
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

pub fn parse_keywords(content: &str) -> Vec<Keyword> {    let mut out = Vec::new();
    let mut section = String::new();
    let mut current: Option<Keyword> = None;
    for (idx, raw) in content.lines().enumerate() {
        let lineno = idx + 1;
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
            current = Some(Keyword { name: line.trim().to_string(), doc_type: None, line: lineno });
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

/// Variable definitions from a `*** Variables ***` section (`${X}`, `@{X}`, `&{X}`).
pub fn parse_variables(content: &str) -> Vec<SymDef> {
    let mut out = Vec::new();
    let mut section = String::new();
    for (idx, raw) in content.lines().enumerate() {
        let line = raw.trim();
        if line.starts_with("***") {
            section = current_section(line).unwrap_or("").to_string();
            continue;
        }
        if section != "variables" || line.is_empty() || line.starts_with('#') {
            continue;
        }
        let name = line.split_whitespace().next().unwrap_or("");
        if (name.starts_with("${") || name.starts_with("@{") || name.starts_with("&{")) && name.ends_with('}') {
            out.push(SymDef { name: name.to_string(), line: idx + 1 });
        }
    }
    out
}

#[derive(Debug, Default)]
pub struct PySymbols {
    pub variables: Vec<SymDef>,
    pub keywords: Vec<SymDef>,
}

/// Heuristic Python scan (no interpreter): UPPER_CASE assignments are
/// variables; `@keyword("Name")` decorators (or `def` in a `@library` file)
/// are keywords.
pub fn parse_py_symbols(content: &str) -> PySymbols {
    let mut syms = PySymbols::default();
    let mut pending_keyword: Option<String> = None;
    for (idx, raw) in content.lines().enumerate() {
        let lineno = idx + 1;
        let line = raw.trim();
        // @keyword or @keyword("Explicit Name")
        if let Some(rest) = line.strip_prefix("@keyword") {
            let rest = rest.trim();
            if rest.starts_with('(') {
                let inner = rest.trim_start_matches('(').trim();
                let quote = inner.chars().next().unwrap_or(' ');
                if quote == '"' || quote == '\'' {
                    if let Some(end) = inner[1..].find(quote) {
                        pending_keyword = Some(inner[1..1 + end].to_string());
                        continue;
                    }
                }
            }
            pending_keyword = Some(String::new()); // bare @keyword -> use def name
            continue;
        }
        if let Some(rest) = line.strip_prefix("def ") {
            let fname = rest.split('(').next().unwrap_or("").trim().to_string();
            if let Some(explicit) = pending_keyword.take() {
                if !explicit.is_empty() {
                    syms.keywords.push(SymDef { name: explicit, line: lineno });
                } else if !fname.is_empty() && !fname.starts_with('_') {
                    syms.keywords.push(SymDef { name: fname, line: lineno });
                }
            }
            continue;
        }
        // UPPER_CASE assignment at any indent.
        if let Some((lhs, _)) = line.split_once('=') {
            let lhs = lhs.trim().trim_end_matches(':');
            // skip lambdas assigned to lowercase, comparisons (== handled: split_once('=') on '==' gives lhs ending with '='... guard below)
            if raw.contains("==") {
                continue;
            }
            let name = lhs.split_whitespace().last().unwrap_or("");
            if name.chars().next().map(|c| c.is_ascii_uppercase()).unwrap_or(false)
                && name.chars().all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_')
                && name.len() > 1
            {
                if !syms.variables.iter().any(|v| v.name == name) {
                    syms.variables.push(SymDef { name: name.to_string(), line: lineno });
                }
            }
        }
    }
    syms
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
        assert_eq!(kws[0].line, 2);
        assert!(kws[0].doc_type.as_deref().unwrap_or("").contains("Module"));
    }

    #[test]
    fn parses_variables_section() {
        let src = "*** Variables ***\n${GET_TRAINING_PROVIDER_ENDPOINT}    api/v1/user\n@{FRUITS}    apple\n";
        let vars = parse_variables(src);
        assert_eq!(vars.iter().map(|v| v.name.clone()).collect::<Vec<_>>(), vec!["${GET_TRAINING_PROVIDER_ENDPOINT}", "@{FRUITS}"]);
        assert_eq!(vars[0].line, 2);
    }

    #[test]
    fn parses_py_symbols() {
        let src = "LOGIN_LOGIN_AS_COORDINATOR_DIV = \"\"\"\n//div\n\"\"\"\nSYSTEM_ROLES = {}\n@keyword(\"Convert Date Format\")\ndef convert_date_format():\n    pass\n";
        let syms = parse_py_symbols(src);
        let names = |v: &[SymDef]| v.iter().map(|s| s.name.clone()).collect::<Vec<_>>();
        assert!(names(&syms.variables).contains(&"LOGIN_LOGIN_AS_COORDINATOR_DIV".to_string()));
        assert!(names(&syms.variables).contains(&"SYSTEM_ROLES".to_string()));
        assert!(names(&syms.keywords).contains(&"Convert Date Format".to_string()));
    }
}
