import { useEffect, useMemo, useRef, useState } from "react";
import { useT } from "./i18n";
import {
  Boxes,
  Check,
  Copy,
  ExternalLink,
  FilePlus2,
  Files,
  Folder,
  FolderGit2,
  GitBranch,
  LayoutDashboard,
  PencilLine,
  Play,
  Search,
  Settings2,
  Sparkles,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { FileIcon } from "./icons";
import { api } from "./api";

export type PaletteCommand = { id: string; title: string; hint?: string; shortcut?: string; run: () => void };
export type PaletteFile = { path: string; name: string };
export type PaletteKw = { name: string; source: string; line: number; args?: string[]; doc?: string; value?: string };

type Filter = "all" | "cmd" | "file" | "kw" | "var";
type CmdGroup = "project" | "file" | "create" | "run" | "edit" | "git" | "view" | "settings";

const GROUP_ORDER: CmdGroup[] = ["project", "file", "create", "run", "edit", "git", "view", "settings"];

function cmdGroupOf(id: string): CmdGroup {
  if (id.startsWith("recent:")) return "project";
  switch (id) {
    case "open":
    case "openNewWindow":
    case "newWindow":
    case "new-proj":
    case "close":
      return "project";
    case "git":
    case "toggle-git-badges":
    case "git-file-history":
      return "git";
  }
  if (
    id.startsWith("git-") ||
    id.startsWith("git:")
  )
    return "git";
  if (
    id === "save" ||
    id === "save-all" ||
    id === "open-file" ||
    id === "open-in-system" ||
    id === "file-details" ||
    id === "reveal-explorer" ||
    id === "copy-filename" ||
    id === "copy-dir" ||
    id === "copy-root" ||
    id === "reveal-root" ||
    id === "palette-new-file" ||
    id === "palette-new-folder" ||
    id === "new-robot" ||
    id === "new-resource" ||
    id === "new-pylib" ||
    id === "new-variables" ||
    id === "new-file-here" ||
    id === "new-folder-here" ||
    id === "gen-sized" ||
    id === "refresh" ||
    id === "reveal" ||
    id === "copy-path" ||
    id === "copy-rel" ||
    id === "duplicate-file" ||
    id === "delete-file" ||
    id === "rename-file" ||
    id === "move-file" ||
    id === "save-copy-as" ||
    id === "create-stub"
  )
    return "file";
  if (
    id === "new-kw" ||
    id === "new-test" ||
    id === "new-locator" ||
    id === "add-variable" ||
    id === "create-snippet" ||
    id === "insert-resource"
  )
    return "create";
  if (
    id === "run" ||
    id === "run-file" ||
    id === "run-cursor" ||
    id === "stop-run" ||
    id === "rerun-last" ||
    id === "rerun-failed-file" ||
    id === "run-all" ||
    id === "run-tag" ||
    id === "run-exclude-tag" ||
    id === "copy-last-summary" ||
    id === "bridge-status" ||
    id === "bridge-start" ||
    id === "bridge-stop" ||
    id === "toggle-bp" ||
    id === "run-to-cursor" ||
    id === "bp-list" ||
    id === "bp-clear" ||
    id === "repl" ||
    id === "notebook"
  )
    return "run";
  if (id.startsWith("run-") || id.startsWith("rerun") || id.startsWith("bp-")) return "run";
  if (
    id === "explorer" ||
    id === "keywords" ||
    id === "ai" ||
    id === "results" ||
    id === "search" ||
    id === "search-replace" ||
    id === "kanban" ||
    id === "notes" ||
    id === "api" ||
    id === "terminal" ||
    id === "problems" ||
    id === "tags" ||
    id === "bookmarks" ||
    id === "snippets" ||
    id === "profiles" ||
    id === "imports" ||
    id === "vars" ||
    id === "docs" ||
    id === "export-docs" ||
    id === "dupes" ||
    id === "health" ||
    id === "libs" ||
    id === "widgets" ||
    id === "datagen" ||
    id === "performance" ||
    id === "outline" ||
    id === "suites" ||
    id === "debug" ||
    id === "history" ||
    id === "coverage" ||
    id === "env" ||
    id === "db" ||
    id === "trace" ||
    id === "evidence" ||
    id === "todos" ||
    id === "stats" ||
    id === "reset-layout" ||
    id === "toggle-left" ||
    id === "toggle-right" ||
    id === "toggle-bottom" ||
    id === "show-all-panels" ||
    id === "grid-view" ||
    id === "diff-view" ||
    id === "close-split" ||
    id === "next-tab" ||
    id === "prev-tab" ||
    id === "pin-tab" ||
    id === "close-tab" ||
    id === "close-others" ||
    id === "close-right" ||
    id === "close-unpinned" ||
    id === "close-all-tabs" ||
    id.startsWith("dock-") ||
    id.startsWith("split-") ||
    id.startsWith("close-")
  )
    return "view";
  if (
    id === "theme" ||
    id.startsWith("theme:") ||
    id.startsWith("icons:") ||
    id === "lang" ||
    id === "settings" ||
    id === "shortcuts" ||
    id === "python-detect" ||
    id === "python-list" ||
    id === "robot-version" ||
    id === "browser-init" ||
    id === "pip-install" ||
    id === "create-venv" ||
    id.startsWith("open-docs-") ||
    id.startsWith("toggle-")
  )
    return "settings";
  return "edit";
}

function fuzzy(hay: string, needle: string): boolean {
  hay = hay.toLowerCase();
  needle = needle.toLowerCase();
  let i = 0;
  for (const ch of needle) {
    i = hay.indexOf(ch, i);
    if (i === -1) return false;
    i++;
  }
  return true;
}

// -1 = no match, lower is better. Prefers prefix > substring > fuzzy subsequence.
function scoreHay(hay: string, needle: string): number {
  if (!needle) return 0;
  const h = hay.toLowerCase();
  const n = needle.toLowerCase().trim();
  if (!n) return 0;
  if (h === n) return 0;
  if (h.startsWith(n)) return 1;
  const first = h.split(/[\s/\\:._-]+/).find((w) => w.startsWith(n));
  if (first) return 2;
  if (h.includes(n)) return 3;
  return fuzzy(h, n) ? 4 : -1;
}

function matchesCmd(title: string, hint: string | undefined, shortcut: string | undefined, q: string): boolean {
  if (!q.trim()) return true;
  return scoreHay(`${title} ${hint ?? ""} ${shortcut ?? ""}`, q) >= 0;
}

type Row = {
  kind: "cmd" | "file" | "kw" | "var";
  label: string;
  /** Second-line meta: root-relative path (+ :line for kw/var). */
  sub: string;
  /** First-line trailing detail: args preview for keywords, value for variables. */
  detail?: string;
  /** Absolute path for tooltips / actions. */
  absPath?: string;
  line?: number;
  args?: string[];
  value?: string;
  doc?: string;
  shortcut?: string;
  group: CmdGroup | null;
  act: () => void;
};

const GROUP_ICON: Record<CmdGroup, typeof Zap> = {
  project: FolderGit2,
  file: FilePlus2,
  create: Sparkles,
  run: Play,
  edit: PencilLine,
  git: GitBranch,
  view: LayoutDashboard,
  settings: Settings2,
};

function normalizeSlashes(p: string): string {
  return String(p ?? "").replace(/\\/g, "/");
}

/** Prefix-only root strip for display: never mangles mid-string matches. */
function relOf(root: string, abs: string): string {
  const b = normalizeSlashes(root).replace(/\/+$/, "");
  const s = normalizeSlashes(abs);
  if (!b) return s;
  if (s === b) return "";
  if (s.startsWith(`${b}/`)) return s.slice(b.length + 1);
  return s;
}

function kwCallText(name: string, args?: string[]): string {
  const a = (args ?? []).filter(Boolean);
  return a.length ? `${name}    ${a.join("    ")}` : name;
}

export default function CommandPalette({ commands, files, keywords, variables, iconPack = "emoji", root = "", initialFilter = "all", onOpenFile, onGoto, onClose, onCopy }: {
  commands: PaletteCommand[];
  files: PaletteFile[];
  keywords: PaletteKw[];
  variables?: PaletteKw[];
  iconPack?: string;
  root?: string;
  initialFilter?: Filter;
  onOpenFile: (path: string) => void;
  onGoto: (absPath: string, line: number) => void;
  onClose: () => void;
  onCopy?: (text: string) => void;
}) {
  const { t } = useT();
  const tr = t as (k: string) => string;
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setFilter(initialFilter);
    setSel(0);
  }, [initialFilter]);

  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);

  const query = q.trim();
  // Prefix shortcuts: `>cmd` actions, `@file` files, `#kw` keywords, `$var` variables, `?` help.
  // They set the effective filter and strip the prefix for matching.
  const { effectiveFilter, effectiveQuery } = useMemo(() => {
    const t = query;
    if (t.startsWith(">")) return { effectiveFilter: "cmd" as Filter, effectiveQuery: t.slice(1).trim() };
    if (t.startsWith("@")) return { effectiveFilter: "file" as Filter, effectiveQuery: t.slice(1).trim() };
    if (t.startsWith("#")) return { effectiveFilter: "kw" as Filter, effectiveQuery: t.slice(1).trim() };
    if (t.startsWith("$")) return { effectiveFilter: "var" as Filter, effectiveQuery: t.slice(1).trim() };
    if (t.startsWith("?")) return { effectiveFilter: "cmd" as Filter, effectiveQuery: t.slice(1).trim() };
    return { effectiveFilter: filter, effectiveQuery: t };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, filter]);

  const rankCmd = (c: PaletteCommand, needle: string) =>
    scoreHay(`${c.title} ${c.hint ?? ""} ${c.shortcut ?? ""}`, needle);

  // Keywords are definitions only — a variable-looking name (${...}/@{...})
  // can never be a keyword definition; it belongs to Variables.
  const kwDefs = useMemo(
    () => (keywords ?? []).filter((k) => !/^\s*[$@&%]\{/.test(k.name ?? "")),
    [keywords],
  );

  const cmdTotals = useMemo(() => {
    if (!effectiveQuery) return commands;
    return commands
      .map((c) => ({ c, s: rankCmd(c, effectiveQuery) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => a.s - b.s || a.c.title.localeCompare(b.c.title))
      .map((x) => x.c);
  }, [effectiveQuery, commands]);
  const fileTotals = useMemo(() => {
    if (!effectiveQuery) return files;
    return files
      .map((f) => ({ f, s: scoreHay(`${f.name} ${f.path} ${relOf(root, f.path)}`, effectiveQuery) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => a.s - b.s || a.f.name.localeCompare(b.f.name))
      .map((x) => x.f);
  }, [effectiveQuery, files, root]);
  const kwTotals = useMemo(() => {
    if (!effectiveQuery) return kwDefs;
    return kwDefs
      .map((k) => ({ k, s: scoreHay(`${k.name} ${(k.args ?? []).join(" ")} ${k.doc ?? ""} ${k.source} ${relOf(root, k.source)}`, effectiveQuery) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => a.s - b.s || a.k.name.localeCompare(b.k.name))
      .map((x) => x.k);
  }, [effectiveQuery, kwDefs, root]);
  const varTotals = useMemo(() => {
    const vars = variables ?? [];
    if (!effectiveQuery) return vars;
    return vars
      .map((v) => ({ v, s: scoreHay(`${v.name} ${v.value ?? ""} ${v.source} ${relOf(root, v.source)}`, effectiveQuery) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => a.s - b.s || a.v.name.localeCompare(b.v.name))
      .map((x) => x.v);
  }, [effectiveQuery, variables, root]);

  const activeFilter: Filter = effectiveFilter;
  const LIMITS: Record<Filter, { cmd: number; file: number; kw: number; v: number }> = {
    all: { cmd: 16, file: 6, kw: 6, v: 6 },
    cmd: { cmd: 50, file: 0, kw: 0, v: 0 },
    file: { cmd: 0, file: 30, kw: 0, v: 0 },
    kw: { cmd: 0, file: 0, kw: 30, v: 0 },
    var: { cmd: 0, file: 0, kw: 0, v: 30 },
  };
  const lim = LIMITS[activeFilter];

  const cmdHits = useMemo(() => cmdTotals.slice(0, lim.cmd), [cmdTotals, lim.cmd]);
  const fileHits = useMemo(() => fileTotals.slice(0, lim.file), [fileTotals, lim.file]);
  const kwHits = useMemo(() => kwTotals.slice(0, lim.kw), [kwTotals, lim.kw]);
  const varHits = useMemo(() => varTotals.slice(0, lim.v), [varTotals, lim.v]);

  type Section = { key: string; title: string; rows: Row[] };
  const sections: Section[] = useMemo(() => {
    const out: Section[] = [];
    const groupLabel = (g: CmdGroup) =>
      tr(
        {
          project: "palette.catProject",
          file: "palette.catFile",
          create: "palette.catCreate",
          run: "palette.catRun",
          edit: "palette.catEdit",
          git: "palette.catGit",
          view: "palette.catView",
          settings: "palette.catSettings",
        }[g] as any,
      );
    if (activeFilter === "all" || activeFilter === "cmd") {
      for (const g of GROUP_ORDER) {
        const hits = cmdHits.filter((c) => cmdGroupOf(c.id) === g);
        if (!hits.length) continue;
        out.push({
          key: `cmd-${g}`,
          title: groupLabel(g),
          rows: hits.map((c) => ({ kind: "cmd" as const, label: c.title, sub: c.hint ?? "", shortcut: c.shortcut, group: g, act: c.run })),
        });
      }
      if (activeFilter === "cmd") return out;
    }
    if ((activeFilter === "all" || activeFilter === "file") && fileHits.length) {
      out.push({
        key: "files",
        title: tr("palette.groupFiles" as any),
        rows: fileHits.map((f) => {
          const rel = relOf(root, f.path) || f.name;
          return { kind: "file" as const, label: f.name, sub: rel, absPath: f.path, group: null, act: () => onOpenFile(f.path) };
        }),
      });
    }
    if ((activeFilter === "all" || activeFilter === "kw") && kwHits.length) {
      out.push({
        key: "kws",
        title: tr("palette.groupKeywords" as any),
        rows: kwHits.map((k) => {
          const rel = relOf(root, k.source) || k.source;
          const args = k.args ?? [];
          return {
            kind: "kw" as const,
            label: k.name,
            detail: args.length ? args.join("    ") : (k.doc ? String(k.doc).slice(0, 120) : ""),
            sub: `${rel}:${k.line}`,
            absPath: k.source,
            line: k.line,
            args,
            doc: k.doc,
            group: null,
            act: () => onGoto(k.source, k.line),
          };
        }),
      });
    }
    if ((activeFilter === "all" || activeFilter === "var") && varHits.length) {
      out.push({
        key: "vars",
        title: tr("palette.groupVariables" as any),
        rows: varHits.map((v) => {
          const rel = relOf(root, v.source) || v.source;
          return {
            kind: "var" as const,
            label: v.name,
            detail: v.value ?? "",
            sub: `${rel}:${v.line}`,
            absPath: v.source,
            line: v.line,
            value: v.value,
            group: null,
            act: () => onGoto(v.source, v.line),
          };
        }),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return out;
  }, [cmdHits, fileHits, kwHits, varHits, activeFilter, root]);

  const rows: Row[] = useMemo(() => sections.flatMap((s) => s.rows), [sections]);
  // Global index -> section offset for headers.
  const sectionStarts = useMemo(() => {
    const starts: number[] = [];
    let acc = 0;
    for (const s of sections) {
      starts.push(acc);
      acc += s.rows.length;
    }
    return starts;
  }, [sections]);

  function sectionOfGlobal(i: number): string | null {
    for (let si = sections.length - 1; si >= 0; si--) {
      if (i === sectionStarts[si]) return sections[si].title;
    }
    return null;
  }

  useEffect(() => setSel(0), [q, filter, effectiveQuery, activeFilter]);

  // Clamp selection when the result set shrinks (e.g. typing narrows hits).
  useEffect(() => {
    setSel((s) => Math.max(0, Math.min(s, Math.max(0, rows.length - 1))));
  }, [rows.length]);

  // Keep the selected row visible while navigating a long list.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${sel}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  function runRow(i: number): boolean {
    const r = rows[i];
    if (!r) return false;
    try {
      r.act();
    } catch {
      // Action failures surface via their own toasts; keep palette behavior stable.
    }
    onClose();
    return true;
  }

  async function doCopyText(text: string, idx: number) {
    try {
      if (onCopy) {
        onCopy(text);
      } else {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      try { await navigator.clipboard.writeText(text); } catch { /* ignore */ }
    }
    setCopiedIdx(idx);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedIdx(null), 1400);
  }

  function copyFilePath(r: Row, idx: number) {
    // Copy the root-relative path (what the user sees on row 2).
    doCopyText(r.sub || r.absPath || r.label, idx);
  }

  function copyKwCall(r: Row, idx: number) {
    doCopyText(kwCallText(r.label, r.args), idx);
  }

  async function copyKwBlock(r: Row, idx: number) {
    const sig = kwCallText(r.label, r.args);
    try {
      if (r.absPath && r.label) {
        const block = await api.getKeywordBlock(r.absPath, r.label).catch(() => null);
        if (block && String(block).trim()) {
          await doCopyText(String(block), idx);
          return;
        }
      }
    } catch { /* fall through to signature */ }
    await doCopyText(sig, idx);
  }

  function copyVarName(r: Row, idx: number) {
    doCopyText(r.label, idx);
  }

  function copyVarValue(r: Row, idx: number) {
    doCopyText(r.value ?? "", idx);
  }

  function move(d: number) {
    if (!rows.length) { setSel(0); return; }
    setSel((s) => Math.max(0, Math.min(s + d, rows.length - 1)));
  }

  const FILTERS: { id: Filter; icon: typeof Zap; label: string; count: number }[] = [
    { id: "all", icon: Search, label: tr("palette.filterAll" as any), count: cmdTotals.length + fileTotals.length + kwTotals.length + varTotals.length },
    { id: "cmd", icon: Zap, label: tr("palette.filterActions" as any), count: cmdTotals.length },
    { id: "file", icon: Folder, label: tr("palette.filterFiles" as any), count: fileTotals.length },
    { id: "kw", icon: Boxes, label: tr("palette.filterKeywords" as any), count: kwTotals.length },
    { id: "var", icon: Files, label: tr("palette.filterVariables" as any), count: varTotals.length },
  ];

  function cycleFilter(dir: 1 | -1) {
    const order: Filter[] = ["all", "cmd", "file", "kw", "var"];
    // A `> @ # $` prefix pins the filter; Tab strips it so cycling feels live.
    if (query && "><@#$?".includes(query[0])) setQ(effectiveQuery);
    const base = order.indexOf(activeFilter);
    setFilter(order[(base + dir + order.length) % order.length]);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "PageDown") { e.preventDefault(); move(5); }
    else if (e.key === "PageUp") { e.preventDefault(); move(-5); }
    else if (e.key === "Home") { e.preventDefault(); setSel(0); }
    else if (e.key === "End") { e.preventDefault(); setSel(Math.max(0, rows.length - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); runRow(sel); }
    else if (e.key === "Escape") onClose();
    else if (e.key === "Tab") { e.preventDefault(); cycleFilter(e.shiftKey ? -1 : 1); }
    else if ((e.metaKey || e.ctrlKey) && ["1", "2", "3", "4", "5"].includes(e.key)) {
      e.preventDefault();
      const next = ["all", "cmd", "file", "kw", "var"][Number(e.key) - 1] as Filter;
      if (query && "><@#$?".includes(query[0])) setQ("");
      setFilter(next);
    }
  }

  function rowIcon(r: Row, i: number) {
    const active = i === sel;
    const cls = `spot-ico${active ? " on" : ""}`;
    if (r.kind === "file") return <span className={cls}><FileIcon packId={iconPack} path={r.absPath || r.sub || r.label} size={15} /></span>;
    if (r.kind === "kw") return <span className={cls}><Wrench size={13} /></span>;
    if (r.kind === "var") return <span className={cls}><Copy size={13} /></span>;
    const G = r.group && GROUP_ICON[r.group] ? GROUP_ICON[r.group] : Zap;
    return <span className={cls}><G size={13} /></span>;
  }

  function rowActions(r: Row, i: number) {
    const copied = copiedIdx === i;
    const CopiedIc = copied ? Check : Copy;
    const stop = (e: React.SyntheticEvent) => { e.stopPropagation(); };
    if (r.kind === "file") {
      return (
        <span className="spot-actions" onClick={stop} onMouseDown={stop}>
          <button className="spot-act" title={tr("palette.copyPath" as any)} aria-label="copy path"
            onClick={(e) => { e.stopPropagation(); copyFilePath(r, i); inputRef.current?.focus(); }}>
            <CopiedIc size={13} />
          </button>
          <button className="spot-act" title={tr("palette.openFile" as any)} aria-label="open file"
            onClick={(e) => { e.stopPropagation(); runRow(i); }}>
            <ExternalLink size={13} />
          </button>
        </span>
      );
    }
    if (r.kind === "kw") {
      return (
        <span className="spot-actions" onClick={stop} onMouseDown={stop}>
          <button className="spot-act" title={tr("palette.copyCall" as any)} aria-label="copy keyword call"
            onClick={(e) => { e.stopPropagation(); copyKwCall(r, i); inputRef.current?.focus(); }}>
            <CopiedIc size={13} />
          </button>
          <button className="spot-act spot-act-wide" title={tr("palette.copyBlock" as any)} aria-label="copy full keyword"
            onClick={(e) => { e.stopPropagation(); void copyKwBlock(r, i); inputRef.current?.focus(); }}>
            <span className="spot-act-tx">{tr("palette.copyBlockShort" as any)}</span>
          </button>
          <button className="spot-act" title={tr("palette.openFile" as any)} aria-label="open file"
            onClick={(e) => { e.stopPropagation(); runRow(i); }}>
            <ExternalLink size={13} />
          </button>
        </span>
      );
    }
    if (r.kind === "var") {
      const hasValue = (r.value ?? "") !== "";
      return (
        <span className="spot-actions" onClick={stop} onMouseDown={stop}>
          <button className="spot-act" title={tr("palette.copyName" as any)} aria-label="copy variable name"
            onClick={(e) => { e.stopPropagation(); copyVarName(r, i); inputRef.current?.focus(); }}>
            <CopiedIc size={13} />
          </button>
          {hasValue && (
            <button className="spot-act spot-act-wide" title={tr("palette.copyValue" as any)} aria-label="copy variable value"
              onClick={(e) => { e.stopPropagation(); copyVarValue(r, i); inputRef.current?.focus(); }}>
              <span className="spot-act-tx">{tr("palette.copyValueShort" as any)}</span>
            </button>
          )}
          <button className="spot-act" title={tr("palette.openFile" as any)} aria-label="open file"
            onClick={(e) => { e.stopPropagation(); runRow(i); }}>
            <ExternalLink size={13} />
          </button>
        </span>
      );
    }
    return null;
  }

  return (
    <div className="modal-back spot-back" onClick={onClose} style={{ alignItems: "flex-start", paddingTop: "10vh" }}>
      <div className="spot-wrap" onClick={(e) => e.stopPropagation()} onKeyDown={onKey}>
        {/* Apple-Spotlight top row: search pill + circular filters */}
        <div className="spot-top">
          <div className="spot-search">
            <Search size={17} className="spot-search-ic" />
            <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)}
              placeholder={tr("palette.placeholder" as any)} />
            {q
              ? <button className="spot-clear" onClick={() => setQ("")} aria-label="clear"><X size={14} /></button>
              : <kbd className="kbd spot-kbd">⌘K</kbd>}
          </div>
          <div className="spot-filters" role="tablist" aria-label="filters">
            {FILTERS.map((f, fi) => {
              const F = f.icon;
              const on = activeFilter === f.id;
              return (
                <button key={f.id} role="tab" aria-selected={on} title={`${f.label} (⌘${fi + 1})`}
                  className={`spot-filter${on ? " on" : ""}`}
                  onClick={() => { if (query && "><@#$?".includes(query[0])) setQ(""); setFilter(f.id); inputRef.current?.focus(); }}>
                  <F size={17} />
                  {f.count > 0 && <i className="spot-count">{f.count > 99 ? "99+" : f.count}</i>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results card */}
        <div className="palette spot-results">
          <div className="spot-active-row">
            <span className="spot-active-label">{FILTERS.find((f) => f.id === activeFilter)?.label}</span>
            <span className="muted">{rows.length ? `${Math.min(sel + 1, rows.length)} / ${rows.length}` : ""}</span>
          </div>
          <div className="palette-list spot-list" ref={listRef}>
            {!rows.length && (
              <div className="muted" style={{ padding: "10px 10px 6px", lineHeight: 1.6 }}>
                <div>{tr("palette.empty" as any)}</div>
                <div style={{ fontSize: 11, opacity: 0.85 }}>
                  {!effectiveQuery
                    ? (activeFilter === "file" && !files.length) || (activeFilter === "kw" && !kwDefs.length) || (activeFilter === "var" && !(variables ?? []).length)
                      ? "Open a project so files, keywords and variables can be indexed."
                      : "Start typing to search — Tab switches filter, ↑↓ moves, Enter runs."
                    : "Try a different term, Tab to another filter, or use > actions · @ files · # keywords · $ variables."}
                </div>
              </div>
            )}
            {rows.map((r, i) => {
              const head = sectionOfGlobal(i);
              const twoLine = r.kind !== "cmd";
              return (
                <div key={`${r.kind}${r.label}${i}`}>
                  {head && <div className="spot-sec">{head}</div>}
                  <div data-idx={i}
                    className={`palette-row spot-row${i === sel ? " sel" : ""}${twoLine ? " spot-row-2" : ""}`}
                    onMouseEnter={() => setSel(i)} onClick={() => { runRow(i); }}
                    title={r.kind === "cmd" ? r.label : `${r.absPath ?? r.sub}${r.line ? `:${r.line}` : ""}`}>
                    {r.kind === "cmd" ? (
                      <>
                        <span className="palette-label spot-label">{rowIcon(r, i)}<span className="spot-tx">{r.label}</span></span>
                        {r.shortcut
                          ? <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><span className="src">{r.sub}</span><kbd className="kbd">{r.shortcut}</kbd></span>
                          : <span className="src">{r.sub}</span>}
                      </>
                    ) : (
                      <>
                        {rowIcon(r, i)}
                        <span className="spot-main">
                          <span className={`spot-line1${r.detail ? "" : " full"}`}>
                            <span className="spot-tx" dir="auto">{r.label}</span>
                            {!!r.detail && (
                              <span className="spot-detail" dir="auto" title={r.detail}>
                                {r.kind === "var" ? `= ${r.detail}` : r.detail}
                              </span>
                            )}
                          </span>
                          <span className="spot-line2 src" dir="ltr" title={r.absPath ?? r.sub}>{r.sub}</span>
                        </span>
                        {rowActions(r, i)}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="muted spot-foot"><span>{tr("palette.hint" as any)}</span><span className="spot-foot-r"><kbd className="kbd">Tab</kbd> {tr("palette.hintFilter" as any)}</span></div>
        </div>
      </div>
    </div>
  );
}
