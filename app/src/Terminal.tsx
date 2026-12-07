import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import {
  Check,
  Columns2,
  Copy,
  Eraser,
  FilePlus,
  FlaskConical,
  Folder,
  FolderPlus,
  GitBranch,
  History as HistoryIcon,
  Info,
  List,
  LoaderCircle,
  Minimize2,
  Package,
  Play,
  Plus,
  Square,
  SquareTerminal,
  Trash2,
  X,
} from "lucide-react";
import { copyFallback } from "./dialog";

const HELP = [
  "Built-ins (run in project root):",
  "  help                    show this help",
  "  banner                  reprint the startup banner",
  "  pwd                     print pane working directory",
  "  cd <dir>                change pane directory (project-relative, `cd ..`, `cd /`)",
  "  add file <path>         create file (project-relative, template auto by type/location)",
  "  add folder <path>       create folder",
  "  rn [suite …]            run robot now (default: Tests/Smoke.robot)",
  "  rf [args …]             robot framework CLI (bare `rf` = versions)",
  "  clear | cls             wipe this pane (Ctrl+L works too)",
  "  Ctrl+C                  stop the running command in this pane",
  "  new                     open a new terminal tab",
  "  split                   split this terminal (up to 3 panes)",
  "  unsplit                 collapse back to a single pane",
  "  close                   close this pane (last pane resets the tab)",
  "  !!                      repeat the last command",
  "  !<start>                 repeat the last command starting with <start>",
  "Anything else runs in the system shell (non-interactive).",
].join("\n");

const HIST_KEY = "easyrf.termhist.v1";
const HIST_CAP = 50;
const MAX_PANES = 3;

// One-click actions for the toolbar. Each runs as if typed in the focused pane
// (tracked + stoppable like any other command).
const QUICK_FNS = [
  { label: "versions", title: "python + robot versions", cmd: "python3 --version && python3 -m robot --version", Icon: Info },
  { label: "ls", title: "list pane directory", cmd: "ls -la", Icon: List },
  { label: "git", title: "git status", cmd: "git status", Icon: GitBranch },
  { label: "pip list", title: "installed python packages", cmd: "pip list", Icon: Package },
];

type PaneState = { id: string; lines: string[]; cmd: string; busy: boolean; cwd: string; runId: string | null };
type TermState = { id: string; name: string; panes: PaneState[] };

// Strip ANSI color/motion codes so tool output (pytest, robot, ls --color)
// stays readable in the plain <pre> log.
function stripAnsi(s: string): string {
  return s
    .replace(/\x1b\][^\x07]*(?:\x07|\x1b\\)/g, "")
    .replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, "")
    .replace(/\r/g, "");
}

// Short prompt label for a pane dir: "" -> "~", else "~/rel" (front-trimmed).
function shortCwd(cwd: string): string {
  if (!cwd) return "~";
  const s = `~/${cwd}`;
  return s.length > 26 ? "…/" + s.slice(-25) : s;
}

// Resolve a `cd` target against the pane dir. Absolute (`/x`) and `~` mean
// project-relative; anything escaping the project root is rejected.
function resolveCd(cwd: string, target: string): { ok: boolean; rel: string; err: string } {
  const t = target.trim();
  if (!t || t === "~" || t === "/") return { ok: true, rel: "", err: "" };
  const base = t.startsWith("/") || t.startsWith("~/") ? [] : cwd.split("/").filter(Boolean);
  const segs = [...base];
  for (const s of t.replace(/^~\//, "").split("/")) {
    if (!s || s === ".") continue;
    if (s === "..") {
      if (!segs.length) return { ok: false, rel: cwd, err: "already at project root" };
      segs.pop();
    } else if (/^[\w.\- +@]+$/.test(s)) {
      segs.push(s);
    } else {
      return { ok: false, rel: cwd, err: `bad path segment: ${s}` };
    }
  }
  return { ok: true, rel: segs.join("/"), err: "" };
}

function loadHist(root: string): string[] {
  try {
    const all = JSON.parse(localStorage.getItem(HIST_KEY) ?? "{}") as Record<string, unknown>;
    const list = all[root];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string").slice(0, HIST_CAP) : [];
  } catch {
    return [];
  }
}

function storeHist(root: string, hist: string[]) {
  try {
    const all = JSON.parse(localStorage.getItem(HIST_KEY) ?? "{}") as Record<string, unknown>;
    (all as Record<string, string[]>)[root] = hist.slice(0, HIST_CAP);
    localStorage.setItem(HIST_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

let seq = 0;
const nextId = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

function bannerLines(projectRoot: string, env: string): string[] {
  const name = projectRoot.split("/").filter(Boolean).pop() ?? projectRoot;
  const shortRoot = projectRoot.length > 45 ? "\u2026" + projectRoot.slice(-44) : projectRoot;
  const date = new Date().toLocaleString();
  const W = 62;
  const row = (k: string, v: string) => `| ${(k + " : " + v).slice(0, W - 4).padEnd(W - 4)} |`;
  const bar = "+" + "-".repeat(W - 2) + "+";
  return [
    " _____                 ______ _____",
    "| ____|__ _ ___ _   _ |  _ \\|  ___|",
    "|  _| / _` / __| | | || |_) | |_",
    "| |__| (_| \\__ \\ |_| ||  _ <|  _|",
    "|_____\\__,_|___/\\__,_||_| \\_\\_|",
    "",
    bar,
    row("Project", name),
    row("Root", shortRoot),
    row("Env", env),
    row("Date", date),
    bar,
    "Type `help` for built-ins \u00b7 `rn` to run the smoke suite \u00b7 `split` for panes.",
  ];
}

async function fetchEnv(): Promise<string> {
  try {
    const p = await api.detectPython();
    let rf = "not installed";
    try {
      const v = await api.robotVersion(p.python);
      rf = v.split("(")[0].trim() || v;
    } catch { /* robot missing — keep placeholder */ }
    return `${p.python} · ${rf}`;
  } catch {
    return "python not found";
  }
}

function PaneView({ pane, cwdLabel, cwdFull, onFocusPane, onCmd, onSubmit, onNav, onClear, onStop, canStop, onCopy, copied, onClose, canClose, placeholder }: {
  pane: PaneState;
  cwdLabel: string;
  cwdFull: string;
  onFocusPane: () => void;
  onCmd: (v: string) => void;
  onSubmit: () => void;
  onNav: (dir: 1 | -1) => void;
  onClear: () => void;
  onStop: () => void;
  canStop: boolean;
  onCopy: () => void;
  copied: boolean;
  onClose: () => void;
  canClose: boolean;
  placeholder: string;
}) {
  const { t } = useT();
  const preRef = useRef<HTMLPreElement | null>(null);
  useEffect(() => {
    const el = preRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [pane.lines, pane.busy]);
  return (
    <div className={`term-pane${pane.busy ? " busy" : ""}`}>
      <div className="term-pane-head">
        <span className={`term-dot${pane.busy ? " busy" : ""}`} aria-hidden />
        <Folder size={12} aria-hidden style={{ color: "var(--faint)", flex: "none" }} />
        <span className="term-cwd" title={cwdFull}>{cwdLabel}</span>
        {!!pane.lines.length && (
          <span className="term-lines muted" title={t("terminal.lines", { n: pane.lines.length })}>{pane.lines.length}</span>
        )}
        <span style={{ flex: 1 }} />
        {pane.busy && (
          <span className="term-running">
            <LoaderCircle size={12} aria-hidden className="spin" />
            {t("terminal.running")}
          </span>
        )}
        <button className="icon-btn sm" onClick={onCopy} title={t("terminal.copy")}>
          {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
        </button>
        <button className="icon-btn sm" onClick={onClear} title={t("terminal.clear")}><Eraser size={13} aria-hidden /></button>
        {canStop && <button className="icon-btn sm danger" onClick={onStop} title={t("terminal.stop")}><Square size={12} aria-hidden /></button>}
        {canClose && <button className="icon-btn sm" onClick={onClose} title={t("terminal.closePane")}><X size={13} aria-hidden /></button>}
      </div>
      {pane.lines.length ? (
        <pre className="log term-out" ref={preRef}>{pane.lines.slice(-500).join("\n")}</pre>
      ) : (
        <div className="term-empty">{t("terminal.emptyOut")}</div>
      )}
      <div className="term-prompt">
        <span className="term-ps1" title={cwdFull}>{cwdLabel}</span>
        <span className="term-dollar" aria-hidden>$</span>
        <input value={pane.cmd} onChange={(e) => onCmd(e.target.value)}
          onFocus={onFocusPane}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSubmit();
            else if (e.key === "ArrowUp") { e.preventDefault(); onNav(1); }
            else if (e.key === "ArrowDown") { e.preventDefault(); onNav(-1); }
            else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); onClear(); }
            else if (e.key === "c" && e.ctrlKey) { e.preventDefault(); onStop(); }
          }}
          placeholder={placeholder} disabled={pane.busy}
          style={{ flex: 1, minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }}
          aria-label={placeholder} />
        {canStop && (
          <button className="term-stop" onClick={onStop} title={t("terminal.stop")}>
            <Square size={11} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

export default function Terminal({ root, onChanged, onRequestNew }: { root: string; onChanged: () => void; onRequestNew?: (kind: "resource" | "robot" | "pylib" | "variables" | "folder") => void }) {
  const { t } = useT();
  const [terms, setTerms] = useState<TermState[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [focusPaneId, setFocusPaneId] = useState<string>("");
  const [hist, setHist] = useState<string[]>(() => loadHist(root));
  const [env, setEnv] = useState<string>("detecting environment…");
  const [copiedPane, setCopiedPane] = useState<string>("");
  const [showHist, setShowHist] = useState(false);
  const histIdx = useRef<Record<string, number>>({});
  const termCount = useRef(0);

  const active = terms.find((x) => x.id === activeId) ?? terms[0];
  const focusPane: PaneState | undefined = active?.panes.find((p) => p.id === focusPaneId) ?? active?.panes[0];

  function makePane(lines: string[] = [], cwd = ""): PaneState {
    return { id: nextId("pane"), lines, cmd: "", busy: false, cwd, runId: null };
  }

  function makeTerm(banner: string[]): TermState {
    termCount.current += 1;
    return { id: nextId("term"), name: `term ${termCount.current}`, panes: [makePane(banner)] };
  }

  // Fresh terminal per project, with a neofetch-style banner once env resolves.
  useEffect(() => {
    setTerms([]);
    setActiveId("");
    setFocusPaneId("");
    setHist(loadHist(root));
    histIdx.current = {};
    termCount.current = 0;
    setEnv("detecting environment…");
    let dead = false;
    void (async () => {
      const e = await fetchEnv();
      if (dead) return;
      setEnv(e);
      const term = makeTerm(bannerLines(root, e));
      setTerms([term]);
      setActiveId(term.id);
      setFocusPaneId(term.panes[0].id);
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  function updatePane(paneId: string, fn: (p: PaneState) => PaneState) {
    setTerms((ts) => ts.map((term) => ({ ...term, panes: term.panes.map((p) => (p.id === paneId ? fn(p) : p)) })));
  }

  function print(paneId: string, ...parts: string[]) {
    updatePane(paneId, (p) => ({ ...p, lines: [...p.lines, ...parts] }));
  }

  function pushHist(command: string) {
    setHist((h) => {
      const next = [command, ...h.filter((x) => x !== command)].slice(0, HIST_CAP);
      storeHist(root, next);
      return next;
    });
  }

  function addTerm() {
    const term = makeTerm(bannerLines(root, env));
    setTerms((ts) => [...ts, term]);
    setActiveId(term.id);
    setFocusPaneId(term.panes[0].id);
  }

  function closeTerm(termId: string) {
    setTerms((ts) => {
      if (ts.length <= 1) return [makeTerm(bannerLines(root, env))];
      return ts.filter((x) => x.id !== termId);
    });
  }

  function splitActive() {
    if (!active || active.panes.length >= MAX_PANES) return;
    const pane = makePane([`— split ${active.panes.length + 1} · same project root · type \`help\` —`]);
    setTerms((ts) => ts.map((x) => (x.id === active.id ? { ...x, panes: [...x.panes, pane] } : x)));
    setFocusPaneId(pane.id);
  }

  function unsplitActive() {
    if (!active) return;
    const keep = active.panes.find((p) => p.id === focusPaneId) ?? active.panes[0];
    setTerms((ts) => ts.map((x) => (x.id === active.id ? { ...x, panes: [{ ...keep }] } : x)));
    setFocusPaneId(keep.id);
  }

  function closePane(termId: string, paneId: string) {
    setTerms((ts) => ts.map((x) => {
      if (x.id !== termId) return x;
      if (x.panes.length <= 1) return makeTerm(bannerLines(root, env));
      return { ...x, panes: x.panes.filter((p) => p.id !== paneId) };
    }));
  }

  // Keep active/focus pointers valid after closes.
  useEffect(() => {
    if (!terms.length) return;
    if (!terms.some((x) => x.id === activeId)) {
      const last = terms[terms.length - 1];
      setActiveId(last.id);
      setFocusPaneId(last.panes[0]?.id ?? "");
    } else {
      const term = terms.find((x) => x.id === activeId)!;
      if (!term.panes.some((p) => p.id === focusPaneId)) setFocusPaneId(term.panes[0]?.id ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terms]);

  async function shell(paneId: string, command: string) {
    const runId = nextId("run");
    updatePane(paneId, (p) => ({ ...p, runId }));
    try {
      // Run in the pane's directory; tracked so it can be stopped.
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const dir = pane?.cwd ? `${root}/${pane.cwd}` : root;
      const r = await api.runShellTracked(dir, command, runId);
      print(paneId, `(exit ${r.code})`, stripAnsi(r.output) || "(no output)");
    } catch (e: any) {
      print(paneId, String(e));
    }
  }

  async function stopPane(paneId: string) {
    const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
    if (!pane?.busy || !pane.runId) return;
    try {
      const msg = await api.stopShell(pane.runId);
      print(paneId, `■ ${msg}`);
    } catch (e: any) {
      print(paneId, String(e));
    }
  }

  async function copyPane(paneId: string) {
    const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
    if (!pane) return;
    const text = pane.lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      void copyFallback(text);
    }
    setCopiedPane(paneId);
    setTimeout(() => setCopiedPane((cur) => (cur === paneId ? "" : cur)), 1500);
  }

  async function builtin(termId: string, paneId: string, command: string): Promise<boolean> {
    const [head, ...rest] = command.split(/\s+/);
    const arg = rest.join(" ").trim();
    if (head === "help") {
      print(paneId, HELP);
      return true;
    }
    if (head === "banner" || head === "neofetch" || head === "motd") {
      print(paneId, ...bannerLines(root, env));
      return true;
    }
    if (head === "pwd") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      print(paneId, pane?.cwd ? `${root}/${pane.cwd}` : root);
      return true;
    }
    if (head === "cd") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const cur = pane?.cwd ?? "";
      const r = resolveCd(cur, arg);
      if (!r.ok) {
        print(paneId, `cd: ${r.err}`);
        return true;
      }
      if (r.rel) {
        try {
          const [exists] = await api.pathsExist([`${root}/${r.rel}`]);
          if (!exists) {
            print(paneId, `cd: no such directory: ${r.rel}`);
            return true;
          }
        } catch {
          // existence check unavailable — switch anyway
        }
      }
      updatePane(paneId, (p) => ({ ...p, cwd: r.rel }));
      print(paneId, r.rel ? `${root}/${r.rel}` : root);
      return true;
    }
    if (head === "clear" || head === "cls") {
      updatePane(paneId, (p) => ({ ...p, lines: [] }));
      return true;
    }
    if (head === "new" || head === "tab") {
      addTerm();
      return true;
    }
    if (head === "split") {
      splitActive();
      return true;
    }
    if (head === "unsplit") {
      unsplitActive();
      return true;
    }
    if (head === "close" || head === "exit") {
      closePane(termId, paneId);
      return true;
    }
    if ((head === "add" && rest[0] === "file" && rest.slice(1).join(" ").trim()) || head === "touch") {
      const name = head === "touch" ? arg : rest.slice(1).join(" ").trim();
      if (!name) {
        print(paneId, t("term.usageFile"));
        return true;
      }
      try {
        await api.createFile(`${root}/${name}`);
        onChanged();
        print(paneId, t("term.createdFile", { n: name }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if ((head === "add" && rest[0] === "folder") || head === "mkdir") {
      const name = head === "mkdir" ? arg : rest.slice(1).join(" ").trim();
      if (!name) {
        print(paneId, t("term.usageFolder"));
        return true;
      }
      try {
        await api.createDir(`${root}/${name}`);
        onChanged();
        print(paneId, t("term.createdFolder", { n: name }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rn") {
      // rn = run now: robot on given suites (or the default smoke suite).
      const suites = arg ? arg.split(/\s+/) : ["Tests/Smoke.robot"];
      print(paneId, `$ robot ${suites.join(" ")}`);
      try {
        const out = await api.runTests(root, suites, [], "INFO", "", "Results/Reports", [], [], [], false, 0);
        print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rf") {
      // rf = robot framework CLI passthrough (bare `rf` prints versions).
      if (!arg) {
        await shell(paneId, "python -m robot --version");
      } else {
        print(paneId, `$ robot ${arg}`);
        try {
          const out = await api.runTests(root, arg.split(/\s+/), [], "INFO", "", "Results/Reports", [], [], [], false, 0);
          print(paneId, stripAnsi(out).slice(-6000) || "(no output)");
        } catch (e: any) {
          print(paneId, String(e));
        }
      }
      return true;
    }
    return false;
  }

  async function run(termId: string, paneId: string, raw?: string, historySeed?: string[]) {
    const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
    let command = (raw ?? pane?.cmd ?? "").trim();
    const h = historySeed ?? hist;
    if (command === "!!" || command.startsWith("!")) {
      const prefix = command === "!!" ? "" : command.slice(1);
      const found = prefix ? h.find((x) => x.startsWith(prefix)) : h[0];
      if (!found) {
        if (prefix) print(paneId, t("term.noMatch", { n: prefix }));
        else print(paneId, t("term.noHistory"));
        return;
      }
      command = found;
    }
    if (!root || !command || pane?.busy) return;
    updatePane(paneId, (p) => ({ ...p, busy: true }));
    print(paneId, `$ ${command}`);
    pushHist(command);
    histIdx.current[paneId] = -1;
    updatePane(paneId, (p) => ({ ...p, cmd: "" }));
    try {
      if (!(await builtin(termId, paneId, command))) await shell(paneId, command);
    } finally {
      updatePane(paneId, (p) => ({ ...p, busy: false, runId: null }));
    }
  }

  function nav(paneId: string, dir: 1 | -1) {
    const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
    if (!pane) return;
    let i = histIdx.current[paneId] ?? -1;
    i = dir === 1 ? Math.min(i + 1, hist.length - 1) : Math.max(i - 1, -1);
    histIdx.current[paneId] = i;
    updatePane(paneId, (p) => ({ ...p, cmd: i === -1 ? "" : hist[i] ?? "" }));
  }

  function promptAdd(kind: "file" | "folder") {
    if (onRequestNew) {
      onRequestNew(kind === "folder" ? "folder" : "resource");
      return;
    }
  }

  if (!active) return <div className="muted">initializing terminal…</div>;

  return (
    <div className="term-root">
      <div className="panel-card term-head">
        <div className="term-tabs" role="tablist" aria-label="Terminals">
          <SquareTerminal size={14} aria-hidden style={{ color: "var(--faint)", flex: "none" }} />
          {terms.map((x) => {
            const busy = x.panes.some((p) => p.busy);
            return (
              <span key={x.id} role="tab" tabIndex={0} aria-selected={x.id === active.id} className={`term-tab${x.id === active.id ? " active" : ""}${busy ? " busy" : ""}`}
                onClick={() => { setActiveId(x.id); setFocusPaneId(x.panes[0]?.id ?? ""); }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveId(x.id);
                    setFocusPaneId(x.panes[0]?.id ?? "");
                  }
                }}
                title={`${x.name} · ${x.panes.length} pane${x.panes.length === 1 ? "" : "s"}${busy ? ` · ${t("terminal.running")}` : ""}`}>
                {busy && <span className="term-dot busy sm" aria-hidden />}
                <span className="term-tab-name">{x.name}{x.panes.length > 1 ? ` ×${x.panes.length}` : ""}</span>
                {terms.length > 1 && (
                  <span className="term-tab-x" role="button" aria-label={t("terminal.closeTab", { n: x.name })} title={t("terminal.closeTab", { n: x.name })}
                    onClick={(e) => { e.stopPropagation(); closeTerm(x.id); }}>
                    <X size={12} aria-hidden />
                  </span>
                )}
              </span>
            );
          })}
          <button className="icon-btn sm" onClick={addTerm} title="New terminal (new)"><Plus size={13} aria-hidden /> {t("terminal.newTerm")}</button>
          <span style={{ flex: 1, minWidth: 4 }} />
          <button className="icon-btn sm" onClick={splitActive} disabled={!active || active.panes.length >= MAX_PANES} title="Split active terminal (split)">
            <Columns2 size={13} aria-hidden /> {t("terminal.split")}
          </button>
          {active && active.panes.length > 1 && (
            <button className="icon-btn sm" onClick={unsplitActive} title="Collapse to one pane (unsplit)">
              <Minimize2 size={13} aria-hidden /> {t("terminal.unsplit")}
            </button>
          )}
        </div>
        <div className="term-actions">
          <span className="term-group">
            <span className="term-group-lb">{t("terminal.groupNew")}</span>
            <button disabled={!focusPane || focusPane.busy} onClick={() => promptAdd("file")} title={t("tip.termAddFile")}>
              <FilePlus size={13} aria-hidden /> {t("terminal.file")}
            </button>
            <button disabled={!focusPane || focusPane.busy} onClick={() => promptAdd("folder")} title={t("tip.termAddFolder")}>
              <FolderPlus size={13} aria-hidden /> {t("terminal.folder")}
            </button>
          </span>
          <span className="term-group">
            <span className="term-group-lb">{t("terminal.groupRun")}</span>
            <button disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, "pwd")} title={t("tip.termPwd")}>
              <Folder size={13} aria-hidden /> pwd
            </button>
            <button className="term-run" disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, "rn")} title={t("tip.termRn")}>
              <Play size={13} aria-hidden /> rn
            </button>
            <button disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, "rf")} title={t("tip.termRf")}>
              <FlaskConical size={13} aria-hidden /> rf
            </button>
            {QUICK_FNS.map((q) => (
              <button key={q.label} disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, q.cmd)} title={q.title}>
                <q.Icon size={13} aria-hidden /> {q.label}
              </button>
            ))}
          </span>
          <span className="term-group">
            <span className="term-group-lb">{t("terminal.groupTools")}</span>
            <button className={showHist ? "active" : ""} onClick={() => setShowHist((v) => !v)} title="Browse, re-run or recall command history">
              <HistoryIcon size={13} aria-hidden />{hist.length ? ` ${hist.length}` : ""}
            </button>
            <button disabled={!focusPane} onClick={() => focusPane && updatePane(focusPane.id, (p) => ({ ...p, lines: [] }))} title={t("terminal.clear")}>
              <Eraser size={13} aria-hidden /> {t("terminal.clear")}
            </button>
            <button disabled={!hist.length} onClick={() => { setHist([]); storeHist(root, []); histIdx.current = {}; }} title={t("terminal.clearHistHint")}>
              <Trash2 size={13} aria-hidden /> {t("terminal.clearHist")}
            </button>
          </span>
        </div>
      </div>
      {showHist && hist.length > 0 && (
        <div className="term-hist">
          <div className="term-hist-head">
            <HistoryIcon size={13} aria-hidden />
            <strong>{t("terminal.histTitle")}</strong>
            <span className="muted">{t("terminal.histHint")}</span>
            <span style={{ flex: 1 }} />
            <button className="icon-btn sm" onClick={() => setShowHist(false)} aria-label={t("common.close")}>
              <X size={13} aria-hidden />
            </button>
          </div>
          <div className="term-hist-list">
            {hist.map((h, i) => (
              <div key={`${i}:${h}`} className="kwrow term-hist-row" title={h} onClick={() => focusPane && updatePane(focusPane.id, (p) => ({ ...p, cmd: h }))} style={{ cursor: "pointer" }}>
                <span className="term-hist-cmd">{h}</span>
                <button className="icon-btn sm" title="Run now in focused pane"
                  onClick={(e) => { e.stopPropagation(); focusPane && run(active.id, focusPane.id, h); }}>
                  <Play size={12} aria-hidden />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      {showHist && !hist.length && (
        <div className="muted" style={{ fontSize: 12 }}>{t("terminal.noHist")}</div>
      )}
      <div className="term-panes">
        {active.panes.map((p) => (
          <PaneView key={p.id} pane={p}
            cwdLabel={shortCwd(p.cwd)}
            cwdFull={p.cwd ? `${root}/${p.cwd}` : root}
            onFocusPane={() => setFocusPaneId(p.id)}
            onCmd={(v) => updatePane(p.id, (prev) => ({ ...prev, cmd: v }))}
            onSubmit={() => run(active.id, p.id)}
            onNav={(dir) => nav(p.id, dir)}
            onClear={() => updatePane(p.id, (prev) => ({ ...prev, lines: [] }))}
            onStop={() => stopPane(p.id)}
            canStop={p.busy && !!p.runId}
            onCopy={() => copyPane(p.id)}
            copied={copiedPane === p.id}
            onClose={() => closePane(active.id, p.id)}
            canClose={active.panes.length > 1}
            placeholder={t("terminal.placeholder")} />
        ))}
      </div>
    </div>
  );
}
