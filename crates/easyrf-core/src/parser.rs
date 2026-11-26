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
    pub line: usize,
}

#[derive(Debug, Clone)]
pub struct Keyword {
    pub name: String,
    pub doc_type: Option<String>,
    pub line: usize,
    pub args: Vec<String>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct SymDef {
    pub name: String,
    pub line: usize,
    /// Default/assigned value text (truncated). Empty when unknown.
    pub value: String,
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
    for (idx, raw) in content.lines().enumerate() {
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
        let line_no = idx + 1;
        match key.as_str() {
            "resource" => out.push(Import { kind: ImportKind::Resource, path, line: line_no }),
            "library" => out.push(Import { kind: ImportKind::Library, path, line: line_no }),
            "variables" => out.push(Import { kind: ImportKind::Variables, path, line: line_no }),
            _ => {}
        }
    }
    out
}

pub fn parse_keywords(content: &str) -> Vec<Keyword> {
    let mut out = Vec::new();
    let mut section = String::new();
    let mut current: Option<Keyword> = None;
    let mut in_args = false;
    for (idx, raw) in content.lines().enumerate() {
        let lineno = idx + 1;
        let line = raw.trim_end();
        if line.trim().starts_with("***") {
            if let Some(k) = current.take() {
                out.push(k);
            }
            section = current_section(line.trim()).unwrap_or("").to_string();
            in_args = false;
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
            current = Some(Keyword { name: line.trim().to_string(), doc_type: None, line: lineno, args: Vec::new() });
            in_args = false;
        } else if let Some(k) = current.as_mut() {
            let t = line.trim().trim_start_matches("...").trim();
            if t.to_lowercase().starts_with("type:") {
                k.doc_type = Some(t.to_string());
                in_args = false;
            } else if t.to_lowercase().starts_with("[arguments]") {
                let rest = t["[arguments]".len()..].trim();
                k.args = rest.split_whitespace().map(|s| s.to_string()).collect();
                in_args = true;
            } else if t.starts_with('[') && t.ends_with(']') {
                in_args = false;
            } else if in_args && is_continuation {
                k.args.extend(t.split_whitespace().map(|s| s.to_string()));
            } else if !is_continuation {
                in_args = false;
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
            let raw_value = line[name.len()..].trim().split_whitespace().collect::<Vec<_>>().join(" ");
            let mut value: String = raw_value.chars().take(120).collect();
            if raw_value.chars().count() > 120 {
                value.push('…');
            }
            out.push(SymDef { name: name.to_string(), line: idx + 1, value });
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
                    syms.keywords.push(SymDef { name: explicit, line: lineno, value: String::new() });
                } else if !fname.is_empty() && !fname.starts_with('_') {
                    syms.keywords.push(SymDef { name: fname, line: lineno, value: String::new() });
                }
            }
            continue;
        }
        // UPPER_CASE assignment at any indent.
        if let Some((lhs, rhs)) = line.split_once('=') {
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
                    let rhs_flat = rhs.trim().split_whitespace().collect::<Vec<_>>().join(" ");
                    let mut value: String = rhs_flat.chars().take(80).collect();
                    if rhs_flat.chars().count() > 80 {
                        value.push('…');
                    }
                    syms.variables.push(SymDef { name: name.to_string(), line: lineno, value });
                }
            }
        }
    }
    syms
}

fn is_header_line(line: &str) -> bool {
    line.trim_start().starts_with("***")
}

/// Line span (start, end-exclusive) of a named block inside a section
/// (`"keywords"` for `*** Keywords ***`, `"tests"` for `*** Test Cases ***`).
pub fn section_block_span(content: &str, section: &str, name: &str) -> Option<(usize, usize)> {
    let lines: Vec<&str> = content.lines().collect();
    let mut in_target = false;
    let mut start: Option<usize> = None;
    for (i, raw) in lines.iter().enumerate() {
        let t = raw.trim();
        if t.starts_with("***") {
            if start.is_some() {
                return Some((start.unwrap(), i));
            }
            in_target = current_section(t).unwrap_or("") == section;
            continue;
        }
        if !in_target {
            continue;
        }
        let indented = raw.starts_with(' ') || raw.starts_with('\t');
        let continuation = t.starts_with("...");
        if !indented && !continuation && !t.is_empty() {
            if start.is_some() {
                return Some((start.unwrap(), i));
            }
            if t.eq_ignore_ascii_case(name) {
                start = Some(i);
            }
        }
    }
    start.map(|s| {
        let mut end = lines.len();
        while end > s + 1 && lines[end - 1].trim().is_empty() {
            end -= 1;
        }
        (s, end)
    })
}

/// Line span of a keyword block.
pub fn keyword_span(content: &str, name: &str) -> Option<(usize, usize)> {
    section_block_span(content, "keywords", name)
}

/// Line span of a test case block.
pub fn test_span(content: &str, name: &str) -> Option<(usize, usize)> {
    section_block_span(content, "tests", name)
}

fn get_span_block(content: &str, span: Option<(usize, usize)>) -> Option<String> {
    span.map(|(s, e)| content.lines().collect::<Vec<_>>()[s..e].join("\n"))
}

/// Raw text of one keyword block, if present.
pub fn get_keyword_block(content: &str, name: &str) -> Option<String> {
    get_span_block(content, keyword_span(content, name))
}

/// Raw text of one test case block, if present.
pub fn get_test_block(content: &str, name: &str) -> Option<String> {
    get_span_block(content, test_span(content, name))
}

/// Insert `block` into a section, replacing `target` when given and found.
/// Creates the section (titled `section_header`, e.g. `*** Keywords ***`) when missing.
pub fn upsert_section_block(
    content: &str,
    target: Option<&str>,
    block: &str,
    section: &str,
    section_header: &str,
) -> String {
    let block = block.trim_matches('\n');
    let mut lines: Vec<String> = content.lines().map(|l| l.to_string()).collect();
    if let Some(name) = target {
        if let Some((s, e)) = section_block_span(content, section, name) {
            lines.splice(s..e, block.lines().map(|l| l.to_string()));
            let mut out = lines.join("\n");
            if content.ends_with('\n') {
                out.push('\n');
            }
            return out;
        }
    }
    // Append inside existing section, else create it.
    let mut section_idx: Option<usize> = None;
    let mut insert_at = lines.len();
    let mut in_target = false;
    for (i, raw) in lines.iter().enumerate() {
        let t = raw.trim();
        if is_header_line(t) {
            if in_target {
                insert_at = i;
                break;
            }
            in_target = current_section(t).unwrap_or("") == section;
            if in_target {
                section_idx = Some(i);
            }
        }
    }
    if section_idx.is_none() {
        if !lines.is_empty() && !lines.last().map(|l| l.trim().is_empty()).unwrap_or(true) {
            lines.push(String::new());
        }
        lines.push(section_header.to_string());
        lines.push(String::new());
        lines.extend(block.lines().map(|l| l.to_string()));
    } else {
        // insert_at points at the next section header or EOF; trim blanks before it.
        while insert_at > 0 && lines[insert_at - 1].trim().is_empty() {
            insert_at -= 1;
        }
        let block_lines: Vec<String> = block.lines().map(|l| l.to_string()).collect();
        let mut splice: Vec<String> = vec![String::new(), String::new()];
        splice.extend(block_lines);
        lines.splice(insert_at..insert_at, splice);
    }
    let mut out = lines.join("\n");
    if content.ends_with('\n') || !content.is_empty() {
        out.push('\n');
    }
    out
}

/// Insert `block` as a new keyword, or replace the block of `target` when given
/// and found. Creates `*** Keywords ***` when missing.
pub fn upsert_keyword(content: &str, target: Option<&str>, block: &str) -> String {
    upsert_section_block(content, target, block, "keywords", "*** Keywords ***")
}

/// Insert `block` as a new test case, or replace `target` when given and found.
/// Creates `*** Test Cases ***` when missing.
pub fn upsert_test(content: &str, target: Option<&str>, block: &str) -> String {
    upsert_section_block(content, target, block, "tests", "*** Test Cases ***")
}

/// Remove a keyword or test-case block by name. Returns (content, removed?).
pub fn remove_section_block(content: &str, section: &str, name: &str) -> (String, bool) {
    let Some((s, e)) = section_block_span(content, section, name) else {
        return (content.to_string(), false);
    };
    let mut lines: Vec<&str> = content.lines().collect();
    // Also swallow immediately preceding blank lines so no gap is left.
    let mut start = s;
    while start > 0 && lines[start - 1].trim().is_empty() {
        start -= 1;
    }
    lines.drain(start..e);
    let mut out = lines.join("\n");
    if content.ends_with('\n') {
        out.push('\n');
    }
    (out, true)
}

#[derive(Debug, Clone, Default)]
pub struct TestCase {
    pub name: String,
    pub line: usize,
    pub doc: String,
    pub tags: Vec<String>,
    pub setup: Option<String>,
    pub teardown: Option<String>,
    pub timeout: Option<String>,
}

/// Test cases from a `*** Test Cases ***` section, with header metadata.
pub fn parse_tests(content: &str) -> Vec<TestCase> {
    let mut out = Vec::new();
    let mut section = String::new();
    let mut current: Option<TestCase> = None;
    let mut in_setting: Option<&str> = None;
    for (idx, raw) in content.lines().enumerate() {
        let lineno = idx + 1;
        let line = raw.trim_end();
        if line.trim().starts_with("***") {
            if let Some(t) = current.take() {
                out.push(t);
            }
            section = current_section(line.trim()).unwrap_or("").to_string();
            in_setting = None;
            continue;
        }
        if section != "tests" {
            continue;
        }
        if line.trim().is_empty() || line.trim_start().starts_with('#') {
            continue;
        }
        let is_continuation = line.trim_start().starts_with("...");
        let is_indented = raw.starts_with(' ') || raw.starts_with('\t');
        if !is_continuation && !is_indented {
            if let Some(t) = current.take() {
                out.push(t);
            }
            current = Some(TestCase { name: line.trim().to_string(), line: lineno, ..Default::default() });
            in_setting = None;
            continue;
        }
        let Some(t) = current.as_mut() else { continue };
        let body = line.trim().trim_start_matches("...").trim();
        if !is_continuation {
            let low = body.to_lowercase();
            if low.starts_with("[documentation]") {
                t.doc = body["[documentation]".len()..].trim().to_string();
                in_setting = Some("doc");
            } else if low.starts_with("[tags]") {
                t.tags = body["[tags]".len()..].split_whitespace().map(|x| x.to_string()).collect();
                in_setting = None;
            } else if low.starts_with("[setup]") {
                t.setup = Some(body["[setup]".len()..].trim().to_string());
                in_setting = None;
            } else if low.starts_with("[teardown]") {
                t.teardown = Some(body["[teardown]".len()..].trim().to_string());
                in_setting = None;
            } else if low.starts_with("[timeout]") {
                t.timeout = Some(body["[timeout]".len()..].trim().to_string());
                in_setting = None;
            } else if low.starts_with('[') && body.ends_with(']') {
                in_setting = None;
            } else {
                in_setting = None;
            }
        } else if in_setting == Some("doc") {
            if !t.doc.is_empty() {
                t.doc.push('\n');
            }
            t.doc.push_str(body);
        }
    }
    if let Some(t) = current.take() {
        out.push(t);
    }
    out
}

/// `${X}` / `@{X}` / `&{X}` / `%{X}` tokens in free text.
pub fn extract_var_tokens(text: &str) -> Vec<String> {
    let mut out = Vec::new();
    let chars: Vec<char> = text.chars().collect();
    let mut i = 0;
    while i < chars.len() {
        let c = chars[i];
        if (c == '$' || c == '@' || c == '&' || c == '%')
            && i + 1 < chars.len()
            && chars[i + 1] == '{'
        {
            if let Some(rel) = chars[i..].iter().position(|&x| x == '}') {
                let tok: String = chars[i..i + rel + 1].iter().collect();
                if !out.contains(&tok) {
                    out.push(tok);
                }
                i += rel + 1;
                continue;
            }
        }
        i += 1;
    }
    out
}

fn bounded_contains(hay_lower: &str, needle_lower: &str) -> bool {
    if needle_lower.is_empty() {
        return false;
    }
    bounded_contains_chars(&hay_lower.chars().collect::<Vec<_>>(), &needle_lower.chars().collect::<Vec<_>>())
}

fn bounded_contains_chars(h: &[char], n: &[char]) -> bool {
    count_occurrences_chars(h, n, 1) > 0
}

/// Whole-token occurrences of `needle` in pre-lowered `hay`, stopping
/// early once `cap` is reached.
pub fn count_occurrences_chars(hay: &[char], needle: &[char], cap: usize) -> usize {
    if needle.is_empty() || needle.len() > hay.len() || cap == 0 {
        return 0;
    }
    let is_word = |c: char| c.is_alphanumeric() || c == '_';
    let mut count = 0;
    let mut i = 0;
    while i + needle.len() <= hay.len() {
        if hay[i..i + needle.len()] == needle[..] {
            let before = if i == 0 { None } else { Some(hay[i - 1]) };
            let after = hay.get(i + needle.len()).copied();
            if before.map(|c| !is_word(c)).unwrap_or(true) && after.map(|c| !is_word(c)).unwrap_or(true) {
                count += 1;
                if count >= cap {
                    return count;
                }
                i += needle.len();
                continue;
            }
        }
        i += 1;
    }
    count
}

/// Keyword names (case-insensitive, word-bounded) referenced in a body.
pub fn find_used_keywords<'a>(body: &str, known: &'a [String]) -> Vec<&'a String> {
    let low = body.to_lowercase();
    known
        .iter()
        .filter(|k| bounded_contains(&low, &k.to_lowercase()))
        .collect()
}

/// Count of whole-token, case-insensitive occurrences of `needle` in `hay`.
pub fn count_occurrences(hay: &str, needle: &str) -> usize {
    if needle.trim().is_empty() {
        return 0;
    }
    let low: Vec<char> = hay.to_lowercase().chars().collect();
    let n: Vec<char> = needle.to_lowercase().chars().collect();
    count_occurrences_chars(&low, &n, usize::MAX)
}

/// True when a single file line mentions `name` as a whole token
/// (case-insensitive): start-of-call, assignment target, or argument.
pub fn line_mentions_keyword(line: &str, name: &str) -> bool {
    if name.trim().is_empty() {
        return false;
    }
    bounded_contains(&line.to_lowercase(), &name.to_lowercase())
}

/// Replace whole-token, case-insensitive occurrences of `old` with `new`.
/// Returns the rewritten text plus the number of replacements.
pub fn rename_keyword_occurrences(content: &str, old: &str, new: &str) -> (String, usize) {
    if old.trim().is_empty() || new.trim().is_empty() {
        return (content.to_string(), 0);
    }
    let is_word = |c: char| c.is_alphanumeric() || c == '_';
    let mut out = String::with_capacity(content.len());
    let mut count = 0;
    for line in content.split_inclusive('\n') {
        let low: Vec<char> = line.to_lowercase().chars().collect();
        let needle: Vec<char> = old.to_lowercase().chars().collect();
        let orig: Vec<char> = line.chars().collect();
        let mut i = 0;
        let mut replaced = String::new();
        while i + needle.len() <= low.len() {
            if low[i..i + needle.len()] == needle[..] {
                let before = if i == 0 { None } else { Some(low[i - 1]) };
                let after = low.get(i + needle.len()).copied();
                if before.map(|c| !is_word(c)).unwrap_or(true)
                    && after.map(|c| !is_word(c)).unwrap_or(true)
                {
                    replaced.extend(new.chars());
                    count += 1;
                    i += needle.len();
                    continue;
                }
            }
            replaced.push(orig[i]);
            i += 1;
        }
        // Tail the loop condition skipped (shorter than the needle).
        while i < orig.len() {
            replaced.push(orig[i]);
            i += 1;
        }
        out.push_str(&replaced);
    }
    (out, count)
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
        assert_eq!(imports[0].line, 2);
        assert_eq!(imports[1].line, 3);
        assert!(matches!(imports[0].kind, ImportKind::Resource));
    }

    #[test]
    fn parses_keyword_names_types_and_args() {
        let src = "*** Keywords ***\nLogin As Training Provider\n    [Documentation]\n    ...    Type: [Module-Keyword]\n    [Arguments]    ${creds}    ${otp}=7777\nDo Something\n";
        let kws = parse_keywords(src);
        assert_eq!(kws.len(), 2);
        assert_eq!(kws[0].name, "Login As Training Provider");
        assert_eq!(kws[0].line, 2);
        assert!(kws[0].doc_type.as_deref().unwrap_or("").contains("Module"));
        assert_eq!(kws[0].args, vec!["${creds}", "${otp}=7777"]);
        assert!(kws[1].args.is_empty());
    }

    #[test]
    fn parses_variables_section() {
        let src = "*** Variables ***\n${GET_TRAINING_PROVIDER_ENDPOINT}    api/v1/user\n@{FRUITS}    apple\n";
        let vars = parse_variables(src);
        assert_eq!(vars.iter().map(|v| v.name.clone()).collect::<Vec<_>>(), vec!["${GET_TRAINING_PROVIDER_ENDPOINT}", "@{FRUITS}"]);
        assert_eq!(vars[0].line, 2);
        assert_eq!(vars[0].value, "api/v1/user");
    }

    #[test]
    fn parses_py_symbols() {
        let src = "LOGIN_LOGIN_AS_COORDINATOR_DIV = \"\"\"\n//div\n\"\"\"\nSYSTEM_ROLES = {}\n@keyword(\"Convert Date Format\")\ndef convert_date_format():\n    pass\n";
        let syms = parse_py_symbols(src);
        let names = |v: &[SymDef]| v.iter().map(|s| s.name.clone()).collect::<Vec<_>>();
        assert!(names(&syms.variables).contains(&"LOGIN_LOGIN_AS_COORDINATOR_DIV".to_string()));
        assert!(names(&syms.variables).contains(&"SYSTEM_ROLES".to_string()));
        assert!(names(&syms.keywords).contains(&"Convert Date Format".to_string()));
        let sys = syms.variables.iter().find(|s| s.name == "SYSTEM_ROLES").unwrap();
        assert!(sys.value.starts_with('{'), "got: {}", sys.value);
    }

    #[test]
    fn upsert_replaces_and_appends() {
        let src = "*** Settings ***\nResource    X.resource\n\n*** Keywords ***\nAlpha\n    Log    a\n\nBeta\n    Log    b\n";
        let replaced = upsert_keyword(src, Some("Alpha"), "Alpha\n    [Arguments]    ${x}\n    Log    ${x}\n");
        assert!(replaced.contains("[Arguments]    ${x}"));
        assert!(replaced.contains("Beta\n    Log    b"));
        assert_eq!(parse_keywords(&replaced).len(), 2);
        let appended = upsert_keyword(src, None, "Gamma\n    Log    g\n");
        let names: Vec<String> = parse_keywords(&appended).iter().map(|k| k.name.clone()).collect();
        assert_eq!(names, vec!["Alpha", "Beta", "Gamma"]);
        // missing target falls back to append
        let fb = upsert_keyword(src, Some("Nope"), "Delta\n    Log    d\n");
        assert!(parse_keywords(&fb).iter().any(|k| k.name == "Delta"));
        // creates section when missing
        let created = upsert_keyword("*** Settings ***\n", None, "Solo\n    Log    s\n");
        assert!(created.contains("*** Keywords ***"));
        assert!(get_keyword_block(&created, "Solo").unwrap().contains("Log    s"));
    }

    #[test]
    fn parses_tests_and_upserts_them() {
        let src = "*** Test Cases ***\nSmoke Login\n    [Documentation]    quick smoke\n    [Tags]    smoke    fast\n    [Timeout]    5m\n    [Setup]    Open App\n    Login As User\n        ...    user=bob\n    [Teardown]    Close App\n\nSecond\n    No Operation\n";
        let tests = parse_tests(src);
        assert_eq!(tests.len(), 2);
        assert_eq!(tests[0].name, "Smoke Login");
        assert_eq!(tests[0].tags, vec!["smoke", "fast"]);
        assert_eq!(tests[0].timeout.as_deref(), Some("5m"));
        assert_eq!(tests[0].setup.as_deref(), Some("Open App"));
        assert_eq!(tests[0].teardown.as_deref(), Some("Close App"));
        let upd = upsert_test(src, Some("Second"), "Second\n    [Tags]    reg\n    Do Thing\n");
        assert!(upd.contains("[Tags]    reg") && upd.contains("Do Thing"));
        assert_eq!(parse_tests(&upd).len(), 2);
        let app = upsert_test("*** Settings ***\n", None, " Brand New\n    Log    hi\n".trim_start_matches(' '));
        assert!(app.contains("*** Test Cases ***"));
        assert_eq!(parse_tests(&app).len(), 1);
    }

    #[test]
    fn finds_used_keywords_and_vars() {
        let known = vec!["Generic Click Element".to_string(), "Log".to_string()];
        let body = "    Generic Click Element\n    ...    element_locator=${LOGIN_DIV}\n    Log    done ${LOGIN_DIV}\n";
        let used = find_used_keywords(body, &known);
        assert_eq!(used.len(), 2);
        // word-bounded: "Log" must not match inside "Login"
        let known2 = vec!["Log".to_string()];
        assert!(find_used_keywords("    Login As Training Provider\n", &known2).is_empty());
        assert!(line_mentions_keyword("    Generic Click Element    ${X}", "Generic Click Element"));
        assert!(line_mentions_keyword("    ${r}    Convert Date Format    ${d}", "Convert Date Format"));
        assert!(!line_mentions_keyword("    Login As Training Provider", "Log"));
        let toks = extract_var_tokens(body);
        assert!(toks.contains(&"${LOGIN_DIV}".to_string()));
    }

    #[test]
    fn rename_replaces_whole_tokens_only() {
        let src = "*** Keywords ***\nLogin\n    Log    hi\n    Login As User\n    [Documentation]    login helper\n";
        let (out, n) = rename_keyword_occurrences(src, "Login", "Sign In");
        // header + standalone use + doc word; "Login As User" is a real
        // whole-token occurrence, so its head is renamed too.
        assert_eq!(n, 3, "got:\n{out}");
        assert!(out.contains("\nSign In\n"));
        assert!(out.contains("    Sign In As User\n"));
        assert!(!out.contains("Login As User"));  // case-insensitive: lowercase doc hit too
        // No partial-word damage: "Catalog" must survive a rename of "Log".
        let (out2, n2) = rename_keyword_occurrences("    Log    x\n    Catalog    y\n", "Log", "Record");
        assert_eq!(n2, 1);
        assert!(out2.contains("    Catalog    y\n"));
        // no-op guards
        assert_eq!(rename_keyword_occurrences(src, "", "X").1, 0);
        assert_eq!(rename_keyword_occurrences(src, "Login", "  ").1, 0);
    }

    #[test]
    fn remove_section_block_drops_whole_blocks() {
        let src = "*** Keywords ***\nKeep\n    No Operation\n\nDrop Me\n    Log    x\n\nAfter\n    No Operation\n";
        let (out, removed) = remove_section_block(src, "keywords", "Drop Me");
        assert!(removed);
        assert!(!out.contains("Drop Me"));
        assert!(out.contains("Keep") && out.contains("After"));
        assert!(!out.contains("\n\n\n"), "no blank pileup: {out:?}");
        let (same, removed2) = remove_section_block(src, "keywords", "Missing");
        assert!(!removed2);
        assert_eq!(same, src);
        let t = "*** Test Cases ***\nT1\n    No Operation\n\nT2\n    Log    y\n";
        let (tout, tremoved) = remove_section_block(t, "tests", "T1");
        assert!(tremoved && !tout.contains("T1\n"));
        assert!(tout.contains("T2"));
    }
    #[test]
    fn count_occurrences_counts_whole_tokens() {
        assert_eq!(count_occurrences("    Login    x\n    Login As User\n", "Login"), 2);
        assert_eq!(count_occurrences("    Catalog    x\n", "Log"), 0);
        assert_eq!(count_occurrences("${VAR} and ${VAR} again", "${VAR}"), 2);
        assert_eq!(count_occurrences("anything", ""), 0);
    }
}
