import { useEffect, useMemo, useRef, useState } from "react";
import { useT } from "./i18n";
import {
  Boxes,
  Copy,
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

export type PaletteCommand = { id: string; title: string; hint?: string; shortcut?: string; run: () => void };
export type PaletteFile = { path: string; name: string };
export type PaletteKw = { name: string; source: string; line: number };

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
    id === "locators" ||
    id === "history" ||
    id === "coverage" ||
    id === "graph" ||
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

function matchesCmd(title: string, hint: string | undefined, shortcut: string | undefined, q: string): boolean {
  if (!q) return true;
  return fuzzy(`${title} ${hint ?? ""} ${shortcut ?? ""}`, q);
}

type Row = { kind: "cmd" | "file" | "kw" | "var"; label: string; sub: string; shortcut?: string; group: CmdGroup | null; act: () => void };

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

export default function CommandPalette({ commands, files, keywords, variables, iconPack = "emoji", onOpenFile, onGoto, onClose }: {
  commands: PaletteCommand[];
  files: PaletteFile[];
  keywords: PaletteKw[];
  variables?: PaletteKw[];
  iconPack?: string;
  onOpenFile: (path: string) => void;
  onGoto: (absPath: string, line: number) => void;
  onClose: () => void;
}) {
  const { t } = useT();
  const tr = t as (k: string) => string;
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const query = q.trim();

  const cmdTotals = useMemo(
    () => (query ? commands.filter((c) => matchesCmd(c.title, c.hint, c.shortcut, query)) : commands),
    [query, commands],
  );
  const fileTotals = useMemo(
    () => (query ? files.filter((f) => fuzzy(`${f.name} ${f.path}`, query)) : []),
    [query, files],
  );
  const kwTotals = useMemo(
    () => (query ? keywords.filter((k) => fuzzy(`${k.name} ${k.source}`, query)) : []),
    [query, keywords],
  );
  const varTotals = useMemo(
    () => (query && (variables ?? []).length ? (variables ?? []).filter((v) => fuzzy(`${v.name} ${v.source}`, query)) : []),
    [query, variables],
  );

  const LIMITS: Record<Filter, { cmd: number; file: number; kw: number; v: number }> = {
    all: { cmd: 24, file: 7, kw: 7, v: 7 },
    cmd: { cmd: 40, file: 0, kw: 0, v: 0 },
    file: { cmd: 0, file: 20, kw: 0, v: 0 },
    kw: { cmd: 0, file: 0, kw: 20, v: 0 },
    var: { cmd: 0, file: 0, kw: 0, v: 20 },
  };
  const lim = LIMITS[filter];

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
    if (filter === "all" || filter === "cmd") {
      for (const g of GROUP_ORDER) {
        const hits = cmdHits.filter((c) => cmdGroupOf(c.id) === g);
        if (!hits.length) continue;
        out.push({
          key: `cmd-${g}`,
          title: groupLabel(g),
          rows: hits.map((c) => ({ kind: "cmd" as const, label: c.title, sub: c.hint ?? "", shortcut: c.shortcut, group: g, act: c.run })),
        });
      }
      if (filter === "cmd") return out;
    }
    if ((filter === "all" || filter === "file") && fileHits.length) {
      out.push({
        key: "files",
        title: tr("palette.groupFiles" as any),
        rows: fileHits.map((f) => ({ kind: "file" as const, label: f.name, sub: f.path, group: null, act: () => onOpenFile(f.path) })),
      });
    }
    if ((filter === "all" || filter === "kw") && kwHits.length) {
      out.push({
        key: "kws",
        title: tr("palette.groupKeywords" as any),
        rows: kwHits.map((k) => ({ kind: "kw" as const, label: k.name, sub: k.source, group: null, act: () => onGoto(k.source, k.line) })),
      });
    }
    if ((filter === "all" || filter === "var") && varHits.length) {
      out.push({
        key: "vars",
        title: tr("palette.groupVariables" as any),
        rows: varHits.map((v) => ({ kind: "var" as const, label: v.name, sub: v.source, group: null, act: () => onGoto(v.source, v.line) })),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return out;
  }, [cmdHits, fileHits, kwHits, varHits, filter]);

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

  useEffect(() => setSel(0), [q, filter]);

  // Keep the selected row visible while navigating a long list.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${sel}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  function move(d: number) {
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
    const i = order.indexOf(filter);
    setFilter(order[(i + dir + order.length) % order.length]);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "PageDown") { e.preventDefault(); move(5); }
    else if (e.key === "PageUp") { e.preventDefault(); move(-5); }
    else if (e.key === "Home") { e.preventDefault(); setSel(0); }
    else if (e.key === "End") { e.preventDefault(); setSel(rows.length - 1); }
    else if (e.key === "Enter") { e.preventDefault(); rows[sel]?.act(); onClose(); }
    else if (e.key === "Escape") onClose();
    else if (e.key === "Tab") { e.preventDefault(); cycleFilter(e.shiftKey ? -1 : 1); }
    else if ((e.metaKey || e.ctrlKey) && ["1", "2", "3", "4", "5"].includes(e.key)) {
      e.preventDefault();
      setFilter(["all", "cmd", "file", "kw", "var"][Number(e.key) - 1] as Filter);
    }
  }

  function rowIcon(r: Row, i: number) {
    const active = i === sel;
    const cls = `spot-ico${active ? " on" : ""}`;
    if (r.kind === "file") return <span className={cls}><FileIcon packId={iconPack} path={r.sub || r.label} size={15} /></span>;
    if (r.kind === "kw") return <span className={cls}><Wrench size={13} /></span>;
    if (r.kind === "var") return <span className={cls}><Copy size={13} /></span>;
    const G = r.group && GROUP_ICON[r.group] ? GROUP_ICON[r.group] : Zap;
    return <span className={cls}><G size={13} /></span>;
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
              const on = filter === f.id;
              return (
                <button key={f.id} role="tab" aria-selected={on} title={`${f.label} (⌘${fi + 1})`}
                  className={`spot-filter${on ? " on" : ""}`}
                  onClick={() => { setFilter(f.id); inputRef.current?.focus(); }}>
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
            <span className="spot-active-label">{FILTERS.find((f) => f.id === filter)?.label}</span>
            <span className="muted">{rows.length ? `${sel + 1} / ${rows.length}` : ""}</span>
          </div>
          <div className="palette-list spot-list" ref={listRef}>
            {!rows.length && <div className="muted" style={{ padding: 10 }}>{tr("palette.empty" as any)}</div>}
            {rows.map((r, i) => {
              const head = sectionOfGlobal(i);
              return (
                <div key={`${r.kind}${r.label}${i}`}>
                  {head && <div className="spot-sec">{head}</div>}
                  <div data-idx={i}
                    className={`palette-row spot-row${i === sel ? " sel" : ""}`}
                    onMouseEnter={() => setSel(i)} onClick={() => { r.act(); onClose(); }}>
                    <span className="palette-label spot-label">{rowIcon(r, i)}<span className="spot-tx">{r.label}</span></span>
                    {r.shortcut
                      ? <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><span className="src">{r.sub}</span><kbd className="kbd">{r.shortcut}</kbd></span>
                      : <span className="src">{r.sub}</span>}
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
