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
import GitPanel from "./GitPanel";
import StatusBar from "./StatusBar";
import Welcome from "./Welcome";
import CommandPalette, { type PaletteCommand } from "./CommandPalette";
import LoadingScreen from "./LoadingScreen";
import KeywordBuilder from "./KeywordBuilder";
import TestBuilder from "./TestBuilder";
import StatsPanel from "./StatsPanel";
import UsagesModal from "./UsagesModal";
import ProjectWizard, { type TemplateId } from "./ProjectWizard";
import ProjectSetupModal from "./ProjectSetupModal";
import AiPanel from "./AiPanel";
import SettingsModal from "./SettingsModal";
import { I18nProvider, dirFor, makeT } from "./i18n";
import { loadSettings, saveSettings, DEFAULT_DOCK_LAYOUT, sanitizeDockLayout, type Settings, type DockLayout, type DockZone, type PanelId } from "./settings";
import { loadRecents, recordRecent, removeRecent, clearRecents, type RecentProject } from "./settings";
import type { Diag, ProjectConfig } from "./api";
import { open as openPath } from "@tauri-apps/plugin-shell";

export default function App() {
  const [settings, setSettingsState] = useState<Settings>(loadSettings);
  const lang = settings.locale.lang;
  const theme = settings.appearance.theme;
  const t = makeT(lang);
  const dir = dirFor(lang);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [theme, dir, lang]);

  function updateSettings(s: Settings) {
    setSettingsState(s);
    saveSettings(s);
    // Explorer git badges follow the new setting immediately.
    if (s.git.showTreeBadges) void refreshGitBadges();
    else setGitBadges(null);
  }
  function toggleTheme() {
    updateSettings({ ...settings, appearance: { theme: theme === "dark" ? "light" : "dark" } });
  }
  function setLang(l: "en" | "ar") {
    updateSettings({ ...settings, locale: { lang: l } });
  }
  const [root, setRoot] = useState("");
  const [tree, setTree] = useState<TreeNode | null>(null);
  const [pyInfo, setPyInfo] = useState(t("topbar.pyCheck"));
  const [openFiles, setOpenFiles] = useState<string[]>([]);
  const [file, setFile] = useState("");
  const [content, setContent] = useState(t("editor.placeholder"));
  const [savedContent, setSavedContent] = useState("");
  const [diagnostics, setDiagnostics] = useState<Diag[]>([]);
  const [outline, setOutline] = useState<{ kind: "kw" | "test"; name: string; docType?: string; line: number }[]>([]);
  // Root-relative import paths of the currently open file (for ✓ badges + drop checks).
  const [fileImports, setFileImports] = useState<string[]>([]);
  // Shared AI session key (memory only, never persisted) for AiPanel + GitPanel.
  const [aiKey, setAiKey] = useState("");
  // Repo-relative git change sets for explorer badges (null = off/unavailable).
  const [gitBadges, setGitBadges] = useState<{ staged: string[]; unstaged: string[]; untracked: string[] } | null>(null);
  const [runRequest, setRunRequest] = useState<{ suites: string[]; tests: string[]; vars: string[]; nonce: number } | null>(null);
  const [statsNonce, setStatsNonce] = useState(0);
  const [dockMenu, setDockMenu] = useState<{ id: PanelId; x: number; y: number } | null>(null);
  const [dragOverZone, setDragOverZone] = useState<DockZone | null>(null);
  const layout: DockLayout = useMemo(() => sanitizeDockLayout(settings.layout), [settings.layout]);

  function setLayout(next: DockLayout) {
    updateSettings({ ...settings, layout: sanitizeDockLayout(next) });
  }

  function panelZone(id: PanelId): DockZone {
    return (["left", "right", "bottom"] as DockZone[]).find((z) => layout.zones[z].includes(id)) ?? "bottom";
  }

  function focusPanel(id: PanelId) {
    const zone = panelZone(id);
    if (layout.active[zone] === id) return;
    setLayout({ ...layout, active: { ...layout.active, [zone]: id } });
  }

  function movePanel(id: PanelId, to: DockZone, index?: number) {
    const zones: Record<DockZone, PanelId[]> = {
      left: layout.zones.left.filter((p) => p !== id),
      right: layout.zones.right.filter((p) => p !== id),
      bottom: layout.zones.bottom.filter((p) => p !== id),
    };
    const fromZone = (Object.keys(layout.zones) as DockZone[]).find((z) => layout.zones[z].includes(id));
    const fromIdx = fromZone ? layout.zones[fromZone].indexOf(id) : -1;
    let idx = index ?? zones[to].length;
    if (fromZone === to && fromIdx >= 0 && fromIdx < idx) idx -= 1;
    idx = Math.max(0, Math.min(idx, zones[to].length));
    zones[to].splice(idx, 0, id);
    const active = { ...layout.active };
    for (const z of ["left", "right", "bottom"] as DockZone[]) {
      if (zones[z].length && !zones[z].includes(active[z])) active[z] = zones[z][zones[z].length - 1];
    }
    if (zones[to].length) active[to] = id;
    setLayout({ zones, active });
    setDockMenu(null);
    setDragOverZone(null);
  }

  function resetLayout() {
    setLayout(DEFAULT_DOCK_LAYOUT);
  }

  function activeOf(zone: DockZone): PanelId | undefined {
    const tabs = layout.zones[zone];
    if (!tabs.length) return undefined;
    return tabs.includes(layout.active[zone]) ? layout.active[zone] : tabs[0];
  }

  function panelTitle(id: PanelId): string {
    switch (id) {
      case "explorer": return t("dock.explorer");
      case "keywords": return t("side.keywordsVars");
      case "ai": return t("side.ai");
      case "run": return t("tabs.run");
      case "results": return t("tabs.results");
      case "search": return t("tabs.search");
      case "terminal": return t("tabs.terminal");
      case "git": return t("tabs.git");
      case "stats": return t("tabs.stats");
      case "problems": return `${t("tabs.problems")} (${problemsCount})`;
    }
  }
  const [showWizard, setShowWizard] = useState(false);
  const [wizardPreset, setWizardPreset] = useState<TemplateId | null>(null);

  function openWizard(preset?: TemplateId) {
    setWizardPreset(preset ?? null);
    setShowWizard(true);
  }
  const [showSettings, setShowSettings] = useState(false);
  const [showEnv, setShowEnv] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [builderFile, setBuilderFile] = useState("");
  const [showTestBuilder, setShowTestBuilder] = useState(false);
  const [builderTestFile, setBuilderTestFile] = useState("");
  const providersRef = useRef(false);
  const lookupRef = useRef<{ root: string; file: string; index: {
    keywords: { name: string; source: string; docType?: string; line: number; args: string[]; doc?: string }[];
    variables: { name: string; source: string; line: number; value: string }[];
  } | null }>({ root: "", file: "", index: null });
  const [usages, setUsages] = useState<{ name: string; hits: { file: string; line: number; preview: string }[] } | null>(null);
  const [projectDiags, setProjectDiags] = useState<{ file: string; diagnostics: Diag[] }[] | null>(null);
  const problemsCount = diagnostics.length + (projectDiags?.reduce((a, g) => a + g.diagnostics.length, 0) ?? 0);
  const [validating, setValidating] = useState(false);
  const [renamePreview, setRenamePreview] = useState<{ oldName: string; newName: string; kind: "keyword" | "variable"; hits: { file: string; replacements: number }[] } | null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4000);
  }
  const [recents, setRecents] = useState<RecentProject[]>(loadRecents);
  const [projectConfig, setProjectConfig] = useState<ProjectConfig | null>(null);
  const [opening, setOpening] = useState<{ path: string; stage: number; error?: string } | null>(null);
  const editorRef = useRef<any>(null);
  const cursorDisp = useRef<any>(null);
  const [cursorLine, setCursorLine] = useState(1);
  const pendingLine = useRef<number | null>(null);
  const dirty = content !== savedContent;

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
    keywords: { name: string; source: string; docType?: string; line: number; args: string[]; doc?: string }[];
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
    const t0 = Date.now();
    const finish = () => {
      const wait = Math.max(0, 600 - (Date.now() - t0));
      setTimeout(() => setOpening(null), wait);
    };
    setOpening({ path, stage: 0 });
    try {
      const treeData = await api.listTree(path);
      setTree(treeData);
      setOpening({ path, stage: 1 });
      try {
        setProjectConfig(await api.readProjectConfig(path));
      } catch {
        setProjectConfig(null);
      }
      setRoot(path);
      setOpenFiles([]);
      setFile("");
      setContent(t("editor.placeholder"));
      setSavedContent(t("editor.placeholder"));
      setDiagnostics([]);
      setOutline([]);
      setRecents(recordRecent(path));
      setOpening({ path, stage: 2 });
      await refreshIndex(path);
      void refreshGitBadges(path);
    } catch (e: any) {
      setOpening({ path, stage: -1, error: String(e?.message ?? e) });
      return;
    }
    finish();
    // Background health check: layer violations + dead code (quiet when clean).
    api.projectStats(path).then(async (s) => {
      try {
        const unused = await api.findUnused(path);
        const problems = (s.violation_total ?? 0) + unused.length;
        if (problems > 0) {
          showToast(t("toast.health", { v: s.violation_total, u: unused.length }));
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
    setContent(t("editor.placeholder"));
    setSavedContent(t("editor.placeholder"));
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
      const p = prompt(t("dlg.projectRoot"));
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
      prompt(t("dlg.copyPath"), text);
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
          setContent(t("editor.openFile"));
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
    if (path.endsWith(".resource") || path.endsWith(".robot") || path.endsWith(".py")) {
      const isRobot = path.endsWith(".resource") || path.endsWith(".robot");
      setDiagnostics(isRobot ? await api.validateLayer(path) : []);
      const parsed = await api.parseFile(path);
      setFileImports(parsed.imports.map((i) => i.path.replace(/\\/g, "/")));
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
      setFileImports([]);
    }
  }

  async function duplicateTest(testName: string) {
    if (!root || !file.endsWith(".robot")) return;
    if (dirty) await persist(file, content);
    try {
      const block = await api.getTestBlock(file, testName);
      if (!block) {
        showToast(t("toast.testNotFound", { n: testName }));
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
      showToast(t("toast.duplicated", { n: copy }));
    } catch (e: any) {
      showToast(String(e));
    }
  }

  async function duplicateKeyword(kwName: string) {
    if (!root || file.endsWith(".py")) return;
    if (dirty) await persist(file, content);
    try {
      const block = await api.getKeywordBlock(file, kwName);
      if (!block) {
        showToast(t("toast.testNotFound", { n: kwName }));
        return;
      }
      const existing = new Set(outline.filter((o) => o.kind === "kw").map((o) => o.name));
      let copy = `${kwName} Copy`;
      for (let i = 2; existing.has(copy); i++) copy = `${kwName} Copy ${i}`;
      const lines = block.split("\n");
      lines[0] = copy;
      await api.upsertKeywordInFile(file, null, lines.join("\n"));
      await refreshTree();
      await openFile(file);
      showToast(t("toast.duplicated", { n: copy }));
    } catch (e: any) {
      showToast(String(e));
    }
  }

  function runCurrentFile() {
    if (!root || !file.endsWith(".robot")) return;
    const rel = file.replace(root.replace(/\/$/, ""), "").replace(/^[/\\]/, "");
    setRunRequest({ suites: [rel], tests: [], vars: [], nonce: Date.now() });
    focusPanel("run");
  }

  // Test containing the cursor (outline order defines block extents).
  const cursorTest = useMemo(() => {
    if (!file.endsWith(".robot")) return null;
    const sorted = [...outline].sort((a, b) => a.line - b.line);
    let cur: string | null = null;
    for (const o of sorted) {
      if (o.line > cursorLine) break;
      cur = o.kind === "test" ? o.name : null;
    }
    return cur;
  }, [outline, cursorLine, file]);

  function runSingleTest(testName: string, suiteFile?: string) {
    const target = suiteFile ?? (file.endsWith(".robot") ? file : "");
    if (!root || !target) return;
    const rel = target.replace(root.replace(/\/$/, ""), "").replace(/^[/\\]/, "");
    setRunRequest({ suites: [rel], tests: [testName], vars: [], nonce: Date.now() });
    focusPanel("run");
  }

  function rerunHistory(r: { suites: string[]; vars: string[] }) {
    if (!root) return;
    setRunRequest({ suites: r.suites.length ? r.suites : ["Tests"], tests: [], vars: r.vars ?? [], nonce: Date.now() });
    focusPanel("run");
  }

  function rerunSuite(suiteName: string) {
    if (!root || !suiteName.trim() || !tree) return;
    const base = root.replace(/\/$/, "");
    const matches: { rel: string; depth: number }[] = [];
    const visit = (n: TreeNode, depth: number) => {
      const rel = n.path.startsWith(base) ? n.path.slice(base.length).replace(/^[/\\]/, "") : n.path;
      if (n.is_dir) {
        if (n.name === suiteName) matches.push({ rel, depth });
        for (const c of n.children ?? []) visit(c, depth + 1);
      } else if (n.name.endsWith(".robot") && n.name.slice(0, -".robot".length) === suiteName) {
        matches.push({ rel, depth });
      }
    };
    visit(tree, 0);
    matches.sort((a, b) => a.depth - b.depth);
    const hit = matches[0];
    if (!hit) {
      showToast(t("toast.suiteNotFound", { n: suiteName }));
      return;
    }
    setRunRequest({ suites: [hit.rel], tests: [], vars: [], nonce: Date.now() });
    focusPanel("run");
  }

  async function rerunFailed(xml: string, r: { suites: string[]; vars: string[] }) {
    if (!root) return;
    try {
      const names = await api.failedTests(xml);
      if (!names.length) {
        showToast(t("toast.noFailed"));
        return;
      }
      setRunRequest({ suites: r.suites.length ? r.suites : ["Tests"], tests: names, vars: r.vars ?? [], nonce: Date.now() });
      focusPanel("run");
    } catch (e: any) {
      showToast(String(e));
    }
  }

  async function refreshGitBadges(proj?: string) {
    const r = proj ?? root;
    if (!r || !settings.git.showTreeBadges) {
      if (!settings.git.showTreeBadges) setGitBadges(null);
      return;
    }
    try {
      const s = await api.gitStatus(r);
      setGitBadges({ staged: s.staged.map((f) => f.path), unstaged: s.unstaged.map((f) => f.path), untracked: s.untracked });
    } catch {
      setGitBadges(null);
    }
  }

  async function fixMissingImports() {
    if (!root || !file) return;
    if (dirty) await persist(file, content);
    try {
      const stmts = await api.importsForBody(root, file, content);
      if (!stmts.length) {
        showToast(t("toast.noMissing"));
        return;
      }
      const added = await api.applyImportStatements(file, stmts);
      const text = await api.readFile(file);
      setContent(text);
      setSavedContent(text);
      const addedPaths = added.map((s) => s.split(/\s+/).pop()?.replace(/\\/g, "/") ?? "").filter(Boolean);
      if (addedPaths.length) setFileImports((p) => [...new Set([...p, ...addedPaths])]);
      setDiagnostics(await api.validateLayer(file));
      showToast(t("toast.importsAdded", { n: added.length, l: added.join(", ") }));
    } catch (e: any) {
      showToast(String(e));
    }
  }

  async function validateWholeProject() {
    if (!root || validating) return;
    setValidating(true);
    try {
      const out = await api.validateProject(root);
      setProjectDiags(out);
      if (!out.length) showToast(t("toast.projectClean"));
      else focusPanel("problems");
    } catch (e: any) {
      showToast(String(e));
    } finally {
      setValidating(false);
    }
  }

  async function removeUnused(kind: string, name: string, relSource: string) {
    if (!root) return;
    if (!confirm(t("dlg.deleteBlock", { kind, name, src: relSource }))) return;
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
    { id: "open", title: t("cmd.open"), hint: "folder", run: () => browseOpen() },
    { id: "new-proj", title: t("cmd.new"), run: () => openWizard() },
    { id: "close", title: t("cmd.close"), run: () => closeProject() },
    { id: "save", title: t("cmd.save"), hint: "⌘S", run: () => save() },
    { id: "palette-new-file", title: t("cmd.newFile"), run: async () => {
      const n = prompt(t("dlg.fileName"));
      if (n && root) { await api.createFile(`${root}/${n}`); await refreshTree(); }
    } },
    { id: "new-kw", title: t("cmd.newKw"), hint: "name, doc, args, returns", run: () => file && openBuilder() },
    { id: "new-test", title: t("cmd.newTest"), hint: "docs, tags, setup, steps, teardown", run: () => root && openTestBuilder() },
    { id: "run", title: t("cmd.run"), hint: "suites", run: () => focusPanel("run") },
    { id: "results", title: t("cmd.results"), run: () => focusPanel("results") },
    { id: "search", title: t("cmd.search"), run: () => focusPanel("search") },
    { id: "terminal", title: t("cmd.terminal"), run: () => focusPanel("terminal") },
    { id: "problems", title: t("cmd.problems"), run: () => focusPanel("problems") },
    { id: "reindex", title: t("cmd.reindex"), run: () => refreshIndex() },
    { id: "organize", title: t("cmd.organize"), hint: "dedupe + drop unused", run: () => organizeCurrentFile() },
    { id: "stats", title: t("cmd.stats"), run: () => focusPanel("stats") },
    { id: "reset-layout", title: t("cmd.resetLayout"), hint: "docks", run: () => resetLayout() },
    { id: "env", title: t("cmd.env"), hint: "easyrf.toml", run: () => setShowEnv(true) },
    { id: "theme", title: theme === "dark" ? t("topbar.theme.light") : t("topbar.theme.dark"), hint: "theme", run: () => toggleTheme() },
    { id: "lang", title: lang === "en" ? t("topbar.lang.title") : t("topbar.lang.title.ar"), hint: lang === "en" ? "عربي" : "EN", run: () => setLang(lang === "en" ? "ar" : "en") },
    { id: "settings", title: t("cmd.settings"), run: () => setShowSettings(true) },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [root, file, content, lang, theme]);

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
        setContent(t("editor.openFile"));
      }
    }
  }

  async function onInsert(text: string, source?: string) {
    if (!file) {
      showToast(t("toast.dropNoFile"));
      return;
    }
    const appendPlain = (base: string) => (base.endsWith("\n") ? `${base}${text}\n` : `${base}\n${text}\n`);
    if (!source) {
      setContent(appendPlain(content));
      return;
    }
    try {
      // Memory-only: backend computes the import, skips it when the buffer
      // already has it, and returns the full new buffer incl. the dropped line.
      const r = await api.prepareInsert(content, source, undefined, text);
      setContent(r.content);
      const rel = r.statement.split(/\s+/).pop()?.replace(/\\/g, "/") ?? "";
      if (rel && !fileImports.includes(rel)) setFileImports((p) => (p.includes(rel) ? p : [...p, rel]));
      // Toast only when something was actually added — the ✓ badge already
      // covers the already-imported case.
      if (!r.alreadyImported) showToast(t("toast.importAdded", { s: r.statement.trim() }));
    } catch (e: any) {
      // Fallback: still insert the keyword text so the drop is never lost.
      setContent(appendPlain(content));
      showToast(String(e));
    }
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
    const next = prompt(t("dlg.renameTo", { n: name.trim() }), name.trim());
    if (!next || !next.trim() || next.trim() === name.trim()) return;
    try {
      const hits = await api.renameKeyword(root, name.trim(), next.trim(), true);
      if (!hits.length) {
        showToast(t("toast.noOccur", { n: name.trim() }));
        return;
      }
      setRenamePreview({ oldName: name.trim(), newName: next.trim(), kind: "keyword", hits });
    } catch (e: any) {
      showToast(String(e));
    }
  }

  async function renameVariable(name: string) {
    if (!root || !name.trim()) return;
    const next = prompt(t("dlg.renameTo", { n: name.trim() }), name.trim());
    if (!next || !next.trim() || next.trim() === name.trim()) return;
    try {
      const hits = await api.renameVariable(root, name.trim(), next.trim(), true);
      if (!hits.length) {
        showToast(t("toast.noOccur", { n: name.trim() }));
        return;
      }
      setRenamePreview({ oldName: name.trim(), newName: next.trim(), kind: "variable", hits });
    } catch (e: any) {
      showToast(String(e));
    }
  }

  async function confirmRename() {
    if (!renamePreview) return;
    const { oldName, newName, kind } = renamePreview;
    setRenamePreview(null);
    try {
      const hits = kind === "variable"
        ? await api.renameVariable(root, oldName, newName, false)
        : await api.renameKeyword(root, oldName, newName, false);
      const total = hits.reduce((a, h) => a + h.replacements, 0);
      showToast(t("toast.renamed", { n: newName, c: total, f: hits.length }));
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
      showToast(r.removed.length ? t("toast.organized", { l: r.removed.join(", ") }) : t("toast.organizedClean"));
    } catch (e: any) {
      showToast(String(e));
    }
  }

  // ---- dockable panels (explorer / tools can live in left, right or bottom) ----
  function renderExplorer() {
    return (
      <>
        {tree ? (
          <Tree root={root} tree={tree} activeFile={file} gitBadges={gitBadges} onOpen={openFile} onRefresh={refreshTree}
            onReveal={revealInManager} onCopy={copyText} onDuplicate={duplicateFile} onNewKeyword={newKeywordHere} onNewTest={newTestHere} onNotify={showToast} />
        ) : (
          <div style={{ color: "var(--muted)", padding: 8 }}>{t("explorer.openHint")}</div>
        )}
        {outline.length > 0 && (
          <div style={{ borderTop: "1px solid var(--border)", padding: 8, maxHeight: 180, overflow: "auto" }}>
            <div style={{ color: "var(--muted)", fontSize: 11 }}>{t("explorer.outline")}{file.endsWith(".robot") ? t("explorer.outline.tests") : ""}</div>
            {outline.map((k) => (
              <div key={`${k.kind}${k.name}${k.line}`} className="tnode" title={k.docType ?? (k.kind === "test" ? "Test case" : "")} onClick={() => reveal(k.line)}>
                {k.kind === "test" ? "🧪" : "◈"} {k.name}
                {k.kind === "test" && (
                  <span style={{ marginInlineStart: 6, opacity: 0.7 }}>
                      <span title={t("tip.runTest", { n: k.name })} style={{ cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); runSingleTest(k.name); }}>▶</span>
                      <span title={t("tip.duplicateTest", { n: k.name })} style={{ cursor: "pointer", marginInlineStart: 4 }} onClick={(e) => { e.stopPropagation(); duplicateTest(k.name); }}>⧉</span>
                    </span>
                )}
                {k.kind === "kw" && !file.endsWith(".py") && (
                  <span style={{ marginInlineStart: 6, opacity: 0.7 }}>
                      <span title={t("tip.duplicateKeyword", { n: k.name })} style={{ cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); duplicateKeyword(k.name); }}>⧉</span>
                    </span>
                )}
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  function renderProblems() {
    return (
      <>
        <div style={{ marginBottom: 6, display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button onClick={fixMissingImports} disabled={!file} title={t("tip.fixImports")}>{t("bottom.problems.fix")}</button>
          <button onClick={validateWholeProject} disabled={!root || validating} title={t("tip.validateProject")}>
            {validating ? t("bottom.problems.validating") : t("bottom.problems.validate")}
          </button>
        </div>
        {diagnostics.map((d, i) => (
          <div key={`cur${i}`} onClick={() => reveal(d.line)} title={t("tip.jumpToLine", { n: d.line })}
            style={{ color: "var(--yellow)", fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer" }}>
            ⚠ L{d.line}: {d.message}
          </div>
        ))}
        {projectDiags && (
          projectDiags.length === 0 ? (
            <div className="muted">{t("bottom.problems.projectClean")}</div>
          ) : (
            projectDiags.map((g) => (
              <div key={g.file} style={{ marginTop: 4 }}>
                <div className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12 }}>📄 {g.file} ({g.diagnostics.length})</div>
                {g.diagnostics.map((d, i) => (
                  <div key={i} onClick={() => openAt(`${root.replace(/\/$/, "")}/${g.file}`, d.line)} title={t("tip.jumpToLine", { n: d.line })}
                    style={{ color: "var(--yellow)", fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer", marginInlineStart: 12 }}>
                    ⚠ L{d.line}: {d.message}
                  </div>
                ))}
              </div>
            ))
          )
        )}
        {!diagnostics.length && !projectDiags && <div className="muted">{t("bottom.problems.none")}</div>}
      </>
    );
  }

  function renderPanel(id: PanelId) {
    switch (id) {
      case "explorer": return renderExplorer();
      case "keywords": return <RightPanel projectRoot={root} index={index} importedSources={fileImports} onReload={() => refreshIndex()} onInsert={onInsert} onGoto={openAt} onUsages={showUsages} onRename={renameKeyword} onRenameVar={renameVariable} />;
      case "ai": return <AiPanel settings={settings} currentFile={file} currentContent={content} diagnostics={diagnostics.map((d) => `L${d.line}: ${d.message}`)} sessionKey={aiKey} onSessionKey={setAiKey} />;
      case "run": return <Runner root={root} settings={settings} config={projectConfig} onManage={() => setShowEnv(true)} runRequest={runRequest} onConsumedRun={() => setRunRequest(null)} onFinished={(s) => {
        if (s) {
          showToast(t("toast.runDone", { p: s.passed, f: s.failed, s: s.skipped }));
          focusPanel("results");
        }
      }} />;
      case "results": return <Results root={root} onRerun={(r) => rerunHistory(r)} onRerunFailed={(xml, r) => rerunFailed(xml, r)} onRerunSuite={rerunSuite} />;
      case "search": return <SearchPanel root={root} onJump={openAt} onChanged={async () => { await refreshTree(); if (file) { try { const tt = await api.readFile(file); setContent(tt); setSavedContent(tt); setDiagnostics(await api.validateLayer(file)); } catch { /* ignore */ } } }} />;
      case "terminal": return <Terminal root={root} onChanged={() => refreshTree()} />;
      case "git": return <GitPanel root={root} ai={{ provider: settings.ai.provider, endpoint: settings.ai.endpoint, model: settings.ai.model, key: aiKey }} onChanged={async () => { await refreshTree(); void refreshGitBadges(); if (file) { try { const tt = await api.readFile(file); setContent(tt); setSavedContent(tt); setDiagnostics(await api.validateLayer(file)); } catch { /* ignore */ } } }} />;
      case "stats": return <StatsPanel key={`stats-${statsNonce}`} root={root} onJump={openAt} onRemove={(kind, name, rel) => removeUnused(kind, name, rel)} />;
      case "problems": return renderProblems();
    }
  }

  function zoneLabel(z: DockZone): string {
    return z === "left" ? t("dock.left") : z === "right" ? t("dock.right") : t("dock.bottom");
  }

  function openDockMenu(id: PanelId, x: number, y: number) {
    setDockMenu({ id, x, y });
  }

  function isPanelDrag(e: React.DragEvent): boolean {
    try {
      return Array.from(e.dataTransfer.types).includes("application/x-easyrf-panel");
    } catch {
      return false;
    }
  }

  function dropIndex(zone: DockZone, clientX: number, barEl: HTMLElement | null): number {
    const tabs = layout.zones[zone];
    if (!barEl) return tabs.length;
    const btns = Array.from(barEl.querySelectorAll("[data-panel-tab]")) as HTMLElement[];
    if (!btns.length) return tabs.length;
    const rtl = getComputedStyle(barEl).direction === "rtl";
    for (let i = 0; i < btns.length; i++) {
      const r = btns[i].getBoundingClientRect();
      const mid = r.left + r.width / 2;
      if (!rtl ? clientX < mid : clientX > mid) return i;
    }
    return tabs.length;
  }

  function onTabBarDragOver(e: React.DragEvent, zone: DockZone) {
    if (!isPanelDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverZone(zone);
  }

  function onTabBarDrop(e: React.DragEvent, zone: DockZone) {
    const id = e.dataTransfer.getData("application/x-easyrf-panel") as PanelId;
    if (!id) return;
    e.preventDefault();
    e.stopPropagation();
    const bar = (e.currentTarget as HTMLElement).closest(".docktabbar") as HTMLElement | null ?? (e.currentTarget as HTMLElement);
    movePanel(id, zone, dropIndex(zone, e.clientX, bar));
  }

  function onDockDragOver(e: React.DragEvent, zone: DockZone) {
    if (!isPanelDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverZone(zone);
  }

  function onDockDrop(e: React.DragEvent, zone: DockZone) {
    const id = e.dataTransfer.getData("application/x-easyrf-panel") as PanelId;
    if (!id) return;
    e.preventDefault();
    movePanel(id, zone);
  }

  function renderDockTabs(zone: DockZone, tabsClass: string) {
    const tabs = layout.zones[zone];
    const active = activeOf(zone) ?? tabs[0];
    return (
      <div
        className={`${tabsClass} docktabbar${dragOverZone === zone ? " drop-hint" : ""}`}
        onDragOver={(e) => onTabBarDragOver(e, zone)}
        onDragLeave={() => setDragOverZone((z) => (z === zone ? null : z))}
        onDrop={(e) => onTabBarDrop(e, zone)}
      >
        {tabs.map((id) => (
          <span key={id} style={{ display: "inline-flex", alignItems: "center" }}>
            <button
              data-panel-tab={id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("application/x-easyrf-panel", id);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragEnd={() => setDragOverZone(null)}
              className={id === active ? "active" : ""}
              onClick={() => focusPanel(id)}
              title={panelTitle(id)}
              onContextMenu={(e) => { e.preventDefault(); openDockMenu(id, e.clientX, e.clientY); }}
            >{panelTitle(id)}</button>
          </span>
        ))}
      </div>
    );
  }

  return (
    <I18nProvider value={{ lang, t }}>
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <div className="topbar" data-tauri-drag-region>
        <img className="brand-icon" src="/app-icon.png" alt="EasyRF" />
        <div className="brand">Easy<span>RF</span></div>
        <span style={{ flex: "1 0 auto" }} />
        <button onClick={browseOpen} title={t("tip.openFolder")}>{t("topbar.open")}</button>
        <button onClick={() => openWizard()} title={t("tip.newProject")}>{t("topbar.new")}</button>
        {root && (
          <>
            <span className="topbar-sep" />
            <button onClick={save} disabled={!file || !dirty} title={t("tip.saveFile")}>{dirty ? t("topbar.save.dot") : t("topbar.save")}</button>
            <button onClick={() => openBuilder()} disabled={!file} title={t("tip.kwBuilder")}>{t("topbar.newKeyword")}</button>
            <button onClick={() => openTestBuilder()} disabled={!root} title={t("tip.testBuilder")}>{t("topbar.newTest")}</button>
            <span className="topbar-sep" />
            <button onClick={() => setShowEnv(true)} disabled={!root} title={t("tip.envPanel")}>{t("topbar.env")}</button>
          </>
        )}
        <button onClick={toggleTheme} title={theme === "dark" ? t("topbar.theme.light") : t("topbar.theme.dark")}>{theme === "dark" ? t("topbar.theme.light") : t("topbar.theme.dark")}</button>
        <span className="seg" role="group" aria-label="Language">
          <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")} title="English (LTR)">EN</button>
          <button className={lang === "ar" ? "on" : ""} onClick={() => setLang("ar")} title={lang === "ar" ? t("topbar.lang.title.ar") : t("topbar.lang.title")}>عربي</button>
        </span>
        <button onClick={() => setShowSettings(true)} title={t("tip.settings")}>⚙</button>
        <button onClick={() => setShowPalette(true)} title={t("tip.palette")}>⌘K</button>
        {root && <button onClick={closeProject} title={t("tip.closeProject")}>✕</button>}
      </div>

      {opening ? (
        <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
          <LoadingScreen
            title={t("loading.opening")}
            subtitle={opening.path.split("/").slice(-1)[0] || opening.path}
            stages={[t("loading.stageTree"), t("loading.stageConfig"), t("loading.stageIndex")].map((label, i) => ({
              label,
              state: (i < opening.stage ? "done" : i === opening.stage ? "active" : "pending") as "done" | "active" | "pending",
            }))}
            error={opening.error ?? null}
            onRetry={() => openRoot(opening.path)}
            onClose={() => setOpening(null)}
          />
        </div>
      ) : !root ? (
        <div style={{ flex: 1, minHeight: 0 }}>
          <Welcome
            recents={recents}
            onOpen={openRoot}
            onBrowse={browseOpen}
            onNew={(tpl) => openWizard(tpl)}
            onRemove={(p) => setRecents(removeRecent(p))}
            onClear={() => setRecents(clearRecents())}
          />
        </div>
      ) : (
      <div className="workbench">
        {layout.zones.left.length > 0 && (
          <div
            className="explorer"
            onDragOver={(e) => onDockDragOver(e, "left")}
            onDragLeave={(e) => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setDragOverZone(null); }}
            onDrop={(e) => onDockDrop(e, "left")}
          >
            {renderDockTabs("left", "bottomtabs")}
            <div className="dockbody">{renderPanel(activeOf("left")!)}</div>
          </div>
        )}

        <div className="center">
          <div className="tabs">
            {openFiles.map((p) => (
              <div key={p} className={`tab${p === file ? " active" : ""}`} onClick={() => openFile(p)} title={p}>
                {p.split("/").slice(-1)}{dirty && p === file ? " ●" : ""} <span onClick={(e) => { e.stopPropagation(); closeTab(p); }} style={{ opacity: 0.6 }}>✕</span>
              </div>
            ))}
          </div>
          <div className="diagbar">
            <span>{file || t("diag.noFile")}</span>
            {file.endsWith(".robot") && (
              <button onClick={runCurrentFile} title={t("tip.runFile", { n: file.split("/").pop() ?? file })} style={{ marginInlineStart: 6 }}>▶</button>
            )}
            {cursorTest && (
              <button onClick={() => runSingleTest(cursorTest)} title={t("tip.runCursorTest", { n: cursorTest })} style={{ marginInlineStart: 4 }}>▶🧪</button>
            )}
            {diagnostics.length === 0 ? <span className="ok">{t("diag.layersOk")}</span> : <span className="warn">⚠ {diagnostics.length} {t("diag.layerIssues")}</span>}
            <span style={{ flex: 1 }} />
            <span title={t("tip.autosave")}>{saving ? t("diag.saving") : dirty ? (settings.autosave.enabled ? t("diag.unsavedAutosave") : t("diag.unsaved")) : t("diag.saved")}</span>
          </div>
          <div className="editorwrap">
            {file ? (
              <Editor
                height="100%"
                theme={theme === "light" ? "vs" : "vs-dark"}
                language={file.endsWith(".py") ? "python" : "robotframework"}
                value={content}
                onMount={(e, mon) => {
                  editorRef.current = e;
                  try { cursorDisp.current?.dispose?.(); } catch { /* ignore */ }
                  cursorDisp.current = e.onDidChangeCursorPosition?.((ev: any) => {
                    if (ev?.position?.lineNumber) setCursorLine(ev.position.lineNumber);
                  });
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
                              documentation: [k.doc, k.args?.length ? `Arguments: ${k.args.join("  ")}` : "", k.source].filter(Boolean).join("\n\n"),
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
                        const doc = best.doc ? `\n\n${best.doc}` : "";
                        return {
                          range: new mon.Range(position.lineNumber, bestSpan[0], position.lineNumber, bestSpan[1]),
                          contents: [{ value: `**${best.name}**\n\n${best.docType ?? "Keyword"}${args}${doc}\n\n${best.source}:${best.line}\n\n\u2318/\u231d+Click to jump` }],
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
                <div className="empty-card">
                  <img className="brand-icon big" src="/app-icon.png" alt="EasyRF" />
                  <div className="empty-title">{t("empty.title")}</div>
                  <div className="muted">{t("empty.hint")}</div>
                  <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
                    <button onClick={() => focusPanel("search")}>{t("empty.search")}</button>
                    <button onClick={() => setShowPalette(true)}>{t("empty.palette")}</button>
                  </div>
                </div>
              </div>
            )}
          </div>
          {layout.zones.bottom.length > 0 && (
          <div
            className="bottom"
            onDragOver={(e) => onDockDragOver(e, "bottom")}
            onDragLeave={(e) => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setDragOverZone(null); }}
            onDrop={(e) => onDockDrop(e, "bottom")}
          >
            {renderDockTabs("bottom", "bottomtabs")}
            <div className="bottombody">
              {renderPanel(activeOf("bottom")!)}
            </div>
          </div>
          )}
        </div>

        {layout.zones.right.length > 0 && (
        <div
          className="side"
          onDragOver={(e) => onDockDragOver(e, "right")}
          onDragLeave={(e) => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setDragOverZone(null); }}
          onDrop={(e) => onDockDrop(e, "right")}
        >
          {renderDockTabs("right", "sidetabs")}
          <div className="sidebody">
            {renderPanel(activeOf("right")!)}
          </div>
        </div>
        )}
      </div>
      )}

      <StatusBar items={[
        { label: `📁 ${root ? root.split("/").slice(-1)[0] : t("topbar.noProject")}`, title: root || "no project open" },
        ...(projectConfig ? [{ label: `🧪 ${projectConfig.easyrf.run.env} · ${projectConfig.easyrf.run.variable_set}`, title: "env · variable set — open Env panel", onClick: () => setShowEnv(true) }] : []),
        ...(projectConfig ? [{ label: `🤖 ${projectConfig.easyrf.run.log_level}`, title: `log level · out: ${projectConfig.easyrf.run.output_dir} — open Env panel`, onClick: () => setShowEnv(true) }] : []),
        { label: `🔧 ${index?.keywords.length ?? 0} 📦 ${index?.variables.length ?? 0}`, title: "indexed keywords / variables — open panel", onClick: () => focusPanel("keywords") },
        { label: `🐍 ${pyInfo}`, title: "python — open Env panel", onClick: () => setShowEnv(true) },
        { label: saving ? t("diag.saving") : dirty ? t("diag.unsaved") : t("diag.saved"), tone: (saving || dirty ? "warn" : "ok") as "warn" | "ok", title: "save state — click to save", onClick: () => save() },
      ]} />

      {showPalette && (
        <CommandPalette commands={paletteCommands} files={paletteFiles} keywords={paletteKws}
          onOpenFile={openFile} onGoto={openAt} onClose={() => setShowPalette(false)} />
      )}
      {dockMenu && (
        <>
          <div className="dock-menu-veil" onClick={() => setDockMenu(null)} onContextMenu={(e) => { e.preventDefault(); setDockMenu(null); }} />
          <div
            className="dock-menu"
            style={{ left: Math.min(dockMenu.x, window.innerWidth - 190), top: Math.min(dockMenu.y, window.innerHeight - 160) }}
          >
            <div className="dock-menu-head">{panelTitle(dockMenu.id)} · {t("dock.moveTo")}</div>
            {(["left", "right", "bottom"] as DockZone[]).filter((z) => z !== panelZone(dockMenu.id)).map((z) => (
              <button key={z} onClick={() => movePanel(dockMenu.id, z)}>{zoneLabel(z)}</button>
            ))}
          </div>
        </>
      )}
      {usages && (
        <UsagesModal name={usages.name} hits={usages.hits} onJump={openAt} onClose={() => setUsages(null)} />
      )}
      {renamePreview && (
        <div className="modal-back" onClick={() => setRenamePreview(null)}>
          <div className="modal" style={{ width: 520 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 4px" }}>{t("rename.title", { o: renamePreview.oldName, n: renamePreview.newName })}</h3>
            <div className="muted" style={{ marginBottom: 8 }}>
              {t("rename.sub", { c: renamePreview.hits.reduce((a, h) => a + h.replacements, 0), f: renamePreview.hits.length })}
            </div>
            <div style={{ maxHeight: 260, overflow: "auto" }}>
              {renamePreview.hits.map((h) => (
                <div key={h.file} className="kwrow" onClick={() => { setRenamePreview(null); openAt(`${root}/${h.file}`, 1); }} title={t("tip.openFile")}>
                  📄 {h.file} <span className="src">{h.replacements}×</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
              <button onClick={() => setRenamePreview(null)}>{t("rename.cancel")}</button>
              <button className="primary" onClick={confirmRename}>{t("rename.apply", { c: renamePreview.hits.reduce((a, h) => a + h.replacements, 0) })}</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" onClick={() => setToast("")} title={t("tip.dismiss")}>{toast}</div>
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
      {showWizard && <ProjectWizard onClose={() => setShowWizard(false)} onCreated={openRoot} initialTemplate={wizardPreset ?? "browser"} />}
      {showEnv && projectConfig && (
        <ProjectSetupModal root={root} config={projectConfig}
          onSaved={setProjectConfig} onClose={() => setShowEnv(false)}
          onOpenFile={(p) => { setShowEnv(false); openFile(p); }} />
      )}
      {showSettings && <SettingsModal settings={settings} onChange={updateSettings} onClose={() => setShowSettings(false)} />}
    </div>
    </I18nProvider>
  );
}
