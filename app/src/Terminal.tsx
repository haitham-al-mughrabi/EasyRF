import { useEffect, useMemo, useRef, useState } from "react";
import { api, type TreeNode } from "./api";
import { generatePassword, generatePhone, generateUsername, generateUuid, generateCoinFlip, generateDice, generateParagraph, toSnakeCase, pick, COUNTRIES } from "./testData";
import { loadNotes, storeNotes } from "./NotesPanel";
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
import { copyFallback, confirmNative } from "./dialog";

const HELP = [
  "Built-ins (run in project root):",
  "  help [topic]            show this help (filter by topic)",
  "  q                       close this pane (alias of exit)",
  "  .. [...]                go up 1+ directories (.., ...)",
  "  ~                       go to project root",
  "  /                       list built-in functions (↑↓ pick · Tab fills · Enter runs the pick)",
  "  banner                  reprint the startup banner",
  "  pwd                     print pane working directory",
  "  cd <dir>                change pane directory (project-relative, `cd ..`, `cd /`)",
  "  add file <path>         create file (project-relative, template auto by type/location)",
  "  add folder <path>       create folder",
  "  rn [suite …] | test     run robot now (default: Tests/Smoke.robot)",
  "  rf [args …]             robot framework CLI (bare `rf` = versions)",
  "  env                     show project root, pane dir and Python env",
  "  pythons                 list detected Python installations",
  "  lib <Name>              list a library's keywords",
  "  reveal [path]           open path in file manager (default: pane dir)",
  "  history | h             list saved command history (!! / !<start> / !3 re-run)",
  "  history clear           forget saved command history",
  "  repeat <n> <cmd>        re-run a command n times (max 10)",
  "  export <file>           save this pane's transcript to a file",
  "  json <file>             pretty-print a JSON file",
  "  copy                    copy this pane's output",
  "  reset                   wipe pane and show the banner again",
  "  rename <name>           rename this terminal tab",
  "  pane [n]                list panes / focus pane n",
  "  tab [n]                 switch terminal tab (bare tab = new)",
  "  tag [name]              list tags / create one",
  "  remote                  list git remotes",
  "  open <file>             open file in the editor (folders: see reveal)",
  "  tree [dir] [depth]      show project tree (default depth 3, max 6)",
  "  cat <file> [lines]      print file contents (default 60 lines)",
  "  rm <path>               delete file/folder (asks first)",
  "  mv <src> <dest dir>     move into a folder",
  "  cp <src> <dst>          copy a file",
  "  tests [suite]           list tests (default Tests/Smoke.robot)",
  "  suites                  list all .robot suite files",
  "  runs                    show recent run history",
  "  tidy <file> | fmt        format a robot file in place",
  "  todo                    list TODO / FIXME markers",
  "  note <text>             quick-capture a note",
  "  notes [n]               show recent notes (default 10)",
  "  find <pattern>          find files by name",
  "  grep <text>             search text across the project",
  "  lint [file]             layer checks (whole project or one file)",
  "  dead                    find possibly-unused code",
  "  info <path>             file details (size, modified)",
  "  ren <old> <new>         rename in place",
  "  venv [name]             create a project venv",
  "  py <code>               quick python one-liner",
  "  pyfile <file> [args]    run a python file with project python",
  "  serve [port]            serve project over HTTP (default 8000, Ctrl+C stops)",
  "  fix                     auto-fix missing imports",
  "  which <cmd>             built-in or shell command?",
  "  load <file>             run commands from a file",
  "  uuid                    random UUID",
  "  pass [len] [nosym]      random password (default 16 chars)",
  "  mail [first] [last]     random test email address",
  "  phone [code]            random phone (optional country code)",
  "  coin                    flip a coin",
  "  dice [n]                roll a d-sided die (default 6)",
  "  pin                     random 4-digit PIN",
  "  lorem [n]               filler paragraphs (default 2)",
  "  slug <text>             snake_case converter",
  "  files                   files by extension",
  "  df                      git diff --stat",
  "  kw | tc                 open Keyword / Test Case Builder (also: new kw, new test)",
  "  stats                   project stats summary",
  "  tags                    most used tags",
  "  docs                    missing documentation report",
  "  imports                 list broken imports",
  "  dupes                   find duplicate keywords",
  "  doctor                  project health checkup",
  "  report                  last run summary (pass/fail per suite)",
  "  replace <a> | <b>       preview matches (add --apply to apply)",
  "  pip install <pkgs>      install packages with project Python",
  "  gen <file> <size>       make a sized test file (10kb, 5mb, 1.5gb)",
  "  stub <path>             create a missing file stub",
  "  disk                    project disk usage + largest files",
  "  sys                     machine CPU / memory snapshot",
  "  versions | ls | git      quick: versions, list dir, git status",
  "  pip list | st | br | lg  quick: packages, short status, branch, log",
  "  status                  full git status",
  "  diff [file]             full git diff (capped at 8000 chars)",
  "  tail <file> [lines]     last lines of a file (default 20)",
  "  wc <file>               line / word / char counts",
  "  b64 <text>              base64-encode text",
  "  unb64 <text>            decode base64 text",
  "  token [bytes]           random hex token (default 16 bytes)",
  "  ver                     versions (alias)",
  "  clear | cls             wipe this pane (Ctrl+L works too)",
  "  Ctrl+C | stop           stop the running command in this pane",
  "  new | tab [n]           new tab (kw/test = builders, n = switch tab)",
  "  split | unsplit         split this terminal / collapse to one pane",
  "  close | exit | q         close this pane (last pane resets the tab)",
  "  root                    print project root",
  "  co <branch>             switch git branch",
  "  stash [msg]             stash changes (default message: easyrf)",
  "  pop                     restore stashed changes",
  "  undo <file>             discard changes to a file (asks first)",
  "  init                    init a git repo here",
  "  health                  alias of doctor",
  "  robot                   alias of rf",
  "  !!                      repeat the last command",
  "  !<start>                 repeat the last command starting with <start>",
  "Anything else runs in the system shell (non-interactive).",
].join("\n");

// Slash-command menu: typing "/" in the prompt lists these; Tab completes,
// ↑↓ moves, Enter runs the match (or literally when nothing matches).
const SLASH_COMMANDS: { cmd: string; insert: string; desc: string }[] = [
  { cmd: "help", insert: "help", desc: "Show this help" },
  { cmd: "banner", insert: "banner", desc: "Reprint the startup banner" },
  { cmd: "pwd", insert: "pwd", desc: "Print pane working directory" },
  { cmd: "cd", insert: "cd ", desc: "Change pane directory (cd <dir>)" },
  { cmd: "add file", insert: "add file ", desc: "Create file (project-relative)" },
  { cmd: "add folder", insert: "add folder ", desc: "Create folder" },
  { cmd: "rn", insert: "rn", desc: "Run robot now (default smoke suite)" },
  { cmd: "test", insert: "test ", desc: "Run robot suite(s) (alias of rn)" },
  { cmd: "tests", insert: "tests ", desc: "List tests in a suite" },
  { cmd: "suites", insert: "suites", desc: "List all .robot suite files" },
  { cmd: "runs", insert: "runs", desc: "Show recent run history" },
  { cmd: "tidy", insert: "tidy ", desc: "Format a robot file in place" },
  { cmd: "fmt", insert: "fmt ", desc: "Alias of tidy" },
  { cmd: "ver", insert: "ver", desc: "Versions (alias)" },
  { cmd: "status", insert: "status", desc: "Full git status" },
  { cmd: "diff", insert: "diff ", desc: "Full git diff, capped (diff [file])" },
  { cmd: "tail", insert: "tail ", desc: "Last lines of a file (tail <file> [n])" },
  { cmd: "wc", insert: "wc ", desc: "Line/word/char counts (wc <file>)" },
  { cmd: "b64", insert: "b64 ", desc: "Base64-encode text" },
  { cmd: "unb64", insert: "unb64 ", desc: "Decode base64 text" },
  { cmd: "token", insert: "token ", desc: "Random hex token (token [bytes])" },
  { cmd: "q", insert: "q", desc: "Close this pane" },
  { cmd: "..", insert: "cd ..", desc: "Go up one directory" },
  { cmd: "~", insert: "~", desc: "Go to project root" },
  { cmd: "stats", insert: "stats", desc: "Project stats summary" },
  { cmd: "tags", insert: "tags", desc: "Most used tags" },
  { cmd: "docs", insert: "docs", desc: "Missing documentation report" },
  { cmd: "imports", insert: "imports", desc: "List broken imports" },
  { cmd: "dupes", insert: "dupes", desc: "Find duplicate keywords" },
  { cmd: "doctor", insert: "doctor", desc: "Project health checkup" },
  { cmd: "todo", insert: "todo", desc: "List TODO / FIXME markers" },
  { cmd: "find", insert: "find ", desc: "Find files by name (find <pattern>)" },
  { cmd: "grep", insert: "grep ", desc: "Search text across the project" },
  { cmd: "lint", insert: "lint ", desc: "Layer checks (whole project or one file)" },
  { cmd: "dead", insert: "dead", desc: "Find possibly-unused code" },
  { cmd: "info", insert: "info ", desc: "File details (size, modified)" },
  { cmd: "ren", insert: "ren ", desc: "Rename in place (ren <old> <new>)" },
  { cmd: "venv", insert: "venv ", desc: "Create a project venv (venv [name])" },
  { cmd: "py", insert: "py ", desc: "Quick python one-liner" },
  { cmd: "serve", insert: "serve ", desc: "Serve project over HTTP (serve [port])" },
  { cmd: "fix", insert: "fix", desc: "Auto-fix missing imports" },
  { cmd: "which", insert: "which ", desc: "Built-in or shell command?" },
  { cmd: "load", insert: "load ", desc: "Run commands from a file" },
  { cmd: "coin", insert: "coin", desc: "Flip a coin" },
  { cmd: "dice", insert: "dice ", desc: "Roll a d-sided die" },
  { cmd: "pin", insert: "pin", desc: "Random 4-digit PIN" },
  { cmd: "lorem", insert: "lorem ", desc: "Filler paragraphs" },
  { cmd: "slug", insert: "slug ", desc: "snake_case converter" },
  { cmd: "note", insert: "note ", desc: "Quick-capture a note" },
  { cmd: "notes", insert: "notes", desc: "Show recent notes" },
  { cmd: "stash", insert: "stash ", desc: "Stash changes" },
  { cmd: "pop", insert: "pop", desc: "Restore stashed changes" },
  { cmd: "undo", insert: "undo ", desc: "Discard changes (asks first)" },
  { cmd: "init", insert: "init", desc: "Init a git repo here" },
  { cmd: "pyfile", insert: "pyfile ", desc: "Run a python file" },
  { cmd: "report", insert: "report", desc: "Last run summary (pass/fail per suite)" },
  { cmd: "replace", insert: "replace ", desc: "Preview text replacement (dry run)" },
  { cmd: "pip install", insert: "pip install ", desc: "Install packages with project Python" },
  { cmd: "gen", insert: "gen ", desc: "Make a sized test file (gen <file> <size>)" },
  { cmd: "stub", insert: "stub ", desc: "Create a missing file stub" },
  { cmd: "disk", insert: "disk", desc: "Project disk usage + largest files" },
  { cmd: "sys", insert: "sys", desc: "Machine CPU / memory snapshot" },
  { cmd: "health", insert: "health", desc: "Alias of doctor" },
  { cmd: "robot", insert: "robot ", desc: "Alias of rf" },
  { cmd: "co", insert: "co ", desc: "Switch git branch (co <branch>)" },
  { cmd: "root", insert: "root", desc: "Print project root" },
  { cmd: "uuid", insert: "uuid", desc: "Random UUID" },
  { cmd: "pass", insert: "pass ", desc: "Random password (pass [len] [nosym])" },
  { cmd: "mail", insert: "mail ", desc: "Random test email (mail [first] [last])" },
  { cmd: "phone", insert: "phone ", desc: "Random phone (phone [country code])" },
  { cmd: "files", insert: "files", desc: "Files by extension" },
  { cmd: "df", insert: "df", desc: "Git diff --stat" },
  { cmd: "kw", insert: "kw", desc: "Open Keyword Builder" },
  { cmd: "tc", insert: "tc", desc: "Open Test Case Builder" },
  { cmd: "pythons", insert: "pythons", desc: "List detected Python installations" },
  { cmd: "lib", insert: "lib ", desc: "List a library's keywords (lib <Name>)" },
  { cmd: "cat", insert: "cat ", desc: "Print file contents (cat <file> [lines])" },
  { cmd: "open", insert: "open ", desc: "Open a file in the editor" },
  { cmd: "rm", insert: "rm ", desc: "Delete a file or folder (asks first)" },
  { cmd: "mv", insert: "mv ", desc: "Move into a folder (mv <src> <dir>)" },
  { cmd: "cp", insert: "cp ", desc: "Copy a file (cp <src> <dst>)" },
  { cmd: "st", insert: "st", desc: "Git status (short)" },
  { cmd: "br", insert: "br", desc: "Current git branch" },
  { cmd: "lg", insert: "lg", desc: "Recent commits" },
  { cmd: "stop", insert: "stop", desc: "Stop the running command" },
  { cmd: "rf", insert: "rf", desc: "Robot Framework CLI (bare rf = versions)" },
  { cmd: "versions", insert: "versions", desc: "Python + Robot versions" },
  { cmd: "env", insert: "env", desc: "Show project root + Python environment" },
  { cmd: "ls", insert: "ls", desc: "List pane directory" },
  { cmd: "git", insert: "git", desc: "Git status" },
  { cmd: "pip list", insert: "pip list", desc: "Installed Python packages" },
  { cmd: "pip", insert: "pip ", desc: "Pip via project Python (bare pip = list)" },
  { cmd: "reveal", insert: "reveal ", desc: "Open path in file manager (default: pane dir)" },
  { cmd: "tree", insert: "tree ", desc: "Show project tree (tree [dir] [depth])" },
  { cmd: "clear", insert: "clear", desc: "Wipe this pane" },
  { cmd: "history", insert: "history", desc: "Show saved command history (history clear wipes it)" },
  { cmd: "repeat", insert: "repeat ", desc: "Re-run a command n times (repeat <n> <cmd>)" },
  { cmd: "export", insert: "export ", desc: "Save this pane's transcript to a file" },
  { cmd: "json", insert: "json ", desc: "Pretty-print a JSON file" },
  { cmd: "copy", insert: "copy", desc: "Copy this pane's output" },
  { cmd: "reset", insert: "reset", desc: "Wipe pane and show the banner again" },
  { cmd: "rename", insert: "rename ", desc: "Rename this terminal tab" },
  { cmd: "pane", insert: "pane ", desc: "List panes / focus pane n" },
  { cmd: "tab", insert: "tab ", desc: "Switch terminal tab (bare tab = new)" },
  { cmd: "tag", insert: "tag ", desc: "List git tags / create one" },
  { cmd: "remote", insert: "remote", desc: "List git remotes" },
  { cmd: "new", insert: "new", desc: "New tab — or new kw / new test for builders" },
  { cmd: "split", insert: "split", desc: "Split this terminal (up to 3 panes)" },
  { cmd: "unsplit", insert: "unsplit", desc: "Collapse to one pane" },
  { cmd: "close", insert: "close", desc: "Close this pane" },
  { cmd: "!!", insert: "!!", desc: "Repeat the last command" },
];

// Longest-name-first so multi-word commands ("add file") win over prefixes.
const SLASH_BY_LEN = [...SLASH_COMMANDS].sort((a, b) => b.cmd.length - a.cmd.length);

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

function PaneView({ pane, cwdLabel, cwdFull, bare, onFocusPane, onCmd, onSubmit, onSubmitRaw, onNav, onClear, onStop, canStop, onCopy, copied, onClose, canClose, placeholder }: {
  pane: PaneState;
  cwdLabel: string;
  cwdFull: string;
  /** When true the header lives in the merged tab strip — render body only. */
  bare?: boolean;
  onFocusPane: () => void;
  onCmd: (v: string) => void;
  onSubmit: () => void;
  onSubmitRaw: (cmd: string) => void;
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
  const [slashIdx, setSlashIdx] = useState(0);
  const [slashFocus, setSlashFocus] = useState(false);
  useEffect(() => {
    const el = preRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [pane.lines, pane.busy]);
  // Slash menu: visible while the input starts with "/" and is focused.
  const slashQ = pane.cmd.startsWith("/") && !pane.busy ? pane.cmd.slice(1).split(" ")[0].toLowerCase() : null;
  const slashItems = useMemo(
    () => (slashQ === null ? [] : SLASH_COMMANDS.filter((c) => c.cmd.startsWith(slashQ) || c.desc.toLowerCase().includes(slashQ))),
    [slashQ]
  );
  const slashOpen = slashQ !== null && slashFocus && slashItems.length > 0;
  useEffect(() => { setSlashIdx(0); }, [pane.cmd]);
  const slashPick = (insert: string) => {
    onCmd(insert);
    setSlashIdx(0);
  };
  return (
    <div className={`term-pane${pane.busy ? " busy" : ""}`}>
      {!bare && (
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
      )}
      {pane.lines.length ? (
        <pre className="log term-out" ref={preRef}>{pane.lines.slice(-500).join("\n")}</pre>
      ) : (
        <div className="term-empty">{t("terminal.emptyOut")}</div>
      )}
      {slashOpen && (
        <div className="term-slash" role="listbox" aria-label="Terminal commands">
          {slashItems.map((c, i) => (
            <div
              key={c.cmd}
              role="option"
              aria-selected={i === slashIdx}
              ref={i === slashIdx ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
              className={`term-slash-item${i === slashIdx ? " active" : ""}`}
              onMouseDown={(e) => { e.preventDefault(); slashPick(c.insert); }}
            >
              <span className="term-slash-cmd">/{c.cmd}</span>
              <span className="term-slash-desc">{c.desc}</span>
            </div>
          ))}
          <div className="term-slash-foot">↑↓ navigate · Tab fill · Enter runs the pick · Esc dismiss</div>
        </div>
      )}
      <div className="term-prompt">
        <span className="term-ps1" title={cwdFull}>{cwdLabel}</span>
        <span className="term-dollar" aria-hidden>$</span>
        <input value={pane.cmd} onChange={(e) => onCmd(e.target.value)}
          onFocus={() => { onFocusPane(); setSlashFocus(true); }}
          onBlur={() => setSlashFocus(false)}
          onKeyDown={(e) => {
            if (slashOpen) {
              if (e.key === "ArrowDown") { e.preventDefault(); setSlashIdx((v) => (v + 1) % slashItems.length); return; }
              if (e.key === "ArrowUp") { e.preventDefault(); setSlashIdx((v) => (v - 1 + slashItems.length) % slashItems.length); return; }
              if (e.key === "Tab") { e.preventDefault(); slashPick(slashItems[slashIdx].insert); return; }
              if (e.key === "Escape") { e.preventDefault(); (e.target as HTMLInputElement).blur(); return; }
              if (e.key === "Enter") {
                // Complete the pick first, then send it — user typed "gi",
                // picked "git", Enter runs "git" (extra args preserved).
                e.preventDefault();
                const pick = slashItems[slashIdx] ?? slashItems[0];
                const stripped = pane.cmd.slice(1);
                const starts = stripped.toLowerCase().startsWith(pick.cmd.toLowerCase());
                const tail = starts ? stripped.slice(pick.cmd.length).trim() : "";
                onSubmitRaw(tail ? `${pick.insert.replace(/\s+$/, "")} ${tail}` : pick.insert);
                return;
              }
            }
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

export default function Terminal({ root, onChanged, onRequestNew, onOpenFile, onFixAll, onOpenBuilder }: { root: string; onChanged: () => void; onRequestNew?: (kind: "resource" | "robot" | "pylib" | "variables" | "folder") => void; onOpenFile?: (absPath: string) => void; onFixAll?: () => void; onOpenBuilder?: (kind: "kw" | "test") => void }) {
  const { t } = useT();
  const [terms, setTerms] = useState<TermState[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [focusPaneId, setFocusPaneId] = useState<string>("");
  const [hist, setHist] = useState<string[]>(() => loadHist(root));
  const [env, setEnv] = useState<string>("detecting environment…");
  const [copiedPane, setCopiedPane] = useState<string>("");
  const [showHist, setShowHist] = useState(false);
  const histIdx = useRef<Record<string, number>>({});
  const loadDepth = useRef(0);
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

  async function shell(paneId: string, command: string, cap = 0) {
    const runId = nextId("run");
    updatePane(paneId, (p) => ({ ...p, runId }));
    try {
      // Run in the pane's directory; tracked so it can be stopped.
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const dir = pane?.cwd ? `${root}/${pane.cwd}` : root;
      const r = await api.runShellTracked(dir, command, runId);
      let out = stripAnsi(r.output) || "(no output)";
      if (cap > 0 && out.length > cap) out = `${out.slice(0, cap)}\n… (truncated, ${out.length - cap} more chars)`;
      print(paneId, `(exit ${r.code})`, out);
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
      const q = arg.trim().toLowerCase();
      if (!q) {
        print(paneId, HELP);
        return true;
      }
      const lines = HELP.split("\n").filter((l) => l.toLowerCase().includes(q));
      if (!lines.length) {
        print(paneId, t("term.noResults", { n: arg.trim() }));
        return true;
      }
      print(paneId, ...lines);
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
    if (/^\.\.+$/.test(head)) {
      // "..", "...", ... — go up 1, 2, ... directories.
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const segs = pane?.cwd ? pane.cwd.split("/").filter(Boolean) : [];
      const next = segs.slice(0, Math.max(0, segs.length - (head.length - 1))).join("/");
      updatePane(paneId, (p) => ({ ...p, cwd: next }));
      print(paneId, next ? `${root}/${next}` : root);
      return true;
    }
    if (head === "~") {
      updatePane(paneId, (p) => ({ ...p, cwd: "" }));
      print(paneId, root);
      return true;
    }
    if (head === "clear" || head === "cls") {
      updatePane(paneId, (p) => ({ ...p, lines: [] }));
      return true;
    }
    if (head === "new" || head === "tab") {
      const sub = (rest[0] ?? "").toLowerCase();
      if (sub === "kw" || sub === "test") {
        if (!onOpenBuilder) {
          print(paneId, t("terminal.openUnsupported"));
          return true;
        }
        onOpenBuilder(sub);
        return true;
      }
      if (head === "tab" && /^\d+$/.test(sub)) {
        const n = Number(sub);
        if (n >= 1 && n <= terms.length) {
          const tt = terms[n - 1];
          setActiveId(tt.id);
          setFocusPaneId(tt.panes[0]?.id ?? "");
          return true;
        }
        print(paneId, t("term.usageTab", { n: "tab [n]" }));
        return true;
      }
      if (head === "tab" && sub) {
        print(paneId, t("term.usageTab", { n: "tab [n]" }));
        return true;
      }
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
    if (head === "close" || head === "exit" || head === "q") {
      closePane(termId, paneId);
      return true;
    }
    if (head === "rename") {
      const name = arg.trim().slice(0, 40);
      if (!name) {
        print(paneId, t("term.usageRename", { n: "rename <name>" }));
        return true;
      }
      const id = activeId;
      setTerms((ts) => ts.map((x) => (x.id === id ? { ...x, name } : x)));
      return true;
    }
    if (head === "pane") {
      const panes = active.panes;
      const n = parseInt(arg.trim(), 10);
      if (!arg.trim()) {
        panes.forEach((p, i) => print(paneId, `${p.id === focusPaneId ? "*" : " "} ${i + 1}. ${p.cwd || "~"}${p.busy ? " (running)" : ""}`));
        return true;
      }
      if (!Number.isFinite(n) || n < 1 || n > panes.length) {
        print(paneId, t("term.usagePane", { n: "pane [n]" }));
        return true;
      }
      setFocusPaneId(panes[n - 1].id);
      return true;
    }
    if (head === "copy") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      if (!pane || !pane.lines.length) {
        print(paneId, "(empty)");
        return true;
      }
      await copyPane(paneId);
      return true;
    }
    if (head === "reset") {
      updatePane(paneId, (p) => ({ ...p, lines: bannerLines(root, env), cmd: "" }));
      return true;
    }
    if (head === "export") {
      if (!arg.trim()) {
        print(paneId, t("term.usageExport", { n: "export <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
        await api.writeFile(abs, pane ? pane.lines.join("\n") : "");
        onChanged();
        print(paneId, t("term.exported", { n: abs }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "repeat") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const n = Math.min(10, Math.max(1, parseInt(parts[0] ?? "", 10) || NaN));
      const sub = parts.slice(1).join(" ");
      if (!Number.isFinite(n) || !sub) {
        print(paneId, t("term.usageRepeat", { n: "repeat <n> <cmd>" }));
        return true;
      }
      for (let i = 0; i < n; i++) {
        print(paneId, `$ [${i + 1}/${n}] ${sub}`);
        const cmd = expandHistory(sub, hist);
        if (!cmd) {
          print(paneId, t(sub.startsWith("!") && sub !== "!!" ? "term.noMatch" : "term.noHistory", { n: sub }));
          return true;
        }
        if (await builtin(termId, paneId, cmd)) continue;
        await shell(paneId, cmd);
      }
      return true;
    }
    if (head === "json") {
      if (!arg.trim()) {
        print(paneId, t("term.usageJson", { n: "json <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const text = await api.readFile(abs);
        const obj = JSON.parse(text);
        print(paneId, ...JSON.stringify(obj, null, 2).split("\n").slice(0, 200));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tag") {
      await shell(paneId, arg.trim() ? `git tag ${arg.trim().split(/\s+/)[0]}` : "git tag --list");
      return true;
    }
    if (head === "remote") {
      await shell(paneId, "git remote -v");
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
    if (head === "rn" || head === "test") {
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
    if (head === "history" || head === "h") {
      if (arg.trim() === "clear") {
        setHist([]);
        storeHist(root, []);
        histIdx.current = {};
        print(paneId, t("terminal.histCleared"));
        return true;
      }
      if (!hist.length) {
        print(paneId, t("term.noHistory"));
        return true;
      }
      print(paneId, ...hist.slice().reverse().map((x, i) => `${hist.length - i}. ${x}`));
      return true;
    }
    if (head === "env") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      print(paneId, `root: ${root}`, `cwd:  ${pane?.cwd ? `${root}/${pane.cwd}` : root}`, `env:  ${env}`);
      return true;
    }
    if (head === "reveal") {
      const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
      const fallback = pane?.cwd ? `${root}/${pane.cwd}` : root;
      const target = arg ? `${root}/${arg.replace(/^\/+/, "").replace(/^~\//, "")}` : fallback;
      try {
        const [exists] = await api.pathsExist([target]);
        if (!exists) {
          print(paneId, t("terminal.noSuchPath", { n: arg || target }));
          return true;
        }
        const msg = await api.openPath(target);
        print(paneId, t("terminal.opened", { n: target }) + (msg ? ` — ${msg}` : ""));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tree") {
      // tree [dir] [depth] — project tree via the app backend.
      const parts = arg.split(/\s+/).filter(Boolean);
      let depth = 3;
      let dir = "";
      for (const q of parts) {
        if (/^\d+$/.test(q)) depth = Math.min(6, Math.max(1, Number(q)));
        else dir = q;
      }
      try {
        const nodes = await api.listTree(root);
        const relOf = (p: string) => (p === root ? "" : p.startsWith(`${root}/`) ? p.slice(root.length + 1) : p);
        const findDir = (n: TreeNode, rel: string): TreeNode | null => {
          if (relOf(n.path) === rel) return n;
          for (const c of n.children ?? []) {
            const hit = findDir(c, rel);
            if (hit) return hit;
          }
          return null;
        };
        const start = dir ? findDir(nodes, dir.replace(/^\/+/, "").replace(/\/+$/, "")) : nodes;
        if (!start) {
          print(paneId, t("terminal.noSuchPath", { n: dir }));
          return true;
        }
        const lines: string[] = [dir || ".", ""].filter(Boolean);
        const walk = (n: TreeNode, d: number, prefix: string) => {
          const kids = (n.children ?? []).slice().sort((a, b) => Number(b.is_dir) - Number(a.is_dir) || a.name.localeCompare(b.name));
          for (const c of kids) {
            if (lines.length >= 200) break;
            lines.push(`${prefix}${c.is_dir ? "▸ " : "· "}${c.name}${c.is_dir ? "/" : ""}`);
            if (c.is_dir && d > 1) walk(c, d - 1, `${prefix}  `);
          }
        };
        walk(start, depth, "");
        if (lines.length >= 200) lines.push("… (capped at 200 entries)");
        print(paneId, ...lines);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cat") {
      const [name, nStr] = arg.split(/\s+/);
      if (!name) {
        print(paneId, t("term.usageCat", { n: "cat <file> [lines]" }));
        return true;
      }
      const n = Math.min(500, Math.max(1, Number(nStr) || 60));
      try {
        const text = await api.readFile(`${root}/${name.replace(/^\/+/, "")}`);
        const lines = text.split("\n");
        print(paneId, ...lines.slice(0, n).join("\n").slice(0, 6000).split("\n"));
        if (lines.length > n) print(paneId, `… (${lines.length - n} more lines)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "rm") {
      if (!arg) {
        print(paneId, t("term.usageRm", { n: "rm <path>" }));
        return true;
      }
      try {
        const ok = await confirmNative(t("terminal.confirmDelete", { n: arg }));
        if (!ok) return true;
        await api.deletePath(`${root}/${arg.replace(/^\/+/, "")}`);
        onChanged();
        print(paneId, t("term.deleted", { n: arg }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "mv") {
      const [src, dst] = arg.split(/\s+/);
      if (!src || !dst) {
        print(paneId, t("term.usageMv", { n: "mv <src> <dest dir>" }));
        return true;
      }
      try {
        const next = await api.movePath(`${root}/${src.replace(/^\/+/, "")}`, `${root}/${dst.replace(/^\/+/, "")}`);
        onChanged();
        print(paneId, `moved → ${next}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "cp") {
      const [src, dst] = arg.split(/\s+/);
      if (!src || !dst) {
        print(paneId, t("term.usageCp", { n: "cp <src> <dst>" }));
        return true;
      }
      try {
        const content = await api.readFile(`${root}/${src.replace(/^\/+/, "")}`);
        await api.createFile(`${root}/${dst.replace(/^\/+/, "")}`, null, content);
        onChanged();
        print(paneId, t("term.createdFile", { n: dst }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "open") {
      if (!arg) {
        print(paneId, t("term.usageOpen", { n: "open <file>" }));
        return true;
      }
      if (!onOpenFile) {
        print(paneId, t("terminal.openUnsupported"));
        return true;
      }
      const abs = `${root}/${arg.replace(/^\/+/, "")}`;
      try {
        const [exists] = await api.pathsExist([abs]);
        if (!exists) {
          print(paneId, t("terminal.noSuchPath", { n: arg }));
          return true;
        }
        const info = await api.fileInfo(abs).catch(() => null);
        if (info?.is_dir) {
          print(paneId, t("term.isDir", { n: arg }));
          return true;
        }
        onOpenFile(abs);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tests") {
      const suite = arg || "Tests/Smoke.robot";
      try {
        const list = await api.listTests(`${root}/${suite.replace(/^\/+/, "")}`);
        if (!list.length) {
          print(paneId, t("terminal.noTests", { n: suite }));
          return true;
        }
        print(paneId, `${suite} — ${list.length} test(s):`, ...list.slice(0, 100).map((x, i) => `${i + 1}. ${x.name}`));
        if (list.length > 100) print(paneId, `… (${list.length - 100} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "todo") {
      try {
        const items = await api.scanTodos(root, 60);
        if (!items.length) {
          print(paneId, t("notes.noTodos"));
          return true;
        }
        print(paneId, ...items.slice(0, 50).map((x) => `${x.file}:${x.line} [${x.kind}] ${x.text}`));
        if (items.length > 50) print(paneId, `… (${items.length - 50} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stats") {
      try {
        const s = await api.projectStats(root);
        const files = Object.values(s.files as Record<string, number>).reduce((a, b) => a + b, 0);
        const kw = Object.values(s.keywords_by_layer as Record<string, number>).reduce((a, b) => a + b, 0);
        const layers = Object.entries(s.keywords_by_layer as Record<string, number>)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([k, v]) => `${k} ${v}`)
          .join(" · ");
        print(paneId, `files: ${files} · keywords: ${kw} · variables: ${s.variables} · violations: ${s.violation_total}`);
        if (layers) print(paneId, layers);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tags") {
      try {
        const list = await api.projectTags(root);
        if (!list.length) {
          print(paneId, t("terminal.noTags"));
          return true;
        }
        print(paneId, ...list.slice(0, 15).map((x) => `${x.tag} ×${x.count}`));
        if (list.length > 15) print(paneId, `… (${list.length - 15} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "docs") {
      try {
        const d = await api.projectDocs(root);
        print(paneId, `keywords: ${d.keywords_total} total, ${d.keywords_missing.length} missing docs`);
        print(paneId, `tests: ${d.tests_total} total, ${d.tests_missing.length} missing docs`);
        for (const m of [...d.keywords_missing, ...d.tests_missing].slice(0, 10)) {
          print(paneId, `  - ${m.name} (${m.file}:${m.line})`);
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "imports") {
      try {
        const list = await api.projectImports(root);
        const bad = list.flatMap((f) => f.imports.filter((i) => i.broken).map((i) => ({ ...i, file: f.file })));
        if (!bad.length) {
          print(paneId, "imports: all resolved ✓");
          return true;
        }
        print(paneId, `broken imports (${bad.length}):`);
        print(paneId, ...bad.slice(0, 40).map((b) => `  ${b.file}:${b.line} ${b.kind} ${b.path}`));
        if (bad.length > 40) print(paneId, `  … (${bad.length - 40} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "dupes") {
      try {
        const d = await api.projectDuplicates(root);
        if (!d.length) {
          print(paneId, "duplicates: none found ✓");
          return true;
        }
        print(paneId, `duplicates (${d.length}):`);
        for (const x of d.slice(0, 15)) {
          print(paneId, `  ${x.kind} "${x.name}" ×${x.defs.length} — ${x.defs.map((y) => `${y.file}:${y.line}`).join(", ")}`);
        }
        if (d.length > 15) print(paneId, `  … (${d.length - 15} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "doctor") {
      try {
        const [s, imp, dup, doc, td] = await Promise.all([
          api.projectStats(root),
          api.projectImports(root),
          api.projectDuplicates(root),
          api.projectDocs(root),
          api.scanTodos(root, 200),
        ]);
        const broken = imp.flatMap((f) => f.imports).filter((i) => i.broken).length;
        const missing = doc.keywords_missing.length + doc.tests_missing.length;
        const kw = Object.values(s.keywords_by_layer as Record<string, number>).reduce((a, b) => a + b, 0);
        const files = Object.values(s.files as Record<string, number>).reduce((a, b) => a + b, 0);
        print(paneId, `health — files: ${files} · keywords: ${kw} · variables: ${s.variables}`);
        print(paneId, `layer violations: ${s.violation_total} · broken imports: ${broken} · duplicates: ${dup.length}`);
        print(paneId, `missing docs: ${missing} · todos: ${td.length >= 200 ? "200+" : td.length}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "suites") {
      try {
        const t = await api.listTree(root);
        const out: string[] = [];
        const walk = (n: TreeNode) => {
          for (const c of n.children ?? []) {
            if (out.length >= 60) return;
            if (c.name.endsWith(".robot")) {
              const rel = c.path === root ? "" : c.path.startsWith(`${root}/`) ? c.path.slice(root.length + 1) : c.path;
              out.push(rel);
            } else if (c.is_dir) walk(c);
          }
        };
        walk(t);
        if (!out.length) {
          print(paneId, "no .robot suites found");
          return true;
        }
        print(paneId, `suites (${out.length}):`, ...out);
        if (out.length >= 60) print(paneId, "… (capped at 60)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "runs") {
      try {
        const r = await api.listRuns(root);
        if (!r.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        print(paneId, ...r.slice(0, 8).map((x) => {
          const total = x.passed + x.failed + x.skipped || 1;
          const pct = Math.round((100 * x.passed) / total);
          return `${x.failed ? "✗" : "✓"} ${pct}% · ✓${x.passed} ✗${x.failed}${x.skipped ? ` ○${x.skipped}` : ""} · ${x.suites.join(", ") || "suites"} · exit ${x.code} · ${new Date(x.ts * 1000).toLocaleString()}`;
        }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "tidy" || head === "fmt") {
      if (!arg) {
        print(paneId, t("term.usageTidy", { n: "tidy <file>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.replace(/^\/+/, "").split(/\s+/)[0]}`;
        const before = await api.readFile(abs);
        const { formatted, changed } = await api.tidyRobot(before);
        if (!changed) {
          print(paneId, `already tidy: ${arg}`);
          return true;
        }
        await api.writeFile(abs, formatted);
        onChanged();
        print(paneId, `tidied ${arg} (${changed} line(s))`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "pythons") {
      try {
        const list = await api.listPythons(root);
        if (!list.length) {
          print(paneId, "no Python installations detected");
          return true;
        }
        print(paneId, ...list.map((p) => `${p.path} (${p.version}) [${p.source}]`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "lib") {
      if (!arg) {
        print(paneId, t("term.usageLib", { n: "lib <LibraryName>" }));
        return true;
      }
      try {
        const lib = await api.libKeywords(undefined, arg.split(/\s+/)[0]);
        print(paneId, `${lib.name}${lib.version ? ` v${lib.version}` : ""} — ${lib.keywords.length} keyword(s):`);
        print(paneId, ...lib.keywords.slice(0, 40).map((k) => `  ${k.name}${k.args.length ? `    ${k.args.join("    ")}` : ""}`));
        if (lib.keywords.length > 40) print(paneId, `  … (${lib.keywords.length - 40} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stop") {
      await stopPane(paneId);
      return true;
    }
    if (head === "st") {
      await shell(paneId, "git status -sb");
      return true;
    }
    if (head === "br") {
      await shell(paneId, "git branch --show-current");
      return true;
    }
    if (head === "lg") {
      await shell(paneId, "git log --oneline -10");
      return true;
    }
    if (head === "status") {
      await shell(paneId, "git status");
      return true;
    }
    if (head === "diff") {
      await shell(paneId, arg ? `git diff -- ${arg} | head -c 8000` : "git diff | head -c 8000", 8000);
      return true;
    }
    if (head === "tail") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const name = parts[0];
      const n = Math.min(500, Math.max(1, parseInt(parts[1] ?? "", 10) || 20));
      if (!name) {
        print(paneId, t("term.usageTail", { n: "tail <file> [lines]" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${name.replace(/^\/+/, "")}`);
        const lines = text.split("\n");
        print(paneId, ...lines.slice(-n).join("\n").slice(-6000).split("\n"));
        if (lines.length > n) print(paneId, `… (showing last ${n} of ${lines.length})`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "wc") {
      if (!arg) {
        print(paneId, t("term.usageWc", { n: "wc <file>" }));
        return true;
      }
      try {
        const text = await api.readFile(`${root}/${arg.replace(/^\/+/, "").split(/\s+/)[0]}`);
        const lns = text.split("\n");
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        print(paneId, `${lns.length} lines · ${words} words · ${text.length} chars`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "b64") {
      if (!arg) {
        print(paneId, t("term.usageB64", { n: "b64 <text>" }));
        return true;
      }
      try {
        print(paneId, btoa(String.fromCharCode(...new TextEncoder().encode(arg))));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "unb64") {
      if (!arg) {
        print(paneId, t("term.usageUnb64", { n: "unb64 <text>" }));
        return true;
      }
      try {
        const bytes = Uint8Array.from(atob(arg.trim()), (c) => c.charCodeAt(0));
        print(paneId, new TextDecoder().decode(bytes));
      } catch {
        print(paneId, t("term.usageUnb64", { n: "unb64 <text>" }));
      }
      return true;
    }
    if (head === "token") {
      const n = Math.min(64, Math.max(1, parseInt(arg.trim(), 10) || 16));
      const buf = new Uint8Array(n);
      crypto.getRandomValues(buf);
      print(paneId, [...buf].map((b) => b.toString(16).padStart(2, "0")).join(""));
      return true;
    }
    if (head === "find") {
      if (!arg) {
        print(paneId, t("term.usageFind", { n: "find <pattern>" }));
        return true;
      }
      try {
        const nodes = await api.listTree(root);
        const q = arg.toLowerCase();
        const out: string[] = [];
        const walk = (n: TreeNode) => {
          for (const c of n.children ?? []) {
            if (out.length >= 50) return;
            const rel = c.path === root ? "" : c.path.startsWith(`${root}/`) ? c.path.slice(root.length + 1) : c.path;
            if (c.name.toLowerCase().includes(q)) out.push(rel + (c.is_dir ? "/" : ""));
            if (c.is_dir) walk(c);
          }
        };
        walk(nodes);
        if (!out.length) {
          print(paneId, t("term.noResults", { n: arg }));
          return true;
        }
        print(paneId, ...out);
        if (out.length >= 50) print(paneId, "… (capped at 50)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "grep") {
      if (!arg) {
        print(paneId, t("term.usageGrep", { n: "grep <text>" }));
        return true;
      }
      try {
        const hits = await api.searchText(root, arg);
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: arg }));
          return true;
        }
        print(paneId, `${hits.length} hit(s) for "${arg}":`, ...hits.slice(0, 30).map((h) => `${h.file}:${h.line}: ${h.preview}`));
        if (hits.length > 30) print(paneId, `… (${hits.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "lint") {
      try {
        if (arg) {
          const abs = `${root}/${arg.replace(/^\/+/, "").split(/\s+/)[0]}`;
          const [exists] = await api.pathsExist([abs]);
          if (!exists) {
            print(paneId, t("terminal.noSuchPath", { n: arg }));
            return true;
          }
          const d = await api.validateLayer(abs, root);
          if (!d.length) {
            print(paneId, `✓ clean: ${arg}`);
            return true;
          }
          print(paneId, `${arg} — ${d.length} issue(s):`, ...d.slice(0, 30).map((x) => `  L${x.line}: ${x.message}`));
          if (d.length > 30) print(paneId, `  … (${d.length - 30} more)`);
        } else {
          const all = await api.validateProject(root);
          const bad = all.filter((f) => f.diagnostics.length);
          const total = bad.reduce((a, f) => a + f.diagnostics.length, 0);
          if (!total) {
            print(paneId, "✓ layers clean");
            return true;
          }
          print(paneId, `layer issues: ${total} in ${bad.length} file(s)`);
          for (const f of bad.slice(0, 8)) {
            print(paneId, `  ${f.file}:`);
            for (const x of f.diagnostics.slice(0, 4)) print(paneId, `    L${x.line}: ${x.message}`);
          }
          if (bad.length > 8) print(paneId, `  … (${bad.length - 8} more files)`);
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "dead") {
      try {
        const d = await api.findUnused(root);
        if (!d.length) {
          print(paneId, t("stats.noDead"));
          return true;
        }
        print(paneId, `possibly unused (${d.length}):`, ...d.slice(0, 30).map((x) => `  [${x.kind}] ${x.name} — ${x.source}:${x.line}`));
        if (d.length > 30) print(paneId, `  … (${d.length - 30} more)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "info") {
      if (!arg) {
        print(paneId, t("term.usageInfo", { n: "info <path>" }));
        return true;
      }
      try {
        const abs = `${root}/${arg.replace(/^\/+/, "").split(/\s+/)[0]}`;
        const [exists] = await api.pathsExist([abs]);
        if (!exists) {
          print(paneId, t("terminal.noSuchPath", { n: arg }));
          return true;
        }
        const i = await api.fileInfo(abs);
        const when = i.modified ? new Date(i.modified * 1000).toLocaleString() : "—";
        print(paneId, `${i.name} — ${i.is_dir ? "folder" : `file${i.extension ? ` (.${i.extension})` : ""}`}`);
        print(paneId, `size: ${i.size.toLocaleString("en-US")} bytes · modified: ${when}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "ren") {
      const parts = arg.split(/\s+/).filter(Boolean);
      if (parts.length < 2) {
        print(paneId, t("term.usageRen", { n: "ren <old> <new>" }));
        return true;
      }
      try {
        await api.renamePath(`${root}/${parts[0].replace(/^\/+/, "")}`, `${root}/${parts[1].replace(/^\/+/, "")}`);
        onChanged();
        print(paneId, t("term.renamed", { o: parts[0], n: parts[1] } as never));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "venv") {
      try {
        const py = await api.detectPython();
        const name = arg.split(/\s+/).filter(Boolean)[0];
        print(paneId, `creating venv with ${py.python}${name ? ` as ${name}` : ""}…`);
        const msg = await api.createVenv(root, py.python, name || undefined);
        onChanged();
        print(paneId, String(msg || "venv ready — pick it in the Env panel"));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "py") {
      if (!arg) {
        print(paneId, t("term.usagePy", { n: "py <code>" }));
        return true;
      }
      await shell(paneId, `python3 -c "${arg.replace(/"/g, '\\"')}"`);
      return true;
    }
    if (head === "serve") {
      const port = /^\d+$/.test(arg.trim()) ? arg.trim() : "8000";
      print(paneId, t("terminal.serving", { n: port }));
      await shell(paneId, `python3 -m http.server ${port}`);
      return true;
    }
    if (head === "kw") {
      if (!onOpenBuilder) {
        print(paneId, t("terminal.openUnsupported"));
        return true;
      }
      onOpenBuilder("kw");
      return true;
    }
    if (head === "tc") {
      if (!onOpenBuilder) {
        print(paneId, t("terminal.openUnsupported"));
        return true;
      }
      onOpenBuilder("test");
      return true;
    }
    if (head === "uuid") {
      print(paneId, generateUuid());
      return true;
    }
    if (head === "pass") {
      const parts = arg.split(/\s+/).filter(Boolean);
      const len = Math.min(64, Math.max(4, parseInt(parts[0] ?? "", 10) || 16));
      const symbols = !parts.some((p) => /^(nosym|plain|alnum)$/i.test(p));
      print(paneId, generatePassword(len, symbols));
      return true;
    }
    if (head === "mail") {
      const [f, l] = arg.split(/\s+/).filter(Boolean);
      print(paneId, `${generateUsername(f || "test", l || "user")}@example.test`);
      return true;
    }
    if (head === "phone") {
      const q = arg.trim().replace(/^\+/, "").toLowerCase();
      const all = COUNTRIES;
      const c = q
        ? all.find((x) => x.code.toLowerCase() === q || x.phone.replace(/\D/g, "") === q.replace(/\D/g, "")) ?? pick(all)
        : pick(all);
      print(paneId, generatePhone(c));
      return true;
    }
    if (head === "files") {
      try {
        const s = await api.projectStats(root);
        const entries = Object.entries(s.files as Record<string, number>).sort((a, b) => b[1] - a[1]);
        const total = entries.reduce((a, [, v]) => a + v, 0);
        print(paneId, `files: ${total}`, ...entries.map(([k, v]) => `  .${k} ×${v}`));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "df") {
      await shell(paneId, "git diff --stat");
      return true;
    }
    if (head === "fix") {
      if (!onFixAll) {
        print(paneId, t("terminal.openUnsupported"));
        return true;
      }
      print(paneId, t("terminal.fixing"));
      onFixAll();
      return true;
    }
    if (head === "which") {
      if (!arg.trim()) {
        print(paneId, t("term.usageWhich", { n: "which <cmd>" }));
        return true;
      }
      const name = arg.trim().split(/\s+/)[0].toLowerCase();
      const hit = SLASH_BY_LEN.find((c) => c.cmd.toLowerCase() === name);
      if (hit) print(paneId, `${hit.cmd}: built-in — ${hit.desc}`);
      else print(paneId, `${name}: system shell command`);
      return true;
    }
    if (head === "jobs") {
      const all = terms.flatMap((x) => x.panes.map((p) => ({ term: x.name, pane: p })));
      print(paneId, ...all.map((x, i) => `${x.pane.id === focusPaneId ? "●" : "○"} ${x.term} · ${x.pane.cwd || "~"}${x.pane.busy ? " · running" : ""}`));
      return true;
    }
    if (head === "load" || head === "source") {
      if (!arg.trim()) {
        print(paneId, t("term.usageLoad", { n: "load <file>" }));
        return true;
      }
      if (loadDepth.current > 0) {
        print(paneId, t("term.noNested"));
        return true;
      }
      try {
        const abs = `${root}/${arg.trim().split(/\s+/)[0].replace(/^\/+/, "")}`;
        const [exists] = await api.pathsExist([abs]);
        if (!exists) {
          print(paneId, t("terminal.noSuchPath", { n: arg.trim() }));
          return true;
        }
        const text = await api.readFile(abs);
        const lines = text.split("\n").map((s) => s.trim()).filter((s) => s && !s.startsWith("#")).slice(0, 100);
        if (!lines.length) {
          print(paneId, t("term.noResults", { n: abs }));
          return true;
        }
        loadDepth.current += 1;
        try {
          for (const ln of lines) {
            print(paneId, `$ ${ln}`);
            if (await builtin(termId, paneId, ln)) continue;
            await shell(paneId, ln);
          }
        } finally {
          loadDepth.current -= 1;
        }
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "coin") {
      print(paneId, generateCoinFlip().en);
      return true;
    }
    if (head === "dice") {
      const n = Math.min(100, Math.max(2, parseInt(arg.trim(), 10) || 6));
      print(paneId, generateDice(n));
      return true;
    }
    if (head === "pin") {
      print(paneId, String(Math.floor(1000 + Math.random() * 9000)));
      return true;
    }
    if (head === "lorem") {
      const n = Math.min(5, Math.max(1, parseInt(arg.trim(), 10) || 2));
      print(paneId, generateParagraph(n, "en").en);
      return true;
    }
    if (head === "slug") {
      if (!arg.trim()) {
        print(paneId, t("term.usageSlug", { n: "slug <text>" }));
        return true;
      }
      print(paneId, toSnakeCase(arg.trim()) || arg.trim());
      return true;
    }
    if (head === "note") {
      const text = arg.trim();
      if (!text) {
        print(paneId, t("term.usageNote", { n: "note <text>" }));
        return true;
      }
      try {
        const now = Date.now();
        const all = loadNotes(root);
        const title = text.length > 60 ? `${text.slice(0, 60)}…` : text;
        storeNotes(root, [{ id: `${now}`, title, body: text, updated: now, created: now }, ...all]);
        window.dispatchEvent(new CustomEvent("easyrf:notes-changed", { detail: { root } }));
        print(paneId, t("term.noted", { n: title }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "notes") {
      const list = loadNotes(root);
      if (!list.length) {
        print(paneId, t("notes.empty"));
        return true;
      }
      const n = Math.min(20, Math.max(1, parseInt(arg.trim(), 10) || 10));
      print(paneId, ...list.slice(0, n).map((x) => `• ${x.title || t("notes.untitled")} — ${new Date(x.updated).toLocaleString()}`));
      return true;
    }
    if (head === "stash") {
      await shell(paneId, `git stash push -m "${arg.trim().replace(/"/g, "") || "easyrf"}"`);
      return true;
    }
    if (head === "pop") {
      await shell(paneId, "git stash pop");
      return true;
    }
    if (head === "undo") {
      if (!arg.trim()) {
        print(paneId, t("term.usageUndo", { n: "undo <file>" }));
        return true;
      }
      try {
        const ok = await confirmNative(t("git.confirmDiscard", { n: arg.trim() }));
        if (!ok) return true;
        await shell(paneId, `git checkout -- ${arg.trim()}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "init") {
      await shell(paneId, "git init");
      return true;
    }
    if (head === "pyfile") {
      const parts = arg.split(/\s+/).filter(Boolean);
      if (!parts.length) {
        print(paneId, t("term.usagePyfile", { n: "pyfile <file> [args…]" }));
        return true;
      }
      try {
        const py = await api.detectPython();
        const abs = `${root}/${parts[0].replace(/^\/+/, "")}`;
        const [exists] = await api.pathsExist([abs]);
        if (!exists) {
          print(paneId, t("terminal.noSuchPath", { n: parts[0] }));
          return true;
        }
        await shell(paneId, `${py.python} "${abs}"${parts.length > 1 ? ` ${parts.slice(1).join(" ")}` : ""}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "report") {
      try {
        const all = await api.listRuns(root);
        if (!all.length) {
          print(paneId, t("results.empty"));
          return true;
        }
        const r = all[0];
        const s = await api.resultsSummary(r.output_xml);
        const total = s.passed + s.failed + s.skipped;
        print(paneId, `last run — ✓${s.passed} ✗${s.failed} ○${s.skipped} (${total} tests), exit ${r.code}`);
        for (const su of s.suites.slice(0, 15)) {
          print(paneId, `  ${su.failed ? "✗" : "✓"} ${su.name} — ✓${su.passed} ✗${su.failed}`);
        }
        if (s.suites.length > 15) print(paneId, `  … (${s.suites.length - 15} more suites)`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "replace") {
      const bar = arg.indexOf("|");
      if (bar < 0 || !arg.slice(0, bar).trim()) {
        print(paneId, t("term.usageReplace", { n: "replace <find> | <with> [--apply]" }));
        return true;
      }
      const apply = /\s--apply\s*$/.test(arg);
      const core = apply ? arg.replace(/\s*--apply\s*$/, "") : arg;
      const at = core.indexOf("|");
      const query = core.slice(0, at).trim();
      const replacement = core.slice(at + 1).trim();
      if (!query) {
        print(paneId, t("term.usageReplace", { n: "replace <find> | <with> [--apply]" }));
        return true;
      }
      try {
        const hits = await api.searchReplace(root, query, replacement, false, false, true);
        if (!hits.length) {
          print(paneId, t("term.noResults", { n: query }));
          return true;
        }
        if (!apply) {
          print(paneId, `dry run — ${hits.length} match(es) for "${query}":`);
          for (const h of hits.slice(0, 15)) print(paneId, `  ${h.file}:${h.line}: ${h.before} → ${h.after}`);
          if (hits.length > 15) print(paneId, `  … (${hits.length - 15} more)`);
          print(paneId, t("term.applyHint"));
          return true;
        }
        const ok = await confirmNative(t("terminal.confirmReplace", { n: hits.length }));
        if (!ok) return true;
        const res = await api.searchReplace(root, query, replacement, false, false, false);
        onChanged();
        print(paneId, t("term.replaced", { n: res.length }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "ver") {
      await shell(paneId, "python3 --version && python -m robot --version");
      return true;
    }
    if (head === "pip") {
      const sub = (rest[0] ?? "").toLowerCase();
      if (sub === "install") {
        const pkgs = rest.slice(1).filter(Boolean);
        if (!pkgs.length) {
          print(paneId, t("term.usagePip", { n: "pip install <pkgs>" }));
          return true;
        }
        try {
          const py = await api.detectPython();
          print(paneId, `installing with ${py.python}…`);
          const msg = await api.pipInstall(py.python, pkgs);
          print(paneId, String(msg || "done"));
        } catch (e: any) {
          print(paneId, String(e));
        }
        return true;
      }
      // Bare `pip ...` runs in the shell, tracked and stoppable; bare `pip`
      // lists installed packages (same as the toolbar button).
      await shell(paneId, arg ? `pip ${arg}` : "pip list");
      return true;
    }
    if ((head === "python" || head === "python3") && !arg) {
      // A bare REPL would hang waiting on stdin (interactive programs are
      // unsupported) — point at the one-liner form instead.
      print(paneId, t("term.usagePy", { n: "py <code>" }));
      return true;
    }
    if (head === "gen") {
      const [name, sizeRaw] = arg.split(/\s+/).filter(Boolean);
      if (!name || !sizeRaw) {
        print(paneId, t("term.usageGen", { n: "gen <file> <size> (e.g. 10kb, 5mb)" }));
        return true;
      }
      const m = sizeRaw.toLowerCase().match(/^([\d.]+)(b|kb|mb|gb)?$/);
      const mult = m?.[2] === "gb" ? 1024 ** 3 : m?.[2] === "mb" ? 1024 ** 2 : m?.[2] === "kb" ? 1024 : 1;
      const bytes = Math.floor(Number(m?.[1] ?? NaN) * mult);
      if (!m || !Number.isFinite(bytes) || bytes <= 0 || bytes > 2 * 1024 ** 3) {
        print(paneId, t("term.usageGen", { n: "gen <file> <size> (e.g. 10kb, 5mb)" }));
        return true;
      }
      try {
        const out = await api.generateSizedFile(`${root}/${name.replace(/^\/+/, "")}`, bytes, null, false, null, null, null);
        onChanged();
        print(paneId, t("term.createdFile", { n: `${out.path} (${bytes} bytes)` }));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "stub") {
      if (!arg) {
        print(paneId, t("term.usageStub", { n: "stub <path>" }));
        return true;
      }
      try {
        const msg = await api.createStubFile(`${root}/${arg.replace(/^\/+/, "").split(/\s+/)[0]}`);
        onChanged();
        print(paneId, String(msg));
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "disk") {
      try {
        const d = await api.projectDiskUsage(root);
        const human = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(2)} GiB` : n >= 1024 ** 2 ? `${(n / 1024 ** 2).toFixed(1)} MiB` : n >= 1024 ? `${(n / 1024).toFixed(0)} KiB` : `${n} B`);
        print(paneId, `disk: ${human(d.totalBytes)} · ${d.fileCount} files in ${d.dirCount} dirs`);
        const exts = Object.entries(d.byExt as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 8);
        if (exts.length) print(paneId, exts.map(([k, v]) => `.${k} ${human(v)}`).join(" · "));
        for (const l of (d.largest ?? []).slice(0, 5)) print(paneId, `  ${human(l.size)}  ${l.path}`);
        if (d.truncated) print(paneId, "… (truncated)");
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "sys") {
      try {
        const s = await api.systemStats();
        const gb = (n: number) => `${(n / 1024 ** 3).toFixed(1)} GiB`;
        print(paneId, `${s.os}${s.osVersion ? ` ${s.osVersion}` : ""} · ${s.cpu_count} CPUs @ ${Math.round(s.cpuUsage)}% · uptime ${(s.uptime / 3600).toFixed(1)}h`);
        print(paneId, `mem ${gb(s.memUsed)} / ${gb(s.memTotal)} · swap ${gb(s.swapUsed)} / ${gb(s.swapTotal)}`);
      } catch (e: any) {
        print(paneId, String(e));
      }
      return true;
    }
    if (head === "health") {
      // Alias of the full project checkup.
      return builtin(termId, paneId, "doctor");
    }
    if (head === "robot") {
      return builtin(termId, paneId, `rf ${arg}`.trim());
    }
    if (head === "co") {
      if (!arg) {
        print(paneId, t("term.usageCo", { n: "co <branch>" }));
        return true;
      }
      await shell(paneId, `git checkout ${arg.split(/\s+/)[0]}`);
      return true;
    }
    if (head === "root") {
      print(paneId, `${root.split("/").filter(Boolean).pop() ?? root}`, root);
      return true;
    }
    return false;
  }

  function expandHistory(cmd: string, h: string[]): string | null {
    // "!!" = last command, "!3" = history entry #3 (as numbered by `history`),
    // "!foo" = most recent command starting with "foo".
    if (cmd !== "!!" && !cmd.startsWith("!")) return cmd;
    const prefix = cmd === "!!" ? "" : cmd.slice(1);
    if (!prefix) return h[0] ?? null;
    if (/^\d+$/.test(prefix)) {
      const n = Number(prefix);
      return n >= 1 && n <= h.length ? h[n - 1] : null;
    }
    return h.find((x) => x.startsWith(prefix)) ?? null;
  }

  async function run(termId: string, paneId: string, raw?: string, historySeed?: string[]) {
    const pane = terms.flatMap((x) => x.panes).find((p) => p.id === paneId);
    let command = (raw ?? pane?.cmd ?? "").trim();
    // Leading "/" resolves against the slash menu: an exact function match
    // runs the completed command ("/git" -> "git"), anything else (absolute
    // paths like "/tmp", unknown names) runs literally in the shell.
    if (command.startsWith("/")) {
      if (command.length === 1) {
        print(paneId, t("terminal.slashHint"));
        return;
      }
      const stripped = command.slice(1);
      const lower = stripped.toLowerCase();
      const hit = SLASH_BY_LEN.find((c) => {
        const name = c.cmd.toLowerCase();
        return lower === name || lower.startsWith(`${name} `);
      });
      if (hit) {
        const rest = stripped.slice(hit.cmd.length).trimStart();
        command = rest ? `${hit.insert.replace(/\s+$/, "")} ${rest}` : hit.insert.trim();
      }
    }
    const h = historySeed ?? hist;
    if (command === "!!" || command.startsWith("!")) {
      const prefix = command === "!!" ? "" : command.slice(1);
      const found = expandHistory(command, h);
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
      <div className="panel-card term-side" aria-label="Terminal actions">
        <div className="term-side-group">
          <span className="term-side-lb">{t("terminal.groupNew")}</span>
          <button disabled={!focusPane || focusPane.busy} onClick={() => promptAdd("file")} title={t("tip.termAddFile")}>
            <FilePlus size={14} aria-hidden /> {t("terminal.file")}
          </button>
          <button disabled={!focusPane || focusPane.busy} onClick={() => promptAdd("folder")} title={t("tip.termAddFolder")}>
            <FolderPlus size={14} aria-hidden /> {t("terminal.folder")}
          </button>
        </div>
        <div className="term-side-group">
          <span className="term-side-lb">{t("terminal.groupRun")}</span>
          <button disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, "pwd")} title={t("tip.termPwd")}>
            <Folder size={14} aria-hidden /> pwd
          </button>
          <button className="term-run" disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, "rn")} title={t("tip.termRn")}>
            <Play size={14} aria-hidden /> rn
          </button>
          <button disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, "rf")} title={t("tip.termRf")}>
            <FlaskConical size={14} aria-hidden /> rf
          </button>
          {QUICK_FNS.map((q) => (
            <button key={q.label} disabled={!focusPane || focusPane.busy} onClick={() => focusPane && run(active.id, focusPane.id, q.cmd)} title={q.title}>
              <q.Icon size={14} aria-hidden /> {q.label}
            </button>
          ))}
        </div>
        <div className="term-side-group">
          <span className="term-side-lb">{t("terminal.groupTools")}</span>
          <button className={showHist ? "active" : ""} onClick={() => setShowHist((v) => !v)} title="Browse, re-run or recall command history">
            <HistoryIcon size={14} aria-hidden />{t("terminal.historyBtn")}{hist.length ? ` (${hist.length})` : ""}
          </button>
          <button disabled={!focusPane} onClick={() => focusPane && updatePane(focusPane.id, (p) => ({ ...p, lines: [] }))} title={t("terminal.clear")}>
            <Eraser size={14} aria-hidden /> {t("terminal.clear")}
          </button>
          <button disabled={!hist.length} onClick={() => { setHist([]); storeHist(root, []); histIdx.current = {}; }} title={t("terminal.clearHistHint")}>
            <Trash2 size={14} aria-hidden /> {t("terminal.clearHist")}
          </button>
        </div>
        <span className="term-spacer" style={{ flex: 1, minHeight: 4 }} />
        <div className="term-side-group">
          <span className="term-side-lb">{t("terminal.groupPanes")}</span>
          <button onClick={splitActive} disabled={!active || active.panes.length >= MAX_PANES} title="Split active terminal (split)">
            <Columns2 size={14} aria-hidden /> {t("terminal.split")}
          </button>
          {active && active.panes.length > 1 && (
            <button onClick={unsplitActive} title="Collapse to one pane (unsplit)">
              <Minimize2 size={14} aria-hidden /> {t("terminal.unsplit")}
            </button>
          )}
        </div>
      </div>
      <div className="term-main">
        <div className="panel-card term-tabsbar">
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
          {active.panes.length === 1 && (() => {
            const fp = focusPane ?? active.panes[0];
            if (!fp) return null;
            const full = fp.cwd ? `${root}/${fp.cwd}` : root;
            return (
              <>
                <span style={{ flex: 1, minWidth: 8 }} />
                <span className="term-mdiv" aria-hidden />
                <span className="term-status">
                  <span className={`term-dot${fp.busy ? " busy" : ""}`} aria-hidden />
                  <span className="term-cwdpill" title={full}>
                    <Folder size={12} aria-hidden />
                    <span>{shortCwd(fp.cwd)}</span>
                  </span>
                  {!!fp.lines.length && (
                    <span className="term-lines muted">{fp.lines.length}</span>
                  )}
                  {fp.busy && (
                    <span className="term-running">
                      <LoaderCircle size={12} aria-hidden className="spin" />
                      {t("terminal.running")}
                    </span>
                  )}
                </span>
                <div className="dg-actionbar" role="group" aria-label="Pane actions">
                  <button className="icon-btn dg-act" onClick={() => copyPane(fp.id)} title={t("terminal.copy")}>
                    {copiedPane === fp.id ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                  </button>
                  <button className="icon-btn dg-act" onClick={() => updatePane(fp.id, (p) => ({ ...p, lines: [] }))} title={t("terminal.clear")}>
                    <Eraser size={13} aria-hidden />
                  </button>
                  {fp.busy && !!fp.runId && (
                    <button className="icon-btn danger dg-act" onClick={() => stopPane(fp.id)} title={t("terminal.stop")}>
                      <Square size={12} aria-hidden />
                    </button>
                  )}
                </div>
              </>
            );
          })()}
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
            bare={active.panes.length === 1}
            onFocusPane={() => setFocusPaneId(p.id)}
            onCmd={(v) => updatePane(p.id, (prev) => ({ ...prev, cmd: v }))}
            onSubmit={() => run(active.id, p.id)}
            onSubmitRaw={(c) => run(active.id, p.id, c)}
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
    </div>
  );
}
