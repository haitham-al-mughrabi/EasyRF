// Round-6 editor upgrades for EasyRF code editor.
// Every feature is gated by its own settings key (see settings.ts +
// codeEditorConfig.ts functional groups (navigate, select-cursor, lines-text, ...). When OFF the feature is a no-op,
// so disabling in Settings truly turns it off.
// All functions are defensive: any failure is a silent no-op.

import { isRobotFile, matchSectionHeader } from "./robotLanguage";
import { parseRobotBlocks } from "./robotEditorFeatures";

export type Round6Ctx = {
  actionsRef: React.MutableRefObject<any>;
  settingsRef: React.MutableRefObject<any>;
  editorsRef?: React.MutableRefObject<Record<string, any>>;
  paneFilesRef?: React.MutableRefObject<Record<string, string>>;
};

function edOn(ctx: Round6Ctx | undefined, key: string, def = true): boolean {
  try {
    const v = (ctx?.settingsRef?.current as any)?.editor?.[key];
    return typeof v === "boolean" ? v : def;
  } catch { return def; }
}

function toast(ctx: Round6Ctx | undefined, msg: string, kind: "info" | "warning" | "success" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function fileForEditor(ed: any, ctx: Round6Ctx): string {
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
// 1. Section jump — pure helper (no wrap)
// ---------------------------------------------------------------------------

/** Next (dir=1) or previous (dir=-1) *** section *** header line, no wrap. Pure. */
export function nextSectionPure(content: string, curLine: number, dir: 1 | -1): number | null {
  try {
    if (typeof content !== "string" || !content.includes("***")) return null;
    if (!Number.isFinite(curLine) || curLine < 1) return null;
    const lines = content.split("\n");
    if (lines.length > 5000) return null;
    const headers: number[] = [];
    for (let i = 0; i < lines.length; i++) {
      try {
        if (matchSectionHeader(lines[i] ?? "") != null) headers.push(i + 1);
      } catch { /* ignore row */ }
    }
    if (!headers.length) return null;
    if (dir === 1) return headers.find((ln) => ln > curLine) ?? null;
    return [...headers].reverse().find((ln) => ln < curLine) ?? null;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 2. Convert indentation — pure helpers (selection or whole file)
// ---------------------------------------------------------------------------

/** Expand leading tabs to spaces at tabSize. Returns null when unchanged. Pure. */
export function convertIndentToSpacesPure(text: string, tabSize: number): string | null {
  try {
    if (typeof text !== "string" || !text || !text.includes("\t")) return null;
    const ts = Number.isFinite(tabSize) ? Math.min(8, Math.max(2, Math.round(tabSize))) : 4;
    let changed = false;
    const next = text.split("\n").map((raw) => {
      const m = /^[\t ]+/.exec(raw);
      if (!m || !m[0].includes("\t")) return raw;
      changed = true;
      return m[0].replace(/\t/g, " ".repeat(ts)) + raw.slice(m[0].length);
    });
    if (!changed) return null;
    const out = next.join("\n");
    return out === text ? null : out;
  } catch { return null; }
}

/** Collapse leading tabSize-space groups to tabs. Returns null when unchanged. Pure. */
export function convertIndentToTabsPure(text: string, tabSize: number): string | null {
  try {
    if (typeof text !== "string" || !text) return null;
    const ts = Number.isFinite(tabSize) ? Math.min(8, Math.max(2, Math.round(tabSize))) : 4;
    const unit = " ".repeat(ts);
    let changed = false;
    const next = text.split("\n").map((raw) => {
      const m = /^[ ]+/.exec(raw);
      if (!m) return raw;
      const leading = m[0];
      if (leading.length < ts || !leading.includes(unit)) return raw;
      let tabs = "";
      let rest = leading;
      while (rest.startsWith(unit)) { tabs += "\t"; rest = rest.slice(ts); changed = true; }
      return tabs + rest + raw.slice(leading.length);
    });
    if (!changed) return null;
    const out = next.join("\n");
    return out === text ? null : out;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 3. Unicode normalize on save — pure helper
// ---------------------------------------------------------------------------

/**
 * Replace Unicode spaces with plain spaces and strip zero-width/bidi marks.
 * Greek/Cyrillic lookalikes are left untouched (may be legitimate text).
 * Returns null when unchanged. Pure.
 */
export function normalizeUnicodePure(text: string): string | null {
  try {
    if (typeof text !== "string" || !text) return null;
    let out = text;
    // NBSP + wide spaces -> plain space.
    out = out.replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, " ");
    // Zero-width joiners/marks, word joiner, soft hyphen, LRM/RLM,
    // bidi embeddings/overrides/isolates -> remove.
    out = out.replace(/[\u200B-\u200D\uFEFF\u2060\u00AD\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "");
    return out === text ? null : out;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 4. Focus block dim — decorations sync (called from an App effect)
// ---------------------------------------------------------------------------

/** Dim everything outside the Test/Keyword block under the cursor. */
export function syncFocusDimDecorations(
  mon: any,
  editors: { ed: any; content: string; cursorLine: number }[],
  enabled: boolean
) {
  try {
    if (!mon) return;
    for (const { ed, content, cursorLine } of editors) {
      try {
        const model = ed?.getModel?.();
        if (!model) continue;
        const prev: string[] = (ed as any).__focusDimIds ?? [];
        try { if (prev.length) ed.deltaDecorations?.(prev, []); } catch { /* ignore */ }
        (ed as any).__focusDimIds = [];
        if (!enabled) continue;
        if (!content || content.length > 300_000) continue;
        if ((model.getLineCount?.() ?? 0) > 5000) continue;
        let owner: { line: number; endLine: number } | null = null;
        try {
          const blocks = parseRobotBlocks(content) as any[];
          let best: any = null;
          for (const b of blocks) {
            if ((b.kind === "test" || b.kind === "keyword") && b.line <= cursorLine && cursorLine <= (b.endLine ?? b.line)) {
              if (!best || b.line > best.line) best = b;
            }
          }
          if (best) owner = { line: best.line, endLine: best.endLine ?? best.line };
        } catch { owner = null; }
        if (!owner) continue;
        const last = model.getLineCount();
        const decos: any[] = [];
        if (owner.line > 1) {
          decos.push({
            range: new mon.Range(1, 1, owner.line - 1, model.getLineMaxColumn(owner.line - 1)),
            options: { isWholeLine: true, className: "easyrf-dim" },
          });
        }
        if (owner.endLine < last) {
          decos.push({
            range: new mon.Range(owner.endLine + 1, 1, last, model.getLineMaxColumn(last)),
            options: { isWholeLine: true, className: "easyrf-dim" },
          });
        }
        if (!decos.length) continue;
        try { (ed as any).__focusDimIds = ed.deltaDecorations?.([], decos) ?? []; } catch { /* ignore */ }
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Register Round-6 editor actions
// ---------------------------------------------------------------------------

export function registerRound6Actions(ed: any, mon: any, ctx: Round6Ctx) {
  const add = (def: { id: string; label: string; order?: number; keybindings?: number[]; run: () => void }) => {
    try { ed.addAction({ ...def, contextMenuGroupId: "easyrf-r6", contextMenuOrder: def.order ?? 100, run: def.run }); } catch { /* ignore */ }
  };

  const jumpSection = (dir: 1 | -1) => () => {
    if ((ctx.settingsRef?.current as any)?.editor?.sectionJump === false) return;
    try {
      const model = curModel(ed);
      const pos = ed?.getPosition?.();
      if (!model || !pos) return;
      const f = fileForEditor(ed, ctx);
      if (f && !isRobotFile(f)) { toast(ctx, "Section jump works in .robot/.resource files", "info"); return; }
      const text: string = model.getValue?.() ?? "";
      const target = nextSectionPure(text, pos.lineNumber, dir);
      if (!target) { toast(ctx, dir === 1 ? "Already at the last section" : "Already at the first section", "info"); return; }
      try {
        ed.revealLineInCenter?.(target);
        ed.setPosition?.({ lineNumber: target, column: 1 });
        ed.focus?.();
      } catch { /* ignore */ }
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.nextSection", label: "Next Section Header", order: 100, keybindings: [mon.KeyMod.Alt | mon.KeyCode.PageDown], run: jumpSection(1) });
  add({ id: "easyrf.prevSection", label: "Previous Section Header", order: 101, keybindings: [mon.KeyMod.Alt | mon.KeyCode.PageUp], run: jumpSection(-1) });

  add({
    id: "easyrf.cursorsToLineEnds", label: "Add Cursors to Line Ends", order: 102,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.multiCursorLineEnds === false) {
        toast(ctx, "Cursors to line ends is off — enable Settings → Code editor → Cursors to line ends", "warning");
        return;
      }
      try {
        const model = curModel(ed);
        const sel = ed?.getSelection?.();
        if (!model || !sel || sel.isEmpty?.()) { toast(ctx, "Select lines first", "info"); return; }
        const sels: any[] = [];
        for (let ln = sel.startLineNumber; ln <= sel.endLineNumber; ln++) {
          let maxCol = 1;
          try { maxCol = model.getLineMaxColumn(ln); } catch { /* ignore */ }
          sels.push(new mon.Selection(ln, maxCol, ln, maxCol));
        }
        if (!sels.length) return;
        try { ed.setSelections?.(sels); } catch { /* ignore */ }
        try { ed.focus?.(); } catch { /* ignore */ }
      } catch { /* ignore */ }
    },
  });

  const convertIndent = (toSpaces: boolean) => () => {
    if ((ctx.settingsRef?.current as any)?.editor?.convertIndentation === false) {
      toast(ctx, "Convert indentation is off — enable Settings → Code editor → Convert indentation", "warning");
      return;
    }
    try {
      const model = curModel(ed);
      const sel = ed?.getSelection?.();
      if (!model) return;
      let tabSize = 4;
      try {
        const es = (ctx.settingsRef?.current as any)?.editor ?? {};
        if (Number.isFinite(es.tabSize)) tabSize = es.tabSize;
      } catch { /* ignore */ }
      const useSel = sel && !sel.isEmpty?.();
      const s = useSel ? sel.startLineNumber : 1;
      const e = useSel ? sel.endLineNumber : model.getLineCount();
      if (e - s > 5000) return;
      const src: string[] = [];
      for (let ln = s; ln <= e; ln++) src.push(model.getLineContent(ln) ?? "");
      const joined = src.join("\n");
      const next = toSpaces ? convertIndentToSpacesPure(joined, tabSize) : convertIndentToTabsPure(joined, tabSize);
      if (!next) { toast(ctx, "Indentation already converted", "info"); return; }
      const out = next.split("\n");
      const edits: any[] = [];
      for (let i = 0; i < src.length; i++) {
        if (out[i] !== src[i]) {
          const ln = s + i;
          edits.push({ range: new mon.Range(ln, 1, ln, model.getLineMaxColumn(ln)), text: out[i] });
        }
      }
      if (edits.length) {
        ed.executeEdits(toSpaces ? "easyrf.toSpaces" : "easyrf.toTabs", edits);
        toast(ctx, `Converted ${edits.length} line${edits.length === 1 ? "" : "s"}`, "success");
      }
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.convertToSpaces", label: "Convert Indentation to Spaces", order: 103, run: convertIndent(true) });
  add({ id: "easyrf.convertToTabs", label: "Convert Indentation to Tabs", order: 104, run: convertIndent(false) });

  add({
    id: "easyrf.toggleFocusDim", label: "Toggle Focus Block Dim", order: 105,
    run: () => {
      try {
        const s = (ctx.actionsRef.current as any)?.getSettings?.() ?? ctx.settingsRef.current;
        if (!s) return;
        const cur = (s as any)?.editor?.focusBlockDim === true;
        (ctx.actionsRef.current as any)?.updateSettings?.({ ...(s as any), editor: { ...(s as any).editor, focusBlockDim: !cur } });
        toast(ctx, !cur ? "Focus dim on — rest of file dimmed" : "Focus dim off", "info");
      } catch { /* ignore */ }
    },
  });
}
