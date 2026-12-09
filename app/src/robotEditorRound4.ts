// Round-4 editor upgrades for EasyRF code editor.
// Every feature is gated by its own settings key (see settings.ts +
// codeEditorConfig.ts functional groups (navigate, select-cursor, lines-text, ...). When OFF the action is a no-op,
// so disabling in Settings truly turns it off.
// All functions are defensive: any failure is a silent no-op.

import { isRobotFile, matchSectionHeader } from "./robotLanguage";
import { parseRobotBlocks } from "./robotEditorFeatures";

export type Round4Ctx = {
  actionsRef: React.MutableRefObject<any>;
  settingsRef: React.MutableRefObject<any>;
  editorsRef?: React.MutableRefObject<Record<string, any>>;
  paneFilesRef?: React.MutableRefObject<Record<string, string>>;
  lookupRef?: React.MutableRefObject<{
    root: string;
    file: string;
    index: {
      keywords: { name: string; source: string; docType?: string; line: number; args: string[]; doc?: string }[];
      variables: { name: string; source: string; line: number; value: string }[];
    } | null;
  }>;
};

function edOn(ctx: Round4Ctx | undefined, key: string, def = true): boolean {
  try {
    const v = (ctx?.settingsRef?.current as any)?.editor?.[key];
    return typeof v === "boolean" ? v : def;
  } catch { return def; }
}

function toast(ctx: Round4Ctx | undefined, msg: string, kind: "info" | "warning" | "success" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function fileForEditor(ed: any, ctx: Round4Ctx): string {
  try {
    const model = curModel(ed);
    for (const [id, other] of Object.entries(ctx.editorsRef?.current ?? {})) {
      try {
        if (other && (other as any)?.getModel?.() === model) return ctx.paneFilesRef?.current?.[id] ?? "";
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
  return "";
}

// ---------------------------------------------------------------------------
// 1. Smart ${} autoclosing — pure helper + typing handler
// ---------------------------------------------------------------------------

export type VarKeyIntent =
  | { kind: "wrap-selection"; text: string }
  | { kind: "insert-pair"; text: string; cursorBack: number }
  | { kind: "skip-over" }
  | null;

/**
 * Decide what typing a key should do given the line and cursor.
 * `before` = line text before cursor, `after` = line text at/after cursor,
 * `hasSelection` + `selected` for the selection case. Pure, no Monaco.
 */
export function variableKeyIntent(
  key: string,
  before: string,
  after: string,
  hasSelection: boolean,
  selected = ""
): VarKeyIntent {
  try {
    if (key === "$" && hasSelection && selected) {
      // Typing `$` around a selection starts `${sel}` — caller inserts
      // `${` + selection + `}`? We only claim the `$` half here; the
      // matching `{}` comes from the follow-up `{` keystroke. To make a
      // single `$` keystroke useful we wrap immediately as `${sel}`.
      if (/^[$@&%]\{.*\}$/.test(selected)) return null;
      return { kind: "wrap-selection", text: `\${${selected}}` };
    }
    if (key === "{" && !hasSelection && before.endsWith("$")) {
      // Typing `{` right after `$` → complete the pair.
      if (after.startsWith("}")) return null; // already closed
      return { kind: "insert-pair", text: "{}", cursorBack: 1 };
    }
    if (key === "}" && !hasSelection && after.startsWith("}")) {
      return { kind: "skip-over" };
    }
    return null;
  } catch { return null; }
}

export function attachVariableAutoclose(ed: any, mon: any, ctx: Round4Ctx) {
  try {
    if (!ed || (ed as any).__varCloseAttached) return;
    (ed as any).__varCloseAttached = true;
    ed.onKeyDown?.((e: any) => {
      try {
        if (!edOn(ctx, "autoCloseVariable")) return;
        const browserKey: string | undefined = (e as any)?.browserEvent?.key;
        if (browserKey !== "$" && browserKey !== "{" && browserKey !== "}") return;
        // Skip in Vim normal/visual (keys edit nothing there).
        try { if ((ed as any)?.__vimMode && (ed as any).__vimMode !== "insert") return; } catch { /* ignore */ }
        const model = curModel(ed);
        const pos = ed?.getPosition?.();
        const sel = ed?.getSelection?.();
        if (!model || !pos) return;
        const line: string = model.getLineContent(pos.lineNumber) ?? "";
        const before = line.slice(0, pos.column - 1);
        const after = line.slice(pos.column - 1);
        const hasSel = !!(sel && !sel.isEmpty?.());
        const selected = hasSel ? (model.getValueInRange?.(sel) ?? "") : "";
        const intent = variableKeyIntent(browserKey, before, after, hasSel, selected);
        if (!intent) return;
        if (intent.kind === "wrap-selection" && hasSel && sel) {
          e.preventDefault?.();
          e.stopPropagation?.();
          ed.executeEdits("easyrf.varwrap", [{ range: sel, text: intent.text }]);
          return;
        }
        if (intent.kind === "insert-pair") {
          e.preventDefault?.();
          e.stopPropagation?.();
          ed.executeEdits("easyrf.varclose", [{
            range: new mon.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column),
            text: intent.text,
          }]);
          ed.setPosition({ lineNumber: pos.lineNumber, column: pos.column + 1 });
          return;
        }
        if (intent.kind === "skip-over") {
          e.preventDefault?.();
          e.stopPropagation?.();
          ed.setPosition({ lineNumber: pos.lineNumber, column: pos.column + 1 });
          return;
        }
      } catch { /* ignore */ }
    });
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// 2. Bookmark navigation — pure helpers + actions
// ---------------------------------------------------------------------------

export type BmRef = { file: string; line: number };

export function loadAllBookmarks(): BmRef[] {
  const out: BmRef[] = [];
  try {
    const raw = localStorage.getItem("easyrf.bookmarks.v1");
    if (!raw) return out;
    const all = JSON.parse(raw) as Record<string, any[]>;
    const seen = new Set<string>();
    for (const list of Object.values(all ?? {})) {
      if (!Array.isArray(list)) continue;
      for (const b of list as any[]) {
        try {
          if (!b || typeof b.file !== "string" || !b.file) continue;
          const line = Math.max(1, Math.floor(Number(b.line) || 1));
          const k = `${b.file}␟${line}`;
          if (seen.has(k)) continue;
          seen.add(k);
          out.push({ file: b.file, line });
          if (out.length >= 500) break;
        } catch { /* ignore row */ }
      }
      if (out.length >= 500) break;
    }
  } catch { /* ignore */ }
  out.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
  return out;
}

/** Next (dir=1) or previous (dir=-1) bookmark after (curFile, curLine), wrapping. Pure. */
export function nextBookmarkPure(list: BmRef[], curFile: string, curLine: number, dir: 1 | -1): BmRef | null {
  try {
    if (!list.length) return null;
    const sorted = [...list].sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
    const after = (b: BmRef) => b.file > curFile || (b.file === curFile && b.line > curLine);
    const before = (b: BmRef) => b.file < curFile || (b.file === curFile && b.line < curLine);
    if (dir === 1) return sorted.find(after) ?? sorted[0] ?? null;
    const rev = [...sorted].reverse();
    return rev.find(before) ?? rev[0] ?? null;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 3. Long-line highlight — pure helper + decorations sync
// ---------------------------------------------------------------------------

/** 1-based lines whose visual length exceeds `limit`. Pure. */
export function findLongLines(content: string, limit: number): { line: number; length: number }[] {
  const out: { line: number; length: number }[] = [];
  try {
    if (!content || !Number.isFinite(limit) || limit <= 0) return out;
    const lines = content.split("\n");
    const n = Math.min(lines.length, 2000);
    for (let i = 0; i < n; i++) {
      const len = [...(lines[i] ?? "")].length;
      if (len > limit) {
        out.push({ line: i + 1, length: len });
        if (out.length >= 100) break;
      }
    }
  } catch { /* ignore */ }
  return out;
}

export function longLineLimit(rulers: unknown): number {
  try {
    if (Array.isArray(rulers)) {
      const nums = (rulers as unknown[]).filter((x): x is number => typeof x === "number" && Number.isFinite(x) && x > 0);
      if (nums.length) return Math.min(...nums);
    }
  } catch { /* ignore */ }
  return 120;
}

/** Paint/clear long-line decorations for all editors. Safe to call often. */
export function syncLongLineDecorations(mon: any, editors: { ed: any }[], enabled: boolean, rulers: unknown) {
  try {
    if (!mon) return;
    const limit = longLineLimit(rulers);
    for (const { ed } of editors) {
      try {
        const model = ed?.getModel?.();
        if (!model) continue;
        const prev: string[] = (ed as any).__longlineIds ?? [];
        try { if (prev.length) ed.deltaDecorations?.(prev, []); } catch { /* ignore */ }
        (ed as any).__longlineIds = [];
        if (!enabled) continue;
        if ((model.getLineCount?.() ?? 0) > 2000) continue;
        let text = "";
        try { text = model.getValue?.() ?? ""; } catch { /* ignore */ }
        if (!text || text.length > 300_000) continue;
        const hits = findLongLines(text, limit);
        if (!hits.length) continue;
        const decos = hits.map((h) => {
          let maxCol = 1;
          try { maxCol = model.getLineMaxColumn(h.line); } catch { maxCol = h.length + 1; }
          return {
            range: new mon.Range(h.line, limit + 1, h.line, maxCol),
            options: {
              inlineClassName: "easyrf-longline",
              hoverMessage: { value: `Line is ${h.length} chars (limit ${limit}). Shorten the line or adjust Rulers in Settings → Editor.` },
              overviewRuler: { color: "#fbbf24", position: mon.editor?.OverviewRulerLane?.Right ?? 2 },
            },
          };
        });
        try { (ed as any).__longlineIds = ed.deltaDecorations?.([], decos) ?? []; } catch { /* ignore */ }
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

export function attachLongLineListener(ed: any, mon: any, ctx: Round4Ctx) {
  try {
    if (!ed || (ed as any).__longlineAttached) return;
    (ed as any).__longlineAttached = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const refresh = () => {
      try {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          try {
            const edSet: any = (ctx.settingsRef?.current as any)?.editor ?? {};
            syncLongLineDecorations(mon, [{ ed }], edSet?.longLineHighlight !== false, edSet?.rulers);
          } catch { /* ignore */ }
        }, 400);
      } catch { /* ignore */ }
    };
    try { ed.onDidChangeModelContent?.(() => refresh()); } catch { /* ignore */ }
    try { refresh(); } catch { /* ignore */ }
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// 4. Save cleanup plus — pure helper (wired into App persist())
// ---------------------------------------------------------------------------

/**
 * Collapse runs of 3+ newlines (2+ blank lines) into a single blank line and
 * ensure exactly one trailing newline. Returns null when unchanged. Pure.
 */
export function cleanupPlusPure(text: string): string | null {
  try {
    if (typeof text !== "string" || !text) return null;
    // Normalize CRLF for the comparison, then restore LF (project files use LF).
    const hadCRLF = /\r\n/.test(text);
    let t = text.replace(/\r\n/g, "\n");
    const collapsed = t.replace(/\n{3,}/g, "\n\n");
    // Strip leading blank lines at BOF? Keep them (safe) — only collapse runs.
    // Ensure exactly one trailing newline.
    const noTrail = collapsed.replace(/\n+$/, "");
    const next = noTrail + "\n";
    const out = hadCRLF ? next.replace(/\n/g, "\r\n") : next;
    return out === text ? null : out;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 5. Sort sections — pure helper + action
// ---------------------------------------------------------------------------

const SECTION_ORDER: Record<string, number> = {
  settings: 0,
  variables: 1,
  "test cases": 2,
  tasks: 2,
  keywords: 3,
  comments: 4,
};

function sectionKey(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("setting")) return "settings";
  if (n.includes("variable")) return "variables";
  if (n.includes("task")) return "tasks";
  if (n.includes("test")) return "test cases";
  if (n.includes("keyword")) return "keywords";
  if (n.includes("comment")) return "comments";
  return `other:${n}`;
}

/** Reorder *** sections *** to canonical order (stable for unknowns). Pure. */
export function sortSectionsPure(text: string): string | null {
  try {
    if (typeof text !== "string" || !text.includes("***")) return null;
    const lines = text.split("\n");
    type Chunk = { key: string; order: number; idx: number; lines: string[]; headerLine: number };
    let prelude: string[] = [];
    const chunks: Chunk[] = [];
    let cur: Chunk | null = null;
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i] ?? "";
      const name = matchSectionHeader(raw);
      if (name != null) {
        const key = sectionKey(name);
        const order = key in SECTION_ORDER ? SECTION_ORDER[key] : 5;
        cur = { key, order, idx: chunks.length, lines: [raw], headerLine: i };
        chunks.push(cur);
      } else if (!cur && chunks.length === 0) {
        prelude.push(raw);
      } else if (cur) {
        cur.lines.push(raw);
      } else {
        prelude.push(raw);
      }
    }
    if (chunks.length < 2) return null;
    const sorted = [...chunks].sort((a, b) => (a.order - b.order) || (a.idx - b.idx));
    if (sorted.every((c, i) => c === chunks[i])) return null;
    return [...prelude, ...sorted.flatMap((c) => c.lines)].join("\n");
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 6. Typewriter mode — cursor-centered scrolling
// ---------------------------------------------------------------------------

export function attachTypewriter(ed: any, _mon: any, ctx: Round4Ctx) {
  try {
    if (!ed || (ed as any).__typewriterAttached) return;
    (ed as any).__typewriterAttached = true;
    ed.onDidChangeCursorPosition?.((ev: any) => {
      try {
        if (!edOn(ctx, "typewriterMode", false)) return;
        if (!ev?.position) return;
        try { if (ed.hasTextFocus && !ed.hasTextFocus()) return; } catch { /* ignore */ }
        try { ed.revealPositionInCenter?.(ev.position); } catch { /* ignore */ }
      } catch { /* ignore */ }
    });
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// 7. Copy qualified name — pure helper + action
// ---------------------------------------------------------------------------

export function findEnclosingBlockPure(content: string, lineNo: number): { name: string; line: number; endLine: number; kind: string } | null {
  try {
    if (!content || !Number.isFinite(lineNo)) return null;
    const blocks = parseRobotBlocks(content);
    let best: { name: string; line: number; endLine: number; kind: string } | null = null;
    for (const b of blocks as any[]) {
      if ((b.kind === "test" || b.kind === "keyword") && b.line <= lineNo && lineNo <= (b.endLine ?? b.line)) {
        if (!best || b.line > best.line) best = { name: b.name, line: b.line, endLine: b.endLine ?? b.line, kind: b.kind };
      }
    }
    return best;
  } catch { return null; }
}

/** `FileStem.Block` or plain `FileStem`. Pure. */
export function qualifiedNamePure(absFile: string, blockName: string | null): string {
  try {
    const base = String(absFile ?? "").split("/").pop()?.split("\\").pop() ?? absFile;
    const stem = base.replace(/\.(robot|resource|py|yaml|yml|json|txt|md)$/i, "") || base;
    const clean = (blockName ?? "").trim().replace(/\s+/g, " ").slice(0, 120);
    return clean ? `${stem}.${clean}` : stem;
  } catch { return String(absFile ?? ""); }
}

// ---------------------------------------------------------------------------
// 8. RF skeleton pack — snippets with Tab stops
// ---------------------------------------------------------------------------

export const RF_SKELETONS = {
  for: {
    label: "FOR loop skeleton",
    snippet: "FOR    ${1:item}    IN    ${2:items}\n    ${3:Log    ${1:item}}\nEND",
    plain: "FOR    item    IN    items\n    Log    item\nEND",
  },
  if: {
    label: "IF block skeleton",
    snippet: "IF    ${1:condition}\n    ${2:Log    hello}\nEND",
    plain: "IF    condition\n    Log    hello\nEND",
  },
  try: {
    label: "TRY / EXCEPT / FINALLY skeleton",
    snippet: "TRY\n    ${1:Log    hello}\nEXCEPT    ${2:Error}\n    ${3:Log    ${2:Error}}\nFINALLY\n    ${4:Log    done}\nEND",
    plain: "TRY\n    Log    hello\nEXCEPT    Error\n    Log    Error\nFINALLY\n    Log    done\nEND",
  },
  while: {
    label: "WHILE loop skeleton",
    snippet: "WHILE    ${1:condition}\n    ${2:Log    hello}\nEND",
    plain: "WHILE    condition\n    Log    hello\nEND",
  },
  group: {
    label: "GROUP block skeleton",
    snippet: "GROUP    ${1:name}\n    ${2:Log    hello}\nEND",
    plain: "GROUP    name\n    Log    hello\nEND",
  },
} as const;

export type SkeletonKind = keyof typeof RF_SKELETONS;

function insertSkeleton(ed: any, kind: SkeletonKind) {
  try {
    const s = RF_SKELETONS[kind];
    if (!s) return;
    // Prefer real snippet expansion (Tab stops); fall back to plain text.
    try {
      ed.trigger?.("easyrf.skeleton", "editor.action.insertSnippet", { snippet: s.snippet });
      return;
    } catch { /* fall through to plain insert */ }
    const pos = ed?.getPosition?.();
    const model = curModel(ed);
    if (!model || !pos) return;
    const { Range } = (window as any)?.monaco ?? {};
    void Range;
    const mon = (window as any)?.monaco;
    if (mon?.Range) {
      ed.executeEdits?.(`easyrf.skel.${kind}`, [{
        range: new mon.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column),
        text: s.plain,
      }]);
    }
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// 9. Signature status — pure helper (App renders it in the diagbar)
// ---------------------------------------------------------------------------

export type SigHit = { name: string; args: string[] };

/** Keyword call → known signature from a combined keyword list. Pure. */
export function getCallSignaturePure(
  lineText: string,
  col1Based: number,
  keywords: { name: string; args: string[] }[]
): SigHit | null {
  try {
    if (!lineText || !Number.isFinite(col1Based) || !keywords?.length) return null;
    const before = lineText.slice(0, Math.max(0, col1Based - 1));
    // Split RF cells (pipe or 2-space/tab separated).
    const cells = before.includes("|")
      ? before.split("|").map((c) => c.trim()).filter(Boolean)
      : before.split(/(?: {2,}|\t)/).map((c) => c.trim()).filter(Boolean);
    let i = 0;
    while (i < cells.length && (/^[$@&%]\{[^{}]*\}=$/.test(cells[i]) || cells[i] === "..." || cells[i] === "")) i++;
    const cand = (cells[i] ?? "").trim();
    if (!cand || cand.startsWith("[") || cand.startsWith("#") || cand.startsWith("***")) return null;
    const low = cand.toLowerCase();
    const hit = keywords.find((k) => k?.name?.toLowerCase() === low)
      ?? keywords.find((k) => k?.name && cand.toLowerCase().includes(k.name.toLowerCase()));
    if (!hit) return null;
    return { name: hit.name, args: hit.args ?? [] };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 10. Select enclosing block — pure helper + action
// ---------------------------------------------------------------------------

export function registerRound4Actions(ed: any, mon: any, ctx: Round4Ctx) {
  const add = (def: { id: string; label: string; order?: number; keybindings?: number[]; run: () => void }) => {
    try { ed.addAction({ ...def, contextMenuGroupId: "easyrf-r4", contextMenuOrder: def.order ?? 70, run: def.run }); } catch { /* ignore */ }
  };
  const gate = (key: string, def = true) => edOn(ctx, key, def);

  // ---- bookmark navigation (master: bookmarkNavigation) ----
  const jumpBookmark = (dir: 1 | -1) => () => {
    if (!gate("bookmarkNavigation")) return;
    try {
      const list = loadAllBookmarks();
      if (!list.length) { toast(ctx, "No bookmarks yet — pin lines in the Bookmarks panel", "info"); return; }
      const curFile = fileForEditor(ed, ctx);
      const pos = ed?.getPosition?.();
      const target = nextBookmarkPure(list, curFile, pos?.lineNumber ?? 1, dir);
      if (!target) return;
      if (target.file && target.file !== curFile) {
        try { (ctx.actionsRef.current as any)?.openAt?.(target.file, target.line); return; } catch { /* ignore */ }
      }
      try {
        ed.revealLineInCenter?.(target.line);
        ed.setPosition?.({ lineNumber: target.line, column: 1 });
        ed.focus?.();
      } catch { /* ignore */ }
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.nextBookmark", label: "Next Bookmark", order: 70, keybindings: [mon.KeyMod.Alt | mon.KeyCode.KeyN], run: jumpBookmark(1) });
  add({ id: "easyrf.prevBookmark", label: "Previous Bookmark", order: 71, keybindings: [mon.KeyMod.Alt | mon.KeyCode.KeyP], run: jumpBookmark(-1) });

  // ---- sort sections (master: sortSections) ----
  add({
    id: "easyrf.sortSections", label: "Sort Sections (Canonical Order)", order: 72,
    run: () => {
      if (!gate("sortSections")) { toast(ctx, "Sort sections is off — enable Settings → Code editor → Sort sections", "warning"); return; }
      try {
        const model = curModel(ed);
        if (!model) return;
        const f = fileForEditor(ed, ctx);
        if (f && !isRobotFile(f)) { toast(ctx, "Sort sections works in .robot/.resource files", "info"); return; }
        const text: string = model.getValue?.() ?? "";
        const next = sortSectionsPure(text);
        if (!next) { toast(ctx, "Sections already in canonical order", "info"); return; }
        ed.executeEdits("easyrf.sortSections", [{
          range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())),
          text: next,
        }]);
        toast(ctx, "Sections reordered", "success");
      } catch { /* ignore */ }
    },
  });

  // ---- copy qualified name (master: copyQualifiedName) ----
  add({
    id: "easyrf.copyQualifiedName", label: "Copy Qualified Name (File.Block)", order: 73,
    run: () => {
      if (!gate("copyQualifiedName")) return;
      try {
        const model = curModel(ed);
        const pos = ed?.getPosition?.();
        if (!model || !pos) return;
        const f = fileForEditor(ed, ctx);
        const text: string = model.getValue?.() ?? "";
        const block = findEnclosingBlockPure(text, pos.lineNumber);
        const q = qualifiedNamePure(f || "untitled", block?.name ?? null);
        const done = () => toast(ctx, `Copied ${q}`, "success");
        try {
          const p = (navigator as any)?.clipboard?.writeText?.(q);
          if (p?.then) p.then(done).catch(() => toast(ctx, q, "info"));
          else done();
        } catch { toast(ctx, q, "info"); }
      } catch { /* ignore */ }
    },
  });

  // ---- select enclosing block (master: selectBlock) ----
  add({
    id: "easyrf.selectBlock", label: "Select Enclosing Test/Keyword Block", order: 74,
    keybindings: [mon.KeyMod.CtrlCmd | mon.KeyMod.Shift | mon.KeyCode.KeyA],
    run: () => {
      if (!gate("selectBlock")) return;
      try {
        const model = curModel(ed);
        const pos = ed?.getPosition?.();
        if (!model || !pos) return;
        const text: string = model.getValue?.() ?? "";
        const block = findEnclosingBlockPure(text, pos.lineNumber);
        if (!block) { toast(ctx, "Cursor is not inside a Test/Keyword block", "info"); return; }
        let maxCol = 1;
        try { maxCol = model.getLineMaxColumn(block.endLine); } catch { /* ignore */ }
        try { ed.setSelection?.(new mon.Selection(block.line, 1, block.endLine, maxCol)); } catch { /* ignore */ }
        try { ed.revealLinesInCenter?.(block.line, block.endLine); } catch { /* ignore */ }
      } catch { /* ignore */ }
    },
  });

  // ---- skeleton pack (master: skeletonSnippets) ----
  const skel = (kind: SkeletonKind, order: number, label: string) => add({
    id: `easyrf.skeleton${kind[0].toUpperCase()}${kind.slice(1)}`, label, order,
    run: () => {
      if (!gate("skeletonSnippets")) { toast(ctx, "Skeletons are off — enable Settings → Code editor → RF skeleton pack", "warning"); return; }
      try {
        const f = fileForEditor(ed, ctx);
        if (f && !isRobotFile(f)) { toast(ctx, "Skeletons work in .robot/.resource files", "info"); return; }
        insertSkeleton(ed, kind);
      } catch { /* ignore */ }
    },
  });
  skel("for", 75, "Insert FOR Loop Skeleton");
  skel("if", 76, "Insert IF Block Skeleton");
  skel("try", 77, "Insert TRY / EXCEPT Skeleton");
  skel("while", 78, "Insert WHILE Loop Skeleton");
  skel("group", 79, "Insert GROUP Block Skeleton");

  // ---- typewriter toggle (master: typewriterMode) ----
  add({
    id: "easyrf.toggleTypewriter", label: "Toggle Typewriter Mode (Center Cursor)", order: 80,
    run: () => {
      try {
        const s = (ctx.actionsRef.current as any)?.getSettings?.() ?? ctx.settingsRef.current;
        if (!s) return;
        const cur = (s as any)?.editor?.typewriterMode === true;
        (ctx.actionsRef.current as any)?.updateSettings?.({ ...(s as any), editor: { ...(s as any).editor, typewriterMode: !cur } });
        toast(ctx, !cur ? "Typewriter mode on — cursor stays centered" : "Typewriter mode off", "info");
      } catch { /* ignore */ }
    },
  });
}

/** Per-editor Round-4 handlers: variable autoclosing, typewriter, long-line. */
export function attachRound4Handlers(ed: any, mon: any, ctx: Round4Ctx) {
  try { attachVariableAutoclose(ed, mon, ctx); } catch { /* ignore */ }
  try { attachTypewriter(ed, mon, ctx); } catch { /* ignore */ }
  try { attachLongLineListener(ed, mon, ctx); } catch { /* ignore */ }
}
