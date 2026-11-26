import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import type { TreeNode } from "./api";
import { api } from "./api";
import { open as pickDir } from "@tauri-apps/plugin-dialog";
import RightPanel from "./RightPanel";
import Tree from "./Tree";
import Runner from "./Runner";
import Results from "./Results";
import SearchPanel from "./SearchPanel";
import Terminal from "./Terminal";
import StatusBar from "./StatusBar";
import Welcome from "./Welcome";
import CommandPalette, { type PaletteCommand } from "./CommandPalette";
import KeywordBuilder from "./KeywordBuilder";
import TestBuilder from "./TestBuilder";
import StatsPanel from "./StatsPanel";
import UsagesModal from "./UsagesModal";
import ProjectWizard from "./ProjectWizard";
import ProjectSetupModal from "./ProjectSetupModal";
import AiPanel from "./AiPanel";
import SettingsModal from "./SettingsModal";
import { loadSettings, saveSettings, type Settings } from "./settings";
import { loadRecents, recordRecent, removeRecent, clearRecents, type RecentProject } from "./settings";
import type { Diag, ProjectConfig } from "./api";
import { open as openPath } from "@tauri-apps/plugin-shell";

export default function App() {
  const [root, setRoot] = useState("");
  const [tree, setTree] = useState<TreeNode | null>(null);
  const [pyInfo, setPyInfo] = useState("no python check yet");
  const [openFiles, setOpenFiles] = useState<string[]>([]);
  const [file, setFile] = useState("");
  const [content, setContent] = useState("// Open a project, then a file.");
  const [savedContent, setSavedContent] = useState("");
  const [diagnostics, setDiagnostics] = useState<Diag[]>([]);
  const [outline, setOutline] = useState<{ kind: "kw" | "test"; name: string; docType?: string; line: number }[]>([]);
  const [runRequest, setRunRequest] = useState<{ suites: string[]; tests: string[]; vars: string[]; nonce: number } | null>(null);
  const [statsNonce, setStatsNonce] = useState(0);
  const [bottom, setBottom] = useState<"run" | "results" | "search" | "terminal" | "stats" | "problems">("run");
  const [side, setSide] = useState<"kw" | "ai">("kw");
  const [showWizard, setShowWizard] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showEnv, setShowEnv] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [builderFile, setBuilderFile] = useState("");
  const [showTestBuilder, setShowTestBuilder] = useState(false);
  const [builderTestFile, setBuilderTestFile] = useState("");
  const providersRef = useRef(false);
  const lookupRef = useRef<{ root: string; file: string; index: {
    keywords: { name: string; source: string; docType?: string; line: number; args: string[] }[];
    variables: { name: string; source: string; line: number; value: string }[];
  } | null }>({ root: "", file: "", index: null });
  const [usages, setUsages] = useState<{ name: string; hits: { file: string; line: number; preview: string }[] } | null>(null);
  const [renamePreview, setRenamePreview] = useState<{ oldName: string; newName: string; hits: { file: string; replacements: number }[] } | null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4000);
  }
  const [recents, setRecents] = useState<RecentProject[]>(loadRecents);
  const [settings, setSettingsState] = useState<Settings>(loadSettings);
  const [projectConfig, setProjectConfig] = useState<ProjectConfig | null>(null);
  const editorRef = useRef<any>(null);
  const pendingLine = useRef<number | null>(null);
  const dirty = content !== savedContent;

  function updateSettings(s: Settings) {
    setSettingsState(s);
    saveSettings(s);
  }

  function reveal(line: number) {
    editorRef.current?.revealLineInCenter?.(line);
    editorRef.current?.setPosition?.({ lineNumber: line, column: 1 });
    editorRef.current?.focus?.();
  }

  // Reveal a pending line once the new file content is in the editor.
  useEffect(() => {
    if (pendingLine.current && editorRef.current) {
      const l = pendingLine.current;
      pendingLine.current = null;
      reveal(l);
    }
  }, [content]);
  const [index, setIndex] = useState<{
    keywords: { name: string; source: string; docType?: string; line: number; args: string[] }[];
    variables: { name: string; source: string; line: number; value: string }[];
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const indexing = useRef(false);
  const indexTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshIndex = useCallback(async (proj?: string) => {
    const r = proj ?? root;
    if (!r || indexing.current) return;
    indexing.current = true;
    try {
      setIndex(await api.indexWorkspace(r));
    } catch {
      // keep previous index on failure
    }
    indexing.current = false;
  }, [root]);
  lookupRef.current = { root, file, index };

  function indexSoon() {
    if (indexTimer.current) clearTimeout(indexTimer.current);
    indexTimer.current = setTimeout(() => { void refreshIndex(); }, 1200);
  }

  useEffect(() => {
    api.detectPython().then((p) => setPyInfo(`${p.python} · robot=${p.robot ? "yes" : "MISSING"}`)).catch((e) => setPyInfo(String(e)));
  }, []);

  async function openRoot(path: string) {
    setRoot(path);
    setTree(await api.listTree(path));
    setOpenFiles([]);
    setFile("");
    setRecents(recordRecent(path));
    try {
      setProjectConfig(await api.readProjectConfig(path));
    } catch {
      setProjectConfig(null);
    }
    void refreshIndex(path);
    // Background health check: layer violations + dead code (quiet when clean).
    api.projectStats(path).then(async (s) => {
      try {
        const unused = await api.findUnused(path);
        const problems = (s.violation_total ?? 0) + unused.length;
        if (problems > 0) {
          showToast(`Project health: ${s.violation_total} layer issue(s), ${unused.length} unused symbol(s) — see Stats.`);
        }
      } catch { /* stats optional */ }
    }).catch(() => {});
  }

  function closeProject() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (indexTimer.current) clearTimeout(indexTimer.current);
    setRoot("");
    setTree(null);
    setOpenFiles([]);
    setFile("");
    setContent("// Open a project, then a file.");
    setSavedContent("// Open a project, then a file.");
    setIndex(null);
    setProjectConfig(null);
    setDiagnostics([]);
    setOutline([]);
  }

  async function browseOpen() {
    if ("__TAURI_INTERNALS__" in window || "__TAURI__" in window) {
      const dir = await pickDir({ directory: true, multiple: false, title: "Open project folder" }).catch(() => null);
      if (typeof dir === "string" && dir) openRoot(dir);
    } else {
      const p = prompt("Project root path:");
      if (p) openRoot(p);
    }
  }

  async function revealInManager(path: string) {
    try {
      const target = path === root || (tree && path === tree.path) ? path : path.split("/").slice(0, -1).join("/") || root;
      await openPath(target || root);
    } catch (e: any) {
      alert(String(e));
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      prompt("Copy path:", text);
    }
  }

  async function duplicateFile(path: string) {
    const dot = path.lastIndexOf(".");
    const next = dot === -1 ? `${path} copy` : `${path.slice(0, dot)} copy${path.slice(dot)}`;
    await api.writeFile(next, await api.readFile(path));
    await refreshTree();
    openFile(next);
  }

  function newKeywordHere(f: string) {
    openFile(f).then(() => {
      setBuilderFile(f);
      setShowBuilder(true);
    });
  }

  function openTestBuilder(f?: string) {
    const target = f ?? (file.endsWith(".robot") ? file : "");
    setBuilderTestFile(target);
    setShowTestBuilder(true);
  }

  function newTestHere(f: string) {
    openFile(f).then(() => openTestBuilder(f));
  }

  function openBuilder(f?: string) {
    setBuilderFile(f ?? file);
    setShowBuilder(true);
  }

  async function refreshTree() {
    if (!root) return;
    setTree(await api.listTree(root));
    void refreshIndex();
    // prune tabs whose files were deleted
    for (const p of openFiles) {
      try {
        await api.readFile(p);
      } catch {
        setOpenFiles((o) => o.filter((x) => x !== p));
        if (file === p) {
          setFile("");
          setContent("// Open a file from the explorer.");
        }
      }
    }
  }

  async function persist(path: string, text: string) {
    setSaving(true);
    try {
      await api.writeFile(path, text);
      setSavedContent(text);
    } finally {
      setSaving(false);
    }
    if (path.endsWith(".resource") || path.endsWith(".robot")) {
      setDiagnostics(await api.validateLayer(path));
    }
    indexSoon();
  }

  // Auto-save after the user stops typing (delay + on/off from Settings).
  useEffect(() => {
    if (!settings.autosave.enabled || !file || content === savedContent) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { void persist(file, content); }, settings.autosave.delayMs);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, file, settings.autosave.enabled, settings.autosave.delayMs]);

  async function openFile(path: string) {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (file && dirty) await persist(file, content);
    setFile(path);
    if (!openFiles.includes(path)) setOpenFiles((o) => [...o, path]);
    const text = await api.readFile(path);
    setContent(text);
    setSavedContent(text);
    if (path.endsWith(".resource") || path.endsWith(".robot")) {
      setDiagnostics(await api.validateLayer(path));
      const parsed = await api.parseFile(path);
      const kws = parsed.keywords.map((k) => ({ kind: "kw" as const, name: k.name, docType: k.docType, line: k.line }));
      if (path.endsWith(".robot")) {
        try {
          const tests = await api.listTests(path);
          setOutline([...kws, ...tests.map((t) => ({ kind: "test" as const, name: t.name, docType: undefined as string | undefined, line: t.line }))]);
        } catch {
          setOutline(kws);
        }
      } else {
        setOutline(kws);
      }
    } else {
      setDiagnostics([]);
      setOutline([]);
    }
  }

  async function duplicateTest(testName: string) {
    if (!root || !file.endsWith(".robot")) return;
    if (dirty) await persist(file, content);
    try {
      const block = await api.getTestBlock(file, testName);
      if (!block) {
        showToast(`Test "${testName}" not found.`);
        return;
      }
      const existing = new Set(outline.filter((o) => o.kind === "test").map((o) => o.name));
      let copy = `${testName} Copy`;
      for (let i = 2; existing.has(copy); i++) copy = `${testName} Copy ${i}`;
      const lines = block.split("\n");
      lines[0] = copy;
      await api.upsertTestInFile(file, null, lines.join("\n"));
      await refreshTree();
      await openFile(file);
      showToast(`Duplicated as "${copy}".`);
    } catch (e: any) {
      showToast(String(e));
    }
  }

  function runSingleTest(testName: string, suiteFile?: string) {
    const target = suiteFile ?? (file.endsWith(".robot") ? file : "");
    if (!root || !target) return;
    const rel = target.replace(root.replace(/\/$/, ""), "").replace(/^[/\\]/, "");
    setRunRequest({ suites: [rel], tests: [testName], vars: [], nonce: Date.now() });
    setBottom("run");
  }

  function rerunHistory(r: { suites: string[]; vars: string[] }) {
    if (!root) return;
    setRunRequest({ suites: r.suites.length ? r.suites : ["Tests"], tests: [], vars: r.vars ?? [], nonce: Date.now() });
    setBottom("run");
  }

  async function rerunFailed(xml: string, r: { suites: string[]; vars: string[] }) {
    if (!root) return;
    try {
      const names = await api.failedTests(xml);
      if (!names.length) {
        showToast("No failed tests in that report.");
        return;
      }
      setRunRequest({ suites: r.suites.length ? r.suites : ["Tests"], tests: names, vars: r.vars ?? [], nonce: Date.now() });
      setBottom("run");
    } catch (e: any) {
      showToast(String(e));
    }
  }

  async function fixMissingImports() {
    if (!root || !file) return;
    try {
      const stmts = await api.importsForBody(root, file, content);
      if (!stmts.length) {
        showToast("No missing imports detected.");
        return;
      }
      const added = await api.applyImportStatements(file, stmts);
      const text = await api.readFile(file);
      setContent(text);
      setSavedContent(text);
      setDiagnostics(await api.validateLayer(file));
      showToast(`Added ${added.length} import(s): ${added.join(", ")}`);
    } catch (e: any) {
      showToast(String(e));
    }
  }

  async function removeUnused(kind: string, name: string, relSource: string) {
    if (!root) return;
    if (!confirm(`Delete ${kind} "${name}" from ${relSource}? This cannot be undone.`)) return;
    try {
      const removed = await api.removeBlock(`${root}/${relSource}`, kind, name);
      if (!removed) {
        showToast("Nothing removed — block not found (file may have changed).");
        return;
      }
      if (file && relSource === file.replace(root.replace(/\/$/, ""), "").replace(/^[/\\]/, "")) {
        const text = await api.readFile(file);
        setContent(text);
        setSavedContent(text);
        setDiagnostics(await api.validateLayer(file));
      }
      await refreshTree();
      setStatsNonce((n) => n + 1);
      showToast(`Removed ${kind} "${name}".`);
    } catch (e: any) {
      showToast(String(e));
    }
  }

  async function save() {
    if (file) await persist(file, content);
  }

  // ---- command palette data ----
  const paletteFiles = useMemo(() => {
    const out: { path: string; name: string }[] = [];
    const walk = (n: TreeNode) => {
      if (!n.is_dir) out.push({ path: n.path, name: n.name });
      (n.children ?? []).forEach(walk);
    };
    if (tree) walk(tree);
    return out.slice(0, 2000);
  }, [tree]);

  const paletteKws = useMemo(
    () => (index?.keywords ?? []).map((k) => ({
      name: k.name,
      source: `${root}/${k.source}`.replace(/\/\//g, "/"),
      line: k.line,
    })),
    [index, root]
  );

  const paletteCommands: PaletteCommand[] = useMemo(() => [
    { id: "open", title: "Open project…", hint: "folder", run: () => browseOpen() },
    { id: "new-proj", title: "New project from template…", run: () => setShowWizard(true) },
    { id: "close", title: "Close project", run: () => closeProject() },
    { id: "save", title: "Save file", hint: "⌘S", run: () => save() },
    { id: "palette-new-file", title: "New file in project root…", run: async () => {
      const n = prompt("File name:");
      if (n && root) { await api.createFile(`${root}/${n}`); await refreshTree(); }
    } },
    { id: "new-kw", title: "Keyword Builder…", hint: "name, doc, args, returns", run: () => file && openBuilder() },
    { id: "new-test", title: "Test Case Builder…", hint: "docs, tags, setup, steps, teardown", run: () => root && openTestBuilder() },
    { id: "run", title: "Run tests", hint: "suites", run: () => setBottom("run") },
    { id: "results", title: "Show results", run: () => setBottom("results") },
    { id: "search", title: "Search in files", run: () => setBottom("search") },
    { id: "terminal", title: "Open terminal", run: () => setBottom("terminal") },
    { id: "problems", title: "Show problems", run: () => setBottom("problems") },
    { id: "reindex", title: "Re-index workspace", run: () => refreshIndex() },
    { id: "organize", title: "Organize imports (current file)", hint: "dedupe + drop unused", run: () => organizeCurrentFile() },
    { id: "stats", title: "Project stats dashboard", run: () => setBottom("stats") },
    { id: "env", title: "Project environment…", hint: "easyrf.toml", run: () => setShowEnv(true) },
    { id: "settings", title: "Settings…", run: () => setShowSettings(true) },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [root, file, content]);

  // ⌘K / Ctrl+K palette, ⌘S save.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowPalette((s) => !s);
      } else if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (file) void persist(file, content);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, content]);

  function closeTab(path: string) {
    setOpenFiles((o) => o.filter((x) => x !== path));
    if (file === path) {
      const rest = openFiles.filter((x) => x !== path);
      if (rest.length) openFile(rest[rest.length - 1]);
      else {
        setFile("");
        setContent("// Open a file from the explorer.");
      }
    }
  }

  async function onInsert(text: string, source?: string) {
    if (!file) return;
    if (source) {
      const stmt: string = await api.applyImport(file, source);
      void stmt;
    }
    const next = content.endsWith("\n") ? `${content}${text}\n` : `${content}\n${text}\n`;
    setContent(next);
  }

  async function openAt(path: string, line: number) {
    await openFile(path);
    pendingLine.current = line;
    // If the file was already open (content unchanged), reveal immediately.
    if (editorRef.current) {
      setTimeout(() => {
        if (pendingLine.current) {
          pendingLine.current = null;
          reveal(line);
        }
      }, 50);
    }
  }

  async function showUsages(name: string) {
    if (!root || !name.trim()) return;
    try {
      const hits = await api.findUsages(root, name.trim());
      setUsages({ name: name.trim(), hits });
    } catch (e: any) {
      showToast(String(e));
    }
  }

  async function renameKeyword(name: string) {
    if (!root || !name.trim()) return;
    const next = prompt(`Rename "${name.trim()}" to:`, name.trim());
    if (!next || !next.trim() || next.trim() === name.trim()) return;
    try {
      const hits = await api.renameKeyword(root, name.trim(), next.trim(), true);
      const total = hits.reduce((a, h) => a + h.replacements, 0);
      if (!hits.length) {
        showToast(`No occurrences of "${name.trim()}" found.`);
        return;
      }
      setRenamePreview({ oldName: name.trim(), newName: next.trim(), hits });
    } catch (e: any) {
      showToast(String(e));
    }
  }

  async function confirmRename() {
    if (!renamePreview) return;
    const { oldName, newName } = renamePreview;
    setRenamePreview(null);
    try {
      const hits = await api.renameKeyword(root, oldName, newName, false);
      const total = hits.reduce((a, h) => a + h.replacements, 0);
      showToast(`Renamed to "${newName}": ${total} occurrence(s) in ${hits.length} file(s).`);
      await refreshTree();
      if (file) {
        try {
          const text = await api.readFile(file);
          setContent(text);
          setSavedContent(text);
        } catch { /* file may have been deleted */ }
      }
    } catch (e: any) {
      showToast(String(e));
    }
  }

  async function organizeCurrentFile() {
    if (!root || !file) return;
    try {
      const r = await api.organizeImports(root, file);
      const text = await api.readFile(file);
      setContent(text);
      setSavedContent(text);
      setDiagnostics(await api.validateLayer(file));
      showToast(r.removed.length ? `Organized: removed ${r.removed.join(", ")}` : "Imports already clean.");
    } catch (e: any) {
      showToast(String(e));
    }
  }

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <div className="topbar">
        <img className="brand-icon" src="/app-icon.png" alt="EasyRF" />
        <div className="brand">Easy<span>RF</span></div>
        <span className="pill" title="project root">{root || "no project"}</span>
        <span className={`pill ${pyInfo.includes("MISSING") ? "bad" : "ok"}`} title="python">{pyInfo}</span>
        <span style={{ flex: 1 }} />
        <button onClick={browseOpen} title="Open a project folder (native dialog)">Open</button>
        <button onClick={() => setShowWizard(true)} title="Scaffold a new project from the template">New</button>
        <span className="topbar-sep" />
        <button onClick={save} disabled={!file || !dirty} title="Save current file (⌘S — autosave is on)">{dirty ? "● Save" : "Save"}</button>
        <button onClick={() => openBuilder()} disabled={!file} title="Keyword Builder: name, doc, args, steps, returns">+ Keyword</button>
        <button onClick={() => openTestBuilder()} disabled={!root} title="Test Case Builder: docs, tags, setup, steps, teardown">+ Test</button>
        <span className="topbar-sep" />
        <button onClick={() => setShowEnv(true)} disabled={!root} title="Python, variables, env, Robot config">🧪 Env</button>
        <button onClick={() => setShowSettings(true)} title="Settings">⚙</button>
        <button onClick={() => setShowPalette(true)} title="Command palette (⌘K)">⌘K</button>
        {root && <button onClick={closeProject} title="Close project (welcome screen)">✕</button>}
      </div>

      {!root ? (
        <div style={{ flex: 1, minHeight: 0 }}>
          <Welcome
            recents={recents}
            onOpen={openRoot}
            onBrowse={browseOpen}
            onNew={() => setShowWizard(true)}
            onRemove={(p) => setRecents(removeRecent(p))}
            onClear={() => setRecents(clearRecents())}
          />
        </div>
      ) : (
      <div className="workbench">
        <div className="explorer">
          {tree ? (
            <Tree root={root} tree={tree} activeFile={file} onOpen={openFile} onRefresh={refreshTree}
              onReveal={revealInManager} onCopy={copyText} onDuplicate={duplicateFile} onNewKeyword={newKeywordHere} onNewTest={newTestHere} onNotify={showToast} />
          ) : (
            <div style={{ color: "var(--muted)", padding: 8 }}>Open a project, or New from the musaned template.</div>
          )}
          {outline.length > 0 && (
            <div style={{ borderTop: "1px solid var(--border)", padding: 8, maxHeight: 180, overflow: "auto" }}>
              <div style={{ color: "var(--muted)", fontSize: 11 }}>OUTLINE (click to jump{file.endsWith(".robot") ? " · ▶ to run a test" : ""})</div>
              {outline.map((k) => (
                <div key={`${k.kind}${k.name}${k.line}`} className="tnode" title={k.docType ?? (k.kind === "test" ? "Test case" : "")} onClick={() => reveal(k.line)}>
                  {k.kind === "test" ? "🧪" : "◈"} {k.name}
                  {k.kind === "test" && (
                    <span style={{ marginLeft: 6, opacity: 0.7 }}>
                        <span title={`Run "${k.name}"`} style={{ cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); runSingleTest(k.name); }}>▶</span>
                        <span title={`Duplicate "${k.name}"`} style={{ cursor: "pointer", marginLeft: 4 }} onClick={(e) => { e.stopPropagation(); duplicateTest(k.name); }}>⧉</span>
                      </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="center">
          <div className="tabs">
            {openFiles.map((p) => (
              <div key={p} className={`tab${p === file ? " active" : ""}`} onClick={() => openFile(p)} title={p}>
                {p.split("/").slice(-1)}{dirty && p === file ? " ●" : ""} <span onClick={(e) => { e.stopPropagation(); closeTab(p); }} style={{ opacity: 0.6 }}>✕</span>
              </div>
            ))}
          </div>
          <div className="diagbar">
            <span>{file || "no file"}</span>
            {diagnostics.length === 0 ? <span className="ok">✓ layers ok</span> : <span className="warn">⚠ {diagnostics.length} layer issue(s) — see Problems</span>}
            <span style={{ flex: 1 }} />
            <span title="Auto-save (Settings ⚙)">{saving ? "saving…" : dirty ? (settings.autosave.enabled ? "● unsaved · autosave on" : "● unsaved") : "✓ saved"}</span>
          </div>
          <div className="editorwrap">
            {file ? (
              <Editor
                height="100%"
                theme="vs-dark"
                language={file.endsWith(".py") ? "python" : "robotframework"}
                value={content}
                onMount={(e, mon) => {
                  editorRef.current = e;
                  if (!providersRef.current) {
                    providersRef.current = true;
                    // Keyword + variable completions (cell-aware: replaces the current cell only).
                    mon.languages.registerCompletionItemProvider("robotframework", {
                      triggerCharacters: [" ", "$", "{", "@", "&", "."],
                      provideCompletionItems: (model: any, position: any) => {
                        const { index: idx } = lookupRef.current;
                        if (!model || !idx) return { suggestions: [] };
                        const lineNo = position.lineNumber;
                        const before = model.getLineContent(lineNo).slice(0, position.column - 1);
                        const cellMatch = before.match(/(?:^|(?: {2,}|\t))([^\s].*)$/);
                        if (!cellMatch) return { suggestions: [] };
                        const cell = cellMatch[1].replace(/^\.\.\.\s*/, "");
                        const startCol = before.length - cell.length + 1;
                        const range = new mon.Range(lineNo, startCol, lineNo, position.column);
                        const suggestions: any[] = [];
                        if (/^[$@&%]/.test(cell)) {
                          const needle = cell.toLowerCase();
                          for (const v of idx.variables) {
                            if (suggestions.length >= 60) break;
                            if (v.name.toLowerCase().startsWith(needle)) {
                              suggestions.push({
                                label: v.name,
                                kind: mon.languages.CompletionItemKind.Variable,
                                insertText: v.name,
                                range,
                                detail: v.source,
                                documentation: v.value ? `Default: ${v.value}` : v.source,
                              });
                            }
                          }
                          return { suggestions };
                        }
                        const norm = cell.trim();
                        if (norm.length < 2) return { suggestions: [] };
                        const low = norm.toLowerCase();
                        for (const k of idx.keywords) {
                          if (suggestions.length >= 60) break;
                          if (k.name && k.name.toLowerCase().startsWith(low)) {
                            suggestions.push({
                              label: k.name,
                              kind: mon.languages.CompletionItemKind.Function,
                              insertText: k.name,
                              range,
                              detail: `${k.docType ?? "Keyword"} · ${k.source}`,
                              documentation: k.args?.length ? `Arguments: ${k.args.join("  ")}` : k.source,
                            });
                          }
                        }
                        return { suggestions };
                      },
                    });
                    // Hover docs + go-to-definition hints.
                    mon.languages.registerHoverProvider("robotframework", {
                      provideHover: (model: any, position: any) => {
                        const { index: idx } = lookupRef.current;
                        if (!model || !idx) return null;
                        const line = model.getLineContent(position.lineNumber);
                        const col = position.column;
                        const varRe = /[$@&%]\{[^}]*\}/g;
                        let m: RegExpExecArray | null;
                        while ((m = varRe.exec(line))) {
                          const vs = m.index + 1;
                          const ve = vs + m[0].length;
                          if (col >= vs && col <= ve) {
                            const v = idx.variables.find((x) => x.name === m![0]);
                            if (!v) return null;
                            return {
                              range: new mon.Range(position.lineNumber, vs, position.lineNumber, ve),
                              contents: [{ value: `**${v.name}**\n\nDefault: \`${v.value || "\u2014"}\`\n\n${v.source}:${v.line}\n\n\u2318/\u231d+Click to jump` }],
                            };
                          }
                        }
                        const low = line.toLowerCase();
                        const isW = (c: string | undefined) => c !== undefined && /[A-Za-z0-9_]/.test(c);
                        let best: any = null;
                        let bestLen = -1;
                        let bestSpan: [number, number] | null = null;
                        for (const k of idx.keywords) {
                          if (!k.name) continue;
                          const n = k.name.toLowerCase();
                          let i = low.indexOf(n);
                          while (i !== -1) {
                            const en = i + n.length;
                            const ok = (i === 0 || !isW(low[i - 1])) && (en >= low.length || !isW(low[en]));
                            if (ok && col > i && col <= en && n.length > bestLen) {
                              best = k;
                              bestLen = n.length;
                              bestSpan = [i + 1, en + 1];
                            }
                            i = low.indexOf(n, i + 1);
                          }
                        }
                        if (!best || !bestSpan) return null;
                        const args = best.args?.length ? `\n\nArguments: \`${best.args.join("  ")}\`` : "";
                        return {
                          range: new mon.Range(position.lineNumber, bestSpan[0], position.lineNumber, bestSpan[1]),
                          contents: [{ value: `**${best.name}**\n\n${best.docType ?? "Keyword"}${args}\n\n${best.source}:${best.line}\n\n\u2318/\u231d+Click to jump` }],
                        };
                      },
                    });
                  }
                  e.onMouseDown((ev: any) => {
                    if (!(ev.event?.altKey || ev.event?.metaKey || ev.event?.ctrlKey)) return;
                    const pos = ev.target?.position;
                    const model = e.getModel?.();
                    if (!pos || !model) return;
                    const { root: r, index: idx, file: cur } = lookupRef.current;
                    if (!r || !idx) return;
                    const line = model.getLineContent(pos.lineNumber);
                    // Import paths resolve to the imported file.
                    const imp = line.match(/^\s*(Resource|Variables|Library)\s+(\S+)/);
                    if (imp && imp[2] && cur) {
                      const target = imp[2].replace(/^["']|["']$/g, "");
                      if (!target.includes("$") && !/^(https?:|\/|([A-Za-z]:))/.test(target)) {
                        api.resolveImportFile(cur, target).then((abs) => {
                          if (abs) openAt(abs, 1);
                        });
                        return;
                      }
                    }
                    const varRe = /[$@&%]\{[^}]*\}/g;
                    let m: RegExpExecArray | null;
                    while ((m = varRe.exec(line))) {
                      const vs = m.index + 1;
                      const ve = vs + m[0].length;
                      if (pos.column >= vs && pos.column <= ve) {
                        const v = idx.variables.find((x) => x.name === m![0]);
                        if (v) {
                          openAt(`${r}/${v.source}`.replace(/\/\//g, "/"), v.line);
                          return;
                        }
                      }
                    }
                    const low = line.toLowerCase();
                    const hit = idx.keywords
                      .filter((k) => k.name && low.includes(k.name.toLowerCase()))
                      .sort((a, b) => b.name.length - a.name.length)[0];
                    if (hit) openAt(`${r}/${hit.source}`.replace(/\/\//g, "/"), hit.line);
                    });
                  }}
                onChange={(v) => setContent(v ?? "")}
                options={{ minimap: { enabled: settings.editor.minimap }, wordWrap: settings.editor.wordWrap ? "on" : "off", fontSize: settings.editor.fontSize }}
              />
            ) : (
              <div className="empty-editor">
                <img className="brand-icon big" src="/app-icon.png" alt="EasyRF" />
                <div className="empty-title">No file open</div>
                <div className="muted">Pick a file from the explorer, or press <kbd>⌘K</kbd> to jump anywhere. <kbd>Ctrl/Cmd+Click</kbd> a keyword to jump to its definition.</div>
                <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
                  <button onClick={() => setBottom("search")}>Search files</button>
                  <button onClick={() => setShowPalette(true)}>⌘K palette</button>
                </div>
              </div>
            )}
          </div>
          <div className="bottom">
            <div className="bottomtabs">
              <button className={bottom === "run" ? "active" : ""} onClick={() => setBottom("run")}>Run</button>
              <button className={bottom === "results" ? "active" : ""} onClick={() => setBottom("results")}>Results</button>
              <button className={bottom === "search" ? "active" : ""} onClick={() => setBottom("search")}>Search</button>
              <button className={bottom === "terminal" ? "active" : ""} onClick={() => setBottom("terminal")}>Terminal</button>
              <button className={bottom === "stats" ? "active" : ""} onClick={() => setBottom("stats")}>Stats</button>
              <button className={bottom === "problems" ? "active" : ""} onClick={() => setBottom("problems")}>Problems ({diagnostics.length})</button>
            </div>
            <div className="bottombody">
              {bottom === "run" && <Runner root={root} settings={settings} config={projectConfig} onManage={() => setShowEnv(true)} runRequest={runRequest} onConsumedRun={() => setRunRequest(null)} />}
              {bottom === "results" && <Results root={root} onRerun={(r) => rerunHistory(r)} onRerunFailed={(xml, r) => rerunFailed(xml, r)} />}
              {bottom === "search" && <SearchPanel root={root} onJump={openAt} onChanged={async () => { await refreshTree(); if (file) { try { const t = await api.readFile(file); setContent(t); setSavedContent(t); setDiagnostics(await api.validateLayer(file)); } catch { /* ignore */ } } }} />}
              {bottom === "terminal" && <Terminal root={root} onChanged={() => refreshTree()} />}
              {bottom === "stats" && <StatsPanel key={`stats-${statsNonce}`} root={root} onJump={openAt} onRemove={(kind, name, rel) => removeUnused(kind, name, rel)} />}
              {bottom === "problems" && (diagnostics.length ? (<>
                <div style={{ marginBottom: 6 }}>
                  <button onClick={fixMissingImports} disabled={!file} title="Add missing Resource/Library/Variables imports for used keywords and variables">✨ Fix missing imports</button>
                </div>
                {diagnostics.map((d, i) => (
                  <div key={i} onClick={() => reveal(d.line)} title={`Jump to line ${d.line}`}
                    style={{ color: "var(--yellow)", fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer" }}>
                    ⚠ L{d.line}: {d.message}
                  </div>
                ))}
              </>) : <div className="muted">No layer violations in this file.</div>)}
            </div>
          </div>
        </div>

        <div className="side">
          <div className="sidetabs">
            <button className={side === "kw" ? "active" : ""} onClick={() => setSide("kw")}>Keywords / Vars</button>
            <button className={side === "ai" ? "active" : ""} onClick={() => setSide("ai")}>AI</button>
          </div>
          <div className="sidebody">
            {side === "kw" ? <RightPanel projectRoot={root} index={index} onReload={() => refreshIndex()} onInsert={onInsert} onGoto={openAt} onUsages={showUsages} onRename={renameKeyword} /> : <AiPanel settings={settings} currentFile={file} currentContent={content} />}
          </div>
        </div>
      </div>
      )}

      <StatusBar items={[
        { label: `📁 ${root ? root.split("/").slice(-1)[0] : "no project"}`, title: root || "no project open" },
        ...(projectConfig ? [{ label: `🧪 ${projectConfig.easyrf.run.env} · ${projectConfig.easyrf.run.variable_set}`, title: "env · variable set — open Env panel", onClick: () => setShowEnv(true) }] : []),
        ...(projectConfig ? [{ label: `🤖 ${projectConfig.easyrf.run.log_level}`, title: `log level · out: ${projectConfig.easyrf.run.output_dir} — open Env panel`, onClick: () => setShowEnv(true) }] : []),
        { label: `🔧 ${index?.keywords.length ?? 0} 📦 ${index?.variables.length ?? 0}`, title: "indexed keywords / variables — open panel", onClick: () => setSide("kw") },
        { label: `🐍 ${pyInfo}`, title: "python — open Env panel", onClick: () => setShowEnv(true) },
        { label: saving ? "saving…" : dirty ? "● unsaved" : "✓ saved", tone: (saving || dirty ? "warn" : "ok") as "warn" | "ok", title: "save state — click to save", onClick: () => save() },
      ]} />

      {showPalette && (
        <CommandPalette commands={paletteCommands} files={paletteFiles} keywords={paletteKws}
          onOpenFile={openFile} onGoto={openAt} onClose={() => setShowPalette(false)} />
      )}
      {usages && (
        <UsagesModal name={usages.name} hits={usages.hits} onJump={openAt} onClose={() => setUsages(null)} />
      )}
      {renamePreview && (
        <div className="modal-back" onClick={() => setRenamePreview(null)}>
          <div className="modal" style={{ width: 520 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 4px" }}>Rename “{renamePreview.oldName}” → “{renamePreview.newName}”</h3>
            <div className="muted" style={{ marginBottom: 8 }}>
              {renamePreview.hits.reduce((a, h) => a + h.replacements, 0)} occurrence(s) in {renamePreview.hits.length} file(s). Whole-token matches only.
            </div>
            <div style={{ maxHeight: 260, overflow: "auto" }}>
              {renamePreview.hits.map((h) => (
                <div key={h.file} className="kwrow" onClick={() => { setRenamePreview(null); openAt(`${root}/${h.file}`, 1); }} title="Open file">
                  📄 {h.file} <span className="src">{h.replacements}×</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
              <button onClick={() => setRenamePreview(null)}>Cancel</button>
              <button className="primary" onClick={confirmRename}>Rename {renamePreview.hits.reduce((a, h) => a + h.replacements, 0)}×</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" onClick={() => setToast("")} title="Dismiss">{toast}</div>
      )}
      {showBuilder && (
        <KeywordBuilder root={root} file={builderFile || file} index={index} onReloadIndex={() => refreshIndex()}
          onClose={() => setShowBuilder(false)}
          onSaved={(f) => { refreshTree(); openFile(f); setShowBuilder(false); }}
          onConfigSaved={setProjectConfig} />
      )}
      {showTestBuilder && (
        <TestBuilder root={root} defaultFile={builderTestFile} index={index} onReloadIndex={() => refreshIndex()}
          onClose={() => setShowTestBuilder(false)}
          onSaved={(f) => { refreshTree(); openFile(f); setShowTestBuilder(false); }}
          onConfigSaved={setProjectConfig} />
      )}
      {showWizard && <ProjectWizard onClose={() => setShowWizard(false)} onCreated={openRoot} />}
      {showEnv && projectConfig && (
        <ProjectSetupModal root={root} config={projectConfig}
          onSaved={setProjectConfig} onClose={() => setShowEnv(false)}
          onOpenFile={(p) => { setShowEnv(false); openFile(p); }} />
      )}
      {showSettings && <SettingsModal settings={settings} onChange={updateSettings} onClose={() => setShowSettings(false)} />}
    </div>
  );
}
