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
import type { ProjectConfig } from "./api";
import { open as openPath } from "@tauri-apps/plugin-shell";

export default function App() {
  const [root, setRoot] = useState("");
  const [tree, setTree] = useState<TreeNode | null>(null);
  const [pyInfo, setPyInfo] = useState("no python check yet");
  const [openFiles, setOpenFiles] = useState<string[]>([]);
  const [file, setFile] = useState("");
  const [content, setContent] = useState("// Open a project, then a file.");
  const [savedContent, setSavedContent] = useState("");
  const [diagnostics, setDiagnostics] = useState<string[]>([]);
  const [outline, setOutline] = useState<{ name: string; docType?: string; line: number }[]>([]);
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
  const monacoRef = useRef<any>(null);
  const lookupRef = useRef<{ root: string; index: {
    keywords: { name: string; source: string; docType?: string; line: number; args: string[] }[];
    variables: { name: string; source: string; line: number; value: string }[];
  } | null }>({ root: "", index: null });
  const [usages, setUsages] = useState<{ name: string; hits: { file: string; line: number; preview: string }[] } | null>(null);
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
  lookupRef.current = { root, index };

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
      setOutline((await api.parseFile(path)).keywords);
    } else {
      setDiagnostics([]);
      setOutline([]);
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
      const hits = await api.renameKeyword(root, name.trim(), next.trim());
      const total = hits.reduce((a, h) => a + h.replacements, 0);
      if (!hits.length) {
        showToast(`No occurrences of "${name.trim()}" found.`);
        return;
      }
      showToast(`Renamed to "${next.trim()}": ${total} occurrence(s) in ${hits.length} file(s).`);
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
              onReveal={revealInManager} onCopy={copyText} onDuplicate={duplicateFile} onNewKeyword={newKeywordHere} onNewTest={newTestHere} />
          ) : (
            <div style={{ color: "var(--muted)", padding: 8 }}>Open a project, or New from the musaned template.</div>
          )}
          {outline.length > 0 && (
            <div style={{ borderTop: "1px solid var(--border)", padding: 8, maxHeight: 180, overflow: "auto" }}>
              <div style={{ color: "var(--muted)", fontSize: 11 }}>OUTLINE (click to jump)</div>
              {outline.map((k) => (
                <div key={`${k.name}${k.line}`} className="tnode" title={k.docType ?? ""} onClick={() => reveal(k.line)}>◈ {k.name}</div>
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
                onMount={(e) => {
                  editorRef.current = e;
                  e.onMouseDown((ev: any) => {
                    if (!(ev.event?.altKey || ev.event?.metaKey || ev.event?.ctrlKey)) return;
                    const pos = ev.target?.position;
                    const model = e.getModel?.();
                    if (!pos || !model) return;
                    const { root: r, index: idx } = lookupRef.current;
                    if (!r || !idx) return;
                    const line = model.getLineContent(pos.lineNumber);
                    const varRe = /[$@&%]\{[^}]*\}/g;
                    let m: RegExpExecArray | null;
                    while ((m = varRe.exec(line))) {
                      const s = m.index + 1;
                      const en = s + m[0].length;
                      if (pos.column >= s && pos.column <= en) {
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
              {bottom === "run" && <Runner root={root} settings={settings} config={projectConfig} onManage={() => setShowEnv(true)} />}
              {bottom === "results" && <Results root={root} />}
              {bottom === "search" && <SearchPanel root={root} onJump={openAt} />}
              {bottom === "terminal" && <Terminal root={root} onChanged={() => refreshTree()} />}
              {bottom === "stats" && <StatsPanel root={root} onJump={openAt} />}
              {bottom === "problems" && (diagnostics.length ? diagnostics.map((d, i) => <div key={i} style={{ color: "var(--yellow)", fontFamily: "var(--mono)", fontSize: 12 }}>⚠ {d}</div>) : <div style={{ color: "var(--muted)" }}>No layer violations in this file.</div>)}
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
