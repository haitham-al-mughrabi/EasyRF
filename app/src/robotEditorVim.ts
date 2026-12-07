// Minimal Vim mode (no external dep): normal/insert, h/j/k/l, w/b, x/dd/yy/p, i/a/o, u, G/gg, counts.
// Toggle via settings.editor.vimMode. Defensive: Esc always returns to normal.
export type VimMode = "insert" | "normal";

type VimState = { mode: VimMode; lastKey: string; count: string; buffer: string };

const stateMap = new WeakMap<any, VimState>();

function stFor(ed: any): VimState {
  let s = stateMap.get(ed);
  if (!s) {
    s = { mode: "insert", lastKey: "", count: "", buffer: "" };
    stateMap.set(ed, s);
  }
  return s;
}

export function isVimEnabled(settings: any): boolean {
  try {
    return settings?.editor?.vimMode === true;
  } catch {
    return false;
  }
}

export function setVimMode(ed: any, mode: VimMode) {
  try {
    stFor(ed).mode = mode;
    (ed as any).__vimMode = mode;
    updateCursor(ed, mode);
  } catch { /* ignore */ }
}

function updateCursor(ed: any, mode: VimMode) {
  try {
    ed.updateOptions?.({ cursorStyle: mode === "normal" ? "block" : "line" });
  } catch { /* ignore */ }
}

function move(ed: any, dl: number, dc: number) {
  try {
    const p = ed.getPosition?.();
    const model = ed.getModel?.();
    if (!p || !model) return;
    const maxLine = model.getLineCount?.() ?? 1;
    const nl = Math.min(maxLine, Math.max(1, p.lineNumber + dl));
    const maxCol = model.getLineMaxColumn?.(nl) ?? 1;
    ed.setPosition?.({ lineNumber: nl, column: Math.min(maxCol, Math.max(1, p.column + dc)) });
    ed.revealPositionInCenterIfOutsideViewport?.(ed.getPosition?.());
  } catch { /* ignore */ }
}

function wordForward(ed: any) {
  try {
    const p = ed.getPosition?.();
    const model = ed.getModel?.();
    if (!p || !model) return;
    const line: string = model.getLineContent?.(p.lineNumber) ?? "";
    const rest = line.slice(p.column - 1);
    const m = rest.match(/^\w*\W*\w/);
    if (m) ed.setPosition?.({ lineNumber: p.lineNumber, column: Math.min(line.length + 1, p.column + m[0].length) });
    else if (p.lineNumber < (model.getLineCount?.() ?? 1)) ed.setPosition?.({ lineNumber: p.lineNumber + 1, column: 1 });
  } catch { /* ignore */ }
}

function wordBack(ed: any) {
  try {
    const p = ed.getPosition?.();
    const model = ed.getModel?.();
    if (!p || !model) return;
    const line: string = model.getLineContent?.(p.lineNumber) ?? "";
    const before = line.slice(0, p.column - 1);
    const m = before.match(/(\w+|\W+)$/);
    void m;
    const m2 = before.match(/\w+\W*$/);
    if (m2) ed.setPosition?.({ lineNumber: p.lineNumber, column: Math.max(1, p.column - m2[0].length) });
    else if (p.lineNumber > 1) {
      const prev: string = model.getLineContent?.(p.lineNumber - 1) ?? "";
      ed.setPosition?.({ lineNumber: p.lineNumber - 1, column: prev.length + 1 });
    }
  } catch { /* ignore */ }
}

export function attachVimHandler(ed: any, mon: any, settingsRef: any) {
  try {
    if ((ed as any).__vimAttached) return;
    (ed as any).__vimAttached = true;
    ed.onKeyDown?.((e: any) => {
      try {
        if (!isVimEnabled(settingsRef?.current)) return;
        const s = stFor(ed);
        // Esc always → normal, but only swallow it on transition.
        // In normal mode let Monaco close suggest/hover widgets.
        if (e.keyCode === mon.KeyCode.Escape) {
          if (s.mode !== "normal") {
            s.mode = "normal";
            s.count = "";
            updateCursor(ed, "normal");
            e.preventDefault?.();
            e.stopPropagation?.();
          }
          return;
        }
        if (s.mode === "insert") {
          // `jk` quick escape when enabled? Keep simple: only Esc.
          return;
        }
        // Normal mode: intercept single keys.
        const key = e.browserEvent?.key ?? "";
        if (!key || key.length !== 1) {
          // Allow Enter/arrows etc through.
          if ([mon.KeyCode.UpArrow, mon.KeyCode.DownArrow, mon.KeyCode.LeftArrow, mon.KeyCode.RightArrow, mon.KeyCode.Enter].includes(e.keyCode)) return;
          return;
        }
        const count = s.count ? parseInt(s.count, 10) : 1;
        const repeat = (fn: () => void) => {
          for (let i = 0; i < Math.min(count, 50); i++) fn();
          s.count = "";
        };
        if (/[0-9]/.test(key) && (s.count || key !== "0")) {
          s.count += key;
          e.preventDefault?.();
          e.stopPropagation?.();
          return;
        }
        const model = ed.getModel?.();
        const pos = ed.getPosition?.();
        if (!model || !pos) return;
        const HANDLED = new Set(["h", "l", "j", "k", "w", "b", "0", "$", "i", "a", "o", "x", "d", "y", "p", "u", "G", "g"]);
        if (!HANDLED.has(key) && !/[0-9]/.test(key)) return; // let Monaco handle it (e.g. : / v)
        switch (key) {
          case "h": repeat(() => move(ed, 0, -1)); break;
          case "l": repeat(() => move(ed, 0, 1)); break;
          case "j": repeat(() => move(ed, 1, 0)); break;
          case "k": repeat(() => move(ed, -1, 0)); break;
          case "w": repeat(() => wordForward(ed)); break;
          case "b": repeat(() => wordBack(ed)); break;
          case "0": ed.setPosition?.({ lineNumber: pos.lineNumber, column: 1 }); break;
          case "$": {
            const line: string = model.getLineContent?.(pos.lineNumber) ?? "";
            ed.setPosition?.({ lineNumber: pos.lineNumber, column: line.length + 1 });
            break;
          }
          case "i": s.mode = "insert"; updateCursor(ed, "insert"); break;
          case "a": {
            s.mode = "insert"; updateCursor(ed, "insert");
            ed.setPosition?.({ lineNumber: pos.lineNumber, column: Math.min((model.getLineMaxColumn?.(pos.lineNumber) ?? 1), pos.column + 1) });
            break;
          }
          case "o": {
            s.mode = "insert"; updateCursor(ed, "insert");
            ed.trigger?.("vim", "type", { text: "\n" });
            break;
          }
          case "x": {
            const line: string = model.getLineContent?.(pos.lineNumber) ?? "";
            if (pos.column <= line.length) {
              ed.executeEdits?.("vim.x", [{ range: new mon.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column + 1), text: "" }]);
            }
            break;
          }
          case "d": {
            if (s.lastKey === "d") {
              ed.executeEdits?.("vim.dd", [{ range: new mon.Range(pos.lineNumber, 1, pos.lineNumber + 1, 1), text: "" }]);
              try { (ed as any).__vimYank = model.getLineContent?.(pos.lineNumber) ?? ""; } catch { /* ignore */ }
              s.lastKey = "";
            } else s.lastKey = "d";
            break;
          }
          case "y": {
            if (s.lastKey === "y") {
              try { (ed as any).__vimYank = model.getLineContent?.(pos.lineNumber) ?? ""; } catch { /* ignore */ }
              s.lastKey = "";
            } else s.lastKey = "y";
            break;
          }
          case "p": {
            const yank = (ed as any).__vimYank ?? "";
            if (yank) ed.executeEdits?.("vim.p", [{ range: new mon.Range(pos.lineNumber + 1, 1, pos.lineNumber + 1, 1), text: `${yank}\n` }]);
            break;
          }
          case "u": ed.trigger?.("vim", "undo", null); break;
          case "G": {
            const n = s.count ? parseInt(s.count, 10) : (model.getLineCount?.() ?? 1);
            ed.setPosition?.({ lineNumber: Math.min(n, model.getLineCount?.() ?? 1), column: 1 });
            ed.revealLineInCenter?.(Math.min(n, model.getLineCount?.() ?? 1));
            s.count = "";
            break;
          }
          case "g": {
            if (s.lastKey === "g") {
              ed.setPosition?.({ lineNumber: 1, column: 1 });
              s.lastKey = "";
            } else s.lastKey = "g";
            break;
          }
          default: s.lastKey = key; return; // not handled — don't swallow
        }
        if (key !== "d" && key !== "y" && key !== "g") {
          // keep lastKey for doubles only briefly
          if (!["d", "y", "g"].includes(key)) s.lastKey = key === s.lastKey ? "" : s.lastKey;
        }
        e.preventDefault?.();
        e.stopPropagation?.();
      } catch { /* ignore */ }
    });
  } catch { /* ignore */ }
}
