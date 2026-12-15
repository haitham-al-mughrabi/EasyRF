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
    pub doc: String,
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
    } else if h.contains("task") {
        // `*** Tasks ***` / `*** Task ***`: tasks run like tests everywhere.
        Some("tests")
    } else {
        None
    }
}

/// Normalize one RF row for the space-format parsers below: pipe-separated
/// rows (`| a | b |`, `\|` escapes a literal pipe) become space-separated.
/// Indentation is preserved — both the line's own leading whitespace *and*
/// intra-pipe indentation (2+ spaces or a tab right after the opening `|`,
/// so `| Greeter |` stays a col-0 definition while `|    Log    | hi |`
/// stays an indented body row). Non-pipe lines pass through unchanged.
fn normalize_row(line: &str) -> String {
    let trimmed_end = line.trim_end();
    let stripped = trimmed_end.trim_start();
    if !stripped.starts_with('|') {
        return line.to_string();
    }
    let mut raw_cells: Vec<String> = Vec::new();
    let mut cur = String::new();
    let mut chars = stripped[1..].chars().peekable();
    while let Some(c) = chars.next() {
        if c == '\\' && chars.peek() == Some(&'|') {
            cur.push('|');
            chars.next();
        } else if c == '|' {
            raw_cells.push(std::mem::take(&mut cur));
        } else {
            cur.push(c);
        }
    }
    raw_cells.push(cur);
    // Drop the empty edge cells produced by leading/trailing pipes.
    while raw_cells.first().map(|c| c.trim().is_empty()).unwrap_or(false) {
        raw_cells.remove(0);
    }
    while raw_cells.last().map(|c| c.trim().is_empty()).unwrap_or(false) {
        raw_cells.pop();
    }
    if raw_cells.iter().all(|c| c.trim().is_empty()) {
        return String::new();
    }
    // The first cell's own leading whitespace (beyond single-space padding)
    // marks an indented row; an empty first cell means the same.
    let outer: String = line.chars().take_while(|c| *c == ' ' || *c == '\t').collect();
    let mut indent = outer;
    let first_raw = &raw_cells[0];
    let pad = first_raw.len() - first_raw.trim_start().len();
    if first_raw.trim().is_empty() || first_raw.starts_with('\t') || pad >= 2 {
        indent.push_str("    ");
    }
    let cells: Vec<String> = raw_cells
        .into_iter()
        .map(|c| c.trim().to_string())
        .filter(|c| !c.is_empty())
        .collect();
    format!("{}{}", indent, cells.join("    "))
}

/// Split an (already normalized, space-format) row into cells on tabs or
/// runs of 2+ spaces. Single spaces stay inside cells (names, docs,
/// multi-word defaults). Leading indentation is skipped.
fn split_cells(row: &str) -> Vec<String> {
    let mut cells: Vec<String> = Vec::new();
    let mut cur = String::new();
    let mut chars = row.trim_start().chars().peekable();
    let mut pending_space = false;
    while let Some(c) = chars.next() {
        if c == '\t' {
            cells.push(cur.trim().to_string());
            cur = String::new();
            pending_space = false;
        } else if c == ' ' {
            if pending_space {
                // second+ consecutive space: separator
                cells.push(cur.trim().to_string());
                cur = String::new();
                // swallow the rest of the run
                while chars.peek() == Some(&' ') || chars.peek() == Some(&'\t') {
                    chars.next();
                }
                pending_space = false;
            } else {
                pending_space = true;
                cur.push(c);
            }
        } else {
            // a non-space char: flush a pending single space into the cell
            pending_space = false;
            cur.push(c);
        }
    }
    cells.push(cur.trim().to_string());
    cells.into_iter().filter(|c| !c.is_empty()).collect()
}

pub fn parse_imports(content: &str) -> Vec<Import> {
    let mut out = Vec::new();
    let mut section = String::new();
    for (idx, raw) in content.lines().enumerate() {
        let norm = normalize_row(raw);
        let line = norm.trim();
        if line.starts_with("***") {
            section = current_section(line).unwrap_or("").to_string();
            continue;
        }
        if section != "settings" || line.is_empty() || line.starts_with('#') {
            continue;
        }
        // Split into cells first (pipe- and space-separated alike), so paths
        // containing single spaces stay intact and `...` continuations align.
        let cells = split_cells(line);
        let key = cells.first().map(|s| s.to_lowercase()).unwrap_or_default();
        if key == "..." {
            continue;
        }
        let path = cells.get(1).map(|s| s.trim_matches('"').to_string()).unwrap_or_default();
        // Paths may be followed by args (e.g. Library with args); cells[1] is the path.
        // A `#` comment where the path should be means the import is commented out.
        if path.is_empty() || path.starts_with('#') {
            continue;
        }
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
    let mut in_doc = false;
    for (idx, raw) in content.lines().enumerate() {
        let lineno = idx + 1;
        // Normalize pipe-separated rows (`| a | b |`) to space format so the
        // parser below handles both layouts identically.
        let nline = normalize_row(raw);
        let line: &str = nline.trim_end();
        if line.trim().starts_with("***") {
            if let Some(k) = current.take() {
                out.push(k);
            }
            section = current_section(line.trim()).unwrap_or("").to_string();
            in_args = false;
            in_doc = false;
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
        let is_indented = line.starts_with(' ') || line.starts_with('\t');
        if !is_continuation && !is_indented {
            if let Some(k) = current.take() {
                out.push(k);
            }
            current = Some(Keyword { name: line.trim().to_string(), doc_type: None, line: lineno, args: Vec::new(), doc: String::new() });
            in_args = false;
            in_doc = false;
        } else if let Some(k) = current.as_mut() {
            let t = line.trim().trim_start_matches("...").trim();
            let low = t.to_lowercase();
            // Structured [Documentation] fields (Name:/Module:/Type:/
            // Description:) are common in project templates. Type becomes
            // `doc_type` (cleaned for display), Description becomes the doc
            // body, and Name/Module are redundant with the outline title so
            // they are skipped.
            if low.starts_with("type:") {
                let value = t[5..].trim();
                let clean = clean_doc_type_value(value);
                if !clean.is_empty() {
                    k.doc_type = Some(clean);
                }
                in_args = false;
                in_doc = false;
            } else if low.starts_with("name:") || low.starts_with("module:") {
                in_args = false;
                in_doc = true;
            } else if low.starts_with("description:") {
                let value = t["description:".len()..].trim();
                push_doc_text(k, value);
                in_args = false;
                in_doc = true;
            } else if low.starts_with("[documentation]") {
                let rest = t["[documentation]".len()..].trim();
                let rest_low = rest.to_lowercase();
                if rest_low.starts_with("type:") {
                    let value = rest["type:".len()..].trim();
                    let clean = clean_doc_type_value(value);
                    if !clean.is_empty() {
                        k.doc_type = Some(clean);
                    }
                    in_args = false;
                    in_doc = false;
                } else if rest_low.starts_with("name:") || rest_low.starts_with("module:") {
                    in_args = false;
                    in_doc = true;
                } else if rest_low.starts_with("description:") {
                    let value = rest["description:".len()..].trim();
                    k.doc = value.chars().take(300).collect();
                    in_args = false;
                    in_doc = true;
                } else {
                    k.doc = rest.chars().take(300).collect();
                    in_args = false;
                    in_doc = true;
                }
            } else if t.to_lowercase().starts_with("[arguments]") {
                let rest = t["[arguments]".len()..].trim();
                // Cell-aware split: multi-word defaults and pipe rows stay intact;
                // a trailing `#` comment is not an argument.
                k.args = split_cells(rest)
                    .into_iter()
                    .take_while(|c| !c.starts_with('#'))
                    .filter(|c| !c.is_empty())
                    .collect();
                in_args = true;
            } else if t.starts_with('[') && t.ends_with(']') {
                in_args = false;
                in_doc = false;
            } else if in_args && is_continuation {
                k.args.extend(
                    split_cells(t)
                        .into_iter()
                        .take_while(|c| !c.starts_with('#'))
                        .filter(|c| !c.is_empty()),
                );
            } else if in_doc && is_continuation {
                let clow = t.to_lowercase();
                if clow.starts_with("type:") {
                    let value = t[5..].trim();
                    let clean = clean_doc_type_value(value);
                    if !clean.is_empty() {
                        k.doc_type = Some(clean);
                    }
                    in_args = false;
                    in_doc = false;
                } else if clow.starts_with("name:") || clow.starts_with("module:") {
                    in_args = false;
                } else if clow.starts_with("description:") {
                    let value = t["description:".len()..].trim();
                    push_doc_text(k, value);
                    in_args = false;
                    in_doc = true;
                    if k.doc.len() > 300 {
                        in_doc = false;
                    }
                } else {
                    push_doc_text(k, t);
                    if k.doc.len() > 300 {
                        in_doc = false;
                    }
                }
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

/// Strip surrounding `[]`/`()` from a `Type:` value for display.
fn clean_doc_type_value(raw: &str) -> String {
    let mut s = raw.trim();
    if s.len() >= 2
        && ((s.starts_with('[') && s.ends_with(']')) || (s.starts_with('(') && s.ends_with(')')))
    {
        s = s[1..s.len() - 1].trim();
    }
    s.chars().take(80).collect()
}

fn push_doc_text(k: &mut Keyword, text: &str) {
    let t = text.trim();
    if t.is_empty() {
        return;
    }
    if !k.doc.is_empty() {
        k.doc.push(' ');
    }
    k.doc.push_str(t);
    if k.doc.len() > 300 {
        k.doc = format!("{}…", k.doc.chars().take(300).collect::<String>());
    }
}

/// Variable definitions from a `*** Variables ***` section
/// (`${X}` / `@{X}` / `&{X}` / `%{X}`), in space- or pipe-separated rows.
pub fn parse_variables(content: &str) -> Vec<SymDef> {
    let mut out = Vec::new();
    let mut section = String::new();
    for (idx, raw) in content.lines().enumerate() {
        let nline = normalize_row(raw);
        let line = nline.trim();
        if line.starts_with("***") {
            section = current_section(line).unwrap_or("").to_string();
            continue;
        }
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        // RF 7 inline variables live in test/keyword bodies, not in a
        // section of their own: `VAR    ${x}    value    scope=LOCAL`.
        // Single-line form only; `...` continuations are rare and skipped.
        if section == "tests" || section == "keywords" {
            let cells = split_cells(line);
            if cells.first().map(|c| c.eq_ignore_ascii_case("VAR")).unwrap_or(false) {
                if let Some(name) = cells.get(1) {
                    if (name.starts_with("${") || name.starts_with("@{") || name.starts_with("&{") || name.starts_with("%{"))
                        && name.ends_with('}')
                    {
                        let raw_value: String = cells
                            .iter()
                            .skip(2)
                            .take_while(|c| !c.starts_with('#'))
                            .filter(|c| !c.is_empty() && *c != "=" && !c.to_lowercase().starts_with("scope="))
                            .cloned()
                            .collect::<Vec<_>>()
                            .join(" ");
                        let mut value: String = raw_value.chars().take(120).collect();
                        if raw_value.chars().count() > 120 {
                            value.push('…');
                        }
                        out.push(SymDef { name: name.to_string(), line: idx + 1, value });
                        continue;
                    }
                }
            }
            continue;
        }
        if section != "variables" {
            continue;
        }
        let cells = split_cells(line);
        let name = cells.first().map(|s| s.as_str()).unwrap_or("");
        if (name.starts_with("${") || name.starts_with("@{") || name.starts_with("&{") || name.starts_with("%{"))
            && name.ends_with('}')
        {
            let raw_value: String = cells
                .iter()
                .skip(1)
                .take_while(|c| !c.starts_with('#'))
                .filter(|c| !c.is_empty())
                .cloned()
                .collect::<Vec<_>>()
                .join(" ");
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
    pub keywords: Vec<PyKeyword>,
}

/// A Python keyword with its call signature and docstring.
#[derive(Debug, Clone, PartialEq)]
pub struct PyKeyword {
    pub name: String,
    pub line: usize,
    pub args: Vec<String>,
    pub doc: String,
}

/// Split a `def` parameter list into argument names, dropping `self`,
/// type annotations and defaults (`timeout: int = 30` -> `timeout`).
fn py_sig_args(params: &str) -> Vec<String> {
    params
        .split(',')
        .filter_map(|p| {
            let p = p.trim().trim_start_matches('*');
            if p.is_empty() || p == "/" {
                return None;
            }
            let name = p.split(':').next().unwrap_or("").trim();
            let name = name.split('=').next().unwrap_or("").trim();
            let name = name.trim_end_matches(',');
            if name.is_empty() || name == "self" || name == "cls" {
                return None;
            }
            if name.starts_with('*') || name.chars().all(|c| c == '*') {
                return None;
            }
            Some(name.to_string())
        })
        .collect()
}

/// Heuristic Python scan (no interpreter): UPPER_CASE assignments are
/// variables; `@keyword("Name")` decorators (or `def` in a `@library` file)
/// are keywords, with signature args and the leading docstring captured.
pub fn parse_py_symbols(content: &str) -> PySymbols {
    let lines: Vec<&str> = content.lines().collect();
    let mut syms = PySymbols::default();
    let mut pending_keyword: Option<String> = None;
    let mut i = 0;
    while i < lines.len() {
        let lineno = i + 1;
        let line = lines[i].trim();
        // @keyword or @keyword("Explicit Name")
        if let Some(rest) = line.strip_prefix("@keyword") {
            let rest = rest.trim();
            if rest.starts_with('(') {
                let inner = rest.trim_start_matches('(').trim();
                let quote = inner.chars().next().unwrap_or(' ');
                if quote == '"' || quote == '\'' {
                    if let Some(end) = inner[1..].find(quote) {
                        pending_keyword = Some(inner[1..1 + end].to_string());
                        i += 1;
                        continue;
                    }
                }
            }
            pending_keyword = Some(String::new()); // bare @keyword -> use def name
            i += 1;
            continue;
        }
        if let Some(rest) = line.strip_prefix("def ") {
            let fname = rest.split('(').next().unwrap_or("").trim().to_string();
            let args = rest
                .find('(')
                .and_then(|s| rest.rfind(')').map(|e| py_sig_args(&rest[s + 1..e])))
                .unwrap_or_default();
            if let Some(explicit) = pending_keyword.take() {
                let name = if !explicit.is_empty() { explicit } else { fname.clone() };
                if !name.is_empty() && !fname.starts_with('_') {
                    // Leading docstring: first triple-quoted string after the def.
                    let mut doc = String::new();
                    let mut j = i + 1;
                    while j < lines.len() && lines[j].trim().is_empty() {
                        j += 1;
                    }
                    if j < lines.len() {
                        let ds = lines[j].trim();
                        for q in ["\"\"\"", "'''"] {
                            if let Some(after) = ds.strip_prefix(q) {
                                if let Some(end) = after.find(q) {
                                    doc = after[..end].trim().to_string();
                                } else {
                                    // Multi-line docstring.
                                    let mut acc = vec![after];
                                    j += 1;
                                    while j < lines.len() {
                                        let l = lines[j];
                                        if let Some(end) = l.find(q) {
                                            acc.push(&l[..end]);
                                            break;
                                        }
                                        acc.push(l);
                                        j += 1;
                                    }
                                    doc = acc.join("\n").trim().to_string();
                                }
                                break;
                            }
                        }
                    }
                    if doc.len() > 300 {
                        doc = format!("{}…", doc.chars().take(300).collect::<String>());
                    }
                    syms.keywords.push(PyKeyword { name, line: lineno, args, doc });
                }
            }
            i += 1;
            continue;
        }
        // UPPER_CASE assignment at any indent.
        if let Some((lhs, rhs)) = line.split_once('=') {
            let lhs = lhs.trim().trim_end_matches(':');
            // skip lambdas assigned to lowercase, comparisons (== handled: split_once('=') on '==' gives lhs ending with '='... guard below)
            if lines[i].contains("==") {
                i += 1;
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
        i += 1;
    }
    syms
}

fn is_header_line(line: &str) -> bool {
    line.trim_start().starts_with("***")
}

/// Line span (start, end-exclusive) of a named block inside a section
/// (`"keywords"` for `*** Keywords ***`, `"tests"` for `*** Test Cases ***`,
/// which also covers `*** Tasks ***`). Handles pipe-separated rows.
pub fn section_block_span(content: &str, section: &str, name: &str) -> Option<(usize, usize)> {
    let lines: Vec<&str> = content.lines().collect();
    let mut in_target = false;
    let mut start: Option<usize> = None;
    for (i, raw) in lines.iter().enumerate() {
        let norm = normalize_row(raw);
        let t = norm.trim();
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
        let indented = norm.starts_with(' ') || norm.starts_with('\t');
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

/// Test cases from a `*** Test Cases ***` (or `*** Tasks ***`) section,
/// with header metadata. Handles space- and pipe-separated rows.
pub fn parse_tests(content: &str) -> Vec<TestCase> {
    let mut out = Vec::new();
    let mut section = String::new();
    let mut current: Option<TestCase> = None;
    let mut in_setting: Option<&str> = None;
    for (idx, raw) in content.lines().enumerate() {
        let lineno = idx + 1;
        let nline = normalize_row(raw);
        let line: &str = nline.trim_end();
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
        let is_indented = line.starts_with(' ') || line.starts_with('\t');
        if !is_continuation && !is_indented {
            if let Some(t) = current.take() {
                out.push(t);
            }
            current = Some(TestCase { name: line.trim().to_string(), line: lineno, ..Default::default() });
            in_setting = None;
            continue;
        }
        let Some(t) = current.as_mut() else { continue };
        // Cell-aware: `...` continuations and `[Tag]` value cells; a `#`
        // cell starts a comment and truncates the rest of the row.
        let mut cells = split_cells(line.trim());
        while cells.first().map(|c| c == "..." || c.is_empty()).unwrap_or(false) {
            cells.remove(0);
        }
        let mut vals: Vec<String> = Vec::new();
        for c in cells.iter().skip(1) {
            if c.starts_with('#') {
                break;
            }
            if !c.is_empty() {
                vals.push(c.clone());
            }
        }
        let body = line.trim().trim_start_matches("...").trim();
        if !is_continuation {
            let low = body.to_lowercase();
            if low.starts_with("[documentation]") {
                t.doc = vals.join(" ");
                in_setting = Some("doc");
            } else if low.starts_with("[tags]") {
                t.tags = vals.iter().flat_map(|v| v.split_whitespace().map(|s| s.to_string())).collect();
                in_setting = None;
            } else if low.starts_with("[setup]") {
                t.setup = Some(vals.join(" "));
                in_setting = None;
            } else if low.starts_with("[teardown]") {
                t.teardown = Some(vals.join(" "));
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

/// Strip `${...}` / `@{...}` / `&{...}` / `%{...}` decoration, returning the
/// inner name. Bare names pass through unchanged.
pub fn var_inner(name: &str) -> &str {
    let t = name.trim();
    if (t.starts_with("${") || t.starts_with("@{") || t.starts_with("&{") || t.starts_with("%{"))
        && t.ends_with('}')
        && t.len() >= 4
    {
        &t[2..t.len() - 1]
    } else {
        t
    }
}

/// A variable name is valid when non-empty and free of whitespace/braces.
pub fn is_valid_var_name(name: &str) -> bool {
    let t = var_inner(name);
    !t.is_empty() && !t.chars().any(|c| c.is_whitespace() || c == '{' || c == '}' || c == '$' || c == '@' || c == '&' || c == '%')
}

/// Replace whole-variable occurrences of `${OLD}` (plus `@{OLD}` / `&{OLD}`
/// keeping their sigil, incl. extended `${OLD.attr}` / `${OLD}[0]` forms) with
/// the new inner name. Matching is case-SENSITIVE (RF variables are).
/// `%{...}` environment variables are never touched.
/// Returns the rewritten text plus the number of replacements.
pub fn rename_variable_occurrences(content: &str, old: &str, new: &str) -> (String, usize) {
    let old_inner = var_inner(old);
    let new_inner = var_inner(new);
    if old_inner.is_empty() || new_inner.is_empty() || !is_valid_var_name(new_inner) {
        return (content.to_string(), 0);
    }
    let mut out = String::with_capacity(content.len());
    let mut count = 0;
    for line in content.split_inclusive('\n') {
        let chars: Vec<char> = line.chars().collect();
        let mut i = 0;
        while i < chars.len() {
            let c = chars[i];
            if (c == '$' || c == '@' || c == '&') && chars.get(i + 1) == Some(&'{') {
                // Read inner name up to the closing brace.
                let mut j = i + 2;
                while j < chars.len() && chars[j] != '}' {
                    j += 1;
                }
                if j < chars.len() {
                    let inner: String = chars[i + 2..j].iter().collect();
                    // Extended syntax: match the base before `.` or `[`.
                    let base_end = inner.find(|ch| ch == '.' || ch == '[').unwrap_or(inner.len());
                    if inner[..base_end] == *old_inner {
                        out.push(c);
                        out.push('{');
                        out.push_str(new_inner);
                        out.push_str(&inner[base_end..]);
                        out.push('}');
                        count += 1;
                        i = j + 1;
                        continue;
                    }
                }
            }
            out.push(c);
            i += 1;
        }
    }
    (out, count)
}

/// Rename a top-level `OLD = ...` assignment in a Python variables file.
/// Only matches at column 0 (the variable definition), not indented uses.
pub fn rename_py_assignment(content: &str, old_inner: &str, new_inner: &str) -> (String, usize) {
    let mut out = String::new();
    let mut count = 0;
    for line in content.split_inclusive('\n') {
        if line.starts_with(old_inner) {
            let rest = &line[old_inner.len()..];
            // Boundary: optional whitespace then `=` (but not `==`).
            let rest_trim = rest.trim_start();
            if let Some(after_eq) = rest_trim.strip_prefix('=') {
                if !after_eq.starts_with('=') {
                    out.push_str(new_inner);
                    out.push_str(rest);
                    count += 1;
                    continue;
                }
            }
        }
        out.push_str(line);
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
    fn parses_keyword_documentation_with_continuation() {
        let src = "*** Keywords ***\nDo Thing\n    [Documentation]    First line.\n    ...    Second line.\n    [Arguments]    ${x}\n    No Operation\nBare\n    No Operation\n";
        let kws = parse_keywords(src);
        assert_eq!(kws.len(), 2);
        assert_eq!(kws[0].doc, "First line. Second line.", "got: {}", kws[0].doc);
        assert!(kws[1].doc.is_empty());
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
    fn parses_rf7_inline_var_syntax() {
        let src = "*** Test Cases ***\nT\n    VAR    ${token}    abc123    scope=TEST\n    VAR    @{ids}    1    2    3\n    Log    ${token}\n\n*** Keywords ***\nK\n    VAR    &{user}    name=test\n    VAR    ${eq}    =    spaced\n    No Operation\n";
        let vars = parse_variables(src);
        let names: Vec<String> = vars.iter().map(|v| v.name.clone()).collect();
        assert_eq!(names, vec!["${token}", "@{ids}", "&{user}", "${eq}"], "got: {names:?}");
        assert_eq!(vars[0].line, 3);
        assert_eq!(vars[0].value, "abc123", "scope= stripped, got: {}", vars[0].value);
        assert_eq!(vars[3].value, "spaced", "`=` separator stripped, got: {}", vars[3].value);
        // Not definitions: plain usages and non-VAR calls stay out.
        let src2 = "*** Test Cases ***\nT\n    Log    ${token}\n    ...    continued\n    My Keyword    ${x}\n";
        assert!(parse_variables(src2).is_empty());
    }

    #[test]
    fn parses_py_symbols() {
        let src = "LOGIN_LOGIN_AS_COORDINATOR_DIV = \"\"\"\n//div\n\"\"\"\nSYSTEM_ROLES = {}\n@keyword(\"Convert Date Format\")\ndef convert_date_format():\n    pass\n";
        let syms = parse_py_symbols(src);
        let names = |v: &[SymDef]| v.iter().map(|s| s.name.clone()).collect::<Vec<_>>();
        assert!(names(&syms.variables).contains(&"LOGIN_LOGIN_AS_COORDINATOR_DIV".to_string()));
        assert!(names(&syms.variables).contains(&"SYSTEM_ROLES".to_string()));
        assert!(syms.keywords.iter().any(|k| k.name == "Convert Date Format"));
        let sys = syms.variables.iter().find(|s| s.name == "SYSTEM_ROLES").unwrap();
        assert!(sys.value.starts_with('{'), "got: {}", sys.value);
    }

    #[test]
    fn py_symbols_comparisons_do_not_hang() {
        // Regression: a `continue` in the line loop once skipped the index
        // increment on `==` lines, hanging the whole app on open.
        let src = "FLAG = True\nif FLAG == True:\n    pass\nCOUNT = 1\n";
        let syms = parse_py_symbols(src);
        assert!(syms.variables.iter().any(|v| v.name == "FLAG"));
        assert!(syms.variables.iter().any(|v| v.name == "COUNT"));
    }

    #[test]
    fn py_keyword_args_and_docstring() {
        let src = "@keyword(\"Do Thing\")\ndef do_thing(self, url: str, timeout: int = 30, *extra):\n    \"\"\"Do the thing.\n\n    Details here.\n    \"\"\"\n    pass\n\n@keyword\ndef bare(one, two):\n    pass\n";
        let syms = parse_py_symbols(src);
        let kw = syms.keywords.iter().find(|k| k.name == "Do Thing").unwrap();
        assert_eq!(kw.args, vec!["url", "timeout", "extra"], "got: {:?}", kw.args);
        assert!(kw.doc.starts_with("Do the thing."), "got: {}", kw.doc);
        assert!(kw.doc.contains("Details here."));
        let bare = syms.keywords.iter().find(|k| k.name == "bare").unwrap();
        assert_eq!(bare.args, vec!["one", "two"]);
        assert!(bare.doc.is_empty());
    }

    #[test]
    fn rename_variable_handles_sigils_and_extended_forms() {
        let src = "*** Variables ***\n${URL}    https://x\n\n*** Test Cases ***\nT\n    Log    ${URL}\n    Log    ${URL}/path ${URL}[0] @{URL} &{URL}\n    Log    %{URL} ${URLX} ${url}\n";
        let (next, n) = rename_variable_occurrences(src, "${URL}", "BASE_URL");
        // definition + 5 real uses; env/pre/suffix/case variants untouched
        assert_eq!(n, 6, "got:\n{next}");
        assert!(next.contains("${BASE_URL}"));
        assert!(next.contains("${BASE_URL}/path"));
        assert!(next.contains("@{BASE_URL}") && next.contains("&{BASE_URL}"));
        assert!(next.contains("%{URL}") && next.contains("${URLX}") && next.contains("${url}"));
    }

    #[test]
    fn tasks_sections_parse_like_test_cases() {
        let src = "*** Tasks ***\nDo Thing\n    [Tags]    smoke\n    No Operation\n";
        let tests = parse_tests(src);
        assert_eq!(tests.len(), 1);
        assert_eq!(tests[0].name, "Do Thing");
        assert_eq!(tests[0].tags, vec!["smoke"]);
        let singular = "*** Task ***\nSingle\n    No Operation\n";
        assert_eq!(parse_tests(singular).len(), 1);
        // upsert / remove also resolve Tasks sections.
        assert!(get_test_block("*** Tasks ***\nDo Thing\n    No Operation\n", "Do Thing").is_some());
        let (out, removed) = remove_section_block("*** Tasks ***\nDo Thing\n    No Operation\n", "tests", "Do Thing");
        assert!(removed && !out.contains("Do Thing"));
    }

    #[test]
    fn pipe_format_parses_imports_keywords_tests_and_variables() {
        let src = "*** Settings ***\n| Resource | POM/A.resource |\n| Library | Collections |\n\n*** Keywords ***\n| Greeter |\n|    [Arguments]    |    ${name}    |\n|    Log    |    Hello ${name}    |\n\n*** Test Cases ***\n| Smokes |\n|    [Tags]    |    fast    |    core    |\n|    Log    |    hi    |\n\n*** Variables ***\n| ${HOST} | example.com |\n| @{IDS} | 1 | 2 |\n| %{ENV_NAME} | prod |\n";
        let imports = parse_imports(src);
        assert_eq!(imports.len(), 2, "got: {imports:?}");
        assert_eq!(imports[0].path, "POM/A.resource");
        assert_eq!(imports[1].path, "Collections");
        let kws = parse_keywords(src);
        assert_eq!(kws.len(), 1, "got: {kws:?}");
        assert_eq!(kws[0].name, "Greeter");
        assert_eq!(kws[0].args, vec!["${name}"]);
        let tests = parse_tests(src);
        assert_eq!(tests.len(), 1, "got: {tests:?}");
        assert_eq!(tests[0].name, "Smokes");
        assert_eq!(tests[0].tags, vec!["fast", "core"]);
        let vars = parse_variables(src);
        let names: Vec<String> = vars.iter().map(|v| v.name.clone()).collect();
        assert_eq!(names, vec!["${HOST}", "@{IDS}", "%{ENV_NAME}"], "got: {names:?}");
        assert_eq!(vars[0].value, "example.com");
        // block lookup works on pipe names too.
        assert!(get_keyword_block(src, "Greeter").is_some());
        assert!(get_test_block(src, "Smokes").is_some());
    }

    #[test]
    fn imports_handle_quotes_comments_and_continuations() {
        let src = "*** Settings ***\nResource    \"POM/Quoted Name.resource\"\nLibrary    Collections    # stdlib\nResource    # commented out\n...    ignored.resource\nVariables   vars.py\n";
        let imports = parse_imports(src);
        let paths: Vec<&str> = imports.iter().map(|i| i.path.as_str()).collect();
        assert_eq!(paths, vec!["POM/Quoted Name.resource", "Collections", "vars.py"], "got: {paths:?}");
        // multi-word default values stay one argument.
        let kw = "*** Keywords ***\nK\n    [Arguments]    ${a}    ${b}=a default    # why\n    ...    ${c}\n    No Operation\n";
        let kws = parse_keywords(kw);
        assert_eq!(kws[0].args, vec!["${a}", "${b}=a default", "${c}"], "got: {:?}", kws[0].args);
    }

    #[test]
    fn rename_py_assignment_only_top_level() {
        let src = "URL = \"a\"\nURLX = \"b\"\nif True:\n    URL = \"c\"\nX = URL == \"d\"\n";
        let (next, n) = rename_py_assignment(src, "URL", "BASE_URL");
        assert_eq!(n, 1, "got:\n{next}");
        assert!(next.contains("BASE_URL = \"a\""));
        assert!(next.contains("URLX = \"b\"") && next.contains("URL = \"c\"") && next.contains("URL == \"d\""));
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
