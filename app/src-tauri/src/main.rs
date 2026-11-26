use easyrf_core::{imports, layers, parser};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

#[derive(Debug, Serialize, Deserialize)]
struct TreeNode {
    path: String,
    name: String,
    is_dir: bool,
    children: Option<Vec<TreeNode>>,
}

fn build_tree(path: &Path, depth: usize) -> TreeNode {
    let name = path.file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_else(|| path.to_string_lossy().to_string());
    let is_dir = path.is_dir();
    let children = if is_dir && depth < 6 {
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

#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(&path).map_err(|e| e.to_string())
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
#[derive(Serialize)]
struct ParsedKw {
    name: String,
    #[serde(rename = "docType")]
    doc_type: Option<String>,
}
#[derive(Serialize)]
struct ParsedImport {
    kind: String,
    path: String,
}

#[tauri::command]
fn parse_file(path: String) -> Result<ParsedFile, String> {
    let content = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    Ok(ParsedFile {
        keywords: parser::parse_keywords(&content).into_iter().map(|k| ParsedKw { name: k.name, doc_type: k.doc_type }).collect(),
        imports: parser::parse_imports(&content).into_iter().map(|i| ParsedImport {
            kind: match i.kind { parser::ImportKind::Resource => "Resource".into(), parser::ImportKind::Library => "Library".into(), parser::ImportKind::Variables => "Variables".into() },
            path: i.path,
        }).collect(),
    })
}

#[tauri::command]
fn validate_layer(file: String) -> Result<Vec<String>, String> {
    let content = std::fs::read_to_string(&file).map_err(|e| e.to_string())?;
    let mut diags = Vec::new();
    for imp in parser::parse_imports(&content) {
        if let Some(err) = layers::validate_import(&file, &imp.path) {
            diags.push(format!("{} -> {}", imp.path, err));
        }
    }
    Ok(diags)
}

#[tauri::command]
fn resolve_import(source: String, hint: Option<String>) -> Result<serde_json::Value, String> {
    // source may be absolute; rebase to root-rel using project-root heuristic:
    // find ancestor containing robot.toml, else keep as-is.
    let p = PathBuf::from(&source);
    let root = find_project_root(&p).unwrap_or_else(|| PathBuf::from("."));
    let rel = imports::to_root_import(&root.to_string_lossy(), &source.replace('\\', "/"));
    let kind = imports::import_kind_for_source(&rel, hint.as_deref());
    let kind_s = match kind { parser::ImportKind::Resource => "Resource", parser::ImportKind::Library => "Library", parser::ImportKind::Variables => "Variables" };
    let stmt = imports::import_statement(&kind, &rel);
    Ok(serde_json::json!({ "kind": kind_s, "statement": stmt }))
}

#[tauri::command]
fn apply_import(target_file: String, source: String, hint: Option<String>) -> Result<String, String> {
    let v = resolve_import(source, hint)?;
    let stmt = v["statement"].as_str().unwrap_or("").to_string();
    let content = std::fs::read_to_string(&target_file).map_err(|e| e.to_string())?;
    let next = imports::ensure_import(&content, &stmt);
    std::fs::write(&target_file, &next).map_err(|e| e.to_string())?;
    Ok(stmt)
}

fn find_project_root(p: &Path) -> Option<PathBuf> {
    let mut cur = if p.is_file() { p.parent()?.to_path_buf() } else { p.to_path_buf() };
    loop {
        if cur.join("robot.toml").exists() || cur.join("easyrf.toml").exists() {
            return Some(cur);
        }
        if !cur.pop() {
            return None;
        }
    }
}

fn copy_dir_all(src: &Path, dst: &Path) -> std::io::Result<()> {
    std::fs::create_dir_all(dst)?;
    for e in std::fs::read_dir(src)? {
        let e = e?;
        let name = e.file_name();
        if name == "__pycache__" || name == "target" || name == ".git" || name == ".DS_Store" {
            continue;
        }
        let s = e.path();
        let d = dst.join(name);
        if s.is_dir() {
            copy_dir_all(&s, &d)?;
        } else {
            std::fs::copy(&s, &d)?;
        }
    }
    Ok(())
}

#[tauri::command]
fn scaffold_new_project(dest: String) -> Result<(), String> {
    let exe_template = std::env::current_exe()
        .ok()
        .and_then(|e| find_project_root(&e))
        .map(|r| r.join("templates/new_project"));
    // Dev fallback: relative to CARGO_MANIFEST_DIR at compile time.
    let template = exe_template.unwrap_or_else(|| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../templates/new_project"));
    if !template.exists() {
        return Err(format!("template not found at {}", template.display()));
    }
    copy_dir_all(&template, &PathBuf::from(&dest)).map_err(|e| e.to_string())
}

#[tauri::command]
fn keyword_template(layer: String, name: String) -> Result<String, String> {
    let l = layer.to_lowercase();
    let (rtype, body) = if l.contains("generic") {
        ("Single-Action-Keyword", "    Generic Click Element\n    ...    element_locator=${LOCATOR}")
    } else if l.contains("pages") {
        ("Single-Action-Keyword", "    Generic Click Element\n    ...    element_locator=${LOCATOR}")
    } else if l.contains("modules") {
        ("Module-Keyword", "    # compose Page keywords here")
    } else if l.contains("calls") {
        ("Single-Action Keyword", "    Send API Request    alias=${ALIAS}\n    ...    method=GET\n    ...    endpoint=${ENDPOINT}")
    } else {
        ("API-Action Keyword", "    # compose Calls keywords here")
    };
    Ok(format!("{name}\n    [Documentation]    Name: {name}\n    ...    Type: [{rtype}]\n    [Arguments]    ${{args}}\n{body}\n"))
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
}

fn collect_index_files(dir: &Path, root: &Path, out: &mut Vec<PathBuf>, cap: usize) {    if out.len() >= cap {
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
            collect_index_files(&p, root, out, cap);
        } else {
            let ext = p.extension().and_then(|s| s.to_str()).unwrap_or("");
            if ext == "resource" || ext == "robot" || ext == "py" {
                if p.metadata().map(|m| m.len() < 512 * 1024).unwrap_or(false) {
                    out.push(p);
                }
            }
        }
    }
}

#[tauri::command]
fn index_workspace(project_root: String) -> Result<WorkspaceIndex, String> {
    let root = PathBuf::from(&project_root);
    if !root.is_dir() {
        return Err(format!("not a directory: {project_root}"));
    }
    let mut files = Vec::new();
    collect_index_files(&root, &root, &mut files, 2000);
    let mut keywords = Vec::new();
    let mut variables = Vec::new();
    for f in files {
        let rel = f.strip_prefix(&root).unwrap_or(&f).to_string_lossy().replace('\\', "/");
        let content = match std::fs::read_to_string(&f) {
            Ok(c) => c,
            Err(_) => continue,
        };
        let ext = f.extension().and_then(|s| s.to_str()).unwrap_or("");
        if ext == "resource" || ext == "robot" {
            for k in parser::parse_keywords(&content) {
                keywords.push(KwEntry { name: k.name, source: rel.clone(), doc_type: k.doc_type });
            }
            for v in parser::parse_variables(&content) {
                variables.push(VarEntry { name: v, source: rel.clone() });
            }
        } else if ext == "py" {
            let syms = parser::parse_py_symbols(&content);
            for v in syms.variables {
                variables.push(VarEntry { name: format!("${{{v}}}"), source: rel.clone() });
            }
            for k in syms.keywords {
                keywords.push(KwEntry { name: k, source: rel.clone(), doc_type: Some("Library-Keyword".into()) });
            }
        }
    }
    keywords.sort_by(|a, b| a.name.cmp(&b.name));
    variables.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(WorkspaceIndex { keywords, variables })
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

#[tauri::command]
async fn run_tests(project_root: String, suites: Vec<String>, extra_vars: Vec<String>) -> Result<String, String> {
    let (python, _) = {
        let info = detect_python().await?;
        (info.python, info.robot)
    };
    let mut cmd = tokio::process::Command::new(python);
    cmd.current_dir(&project_root)
        .arg("-m").arg("robot")
        .arg("--pythonpath").arg(".")
        .arg("--outputdir").arg("Results/Reports");
    for s in &suites {
        cmd.arg(s);
    }
    for v in &extra_vars {
        cmd.arg("--variable").arg(v);
    }
    let out = cmd.output().await.map_err(|e| e.to_string())?;
    let mut s = String::new();
    s.push_str(&String::from_utf8_lossy(&out.stdout));
    s.push_str(&String::from_utf8_lossy(&out.stderr));
    Ok(s)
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

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            list_tree, read_file, write_file, parse_file, validate_layer,
            resolve_import, apply_import, scaffold_new_project,
            keyword_template, detect_python, run_tests, index_workspace,
            list_results, results_summary
        ])
        .run(tauri::generate_context!())
        .expect("error while running EasyRF");
}
