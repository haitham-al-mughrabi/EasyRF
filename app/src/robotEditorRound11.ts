// Round-11 editor upgrades for EasyRF code editor.
// Every feature is gated by its own settings key (see settings.ts +
// codeEditorConfig.ts functional groups (navigate, select-cursor, lines-text, ...). When OFF the feature is a no-op,
// so disabling in Settings truly turns it off.
// All functions are defensive: any failure is a silent no-op.

import { findVariableAtCol } from "./robotEditorFeatures";

export type Round11Ctx = {
  actionsRef: React.MutableRefObject<any>;
  settingsRef: React.MutableRefObject<any>;
  editorsRef?: React.MutableRefObject<Record<string, any>>;
  paneFilesRef?: React.MutableRefObject<Record<string, string>>;
};

function toast(ctx: Round11Ctx | undefined, msg: string, kind: "info" | "warning" | "success" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function fileForEditor(ed: any, ctx: Round11Ctx): string {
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
// 1. Align trailing comments — pure helper
// ---------------------------------------------------------------------------

/** Lines with code + trailing `#` comment (comment-only lines skipped). */
const TRAILING_COMMENT_RE = /^(\s*\S.*?\S)\s+(#.*)$/;

/**
 * Pad trailing `#` comments in [s, e] (1-based) to one column.
 * Returns null when fewer than 2 participating lines or nothing changes. Pure.
 */
export function alignTrailingCommentsPure(text: string, s: number, e: number): { text: string; count: number } | null {
  try {
    if (typeof text !== "string" || !text) return null;
    const lines = text.split("\n");
    if (lines.length > 5000) return null;
    const a = Math.max(1, Math.min(s, e)) - 1;
    const b = Math.min(lines.length, Math.max(s, e)) - 1;
    if (a > b) return null;
    const parts: { idx: number; code: string; comment: string }[] = [];
    for (let i = a; i <= b; i++) {
      const raw = lines[i] ?? "";
      if (/^\s*#/.test(raw)) continue; // comment-only line: leave alone
      const m = TRAILING_COMMENT_RE.exec(raw);
      if (!m) continue;
      parts.push({ idx: i, code: m[1], comment: m[2] });
    }
    if (parts.length < 2) return null;
    const maxLen = Math.max(...parts.map((p) => p.code.length));
    let changed = 0;
    const next = [...lines];
    for (const p of parts) {
      const line = `${p.code}${" ".repeat(maxLen - p.code.length + 2)}${p.comment}`;
      if (line !== next[p.idx]) { next[p.idx] = line; changed++; }
    }
    if (!changed) return null;
    const out = next.join("\n");
    return out === text ? null : { text: out, count: changed };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 2. Word under cursor — pure helper (shared with text-transform auto-pick)
// ---------------------------------------------------------------------------

export type WordSpan = { word: string; startCol: number; endCol: number };

/** Maximal [A-Za-z0-9_]+ run at a 1-based cursor column (on it, at its start edge, or just past its end; endCol is Monaco-style exclusive). Pure. */
export function wordAtColPure(line: string, col1Based: number): WordSpan | null {
  try {
    if (typeof line !== "string" || !line || !Number.isFinite(col1Based)) return null;
    const re = /[A-Za-z0-9_]+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) {
      const s = m.index + 1;
      const e = s + m[0].length;
      // Cursor positions s..e sit on/around the word; e is just past it.
      if (col1Based >= s && col1Based <= e) return { word: m[0], startCol: s, endCol: e };
      if (s > col1Based) break;
    }
    return null;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 3. Next/prev match line — pure helper (no wrap, like test/section jump)
// ---------------------------------------------------------------------------

/** Next (dir=1) or previous (dir=-1) match line after/before curLine. Pure. */
export function nextMatchPure(matchLines: number[], curLine: number, dir: 1 | -1): number | null {
  try {
    if (!Array.isArray(matchLines) || !matchLines.length || !Number.isFinite(curLine)) return null;
    const sorted = [...new Set(matchLines.filter((n) => Number.isFinite(n)))].sort((x, y) => x - y);
    if (!sorted.length) return null;
    if (dir === 1) return sorted.find((ln) => ln > curLine) ?? null;
    return [...sorted].reverse().find((ln) => ln < curLine) ?? null;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Register Round-11 editor actions
// ---------------------------------------------------------------------------

export function registerRound11Actions(ed: any, mon: any, ctx: Round11Ctx) {
  const add = (def: { id: string; label: string; order?: number; keybindings?: number[]; run: () => void }) => {
    try { ed.addAction({ ...def, contextMenuGroupId: "easyrf-r11", contextMenuOrder: def.order ?? 160, run: def.run }); } catch { /* ignore */ }
  };

  add({
    id: "easyrf.alignTrailingComments", label: "Align Trailing Comments", order: 160,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.alignTrailingComments === false) {
        toast(ctx, "Align comments is off — enable Settings → Code editor → Align trailing comments", "warning");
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
        const r = alignTrailingCommentsPure(text, s, e);
        if (!r) { toast(ctx, "No alignable trailing comments (need 2+ code + # lines)", "info"); return; }
        ed.executeEdits("easyrf.alignComments", [{
          range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())),
          text: r.text,
        }]);
        toast(ctx, `Aligned ${r.count} comment${r.count === 1 ? "" : "s"}`, "success");
      } catch { /* ignore */ }
    },
  });

  const jumpRef = (dir: 1 | -1) => () => {
    if ((ctx.settingsRef?.current as any)?.editor?.referenceJump === false) return;
    try {
      const model = curModel(ed);
      const pos = ed?.getPosition?.();
      if (!model || !pos) return;
      const line: string = model.getLineContent(pos.lineNumber) ?? "";
      // RF-aware first: a ${variable} under the cursor jumps between its uses.
      let needle: string | null = null;
      try {
        const foundVar = findVariableAtCol(line, pos.column);
        if (foundVar) needle = foundVar.name;
      } catch { /* ignore */ }
      if (!needle) {
        const w = wordAtColPure(line, pos.column);
        if (!w || w.word.length < 2) { toast(ctx, "No word under cursor", "info"); return; }
        needle = w.word;
      }
      const matches: any[] = model.findMatches?.(needle, false, false, true, null, false, 200) ?? [];
      const lanes = [...new Set(matches.map((m: any) => m?.range?.startLineNumber).filter((n: any) => Number.isFinite(n)) as number[])];
      if (lanes.length < 2) { toast(ctx, `Only one occurrence of ${needle}`, "info"); return; }
      const target = nextMatchPure(lanes, pos.lineNumber, dir);
      if (target == null) { toast(ctx, dir === 1 ? "Already at the last occurrence" : "Already at the first occurrence", "info"); return; }
      try {
        ed.revealLineInCenter?.(target);
        // Keep the column inside the occurrence when possible.
        let col = pos.column;
        try {
          const hit = matches.find((m: any) => m?.range?.startLineNumber === target);
          if (hit) col = Math.min(Math.max(hit.range.startColumn, 1), model.getLineMaxColumn(target));
        } catch { /* ignore */ }
        ed.setPosition?.({ lineNumber: target, column: col });
        ed.focus?.();
      } catch { /* ignore */ }
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.nextReference", label: "Next Occurrence Under Cursor", order: 161, keybindings: [mon.KeyMod.Alt | mon.KeyCode.F7], run: jumpRef(1) });
  add({ id: "easyrf.prevReference", label: "Previous Occurrence Under Cursor", order: 162, keybindings: [mon.KeyMod.Shift | mon.KeyMod.Alt | mon.KeyCode.F7], run: jumpRef(-1) });
}
