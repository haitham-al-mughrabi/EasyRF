// Round-10 editor upgrades for EasyRF code editor.
// Every feature is gated by its own settings key (see settings.ts +
// codeEditorConfig.ts functional groups (navigate, select-cursor, lines-text, ...). When OFF the feature is a no-op,
// so disabling in Settings truly turns it off.
// All functions are defensive: any failure is a silent no-op.

import { trimTrailingWhitespace } from "./robotEditorFeatures";

export type Round10Ctx = {
  actionsRef: React.MutableRefObject<any>;
  settingsRef: React.MutableRefObject<any>;
  editorsRef?: React.MutableRefObject<Record<string, any>>;
  paneFilesRef?: React.MutableRefObject<Record<string, string>>;
};

function toast(ctx: Round10Ctx | undefined, msg: string, kind: "info" | "warning" | "success" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function fileForEditor(ed: any, ctx: Round10Ctx): string {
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
// 1. Strip blank lines — pure helper (selection or whole file)
// ---------------------------------------------------------------------------

/** Delete every blank line in [s, e] (1-based, inclusive). A trailing
 *  newline is a terminator, not a blank line, and is preserved.
 *  Returns null when nothing was removed. Pure. */
export function stripBlankLinesPure(text: string, s: number, e: number): { text: string; removed: number } | null {
  try {
    if (typeof text !== "string" || !text) return null;
    const hadTrailing = text.endsWith("\n");
    // Drop the terminator artifact so it is never counted as a blank line.
    const rawLines = text.split("\n");
    if (hadTrailing) rawLines.pop();
    const lines = rawLines;
    if (lines.length > 5000) return null;
    const a = Math.max(1, Math.min(s, e)) - 1;
    const b = Math.min(lines.length, Math.max(s, e)) - 1;
    if (a > b) return null;
    let removed = 0;
    const chunk: string[] = [];
    for (let i = a; i <= b; i++) {
      const raw = lines[i] ?? "";
      if (!raw.trim()) removed++;
      else chunk.push(raw);
    }
    if (!removed) return null;
    const next = [...lines.slice(0, a), ...chunk, ...lines.slice(b + 1)].join("\n") + (hadTrailing ? "\n" : "");
    return next === text ? null : { text: next, removed };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 2. Surround with char — pure helper
// ---------------------------------------------------------------------------

const CLOSERS: Record<string, string> = {
  "(": ")",
  "[": "]",
  "{": "}",
  "<": ">",
  '"': '"',
  "'": "'",
  "`": "`",
};

/** Wrap text with opener + paired closer ($ wraps as ${...}). Pure. */
export function surroundWithPure(text: string, opener: string): { text: string } | null {
  try {
    if (typeof text !== "string" || !text) return null;
    const o = String(opener ?? "").trim().charAt(0);
    if (!o) return null;
    if (o === "$") return { text: `\${${text}}` };
    const closer = CLOSERS[o] ?? o;
    return { text: `${o}${text}${closer}` };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 3. Copy diagnostics — pure formatter
// ---------------------------------------------------------------------------

export type DiagLine = { line: number; source: string; message: string };

/** Format one-per-line `base:line: [source] message`. Pure. */
export function formatDiagnosticsPure(
  file: string,
  lineNo: number,
  markers: { line: number; source: string; message: string }[]
): string | null {
  try {
    const base = String(file ?? "").split("/").pop()?.split("\\").pop() ?? file;
    const mine = (Array.isArray(markers) ? markers : []).filter(
      (m) => m && Number.isFinite(m.line) && m.line === lineNo && m.message
    ).slice(0, 20);
    if (!mine.length) return null;
    return mine.map((m) => `${base}:${m.line}: [${m.source || "problem"}] ${String(m.message).split("\n")[0].slice(0, 300)}`).join("\n");
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Register Round-10 editor actions
// ---------------------------------------------------------------------------

export function registerRound10Actions(ed: any, mon: any, ctx: Round10Ctx) {
  const add = (def: { id: string; label: string; order?: number; keybindings?: number[]; run: () => void }) => {
    try { ed.addAction({ ...def, contextMenuGroupId: "easyrf-r10", contextMenuOrder: def.order ?? 140, run: def.run }); } catch { /* ignore */ }
  };

  add({
    id: "easyrf.trimTrailingWhitespaceNow", label: "Trim Trailing Whitespace Now", order: 140,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.trimTrailingWhitespaceNow === false) {
        toast(ctx, "Trim now is off — enable Settings → Code editor → Trim whitespace now", "warning");
        return;
      }
      try {
        const model = curModel(ed);
        const sel = ed?.getSelection?.();
        if (!model) return;
        const useSel = sel && !sel.isEmpty?.();
        if (useSel) {
          const sub: string = model.getValueInRange?.(sel) ?? "";
          const next = trimTrailingWhitespace(sub);
          if (!next) { toast(ctx, "No trailing whitespace in selection", "info"); return; }
          const changed = sub.split("\n").filter((l, i) => l !== next.split("\n")[i]).length;
          ed.executeEdits("easyrf.trimSel", [{ range: sel, text: next }]);
          toast(ctx, `Trimmed ${changed} line${changed === 1 ? "" : "s"}`, "success");
          return;
        }
        const text: string = model.getValue?.() ?? "";
        const lines = text.split("\n");
        let changed = 0;
        const next = trimTrailingWhitespace(text);
        if (!next) { toast(ctx, "No trailing whitespace in file", "info"); return; }
        const out = next.split("\n");
        for (let i = 0; i < lines.length; i++) {
          if (lines[i] !== out[i]) changed++;
        }
        ed.executeEdits("easyrf.trimAll", [{
          range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())),
          text: next,
        }]);
        toast(ctx, `Trimmed ${changed} line${changed === 1 ? "" : "s"}`, "success");
      } catch { /* ignore */ }
    },
  });

  add({
    id: "easyrf.stripBlankLines", label: "Strip Blank Lines", order: 141,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.stripBlankLines === false) {
        toast(ctx, "Strip blank lines is off — enable Settings → Code editor → Strip blank lines", "warning");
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
        const r = stripBlankLinesPure(text, s, e);
        if (!r) { toast(ctx, "No blank lines to remove", "info"); return; }
        ed.executeEdits("easyrf.stripBlank", [{
          range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())),
          text: r.text,
        }]);
        toast(ctx, `Removed ${r.removed} blank line${r.removed === 1 ? "" : "s"}`, "success");
      } catch { /* ignore */ }
    },
  });

  add({
    id: "easyrf.surroundWithChar", label: "Surround With Character…", order: 142,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.surroundWithChar === false) {
        toast(ctx, "Surround is off — enable Settings → Code editor → Surround with char", "warning");
        return;
      }
      try {
        const model = curModel(ed);
        const sel = ed?.getSelection?.();
        if (!model || !sel || sel.isEmpty?.()) { toast(ctx, "Select text first", "info"); return; }
        try {
          (ctx.actionsRef.current as any)?.askPrompt?.("Surround with character ( ( [ { < \" ' ` $ )", "", (v: string) => {
            try {
              const sub: string = model.getValueInRange?.(ed.getSelection?.()) ?? "";
              if (!sub) { toast(ctx, "Select text first", "info"); return; }
              const r = surroundWithPure(sub, v);
              if (!r) { toast(ctx, "Type a bracket, quote or $", "warning"); return; }
              const cur = ed.getSelection?.();
              if (!cur) return;
              ed.executeEdits("easyrf.surround", [{ range: cur, text: r.text }]);
            } catch { /* ignore */ }
          });
        } catch { toast(ctx, "Select text first", "info"); }
      } catch { /* ignore */ }
    },
  });

  add({
    id: "easyrf.copyDiagnostics", label: "Copy Problems for Current Line", order: 143,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.copyDiagnostics === false) {
        toast(ctx, "Copy problems is off — enable Settings → Code editor → Copy problems", "warning");
        return;
      }
      try {
        const model = curModel(ed);
        const pos = ed?.getPosition?.();
        if (!model || !pos) return;
        const f = fileForEditor(ed, ctx);
        let markers: any[] = [];
        try { markers = mon.editor.getModelMarkers?.({ resource: model.uri }) ?? []; } catch { markers = []; }
        const mine = markers
          .filter((m: any) => m && m.startLineNumber === pos.lineNumber)
          .map((m: any) => ({ line: m.startLineNumber, source: String(m.owner ?? m.source ?? "problem"), message: String(m.message ?? "") }))
          .slice(0, 20);
        const text = formatDiagnosticsPure(f || "untitled", pos.lineNumber, mine);
        if (!text) { toast(ctx, `Line ${pos.lineNumber} is clean — nothing to copy`, "info"); return; }
        const done = () => toast(ctx, `Copied ${mine.length} problem${mine.length === 1 ? "" : "s"} for line ${pos.lineNumber}`, "success");
        try {
          const p = (navigator as any)?.clipboard?.writeText?.(text);
          if (p?.then) p.then(done).catch(() => toast(ctx, text, "info"));
          else done();
        } catch { toast(ctx, text, "info"); }
      } catch { /* ignore */ }
    },
  });
}
