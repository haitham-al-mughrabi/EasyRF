// Round-7 editor upgrades for EasyRF code editor.
// Every feature is gated by its own settings key (see settings.ts +
// codeEditorConfig.ts functional groups (navigate, select-cursor, lines-text, ...). When OFF the feature is a no-op,
// so disabling in Settings truly turns it off.
// All functions are defensive: any failure is a silent no-op.

import { isRobotFile } from "./robotLanguage";
import { parseRobotBlocks } from "./robotEditorFeatures";

export type Round7Ctx = {
  actionsRef: React.MutableRefObject<any>;
  settingsRef: React.MutableRefObject<any>;
  editorsRef?: React.MutableRefObject<Record<string, any>>;
  paneFilesRef?: React.MutableRefObject<Record<string, string>>;
};

function toast(ctx: Round7Ctx | undefined, msg: string, kind: "info" | "warning" | "success" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function fileForEditor(ed: any, ctx: Round7Ctx): string {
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
// 1. Dedupe lines — pure helper (selection or whole file)
// ---------------------------------------------------------------------------

/**
 * Remove duplicate lines in [s, e] (1-based, inclusive), keeping the first
 * occurrence. Blank lines are never removed. Returns null when unchanged.
 * Pure.
 */
export function dedupeLinesPure(text: string, s: number, e: number): { text: string; removed: number } | null {
  try {
    if (typeof text !== "string" || !text) return null;
    const lines = text.split("\n");
    if (lines.length > 5000) return null;
    const a = Math.max(1, Math.min(s, e)) - 1;
    const b = Math.min(lines.length, Math.max(s, e)) - 1;
    if (a > b) return null;
    const seen = new Set<string>();
    let removed = 0;
    const chunk: string[] = [];
    for (let i = a; i <= b; i++) {
      const raw = lines[i] ?? "";
      if (!raw.trim() || !seen.has(raw)) {
        if (raw.trim()) seen.add(raw);
        chunk.push(raw);
      } else {
        removed++;
      }
    }
    if (!removed) return null;
    const next = [...lines.slice(0, a), ...chunk, ...lines.slice(b + 1)].join("\n");
    return next === text ? null : { text: next, removed };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 2. Increment / decrement number — pure helper
// ---------------------------------------------------------------------------

export type NumberEdit = { startCol: number; endCol: number; text: string };

/**
 * +1/-1 the integer under (or adjacent to) a 1-based cursor column.
 * Preserves leading zeros and width when the result fits. Pure.
 */
export function incrementNumberPure(line: string, col1Based: number, delta: 1 | -1): NumberEdit | null {
  try {
    if (typeof line !== "string" || !line || !Number.isFinite(col1Based)) return null;
    const re = /-?\d+/g;
    let m: RegExpExecArray | null;
    let best: RegExpExecArray | null = null;
    while ((m = re.exec(line))) {
      const s = m.index + 1;
      const e = s + m[0].length;
      if (col1Based >= s && col1Based <= e + 1) {
        // Prefer a match that actually contains the cursor; a `-` sign
        // immediately left of the cursor still counts as adjacent.
        best = m;
        if (col1Based <= e) break;
      }
      if (s > col1Based) break;
    }
    if (!best) return null;
    const raw = best[0];
    const neg = raw.startsWith("-");
    const digits = neg ? raw.slice(1) : raw;
    if (!/^\d+$/.test(digits)) return null;
    const width = digits.length;
    const val = parseInt(raw, 10);
    if (!Number.isFinite(val)) return null;
    const next = val + delta;
    let out: string;
    if (next < 0) {
      out = String(next);
    } else {
      const hadLeadZero = width > 1 && digits[0] === "0";
      out = hadLeadZero && String(next).length <= width ? String(next).padStart(width, "0") : String(next);
    }
    if (out === raw) return null;
    return { startCol: best.index + 1, endCol: best.index + 1 + raw.length, text: out };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 3. Test jump — pure helper (no wrap)
// ---------------------------------------------------------------------------

/** Next (dir=1) or previous (dir=-1) Test/Keyword definition line. Pure. */
export function nextTestPure(content: string, curLine: number, dir: 1 | -1): number | null {
  try {
    if (typeof content !== "string" || !content) return null;
    if (!Number.isFinite(curLine) || curLine < 1) return null;
    const blocks = parseRobotBlocks(content) as any[];
    const defs = blocks
      .filter((b) => b && (b.kind === "test" || b.kind === "keyword") && Number.isFinite(b.line))
      .map((b) => b.line as number)
      .sort((x, y) => x - y);
    if (!defs.length) return null;
    if (dir === 1) return defs.find((ln) => ln > curLine) ?? null;
    return [...defs].reverse().find((ln) => ln < curLine) ?? null;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 4. Line ending convert — pure helper
// ---------------------------------------------------------------------------

/** Normalize all line breaks to LF or CRLF. Returns null when unchanged. Pure. */
export function convertLineEndingPure(text: string, to: "LF" | "CRLF"): string | null {
  try {
    if (typeof text !== "string" || !text) return null;
    const eol = to === "CRLF" ? "\r\n" : "\n";
    const next = text.replace(/\r\n|\r|\n/g, eol);
    return next === text ? null : next;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Register Round-7 editor actions
// ---------------------------------------------------------------------------

export function registerRound7Actions(ed: any, mon: any, ctx: Round7Ctx) {
  const add = (def: { id: string; label: string; order?: number; keybindings?: number[]; run: () => void }) => {
    try { ed.addAction({ ...def, contextMenuGroupId: "easyrf-r7", contextMenuOrder: def.order ?? 110, run: def.run }); } catch { /* ignore */ }
  };

  add({
    id: "easyrf.dedupeLines", label: "Remove Duplicate Lines", order: 110,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.dedupeLines === false) {
        toast(ctx, "Dedupe lines is off — enable Settings → Code editor → Dedupe lines", "warning");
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
        const r = dedupeLinesPure(text, s, e);
        if (!r) { toast(ctx, "No duplicate lines found", "info"); return; }
        ed.executeEdits("easyrf.dedupe", [{
          range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())),
          text: r.text,
        }]);
        toast(ctx, `Removed ${r.removed} duplicate line${r.removed === 1 ? "" : "s"}`, "success");
      } catch { /* ignore */ }
    },
  });

  const bumpNumber = (delta: 1 | -1) => () => {
    if ((ctx.settingsRef?.current as any)?.editor?.numberIncrement === false) {
      toast(ctx, "Number increment is off — enable Settings → Code editor → Increment/decrement number", "warning");
      return;
    }
    try {
      const model = curModel(ed);
      const pos = ed?.getPosition?.();
      if (!model || !pos) return;
      const line: string = model.getLineContent(pos.lineNumber) ?? "";
      const edit = incrementNumberPure(line, pos.column, delta);
      if (!edit) { toast(ctx, "No number under cursor", "info"); return; }
      ed.executeEdits(delta === 1 ? "easyrf.incNum" : "easyrf.decNum", [{
        range: new mon.Range(pos.lineNumber, edit.startCol, pos.lineNumber, edit.endCol),
        text: edit.text,
      }]);
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.incrementNumber", label: "Increment Number Under Cursor", order: 111, run: bumpNumber(1) });
  add({ id: "easyrf.decrementNumber", label: "Decrement Number Under Cursor", order: 112, run: bumpNumber(-1) });

  const jumpTest = (dir: 1 | -1) => () => {
    if ((ctx.settingsRef?.current as any)?.editor?.testJump === false) return;
    try {
      const model = curModel(ed);
      const pos = ed?.getPosition?.();
      if (!model || !pos) return;
      const f = fileForEditor(ed, ctx);
      if (f && !isRobotFile(f)) { toast(ctx, "Test jump works in .robot/.resource files", "info"); return; }
      const text: string = model.getValue?.() ?? "";
      const target = nextTestPure(text, pos.lineNumber, dir);
      if (!target) { toast(ctx, dir === 1 ? "Already at the last test/keyword" : "Already at the first test/keyword", "info"); return; }
      try {
        ed.revealLineInCenter?.(target);
        ed.setPosition?.({ lineNumber: target, column: 1 });
        ed.focus?.();
      } catch { /* ignore */ }
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.nextTest", label: "Next Test / Keyword", order: 113, keybindings: [mon.KeyCode.F7], run: jumpTest(1) });
  add({ id: "easyrf.prevTest", label: "Previous Test / Keyword", order: 114, keybindings: [mon.KeyMod.Shift | mon.KeyCode.F7], run: jumpTest(-1) });

  const convertEol = (to: "LF" | "CRLF") => () => {
    if ((ctx.settingsRef?.current as any)?.editor?.lineEndingConvert === false) {
      toast(ctx, "Line ending convert is off — enable Settings → Code editor → Line ending convert", "warning");
      return;
    }
    try {
      const model = curModel(ed);
      if (!model) return;
      const text: string = model.getValue?.() ?? "";
      const next = convertLineEndingPure(text, to);
      if (!next) { toast(ctx, `Already ${to} line endings`, "info"); return; }
      ed.executeEdits(to === "LF" ? "easyrf.toLF" : "easyrf.toCRLF", [{
        range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())),
        text: next,
      }]);
      toast(ctx, `Converted to ${to}`, "success");
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.convertToLF", label: "Convert Line Endings to LF", order: 115, run: convertEol("LF") });
  add({ id: "easyrf.convertToCRLF", label: "Convert Line Endings to CRLF", order: 116, run: convertEol("CRLF") });
}
