// Round-12 editor upgrades for EasyRF code editor.
// Every new feature is gated by its own settings key (see settings.ts +
// codeEditorConfig.ts functional groups (navigate, select-cursor, lines-text, ...). When OFF the
// feature is a no-op, so disabling in Settings truly turns it off.
// All functions are defensive: any failure is a silent no-op.

import { findEnclosingBlockPure } from "./robotEditorRound4";

export type Round12Ctx = {
  actionsRef: React.MutableRefObject<any>;
  settingsRef: React.MutableRefObject<any>;
  editorsRef?: React.MutableRefObject<Record<string, any>>;
  paneFilesRef?: React.MutableRefObject<Record<string, string>>;
};

function toast(ctx: Round12Ctx | undefined, msg: string, kind: "info" | "warning" | "success" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function fileForEditor(ed: any, ctx: Round12Ctx): string {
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
// 1. Select lines — pure helper (expand to full lines, drop trailing empty)
// ---------------------------------------------------------------------------

/** Expand a (possibly empty) selection to whole lines for select/copy ops. Pure. */
export function selectLinesRangePure(startLine: number, startCol: number, endLine: number, endCol: number, lineCount: number): { s: number; e: number } | null {
  try {
    if (![startLine, startCol, endLine, endCol, lineCount].every((n) => Number.isFinite(n))) return null;
    const n = Math.max(1, Math.floor(lineCount));
    let s = Math.min(startLine, endLine);
    let e = Math.max(startLine, endLine);
    if (startLine === endLine && startCol === endCol) e = s; // empty selection → cursor line
    else if (endCol <= 1 && e > s) e -= 1; // trailing partial line: exclude it
    s = Math.max(1, Math.min(s, n));
    e = Math.max(1, Math.min(e, n));
    if (s > e) return null;
    return { s, e };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 2. Go-to-line(:col) — pure parser (superset of the legacy plain-number prompt)
// ---------------------------------------------------------------------------

export type GotoTarget = { line: number; col?: number };

/** Parse "12" or "12:5" from the go-to-line prompt. Returns null when invalid. Pure. */
export function parseGotoTargetPure(text: string): GotoTarget | null {
  try {
    const t = String(text ?? "").trim();
    if (!t) return null;
    const m = /^(\d+)\s*[:,]\s*(\d+)\s*$/.exec(t) ?? /^(\d+)\s*$/.exec(t);
    if (!m) return null;
    const line = Math.floor(Number(m[1]));
    if (!Number.isFinite(line) || line < 1 || line > 1000000) return null;
    if (m[2] == null) return { line };
    const col = Math.floor(Number(m[2]));
    if (!Number.isFinite(col) || col < 1 || col > 10000) return null;
    return { line, col };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Register Round-12 editor actions
// ---------------------------------------------------------------------------

export function registerRound12Actions(ed: any, mon: any, ctx: Round12Ctx) {
  const add = (def: { id: string; label: string; order?: number; keybindings?: number[]; run: () => void }) => {
    try { ed.addAction({ ...def, contextMenuGroupId: "easyrf-r12", contextMenuOrder: def.order ?? 170, run: def.run }); } catch { /* ignore */ }
  };

  add({
    id: "easyrf.selectLine", label: "Select Line(s)", order: 170,
    keybindings: [mon.KeyMod.CtrlCmd | mon.KeyCode.KeyL],
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.selectLine === false) return;
      try {
        const model = curModel(ed);
        const sel = ed?.getSelection?.();
        const pos = ed?.getPosition?.();
        if (!model) return;
        const s0 = sel && !sel.isEmpty?.() ? sel.startLineNumber : pos?.lineNumber ?? 1;
        const e0 = sel && !sel.isEmpty?.() ? sel.endLineNumber : pos?.lineNumber ?? 1;
        const sc = sel && !sel.isEmpty?.() ? sel.startColumn : 1;
        const ec = sel && !sel.isEmpty?.() ? sel.endColumn : 1;
        const r = selectLinesRangePure(s0, sc, e0, ec, model.getLineCount());
        if (!r) return;
        let maxCol = 1;
        try { maxCol = model.getLineMaxColumn(r.e); } catch { /* ignore */ }
        try { ed.setSelection?.(new mon.Selection(r.s, 1, r.e, maxCol)); } catch { /* ignore */ }
        try { ed.revealLinesInCenter?.(r.s, r.e); } catch { try { ed.revealLineInCenter?.(r.s); } catch { /* ignore */ } }
      } catch { /* ignore */ }
    },
  });

  add({
    id: "easyrf.copyEnclosingBlock", label: "Copy Enclosing Test/Keyword Block", order: 171,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.copyEnclosingBlock === false) {
        toast(ctx, "Copy block is off — enable Settings → Code editor → Copy enclosing block", "warning");
        return;
      }
      try {
        const model = curModel(ed);
        const pos = ed?.getPosition?.();
        if (!model || !pos) return;
        const text: string = model.getValue?.() ?? "";
        const block = findEnclosingBlockPure(text, pos.lineNumber);
        if (!block) { toast(ctx, "Cursor is not inside a Test/Keyword block", "info"); return; }
        const lines = text.split("\n").slice(block.line - 1, block.endLine).join("\n");
        if (!lines) return;
        const done = () => toast(ctx, `Copied "${block.name.length > 48 ? `${block.name.slice(0, 47)}…` : block.name}" (${block.endLine - block.line + 1} lines)`, "success");
        try {
          const p = (navigator as any)?.clipboard?.writeText?.(lines);
          if (p?.then) p.then(done).catch(() => toast(ctx, lines.slice(0, 200), "info"));
          else done();
        } catch { toast(ctx, lines.slice(0, 200), "info"); }
      } catch { /* ignore */ }
    },
  });

  const toggleSetting = (key: "spellcheck" | "stickyScroll" | "unicodeHighlight", label: string) => () => {
    try {
      const s = (ctx.actionsRef.current as any)?.getSettings?.() ?? ctx.settingsRef.current;
      if (!s) return;
      const cur = (s as any)?.editor?.[key] !== false;
      (ctx.actionsRef.current as any)?.updateSettings?.({ ...(s as any), editor: { ...(s as any).editor, [key]: !cur } });
      toast(ctx, `${label} ${!cur ? "on" : "off"}`, "info");
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.toggleSpellcheck", label: "Toggle Spellcheck", order: 172, run: toggleSetting("spellcheck", "Spellcheck") });
  add({ id: "easyrf.toggleStickyScroll", label: "Toggle Sticky Scroll", order: 173, run: toggleSetting("stickyScroll", "Sticky scroll") });
  add({ id: "easyrf.toggleUnicodeHighlight", label: "Toggle Unicode Highlight", order: 174, run: toggleSetting("unicodeHighlight", "Unicode highlight") });
}
