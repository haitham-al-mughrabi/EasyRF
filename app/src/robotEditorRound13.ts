// Round-13 editor upgrades for EasyRF code editor.
// Every new feature is gated by its own settings key (see settings.ts +
// codeEditorConfig.ts functional groups: navigate, lines-text, view-chrome,
// type-visual, select-cursor, align-sort). When OFF the feature is a no-op,
// so disabling in Settings truly turns it off.
// All functions are defensive: any failure is a silent no-op.

import { findVariableAtCol } from "./robotEditorFeatures";
import { isRobotFile } from "./robotLanguage";

export type Round13Ctx = {
  actionsRef: React.MutableRefObject<any>;
  settingsRef: React.MutableRefObject<any>;
  editorsRef?: React.MutableRefObject<Record<string, any>>;
  paneFilesRef?: React.MutableRefObject<Record<string, string>>;
};

function toast(ctx: Round13Ctx | undefined, msg: string, kind: "info" | "warning" | "success" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function fileForEditor(ed: any, ctx: Round13Ctx): string {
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

function edOn(ctx: Round13Ctx | undefined, key: string, def = true): boolean {
  try {
    const v = (ctx?.settingsRef?.current as any)?.editor?.[key];
    return typeof v === "boolean" ? v : def;
  } catch { return def; }
}

// ---------------------------------------------------------------------------
// 1. Transpose words — pure helper (Alt+T, respects [A-Za-z0-9_] words)
// ---------------------------------------------------------------------------

export type TransposeWordEdit = { startCol: number; endCol: number; text: string; newCol: number };

/**
 * Swap the word before the cursor with the word at/after it.
 * At end of line (or past the last word) swaps the last two words and
 * keeps the cursor at the end. Returns null when fewer than two words
 * are available. Column numbers are 1-based with an exclusive end. Pure.
 */
export function transposeWordsPure(line: string, col1Based: number): TransposeWordEdit | null {
  try {
    if (typeof line !== "string" || !line || !Number.isFinite(col1Based)) return null;
    const words: { s: number; e: number; t: string }[] = [];
    const re = /[A-Za-z0-9_]+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) words.push({ s: m.index + 1, e: m.index + 1 + m[0].length, t: m[0] });
    if (words.length < 2) return null;
    const pos = Math.max(1, Math.floor(col1Based));
    // Right word: first word ending strictly after the cursor.
    let ri = words.findIndex((w) => w.e > pos);
    let li: number;
    if (ri === -1) {
      // Past the last word: swap the final pair, cursor stays at the end.
      ri = words.length - 1;
      li = ri - 1;
      const L = words[li];
      const R = words[ri];
      const gap = line.slice(L.e - 1, R.s - 1);
      const text = R.t + gap + L.t;
      const startCol = L.s;
      const endCol = R.e;
      return { startCol, endCol, text, newCol: endCol };
    }
    li = ri - 1;
    if (li < 0) return null; // cursor before/at the very first word: nothing to swap with
    const L = words[li];
    const R = words[ri];
    const gap = line.slice(L.e - 1, R.s - 1);
    const text = R.t + gap + L.t;
    const startCol = L.s;
    const endCol = R.e;
    return { startCol, endCol, text, newCol: startCol + text.length };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 2. Swap case — pure helper
// ---------------------------------------------------------------------------

/** Invert each cased character (Unicode-aware). Returns null when unchanged. Pure. */
export function swapCasePure(text: string): string | null {
  try {
    if (typeof text !== "string" || !text) return null;
    let changed = false;
    const out = [...text].map((ch) => {
      const up = ch.toUpperCase();
      const lo = ch.toLowerCase();
      if (up !== lo) {
        changed = true;
        return ch === up ? lo : up;
      }
      return ch;
    }).join("");
    if (!changed || out === text) return null;
    return out;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 3. Sort tags in a row — pure helper
// ---------------------------------------------------------------------------

const TAG_ROW_STATEMENTS = new Set(["[tags]", "test tags", "task tags", "force tags", "default tags"]);

/**
 * Alphabetize tags in [Tags]/tag-setting rows within [s, e] (1-based).
 * Comment-only rows and rows with fewer than 2 tags are skipped.
 * Pipe rows are rebuilt in canonical `| a | b |` form; space rows use
 * 4-space separators. Returns null when nothing changed. Pure.
 */
export function sortTagsInLinePure(text: string, s: number, e: number): { text: string; count: number } | null {
  try {
    if (typeof text !== "string" || !text) return null;
    const lines = text.split("\n");
    if (lines.length > 5000) return null;
    const a = Math.max(1, Math.min(s, e)) - 1;
    const b = Math.min(lines.length, Math.max(s, e)) - 1;
    if (a > b) return null;
    let count = 0;
    const next = [...lines];
    for (let i = a; i <= b; i++) {
      const raw = next[i] ?? "";
      if (!raw.trim() || /^\s*#/.test(raw)) continue;
      const trimmed = raw.trim();
      if (/^\s*\.\.\./.test(raw)) continue; // continuation row, not a statement
      if (trimmed.includes("|")) {
        const parts = raw.split("|");
        // Canonical pipe row: empty first/last cells around content cells.
        if (parts.length < 4) continue;
        const cells = parts.slice(1, -1).map((c) => c.trim());
        if (!cells.length || !TAG_ROW_STATEMENTS.has(cells[0].toLowerCase())) continue;
        const tags = cells.slice(1).filter(Boolean);
        if (tags.length < 2) continue;
        const sorted = [...tags].sort((x, y) => x.toLowerCase().localeCompare(y.toLowerCase()));
        if (sorted.every((t, k) => t === tags[k])) continue;
        next[i] = `| ${[cells[0], ...sorted].join(" | ")} |`;
        count++;
      } else {
        const indent = (raw.match(/^\s*/) ?? [""])[0];
        const cells = raw.trim().split(/(?: {2,}|\t)/).map((c) => c.trim()).filter(Boolean);
        if (!cells.length || !TAG_ROW_STATEMENTS.has(cells[0].toLowerCase())) continue;
        const tags = cells.slice(1);
        if (tags.length < 2) continue;
        const sorted = [...tags].sort((x, y) => x.toLowerCase().localeCompare(y.toLowerCase()));
        if (sorted.every((t, k) => t === tags[k])) continue;
        next[i] = `${indent}${[cells[0], ...sorted].join("    ")}`;
        count++;
      }
    }
    if (!count) return null;
    const out = next.join("\n");
    return out === text ? null : { text: out, count };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 4. Word-count helpers — pure (used by the status-bar readout)
// ---------------------------------------------------------------------------

export type WordCount = { words: number; chars: number; capped: boolean };

/** Count words/chars; skips word counting past a size cap. Pure. */
export function countWordsPure(text: string, maxLen = 500000): WordCount {
  try {
    const t = typeof text === "string" ? text : "";
    const chars = [...t].length;
    if (!t || chars > maxLen) return { words: -1, chars, capped: true };
    const words = (t.match(/\S+/g) ?? []).length;
    return { words, chars, capped: false };
  } catch { return { words: -1, chars: 0, capped: true }; }
}

export function formatWordCount(c: WordCount): string {
  try {
    if (c.words < 0) return `${c.chars.toLocaleString("en-US")} chars`;
    return `${c.words.toLocaleString("en-US")} word${c.words === 1 ? "" : "s"} · ${c.chars.toLocaleString("en-US")} chars`;
  } catch { return ""; }
}

// ---------------------------------------------------------------------------
// Register Round-13 editor actions
// ---------------------------------------------------------------------------

export function registerRound13Actions(ed: any, mon: any, ctx: Round13Ctx) {
  const add = (def: { id: string; label: string; order?: number; keybindings?: number[]; run: () => void }) => {
    try { ed.addAction({ ...def, contextMenuGroupId: "easyrf-r13", contextMenuOrder: def.order ?? 180, run: def.run }); } catch { /* ignore */ }
  };

  add({
    id: "easyrf.transposeWords", label: "Transpose Words", order: 180,
    keybindings: [mon.KeyMod.Alt | mon.KeyCode.KeyT],
    run: () => {
      if (!edOn(ctx, "transposeWords")) return;
      try {
        const model = curModel(ed);
        const pos = ed?.getPosition?.();
        if (!model || !pos) return;
        const line: string = model.getLineContent(pos.lineNumber) ?? "";
        const edit = transposeWordsPure(line, pos.column);
        if (!edit) { toast(ctx, "Need two words to transpose here", "info"); return; }
        ed.executeEdits("easyrf.transposeWords", [{
          range: new mon.Range(pos.lineNumber, edit.startCol, pos.lineNumber, edit.endCol),
          text: edit.text,
        }]);
        try { ed.setPosition({ lineNumber: pos.lineNumber, column: edit.newCol }); } catch { /* ignore */ }
      } catch { /* ignore */ }
    },
  });

  add({
    id: "easyrf.swapCase", label: "Swap Case (UPPER <-> lower)", order: 181,
    run: () => {
      if (!edOn(ctx, "swapCase")) {
        toast(ctx, "Swap case is off — enable Settings → Code editor → Swap case", "warning");
        return;
      }
      try {
        const model = curModel(ed);
        const sel = ed?.getSelection?.();
        const pos = ed?.getPosition?.();
        if (!model || !pos) return;
        let range: any = sel && !sel.isEmpty?.() ? sel : null;
        let cur = range ? model.getValueInRange(range) : "";
        if (!range) {
          // No selection: fall back to the word under the cursor.
          const line: string = model.getLineContent(pos.lineNumber) ?? "";
          const found = findWordAt(line, pos.column);
          if (!found) { toast(ctx, "Select text or put the cursor on a word", "info"); return; }
          range = new mon.Range(pos.lineNumber, found.startCol, pos.lineNumber, found.endCol);
          cur = found.word;
        }
        const next = swapCasePure(cur);
        if (!next) { toast(ctx, "Nothing to swap case on", "info"); return; }
        ed.executeEdits("easyrf.swapCase", [{ range, text: next }]);
        try { ed.setSelection?.(new mon.Selection(range.startLineNumber, range.startColumn, range.startLineNumber, range.startColumn + [...next].length)); } catch { /* ignore */ }
      } catch { /* ignore */ }
    },
  });

  add({
    id: "easyrf.sortTagsInLine", label: "Sort Tags A-Z", order: 182,
    run: () => {
      if (!edOn(ctx, "sortTagsInLine")) {
        toast(ctx, "Sort tags is off — enable Settings → Code editor → Sort tags A-Z", "warning");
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
        const r = sortTagsInLinePure(text, s, e);
        if (!r) { toast(ctx, "No unsorted [Tags] rows here", "info"); return; }
        ed.executeEdits("easyrf.sortTags", [{
          range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())),
          text: r.text,
        }]);
        toast(ctx, `Sorted ${r.count} tag row${r.count === 1 ? "" : "s"}`, "success");
      } catch { /* ignore */ }
    },
  });

  add({
    id: "easyrf.jumpToLastEdit", label: "Jump to Last Edit", order: 183,
    run: () => {
      if (!edOn(ctx, "jumpToLastEdit")) return;
      try {
        const model = curModel(ed);
        if (!model) return;
        const rec = (model as any).__lastEdit as { line: number; column: number } | undefined;
        if (!rec || !Number.isFinite(rec.line)) { toast(ctx, "No edits tracked yet in this file", "info"); return; }
        const ln = Math.max(1, Math.min(rec.line, model.getLineCount()));
        let maxCol = 1;
        try { maxCol = model.getLineMaxColumn(ln); } catch { /* ignore */ }
        const col = Math.max(1, Math.min(rec.column || 1, maxCol));
        ed.revealLineInCenter?.(ln);
        ed.setPosition?.({ lineNumber: ln, column: col });
        ed.focus?.();
      } catch { /* ignore */ }
    },
  });
}

/** Per-editor wiring: remember the last edit location on the model. Idempotent. */
export function attachRound13Handlers(ed: any, _mon: any, _ctx: Round13Ctx) {
  try {
    if (!ed || (ed as any).__r13Attached) return;
    (ed as any).__r13Attached = true;
    ed.onDidChangeModelContent?.((ev: any) => {
      try {
        const model = curModel(ed);
        if (!model) return;
        const ch = (ev as any)?.changes;
        const last = Array.isArray(ch) && ch.length ? ch[ch.length - 1] : null;
        const ln = last?.range?.startLineNumber;
        const col = last?.range?.startColumn ?? 1;
        if (!Number.isFinite(ln) || ln < 1) return;
        (model as any).__lastEdit = { line: ln, column: col };
      } catch { /* ignore */ }
    });
  } catch { /* ignore */ }
}

/** Word span helper shared with the swap-case fallback. Pure. */
function findWordAt(line: string, col1Based: number): { word: string; startCol: number; endCol: number } | null {
  try {
    if (typeof line !== "string" || !line || !Number.isFinite(col1Based)) return null;
    const re = /[A-Za-z0-9_]+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) {
      const s = m.index + 1;
      const e = s + m[0].length;
      if (col1Based >= s && col1Based <= e) return { word: m[0], startCol: s, endCol: e };
      if (s > col1Based) break;
    }
    return null;
  } catch { return null; }
}
