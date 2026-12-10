// Panel → editor drops: land exactly where the drop cursor shows, keep the
// editor's indentation (tabs included), and never let held keys mutate the
// buffer mid-drag.
//
// Flow: a draggable panel row calls beginPanelDrag(text) on dragstart. While
// the pointer is over an editor, the editor shows a full-row landing
// indicator (no clipping games — a plain whole-line decoration). On drop the
// editor inserts at the indicated line and consumePanelDrop() tells the row
// to skip its legacy end-of-file fallback (which still runs when the user
// drops anywhere else, so a drop is never lost).

let pending: { text: string; at: number } | null = null;
let keyGuard: ((e: KeyboardEvent) => void) | null = null;

function suppressKeys(e: KeyboardEvent) {
  // Escape must keep working — it natively cancels the drag.
  if (e.key === "Escape") return;
  try {
    e.preventDefault();
  } catch { /* ignore */ }
  try {
    e.stopPropagation();
  } catch { /* ignore */ }
}

export function beginPanelDrag(text: string) {
  pending = { text, at: Date.now() };
  if (!keyGuard && typeof window !== "undefined" && window.addEventListener) {
    keyGuard = suppressKeys;
    window.addEventListener("keydown", keyGuard, true);
    window.addEventListener("keypress", keyGuard, true);
  }
}

export function endPanelDrag() {
  pending = null;
  if (keyGuard && typeof window !== "undefined" && window.removeEventListener) {
    try {
      window.removeEventListener("keydown", keyGuard, true);
      window.removeEventListener("keypress", keyGuard, true);
    } catch { /* ignore */ }
    keyGuard = null;
  }
}

function peekPending(maxAgeMs = 30000): string | null {
  if (!pending) return null;
  if (Date.now() - pending.at > maxAgeMs) {
    endPanelDrag();
    return null;
  }
  return pending.text;
}

/** True when the editor already inserted this payload (row skips its fallback). */
export function consumePanelDrop(text: string): boolean {
  const p = peekPending(10000);
  if (p !== null && p === text) {
    endPanelDrag();
    return true;
  }
  return false;
}

/** Exact leading whitespace (tabs preserved) — mirrored onto dropped lines. */
export function leadingWhitespace(s: string): string {
  const m = /^[ \t]*/.exec(s ?? "");
  return m ? m[0] : "";
}

const VAR_REF_RE = /^[$@&%]\{[^{}]*\}$/;

/**
 * Indent for a block payload landing on `targetLine` (1-based).
 * Non-blank target → mirror that line (sibling level). Blank target →
 * nearest non-blank neighbor above first, then below (tabs included).
 * Empty file → "" (matches the legacy end-of-file append).
 */
export function dropIndentFor(
  getLine: (n: number) => string,
  lineCount: number,
  targetLine: number,
): string {
  const line = Math.max(1, Math.min(targetLine, Math.max(1, lineCount)));
  const cur = getLine(line) ?? "";
  if (cur !== "" && !/^\s*$/.test(cur)) return leadingWhitespace(cur);
  for (let ln = line - 1; ln >= 1; ln--) {
    const t = getLine(ln) ?? "";
    if (t !== "" && !/^\s*$/.test(t)) return leadingWhitespace(t);
  }
  for (let ln = line + 1; ln <= lineCount; ln++) {
    const t = getLine(ln) ?? "";
    if (t !== "" && !/^\s*$/.test(t)) return leadingWhitespace(t);
  }
  return "";
}

export type DropRange = {
  startLineNumber: number;
  startColumn: number;
  endLineNumber: number;
  endColumn: number;
};

/**
 * Build the model edit(s) for a panel drop. Single `${var}`/`@{var}`… refs
 * dropped onto a non-blank line go inline at the exact cursor; everything
 * else lands as new line(s): blank target rows are filled, other rows get a
 * new sibling row below (same indent — a dropped call never nests under the
 * line above it). Multi-line payloads keep their own relative indentation.
 */
export function buildPanelDropInsert(
  getLine: (n: number) => string,
  getMaxColumn: (n: number) => number,
  lineCount: number,
  targetLine: number,
  targetColumn: number,
  payload: string,
): { edits: { range: DropRange; text: string }[]; cursor: { lineNumber: number; column: number } } {
  const text = String(payload ?? "");
  const trimmed = text.trim();
  const line = Math.max(1, Math.min(targetLine, Math.max(1, lineCount)));
  const lineText = getLine(line) ?? "";
  const isBlankTarget = lineText === "" || /^\s*$/.test(lineText);
  const rawLines = text.split("\n");
  if (rawLines.length && rawLines[rawLines.length - 1] === "") rawLines.pop();
  const lines = rawLines.length ? rawLines : [""];
  // Inline variable reference onto a non-blank row.
  if (lines.length === 1 && !isBlankTarget && VAR_REF_RE.test(trimmed)) {
    const col = Math.max(1, Math.min(targetColumn, getMaxColumn(line)));
    return {
      edits: [{ range: { startLineNumber: line, startColumn: col, endLineNumber: line, endColumn: col }, text: trimmed }],
      cursor: { lineNumber: line, column: col + trimmed.length },
    };
  }
  const indent = dropIndentFor(getLine, lineCount, line);
  const block = lines.map((l) => {
    if (l === "") return "";
    if (/^[ \t]/.test(l)) return l;
    return indent + l;
  });
  if (isBlankTarget) {
    const maxCol = getMaxColumn(line);
    const joined = block.join("\n");
    const last = block[block.length - 1];
    return {
      edits: [{ range: { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: maxCol }, text: joined }],
      cursor: { lineNumber: line + block.length - 1, column: last.length + 1 },
    };
  }
  const maxCol = getMaxColumn(line);
  const joined = block.join("\n");
  const last = block[block.length - 1];
  return {
    edits: [{ range: { startLineNumber: line, startColumn: maxCol, endLineNumber: line, endColumn: maxCol }, text: `\n${joined}` }],
    cursor: { lineNumber: line + block.length, column: last.length + 1 },
  };
}

/**
 * Attach precise panel-drop handling to an editor's wrapper element (capture
 * phase, so Monaco's native drop never double-inserts). The wrapper outlives
 * per-file editor remounts, so the live editor is resolved per event.
 */
export function attachPanelDropTarget(wrap: HTMLElement | null, getEditor: () => any) {
  try {
    if (!wrap || (wrap as any).__easyrfPanelDrop) return;
    (wrap as any).__easyrfPanelDrop = true;
    let decoIds: string[] = [];
    let shownLine = -1;
    const clearDeco = () => {
      shownLine = -1;
      try {
        const ed = getEditor?.();
        if (ed && decoIds.length) decoIds = ed.deltaDecorations(decoIds, []) ?? [];
      } catch { /* ignore */ }
    };
    const showAt = (lineNumber: number) => {
      if (lineNumber === shownLine) return;
      shownLine = lineNumber;
      try {
        const ed = getEditor?.();
        if (!ed) return;
        decoIds = ed.deltaDecorations(decoIds, [
          {
            range: { startLineNumber: lineNumber, startColumn: 1, endLineNumber: lineNumber, endColumn: 1 },
            options: { isWholeLine: true, className: "easyrf-drop-line" },
          },
        ]) ?? [];
      } catch { /* ignore */ }
    };
    wrap.addEventListener(
      "dragover",
      (e: DragEvent) => {
        if (peekPending() === null) return; // foreign payload → native behavior
        try {
          e.preventDefault();
          e.stopPropagation();
          if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
          const ed = getEditor?.();
          const t = ed?.getTargetAtClientPoint?.((e as any).clientX, (e as any).clientY);
          const pos = t?.position;
          if (pos && pos.lineNumber >= 1) showAt(pos.lineNumber);
        } catch { /* ignore */ }
      },
      true,
    );
    wrap.addEventListener("dragleave", (e: DragEvent) => {
      try {
        if (e.relatedTarget && wrap.contains(e.relatedTarget as Node)) return;
      } catch { /* ignore */ }
      clearDeco();
    });
    wrap.addEventListener(
      "drop",
      (e: DragEvent) => {
        const payload = peekPending();
        if (payload === null) return; // foreign payload → native behavior
        try {
          e.preventDefault();
          e.stopPropagation();
        } catch { /* ignore */ }
        clearDeco();
        try {
          const ed = getEditor?.();
          const model = ed?.getModel?.();
          if (!ed || !model) return;
          const t = ed.getTargetAtClientPoint?.((e as any).clientX, (e as any).clientY);
          const pos = t?.position;
          if (!pos || pos.lineNumber < 1) return;
          const lineCount: number = model.getLineCount?.() ?? 1;
          const line = Math.max(1, Math.min(pos.lineNumber, lineCount));
          const { edits, cursor } = buildPanelDropInsert(
            (n) => {
              try {
                return model.getLineContent(n) ?? "";
              } catch {
                return "";
              }
            },
            (n) => {
              try {
                return model.getLineMaxColumn(n) ?? 1;
              } catch {
                return 1;
              }
            },
            lineCount,
            line,
            pos.column ?? 1,
            payload,
          );
          ed.executeEdits("easyrf.panel-drop", edits);
          try {
            ed.setPosition(cursor);
          } catch { /* ignore */ }
          try {
            ed.revealLineInCenterIfOutsideViewport?.(cursor.lineNumber);
          } catch { /* ignore */ }
          try {
            ed.focus?.();
          } catch { /* ignore */ }
          consumePanelDrop(payload);
        } catch { /* ignore */ }
      },
      true,
    );
  } catch { /* ignore */ }
}
