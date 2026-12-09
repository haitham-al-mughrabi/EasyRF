// Round-9 editor upgrades for EasyRF code editor.
// Every feature is gated by its own settings key (see settings.ts +
// codeEditorConfig.ts functional groups (navigate, select-cursor, lines-text, ...). When OFF the feature is a no-op,
// so disabling in Settings truly turns it off.
// All functions are defensive: any failure is a silent no-op.

import { getBreakpoints, clearBreakpoints, syncBreakpointGutter } from "./robotEditorDebug";

export type Round9Ctx = {
  actionsRef: React.MutableRefObject<any>;
  settingsRef: React.MutableRefObject<any>;
  editorsRef?: React.MutableRefObject<Record<string, any>>;
  paneFilesRef?: React.MutableRefObject<Record<string, string>>;
};

function toast(ctx: Round9Ctx | undefined, msg: string, kind: "info" | "warning" | "success" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function fileForEditor(ed: any, ctx: Round9Ctx): string {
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
// 1. Transpose characters — pure helper (Emacs-style, cursor advances)
// ---------------------------------------------------------------------------

export type TransposeEdit = { startCol: number; endCol: number; text: string; newCol: number };

/**
 * Swap the character before a 1-based cursor column with the one under it
 * (cursor advances one). At end of line swaps the last two (cursor stays).
 * Returns null when there is nothing to swap. Pure.
 */
export function transposeCharsPure(line: string, col1Based: number): TransposeEdit | null {
  try {
    if (typeof line !== "string" || line.length < 2) return null;
    if (!Number.isFinite(col1Based)) return null;
    const len = line.length;
    if (col1Based <= 1 || col1Based > len + 1) return null;
    if (col1Based === len + 1) {
      // End of line: swap the last two characters, cursor stays put.
      const a = line[len - 2];
      const b = line[len - 1];
      if (a === b) return null;
      return { startCol: len - 1, endCol: len + 1, text: b + a, newCol: len + 1 };
    }
    const a = line[col1Based - 2];
    const b = line[col1Based - 1];
    if (a === b) return null;
    return { startCol: col1Based - 1, endCol: col1Based + 1, text: b + a, newCol: col1Based + 1 };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 2. Smart quotes normalize — pure helper (save-time)
// ---------------------------------------------------------------------------

/**
 * Replace Word-style smart quotes with straight quotes.
 * German-style low quotes map to their straight counterparts.
 * Returns null when unchanged. Pure.
 */
export function normalizeSmartQuotesPure(text: string): string | null {
  try {
    if (typeof text !== "string" || !text) return null;
    if (!/[\u201C\u201D\u2018\u2019\u201A\u201B\u201E\u201F]/.test(text)) return null;
    const next = text
      .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
      .replace(/[\u2018\u2019\u201A\u201B]/g, "'");
    return next === text ? null : next;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Register Round-9 editor actions
// ---------------------------------------------------------------------------

export function registerRound9Actions(ed: any, mon: any, ctx: Round9Ctx) {
  const add = (def: { id: string; label: string; order?: number; keybindings?: number[]; run: () => void }) => {
    try { ed.addAction({ ...def, contextMenuGroupId: "easyrf-r9", contextMenuOrder: def.order ?? 130, run: def.run }); } catch { /* ignore */ }
  };

  add({
    id: "easyrf.transposeCharacters", label: "Transpose Characters", order: 130,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.transposeCharacters === false) {
        toast(ctx, "Transpose characters is off — enable Settings → Code editor → Transpose characters", "warning");
        return;
      }
      try {
        const model = curModel(ed);
        const pos = ed?.getPosition?.();
        if (!model || !pos) return;
        const line: string = model.getLineContent(pos.lineNumber) ?? "";
        const edit = transposeCharsPure(line, pos.column);
        if (!edit) { toast(ctx, "Nothing to transpose here", "info"); return; }
        ed.executeEdits("easyrf.transpose", [{
          range: new mon.Range(pos.lineNumber, edit.startCol, pos.lineNumber, edit.endCol),
          text: edit.text,
        }]);
        try { ed.setPosition({ lineNumber: pos.lineNumber, column: edit.newCol }); } catch { /* ignore */ }
      } catch { /* ignore */ }
    },
  });

  add({
    id: "easyrf.clearBreakpointsInFile", label: "Clear Breakpoints in File", order: 131,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.clearBreakpoints === false) {
        toast(ctx, "Clear breakpoints is off — enable Settings → Code editor → Clear breakpoints", "warning");
        return;
      }
      try {
        const f = fileForEditor(ed, ctx);
        if (!f) return;
        const before = getBreakpoints(f);
        if (!before.length) { toast(ctx, "No breakpoints in this file", "info"); return; }
        clearBreakpoints(f);
        try {
          const edSet: any = (ctx.settingsRef?.current as any)?.editor ?? {};
          syncBreakpointGutter(mon, [{ ed, file: f }], edSet?.breakpointGutter !== false && edSet?.glyphMargin !== false);
        } catch { /* ignore */ }
        toast(ctx, `Cleared ${before.length} breakpoint${before.length === 1 ? "" : "s"}`, "success");
      } catch { /* ignore */ }
    },
  });
}
