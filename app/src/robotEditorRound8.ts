// Round-8 editor upgrades for EasyRF code editor.
// Every feature is gated by its own settings key (see settings.ts +
// codeEditorConfig.ts functional groups (navigate, select-cursor, lines-text, ...). When OFF the feature is a no-op,
// so disabling in Settings truly turns it off.
// All functions are defensive: any failure is a silent no-op.

import { findVariableAtCol } from "./robotEditorFeatures";
import { syncBookmarkGutter } from "./robotEditorPro";
import { stripRootPrefix } from "./paths";

export type Round8Ctx = {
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

function toast(ctx: Round8Ctx | undefined, msg: string, kind: "info" | "warning" | "success" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function fileForEditor(ed: any, ctx: Round8Ctx): string {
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
// 1. Reverse lines — pure helper
// ---------------------------------------------------------------------------

/** Reverse lines in [s, e] (1-based, inclusive). Returns null when unchanged. Pure. */
export function reverseLinesPure(text: string, s: number, e: number): { text: string; count: number } | null {
  try {
    if (typeof text !== "string" || !text) return null;
    const lines = text.split("\n");
    if (lines.length > 5000) return null;
    const a = Math.max(1, Math.min(s, e)) - 1;
    const b = Math.min(lines.length, Math.max(s, e)) - 1;
    if (b - a < 1) return null;
    const chunk = lines.slice(a, b + 1).reverse();
    const next = [...lines.slice(0, a), ...chunk, ...lines.slice(b + 1)].join("\n");
    return next === text ? null : { text: next, count: b - a + 1 };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 2. Collapse blank-line runs — pure helper (no trailing-newline forcing)
// ---------------------------------------------------------------------------

/** Collapse runs of 3+ newlines to exactly one blank line. Pure. */
export function collapseBlankRunsPure(text: string): { text: string; runs: number } | null {
  try {
    if (typeof text !== "string" || !text || !text.includes("\n\n\n")) return null;
    let runs = 0;
    const next = text.replace(/\n{3,}/g, () => { runs++; return "\n\n"; });
    return runs === 0 || next === text ? null : { text: next, runs };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 3. Character counter — pure helper
// ---------------------------------------------------------------------------

export type TextCounts = { chars: number; words: number; lines: number; nonSpace: number };

/** Unicode-aware counts. Pure. */
export function countTextPure(text: string): TextCounts {
  try {
    const t = typeof text === "string" ? text : "";
    const chars = [...t].length;
    const nonSpace = [...t.replace(/\s/g, "")].length;
    const words = (t.trim().match(/\S+/g) ?? []).length;
    const lines = t === "" ? 0 : t.split("\n").length;
    return { chars, words, lines, nonSpace };
  } catch { return { chars: 0, words: 0, lines: 0, nonSpace: 0 }; }
}

export function formatCounts(label: string, c: TextCounts): string {
  try {
    const src = label.length > 44 ? `${label.slice(0, 43)}…` : label;
    return `${src} — ${c.chars} char${c.chars === 1 ? "" : "s"} (${c.words} word${c.words === 1 ? "" : "s"}, ${c.lines} line${c.lines === 1 ? "" : "s"}, ${c.nonSpace} excl. spaces)`;
  } catch { return ""; }
}

// ---------------------------------------------------------------------------
// 4. Bookmark toggle — localStorage helpers (same shape as BookmarksPanel)
// ---------------------------------------------------------------------------

const BM_KEY = "easyrf.bookmarks.v1";

type BmRow = { id: string; label: string; file: string; line: number; updated: number };

function loadBucket(root: string): BmRow[] {
  try {
    const all = JSON.parse(localStorage.getItem(BM_KEY) ?? "{}") as Record<string, BmRow[]>;
    const list = all[root];
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}

function storeBucket(root: string, list: BmRow[]) {
  try {
    const raw = localStorage.getItem(BM_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, BmRow[]>) : {};
    all[root] = list.slice(0, 500);
    localStorage.setItem(BM_KEY, JSON.stringify(all));
  } catch { /* ignore quota */ }
}

/** Toggle {file, line}. Returns true when the bookmark was added. Pure-ish (storage only). */
export function toggleBookmarkPure(root: string, file: string, line: number): boolean | null {
  try {
    if (!root || !file || !Number.isFinite(line) || line < 1) return null;
    const list = loadBucket(root).filter(
      (b) => b && typeof b.file === "string" && b.file && Number.isFinite(b.line)
    );
    const at = list.findIndex((b) => b.file === file && b.line === line);
    if (at >= 0) {
      list.splice(at, 1);
      storeBucket(root, list);
      return false;
    }
    const rel = stripRootPrefix(root, file);
    list.unshift({ id: `${Date.now()}`, label: `${rel}:${line}`, file, line, updated: Date.now() });
    storeBucket(root, list);
    return true;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Register Round-8 editor actions
// ---------------------------------------------------------------------------

export function registerRound8Actions(ed: any, mon: any, ctx: Round8Ctx) {
  const add = (def: { id: string; label: string; order?: number; keybindings?: number[]; run: () => void }) => {
    try { ed.addAction({ ...def, contextMenuGroupId: "easyrf-r8", contextMenuOrder: def.order ?? 120, run: def.run }); } catch { /* ignore */ }
  };

  add({
    id: "easyrf.reverseLines", label: "Reverse Lines", order: 120,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.reverseLines === false) {
        toast(ctx, "Reverse lines is off — enable Settings → Code editor → Reverse lines", "warning");
        return;
      }
      try {
        const model = curModel(ed);
        const sel = ed?.getSelection?.();
        if (!model) return;
        const useSel = sel && !sel.isEmpty?.();
        const s = useSel ? sel.startLineNumber : 1;
        const e = useSel ? sel.endLineNumber : model.getLineCount();
        if (e - s > 5000) return;
        const text: string = model.getValue?.() ?? "";
        const r = reverseLinesPure(text, s, e);
        if (!r) { toast(ctx, useSel ? "Nothing to reverse (need 2+ differing lines)" : "Nothing to reverse", "info"); return; }
        ed.executeEdits("easyrf.reverse", [{
          range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())),
          text: r.text,
        }]);
        toast(ctx, `Reversed ${r.count} lines`, "success");
      } catch { /* ignore */ }
    },
  });

  add({
    id: "easyrf.collapseBlankLines", label: "Collapse Blank Lines", order: 121,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.collapseBlankLines === false) {
        toast(ctx, "Collapse blank lines is off — enable Settings → Code editor → Collapse blank lines now", "warning");
        return;
      }
      try {
        const model = curModel(ed);
        const sel = ed?.getSelection?.();
        if (!model) return;
        const useSel = sel && !sel.isEmpty?.();
        if (useSel) {
          const sub: string = model.getValueInRange?.(sel) ?? "";
          const r = collapseBlankRunsPure(sub);
          if (!r) { toast(ctx, "No blank-line runs to collapse", "info"); return; }
          ed.executeEdits("easyrf.collapseSel", [{ range: sel, text: r.text }]);
          toast(ctx, `Collapsed ${r.runs} blank-line run${r.runs === 1 ? "" : "s"}`, "success");
          return;
        }
        const text: string = model.getValue?.() ?? "";
        const r = collapseBlankRunsPure(text);
        if (!r) { toast(ctx, "No blank-line runs to collapse", "info"); return; }
        ed.executeEdits("easyrf.collapseAll", [{
          range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())),
          text: r.text,
        }]);
        toast(ctx, `Collapsed ${r.runs} blank-line run${r.runs === 1 ? "" : "s"}`, "success");
      } catch { /* ignore */ }
    },
  });

  add({
    id: "easyrf.toggleBookmark", label: "Toggle Bookmark on Current Line", order: 122,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.bookmarkToggle === false) {
        toast(ctx, "Bookmark toggle is off — enable Settings → Code editor → Bookmark toggle", "warning");
        return;
      }
      try {
        const root = ctx.lookupRef?.current?.root ?? "";
        const f = fileForEditor(ed, ctx);
        const pos = ed?.getPosition?.();
        if (!root) { toast(ctx, "Open a project first", "warning"); return; }
        if (!f || !pos) return;
        const added = toggleBookmarkPure(root, f, pos.lineNumber);
        if (added == null) { toast(ctx, "Could not toggle bookmark here", "warning"); return; }
        toast(ctx, added ? `Bookmarked ${f.split("/").pop()}:${pos.lineNumber}` : "Bookmark removed", "success");
        try {
          const edSet: any = (ctx.settingsRef?.current as any)?.editor ?? {};
          syncBookmarkGutter(mon, [{ ed, file: f }], edSet?.bookmarkGutter !== false && edSet?.glyphMargin !== false);
        } catch { /* ignore */ }
      } catch { /* ignore */ }
    },
  });

  add({
    id: "easyrf.countCharacters", label: "Count Characters (Selection / Variable / Prompt)", order: 123,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.characterCounter === false) {
        toast(ctx, "Character counter is off — enable Settings → Code editor → Character counter", "warning");
        return;
      }
      try {
        const model = curModel(ed);
        const sel = ed?.getSelection?.();
        const pos = ed?.getPosition?.();
        if (!model || !pos) return;
        const show = (label: string, text: string) => {
          const msg = formatCounts(label, countTextPure(text));
          if (msg) toast(ctx, msg, "success");
        };
        if (sel && !sel.isEmpty?.()) {
          const sub: string = model.getValueInRange?.(sel) ?? "";
          show("Selection", sub);
          return;
        }
        // ${variable} under cursor → count its project value.
        try {
          const line: string = model.getLineContent(pos.lineNumber) ?? "";
          const found = findVariableAtCol(line, pos.column);
          const idx = ctx.lookupRef?.current?.index;
          const hit = found && idx ? idx.variables.find((v) => v.name === found.name) : undefined;
          if (hit) {
            show(`${hit.name} value`, hit.value ?? "");
            return;
          }
        } catch { /* fall through to prompt */ }
        try {
          (ctx.actionsRef.current as any)?.askPrompt?.("Count characters — type or paste text", "", (v: string) => {
            try { show("Text", v ?? ""); } catch { /* ignore */ }
          });
        } catch { toast(ctx, "Select text or place the cursor on a ${variable}", "info"); }
      } catch { /* ignore */ }
    },
  });
}
