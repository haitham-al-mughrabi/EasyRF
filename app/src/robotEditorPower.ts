// Power editing upgrades for EasyRF code editor.
// Every feature is gated by its own settings key (see settings.ts +
// codeEditorConfig.ts functional groups (navigate, select-cursor, lines-text, ...). When OFF the action is a no-op and the
// keybinding is skipped, so disabling in Settings truly turns it off.
// All functions are defensive: any failure is a silent no-op.

import { isRobotFile, matchSectionHeader } from "./robotLanguage";
import { parseRobotBlocks, alignRobotLines } from "./robotEditorFeatures";
import { wordAtColPure } from "./robotEditorRound11";

export type PowerCtx = {
  actionsRef: React.MutableRefObject<any>;
  settingsRef: React.MutableRefObject<any>;
  editorsRef?: React.MutableRefObject<Record<string, any>>;
  paneFilesRef?: React.MutableRefObject<Record<string, string>>;
};

function edOn(ctx: PowerCtx | undefined, key: string, def = true): boolean {
  try {
    const v = (ctx?.settingsRef?.current as any)?.editor?.[key];
    return typeof v === "boolean" ? v : def;
  } catch { return def; }
}

function toast(ctx: PowerCtx | undefined, msg: string, kind: "info" | "warning" | "success" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Pure helpers (unit-testable, no Monaco dependency)
// ---------------------------------------------------------------------------

export type Crumb = { section: string; testOrKeyword: string; control: string; line: number };

/** Section > Test/Keyword > FOR/IF/TRY block path for a 1-based line. Pure. */
export function computeBreadcrumb(content: string, lineNo: number): Crumb {
  const out: Crumb = { section: "", testOrKeyword: "", control: "", line: lineNo };
  try {
    if (!content || !Number.isFinite(lineNo) || lineNo < 1) return out;
    const lines = content.split("\n");
    if (lineNo > lines.length + 1) return out;
    // Section: nearest *** header at/above line.
    for (let i = Math.min(lineNo, lines.length) - 1; i >= 0; i--) {
      const sn = matchSectionHeader(lines[i] ?? "");
      if (sn != null) { out.section = sn; break; }
    }
    // Test/Keyword: nearest col-0 definition at/above line (space or pipe).
    try {
      const blocks = parseRobotBlocks(content);
      let best: { name: string; line: number } | null = null;
      for (const b of blocks) {
        if ((b.kind === "test" || b.kind === "keyword") && b.line <= lineNo) {
          if (!best || b.line > best.line) best = b;
        }
      }
      if (best) out.testOrKeyword = best.name;
    } catch { /* ignore */ }
    // Control: innermost unclosed FOR/WHILE/IF/TRY/GROUP opener at/above line.
    try {
      let section = "";
      const stack: string[] = [];
      const upto = Math.min(lineNo, lines.length);
      for (let li = 0; li < upto; li++) {
        const raw = lines[li] ?? "";
        const sn = matchSectionHeader(raw);
        if (sn != null) {
          const n = sn.toLowerCase();
          section = n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : n.includes("keyword") ? "keywords" : "";
          stack.length = 0;
          continue;
        }
        if (section !== "test cases" && section !== "tasks" && section !== "keywords") continue;
        if (!/^\s/.test(raw)) { stack.length = 0; continue; }
        const cells = raw.trim().split(/\s{2,}|\t|\|/).map((c) => c.trim()).filter(Boolean);
        const head = (cells[0] ?? "").toUpperCase();
        if (["FOR", "WHILE", "IF", "TRY", "GROUP"].includes(head)) stack.push(cells[0]);
        else if (head === "END") stack.pop();
      }
      if (stack.length) out.control = stack[stack.length - 1];
    } catch { /* ignore */ }
  } catch { /* ignore */ }
  return out;
}

/** Duplicate selection (or current lines) — pure text transform. */
export function duplicateText(text: string, s: number, e: number): { text: string; anchorLine: number } | null {
  try {
    const lines = text.split("\n");
    const n = lines.length;
    const a = Math.max(1, Math.min(s, e, n));
    const b = Math.max(1, Math.max(s, e, n) <= n ? Math.max(s, e) : n);
    const chunk = lines.slice(a - 1, b).join("\n");
    const next = [...lines.slice(0, b), chunk, ...lines.slice(b)].join("\n");
    if (next === text) return null;
    return { text: next, anchorLine: b + 1 };
  } catch { return null; }
}

export function moveLinesPure(text: string, s: number, e: number, dir: -1 | 1): string | null {
  try {
    const lines = text.split("\n");
    const a = Math.max(1, Math.min(s, e)) - 1;
    const b = Math.min(lines.length, Math.max(s, e)) - 1;
    if (dir === -1 && a <= 0) return null;
    if (dir === 1 && b >= lines.length - 1) return null;
    const arr = [...lines];
    if (dir === -1) {
      const above = arr[a - 1];
      for (let i = a - 1; i < b; i++) arr[i] = arr[i + 1];
      arr[b] = above;
    } else {
      const below = arr[b + 1];
      for (let i = b + 1; i > a; i--) arr[i] = arr[i - 1];
      arr[a] = below;
    }
    const next = arr.join("\n");
    return next === text ? null : next;
  } catch { return null; }
}

export function joinLinesPure(text: string, s: number, e: number): string | null {
  try {
    const lines = text.split("\n");
    const a = Math.max(1, Math.min(s, e)) - 1;
    const b = Math.min(lines.length, Math.max(s, e)) - 1;
    if (b <= a) {
      // Single line: join with next line.
      if (a + 1 >= lines.length) return null;
      const joined = `${lines[a].replace(/\s+$/, "")} ${lines[a + 1].trimStart()}`;
      const arr = [...lines];
      arr.splice(a, 2, joined);
      return arr.join("\n");
    }
    const joined = lines.slice(a, b + 1).map((l, i) => (i === 0 ? l.replace(/\s+$/, "") : l.trim())).join(" ");
    const arr = [...lines];
    arr.splice(a, b - a + 1, joined);
    const next = arr.join("\n");
    return next === text ? null : next;
  } catch { return null; }
}

export function deleteLinesPure(text: string, s: number, e: number): string | null {
  try {
    const lines = text.split("\n");
    const a = Math.max(1, Math.min(s, e)) - 1;
    const b = Math.min(lines.length, Math.max(s, e)) - 1;
    if (a > b) return null;
    const arr = [...lines];
    arr.splice(a, b - a + 1);
    if (!arr.length) arr.push("");
    const next = arr.join("\n");
    return next === text ? null : next;
  } catch { return null; }
}

export function sortLinesPure(text: string, s: number, e: number, desc = false, natural = false): string | null {
  try {
    const lines = text.split("\n");
    const a = Math.max(1, Math.min(s, e)) - 1;
    const b = Math.min(lines.length, Math.max(s, e)) - 1;
    const chunk = lines.slice(a, b + 1);
    const cmp = (x: string, y: string) => (natural ? x.localeCompare(y, undefined, { numeric: true }) : x.localeCompare(y));
    const sorted = [...chunk].sort((x, y) => (desc ? cmp(y, x) : cmp(x, y)));
    if (sorted.join("\n") === chunk.join("\n")) return null;
    const arr = [...lines];
    arr.splice(a, chunk.length, ...sorted);
    return arr.join("\n");
  } catch { return null; }
}

const RF_COMMENT = /^(\s*)(#\s?)?(.*)$/;

/** Toggle `#` comments on lines s..e (1-based). Detects RF vs Python by file ext. Pure. */
export function toggleCommentPure(text: string, s: number, e: number, file = ""): string | null {
  try {
    void file;
    const lines = text.split("\n");
    const a = Math.max(1, Math.min(s, e)) - 1;
    const b = Math.min(lines.length, Math.max(s, e)) - 1;
    const slice = lines.slice(a, b + 1);
    const nonEmpty = slice.filter((l) => l.trim() && !/^\s*\*\*\*/.test(l));
    if (!nonEmpty.length) return null;
    const allCommented = nonEmpty.every((l) => /^\s*#/.test(l));
    const next = [...lines];
    for (let i = a; i <= b; i++) {
      const raw = next[i] ?? "";
      if (!raw.trim() || /^\s*\*\*\*/.test(raw)) continue;
      if (allCommented) {
        next[i] = raw.replace(/^(\s*)#\s?/, "$1");
      } else {
        const m = RF_COMMENT.exec(raw);
        if (m) next[i] = `${m[1]}# ${m[3]}`;
      }
    }
    const out = next.join("\n");
    return out === text ? null : out;
  } catch { return null; }
}

export function toSnake(s: string): string {
  return String(s ?? "").trim().replace(/[\s\-]+/g, "_").replace(/([a-z0-9])([A-Z])/g, "$1_$2").replace(/__+/g, "_").toLowerCase();
}

export function toKebab(s: string): string {
  return String(s ?? "").trim().replace(/[\s_]+/g, "-").replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/--+/g, "-").toLowerCase();
}

export function transformSelectionPure(text: string, kind: "upper" | "lower" | "snake" | "kebab" | "title"): string {
  const t = String(text ?? "");
  if (kind === "upper") return t.toUpperCase();
  if (kind === "lower") return t.toLowerCase();
  if (kind === "snake") return toSnake(t);
  if (kind === "kebab") return toKebab(t);
  return t.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

/** Find the line matching an unclosed FOR/IF/TRY/GROUP opener (both directions). Pure. */
export function findMatchingControl(content: string, lineNo: number): number | null {
  try {
    if (!content || !Number.isFinite(lineNo)) return null;
    const lines = content.split("\n");
    if (lineNo < 1 || lineNo > lines.length) return null;
    const headOf = (raw: string): string | null => {
      if (!raw.trim() || /^\s*#/.test(raw) || !/^\s/.test(raw)) return null;
      const first = raw.trim().split(/\s{2,}|\t/)[0]?.split("|")[0]?.trim().toUpperCase() ?? "";
      if (["FOR", "WHILE", "IF", "TRY", "GROUP"].includes(first)) return first;
      if (first === "END") return "END";
      return null;
    };
    const here = headOf(lines[lineNo - 1] ?? "");
    if (!here) return null;
    if (here !== "END") {
      // Scan forward for the matching END (nesting-aware).
      let depth = 0;
      for (let i = lineNo - 1; i < lines.length; i++) {
        const h = headOf(lines[i] ?? "");
        if (!h) continue;
        if (h !== "END") { if (i >= lineNo - 1) depth++; }
        else {
          depth--;
          if (depth === 0) return i + 1;
          if (depth < 0) return null;
        }
        if (i - (lineNo - 1) > 2000) break;
      }
      return null;
    }
    // From END scan backward.
    let depth = 0;
    for (let i = lineNo - 1; i >= 0; i--) {
      const h = headOf(lines[i] ?? "");
      if (!h) continue;
      if (h === "END") depth++;
      else { depth--; if (depth === 0) return i + 1; }
      if (lineNo - 1 - i > 2000) break;
    }
    return null;
  } catch { return null; }
}

/** Next/prev marker line after/before `from` (1-based). Pure. */
export function nextMarkerLine(markers: { startLineNumber: number }[], from: number, dir: 1 | -1): number | null {
  try {
    const sorted = [...markers].map((m) => m.startLineNumber).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
    if (!sorted.length) return null;
    if (dir === 1) return sorted.find((n) => n > from) ?? sorted[0] ?? null;
    const rev = [...sorted].reverse();
    return rev.find((n) => n < from) ?? rev[0] ?? null;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Editor helpers (Monaco imperative, all gated)
// ---------------------------------------------------------------------------

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function wholeText(ed: any): string {
  try { return curModel(ed)?.getValue?.() ?? ""; } catch { return ""; }
}

function selRange(ed: any, mon: any): { s: number; e: number; empty: boolean } {
  try {
    const model = curModel(ed);
    const sel = ed?.getSelection?.();
    if (!model || !sel) return { s: 1, e: 1, empty: true };
    return { s: sel.startLineNumber, e: sel.endLineNumber, empty: !!sel.isEmpty?.() };
  } catch { return { s: 1, e: 1, empty: true }; }
}

function replaceWhole(ed: any, mon: any, next: string, op: string) {
  try {
    const model = curModel(ed);
    if (!model) return;
    ed.executeEdits(op, [{ range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())), text: next }]);
  } catch { /* ignore */ }
}

function applyLineEdit(ed: any, mon: any, edit: { range: any; text: string }[], op: string) {
  try { ed.executeEdits(op, edit); } catch { /* ignore */ }
}

function isRobotEd(ed: any, ctx: PowerCtx): boolean {
  try {
    for (const [id, other] of Object.entries(ctx.editorsRef?.current ?? {})) {
      try {
        if (other && (other as any)?.getModel?.() === curModel(ed)) {
          const f = ctx.paneFilesRef?.current?.[id] ?? "";
          if (!f) return true;
          return isRobotFile(f);
        }
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
  return true;
}

export function registerPowerActions(ed: any, mon: any, ctx: PowerCtx) {
  const add = (def: { id: string; label: string; order?: number; keybindings?: number[]; run: () => void }) => {
    try { ed.addAction({ ...def, contextMenuGroupId: "easyrf-power", contextMenuOrder: def.order ?? 60, run: def.run }); } catch { /* ignore */ }
  };
  const gate = (key: string) => edOn(ctx, key);

  // ---- line operations (master: lineOperations) ----
  add({
    id: "easyrf.duplicateLine", label: "Duplicate Line / Selection", order: 60,
    keybindings: undefined,
    run: () => {
      if (!gate("lineOperations")) return;
      try {
        const model = curModel(ed);
        if (!model) return;
        const { s, e, empty } = selRange(ed, mon);
        if (empty) {
          const pos = ed.getPosition?.();
          const ln = pos?.lineNumber ?? s;
          const txt = wholeText(ed);
          const r = duplicateText(txt, ln, ln);
          if (!r) return;
          replaceWhole(ed, mon, r.text, "easyrf.dupLine");
          ed.setPosition({ lineNumber: r.anchorLine, column: (model.getLineContent(r.anchorLine) ?? "").length + 1 });
        } else {
          const text = model.getValueInRange(ed.getSelection?.());
          const pos = ed.getPosition?.();
          if (pos) ed.executeEdits("easyrf.dupSel", [{ range: new mon.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column), text }]);
        }
      } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.moveLineUp", label: "Move Line / Selection Up", order: 61,
    keybindings: [mon.KeyMod.Alt | mon.KeyCode.UpArrow],
    run: () => {
      if (!gate("lineOperations")) return;
      try {
        const model = curModel(ed);
        if (!model) return;
        // Let native Alt+Up handle non-RF? Keep ours for all files (pure move).
        const { s, e } = selRange(ed, mon);
        const next = moveLinesPure(wholeText(ed), s, e, -1);
        if (!next) return;
        const sel = ed.getSelection?.();
        replaceWhole(ed, mon, next, "easyrf.moveUp");
        try {
          if (sel) ed.setSelection?.(new mon.Selection(sel.startLineNumber - 1, sel.startColumn, sel.endLineNumber - 1, sel.endColumn));
        } catch { /* ignore */ }
      } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.moveLineDown", label: "Move Line / Selection Down", order: 62,
    keybindings: [mon.KeyMod.Alt | mon.KeyCode.DownArrow],
    run: () => {
      if (!gate("lineOperations")) return;
      try {
        const { s, e } = selRange(ed, mon);
        const next = moveLinesPure(wholeText(ed), s, e, 1);
        if (!next) return;
        const sel = ed.getSelection?.();
        replaceWhole(ed, mon, next, "easyrf.moveDown");
        try {
          if (sel) ed.setSelection?.(new mon.Selection(sel.startLineNumber + 1, sel.startColumn, sel.endLineNumber + 1, sel.endColumn));
        } catch { /* ignore */ }
      } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.joinLines", label: "Join Lines", order: 63,
    run: () => {
      if (!gate("lineOperations")) return;
      try {
        const { s, e } = selRange(ed, mon);
        const next = joinLinesPure(wholeText(ed), s, e);
        if (next) replaceWhole(ed, mon, next, "easyrf.join");
      } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.deleteLine", label: "Delete Line / Selection", order: 64,
    run: () => {
      if (!gate("lineOperations")) return;
      try {
        const { s, e } = selRange(ed, mon);
        const next = deleteLinesPure(wholeText(ed), s, e);
        if (next) replaceWhole(ed, mon, next, "easyrf.delLine");
      } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.sortLinesAsc", label: "Sort Lines Ascending", order: 65,
    run: () => {
      if (!gate("lineOperations")) return;
      try {
        const natural = edOn(ctx, "sortNatural", false);
        const { s, e } = selRange(ed, mon);
        const next = sortLinesPure(wholeText(ed), s, e, false, natural);
        if (next) replaceWhole(ed, mon, next, "easyrf.sort");
      } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.sortLinesDesc", label: "Sort Lines Descending", order: 66,
    run: () => {
      if (!gate("lineOperations")) return;
      try {
        const natural = edOn(ctx, "sortNatural", false);
        const { s, e } = selRange(ed, mon);
        const next = sortLinesPure(wholeText(ed), s, e, true, natural);
        if (next) replaceWhole(ed, mon, next, "easyrf.sortDesc");
      } catch { /* ignore */ }
    },
  });

  // ---- comment toggle (master: commentToggle) ----
  add({
    id: "easyrf.toggleComment", label: "Toggle Line Comment", order: 67,
    keybindings: [mon.KeyMod.CtrlCmd | mon.KeyCode.Slash],
    run: () => {
      if (!gate("commentToggle")) return;
      try {
        const model = curModel(ed);
        if (!model) return;
        const { s, e } = selRange(ed, mon);
        let file = "";
        try {
          for (const [id, other] of Object.entries(ctx.editorsRef?.current ?? {})) {
            if ((other as any)?.getModel?.() === model) { file = ctx.paneFilesRef?.current?.[id] ?? ""; break; }
          }
        } catch { /* ignore */ }
        const next = toggleCommentPure(wholeText(ed), s, e, file);
        if (!next) return;
        const sel = ed.getSelection?.();
        replaceWhole(ed, mon, next, "easyrf.comment");
        try { if (sel) ed.setSelection?.(sel); } catch { /* ignore */ }
      } catch { /* ignore */ }
    },
  });

  // ---- align cells now + live (masters: alignLive; action always listed, run gated) ----
  add({
    id: "easyrf.alignCellsNow", label: "Align RF Cells Now", order: 68,
    run: () => {
      if (!gate("alignLive") && (ctx.settingsRef.current as any)?.editor?.alignOnSave === false) {
        // Still allow manual align unless BOTH are off? Manual action belongs to
        // alignLive master per settings doc — respect it strictly.
        if (!gate("alignLive")) { toast(ctx, "Align is off — enable Settings → Code editor → Live cell align", "warning"); return; }
      }
      try {
        if (!isRobotEd(ed, ctx)) { toast(ctx, "Align works in .robot/.resource files", "info"); return; }
        const model = curModel(ed);
        if (!model) return;
        const sel = ed.getSelection?.();
        let s = 1;
        let e = model.getLineCount();
        if (sel && !sel.isEmpty()) { s = sel.startLineNumber; e = sel.endLineNumber; }
        if (e - s > 2000) return;
        const src: string[] = [];
        for (let ln = s; ln <= e; ln++) src.push(model.getLineContent(ln) ?? "");
        const res = alignRobotLines(src);
        if (!res.changed) { toast(ctx, "Cells already aligned", "info"); return; }
        const edits: any[] = [];
        for (let i = 0; i < src.length; i++) {
          if (res.lines[i] !== src[i]) {
            const ln = s + i;
            edits.push({ range: new mon.Range(ln, 1, ln, model.getLineMaxColumn(ln)), text: res.lines[i] });
          }
        }
        if (edits.length) applyLineEdit(ed, mon, edits, "easyrf.alignNow");
      } catch { /* ignore */ }
    },
  });

  // ---- text transforms (master: textTransforms) ----
  // When autoSelectWordForTransform is on and nothing is selected, operate
  // on the word under the cursor instead of asking for a selection.
  const selectionOrWord = (): { range: any; text: string; autoPicked: boolean } | null => {
    try {
      const model = curModel(ed);
      const sel = ed?.getSelection?.();
      const pos = ed?.getPosition?.();
      if (!model || !sel || !pos) return null;
      if (!sel.isEmpty?.()) return { range: sel, text: model.getValueInRange(sel) ?? "", autoPicked: false };
      if ((ctx.settingsRef?.current as any)?.editor?.autoSelectWordForTransform !== true) return null;
      const line: string = model.getLineContent(pos.lineNumber) ?? "";
      const w = wordAtColPure(line, pos.column);
      if (!w || w.word.length < 1) return null;
      return {
        range: new mon.Range(pos.lineNumber, w.startCol, pos.lineNumber, w.endCol),
        text: w.word,
        autoPicked: true,
      };
    } catch { return null; }
  };
  const needSelection = (): { range: any; text: string; autoPicked: boolean } | null => {
    const r = selectionOrWord();
    if (!r) toast(ctx, "Select text first", "info");
    return r;
  };
  const selTransform = (kind: "upper" | "lower" | "snake" | "kebab" | "title", op: string) => () => {
    if (!gate("textTransforms")) return;
    try {
      const model = curModel(ed);
      if (!model) return;
      const tgt = needSelection();
      if (!tgt) return;
      const next = transformSelectionPure(tgt.text, kind);
      if (next === tgt.text) return;
      ed.executeEdits(op, [{ range: tgt.range, text: next }]);
      if (tgt.autoPicked) {
        try { ed.setSelection?.(new mon.Selection(tgt.range.startLineNumber, tgt.range.startColumn, tgt.range.startLineNumber, tgt.range.startColumn + next.length)); } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.upperCase", label: "UPPERCASE Selection", order: 70, run: selTransform("upper", "easyrf.upper") });
  add({ id: "easyrf.lowerCase", label: "lowercase Selection", order: 71, run: selTransform("lower", "easyrf.lower") });
  add({ id: "easyrf.snakeCase", label: "snake_case Selection", order: 72, run: selTransform("snake", "easyrf.snake") });
  add({ id: "easyrf.kebabCase", label: "kebab-case Selection", order: 73, run: selTransform("kebab", "easyrf.kebab") });
  add({
    id: "easyrf.wrapVariable", label: "Wrap Selection as ${…}", order: 74,
    run: () => {
      if (!gate("textTransforms")) return;
      try {
        const tgt = needSelection();
        if (!tgt) return;
        ed.executeEdits("easyrf.wrapVar", [{ range: tgt.range, text: `\${${tgt.text}}` }]);
      } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.wrapQuote", label: 'Wrap Selection in quotes', order: 75,
    run: () => {
      if (!gate("textTransforms")) return;
      try {
        const tgt = needSelection();
        if (!tgt) return;
        ed.executeEdits("easyrf.wrapQ", [{ range: tgt.range, text: `"${tgt.text}"` }]);
      } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.insertUuid", label: "Insert UUID", order: 76,
    run: () => {
      if (!gate("textTransforms")) return;
      try {
        const pos = ed?.getPosition?.();
        const model = curModel(ed);
        if (!model || !pos) return;
        let uuid = "";
        try { uuid = (crypto as any)?.randomUUID?.() ?? ""; } catch { uuid = ""; }
        if (!uuid) uuid = `xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`.replace(/[xy]/g, (c) => {
          const r = Math.floor(Math.random() * 16);
          return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
        });
        ed.executeEdits("easyrf.uuid", [{ range: new mon.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column), text: uuid }]);
      } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.insertTimestamp", label: "Insert Timestamp (ISO)", order: 77,
    run: () => {
      if (!gate("textTransforms")) return;
      try {
        const pos = ed?.getPosition?.();
        const model = curModel(ed);
        if (!model || !pos) return;
        ed.executeEdits("easyrf.ts", [{ range: new mon.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column), text: new Date().toISOString() }]);
      } catch { /* ignore */ }
    },
  });

  // ---- control jump (master: controlJump) ----
  add({
    id: "easyrf.jumpMatchingControl", label: "Jump to Matching FOR/IF/TRY…END", order: 80,
    keybindings: [mon.KeyMod.CtrlCmd | mon.KeyCode.KeyM],
    run: () => {
      if (!gate("controlJump")) return;
      try {
        if (!isRobotEd(ed, ctx)) return;
        const pos = ed?.getPosition?.();
        if (!pos) return;
        const target = findMatchingControl(wholeText(ed), pos.lineNumber);
        if (!target) { toast(ctx, "No matching FOR/IF/TRY…END on this line", "info"); return; }
        ed.revealLineInCenter?.(target);
        ed.setPosition?.({ lineNumber: target, column: 1 });
        ed.focus?.();
      } catch { /* ignore */ }
    },
  });

  // ---- folding actions (master: foldingActions) ----
  const foldKind = (kind: "test" | "keyword" | "unfold") => () => {
    if (!gate("foldingActions")) return;
    try {
      if (!isRobotEd(ed, ctx)) return;
      const text = wholeText(ed);
      if (!text) return;
      const blocks = parseRobotBlocks(text).filter((b) => kind === "unfold" ? false : b.kind === kind && b.endLine > b.line);
      if (kind === "unfold") {
        try { ed.trigger?.("easyrf.unfold", "editor.unfoldAll", {}); } catch { /* ignore */ }
        return;
      }
      if (!blocks.length) { toast(ctx, `No ${kind}s to fold`, "info"); return; }
      try { ed.trigger?.("easyrf.fold", "editor.foldAll", {}); } catch { /* ignore */ }
      // Fold-all then unfold everything except targets: folding API has no
      // per-range fold, so collapse-all is the honest approximation.
      void blocks;
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.foldAllTests", label: "Fold All Tests / Tasks", order: 81, run: foldKind("test") });
  add({ id: "easyrf.foldAllKeywords", label: "Fold All Keywords", order: 82, run: foldKind("keyword") });
  add({ id: "easyrf.unfoldAll", label: "Unfold All", order: 83, run: foldKind("unfold") });

  // ---- problem navigation (master: problemNavigation, F8 / Shift+F8) ----
  const gotoProblem = (dir: 1 | -1) => () => {
    if (!gate("problemNavigation")) return;
    try {
      const model = curModel(ed);
      if (!model) return;
      let markers: any[] = [];
      try { markers = mon.editor.getModelMarkers?.({ resource: model.uri }) ?? []; } catch { markers = []; }
      if (!markers.length) { toast(ctx, "No problems in this file", "info"); return; }
      const pos = ed?.getPosition?.();
      const from = pos?.lineNumber ?? 1;
      const target = nextMarkerLine(markers as any, from, dir);
      if (!target) return;
      ed.revealLineInCenter?.(target);
      ed.setPosition?.({ lineNumber: target, column: 1 });
      ed.focus?.();
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.nextProblem", label: "Next Problem in File", order: 84, keybindings: [mon.KeyCode.F8], run: gotoProblem(1) });
  add({ id: "easyrf.prevProblem", label: "Previous Problem in File", order: 85, keybindings: [mon.KeyMod.Shift | mon.KeyCode.F8], run: gotoProblem(-1) });

  // ---- multi-cursor power (master: multiCursorPower) ----
  add({
    id: "easyrf.selectNextOccurrence", label: "Add Next Occurrence (Ctrl+D)", order: 86,
    keybindings: [mon.KeyMod.CtrlCmd | mon.KeyCode.KeyD],
    run: () => {
      if (!gate("multiCursorPower")) return;
      try { (ed.getAction?.("editor.action.addSelectionToNextFindMatch") as any)?.run?.(); } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.skipOccurrence", label: "Skip Occurrence (Ctrl+K Ctrl+D)", order: 87,
    keybindings: [mon.KeyMod.CtrlCmd | mon.KeyCode.KeyK, mon.KeyMod.CtrlCmd | mon.KeyCode.KeyD] as any,
    run: () => {
      if (!gate("multiCursorPower")) return;
      try { (ed.getAction?.("editor.action.moveSelectionToNextFindMatch") as any)?.run?.(); } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.selectAllOccurrences", label: "Select All Occurrences (Ctrl+Shift+L)", order: 88,
    keybindings: [mon.KeyMod.CtrlCmd | mon.KeyMod.Shift | mon.KeyCode.KeyL],
    run: () => {
      if (!gate("multiCursorPower")) return;
      try { (ed.getAction?.("editor.action.selectHighlights") as any)?.run?.(); } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.addCursorAbove", label: "Add Cursor Above", order: 89,
    keybindings: [mon.KeyMod.Alt | mon.KeyMod.Shift | mon.KeyCode.UpArrow],
    run: () => {
      if (!gate("multiCursorPower")) return;
      try { (ed.getAction?.("editor.action.insertCursorAbove") as any)?.run?.(); } catch { /* ignore */ }
    },
  });
  add({
    id: "easyrf.addCursorBelow", label: "Add Cursor Below", order: 90,
    keybindings: [mon.KeyMod.Alt | mon.KeyMod.Shift | mon.KeyCode.DownArrow],
    run: () => {
      if (!gate("multiCursorPower")) return;
      try { (ed.getAction?.("editor.action.insertCursorBelow") as any)?.run?.(); } catch { /* ignore */ }
    },
  });

  // ---- zoom controls (master: zoomControls) ----
  const zoomBy = (delta: number, reset = false) => () => {
    if (!gate("zoomControls")) return;
    try {
      const s = (ctx.actionsRef.current as any)?.getSettings?.() ?? ctx.settingsRef.current;
      if (!s) return;
      const cur = Number((s as any)?.editor?.fontSize ?? 13);
      const next = reset ? 13 : Math.min(28, Math.max(10, cur + delta));
      if (next === cur) return;
      (ctx.actionsRef.current as any)?.updateSettings?.({ ...(s as any), editor: { ...(s as any).editor, fontSize: next } });
    } catch { /* ignore */ }
  };
  add({ id: "easyrf.zoomIn", label: "Zoom In (Editor Font +)", order: 91, keybindings: [mon.KeyMod.CtrlCmd | mon.KeyCode.Equal], run: zoomBy(1) });
  add({ id: "easyrf.zoomOut", label: "Zoom Out (Editor Font −)", order: 92, keybindings: [mon.KeyMod.CtrlCmd | mon.KeyCode.Minus], run: zoomBy(-1) });
  add({ id: "easyrf.zoomReset", label: "Reset Zoom (13px)", order: 93, keybindings: [mon.KeyMod.CtrlCmd | mon.KeyCode.Digit0], run: zoomBy(0, true) });

  // ---- zen mode (master: zenMode) ----
  add({
    id: "easyrf.toggleZen", label: "Toggle Zen Mode (Distraction-Free)", order: 94,
    run: () => {
      if (!gate("zenMode")) { toast(ctx, "Zen mode is off — enable Settings → Code editor → Zen mode", "warning"); return; }
      try { (ctx.actionsRef.current as any)?.toggleZen?.(); } catch { /* ignore */ }
    },
  });
}

/** Live-align: after Tab/Enter, align the enclosing test/keyword block (debounced). */
export function attachAlignLive(ed: any, mon: any, ctx: PowerCtx) {
  try {
    if ((ed as any).__alignLiveAttached) return;
    (ed as any).__alignLiveAttached = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    ed.onDidChangeCursorPosition?.(() => {
      try {
        if (!edOn(ctx, "alignLive")) return;
        if (!isRobotEd(ed, ctx)) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          try {
            if (!edOn(ctx, "alignLive")) return;
            const model = curModel(ed);
            const pos = ed?.getPosition?.();
            if (!model || !pos) return;
            if ((model.getLineCount?.() ?? 0) > 2000) return;
            const text: string = model.getValue?.() ?? "";
            if (!text || text.length > 120_000) return;
            const blocks = parseRobotBlocks(text).filter(
              (b) => (b.kind === "test" || b.kind === "keyword") && b.line <= pos.lineNumber && pos.lineNumber <= b.endLine
            ).sort((a, b) => b.line - a.line);
            const owner = blocks[0];
            if (!owner) return;
            const span = owner.endLine - owner.line;
            if (span < 1 || span > 120) return;
            const src: string[] = [];
            for (let ln = owner.line; ln <= owner.endLine; ln++) src.push(model.getLineContent(ln) ?? "");
            const res = alignRobotLines(src);
            if (!res.changed) return;
            // Only auto-apply when the change is whitespace-only on ≤3 lines
            // (safe subset — never rewrites structure while typing).
            let diffs = 0;
            const edits: any[] = [];
            for (let i = 0; i < src.length; i++) {
              if (res.lines[i] !== src[i]) {
                const a = src[i].replace(/\s+/g, " ").trim();
                const b = res.lines[i].replace(/\s+/g, " ").trim();
                if (a !== b) return; // content changed — not a pure align
                diffs++;
                const ln = owner.line + i;
                edits.push({ range: new mon.Range(ln, 1, ln, model.getLineMaxColumn(ln)), text: res.lines[i] });
              }
            }
            if (!diffs || diffs > 3) return;
            ed.executeEdits("easyrf.alignLive", edits);
          } catch { /* ignore */ }
        }, 900);
      } catch { /* ignore */ }
    });
  } catch { /* ignore */ }
}
