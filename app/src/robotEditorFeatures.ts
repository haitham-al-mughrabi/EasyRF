// Proactive editor features for Robot Framework: symbols, folding,
// signature help, safe formatter, variable inlay hints, inline diagnostics,
// definitions, import quick-fixes, highlights, selection ranges.
// All providers are registered once; they read live workspace state
// through refs so they stay fresh without re-registering.

import { api } from "./api";
import { API_KEYWORDS, BROWSER_KEYWORDS, BUILTIN_KEYWORDS, JS_EVAL_KEYWORDS, LIBRARY_NAMES, ROBOT_BDD, ROBOT_SETTINGS, getRobotCell, isSectionHeader, isRobotFile, matchSectionHeader } from "./robotLanguage";
import { findSettingsAnchor, formatImportLine, getImportInsert, relativeImportPath } from "./robotImports";
import { LIMITS } from "./limits";

export { findSettingsAnchor, formatImportLine, getImportInsert, relativeImportPath };

export type RobotBlockKind = "section" | "test" | "keyword" | "variable";

export type RobotBlock = {
  kind: RobotBlockKind;
  name: string;
  line: number; // 1-based definition line
  endLine: number; // 1-based inclusive end of block
};

const KNOWN_SECTION = /settings|variables|test cases?|tasks?|keywords?|comments?/i;

function sectionKey(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("setting")) return "settings";
  if (n.includes("variable")) return "variables";
  if (n.includes("task")) return "tasks";
  if (n.includes("test")) return "test cases";
  if (n.includes("keyword")) return "keywords";
  return "comments";
}

/** Parse sections + test/keyword definition blocks (space format; pipe lines still fold by section). */
export function parseRobotBlocks(content: string): RobotBlock[] {
  const lines = content.split("\n");
  const blocks: RobotBlock[] = [];
  let current = "";
  const defs: { kind: "test" | "keyword"; name: string; line: number }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const raw = lines[i];
    const secName = matchSectionHeader(raw);
    if (secName != null) {
      blocks.push({ kind: "section", name: secName, line: lineNo, endLine: lineNo });
      current = sectionKey(secName);
      continue;
    }
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    // Variables section: `    ${NAME}    value` or `| ${NAME} | value |`
    // (continuations start with `...`).
    if (current === "variables" && !/^\s*\.\.\./.test(raw)) {
      let vname: string | null = null;
      if (trimmed.startsWith("|")) {
        const first = splitRfCells(trimmed)[0];
        if (first && /^[$@&%]\{[^}]*\}$/.test(first.text)) vname = first.text;
      } else {
        const vm = trimmed.match(/^([$@&%]\{[^}]*\})/);
        if (vm) vname = vm[1];
      }
      if (vname) {
        blocks.push({ kind: "variable", name: vname, line: lineNo, endLine: lineNo });
        continue;
      }
    }
    // Definition = starts at column 0 (no indent), not a pipe/comment/marker line.
    // Pipe form: `| Name |` at column 0 with exactly one non-empty cell.
    if (/^\|/.test(raw)) {
      const cells = splitRfCells(raw).map((c) => c.text).filter(Boolean);
      if (cells.length === 1 && !/^\.\.\.$/.test(cells[0]) && !/^\[/.test(cells[0])) {
        if (current === "test cases" || current === "tasks") {
          defs.push({ kind: "test", name: cells[0], line: lineNo });
        } else if (current === "keywords") {
          defs.push({ kind: "keyword", name: cells[0], line: lineNo });
        }
      }
    } else if (/^[^\s#*|.…]/.test(raw)) {
      const name = trimmed.replace(/\s{2,}.*$/, "").trim() || trimmed;
      if (current === "test cases" || current === "tasks") {
        defs.push({ kind: "test", name: trimmed, line: lineNo });
      } else if (current === "keywords") {
        defs.push({ kind: "keyword", name: trimmed, line: lineNo });
      }
      void name;
    }
  }
  // Stitch end lines: next definition or next section (whichever comes first).
  const boundaries = [
    ...blocks.filter((b) => b.kind === "section").map((b) => b.line),
    ...defs.map((d) => d.line),
    lines.length + 1,
  ].sort((a, b) => a - b);
  for (const d of defs) {
    const next = boundaries.find((b) => b > d.line) ?? lines.length + 1;
    let end = next - 1;
    // Trim trailing blank/comment lines from the block.
    while (end > d.line && !lines[end - 1]?.trim()) end--;
    blocks.push({ kind: d.kind, name: d.name, line: d.line, endLine: Math.max(d.line, end) });
  }
  // Section end lines = last block line before next section.
  const secs = blocks.filter((b) => b.kind === "section").sort((a, b) => a.line - b.line);
  for (let i = 0; i < secs.length; i++) {
    const nextSec = secs[i + 1]?.line ?? lines.length + 1;
    const inner = blocks.filter((b) => b.line > secs[i].line && b.line < nextSec).map((b) => b.endLine);
    secs[i].endLine = Math.max(secs[i].line, ...(inner.length ? inner : [Math.min(nextSec - 1, lines.length)]));
  }
  return blocks.sort((a, b) => a.line - b.line);
}

/** Split a (partial) RF line into cells: pipe format or 2-space/tab separated. */
export function splitRobotCells(upToCursor: string): string[] {
  if (upToCursor.includes("|")) {
    return upToCursor.split("|").map((c) => c.trim());
  }
  return upToCursor.split(/(?: {2,}|\t)/).map((c) => c.trim());
}

/** Format elapsed milliseconds for display ("450ms" / "12.3s" / "2m05s"). */
export function formatElapsed(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  return `${m}m${String(Math.round(s % 60)).padStart(2, "0")}s`;
}

export type ControlToken = {
  text: string;
  line: number;
  startCol: number;
  endCol: number;
  kind: "open" | "mid" | "close";
};

export type ControlPair = {
  type: string;
  openLine: number;
  openStart: number;
  openEnd: number;
  closeLine: number;
  closeStart: number;
  closeEnd: number;
};

const CTRL_SECTIONS = new Set(["test cases", "tasks", "keywords"]);

function controlCellOf(raw: string): { text: string; startCol: number } | null {
  if (!raw.trim() || /^\s*#/.test(raw) || isSectionHeader(raw)) return null;
  if (!/^\s/.test(raw)) return null; // definitions live at column 0
  const cells = splitRfCells(raw);
  let i = 0;
  while (i < cells.length && (cells[i].text === "..." || cells[i].text === "")) i++;
  const c = cells[i];
  if (!c) return null;
  const up = c.text.toUpperCase();
  if (
    up === "FOR" || up === "WHILE" || up === "IF" || up === "ELSE" || up === "ELSE IF" ||
    up === "TRY" || up === "EXCEPT" || up === "FINALLY" || up === "END" || up === "GROUP"
  ) {
    return c;
  }
  return null;
}

/** Scan control-structure tokens and match openers to their END. Shared by folding + highlight. */
export function scanControl(content: string): { pairs: ControlPair[]; mids: (ControlToken & { openLine: number })[] } {
  const pairs: ControlPair[] = [];
  const mids: (ControlToken & { openLine: number })[] = [];
  if (!content || content.length > LIMITS.featureChars) return { pairs, mids };
  const lines = content.split("\n");
  if (lines.length > LIMITS.featureLines) return { pairs, mids };
  let section = "";
  const stack: { type: string; line: number; startCol: number; endCol: number }[] = [];
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li] ?? "";
    const secName = matchSectionHeader(raw);
    if (secName != null) {
      const n = secName.toLowerCase();
      section = n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : n.includes("keyword") ? "keywords" : "";
      continue;
    }
    if (!CTRL_SECTIONS.has(section)) continue;
    const cell = controlCellOf(raw);
    if (!cell) continue;
    const up = cell.text.toUpperCase();
    const lineNo = li + 1;
    if (up === "FOR" || up === "WHILE" || up === "IF" || up === "TRY" || up === "GROUP") {
      stack.push({ type: up, line: lineNo, startCol: cell.startCol, endCol: cell.startCol + cell.text.length });
    } else if (up === "END") {
      const open = stack.pop();
      if (open) {
        pairs.push({
          type: open.type,
          openLine: open.line,
          openStart: open.startCol,
          openEnd: open.endCol,
          closeLine: lineNo,
          closeStart: cell.startCol,
          closeEnd: cell.startCol + cell.text.length,
        });
      }
    } else {
      const top = stack[stack.length - 1];
      const want = up === "ELSE" || up === "ELSE IF" ? "IF" : "TRY";
      mids.push({
        text: cell.text,
        line: lineNo,
        startCol: cell.startCol,
        endCol: cell.startCol + cell.text.length,
        kind: "mid",
        openLine: top && top.type === want ? top.line : -1,
      });
    }
  }
  return { pairs, mids };
}

const VAR_RE = /[$@&%]\{[^{}]*\}/g;

/** Normalize a keyword argument for matching (`${timeout}=5s` / `timeout` / `time_out` → `timeout`). */
export function normSigArgName(s: string): string {
  return String(s ?? "")
    .split("=")[0]
    .trim()
    .replace(/^[$@&%]\{/, "")
    .replace(/\}$/, "")
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "");
}

/** Pure signature-help resolution (unit-tested): given a keyword's declared
 * args and the content cells typed after it, report which parameter the
 * caret is filling and which slots are already filled by `name=` args.
 * `trailingSep` means the caret started a fresh (empty) cell. */
export function resolveSignatureActive(
  args: string[],
  contentCells: string[],
  trailingSep: boolean,
): { activeParameter: number; filled: number[] } {
  const argKeys = args.map(normSigArgName);
  const filled = new Set<number>();
  for (const c of contentCells) {
    const eq = c.indexOf("=");
    if (eq > 0) {
      const key = normSigArgName(c.slice(0, eq));
      if (key) {
        const idx = argKeys.findIndex((a) => a === key);
        if (idx >= 0) filled.add(idx);
      }
    }
  }
  const unfilledInOrder = argKeys.map((_, i) => i).filter((i) => !filled.has(i));
  const cur = trailingSep ? "" : (contentCells[contentCells.length - 1] ?? "");
  let activeParameter = 0;
  if (!trailingSep && cur) {
    const eq = cur.indexOf("=");
    if (eq >= 0) {
      // Typing (or done with) a named arg: jump straight to it.
      const key = normSigArgName(cur.slice(0, eq));
      let idx = key ? argKeys.findIndex((a) => a === key) : -1;
      if (idx < 0 && key) idx = argKeys.findIndex((a, i) => !filled.has(i) && a.startsWith(key));
      activeParameter = idx >= 0 ? idx : 0;
    } else {
      // Bare word: prefix-match an unfilled arg, else positional.
      const key = normSigArgName(cur);
      let idx = key ? argKeys.findIndex((a, i) => !filled.has(i) && a.startsWith(key)) : -1;
      if (idx < 0) {
        const positionalBefore = contentCells.slice(0, -1).filter((c) => c.indexOf("=") < 0).length;
        idx = unfilledInOrder.length ? unfilledInOrder[Math.min(positionalBefore, unfilledInOrder.length - 1)] : 0;
      }
      activeParameter = Math.max(0, idx);
    }
  } else {
    // Fresh cell: first unfilled slot (positional order); if everything is
    // filled, stay on the last slot instead of wrapping to the first.
    const positionalDone = contentCells.filter((c) => c.indexOf("=") < 0).length;
    activeParameter = unfilledInOrder.length
      ? unfilledInOrder[Math.min(positionalDone, unfilledInOrder.length - 1)]
      : Math.max(0, args.length - 1);
  }
  activeParameter = Math.max(0, Math.min(activeParameter, Math.max(0, args.length - 1)));
  return { activeParameter, filled: [...filled].sort((a, b) => a - b) };
}

function findKeyword(
  name: string,
  index: { keywords: { name: string; args: string[]; doc?: string; source: string; docType?: string; line: number }[] } | null
): { args: string[]; doc: string; detail: string } | null {
  const low = name.toLowerCase().trim();
  if (!low) return null;
  const hit = index?.keywords.find((k) => k.name.toLowerCase() === low);
  if (hit) {
    return {
      args: hit.args ?? [],
      doc: [hit.doc, hit.args?.length ? `Arguments: ${hit.args.join("  ")}` : "", `${hit.source}:${hit.line}`].filter(Boolean).join("\n\n"),
      detail: `${hit.docType ?? "Keyword"} · ${hit.source}`,
    };
  }
  const b =
    BUILTIN_KEYWORDS.find((k) => k.name.toLowerCase() === low) ??
    BROWSER_KEYWORDS.find((k) => k.name.toLowerCase() === low) ??
    API_KEYWORDS.find((k) => k.name.toLowerCase() === low);
  if (b) {
    const detail = BROWSER_KEYWORDS.includes(b as any) ? "Browser" : API_KEYWORDS.includes(b as any) ? "API" : "BuiltIn";
    return { args: [], doc: b.doc, detail };
  }
  return null;
}

/** Pure safe formatter (also reused for format-on-save). Returns null when no change. */
export function formatRobotText(original: string): string | null {
  if (!original || original.length > LIMITS.featureChars) return null;
  const titleMap: Record<string, string> = {
    settings: "Settings",
    variables: "Variables",
    "test cases": "Test Cases",
    "test case": "Test Cases",
    tasks: "Tasks",
    task: "Tasks",
    keywords: "Keywords",
    keyword: "Keywords",
    comments: "Comments",
    comment: "Comments",
  };
  const lines = original.split("\n");
  let changed = false;
  const next = lines.map((raw) => {
    let line = raw.replace(/\t/g, "    ");
    line = line.replace(/[ \t]+$/g, "");
    const secTitle = matchSectionHeader(line);
    if (secTitle != null) {
      const title = titleMap[secTitle.trim().toLowerCase()];
      if (title) {
        const piped = /^\s*\|/.test(line);
        const norm = piped ? `| *** ${title} *** |` : `*** ${title} ***`;
        if (line.trim() !== norm) {
          changed = true;
          return norm;
        }
        return line;
      }
    }
    const m = line.match(/^\s*\*{1,}\s*(.+?)\s*\*{1,}\s*$/);
    if (m && m[1]) {
      const key = m[1].trim().toLowerCase();
      const title = titleMap[key];
      if (title) {
        const norm = `*** ${title} ***`;
        if (line.trim() !== norm) {
          changed = true;
          return norm;
        }
      }
    }
    if (line !== raw) changed = true;
    return line;
  });
  let text = next.join("\n");
  if (!text.endsWith("\n")) {
    text += "\n";
    changed = true;
  }
  if (!changed || text === original) return null;
  return text;
}

/** Trim trailing whitespace per line. Returns null when no change. */
export function trimTrailingWhitespace(original: string): string | null {
  if (!original || original.length > LIMITS.persistCleanupChars) return null;
  let changed = false;
  const next = original.split("\n").map((raw) => {
    const line = raw.replace(/[ \t]+$/g, "");
    if (line !== raw) changed = true;
    return line;
  });
  if (!changed) return null;
  return next.join("\n");
}

/** Test/Task name defined at or above the given 1-based line (space- or pipe-separated). */
export function getTestAtLine(content: string, lineNo: number): string | null {
  const lines = content.split("\n");
  let current = "";
  let cur: string | null = null;
  for (let i = 0; i < Math.min(lineNo, lines.length); i++) {
    const raw = lines[i] ?? "";
    const secName = matchSectionHeader(raw);
    if (secName != null) {
      const n = secName.toLowerCase();
      current = n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : "";
      continue;
    }
    if (current !== "test cases" && current !== "tasks") continue;
    const tr = raw.trim();
    if (!tr || tr.startsWith("#") || /^\s*\.\.\./.test(raw)) continue;
    if (tr.startsWith("|")) {
      // Pipe row: a single non-empty cell is a definition (`| My Test |`).
      const cells = splitRfCells(tr).map((c) => c.text).filter(Boolean);
      if (cells.length === 1 && !/^\[/.test(cells[0])) cur = cells[0];
    } else if (/^[^\s#*|]/.test(raw)) {
      cur = tr;
    }
  }
  return cur;
}

/** Keyword name defined at or above the given 1-based line (space- or pipe-separated). */
export function getKeywordAtLine(content: string, lineNo: number): string | null {
  const lines = content.split("\n");
  let current = "";
  let cur: string | null = null;
  for (let i = 0; i < Math.min(lineNo, lines.length); i++) {
    const raw = lines[i] ?? "";
    const secName = matchSectionHeader(raw);
    if (secName != null) {
      current = secName.toLowerCase().includes("keyword") ? "keywords" : "";
      continue;
    }
    if (current !== "keywords") continue;
    const tr = raw.trim();
    if (!tr || tr.startsWith("#") || /^\s*\.\.\./.test(raw) || /^\[/.test(tr)) continue;
    if (tr.startsWith("|")) {
      const cells = splitRfCells(tr).map((c) => c.text).filter(Boolean);
      if (cells.length === 1 && !/^\.\.\.$/.test(cells[0])) cur = cells[0];
    } else if (/^[^\s#*|]/.test(raw)) {
      cur = tr;
    }
  }
  return cur;
}

export type RobotLookupRef = React.MutableRefObject<{
  root: string;
  file: string;
  index: {
    keywords: { name: string; source: string; docType?: string; line: number; args: string[]; doc?: string }[];
    variables: { name: string; source: string; line: number; value: string }[];
  } | null;
}>;

export type RobotFeatureCtx = {
  fileImportsRef: React.MutableRefObject<string[]>;
  editorsRef: React.MutableRefObject<Record<string, any>>;
  paneFilesRef: React.MutableRefObject<Record<string, string>>;
  actionsRef: React.MutableRefObject<any>;
  settingsRef?: React.MutableRefObject<any>;
};

function edSetting(ctx: RobotFeatureCtx | undefined, key: string, def = true): boolean {
  try {
    const v = (ctx?.settingsRef?.current as any)?.editor?.[key];
    return typeof v === "boolean" ? v : def;
  } catch { return def; }
}

function edNumSetting(ctx: RobotFeatureCtx | undefined, key: string, def: number, lo: number, hi: number): number {
  try {
    const v = Number((ctx?.settingsRef?.current as any)?.editor?.[key]);
    return Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : def;
  } catch { return def; }
}

// ---- shared cursor helpers (single source of truth for hover / definition /
// references / Alt+Click jump — previously triple-maintained and drifting) ----

function isWordChar(c: string | undefined): boolean {
  return c !== undefined && /[A-Za-z0-9_]/.test(c);
}

/** `${VAR}` / `@{LIST}` / `&{DICT}` / `%{OPT}` under a 1-based column. */
export function findVariableAtCol(line: string, col: number): { name: string; startCol: number; endCol: number } | null {
  try {
    if (!line || !Number.isFinite(col) || col < 1) return null;
    const re = /[$@&%]\{[^{}]*\}/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) {
      const vs = m.index + 1;
      const ve = vs + m[0].length;
      if (col >= vs && col <= ve) return { name: m[0], startCol: vs, endCol: ve };
    }
    return null;
  } catch { return null; }
}

/** `Resource|Library|Variables <path>` — space- or pipe-separated. 1-based cols. */
export function findImportAtLine(line: string): { stmt: string; target: string; startCol: number } | null {
  try {
    if (!line) return null;
    const sm = line.match(/^\s*(Resource|Library|Variables)\s+(\S+)/);
    if (sm && sm[2]) return { stmt: sm[1], target: sm[2], startCol: line.indexOf(sm[2]) + 1 };
    if (/^\s*\|/.test(line)) {
      try {
        const cells = splitRfCells(line);
        if (cells.length >= 2 && /^(resource|library|variables)$/i.test(cells[0].text) && !cells[1].text.startsWith("#") && cells[1].text) {
          return { stmt: cells[0].text, target: cells[1].text, startCol: cells[1].startCol };
        }
      } catch { /* ignore */ }
    }
    return null;
  } catch { return null; }
}

/** Longest workspace keyword name covering a 1-based column (case-insensitive, word boundaries). */
export function findKeywordAtCol(line: string, col: number, names: string[]): { name: string; startCol: number; endCol: number } | null {
  try {
    if (!line || !Number.isFinite(col) || col < 1 || !names?.length) return null;
    const low = line.toLowerCase();
    let best: string | null = null;
    let bestSpan: [number, number] | null = null;
    for (const raw of names) {
      if (!raw) continue;
      const n = raw.toLowerCase();
      let i = low.indexOf(n);
      while (i !== -1) {
        const en = i + n.length;
        const ok = (i === 0 || !isWordChar(low[i - 1])) && (en >= low.length || !isWordChar(low[en]));
        if (ok && col > i && col <= en && (!best || raw.length > best.length)) {
          best = raw;
          bestSpan = [i + 1, en + 1];
        }
        i = low.indexOf(n, i + 1);
      }
    }
    if (!best || !bestSpan) return null;
    return { name: best, startCol: bestSpan[0], endCol: bestSpan[1] };
  } catch { return null; }
}

/** One-item quick-fix list that inserts `Resource|Variables  <rel>` into *** Settings ***.
 * Pipe-formatted files get pipe-styled inserts (`| Resource | <rel> |`). */
export function buildImportAction(
  mon: any,
  model: any,
  curFile: string,
  root: string,
  source: string,
  statement: "Resource" | "Variables",
  title: string
): any[] | null {
  try {
    const rel = relativeImportPath(curFile, root, source);
    const text: string = model.getValue() ?? "";
    const lines = text.split("\n");
    const ins = getImportInsert(lines, statement, rel);
    const editFor = (ln: number, col: number, insert: string) => ({
      title,
      kind: "quickfix",
      edit: {
        edits: [
          {
            resource: model.uri,
            versionId: model.getVersionId(),
            textEdit: { range: { startLineNumber: ln, startColumn: col, endLineNumber: ln, endColumn: col }, text: insert },
          },
        ],
      },
    });
    if (ins.anchor.header === -1) {
      return [editFor(1, 1, ins.text)];
    }
    return [editFor(ins.line, ins.col, ins.text)];
  } catch {
    return null;
  }
}

export function registerRobotEditorFeatures(mon: any, lookupRef: RobotLookupRef, ctx?: RobotFeatureCtx) {
  // ---- document symbols (Outline / breadcrumbs / Cmd+Shift+O) ----
  try {
    mon.languages.registerDocumentSymbolProvider("robotframework", {
      provideDocumentSymbols: (model: any) => {
        try {
          if (!edSetting(ctx, "documentSymbols")) return [];
          if (!model || (model.getLineCount?.() ?? 0) > LIMITS.featureLines) return [];
          const text: string = model.getValue?.() ?? "";
          if (!text || text.length > LIMITS.featureChars) return [];
          const blocks = parseRobotBlocks(text);
          const SymbolKind = mon.languages.SymbolKind;
          const sections = blocks.filter((b) => b.kind === "section");
          const out: any[] = [];
          const bySection = new Map<number, any>();
          for (const s of sections) {
            const sym = {
              name: s.name,
              kind: SymbolKind.Module,
              range: new mon.Range(s.line, 1, s.endLine, 1),
              selectionRange: new mon.Range(s.line, 1, s.line, 1),
              children: [] as any[],
            };
            out.push(sym);
            bySection.set(s.line, sym);
          }
          const ownerOf = (line: number) => {
            let owner: any = null;
            for (const s of sections) {
              if (s.line <= line) owner = bySection.get(s.line);
              else break;
            }
            return owner;
          };
          for (const b of blocks) {
            if (b.kind === "section") continue;
            const sym = {
              name: b.name,
              kind:
                b.kind === "test"
                  ? SymbolKind.Function
                  : b.kind === "keyword"
                    ? SymbolKind.Method
                    : (SymbolKind.Variable ?? SymbolKind.Field),
              range: new mon.Range(b.line, 1, b.endLine, 1),
              selectionRange: new mon.Range(b.line, 1, b.line, (model.getLineContent(b.line) ?? "").length + 1),
            };
            const owner = ownerOf(b.line);
            if (owner) owner.children.push(sym);
            else out.push(sym);
          }
          return out;
        } catch {
          return [];
        }
      },
    });
  } catch { /* ignore */ }

  // ---- folding (sections + test/keyword blocks + control structures) ----
  try {
    mon.languages.registerFoldingRangeProvider("robotframework", {
      provideFoldingRanges: (model: any) => {
        try {
          if (!edSetting(ctx, "folding")) return [];
          const text: string = model.getValue() ?? "";
          if (text.length > LIMITS.featureChars) return [];
          const blocks = parseRobotBlocks(text);
          const out = blocks
            .filter((b) => b.endLine > b.line)
            .map((b) => ({ start: b.line, end: b.endLine, kind: undefined }));
          for (const p of scanControl(text).pairs) {
            if (p.closeLine > p.openLine + 1 && out.length < 600) {
              out.push({ start: p.openLine, end: p.closeLine, kind: undefined });
            }
          }
          return out;
        } catch {
          return [];
        }
      },
    });
  } catch { /* ignore */ }

  // ---- signature help: keyword args while typing (trigger on space) ----
  try {
    mon.languages.registerSignatureHelpProvider("robotframework", {
      signatureHelpTriggerCharacters: [" ", "\t"],
      // Re-resolve while the name/value is being typed so the highlighted
      // parameter tracks the caret (`alert_ti…`, `timeout=`, `${…}`).
      signatureHelpRetriggerCharacters: [" ", "\t", "=", "$", "{", "_"],
      provideSignatureHelp: (model: any, position: any) => {
        try {
          if (!edSetting(ctx, "signatureHelp")) return null;
          const { index } = lookupRef.current;
          const line: string = model.getLineContent(position.lineNumber) ?? "";
          const before = line.slice(0, position.column - 1);
          const cells = splitRobotCells(before);
          // Drop leading ${x}= assignments and ... continuations.
          let kwIdx = 0;
          while (
            kwIdx < cells.length &&
            (/^[$@&%]\{[^{}]*\}=$/.test(cells[kwIdx]) || cells[kwIdx] === "..." || cells[kwIdx] === "")
          ) {
            kwIdx++;
          }
          const kwName = (cells[kwIdx] ?? "").trim();
          if (!kwName || kwName.startsWith("[") || kwName.startsWith("#") || kwName.startsWith("***")) return null;
          const found = findKeyword(kwName, index);
          if (!found) return null;
          const hasArgs = (found.args?.length ?? 0) > 0;
          const afterKw = cells.slice(kwIdx + 1);
          // Trailing separator means the cursor started a fresh (empty) cell.
          const trailingSep = /(?: {2,}|\t|\|\s*)\s*$/.test(before) || / $/.test(before);
          const contentCells = afterKw.filter((c) => c !== "");
          const { activeParameter: resolvedActive, filled: filledList } = hasArgs
            ? resolveSignatureActive(found.args, contentCells, trailingSep)
            : { activeParameter: 0, filled: [] as number[] };
          const filled = new Set(filledList);
          const activeParameter = Math.max(0, Math.min(resolvedActive, Math.max(0, (found.args?.length ?? 1) - 1)));
          const paramLabels = hasArgs ? found.args.map((a, i) => (filled.has(i) ? `${a} ✓` : a)) : [];
          const label = hasArgs ? [kwName, ...paramLabels].join("    ") : kwName;
          return {
            value: {
              signatures: [{ label, documentation: found.doc, parameters: paramLabels.map((l) => ({ label: l })) }],
              activeSignature: 0,
              activeParameter: hasArgs ? activeParameter : 0,
            },
            dispose: () => {},
          };
        } catch {
          return null;
        }
      },
    });
  } catch { /* ignore */ }

  // ---- safe formatter: trims, de-tabs, normalizes *** Sections ***, final newline ----
  try {
    mon.languages.registerDocumentFormattingEditProvider("robotframework", {
      provideDocumentFormattingEdits: (model: any) => {
        try {
          if (!edSetting(ctx, "formatDocument")) return [];
          const original: string = model.getValue() ?? "";
          const text = formatRobotText(original);
          if (!text) return [];
          return [{ range: model.getFullModelRange(), text }];
        } catch {
          return [];
        }
      },
    });
  } catch { /* ignore */ }

  // ---- range formatter: trim + de-tab selected lines (safe subset) ----
  try {
    mon.languages.registerDocumentRangeFormattingEditProvider("robotframework", {
      provideDocumentRangeFormattingEdits: (model: any, range: any) => {
        try {
          if (!edSetting(ctx, "formatRange")) return [];
          const out: any[] = [];
          const end = Math.min(range.endLineNumber, range.startLineNumber + 2000);
          for (let ln = range.startLineNumber; ln <= end; ln++) {
            const raw: string = model.getLineContent(ln) ?? "";
            const line = raw.replace(/\t/g, "    ").replace(/[ \t]+$/g, "");
            if (line !== raw) {
              out.push({ range: new mon.Range(ln, 1, ln, model.getLineMaxColumn(ln)), text: line });
            }
          }
          return out;
        } catch {
          return [];
        }
      },
    });
  } catch { /* ignore */ }

  // ---- inlay hints: ${VAR} → = value, keyword args → expected names ----
  try {
    mon.languages.registerInlayHintsProvider("robotframework", {
      provideInlayHints: (model: any, range: any) => {
        try {
          if (!edSetting(ctx, "inlayHints")) return { hints: [], dispose: () => {} };
          const showVars = edSetting(ctx, "inlayVariables");
          const showArgs = edSetting(ctx, "inlayArgs");
          if (!showVars && !showArgs) return { hints: [], dispose: () => {} };
          const inlayMaxLen = edNumSetting(ctx, "inlayMaxLength", 48, 10, 200);
          if (!model || (model.getLineCount?.() ?? 0) > LIMITS.featureLines) return { hints: [], dispose: () => {} };
          const { index } = lookupRef.current;
          if (!index) return { hints: [], dispose: () => {} };
          const byName = new Map((index.variables ?? []).map((v) => [v.name, v]));
          const kwByName = new Map(
            (index.keywords ?? []).filter((k) => k?.name && k.args?.length).map((k) => [k.name.toLowerCase(), k])
          );
          const hints: any[] = [];
          const start = Math.max(1, range.startLineNumber);
          const end = Math.min(model.getLineCount(), range.endLineNumber, start + 200);
          const seenPos = new Set<string>();
          const splitCells = (line: string): { text: string; startCol: number; endCol: number }[] => {
            const out: { text: string; startCol: number; endCol: number }[] = [];
            if (line.includes("|")) {
              let col = 1;
              for (const part of line.split("|")) {
                const s = part.search(/\S/);
                if (s >= 0 && part.trim()) {
                  out.push({ text: part.trim(), startCol: col + s, endCol: col + part.length });
                }
                col += part.length + 1;
              }
              return out;
            }
            const re = /( {2,}|\t)/g;
            let last = 0;
            let m2: RegExpExecArray | null;
            const push = (chunk: string, off: number) => {
              const s = chunk.search(/\S/);
              if (s >= 0 && chunk.trim()) {
                out.push({ text: chunk.trim(), startCol: off + s + 1, endCol: off + chunk.length + 1 });
              }
            };
            while ((m2 = re.exec(line))) {
              push(line.slice(last, m2.index), last);
              last = m2.index + m2[0].length;
            }
            push(line.slice(last), last);
            return out;
          };
          // Section per line (headers above `start` matter, so scan from 0).
          // Line-based via getLineContent — never getValue().split() here:
          // inlay fires per viewport stop and must not copy a 300KB buffer.
          const sectionFor: string[] = [];
          try {
            let sec = "";
            const upto = Math.min(model.getLineCount?.() ?? end, end);
            for (let i = 0; i < upto; i++) {
              let rawSec = "";
              try { rawSec = model.getLineContent?.(i + 1) ?? ""; } catch { rawSec = ""; }
              const sn = matchSectionHeader(rawSec);
              if (sn != null) {
                const n = sn.toLowerCase();
                sec = n.includes("setting") ? "settings" : n.includes("variable") ? "variables" : n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : n.includes("keyword") ? "keywords" : "";
              }
              sectionFor[i + 1] = sec;
            }
          } catch { /* ignore — section stays "" */ }
          for (let ln = start; ln <= end; ln++) {
            const text: string = model.getLineContent(ln) ?? "";
            if (!text || text.length > 500) continue;
            let perLine = 0;
            // 1) variable values (skip the name being defined: first cell of a
            // *** Variables *** row already shows its value on the same line,
            // so `= value` there only echoes and stacks up).
            if (showVars && text.includes("{")) {
              let m: RegExpExecArray | null;
              VAR_RE.lastIndex = 0;
              let firstCell: { text: string; startCol: number } | null = null;
              if (sectionFor[ln] === "variables") {
                try {
                  const cells = splitRfCells(text);
                  firstCell = cells.find((c) => c.text && !c.text.startsWith("#")) ?? null;
                } catch { firstCell = null; }
              }
              while ((m = VAR_RE.exec(text))) {
                if (hints.length >= 80) break;
                if (perLine >= 3) break;
                const posKey = `${ln}:${m.index + 1 + m[0].length}`;
                if (seenPos.has(posKey)) continue;
                // Definition name itself → skip (its value is visible on this row).
                if (firstCell && m[0] === firstCell.text && m.index + 1 === firstCell.startCol) continue;
                const v = byName.get(m[0]);
                if (!v || !v.value || v.value.length > inlayMaxLen) continue;
                // Circular/self value (e.g. ${X} → ${X}) → skip.
                if (v.value === m[0]) continue;
                seenPos.add(posKey);
                perLine++;
                hints.push({
                  position: { lineNumber: ln, column: m.index + 1 + m[0].length },
                  label: `= ${v.value}`,
                  kind: mon.languages.InlayHintKind?.Parameter ?? 2,
                  tooltip: `${v.name} · ${v.source}:${v.line}`,
                  paddingLeft: true,
                });
              }
            }
            if (hints.length >= 80) break;
            // 2) expected argument names after a workspace keyword (body lines only)
            if (showArgs && /^\s/.test(text) && kwByName.size) {
              const cells = splitCells(text);
              let ki = 0;
              while (
                ki < cells.length &&
                (/^[$@&%]\{[^{}]*\}=$/.test(cells[ki].text) || cells[ki].text === "..." || cells[ki].text === "")
              ) {
                ki++;
              }
              const kw = cells[ki] ? kwByName.get(cells[ki].text.toLowerCase()) : undefined;
              if (kw && kw.args?.length) {
                const knownArgKeys = new Set(kw.args.map(normSigArgName));
                let ai = 0;
                for (let ci = ki + 1; ci < cells.length && ai < kw.args.length; ci++) {
                  if (!cells[ci].text || cells[ci].text.startsWith("#")) break;
                  if (hints.length >= 80) break;
                  const posKey = `${ln}:${cells[ci].endCol}`;
                  if (seenPos.has(posKey)) { ai++; continue; }
                  seenPos.add(posKey);
                  // Named-arg call (`timeout=${x}`): the name is already
                  // visible, so echoing it as an inlay only adds noise.
                  const eqAt = cells[ci].text.indexOf("=");
                  if (eqAt > 0 && knownArgKeys.has(normSigArgName(cells[ci].text.slice(0, eqAt)))) {
                    ai++;
                    continue;
                  }
                  hints.push({
                    position: { lineNumber: ln, column: cells[ci].endCol },
                    label: ` ${kw.args[ai]}`,
                    kind: mon.languages.InlayHintKind?.Parameter ?? 2,
                    tooltip: `Argument ${ai + 1} of ${kw.name}: ${kw.args[ai]}`,
                    paddingLeft: true,
                  });
                  ai++;
                }
              }
            }
            if (hints.length >= 80) break;
          }
          return { hints, dispose: () => {} };
        } catch {
          return { hints: [], dispose: () => {} };
        }
      },
    });
  } catch { /* ignore */ }

  // ---- document highlights: same variable / keyword under cursor ----
  try {
    mon.languages.registerDocumentHighlightProvider("robotframework", {
      provideDocumentHighlights: (model: any, position: any) => {
        try {
          if (!edSetting(ctx, "codeHighlights")) return [];
          const { index } = lookupRef.current;
          const line: string = model.getLineContent(position.lineNumber) ?? "";
          const col = position.column;
          if (!line) return [];
          // Variable under cursor? (shared helper; cheap single-regex pass)
          const foundVarHl = findVariableAtCol(line, col);
          const Kind = mon.languages.DocumentHighlightKind?.Text ?? 1;
          if (foundVarHl) {
            const matches = model.findMatches(foundVarHl.name, false, false, false, null, false, 200);
            return matches.map((r: any) => ({ range: r.range, kind: Kind }));
          }
          // Control structure under cursor? Highlight the matching opener/closer.
          try {
            const cell = controlCellOf(line);
            if (cell && col >= cell.startCol && col <= cell.startCol + cell.text.length) {
              const text: string = model.getValue?.() ?? "";
              if (text && text.length <= LIMITS.featureChars) {
                const { pairs, mids } = scanControl(text);
                const ln = position.lineNumber;
                for (const p of pairs) {
                  if (ln === p.openLine) {
                    return [
                      { range: new mon.Range(p.openLine, p.openStart, p.openLine, p.openEnd), kind: Kind },
                      { range: new mon.Range(p.closeLine, p.closeStart, p.closeLine, p.closeEnd), kind: Kind },
                    ];
                  }
                  if (ln === p.closeLine && col >= p.closeStart && col <= p.closeEnd) {
                    return [
                      { range: new mon.Range(p.openLine, p.openStart, p.openLine, p.openEnd), kind: Kind },
                      { range: new mon.Range(p.closeLine, p.closeStart, p.closeLine, p.closeEnd), kind: Kind },
                    ];
                  }
                }
                const mid = mids.find(
                  (x) => x.line === ln && col >= x.startCol && col <= x.endCol
                );
                if (mid && mid.openLine > 0) {
                  const pair = pairs.find((p) => p.openLine === mid.openLine);
                  const out = [
                    { range: new mon.Range(mid.line, mid.startCol, mid.line, mid.endCol), kind: Kind },
                  ];
                  if (pair) {
                    out.push({
                      range: new mon.Range(pair.openLine, pair.openStart, pair.openLine, pair.openEnd),
                      kind: Kind,
                    });
                  }
                  return out;
                }
              }
            }
          } catch { /* fall through to keyword matching */ }
          // Keyword under cursor: longest match (shared helper). Long lines skip
          // the O(keywords) scan — variable/control above already handled them.
          if (line.length > 500) return [];
          const foundKwHl = findKeywordAtCol(line, col, [
            ...(index?.keywords ?? []).map((k: any) => k?.name).filter(Boolean),
            ...BUILTIN_KEYWORDS.map((k) => k.name),
            ...BROWSER_KEYWORDS.map((k) => k.name),
            ...API_KEYWORDS.map((k) => k.name),
          ]);
          if (!foundKwHl) return [];
          const matches = model.findMatches(foundKwHl.name, false, false, false, null, false, 200);
          return matches.map((r: any) => ({ range: r.range, kind: Kind }));
        } catch {
          return [];
        }
      },
    });
  } catch { /* ignore */ }

  // NOTE: the same-file references peek lives in robotEditorPro.ts
  // (registerReferenceProvider). Shift+F12 = peek, Alt+Shift+F12 = project-wide
  // Find Usages modal (App.tsx). Keep them on different keys so one keystroke
  // never opens both.
  // Same-file occurrences are already highlighted on cursor by the provider above.

  // ---- selection ranges: variable → cell → line → block ----
  try {
    mon.languages.registerSelectionRangeProvider("robotframework", {
      provideSelectionRanges: (model: any, positions: any[]) => {
        try {
          if (!edSetting(ctx, "selectionRanges")) return null as any;
          const out: any[][] = [];
          const text: string = model.getValue() ?? "";
          const blocks = text.length > LIMITS.featureChars ? [] : parseRobotBlocks(text);
          for (const pos of positions) {
            const ranges: any[] = [];
            const line: string = model.getLineContent(pos.lineNumber) ?? "";
            // 1) variable under cursor (shared helper)
            const varSel = findVariableAtCol(line, pos.column);
            if (varSel) {
              ranges.push(new mon.Range(pos.lineNumber, varSel.startCol, pos.lineNumber, varSel.endCol));
            }
            // 2) current cell (pipe / 2-space separated)
            const before = line.slice(0, pos.column - 1);
            const cellM = before.match(/(?:^|(?: {2,}|\t)|\|\s*)([^\s|][^|]*)$/);
            if (cellM && cellM[1] != null) {
              const startCol = before.length - cellM[1].length + 1;
              ranges.push(new mon.Range(pos.lineNumber, startCol, pos.lineNumber, pos.column));
            }
            // 3) full line (trimmed)
            if (line.trim()) {
              const first = line.search(/\S/) + 1;
              ranges.push(new mon.Range(pos.lineNumber, first, pos.lineNumber, line.length + 1));
            }
            // 3b) enclosing control block (FOR/IF/WHILE/TRY…END)
            if (text.length <= LIMITS.featureChars) {
              const inner = scanControl(text)
                .pairs.filter((p) => p.openLine <= pos.lineNumber && pos.lineNumber <= p.closeLine)
                .sort((a, b) => b.openLine - a.openLine)[0];
              if (inner) {
                ranges.push(new mon.Range(inner.openLine, 1, inner.closeLine, model.getLineMaxColumn(inner.closeLine)));
              }
            }
            // 4) enclosing test/keyword block
            const owner = blocks
              .filter(
                (b) =>
                  (b.kind === "test" || b.kind === "keyword") &&
                  b.line <= pos.lineNumber &&
                  pos.lineNumber <= b.endLine
              )
              .sort((a, b2) => b2.line - a.line)[0];
            if (owner) ranges.push(new mon.Range(owner.line, 1, owner.endLine, 1));
            out.push(ranges);
          }
          return out;
        } catch {
          return [];
        }
      },
    });
  } catch { /* ignore */ }

  if (ctx) {
    const { fileImportsRef, editorsRef, paneFilesRef, actionsRef } = ctx;
    const paneForModel = (model: any): string | null => {
      try {
        if (!model) return null;
        for (const [id, ed] of Object.entries(editorsRef.current ?? {})) {
          try {
            if (ed && (ed as any)?.getModel?.() === model) return id;
          } catch { /* ignore */ }
        }
      } catch { /* ignore */ }
      return null;
    };
    const fileForModel = (model: any): string => {
      try {
        const id = paneForModel(model);
        if (id) return paneFilesRef.current?.[id] ?? "";
        const vals = Object.values(paneFilesRef.current ?? {});
        return (vals.find((f) => !!f) as string) ?? "";
      } catch { /* ignore */ }
      return "";
    };

    // ---- definitions: F12 / peek / Ctrl+Click for keywords, variables, imports ----
    try {
      mon.languages.registerDefinitionProvider("robotframework", {
        provideDefinition: async (model: any, position: any) => {
          try {
            if (!edSetting(ctx, "definition")) return [];
            const { root, index } = lookupRef.current;
            if (!model || !root || !index) return [];
            const line: string = model.getLineContent(position.lineNumber) ?? "";
            const col = position.column;
            const curFile = fileForModel(model);
            const pane = paneForModel(model);
            const open = (abs: string, ln: number) => {
              try { actionsRef.current?.openAt?.(abs, ln, pane); } catch { /* ignore */ }
            };
            // 1) Resource / Library / Variables path under cursor (shared helper)
            const foundImp = findImportAtLine(line);
            if (foundImp && curFile) {
              const { target: rawTarget, startCol } = foundImp;
              if (col >= startCol && col <= startCol + rawTarget.length) {
                const target = rawTarget.replace(/^["']|["']$/g, "");
                if (!target.includes("$") && !/^(https?:|\/|([A-Za-z]:))/.test(target)) {
                  try {
                    const abs = await api.resolveImportFile(curFile, target, root || undefined);
                    if (abs) open(abs, 1);
                  } catch { /* ignore */ }
                  return [];
                }
              }
            }
            // 2) variable under cursor (shared helper)
            const foundVar = findVariableAtCol(line, col);
            if (foundVar) {
              const v = index.variables.find((x) => x.name === foundVar.name);
              if (!v) return [];
              const abs = `${root}/${v.source}`.replace(/\/\//g, "/");
              if (curFile && abs === curFile) {
                return [{ uri: model.uri, range: new mon.Range(v.line, 1, v.line, 1) }];
              }
              open(abs, v.line);
              return [];
            }
            // 3) keyword under cursor (longest workspace match wins, shared helper)
            const foundKw = findKeywordAtCol(line, col, (index.keywords ?? []).map((k: any) => k?.name).filter(Boolean));
            if (!foundKw) return [];
            const best = index.keywords.find((k: any) => k?.name === foundKw.name) ?? index.keywords.find((k: any) => k?.name?.toLowerCase() === foundKw.name.toLowerCase());
            if (!best) return [];
            const abs = `${root}/${best.source}`.replace(/\/\//g, "/");
            if (curFile && abs === curFile) {
              return [{ uri: model.uri, range: new mon.Range(best.line, 1, best.line, 1) }];
            }
            open(abs, best.line);
            return [];
          } catch {
            return [];
          }
        },
      });
    } catch { /* ignore */ }

    // ---- quick fix: import a workspace keyword from its .resource file ----
    try {
      mon.languages.registerCodeActionProvider("robotframework", {
        provideCodeActions: (model: any, range: any) => {
          try {
            if (!edSetting(ctx, "quickfixImports") || !edSetting(ctx, "lightbulb")) return { actions: [], dispose: () => {} };
            const { root, file: focusedFile, index } = lookupRef.current;
            if (!model || !root || !index) return { actions: [], dispose: () => {} };
            const curFile = fileForModel(model);
            if (!curFile || !isRobotFile(curFile) || curFile !== focusedFile) return { actions: [], dispose: () => {} };
            if (model.getLineCount() > LIMITS.featureLines) return { actions: [], dispose: () => {} };
            const line: string = model.getLineContent(range.startLineNumber) ?? "";
            // 1) variable under the cursor: offer its defining file's import.
            const varAt = findVariableAtCol(line, range.startColumn);
            const varName: string | null = varAt?.name ?? null;
            if (varName) {
              const v = index.variables.find((x) => x.name === varName);
              if (v && v.source) {
                const normSlashes = (p: string) => p.replace(/\\/g, "/");
                const src = normSlashes(v.source);
                const imported = new Set((fileImportsRef.current ?? []).map(normSlashes));
                if (`${root}/${src}`.replace(/\/\//g, "/") !== curFile && !imported.has(src)) {
                  const low = src.toLowerCase();
                  const stmt = low.endsWith(".py") || low.endsWith(".pyw") || low.endsWith(".yaml") || low.endsWith(".yml")
                    ? "Variables"
                    : "Resource";
                  const built = buildImportAction(mon, model, curFile, root, v.source, stmt, `Import "${varName}" from "${v.source}"`);
                  if (built) return { actions: built, dispose: () => {} };
                }
              }
            }
            const { cell } = getRobotCell(line, range.startColumn);
            const name = cell.replace(/^\.\.\.\s*/, "").trim();
            if (!name || name.length < 2 || /^[$@&%\[#*]/.test(name)) return { actions: [], dispose: () => {} };
            const low = name.toLowerCase();
            const hits = index.keywords.filter((k) => k.name && k.name.toLowerCase() === low);
            if (!hits.length) return { actions: [], dispose: () => {} };
            const normSlashes = (p: string) => p.replace(/\\/g, "/");
            const imported = new Set((fileImportsRef.current ?? []).map(normSlashes));
            const cand = hits.find((h) => {
              const src = normSlashes(h.source);
              if (`${root}/${src}`.replace(/\/\//g, "/") === curFile) return false; // defined locally
              if (imported.has(src)) return false;
              return src.toLowerCase().endsWith(".resource");
            });
            if (!cand) return { actions: [], dispose: () => {} };
            const builtKw = buildImportAction(mon, model, curFile, root, cand.source, "Resource", `Import "${cand.name}" from "${cand.source}"`);
            if (!builtKw) return { actions: [], dispose: () => {} };
            return { actions: builtKw, dispose: () => {} };
          } catch {
            return { actions: [], dispose: () => {} };
          }
        },
      });
    } catch { /* ignore */ }

    // ---- quick fix: insert missing argument placeholders for too-few-args ----
    try {
      mon.languages.registerCodeActionProvider("robotframework", {
        provideCodeActions: (model: any, _range: any, context: any) => {
          try {
            if (!edSetting(ctx, "quickfixArgs") || !edSetting(ctx, "lightbulb")) return { actions: [], dispose: () => {} };
            const { index } = lookupRef.current;
            if (!model || !index) return { actions: [], dispose: () => {} };
            const actions: any[] = [];
            for (const marker of context?.markers ?? []) {
              if ((marker as any).source !== "rf" && (marker as any).owner !== "rf") continue;
              const msg: string = (marker as any).message ?? "";
              const m = /Too few arguments for "(.+?)": expected at least (\d+), got (\d+)\./.exec(msg);
              if (!m) continue;
              const [, kwName, needStr, gotStr] = m;
              const need = Number(needStr);
              const got = Number(gotStr);
              if (!kwName || !Number.isFinite(need) || !Number.isFinite(got) || need <= got) continue;
              const line = model.getLineContent(marker.startLineNumber) ?? "";
              if (!line.toLowerCase().includes(kwName.toLowerCase())) continue; // stale marker
              const kw = index.keywords.find((k) => k.name === kwName)
                ?? index.keywords.find((k) => k.name.toLowerCase() === kwName.toLowerCase());
              const args: string[] = kw?.args ?? [];
              const missing = args.slice(got, need).map((a) => String(a).split("=")[0].trim()).filter(Boolean);
              if (!missing.length) continue;
              const insert = missing.map((a) => `    ${a}`).join("");
              actions.push({
                title: `Add missing argument${missing.length > 1 ? "s" : ""}: ${missing.join("  ")}`,
                kind: "quickfix",
                edit: {
                  edits: [
                    {
                      resource: model.uri,
                      versionId: model.getVersionId(),
                      textEdit: {
                        range: {
                          startLineNumber: marker.startLineNumber,
                          startColumn: model.getLineMaxColumn(marker.startLineNumber),
                          endLineNumber: marker.startLineNumber,
                          endColumn: model.getLineMaxColumn(marker.startLineNumber),
                        },
                        text: insert,
                      },
                    },
                  ],
                },
              });
              if (actions.length >= 3) break;
            }
            return { actions, dispose: () => {} };
          } catch {
            return { actions: [], dispose: () => {} };
          }
        },
      });
    } catch { /* ignore */ }

    // ---- quick fix: create a stub for an unknown keyword call ----
    try {
      mon.languages.registerCodeActionProvider("robotframework", {
        provideCodeActions: (model: any, _range: any, context: any) => {
          try {
            if (!edSetting(ctx, "quickfixCreateKeyword") || !edSetting(ctx, "lightbulb")) return { actions: [], dispose: () => {} };
            if (!model || model.getLineCount() > LIMITS.featureLines) return { actions: [], dispose: () => {} };
            const actions: any[] = [];
            for (const marker of context?.markers ?? []) {
              if ((marker as any).source !== "rf" && (marker as any).owner !== "rf") continue;
              const msg: string = (marker as any).message ?? "";
              const m = /^Unknown keyword "(.+?)"(?: — did you mean ".+?")?\./.exec(msg);
              if (!m) continue;
              const name = (m[1] ?? "").replace(/^(given|when|then|and|but)\s+/i, "").trim();
              if (!name || name.length < 2) continue;
              if (/[$@&%{[#*]/.test(name[0]) || /[$@&%]\{/.test(name)) continue; // dynamic, not a plain name
              if (/^(FOR|WHILE|IF|ELSE|ELSE IF|TRY|EXCEPT|FINALLY|END|GROUP|RETURN|BREAK|CONTINUE|VAR|AS|IN)$/i.test(name)) continue;
              const line = model.getLineContent(marker.startLineNumber) ?? "";
              if (!line.toLowerCase().includes(name.toLowerCase())) continue; // stale marker
              const lines = (model.getValue() ?? "").split("\n");
              const uname = uniqueBlockName(lines, name);
              const ins = findKeywordInsert(lines);
              const prefix = ins.needSection
                ? [...(lines.length && (lines[lines.length - 1] ?? "").trim() ? [""] : []), "*** Keywords ***"]
                : [...(ins.line > 0 && (lines[ins.line - 1] ?? "").trim() ? [""] : [])];
              const text = [...prefix, ...buildKeywordStub(uname, ins.piped)].join("\n") + "\n";
              actions.push({
                title: `Create keyword "${uname}"`,
                kind: "quickfix",
                edit: {
                  edits: [
                    {
                      resource: model.uri,
                      versionId: model.getVersionId(),
                      textEdit: {
                        range: {
                          startLineNumber: ins.line + 1,
                          startColumn: 1,
                          endLineNumber: ins.line + 1,
                          endColumn: 1,
                        },
                        text,
                      },
                    },
                  ],
                },
              });
              if (actions.length >= 3) break;
            }
            return { actions, dispose: () => {} };
          } catch {
            return { actions: [], dispose: () => {} };
          }
        },
      });
    } catch { /* ignore */ }

    // ---- quick fix: remove an unused Resource import line ----
    try {
      mon.languages.registerCodeActionProvider("robotframework", {
        provideCodeActions: (model: any, _range: any, context: any) => {
          try {
            if (!edSetting(ctx, "quickfixRemoveUnused") || !edSetting(ctx, "lightbulb")) return { actions: [], dispose: () => {} };
            if (!model || model.getLineCount() > LIMITS.featureLines) return { actions: [], dispose: () => {} };
            const actions: any[] = [];
            for (const marker of context?.markers ?? []) {
              if ((marker as any).source !== "rf" && (marker as any).owner !== "rf") continue;
              const msg: string = (marker as any).message ?? "";
              if (!msg.startsWith('Unused import "')) continue;
              const ln = marker.startLineNumber;
              const line = model.getLineContent(ln) ?? "";
              if (!/^\s*(Resource|\|\s*Resource)\b/i.test(line)) continue; // stale marker
              const last = model.getLineCount();
              const range =
                ln < last
                  ? { startLineNumber: ln, startColumn: 1, endLineNumber: ln + 1, endColumn: 1 }
                  : { startLineNumber: Math.max(1, ln - 1), startColumn: model.getLineMaxColumn(Math.max(1, ln - 1)), endLineNumber: ln, endColumn: model.getLineMaxColumn(ln) };
              actions.push({
                title: "Remove unused import",
                kind: "quickfix",
                edit: {
                  edits: [
                    {
                      resource: model.uri,
                      versionId: model.getVersionId(),
                      textEdit: { range, text: "" },
                    },
                  ],
                },
              });
              if (actions.length >= 3) break;
            }
            return { actions, dispose: () => {} };
          } catch {
            return { actions: [], dispose: () => {} };
          }
        },
      });
    } catch { /* ignore */ }

    // ---- quick fix: insert the missing END for an unclosed control block ----
    try {
      mon.languages.registerCodeActionProvider("robotframework", {
        provideCodeActions: (model: any, _range: any, context: any) => {
          try {
            if (!edSetting(ctx, "quickfixStructure") || !edSetting(ctx, "lightbulb")) return { actions: [], dispose: () => {} };
            if (!model || model.getLineCount() > LIMITS.featureLines) return { actions: [], dispose: () => {} };
            const actions: any[] = [];
            for (const marker of context?.markers ?? []) {
              if ((marker as any).source !== "rf" && (marker as any).owner !== "rf") continue;
              const m = /^(FOR|WHILE|IF|TRY|GROUP) opened here is never closed with END\./.exec((marker as any).message ?? "");
              if (!m) continue;
              const type = m[1];
              const ln = marker.startLineNumber;
              const opener = model.getLineContent(ln) ?? "";
              if (opener.includes("|")) continue; // pipe nesting is structural — don't guess
              if (!new RegExp(`^\\s*${type}\\b`, "i").test(opener)) continue; // stale marker
              const indent = opener.match(/^\s*/)![0];
              // Block end: last non-blank line before the next definition/header, or EOF.
              const modelLines = (model.getValue() ?? "").split("\n");
              // Re-verify still unclosed (markers lag keystrokes by a debounce;
              // without this a just-typed END gets a duplicate). A closed
              // opener appears in scanControl pairs — skip those.
              try {
                const { pairs } = scanControl(modelLines.join("\n"));
                if (pairs.some((p) => p.openLine === ln)) continue;
              } catch { /* ignore — fall through to insert */ }
              const end = findControlBlockEnd(modelLines, ln);
              const maxCol = model.getLineMaxColumn(end);
              actions.push({
                title: `Insert missing END for ${type}`,
                kind: "quickfix",
                edit: {
                  edits: [
                    {
                      resource: model.uri,
                      versionId: model.getVersionId(),
                      textEdit: {
                        range: { startLineNumber: end, startColumn: maxCol, endLineNumber: end, endColumn: maxCol },
                        text: `\n${indent}END`,
                      },
                    },
                  ],
                },
              });
              if (actions.length >= 3) break;
            }
            return { actions, dispose: () => {} };
          } catch {
            return { actions: [], dispose: () => {} };
          }
        },
      });
    } catch { /* ignore */ }

    // ---- quick fix: replace a bare deprecated loop alias with BREAK/CONTINUE ----
    try {
      mon.languages.registerCodeActionProvider("robotframework", {
        provideCodeActions: (model: any, _range: any, context: any) => {
          try {
            if (!edSetting(ctx, "quickfixStructure") || !edSetting(ctx, "lightbulb")) return { actions: [], dispose: () => {} };
            if (!model || model.getLineCount() > LIMITS.featureLines) return { actions: [], dispose: () => {} };
            const actions: any[] = [];
            for (const marker of context?.markers ?? []) {
              if ((marker as any).source !== "rf" && (marker as any).owner !== "rf") continue;
              const m = /^"((?:Exit|Continue) For Loop)" is deprecated — use (BREAK|CONTINUE) instead\./.exec((marker as any).message ?? "");
              if (!m) continue;
              const ln = marker.startLineNumber;
              const line = model.getLineContent(ln) ?? "";
              if (!line.toLowerCase().includes(m[1].toLowerCase())) continue; // stale marker
              // Only bare rows (no args, no continuation) can be swapped safely.
              const cells = splitRfCells(line);
              const ki = keywordCellIndex(cells);
              const rest = cells.slice(ki + 1).filter((c) => c.text && !c.text.startsWith("#"));
              if (rest.length) continue;
              const nextRaw = ln < model.getLineCount() ? nextCodeRow((model.getValue() ?? "").split("\n"), ln) : "";
              if (isContinuationRow(nextRaw)) continue;
              actions.push({
                title: `Replace with ${m[2]}`,
                kind: "quickfix",
                edit: {
                  edits: [
                    {
                      resource: model.uri,
                      versionId: model.getVersionId(),
                      textEdit: {
                        range: {
                          startLineNumber: ln,
                          startColumn: (marker as any).startColumn,
                          endLineNumber: ln,
                          endColumn: (marker as any).endColumn,
                        },
                        text: m[2],
                      },
                    },
                  ],
                },
              });
              if (actions.length >= 3) break;
            }
            return { actions, dispose: () => {} };
          } catch {
            return { actions: [], dispose: () => {} };
          }
        },
      });
    } catch { /* ignore */ }

    // ---- quick fix: rename deprecated Default/Force Tags to Test Tags ----
    try {
      mon.languages.registerCodeActionProvider("robotframework", {
        provideCodeActions: (model: any, _range: any, context: any) => {
          try {
            if (!edSetting(ctx, "quickfixStructure") || !edSetting(ctx, "lightbulb")) return { actions: [], dispose: () => {} };
            if (!model || model.getLineCount() > LIMITS.featureLines) return { actions: [], dispose: () => {} };
            const actions: any[] = [];
            for (const marker of context?.markers ?? []) {
              if ((marker as any).source !== "rf" && (marker as any).owner !== "rf") continue;
              const m = /^"(Default|Force) Tags" is deprecated — use "Test Tags" instead\./.exec((marker as any).message ?? "");
              if (!m) continue;
              const ln = marker.startLineNumber;
              const line = model.getLineContent(ln) ?? "";
              if (!line.toLowerCase().includes(m[1].toLowerCase())) continue; // stale marker
              actions.push({
                title: 'Replace with "Test Tags"',
                kind: "quickfix",
                edit: {
                  edits: [
                    {
                      resource: model.uri,
                      versionId: model.getVersionId(),
                      textEdit: {
                        range: {
                          startLineNumber: ln,
                          startColumn: (marker as any).startColumn,
                          endLineNumber: ln,
                          endColumn: (marker as any).endColumn,
                        },
                        text: "Test Tags",
                      },
                    },
                  ],
                },
              });
              if (actions.length >= 3) break;
            }
            return { actions, dispose: () => {} };
          } catch {
            return { actions: [], dispose: () => {} };
          }
        },
      });
    } catch { /* ignore */ }

    // ---- quick fix: remove an unused keyword block ----
    try {
      mon.languages.registerCodeActionProvider("robotframework", {
        provideCodeActions: (model: any, _range: any, context: any) => {
          try {
            if (!edSetting(ctx, "quickfixRemoveUnused") || !edSetting(ctx, "lightbulb")) return { actions: [], dispose: () => {} };
            if (!model || model.getLineCount() > LIMITS.featureLines) return { actions: [], dispose: () => {} };
            const actions: any[] = [];
            for (const marker of context?.markers ?? []) {
              if ((marker as any).source !== "rf" && (marker as any).owner !== "rf") continue;
              const m = /^Unused keyword "(.+?)" — /.exec((marker as any).message ?? "");
              if (!m) continue;
              const ln = marker.startLineNumber;
              const blocks = parseRobotBlocks(model.getValue() ?? "");
              const b = blocks.find((x) => x.kind === "keyword" && x.line === ln);
              if (!b) continue; // stale marker
              const last = model.getLineCount();
              const range =
                b.endLine < last
                  ? { startLineNumber: b.line, startColumn: 1, endLineNumber: b.endLine + 1, endColumn: 1 }
                  : { startLineNumber: Math.max(1, b.line - 1), startColumn: model.getLineMaxColumn(Math.max(1, b.line - 1)), endLineNumber: b.endLine, endColumn: model.getLineMaxColumn(b.endLine) };
              actions.push({
                title: `Remove unused keyword "${m[1]}"`,
                kind: "quickfix",
                edit: {
                  edits: [
                    {
                      resource: model.uri,
                      versionId: model.getVersionId(),
                      textEdit: { range, text: "" },
                    },
                  ],
                },
              });
              if (actions.length >= 3) break;
            }
            return { actions, dispose: () => {} };
          } catch {
            return { actions: [], dispose: () => {} };
          }
        },
      });
    } catch { /* ignore */ }
  }

  // ---- quick fix: naming conventions (Title Case headers, snake_case vars) ----
  // Offered off the cursor line (no marker needed): test/keyword definition
  // rows get `Like This`, *** Variables *** definition rows get `like_this`.
  try {
    mon.languages.registerCodeActionProvider("robotframework", {
      provideCodeActions: (model: any, range: any) => {
        try {
          if (!edSetting(ctx, "quickfixNaming") || !edSetting(ctx, "lightbulb")) return { actions: [], dispose: () => {} };
          if (!model || model.getLineCount() > LIMITS.featureLines) return { actions: [], dispose: () => {} };
          const ln = range.startLineNumber;
          const line: string = model.getLineContent(ln) ?? "";
          if (!line.trim()) return { actions: [], dispose: () => {} };
          const text: string = model.getValue() ?? "";
          if (!text || text.length > LIMITS.featureChars) return { actions: [], dispose: () => {} };
          const blocks = parseRobotBlocks(text);
          // 1) test / keyword header under the cursor.
          const at = blocks.find((b) => b.line === ln && (b.kind === "test" || b.kind === "keyword"));
          if (at && needsTitleCaseName(at.name)) {
            const fixed = toTitleCaseName(at.name);
            if (fixed && fixed !== at.name) {
              let startCol = 0;
              let endCol = 0;
              if (/^\s*\|/.test(line)) {
                const cell = splitRfCells(line).find((c) => c.text === at.name);
                if (cell) {
                  startCol = cell.startCol;
                  endCol = cell.startCol + cell.text.length;
                }
              } else {
                startCol = line.search(/\S/) + 1;
                endCol = startCol + at.name.length;
              }
              if (startCol > 0 && line.slice(startCol - 1, endCol - 1) === at.name) {
                return {
                  actions: [
                    {
                      title: `Convert to Title Case: "${fixed}"`,
                      kind: "quickfix",
                      edit: {
                        edits: [
                          {
                            resource: model.uri,
                            versionId: model.getVersionId(),
                            textEdit: {
                              range: { startLineNumber: ln, startColumn: startCol, endLineNumber: ln, endColumn: endCol },
                              text: fixed,
                            },
                          },
                        ],
                      },
                    },
                  ],
                  dispose: () => {},
                };
              }
            }
          }
          // 2) variable definition row in *** Variables ***.
          let owner = "";
          for (const s of blocks) {
            if (s.kind !== "section" || s.line > ln) continue;
            owner = s.name;
          }
          if (/variable/i.test(owner)) {
            const cells = splitRfCells(line);
            const first = cells.find((c) => c.text && !c.text.startsWith("#"));
            if (first && !/^\s*\.\.\.$/.test(first.text) && needsSnakeVarName(first.text)) {
              const fixed = toSnakeVarName(first.text);
              if (fixed && fixed !== first.text) {
                return {
                  actions: [
                    {
                      title: `Convert to snake_case: "${fixed.trim()}"`,
                      kind: "quickfix",
                      edit: {
                        edits: [
                          {
                            resource: model.uri,
                            versionId: model.getVersionId(),
                            textEdit: {
                              range: { startLineNumber: ln, startColumn: first.startCol, endLineNumber: ln, endColumn: first.startCol + first.text.length },
                              text: fixed.trim(),
                            },
                          },
                        ],
                      },
                    },
                  ],
                  dispose: () => {},
                };
              }
            }
          }
          return { actions: [], dispose: () => {} };
        } catch {
          return { actions: [], dispose: () => {} };
        }
      },
    });
  } catch { /* ignore */ }
}

/** Split a space-separated RF data line. Null when not a convertible data line. */
export function splitDataLine(line: string): { indent: string; cells: string[] } | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) return null;
  if (/^\|?\s*\*{3}.*\*{3}\s*\|?\s*$/.test(trimmed)) return null;
  if (line.includes("|")) return null;
  const indent = line.match(/^\s*/)![0];
  const cells = line.trim().split(/(?: {2,}|\t)/).map((c) => c.trim());
  if (cells.length < 2 || cells.some((c) => !c)) return null;
  return { indent, cells };
}

/** Align space-separated cells into columns (4-space separator). */
export function alignRobotLines(lines: string[]): { changed: boolean; lines: string[] } {
  const parsed = lines.map(splitDataLine);
  const widths: number[] = [];
  parsed.forEach((p) => {
    if (!p) return;
    p.cells.forEach((c, i) => {
      widths[i] = Math.max(widths[i] ?? 0, c.length);
    });
  });
  let changed = false;
  const out = lines.map((raw, li) => {
    const p = parsed[li];
    if (!p) return raw;
    const built =
      p.indent +
      p.cells.map((c, i) => (i < p.cells.length - 1 ? c.padEnd(widths[i]) : c)).join("    ");
    if (built !== raw) changed = true;
    return built;
  });
  return { changed, lines: out };
}

/** Convert space-separated rows to pipe format (canonical `| ... |` at column 0 —
 * the editor's own block/diagnostic parsers only recognize pipes at col 0). */
export function toPipeLines(lines: string[]): { changed: boolean; lines: string[] } {
  let changed = false;
  const out = lines.map((raw) => {
    const p = splitDataLine(raw);
    if (!p) return raw;
    const built = `| ${p.cells.join(" | ")} |`;
    if (built !== raw) changed = true;
    return built;
  });
  return { changed, lines: out };
}

/** Convert pipe rows to 4-space format. Single-cell rows are definitions
 * (column 0); multi-cell rows in test/task/keyword sections are body rows
 * (indented 4), settings/variables rows stay at column 0. */
export function toSpaceLines(lines: string[]): { changed: boolean; lines: string[] } {
  let changed = false;
  let section = "";
  const out = lines.map((raw) => {
    const sn = matchSectionHeader(raw);
    if (sn != null) {
      const n = sn.toLowerCase();
      section = n.includes("setting") ? "settings" : n.includes("variable") ? "variables" : n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : n.includes("keyword") ? "keywords" : "";
      return raw;
    }
    const trimmed = raw.trim();
    if (!trimmed || !trimmed.includes("|") || trimmed.startsWith("#")) return raw;
    const cells = trimmed
      .replace(/^\|+/, "")
      .replace(/\|+$/, "")
      .split("|")
      .map((c) => c.trim())
      .filter((c) => c);
    if (!cells.length) return raw;
    // Single cell (`| Name |`) is a definition header — bare word at col 0.
    if (cells.length === 1) {
      const built = cells[0];
      if (built !== raw) changed = true;
      return built;
    }
    const bodySection = section === "test cases" || section === "tasks" || section === "keywords";
    const built = bodySection ? `    ${cells.join("    ")}` : cells.join("    ");
    if (built !== raw) changed = true;
    return built;
  });
  return { changed, lines: out };
}

/** Nearest unclosed FOR/WHILE/IF/TRY/GROUP opener above `lineNo` (1-based),
 * or null. Pure helper behind the END completion. */
export function findUnclosedOpener(lines: string[], lineNo: number): string | null {
  if (!lines || lines.length > LIMITS.featureLines) return null;
  let depth = 0;
  for (let ln = lineNo - 1; ln >= Math.max(1, lineNo - 200); ln--) {
    const t = lines[ln - 1] ?? "";
    if (!t.trim() || /^\s*#/.test(t)) continue;
    if (isSectionHeader(t)) break;
    if (/^[^\s#*|]/.test(t)) break; // definition — blocks never span these
    if (/^\|/.test(t)) {
      const pcs = t.split("|").map((s) => s.trim()).filter(Boolean);
      if (pcs.length <= 1) break; // pipe definition
    }
    const all = splitRfCells(t);
    const kw = all[keywordCellIndex(all)]?.text ?? "";
    if (!kw || kw.startsWith("[") || kw.startsWith("#")) continue;
    const up = kw.toUpperCase();
    if (up === "END") {
      depth++;
      continue;
    }
    if (/^(FOR|WHILE|IF|TRY|GROUP)$/.test(up)) {
      if (depth > 0) depth--;
      else return up;
    }
  }
  return null;
}

/** Library imports with an explicit alias (`Library  X  AS  Y` / `WITH NAME`). */
export type LibraryAlias = { alias: string; target: string; line: number };

export function collectLibraryAliases(content: string): LibraryAlias[] {
  const out: LibraryAlias[] = [];
  if (!content || content.length > LIMITS.featureChars) return out;
  const lines = content.split("\n");
  if (lines.length > LIMITS.featureLines) return out;
  let section = "";
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li] ?? "";
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    const sn = matchSectionHeader(raw);
    if (sn != null) {
      section = sn.toLowerCase().includes("setting") ? "settings" : "";
      continue;
    }
    if (section !== "settings" || isContinuationRow(raw)) continue;
    const cells = splitRfCells(raw);
    if (cells.length < 4 || !/^library$/i.test(cells[0].text)) continue;
    if (!/^(AS|WITH NAME)$/i.test(cells[2].text)) continue;
    if (!cells[1].text || /[$#%]/.test(cells[1].text) || !cells[3].text || /[$#%\s]/.test(cells[3].text)) continue;
    out.push({ alias: cells[3].text, target: cells[1].text, line: li + 1 });
  }
  return out;
}

/** Levenshtein distance (uncapped inputs are tiny here — library names). */
export function levDist(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return dp[b.length];
}

/** `Alias.Keyword` labels for keywords from an aliased import target. */
export function aliasKeywordLabels(index: RfIndex, target: string, prefix: string): string[] {
  const normT = (target ?? "").toLowerCase().replace(/\\/g, "/");
  if (!normT) return [];
  const base = (p: string) => {
    const s = p.split("/");
    return s[s.length - 1] ?? p;
  };
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of index?.keywords ?? []) {
    if (!k?.name || seen.has(k.name)) continue;
    const src = String(k.source ?? "").toLowerCase().replace(/\\/g, "/");
    if (src !== normT && (normT.includes("/") || base(src) !== base(normT))) continue;
    seen.add(k.name);
    out.push(`${prefix}.${k.name}`);
  }
  return out;
}

export type UnusedKeyword = { line: number; name: string };

/** Keywords defined but never called (suite files only — .resource files export
 * their keywords by design). Dynamic dispatch disables the check file-wide. */
export function findUnusedKeywords(content: string): UnusedKeyword[] {
  const res: UnusedKeyword[] = [];
  if (!content || content.length > LIMITS.featureChars) return res;
  const lines = content.split("\n");
  if (lines.length > LIMITS.featureLines) return res;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  type Def = { name: string; line: number };
  const defs: Def[] = [];
  const defLines = new Set<number>();
  let section = "";
  let hasTests = false;
  let dynamic = false;
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li] ?? "";
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    const sn = matchSectionHeader(raw);
    if (sn != null) {
      const n = sn.toLowerCase();
      section = n.includes("setting") ? "settings" : n.includes("variable") ? "variables" : n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : n.includes("keyword") ? "keywords" : "";
      if (section === "test cases" || section === "tasks") hasTests = true;
      continue;
    }
    if (section !== "test cases" && section !== "tasks" && section !== "keywords") continue;
    if (/^\s*\.\.\./.test(raw)) continue;
    const trimmed = raw.trim();
    if (/^\[/.test(trimmed)) continue;
    let nm: string | null = null;
    if (/^\|/.test(raw)) {
      const cells = splitRfCells(raw).map((c) => c.text).filter(Boolean);
      if (cells.length === 1 && !/^\.\.\.$/.test(cells[0])) nm = cells[0];
    } else if (/^[^\s#*|]/.test(raw)) {
      nm = trimmed;
    }
    if (nm && section === "keywords") {
      if (!nm.includes("$")) {
        defs.push({ name: nm, line: li + 1 });
        defLines.add(li + 1);
      }
      continue;
    }
    if (nm) continue; // test/task definition — not a call
    // Call row: dynamic dispatch disables the whole check.
    const cells = splitRfCells(raw);
    const kw = cells[keywordCellIndex(cells)]?.text ?? "";
    if (!kw) continue;
    if (/[$%]/.test(kw)) {
      dynamic = true;
      break;
    }
    if (/^run keyword/i.test(kw) && cells.some((c) => /[$%]/.test(c.text))) {
      dynamic = true;
      break;
    }
  }
  if (dynamic || !hasTests || !defs.length) return res;
  const corpus = lines.filter((_, i) => !defLines.has(i + 1)).join("\n");
  for (const d of defs) {
    const pat = d.name.trim().split(/\s+/).map(esc).join("\\s+");
    if (!new RegExp(`(?:^|\\W)${pat}(?=\\W|$)`, "i").test(corpus)) {
      res.push({ line: d.line, name: d.name });
    }
  }
  return res;
}
/** Count the blocks owned by the `*** Section ***` header at `headerLine` (1-based).
 * Powers the section-header hover. */
export function countSectionBlocks(lines: string[], headerLine: number): { name: string; count: number; unit: string } | null {
  const raw = lines[headerLine - 1] ?? "";
  const sn = matchSectionHeader(raw);
  if (sn == null || lines.length > LIMITS.featureLines) return null;
  let end = lines.length + 1;
  for (let j = headerLine + 1; j <= lines.length; j++) {
    if (matchSectionHeader(lines[j - 1] ?? "") != null) {
      end = j;
      break;
    }
  }
  const kind = sn.trim().toLowerCase();
  const unit = kind.includes("variable") ? "variables" : kind.includes("keyword") ? "keywords" : kind.includes("task") ? "tasks" : "tests";
  let n = 0;
  for (let j = headerLine + 1; j < end; j++) {
    const t = lines[j - 1] ?? "";
    const tr = t.trim();
    if (!tr || tr.startsWith("#") || /^\s*\.\.\./.test(t) || /^\[/.test(tr)) continue;
    if (/^\|/.test(t)) {
      const pcs = t.split("|").map((s) => s.trim()).filter(Boolean);
      if (pcs.length === 1 && !/^\.\.\.$/.test(pcs[0])) n++;
    } else if (/^[^\s#*|]/.test(t)) {
      if (kind.includes("variable")) {
        if (/^[$@&%]\{/.test(tr)) n++;
      } else n++;
    }
  }
  return { name: sn.trim(), count: n, unit };
}

/** All tag values used in this file ([Tags] rows + suite tag settings), for
 * consistent re-use completions. Dynamic values are skipped. */
export function collectFileTags(content: string): string[] {
  const out: string[] = [];
  if (!content || content.length > LIMITS.featureChars) return out;
  const lines = content.split("\n");
  if (lines.length > LIMITS.featureLines) return out;
  const seen = new Set<string>();
  let section = "";
  const pushCells = (cells: { text: string }[], from: number) => {
    for (const c of cells.slice(from)) {
      if (!c.text || c.text.startsWith("#")) break;
      if (c.text.includes("$") || c.text.includes("%")) continue;
      if (!seen.has(c.text.toLowerCase())) {
        seen.add(c.text.toLowerCase());
        out.push(c.text);
        if (out.length >= 200) return;
      }
    }
  };
  for (const raw of lines) {
    if (!raw.trim() || /^\s*#/.test(raw) || isContinuationRow(raw)) continue;
    const sn = matchSectionHeader(raw);
    if (sn != null) {
      const n = sn.toLowerCase();
      section = n.includes("setting") ? "settings" : n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : n.includes("keyword") ? "keywords" : "";
      continue;
    }
    const cells = splitRfCells(raw);
    if (!cells.length) continue;
    if (section === "settings" && /^(test|force|default) tags$/i.test(cells[0].text)) {
      pushCells(cells, 1);
    } else if ((section === "test cases" || section === "tasks" || section === "keywords") && /^\[tags\]$/i.test(cells[keywordCellIndex(cells)]?.text ?? "")) {
      const ki = keywordCellIndex(cells);
      pushCells(cells, ki + 1);
    }
  }
  return out;
}
/** Join `...` continuation rows back into the previous row (space format only;
 * pipe rows and orphan continuations are left untouched). */
export function joinContinuations(lines: string[]): { changed: boolean; lines: string[] } {
  let changed = false;
  const out: string[] = [];
  for (const raw of lines) {
    const m = /^(\s*)\.\.\.(.*)$/.exec(raw);
    const prev = out.length ? out[out.length - 1] : "";
    if (!m || !prev.trim() || /^\s*#/.test(prev) || isSectionHeader(prev) || raw.includes("|") || prev.includes("|")) {
      out.push(raw);
      continue;
    }
    const sep = /^(?: {2,}|\t)/.exec(m[2]);
    if (!sep) {
      if (!m[2].trim()) {
        // Bare `...` (no cells) adds nothing — drop the marker line.
        changed = true;
        continue;
      }
      // Glued (`...Log`) or single-spaced — not a real separator; leave it.
      out.push(raw);
      continue;
    }
    const rest = m[2].slice(sep[0].length).trimEnd();
    if (!rest.trim()) {
      changed = true;
      continue;
    }
    out[out.length - 1] = `${prev.trimEnd()}    ${rest}`;
    changed = true;
  }
  return { changed, lines: out };
}

/** Per-editor actions: cell tools, duplicate test, organize imports. */
/** Swap the test/keyword block under the cursor with its previous/next sibling. */
export function moveBlock(ed: any, mon: any, dir: -1 | 1): void {
  try {
    const model = ed.getModel?.();
    const pos = ed.getPosition?.();
    if (!model || !pos) return;
    const text: string = model.getValue() ?? "";
    if (!text || text.length > LIMITS.featureChars) return;
    const blocks = parseRobotBlocks(text);
    const owner = blocks
      .filter((b) => b.kind !== "section" && b.line <= pos.lineNumber && pos.lineNumber <= b.endLine)
      .sort((a, b) => b.line - a.line)[0];
    if (!owner || (owner.kind !== "test" && owner.kind !== "keyword")) return;
    const sameKind = blocks
      .filter((b) => b.kind === owner.kind)
      .sort((a, b) => a.line - b.line);
    const idx = sameKind.findIndex((b) => b.line === owner.line);
    const other = sameKind[idx + dir];
    if (!other) return;
    // Same section guard: no *** header may sit between the two blocks.
    const lo = Math.min(owner.line, other.line);
    const hi = Math.max(owner.endLine, other.endLine);
    for (let ln = lo; ln <= hi; ln++) {
      const raw: string = model.getLineContent(ln) ?? "";
      if (isSectionHeader(raw) && ln !== owner.line && ln !== other.line) return;
    }
    const aLines: string[] = [];
    for (let ln = owner.line; ln <= owner.endLine; ln++) aLines.push(model.getLineContent(ln) ?? "");
    const bLines: string[] = [];
    for (let ln = other.line; ln <= other.endLine; ln++) bLines.push(model.getLineContent(ln) ?? "");
    ed.executeEdits("easyrf.moveblock", [
      { range: new mon.Range(owner.line, 1, owner.endLine, model.getLineMaxColumn(owner.endLine)), text: bLines.join("\n") },
      { range: new mon.Range(other.line, 1, other.endLine, model.getLineMaxColumn(other.endLine)), text: aLines.join("\n") },
    ]);
    // Place the cursor on the moved definition line (top of wherever it landed).
    const movedTop = other.line;
    ed.setPosition({ lineNumber: movedTop, column: 1 });
    ed.revealLineInCenter(movedTop);
  } catch { /* ignore */ }
}

/** Wrap the selection (or current line) in a control block, shifting it one level right. */
function surroundLines(ed: any, mon: any, header: string, footer: string[] | string) {
  try {
    const model = ed.getModel?.();
    if (!model) return;
    const sel = ed.getSelection?.();
    let s = 1;
    let e = model.getLineCount();
    if (sel && !sel.isEmpty()) {
      s = sel.startLineNumber;
      e = sel.endLineNumber;
    } else {
      const pos = ed.getPosition?.();
      if (!pos) return;
      s = e = pos.lineNumber;
    }
    if (e - s > 2000) return;
    const raw: string[] = [];
    for (let ln = s; ln <= e; ln++) raw.push(model.getLineContent(ln) ?? "");
    let base = "    ";
    for (const r of raw) {
      if (r.trim()) {
        base = r.match(/^\s*/)?.[0] || "    ";
        break;
      }
    }
    if (!base) base = "    ";
    const footers = Array.isArray(footer) ? footer : [footer];
    const built = [
      `${base}${header}`,
      ...raw.map((r) => (r.trim() ? `    ${r}` : r)),
      ...footers.map((f) => `${base}${f}`),
    ];
    ed.executeEdits("easyrf.surround", [
      { range: new mon.Range(s, 1, e, model.getLineMaxColumn(e)), text: built.join("\n") },
    ]);
    ed.setPosition({ lineNumber: s + 1, column: 5 });
    ed.focus();
  } catch { /* ignore */ }
}

function surroundBlock(ed: any, mon: any, header: string, footer: string) {
  surroundLines(ed, mon, header, footer);
}

function surroundTry(ed: any, mon: any) {
  surroundLines(ed, mon, "TRY", ["EXCEPT    *", "END"]);
}

/** Jump to the next/previous test or keyword definition. */
function gotoSiblingDef(ed: any, dir: -1 | 1) {
  try {
    const model = ed.getModel?.();
    const pos = ed.getPosition?.();
    if (!model || !pos) return;
    const text: string = model.getValue?.() ?? "";
    if (!text || text.length > LIMITS.featureChars) return;
    const defs = parseRobotBlocks(text)
      .filter((b) => b.kind === "test" || b.kind === "keyword")
      .sort((a, b) => a.line - b.line);
    if (!defs.length) return;
    let target: (typeof defs)[number] | null = null;
    if (dir > 0) {
      target = defs.find((b) => b.line > pos.lineNumber) ?? null;
    } else {
      // Strictly above the cursor, so F1-repeat walks up the file.
      const before = defs.filter((b) => b.line < pos.lineNumber);
      target = before.length ? before[before.length - 1] : null;
    }
    if (!target) return;
    ed.setPosition({ lineNumber: target.line, column: 1 });
    ed.revealLineInCenter(target.line);
    ed.focus();
  } catch { /* ignore */ }
}

/** Jump between a control opener (FOR/IF/TRY/…) and its matching END (or vice versa). */
function gotoMatchingControl(ed: any) {
  try {
    const model = ed.getModel?.();
    const pos = ed.getPosition?.();
    if (!model || !pos) return;
    const text: string = model.getValue?.() ?? "";
    if (!text || text.length > LIMITS.featureChars) return;
    const { pairs, mids } = scanControl(text);
    if (!pairs.length && !mids.length) return;
    const ln = pos.lineNumber;
    for (const p of pairs) {
      if (p.openLine === ln) {
        ed.setPosition({ lineNumber: p.closeLine, column: p.closeStart });
        ed.revealLineInCenter(p.closeLine);
        ed.focus();
        return;
      }
      if (p.closeLine === ln) {
        ed.setPosition({ lineNumber: p.openLine, column: p.openStart });
        ed.revealLineInCenter(p.openLine);
        ed.focus();
        return;
      }
    }
    const mid = mids.find((x) => x.line === ln);
    if (mid && mid.openLine > 0) {
      ed.setPosition({ lineNumber: mid.openLine, column: 1 });
      ed.revealLineInCenter(mid.openLine);
      ed.focus();
    }
  } catch { /* ignore */ }
}

export function registerRobotEditorActions(
  ed: any,
  mon: any,
  deps: {
    actionsRef: React.MutableRefObject<any>;
    editorsRef: React.MutableRefObject<Record<string, any>>;
    paneFilesRef: React.MutableRefObject<Record<string, string>>;
    lookupRef?: RobotLookupRef;
    settingsRef?: React.MutableRefObject<any>;
  }
) {
  const { actionsRef, editorsRef, paneFilesRef, lookupRef } = deps;
  const edOn = (key: string, def = true): boolean => {
    try {
      const v = (deps.settingsRef?.current as any)?.editor?.[key];
      return typeof v === "boolean" ? v : def;
    } catch { return def; }
  };
  // Each action is gated by its owning feature toggle. Shared RF tools fall
  // under the rfActions master; navigation/structural tools follow their keys.
  const actionGate = (id: string): string => {
    if (id === "easyrf.gotoNextTest" || id === "easyrf.gotoPrevTest") return "testJump";
    if (id === "easyrf.gotoMatchingControl") return "controlJump";
    if (id.startsWith("easyrf.surround")) return "skeletonSnippets";
    return "rfActions";
  };
  // Which pane owns this editor? Falls back to the first pane with a file.
  const paneOfEditor = (e: any): string | null => {
    try {
      const model = e?.getModel?.();
      if (!model) return null;
      for (const [id, other] of Object.entries(editorsRef.current ?? {})) {
        try {
          if (other && (other as any)?.getModel?.() === model) return id;
        } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
    return null;
  };
  const fileOfEditor = (e: any): string => {
    const id = paneOfEditor(e);
    if (id) return paneFilesRef.current?.[id] ?? "";
    const vals = Object.values(paneFilesRef.current ?? {});
    return (vals.find((f) => !!f) as string) ?? "";
  };
  // RF cell tools must never run on Python/YAML/etc: aligning or converting
  // indentation-sensitive files corrupts them. Unknown file → allow (conservative).
  const isRobotEd = (): boolean => {
    try {
      const f = fileOfEditor(ed);
      if (!f) return true;
      return isRobotFile(f);
    } catch { return true; }
  };
  const applyLines = (fn: (lines: string[]) => { changed: boolean; lines: string[] }) => {
    try {
      if (!isRobotEd()) return;
      const model = ed.getModel?.();
      if (!model) return;
      const sel = ed.getSelection?.();
      let s = 1;
      let e = model.getLineCount();
      if (sel && !sel.isEmpty()) {
        s = sel.startLineNumber;
        e = sel.endLineNumber;
      }
      if (e - s > 2000) return;
      const src: string[] = [];
      for (let ln = s; ln <= e; ln++) src.push(model.getLineContent(ln) ?? "");
      const res = fn(src);
      if (!res.changed) return;
      const edits: any[] = [];
      for (let i = 0; i < src.length; i++) {
        if (res.lines[i] !== src[i]) {
          const ln = s + i;
          edits.push({
            range: new mon.Range(ln, 1, ln, model.getLineMaxColumn(ln)),
            text: res.lines[i],
          });
        }
      }
      if (edits.length) ed.executeEdits("easyrf.celltools", edits);
    } catch { /* ignore */ }
  };
  const defs: { id: string; label: string; order: number; run: () => void }[] = [
    {
      id: "easyrf.alignCells",
      label: "Align Cells (Selection or Document)",
      order: 5,
      run: () => applyLines(alignRobotLines),
    },
    {
      id: "easyrf.toPipe",
      label: "Convert to Pipe Format",
      order: 6,
      run: () => applyLines(toPipeLines),
    },
    {
      id: "easyrf.toSpaces",
      label: "Convert to Space Format",
      order: 7,
      run: () => applyLines(toSpaceLines),
    },
    {
      id: "easyrf.duplicateTest",
      label: "Duplicate Test Under Cursor",
      order: 8,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const model = ed.getModel?.();
          const pos = ed.getPosition?.();
          if (!model || !pos) return;
          const name = getTestAtLine(model.getValue() ?? "", pos.lineNumber);
          if (name) actionsRef.current?.duplicateTest?.(name);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.organizeImports",
      label: "Organize Imports",
      order: 9,
      run: () => {
        try {
          actionsRef.current?.organizeCurrentFile?.();
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.renameVariable",
      label: "Rename Variable Under Cursor…",
      order: 10,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const model = ed.getModel?.();
          const pos = ed.getPosition?.();
          if (!model || !pos) return;
          const line: string = model.getLineContent(pos.lineNumber) ?? "";
          const found = findVariableAtCol(line, pos.column);
          if (found) actionsRef.current?.renameVariable?.(found.name);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.revealInExplorer",
      label: "Reveal in Explorer",
      order: 11,
      run: () => {
        try {
          const f = fileOfEditor(ed);
          if (f) actionsRef.current?.revealInExplorer?.(f);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.toggleWordWrap",
      label: "Toggle Word Wrap",
      order: 12,
      run: () => {
        try {
          const s = actionsRef.current?.getSettings?.();
          if (s) actionsRef.current?.updateSettings?.({ ...s, editor: { ...s.editor, wordWrap: !s.editor.wordWrap } });
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.toggleMinimap",
      label: "Toggle Minimap",
      order: 13,
      run: () => {
        try {
          const s = actionsRef.current?.getSettings?.();
          if (s) actionsRef.current?.updateSettings?.({ ...s, editor: { ...s.editor, minimap: !s.editor.minimap } });
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.addDocStub",
      label: "Add [Documentation] Stub",
      order: 14,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const model = ed.getModel?.();
          const pos = ed.getPosition?.();
          if (!model || !pos) return;
          const text: string = model.getValue() ?? "";
          if (text.length > LIMITS.featureChars) return;
          const owner = parseRobotBlocks(text)
            .filter(
              (b) =>
                (b.kind === "test" || b.kind === "keyword") && b.line <= pos.lineNumber && pos.lineNumber <= b.endLine
            )
            .sort((a, b) => b.line - a.line)[0];
          if (!owner) return;
          const next = model.getLineContent(owner.line + 1) ?? "";
          if (/^\s*\[Documentation\]/i.test(next)) return;
          ed.executeEdits("easyrf.docstub", [
            { range: new mon.Range(owner.line + 1, 1, owner.line + 1, 1), text: "    [Documentation]    \n" },
          ]);
          ed.setPosition({ lineNumber: owner.line + 1, column: 22 });
          ed.focus();
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.moveBlockUp",
      label: "Move Test/Keyword Up",
      order: 15,
      run: () => { if (isRobotEd()) moveBlock(ed, mon, -1); },
    },
    {
      id: "easyrf.moveBlockDown",
      label: "Move Test/Keyword Down",
      order: 16,
      run: () => { if (isRobotEd()) moveBlock(ed, mon, 1); },
    },
    {
      id: "easyrf.newTestHere",
      label: "New Test Case Here…",
      order: 17,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const f = fileOfEditor(ed);
          actionsRef.current?.openTestBuilder?.(f);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.newKeywordHere",
      label: "New Keyword Here…",
      order: 18,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const f = fileOfEditor(ed);
          actionsRef.current?.openBuilder?.(f);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.newLocatorHere",
      label: "New Locator Here…",
      order: 19,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const f = fileOfEditor(ed);
          (actionsRef.current as any)?.openLocatorBuilder?.(f);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.rerunFailed",
      label: "Rerun Failed Tests in File",
      order: 20,
      run: () => {
        try {
          actionsRef.current?.rerunFailedInFile?.();
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.surroundFor",
      label: "Surround With FOR Loop",
      order: 21,
      run: () => { if (isRobotEd()) surroundBlock(ed, mon, "FOR    ${item}    IN    @{ITEMS}", "END"); },
    },
    {
      id: "easyrf.surroundIf",
      label: "Surround With IF Block",
      order: 22,
      run: () => { if (isRobotEd()) surroundBlock(ed, mon, "IF    ${condition}", "END"); },
    },
    {
      id: "easyrf.surroundTry",
      label: "Surround With TRY / EXCEPT",
      order: 23,
      run: () => { if (isRobotEd()) surroundTry(ed, mon); },
    },
    {
      id: "easyrf.logVariable",
      label: "Insert Log for Variable Under Cursor",
      order: 24,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const model = ed.getModel?.();
          const pos = ed.getPosition?.();
          if (!model || !pos) return;
          const line: string = model.getLineContent(pos.lineNumber) ?? "";
          const found = findVariableAtCol(line, pos.column);
          if (found) {
            const indent = line.match(/^\s*/)?.[0] ?? "    ";
            const base = indent || "    ";
            ed.executeEdits("easyrf.logvar", [
              {
                range: new mon.Range(pos.lineNumber + 1, 1, pos.lineNumber + 1, 1),
                text: `${base}Log    ${found.name}\n`,
              },
            ]);
            ed.setPosition({ lineNumber: pos.lineNumber + 1, column: base.length + 8 + found.name.length + 1 });
            ed.focus();
          }
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.gotoNextTest",
      label: "Go to Next Test / Keyword",
      order: 25,
      run: () => { if (isRobotEd()) gotoSiblingDef(ed, 1); },
    },
    {
      id: "easyrf.gotoPrevTest",
      label: "Go to Previous Test / Keyword",
      order: 26,
      run: () => { if (isRobotEd()) gotoSiblingDef(ed, -1); },
    },
    {
      id: "easyrf.gotoMatchingControl",
      label: "Go to Matching FOR / IF / END",
      order: 27,
      run: () => { if (isRobotEd()) gotoMatchingControl(ed); },
    },
    {
      id: "easyrf.sortTests",
      label: "Sort Tests Alphabetically",
      order: 28,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const model = ed.getModel?.();
          if (!model) return;
          const text: string = model.getValue() ?? "";
          const next = sortNamedBlocks(text, "test");
          if (!next) return;
          ed.executeEdits("easyrf.sorttests", [
            { range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())), text: next },
          ]);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.sortKeywords",
      label: "Sort Keywords Alphabetically",
      order: 29,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const model = ed.getModel?.();
          if (!model) return;
          const text: string = model.getValue() ?? "";
          const next = sortNamedBlocks(text, "keyword");
          if (!next) return;
          ed.executeEdits("easyrf.sortkeywords", [
            { range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())), text: next },
          ]);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.extractKeyword",
      label: "Extract Selection to Keyword",
      order: 30,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const model = ed.getModel?.();
          const sel = ed.getSelection?.();
          if (!model || !sel || sel.isEmpty()) return;
          const s = sel.startLineNumber;
          const e = sel.endLineNumber;
          if (e - s > 200) return;
          const fresh: string = model.getValue() ?? "";
          if (fresh.length > LIMITS.featureChars) return;
          const lines = fresh.split("\n");
          const picked = lines.slice(s - 1, e);
          if (!picked.length) return;
          if (picked.some((l) => isSectionHeader(l))) return;
          if (picked.some((l) => /^[^\s#*|]/.test(l))) return; // contains a definition line
          const nonBlank = picked.filter((l) => l.trim() && !l.trim().startsWith("#"));
          if (!nonBlank.length || nonBlank.some((l) => !/^\s/.test(l))) return;
          const indentLen = Math.min(...nonBlank.map((l) => l.match(/^\s*/)![0].length));
          const baseIndent = nonBlank[0].slice(0, indentLen);
          const body = picked.map((l) => (l.trim() ? `    ${l.slice(indentLen).trimEnd()}` : ""));
          while (body.length && !body[body.length - 1].trim()) body.pop();
          if (!body.length) return;
          const name = uniqueBlockName(lines, "Extracted Keyword");
          // 1) replace the selection with a call to the new keyword.
          ed.executeEdits("easyrf.extractcall", [
            {
              range: new mon.Range(s, 1, e, model.getLineMaxColumn(e)),
              text: `${baseIndent}${name}`,
            },
          ]);
          // 2) append the stub at the end of *** Keywords *** (fresh read — lines shifted).
          const now: string[] = (model.getValue() ?? "").split("\n");
          const ins = findKeywordInsert(now);
          const prefix = ins.needSection
            ? [...(now.length && (now[now.length - 1] ?? "").trim() ? [""] : []), "*** Keywords ***"]
            : [...(ins.line > 0 && (now[ins.line - 1] ?? "").trim() ? [""] : [])];
          ed.executeEdits("easyrf.extractstub", [
            {
              range: new mon.Range(ins.line + 1, 1, ins.line + 1, 1),
              text: [...prefix, name, ...body].join("\n") + "\n",
            },
          ]);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.removeUnusedImports",
      label: "Remove Unused Imports",
      order: 31,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const model = ed.getModel?.();
          const index = lookupRef?.current?.index;
          if (!model || !index) return;
          const unused = findUnusedImports(model.getValue() ?? "", index);
          if (!unused.length) return;
          const last = model.getLineCount();
          const edits = [...unused]
            .sort((a, b) => b.line - a.line)
            .map((u) => ({
              range:
                u.line < last
                  ? new mon.Range(u.line, 1, u.line + 1, 1)
                  : new mon.Range(Math.max(1, u.line - 1), model.getLineMaxColumn(Math.max(1, u.line - 1)), u.line, model.getLineMaxColumn(u.line)),
              text: "",
            }));
          ed.executeEdits("easyrf.unusedimports", edits);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.surroundWhile",
      label: "Surround With WHILE Loop",
      order: 32,
      run: () => { if (isRobotEd()) surroundBlock(ed, mon, "WHILE    ${condition}", "END"); },
    },
    {
      id: "easyrf.surroundGroup",
      label: "Surround With GROUP",
      order: 33,
      run: () => { if (isRobotEd()) surroundBlock(ed, mon, "GROUP    ${name}", "END"); },
    },
    {
      id: "easyrf.modernizeFile",
      label: "Modernize File (Tags, Loop Aliases)",
      order: 34,
      run: () => applyLines((ls) => modernizeRfLines(ls)),
    },
    {
      id: "easyrf.duplicateKeyword",
      label: "Duplicate Keyword Under Cursor",
      order: 35,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const model = ed.getModel?.();
          const pos = ed.getPosition?.();
          if (!model || !pos) return;
          const name = getKeywordAtLine(model.getValue() ?? "", pos.lineNumber);
          if (name) actionsRef.current?.duplicateKeyword?.(name);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.joinContinuations",
      label: "Join Continuation (…) Lines",
      order: 37,
      run: () => applyLines((ls) => joinContinuations(ls)),
    },
    {
      id: "easyrf.removeUnusedKeywords",
      label: "Remove All Unused Keywords",
      order: 38,
      run: () => {
        try {
          if (!isRobotEd()) return;
          const model = ed.getModel?.();
          if (!model) return;
          const text: string = model.getValue() ?? "";
          if (!text || text.length > LIMITS.featureChars) return;
          const unused = findUnusedKeywords(text);
          if (!unused.length) return;
          const blocks = parseRobotBlocks(text);
          const ranges: { start: number; end: number }[] = [];
          for (const u of unused) {
            const b = blocks.find((x) => x.kind === "keyword" && x.line === u.line);
            if (b) ranges.push({ start: b.line, end: b.endLine });
          }
          if (!ranges.length) return;
          const last = model.getLineCount();
          const edits = [...ranges]
            .sort((a, b) => b.start - a.start)
            .map((r) => ({
              range:
                r.end < last
                  ? new mon.Range(r.start, 1, r.end + 1, 1)
                  : new mon.Range(Math.max(1, r.start - 1), model.getLineMaxColumn(Math.max(1, r.start - 1)), r.end, model.getLineMaxColumn(r.end)),
              text: "",
            }));
          ed.executeEdits("easyrf.unusedkeywords", edits);
        } catch { /* ignore */ }
      },
    },
  ];
  for (const d of defs) {
    try {
      const gateKey = actionGate(d.id);
      ed.addAction({
        id: d.id,
        label: d.label,
        contextMenuGroupId: "easyrf",
        contextMenuOrder: d.order,
        run: () => { if (!edOn(gateKey)) return; d.run(); },
      });
    } catch { /* ignore */ }
  }
}

/** Parse unified-diff hunks into SCM gutter decorations (added / modified / deleted). */
export function scmDecorations(mon: any, diffText: string, lineCount: number): any[] {
  try {
    if (!diffText) return [];
    const out: any[] = [];
    const re = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm;
    let m: RegExpExecArray | null;
    const lane = mon?.editor?.OverviewRulerLane?.Left ?? 1;
    const push = (ln: number, kind: "added" | "modified" | "deleted") => {
      if (ln < 1 || ln > lineCount) return;
      if (out.length >= 400) return;
      const color = kind === "added" ? "#34d399" : kind === "modified" ? "#fbbf24" : "#f87171";
      out.push({
        range: new mon.Range(ln, 1, ln, 1),
        options: {
          isWholeLine: true,
          linesDecorationsClassName: `easyrf-scm-${kind}`,
          overviewRuler: { color, position: lane },
        },
      });
    };
    while ((m = re.exec(diffText))) {
      const oldCount = m[2] == null ? 1 : Number(m[2]);
      const newStart = Number(m[3]);
      const newCount = m[4] == null ? 1 : Number(m[4]);
      if (newCount === 0) {
        push(Math.max(1, newStart), "deleted");
        continue;
      }
      const kind = oldCount > 0 ? "modified" : "added";
      for (let ln = newStart; ln < newStart + newCount; ln++) push(ln, kind);
    }
    return out;
  } catch {
    return [];
  }
}

/** Static RF checks: too-few keyword args, unbalanced control blocks, unknown settings. */
export type RfDiag = {
  line: number;
  startCol: number;
  endCol: number;
  message: string;
  severity: "warning" | "hint";
};

type RfIndex = {
  keywords: { name: string; source: string; docType?: string; line: number; args: string[]; doc?: string }[];
  variables?: { name: string; source: string; line: number; value: string }[];
} | null;

export type UnusedImport = { line: number; startCol: number; endCol: number; path: string };

/** Resource imports whose keywords/variables are never used in this file. Pure helper (diagnostic + quick fix + action share it). */
export function findUnusedImports(content: string, index: RfIndex): UnusedImport[] {
  const res: UnusedImport[] = [];
  if (!content || content.length > LIMITS.featureChars || !index) return res;
  const lines = content.split("\n");
  if (lines.length > LIMITS.featureLines) return res;
  const norm = (p: string) => (p ?? "").toLowerCase().replace(/\\/g, "/");
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  type Imp = { line: number; startCol: number; endCol: number; path: string };
  const imports: Imp[] = [];
  let section = "";
  let dynamic = false;
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li] ?? "";
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    const sn = matchSectionHeader(raw);
    if (sn != null) {
      const n = sn.toLowerCase();
      section = n.includes("setting")
        ? "settings"
        : n.includes("variable")
          ? "variables"
          : n.includes("task")
            ? "tasks"
            : n.includes("test")
              ? "test cases"
              : n.includes("keyword")
                ? "keywords"
                : "comments";
      continue;
    }
    if (section === "settings" && !/^\s*\.\.\./.test(raw)) {
      const cell = firstMeaningfulCell(raw);
      if (cell && /^resource$/i.test(cell.text)) {
        const cells = splitRfCells(raw);
        const ki = cells.findIndex((c) => c.startCol === cell.startCol);
        const target = ki >= 0 ? cells.slice(ki + 1).find((c) => c.text && !c.text.startsWith("#")) : undefined;
        if (target && !/[$%]/.test(target.text)) {
          imports.push({ line: li + 1, startCol: target.startCol, endCol: target.startCol + target.text.length, path: target.text });
        }
      }
      continue;
    }
    if (section !== "test cases" && section !== "tasks" && section !== "keywords") continue;
    if (/^[^\s#*|]/.test(raw) && !/^\.\.\./.test(raw) && !/^\[/.test(raw)) continue; // definition line
    if (/^\|/.test(raw)) {
      // Pipe definition (single cell) — never a call.
      const cells = splitRfCells(raw).map((c) => c.text).filter(Boolean);
      if (cells.length === 1 && !/^\.\.\.$/.test(cells[0]) && !/^\[/.test(cells[0])) continue;
    }
    // Dynamic dispatch (`${kw}` call or `Run Keyword  ${x}`) — usage can't be judged.
    const cells = splitRfCells(raw);
    const kwCell = cells[keywordCellIndex(cells)];
    if (!kwCell) continue; // e.g. pure `...` continuation row
    const kw = kwCell.text;
    if (/[$%]/.test(kw)) {
      dynamic = true;
      break;
    }
    if (/^run keyword/i.test(kw) && cells.some((c) => /[$%]/.test(c.text))) {
      dynamic = true;
      break;
    }
  }
  if (dynamic || !imports.length) return res;
  // Usage corpus: everything except the Resource import rows themselves
  // (a path like `login.resource` trivially contains the word "login").
  const importLines = new Set(imports.map((i) => i.line));
  const corpus = lines.filter((_, i) => !importLines.has(i + 1)).join("\n");
  for (const imp of imports) {
    const key = norm(imp.path);
    const kws = (index.keywords ?? []).filter((k) => k?.name && norm(k.source ?? "") === key);
    const vars = (index.variables ?? []).filter((v) => v?.name && norm(v.source ?? "") === key);
    if (!kws.length && !vars.length) continue; // file not indexed — can't judge
    let used = false;
    for (const k of kws) {
      const pat = k.name.trim().split(/\s+/).map(esc).join("\\s+");
      if (new RegExp(`(?:^|\\W)${pat}(?=\\W|$)`, "i").test(corpus)) {
        used = true;
        break;
      }
    }
    if (!used) {
      for (const v of vars) {
        if (v.name && corpus.includes(v.name)) {
          used = true;
          break;
        }
      }
    }
    if (!used) res.push(imp);
  }
  return res;
}

const CONTROL_OPEN = new Set(["FOR", "WHILE", "IF", "TRY", "GROUP"]);
const CONTROL_MID_IF = new Set(["ELSE", "ELSE IF"]);
const CONTROL_MID_TRY = new Set(["EXCEPT", "FINALLY"]);

/** Lowercase BuiltIn names, for shadowing detection (user keywords win). */
const BUILTIN_NAME_SET = new Set(BUILTIN_KEYWORDS.map((k) => (k.name ?? "").toLowerCase()));

/** Automatic (reserved) variable inners — assigning to them is a bug. */
export const RESERVED_AUTO_VARS = new Set([
  "TRUE", "FALSE", "NONE", "NULL", "EMPTY", "SPACE", "CURDIR", "TEMPDIR", "EXECDIR",
  "TEST_NAME", "TEST_TAGS", "TEST_DOCUMENTATION", "SUITE_NAME", "SUITE_SOURCE",
  "SUITE_DOCUMENTATION", "SUITE_METADATA", "LOG_LEVEL", "OUTPUT_DIR",
  "KEYWORD_STATUS", "KEYWORD_MESSAGE",
]);

/** Known `robot:`-prefixed reserved tags (RF 6+). Anything else is likely a typo. */
const ROBOT_RESERVED_TAGS = new Set([
  "robot:exit", "robot:skip", "robot:continue-on-failure", "robot:recursive-continue-on-failure",
  "robot:exclude", "robot:no-dry-run",
]);

/** A row continuing the previous one: `...  args` or `| ... | args`. */
export function isContinuationRow(line: string): boolean {
  if (/^\s*\.\.\./.test(line)) return true;
  if (/^\s*\|/.test(line)) {
    const c0 = splitRfCells(line)[0];
    return !!c0 && c0.text === "...";
  }
  return false;
}

/** A test/keyword definition row (space- or pipe-separated, at column 0). */
export function isRfDefinitionLine(line: string): boolean {
  if (!line.trim() || /^\s/.test(line)) return false;
  if (/^\|/.test(line)) {
    const cells = splitRfCells(line).map((c) => c.text).filter(Boolean);
    return cells.length === 1 && !/^\.\.\.$/.test(cells[0]) && !/^\[/.test(cells[0]);
  }
  return /^[^\s#*|]/.test(line);
}

/** Section name (lowercase key) for a 0-based line index, scanning upwards for
 *  the last `*** Section ***` header. Returns "" when none is found. Pure so
 *  Enter handling + tests share one implementation. */
export function sectionKeyAt(lines: string[], lineNo: number): string {
  try {
    for (let l = lineNo; l >= 1; l--) {
      const t = lines[l - 1] ?? "";
      const m = t.match(/^\s*\|?\s*\*{3}\s*(.+?)\s*\*{3}\s*\|?\s*$/);
      if (m) {
        const n = (m[1] ?? "").toLowerCase();
        if (n.includes("setting")) return "settings";
        if (n.includes("variable")) return "variables";
        if (n.includes("task") && !n.includes("test")) return "tasks";
        if (n.includes("test")) return "test cases";
        if (n.includes("keyword")) return "keywords";
        return "comments";
      }
    }
  } catch { /* ignore */ }
  return "";
}

/** Leading whitespace of a line (tabs/spaces, no other chars). */
function leadingIndent(line: string): string {
  const m = /^(\s*)/.exec(line ?? "");
  return m ? m[1] : "";
}

/** Indent of the nearest previous non-blank, non-comment row that is NOT a
 *  `...` continuation. Falls back to the current line indent, then "". */
function parentStepIndent(lines: string[], lineNo: number, curIndent: string): string {
  try {
    for (let l = lineNo - 1; l >= Math.max(1, lineNo - 40); l--) {
      const t = lines[l - 1] ?? "";
      if (!t.trim() || /^\s*#/.test(t)) continue;
      if (isSectionHeader(t) || isRfDefinitionLine(t)) return leadingIndent(t);
      if (isContinuationRow(t)) continue;
      return leadingIndent(t);
    }
  } catch { /* ignore */ }
  return curIndent;
}

/** Smart-Enter insert for Robot Framework (space format only; pipe format
 *  returns null so Monaco handles alignment).
 *
 *  Context-aware, never emits trailing spaces:
 *  - under keyword/test blocks it keeps step indent (no `...`),
 *  - on `...` rows it continues with bare `...` (same indent, no trailing
 *    spaces — the 4-space cells are typed, not auto-added),
 *  - empty `...` + Enter dedents to a plain step (no `...`, no spaces),
 *  - `[Arguments]/[Documentation]/...` rows continue with `...`,
 *  - FOR/WHILE/IF/TRY/GROUP openers return null (Auto-close END owns them),
 *  - END/ELSE/ELSE IF/EXCEPT/FINALLY never get a `...` prefix.
 *
 *  Returns the exact text to insert at the cursor (always starts with `\n`),
 *  or null to let Monaco handle the newline (plain Enter + Auto-indent).
 *  Cursor ends after the inserted text. Pure + unit-tested. */
export function computeSmartEnterInsert(lines: string[], lineNo: number, column: number): string | null {
  try {
    if (!Array.isArray(lines) || !Number.isFinite(lineNo) || !Number.isFinite(column)) return null;
    if (lineNo < 1 || lineNo > lines.length) return null;
    const cur = lines[lineNo - 1] ?? "";
    // Only at end of line (trailing whitespace after cursor is fine). Mid-line
    // Enter splits — let Monaco do its default split.
    const after = cur.slice(Math.max(0, column - 1));
    if (after.trim() !== "") return null;
    if (!cur.trim()) return null; // blank line: plain newline
    if (/^\s*#/.test(cur)) return null; // comment: plain newline
    if (isSectionHeader(cur) || isRfDefinitionLine(cur)) return null; // header/definition: plain + auto-indent
    if (cur.includes("|")) return null; // pipe format: Monaco alignment owns it
    const section = sectionKeyAt(lines, lineNo);
    if (section !== "test cases" && section !== "tasks" && section !== "keywords") return null;
    // FOR/WHILE/IF/TRY/GROUP openers belong to Auto-close END (inserts body + END).
    if (/^\s*(FOR|WHILE|IF|TRY|GROUP)\b/i.test(cur)) return null;
    const curIndent = leadingIndent(cur);
    // Must be indented (a step). Column-0 rows here are definitions already handled.
    if (!/^\s/.test(cur)) return null;

    // --- `...` continuation rows ---
    if (isContinuationRow(cur)) {
      const m = cur.match(/^(\s*)\.\.\.(.*)$/);
      const indent = m ? m[1] : curIndent;
      const rest = m ? m[2] : "";
      if (!rest.trim()) {
        // Empty `...` (bare marker + optional spaces): end the continuation.
        // New plain step at the parent indent — no `...`, no trailing spaces.
        const parent = parentStepIndent(lines, lineNo, curIndent);
        return `\n${parent}`;
      }
      // `...` with content: continue with bare `...` at the SAME indent.
      // No trailing spaces are added (the 4-space cells are typed, not inserted),
      // so `... END` with a single space can never be produced here.
      return `\n${indent}...`;
    }

    // --- Bracket rows (`[Arguments]`, `[Documentation]`, ...) continue with `...` ---
    if (/^\s*\[(Documentation|Arguments|Tags|Setup|Teardown|Template|Timeout|Return)\]/i.test(cur)) {
      // `...` lives one level deeper than the bracket row (e.g. 4 -> 8).
      // Tab-size aware: reuse the file's indent unit when obvious, else 4 spaces.
      const unit = curIndent.includes("\t") ? "\t" : "    ";
      return `\n${curIndent}${unit}...`;
    }

    // --- Block mids/ends + normal steps: plain new step, same indent, no `...` ---
    // Covers: sub keywords, arguments rows, FOR/IF bodies, END/ELSE/EXCEPT, etc.
    // Never prefixes END/ELSE/... with `...`, never adds trailing spaces.
    return `\n${curIndent}`;
  } catch {
    return null;
  }
}

/** Next non-blank, non-comment row at/after `from` (0-based), or "".
 * Lets call rows span blank/comment lines before their `...` continuation. */
export function nextCodeRow(lines: string[], from: number): string {
  for (let j = from; j < lines.length && j < from + 12; j++) {
    const t = lines[j] ?? "";
    if (!t.trim() || /^\s*#/.test(t)) continue;
    return t;
  }
  return "";
}

/** Minimum required positional args for well-known BuiltIn keywords.
 * Workspace keywords always win (checked first); same-file definitions
 * shadow builtins, so the table is only consulted when the name is neither. */
export const BUILTIN_MIN_ARGS: Record<string, number> = {
  "log": 1,
  "sleep": 1,
  "should be equal": 2,
  "should not be equal": 2,
  "should be equal as strings": 2,
  "should be equal as integers": 2,
  "should be equal as numbers": 2,
  "should be true": 1,
  "should be false": 1,
  "should be empty": 1,
  "should not be empty": 1,
  "should contain": 2,
  "should not contain": 2,
  "should match": 2,
  "should not match": 2,
  "should start with": 2,
  "should end with": 2,
  "should match regexp": 2,
  "should not match regexp": 2,
  "get length": 1,
  "length should be": 2,
  "get count": 2,
  "convert to string": 1,
  "convert to integer": 1,
  "convert to number": 1,
  "convert to boolean": 1,
  "evaluate": 1,
  "call method": 2,
  "set suite variable": 1,
  "set test variable": 1,
  "set global variable": 1,
  "set task variable": 1,
  "keyword should exist": 1,
  "repeat keyword": 2,
  "wait until keyword succeeds": 3,
};

/** Last body line (1-based) of the block opened at `openLine`: stops at the next
 * definition/section header or EOF, trimming trailing blanks. Pure helper for
 * the insert-END quick fix (also harness-tested). */
export function findControlBlockEnd(lines: string[], openLine: number): number {
  let end = lines.length;
  for (let j = openLine + 1; j <= lines.length; j++) {
    const t = lines[j - 1] ?? "";
    if (isSectionHeader(t)) { end = j - 1; break; }
    let isDef = /^[^\s#*|]/.test(t);
    if (!isDef && /^\|/.test(t)) {
      const parts = t.split("|").map((s) => s.trim()).filter(Boolean);
      isDef = parts.length === 1 && !/^\.\.\.$/.test(parts[0]) && !/^\[/.test(parts[0]);
    }
    if (isDef) { end = j - 1; break; }
  }
  while (end > openLine && !(lines[end - 1] ?? "").trim()) end--;
  return Math.max(end, openLine);
}

export type BufferVar = { name: string; line: number; kind: "variables" | "arguments" | "assignment" | "var" };

/** Variable names declared in this file (Variables section, [Arguments],
 * `${x}=` assignments, VAR rows). Powers buffer-local completions for names
 * the workspace index may not know yet. */
export function collectBufferVariables(content: string): BufferVar[] {
  const out: BufferVar[] = [];
  if (!content || content.length > LIMITS.featureChars) return out;
  const lines = content.split("\n");
  if (lines.length > LIMITS.featureLines) return out;
  const seen = new Set<string>();
  const push = (name: string, line: number, kind: BufferVar["kind"]) => {
    if (!name || seen.has(name)) return;
    seen.add(name);
    out.push({ name, line, kind });
    if (out.length >= 500) return;
  };
  let section = "";
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li] ?? "";
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    const sn = matchSectionHeader(raw);
    if (sn != null) {
      const n = sn.toLowerCase();
      section = n.includes("setting") ? "settings" : n.includes("variable") ? "variables" : n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : n.includes("keyword") ? "keywords" : "";
      continue;
    }
    if (/^\s*\.\.\./.test(raw)) continue;
    const cells = splitRfCells(raw);
    if (!cells.length) continue;
    if (section === "variables") {
      const m = /^([$@&%]\{[^}]+\})$/.exec(cells[0].text);
      if (m) push(m[1], li + 1, "variables");
      continue;
    }
    if (section !== "test cases" && section !== "tasks" && section !== "keywords") continue;
    const ki = keywordCellIndex(cells);
    const kw = cells[ki]?.text ?? "";
    if (/^\[arguments\]$/i.test(kw)) {
      for (const c of cells.slice(ki + 1)) {
        if (!c.text || c.text.startsWith("#")) break;
        const base = c.text.split("=")[0].trim();
        if (/^[$@&%]\{[^}]+\}$/.test(base)) push(base, li + 1, "arguments");
      }
      continue;
    }
    const am = /^([$@&%]\{[^}]+\})=$/.exec(cells[0].text);
    if (am) {
      push(am[1], li + 1, "assignment");
      continue;
    }
    if (/^VAR$/i.test(cells[0].text) && cells[1] && /^[$@&%]\{[^}]+\}$/.test(cells[1].text)) {
      push(cells[1].text, li + 1, "var");
    }
  }
  return out;
}

/** Apply safe legacy modernizations: `Default/Force Tags` → `Test Tags`,
 * bare `Exit/Continue For Loop` → `BREAK`/`CONTINUE`. Section-aware so a test
 * literally named "Default Tags" is never touched. */
export function modernizeRfLines(lines: string[]): { changed: boolean; lines: string[] } {
  let changed = false;
  let section = "";
  const out = lines.map((raw) => {
    const sn = matchSectionHeader(raw);
    if (sn != null) {
      const n = sn.toLowerCase();
      section = n.includes("setting") ? "settings" : n.includes("variable") ? "variables" : n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : n.includes("keyword") ? "keywords" : "";
      return raw;
    }
    if (section === "settings" && !/^\s*\.\.\./.test(raw)) {
      const m = raw.match(/^(\s*\|?\s*)(Default Tags|Force Tags)(\s*(\|| {2,}|\t|$))/i);
      if (m) {
        changed = true;
        return `${m[1]}Test Tags${m[3]}${raw.slice((m[1] + m[2] + m[3]).length)}`;
      }
      return raw;
    }
    if ((section === "test cases" || section === "tasks" || section === "keywords") && /^\s/.test(raw)) {
      const m = raw.match(/^(\s+)(Exit|Continue) For Loop((?: {2,}|\t)#.*)?$/i);
      if (m) {
        changed = true;
        return `${m[1]}${m[2].toLowerCase() === "exit" ? "BREAK" : "CONTINUE"}${m[3] ?? ""}`;
      }
    }
    return raw;
  });
  return { changed, lines: out };
}

/** All cells of an RF line with 1-based column spans (space- or pipe-separated). */
export function splitRfCells(line: string): { text: string; startCol: number }[] {
  const cells: { text: string; startCol: number }[] = [];
  if (line.includes("|")) {
    let col = 1;
    for (const part of line.split("|")) {
      const s = part.search(/\S/);
      if (s >= 0 && part.trim()) cells.push({ text: part.trim(), startCol: col + s + 1 });
      col += part.length + 1;
    }
    return cells;
  }
  const re = /( {2,}|\t)/g;
  let last = 0;
  let mm: RegExpExecArray | null;
  const push = (chunk: string, off: number) => {
    const s = chunk.search(/\S/);
    if (s >= 0 && chunk.trim()) cells.push({ text: chunk.trim(), startCol: off + s + 1 });
  };
  while ((mm = re.exec(line))) {
    push(line.slice(last, mm.index), last);
    last = mm.index + mm[0].length;
  }
  push(line.slice(last), last);
  return cells;
}

/** Index of the keyword cell: skips assignments, `...`, empties and one BDD prefix. */
export function keywordCellIndex(cells: { text: string }[]): number {
  let i = 0;
  while (
    i < cells.length &&
    (/^[$@&%]\{[^{}]*\}=$/.test(cells[i].text) || cells[i].text === "..." || cells[i].text === "")
  ) {
    i++;
  }
  if (i < cells.length && ROBOT_BDD.some((b) => b.toLowerCase() === cells[i].text.toLowerCase())) i++;
  while (i < cells.length && (cells[i].text === "..." || cells[i].text === "")) i++;
  return i;
}

/** Browser keywords whose arguments (including `...` continuations) are JavaScript. */
const JS_EVAL_NAMES = new Set([
  ...JS_EVAL_KEYWORDS.map((k) => k.toLowerCase()),
  "execute async javascript",
]);

/** True when the keyword name runs embedded JavaScript (Browser library). */
export function isJsEvalKeyword(name: string): boolean {
  return JS_EVAL_NAMES.has((name ?? "").trim().toLowerCase());
}

/** 1-based line of the call row owning `lineNo` when that row runs JavaScript, else -1.
 * The row itself counts (its function cell is JS); `...` continuations resolve to
 * their parent call row. Anything else (blank, definition, other keyword) is -1. */
export function findJsEvalRootLine(lines: string[], lineNo: number): number {
  if (!lines || lineNo < 1 || lineNo > lines.length || lines.length > LIMITS.featureLines) return -1;
  const cur = lines[lineNo - 1] ?? "";
  if (!cur.trim() || /^\s*#/.test(cur) || isSectionHeader(cur)) return -1;
  // Walk up over `...` continuation rows (and blank/comment gaps) to the call row.
  let i = lineNo - 1;
  let guard = 0;
  while (i >= 0 && guard < 80) {
    const t = lines[i] ?? "";
    if (isContinuationRow(t) || !t.trim() || /^\s*#/.test(t)) {
      i--;
      guard++;
      continue;
    }
    break;
  }
  if (i < 0) return -1;
  const root = lines[i] ?? "";
  if (isSectionHeader(root)) return -1;
  if (/^\s*\|/.test(root)) {
    // Pipe form: a single non-empty cell is a definition, never a call.
    const pcs = root.split("|").map((s) => s.trim()).filter(Boolean);
    if (pcs.length <= 1) return -1;
  } else if (!/^\s/.test(root)) {
    return -1; // space format: definitions live at column 0
  }
  if (isContinuationRow(root)) return -1;
  const cells = splitRfCells(root);
  const kw = cells[jsKeywordCellIndex(cells)]?.text ?? "";
  if (!kw || !isJsEvalKeyword(kw)) return -1;
  return i + 1;
}

// Statement starters that are unambiguously JavaScript (case-sensitive — JS is).
const JS_STMT_START =
  /^(const|let|var|function|return|if|else|for|while|do|switch|case|default|break|continue|try|catch|finally|throw|new|delete|typeof|instanceof|await|async|yield|class|extends|static|super|this)\b/;
// An RF named argument (`arg=@{args}`, `timeout=10s`); JS code rarely looks like this.
const JS_NAMED_ARG = /^[A-Za-z_][A-Za-z0-9_]*\s*=/;

/** Like keywordCellIndex, but also skips a bare `${x}` assignment cell without
 * `=` (Robot allows both `${x}=` and `${x}` as the assignment target). */
function jsKeywordCellIndex(cells: { text: string; startCol: number }[]): number {
  let ki = keywordCellIndex(cells);
  if (/^[$@&%]\{[^{}]*\}$/.test(cells[ki]?.text ?? "") && ki + 1 < cells.length) ki += 1;
  return ki;
}

/** Classify one cell of a JS-eval call: true = JavaScript code, false = RF named arg. */
function isJsCodeCell(text: string, isFunctionCell: boolean): boolean {
  const t = (text ?? "").trim();
  if (!t) return true;
  if (JS_STMT_START.test(t)) return true;
  if (t.includes("=>") || t.includes(";")) return true;
  if (/^[(){}[\]]/.test(t)) return true;
  if (JS_NAMED_ARG.test(t)) return false;
  return isFunctionCell;
}

export type JsCompletionContext = {
  inJs: boolean;
  /** JS identifier chain immediately before the cursor ("" when empty). */
  prefix: string;
  /** Object before the last dot when completing a member (`document.|`). */
  memberBase: string | null;
  /** Partial member name after the last dot. */
  memberPrefix: string;
};

const JS_NO_CTX: JsCompletionContext = { inJs: false, prefix: "", memberBase: null, memberPrefix: "" };

function jsPrefixOf(cellTextBeforeCursor: string): Pick<JsCompletionContext, "prefix" | "memberBase" | "memberPrefix"> {
  const m = cellTextBeforeCursor.match(/[A-Za-z_$][A-Za-z0-9_$]*(\.[A-Za-z0-9_$]*)*\.?$/);
  const prefix = m ? m[0] : "";
  const dot = prefix.lastIndexOf(".");
  if (dot >= 0) {
    return { prefix, memberBase: prefix.slice(0, dot) || null, memberPrefix: prefix.slice(dot + 1) };
  }
  return { prefix, memberBase: null, memberPrefix: "" };
}

/** Are we typing JavaScript at (lineNo, column) — the function cell of an
 * Evaluate/Execute JavaScript (or Wait For Function) call, or a `...`
 * continuation row that continues its function body? Named-arg cells
 * (`arg=@{args}`) and the selector cell are NOT JavaScript. */
export function getJsCompletionContext(content: string, lineNo: number, column: number): JsCompletionContext {
  if (!content || content.length > LIMITS.featureChars) return JS_NO_CTX;
  const lines = content.split("\n");
  if (lines.length > LIMITS.featureLines || lineNo < 1 || lineNo > lines.length) return JS_NO_CTX;
  const rootLine = findJsEvalRootLine(lines, lineNo);
  if (rootLine < 0) return JS_NO_CTX;
  const root = lines[rootLine - 1] ?? "";
  const rootCells = splitRfCells(root);
  const rootKi = jsKeywordCellIndex(rootCells);
  const kw = (rootCells[rootKi]?.text ?? "").trim().toLowerCase();
  if (!isJsEvalKeyword(kw)) return JS_NO_CTX;
  // Wait For Function takes the function first; Evaluate/Execute take selector, then function.
  const jsOffset = kw === "wait for function" ? 0 : 1;
  const line = lines[lineNo - 1] ?? "";
  const col = Math.max(1, Math.min(column, line.length + 1));

  const cellAt = (cells: { text: string; startCol: number }[]): number => {
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k];
      if (col >= c.startCol && col <= c.startCol + c.text.length) return k;
    }
    return -1;
  };

  if (lineNo === rootLine) {
    const cells = rootCells;
    const ci = cellAt(cells);
    if (ci < 0) {
      // Separator gap (or past EOL): JS only at/after the function position.
      let insertAt = cells.length;
      for (let k = 0; k < cells.length; k++) {
        if (cells[k].startCol > col) {
          insertAt = k;
          break;
        }
      }
      if (insertAt - rootKi - 1 < jsOffset) return JS_NO_CTX;
      return { inJs: true, prefix: "", memberBase: null, memberPrefix: "" };
    }
    if (ci <= rootKi) return JS_NO_CTX;
    const argPos = ci - rootKi - 1;
    if (argPos < jsOffset) return JS_NO_CTX; // keyword / selector cell
    const cell = cells[ci];
    if (!isJsCodeCell(cell.text, argPos === jsOffset)) return JS_NO_CTX;
    return { inJs: true, ...jsPrefixOf(line.slice(cell.startCol - 1, col - 1)) };
  }

  // Continuation row of the JS call: `...` marker cell itself is RF, the rest is
  // JS unless it looks like an RF named argument (`arg=@{args}`).
  if (!isContinuationRow(line)) return JS_NO_CTX;
  const cells = splitRfCells(line);
  const ci = cellAt(cells);
  if (ci >= 0 && cells[ci].text === "...") return JS_NO_CTX;
  if (ci < 0) return { inJs: true, prefix: "", memberBase: null, memberPrefix: "" };
  const cell = cells[ci];
  if (!isJsCodeCell(cell.text, true)) return JS_NO_CTX;
  return { inJs: true, ...jsPrefixOf(line.slice(cell.startCol - 1, col - 1)) };
}

/** True when the 0-based row is JavaScript code of an Evaluate/Execute JavaScript
 * call (function continuation or named-arg continuation). Diagnostics must not
 * validate those rows as Robot keyword calls. The parent call row itself is a
 * real Robot call and is NOT skipped. */
export function isJsCodeRow(lines: string[], idx: number): boolean {
  if (!lines || idx < 0 || idx >= lines.length) return false;
  const raw = lines[idx] ?? "";
  if (!isContinuationRow(raw)) return false;
  return findJsEvalRootLine(lines, idx + 1) > 0;
}

/** Replace embedded-JS code cells with spaces (length-preserving) so prose
 * checkers (spellcheck) never see JavaScript as English words. Geometry is
 * untouched, so line/column results still map 1:1 to the real file.
 * `...` continuations of a JS call are blanked whole (they hold no prose);
 * on the parent call row only the JS function cells are blanked. */
export function maskJsCode(content: string): string {
  if (!content || content.length > LIMITS.featureChars) return content;
  const lines = content.split("\n");
  if (lines.length > LIMITS.featureLines) return content;
  const blank = (s: string) => " ".repeat(s.length);
  const out = lines.map((raw, idx) => {
    if (!raw.trim() || raw.length > 600) return raw; // spellcheck skips these anyway
    if (isJsCodeRow(lines, idx)) return blank(raw);
    if (findJsEvalRootLine(lines, idx + 1) !== idx + 1) return raw; // not a JS parent row
    const cells = splitRfCells(raw);
    const ki = jsKeywordCellIndex(cells);
    const kw = (cells[ki]?.text ?? "").trim().toLowerCase();
    if (!isJsEvalKeyword(kw)) return raw;
    const jsFirst = ki + 1 + (kw === "wait for function" ? 0 : 1);
    let masked = raw;
    for (let ci = jsFirst; ci < cells.length; ci++) {
      const cell = cells[ci];
      if (cell.text.startsWith("#")) break;
      if (!isJsCodeCell(cell.text, ci === jsFirst)) continue;
      masked = masked.slice(0, cell.startCol - 1) + blank(cell.text) + masked.slice(cell.startCol - 1 + cell.text.length);
    }
    return masked;
  });
  return out.join("\n");
}

function firstMeaningfulCell(line: string): { text: string; startCol: number } | null {
  const cells = splitRfCells(line);
  const i = keywordCellIndex(cells);
  return cells[i] ?? null;
}

/** All test/task/keyword definition names (space- and pipe-separated), lowercase. */
export function collectBlockNames(lines: string[]): Set<string> {
  const names = new Set<string>();
  let sec = "";
  for (const r of lines) {
    const sn = matchSectionHeader(r);
    if (sn != null) {
      const n = sn.toLowerCase();
      sec = n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : n.includes("keyword") ? "keywords" : "";
      continue;
    }
    if (sec !== "test cases" && sec !== "tasks" && sec !== "keywords") continue;
    const trimmed = r.trim();
    if (!trimmed || trimmed.startsWith("#") || /^\.\.\./.test(r) || /^\[/.test(trimmed)) continue;
    if (/^\|/.test(r)) {
      const cells = splitRfCells(r).map((c) => c.text).filter(Boolean);
      if (cells.length === 1 && !/^\.\.\.$/.test(cells[0])) names.add(cells[0].toLowerCase());
    } else if (/^[^\s#*|]/.test(r)) {
      names.add(trimmed.toLowerCase());
    }
  }
  return names;
}

/** Free variation of `base` (`base`, `base 2`, …) avoiding existing block names. */
export function uniqueBlockName(lines: string[], base: string): string {
  const taken = collectBlockNames(lines);
  const clean = (base.trim() || "New Keyword").replace(/\s+/g, " ");
  if (!taken.has(clean.toLowerCase())) return clean;
  for (let i = 2; i < 1000; i++) {
    const cand = `${clean} ${i}`;
    if (!taken.has(cand.toLowerCase())) return cand;
  }
  return `${clean} ${Date.now() % 100000}`;
}

/** Where to insert a new keyword stub: 0-based line index, pipe style, section-missing flag. */
export function findKeywordInsert(lines: string[]): { line: number; piped: boolean; needSection: boolean } {
  let header = -1;
  for (let i = 0; i < lines.length; i++) {
    const sn = matchSectionHeader(lines[i]);
    if (sn != null && sn.toLowerCase().includes("keyword")) { header = i; break; }
  }
  if (header === -1) {
    const piped = lines.some((l) => /^\s*\|/.test(l) && /\S/.test(l));
    return { line: lines.length, piped, needSection: true };
  }
  let idx = lines.length;
  for (let i = header + 1; i < lines.length; i++) {
    if (matchSectionHeader(lines[i]) != null) { idx = i; break; }
  }
  while (idx - 1 > header && !(lines[idx - 1] ?? "").trim()) idx--;
  const piped = lines.slice(header + 1, idx).some((l) => /^\s*\|/.test(l) && /\S/.test(l));
  return { line: idx, piped, needSection: false };
}

/** Minimal runnable keyword stub (`No Operation` is a BuiltIn keyword). */
export function buildKeywordStub(name: string, piped: boolean): string[] {
  return piped ? [`| ${name} |`, "|    No Operation |"] : [name, "    No Operation"];
}

/** Naming conventions: test/keyword headers read `Like This`; variable names
 * read `like_this`. Pure helpers behind the naming quickfix. */

/** True when a test/keyword header is not Title Case (lowercase word start
 * or snake_case separator). Names containing variables are left alone. */
export function needsTitleCaseName(name: string): boolean {
  if (!name || !name.trim()) return false;
  const t = name.trim();
  if (/[$@&%{]/.test(t)) return false;
  if (/_/.test(t)) return true;
  return /(^|\s)[a-z]/.test(t);
}

/** `login_test` → `Login Test`; `API test` → `API Test` (acronyms kept). */
export function toTitleCaseName(name: string): string {
  return name
    .trim()
    .replace(/[_-]+/g, " ")
    .split(/(\s+)/)
    .map((part) => (/^\s*$/.test(part) ? part : part.replace(/^[a-z]/, (c) => c.toUpperCase())))
    .join("");
}

/** True when a `${...}` / `@{...}` / `&{...}` definition name is not
 * snake_case. `%{...}` env names stay UPPER_SNAKE by convention. */
export function needsSnakeVarName(cell: string): boolean {
  const m = /^\s*([$@&])\{([^}]*)\}\s*$/.exec(cell);
  if (!m || !m[2].trim()) return false;
  return /[A-Z\s\-]/.test(m[2]);
}

/** `${My Var}` → `${my_var}` (sigil and braces preserved). */
export function toSnakeVarName(cell: string): string {
  const lead = cell.match(/^\s*/)?.[0] ?? "";
  const trail = cell.match(/\s*$/)?.[0] ?? "";
  const m = /([$@&])\{([^}]*)\}/.exec(cell);
  if (!m) return cell;
  const inner = m[2].trim().replace(/[\s\-]+/g, "_").replace(/[^A-Za-z0-9_]/g, "").toLowerCase();
  if (!inner) return cell;
  return `${lead}${m[1]}{${inner}}${trail}`;
}

/** Sort test (or keyword) blocks alphabetically within their section. Null when nothing to do. */
export function sortNamedBlocks(original: string, kind: "test" | "keyword"): string | null {
  if (!original || original.length > LIMITS.featureChars) return null;
  const lines = original.split("\n");
  if (lines.length > LIMITS.featureLines) return null;
  const all = parseRobotBlocks(original);
  const blocks = all.filter((b) => b.kind === kind);
  if (blocks.length < 2) return null;
  const sections = all.filter((b) => b.kind === "section");
  const groups = new Map<number, typeof blocks>();
  for (const b of blocks) {
    let owner = -1;
    for (const s of sections) {
      if (s.line < b.line) owner = s.line;
      else break;
    }
    const arr = groups.get(owner) ?? [];
    arr.push(b);
    groups.set(owner, arr);
  }
  let changed = false;
  const edits: { start: number; end: number; text: string }[] = [];
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const sorted = [...g].sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    if (sorted.every((b, i) => b.line === g[i].line)) continue;
    changed = true;
    const texts = sorted.map((b) => lines.slice(b.line - 1, b.endLine).join("\n"));
    g.forEach((b, i) => edits.push({ start: b.line, end: b.endLine, text: texts[i] }));
  }
  if (!changed) return null;
  edits.sort((a, b) => b.start - a.start);
  for (const e of edits) {
    lines.splice(e.start - 1, e.end - e.start + 1, e.text);
  }
  return lines.join("\n");
}

export function computeRfDiagnostics(content: string, index: RfIndex): RfDiag[] {
  const out: RfDiag[] = [];
  if (!content || content.length > LIMITS.featureChars || !index) return out;
  const lines = content.split("\n");
  if (lines.length > LIMITS.featureLines) return out;
  const byName = new Map<string, { required: number; total: number }[]>();
  const allNames = new Set<string>();
  for (const k of index.keywords ?? []) {
    if (!k?.name) continue;
    const key = k.name.toLowerCase();
    allNames.add(key);
    const src = (k.source ?? "").toLowerCase();
    if (src.endsWith(".py") || src.endsWith(".pyw")) continue; // py defaults are stripped — can't judge
    const req = (k.args ?? []).filter((a) => !a.includes("=")).length;
    const total = (k.args ?? []).length;
    const arr = byName.get(key) ?? [];
    arr.push({ required: req, total });
    byName.set(key, arr);
  }
  for (const b of [...BUILTIN_KEYWORDS, ...BROWSER_KEYWORDS, ...API_KEYWORDS]) {
    if (b?.name) allNames.add(b.name.toLowerCase());
  }
  const checkKnownKw = (lineNo: number, value: { text: string; startCol: number } | undefined, kind: string) => {
    if (!value || !value.text || value.text.toUpperCase() === "NONE") return;
    if (value.text.includes("$")) return; // variable — resolved at runtime
    if (!allNames.has(value.text.toLowerCase())) {
      out.push({
        line: lineNo,
        startCol: value.startCol,
        endCol: value.startCol + value.text.length,
        message: `Unknown ${kind} "${value.text}".`,
        severity: "warning",
      });
    }
  };
  const checkTemplate = (lineNo: number, value: { text: string; startCol: number } | undefined) =>
    checkKnownKw(lineNo, value, "template keyword");
  const checkTimeout = (lineNo: number, value: { text: string; startCol: number } | undefined) => {
    if (!value) return;
    const t = value.text.trim();
    if (!t || t.toUpperCase() === "NONE" || t.includes("$")) return; // cleared, or resolved at runtime
    if (!/\d/.test(t)) {
      out.push({
        line: lineNo,
        startCol: value.startCol,
        endCol: value.startCol + value.text.length,
        message: `Timeout "${value.text}" has no duration — use e.g. "1 minute", "30s", or "NONE".`,
        severity: "warning",
      });
    }
  };
  // Buffer-local keyword names (a file may call keywords defined later in itself).
  // Pre-pass: collect every keyword definition so forward calls resolve.
  // Handles space- and pipe-separated rows (pipe rows look like `| Name |`).
  const bufferKws = new Set<string>();
  {
    let sec = "";
    for (const r of lines) {
      const secName = matchSectionHeader(r);
      if (secName != null) {
        sec = secName.toLowerCase().includes("keyword") ? "keywords" : "";
        continue;
      }
      if (sec !== "keywords") continue;
      const trimmed = r.trim();
      if (!trimmed || trimmed.startsWith("#") || /^\.\.\./.test(r) || /^\[/.test(trimmed)) continue;
      let nm: string | null = null;
      if (/^\|/.test(r)) {
        // Pipe definition at column 0 with exactly one non-empty cell.
        const cells = splitRfCells(trimmed).map((c) => c.text).filter(Boolean);
        if (cells.length === 1 && !/^\.\.\.$/.test(cells[0])) nm = cells[0];
      } else if (/^[^\s#*|]/.test(r)) {
        nm = trimmed;
      }
      if (nm) bufferKws.add(nm.toLowerCase());
    }
  }
  // Tests using a template: their body rows are arguments, not keyword calls.
  // Pre-scanned (order-independent) so call validation can skip them.
  const templatedTests = new Set<string>();
  {
    let suiteT = "";
    const perTest = new Map<string, string>();
    const testNames: string[] = [];
    let sec = "";
    let cur: string | null = null;
    for (const r of lines) {
      const secName = matchSectionHeader(r);
      if (secName != null) {
        const n = secName.toLowerCase();
        sec = n.includes("setting") ? "settings" : n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : "";
        cur = null;
        continue;
      }
      if (sec === "settings" && !isContinuationRow(r)) {
        const c = firstMeaningfulCell(r);
        if (c && /^(suite|test|task) template$/i.test(c.text)) {
          const cells = splitRfCells(r);
          const ki = cells.findIndex((x) => x.startCol === c.startCol);
          const v = ki >= 0 ? cells.slice(ki + 1).find((x) => x.text && !x.text.startsWith("#")) : undefined;
          if (!suiteT && v && v.text && v.text.toUpperCase() !== "NONE" && !v.text.includes("$")) suiteT = v.text;
        }
        continue;
      }
      if (sec !== "test cases" && sec !== "tasks") continue;
      const trimmed = r.trim();
      if (!trimmed || trimmed.startsWith("#") || /^\s*\.\.\./.test(r)) continue;
      let isDef = false;
      let nm: string | null = null;
      if (/^\|/.test(r)) {
        const cells = splitRfCells(r).map((c) => c.text).filter(Boolean);
        if (cells.length === 1 && !/^\.\.\.$/.test(cells[0]) && !/^\[/.test(cells[0])) {
          isDef = true;
          nm = cells[0];
        }
      } else if (/^[^\s#*|]/.test(r)) {
        isDef = true;
        nm = trimmed;
      }
      if (isDef) {
        cur = nm ? nm.toLowerCase() : null;
        if (cur) testNames.push(cur);
        continue;
      }
      if (!cur) continue;
      const fc = firstMeaningfulCell(r);
      if (fc && /^\[template\]$/i.test(fc.text)) {
        const cells = splitRfCells(r);
        const ai = cells.findIndex((x) => /^\[template\]$/i.test(x.text));
        const v = ai >= 0 ? cells.slice(ai + 1).find((x) => x.text && !x.text.startsWith("#")) : undefined;
        perTest.set(cur, v && v.text && v.text.toUpperCase() !== "NONE" && !v.text.includes("$") ? v.text : "");
      }
    }
    for (const t of testNames) {
      const tmpl = perTest.has(t) ? perTest.get(t)! : suiteT;
      if (tmpl) templatedTests.add(t);
    }
  }
  // Library aliases (`AS` / `WITH NAME`) — bare calls to their keywords are invalid.
  const aliasToTarget = new Map<string, string>();
  const targetToAlias = new Map<string, string>();
  for (const a of collectLibraryAliases(content)) {
    const key = a.alias.toLowerCase();
    const tgt = a.target.toLowerCase().replace(/\\/g, "/");
    if (!aliasToTarget.has(key)) aliasToTarget.set(key, a.target);
    if (!targetToAlias.has(tgt)) targetToAlias.set(tgt, a.alias);
  }
  // Keyword name → defining sources (only built when aliases exist anywhere).
  let kwSourceMap: Map<string, string[]> | null = null;
  if (aliasToTarget.size) {
    kwSourceMap = new Map();
    for (const k of index.keywords ?? []) {
      if (!k?.name || /[$@&%]/.test(k.name)) continue;
      const lk = k.name.toLowerCase();
      const arr = kwSourceMap.get(lk) ?? [];
      arr.push((k.source ?? "").toLowerCase().replace(/\\/g, "/"));
      kwSourceMap.set(lk, arr);
    }
  }
  // Embedded-argument keywords ("Login as ${user}") become fuzzy whole-cell patterns.
  const embeddedPatterns: { re: RegExp; name: string }[] = [];
  for (const k of index.keywords ?? []) {
    if (!k?.name || !/[$@&%]\{/.test(k.name)) continue;
    const parts = k.name.split(/[$@&%]\{[^}]*\}/);
    const esc = parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    try {
      embeddedPatterns.push({ re: new RegExp(`^${esc.join(".+?")}$`, "i"), name: k.name });
    } catch { /* ignore bad patterns */ }
    if (embeddedPatterns.length >= 200) break;
  }
  const suggestSimilar = (name: string): string | null => {
    const low = name.toLowerCase();
    if (low.length < 2) return null;
    let fallback: string | null = null;
    let checked = 0;
    for (const cand of allNames) {
      if (++checked > 3000) break;
      if (cand.length < 3 || cand === low) continue; // exact hits never reach here; 1–2 chars are noise
      if (cand.startsWith(low) || low.startsWith(cand)) return cand;
      if (fallback == null && cand.includes(low)) fallback = cand;
    }
    if (fallback) return fallback;
    for (const cand of bufferKws) {
      if (cand.length < 3) continue;
      if (cand.includes(low) || low.includes(cand)) return cand;
    }
    return null;
  };
  let section = "";
  let suiteTemplate = ""; // Test/Task Template setting value (for per-row arg checks)
  let currentDef = ""; // lowercase name of the test/keyword block being scanned
  let seenTests = new Map<string, number>();
  let seenKws = new Map<string, number>();
  let seenVars = new Map<string, number>();
  let seenImports = new Map<string, number>();
  let seenSettings = new Map<string, number>();
  let seenTags = new Map<string, number>();
  let maxRank = -1;
  let maxRankName = "";
  const stack: { type: string; line: number; elseSeen?: boolean }[] = [];
  const isControlLine = (first: string | null) => first != null && /^(FOR|WHILE|IF|ELSE|ELSE IF|TRY|EXCEPT|FINALLY|END|GROUP|BREAK|CONTINUE|RETURN|SKIP|AS|IN)$/i.test(first);
  for (let li = 0; li < lines.length; li++) {
    const lineNo = li + 1;
    const raw = lines[li] ?? "";
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    // Unclosed variable opener (`${x` without `}`) — almost always a typo.
    {
      let code = raw;
      if (code.includes("|")) {
        code = code
          .split("|")
          .filter((c) => c.trim() && !c.trim().startsWith("#"))
          .join(" | ");
      } else {
        code = code.split(/(?: {2,}|\t)#/)[0];
      }
      // A backslash-escaped opener (`\${x`) is literal text, not a variable.
      code = code.replace(/\\[$@&%](?=\{)/g, (m) => " ".repeat(m.length));
      // Empty `${}` can never resolve — always a typo.
      const emptyM = /[$@&%]\{\}/.exec(code);
      if (emptyM && raw.length <= 500) {
        out.push({
          line: lineNo,
          startCol: emptyM.index + 1,
          endCol: emptyM.index + 3,
          message: `Empty variable name "${emptyM[0]}" — write the name inside the braces.`,
          severity: "warning",
        });
        if (out.length >= 200) return out;
      }
      let stripped = code;
      for (let i = 0; i < 3; i++) {
        const next = stripped.replace(/[$@&%]\{[^{}]*\}/g, (m) => " ".repeat(m.length));
        if (next === stripped) break;
        stripped = next;
      }
      const openM = /[$@&%]\{/.exec(stripped);
      if (openM && raw.length <= 500) {
        out.push({
          line: lineNo,
          startCol: openM.index + 1,
          endCol: openM.index + 3,
          message: `Unclosed variable: "${stripped.slice(openM.index, openM.index + 2)}…" is missing its closing "}".`,
          severity: "warning",
        });
        if (out.length >= 200) return out;
      }
    }
    // Invisible characters (zero-width spaces, stray BOM, soft hyphens) silently
    // break names and values — you can't see them, so the editor points them out.
    {
      const invRe = /[\u200B-\u200F\uFEFF\u00AD]/g;
      let invM: RegExpExecArray | null;
      while ((invM = invRe.exec(raw))) {
        if (invM[0] === "\uFEFF" && lineNo === 1 && invM.index === 0) continue; // legal file-start BOM
        const cp = invM[0].codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0");
        out.push({
          line: lineNo,
          startCol: invM.index + 1,
          endCol: invM.index + 2,
          message: `Invisible character U+${cp} here — it can silently break names and values.`,
          severity: "warning",
        });
        if (out.length >= 200) return out;
        break; // one pointer per line is enough
      }
    }
    if (/^\s*\.\.\./.test(raw) || isContinuationRow(raw)) {
      // A continuation must continue something — flag it after a section header,
      // at BOF, or right after a definition (which opens a block, not a call).
      let prev = li - 1;
      while (prev >= 0 && (!lines[prev].trim() || /^\s*#/.test(lines[prev]))) prev--;
      const pLine = prev >= 0 ? lines[prev] : "";
      if (!pLine || isSectionHeader(pLine) || isRfDefinitionLine(pLine)) {
        out.push({
          line: lineNo,
          startCol: 1,
          endCol: Math.max(2, raw.length + 1),
          message: "Continuation `...` has no preceding row to continue.",
          severity: "hint",
        });
        if (out.length >= 200) return out;
      }
    }
    // Legacy `:FOR` loop syntax was removed from Robot Framework — flag it anywhere indented.
    if (/^\s/.test(raw)) {
      const legacyFor = firstMeaningfulCell(raw);
      if (legacyFor && /^:\s?FOR$/i.test(legacyFor.text)) {
        out.push({
          line: lineNo,
          startCol: legacyFor.startCol,
          endCol: legacyFor.startCol + legacyFor.text.length,
          message: "Old `:FOR` loop syntax is no longer supported — use `FOR ... END` instead.",
          severity: "warning",
        });
        if (out.length >= 200) return out;
        continue; // the legacy warning covers it — no further checks on this row
      }
    }
    const secName = matchSectionHeader(raw);
    if (secName != null) {
      const n = secName.toLowerCase();
      section = n.includes("setting")
        ? "settings"
        : n.includes("variable")
          ? "variables"
          : n.includes("task")
            ? "tasks"
            : n.includes("test")
              ? "test cases"
              : n.includes("keyword")
                ? "keywords"
                : "comments";
      seenTests = new Map<string, number>();
      seenKws = new Map<string, number>();
      seenVars = new Map<string, number>();
      seenImports = new Map<string, number>();
      seenSettings = new Map<string, number>();
      seenTags = new Map<string, number>();
      currentDef = "";
      // Unrecognized headers (typos like `*** Test ***`) — flag the name itself.
      if (!/^(settings?|variables?|test cases?|test case|tasks?|task|keywords?|keyword|comments?|comment)$/i.test(secName.trim())) {
        out.push({
          line: lineNo,
          startCol: 1,
          endCol: Math.max(2, raw.length + 1),
          message: `Unknown section "*** ${secName.trim()} ***" — expected Settings, Variables, Test Cases, Tasks, Keywords or Comments.`,
          severity: "warning",
        });
        if (out.length >= 200) return out;
      }
      // Canonical order: Settings → Variables → Tests/Tasks → Keywords (Comments free).
      const rank = section === "settings" ? 0 : section === "variables" ? 1 : section === "test cases" || section === "tasks" ? 2 : section === "keywords" ? 3 : -1;
      if (rank >= 0) {
        if (rank < maxRank) {
          out.push({
            line: lineNo,
            startCol: 1,
            endCol: Math.max(2, raw.length + 1),
            message: `*** ${secName.trim()} *** is usually placed before *** ${maxRankName} ***.`,
            severity: "hint",
          });
          if (out.length >= 200) return out;
        } else if (rank > maxRank) {
          maxRank = rank;
          maxRankName = secName.trim();
        }
      }
      continue;
    }
    // Unknown settings (first cell of *** Settings ***).
    if (section === "settings" && !/^\s*\.\.\./.test(raw)) {
      const cell = firstMeaningfulCell(raw);
      if (cell && !cell.text.startsWith("[") && !cell.text.startsWith("#") && !cell.text.startsWith("...")) {
        const known = ROBOT_SETTINGS.some((s) => s.toLowerCase() === cell.text.toLowerCase());
        if (!known && /^[A-Za-z]/.test(cell.text)) {
          const low = cell.text.toLowerCase();
          const sugg =
            ROBOT_SETTINGS.find((s) => s.toLowerCase().startsWith(low)) ??
            ROBOT_SETTINGS.find((s) => s.toLowerCase().includes(low));
          out.push({
            line: lineNo,
            startCol: cell.startCol,
            endCol: cell.startCol + cell.text.length,
            message: sugg ? `Unknown setting "${cell.text}" — did you mean "${sugg}"?` : `Unknown setting "${cell.text}".`,
            severity: "hint",
          });
          if (out.length >= 200) return out;
        }
        // Template settings take a keyword name — verify it exists.
        if (/^(suite|test|task) template$/i.test(cell.text)) {
          const cells = splitRfCells(raw);
          const ki = cells.findIndex((c) => c.startCol === cell.startCol);
          const value = ki >= 0 ? cells.slice(ki + 1).find((c) => c.text && !c.text.startsWith("#")) : undefined;
          const beforeLen = out.length;
          checkTemplate(lineNo, value);
          if (out.length > beforeLen && out.length >= 200) return out;
          // Remember the suite-level template for per-row argument checks below.
          if (value && value.text && value.text.toUpperCase() !== "NONE" && !value.text.includes("$")) {
            suiteTemplate = value.text;
          }
        }
        // Setup/Teardown settings run a keyword — verify it exists.
        if (/^(suite|test|task) (setup|teardown)$/i.test(cell.text)) {
          const cells = splitRfCells(raw);
          const ki = cells.findIndex((c) => c.startCol === cell.startCol);
          const value = ki >= 0 ? cells.slice(ki + 1).find((c) => c.text && !c.text.startsWith("#")) : undefined;
          const beforeLen = out.length;
          checkKnownKw(lineNo, value, "setup keyword");
          if (out.length > beforeLen && out.length >= 200) return out;
        }
        // Timeout settings need a real duration (or NONE).
        if (/^(suite|test|task) timeout$/i.test(cell.text)) {
          const cells = splitRfCells(raw);
          const ki = cells.findIndex((c) => c.startCol === cell.startCol);
          const value = ki >= 0 ? cells.slice(ki + 1).find((c) => c.text && !c.text.startsWith("#")) : undefined;
          const beforeLen = out.length;
          checkTimeout(lineNo, value);
          if (out.length > beforeLen && out.length >= 200) return out;
        }
        // Suite-level tag settings take the same reserved `robot:` tags as [Tags].
        if (/^(test|force|default) tags$/i.test(cell.text)) {
          const cells = splitRfCells(raw);
          const ki = cells.findIndex((c) => c.startCol === cell.startCol);
          if (ki >= 0) {
            for (const c of cells.slice(ki + 1)) {
              if (!c.text || c.text.startsWith("#")) break;
              if (/^robot:/i.test(c.text) && !c.text.includes("$") && !c.text.includes("%") && !ROBOT_RESERVED_TAGS.has(c.text.toLowerCase())) {
                out.push({
                  line: lineNo,
                  startCol: c.startCol,
                  endCol: c.startCol + c.text.length,
                  message: `Unknown reserved tag "${c.text}" — known: robot:exit, robot:skip, robot:continue-on-failure, robot:recursive-continue-on-failure, robot:exclude, robot:no-dry-run.`,
                  severity: "hint",
                });
                if (out.length >= 200) return out;
              }
            }
          }
        }
        // Import file-extension validation: RF rejects mismatched kinds.
        // (Dynamic `${...}` paths are resolved at runtime — never judge those.)
        if (/^(resource|library|variables)$/i.test(cell.text)) {
          const cells = splitRfCells(raw);
          const ki = cells.findIndex((c) => c.startCol === cell.startCol);
          const target = ki >= 0 ? cells.slice(ki + 1).find((c) => c.text && !c.text.startsWith("#")) : undefined;
          if (target && !target.text.includes("$") && !target.text.includes("%")) {
            const low = target.text.toLowerCase();
            const extBad =
              (/^resource$/i.test(cell.text) && /\.(py|pyw)$/.test(low) &&
                `Python files must be imported with Library, not Resource.`) ||
              (/^library$/i.test(cell.text) && /\.(robot|resource)$/.test(low) &&
                `Robot files cannot be imported with Library — use Resource instead.`) ||
              (/^variables$/i.test(cell.text) && /\.(robot|resource)$/.test(low) &&
                `Robot files cannot be imported with Variables — use Resource instead.`);
            if (extBad) {
              out.push({
                line: lineNo,
                startCol: target.startCol,
                endCol: target.startCol + target.text.length,
                message: extBad,
                severity: "warning",
              });
              if (out.length >= 200) return out;
            }
          }
        }
        // Bare library names close to a known stdlib are probably typos
        // (paths and dotted names are project-specific — never judge those).
        if (/^library$/i.test(cell.text)) {
          const cells = splitRfCells(raw);
          const ki = cells.findIndex((c) => c.startCol === cell.startCol);
          const name = ki >= 0 ? cells.slice(ki + 1).find((c) => c.text && !c.text.startsWith("#")) : undefined;
          if (name && !/[$%#]/.test(name.text) && !/[/\\.]/.test(name.text) && name.text.length >= 3) {
            const low = name.text.toLowerCase();
            if (!LIBRARY_NAMES.some((l) => l.name.toLowerCase() === low)) {
              const best = LIBRARY_NAMES.find((l) => levDist(low, l.name.toLowerCase()) <= 2);
              if (best) {
                out.push({
                  line: lineNo,
                  startCol: name.startCol,
                  endCol: name.startCol + name.text.length,
                  message: `Unknown library "${name.text}" — did you mean "${best.name}"?`,
                  severity: "hint",
                });
                if (out.length >= 200) return out;
              }
            }
          }
        }
        // Duplicate Resource/Library/Variables imports of the same file are redundant.
        if (/^(resource|library|variables)$/i.test(cell.text)) {
          const cells = splitRfCells(raw);
          const ki = cells.findIndex((c) => c.startCol === cell.startCol);
          const target = ki >= 0 ? cells.slice(ki + 1).find((c) => c.text && !c.text.startsWith("#")) : undefined;
          if (target && !target.text.includes("$") && !target.text.includes("%")) {
            const key = `${cell.text.toLowerCase()}:${target.text.toLowerCase().replace(/\\/g, "/")}`;
            const prev = seenImports.get(key);
            if (prev !== undefined) {
              out.push({
                line: lineNo,
                startCol: target.startCol,
                endCol: target.startCol + target.text.length,
                message: `Duplicate import "${target.text}" (first imported on line ${prev}).`,
                severity: "warning",
              });
              if (out.length >= 200) return out;
            } else {
              seenImports.set(key, lineNo);
            }
          }
        }
        // `Default/Force Tags` were renamed to `Test Tags` (RF 6) — old names still
        // work but are deprecated.
        if (/^(default|force) tags$/i.test(cell.text)) {
          out.push({
            line: lineNo,
            startCol: cell.startCol,
            endCol: cell.startCol + cell.text.length,
            message: `"${cell.text}" is deprecated — use "Test Tags" instead.`,
            severity: "hint",
          });
          if (out.length >= 200) return out;
        }
        // Single-value settings (Setup/Teardown/Timeout/Template/Documentation):
        // a repeat silently overrides — almost always a copy-paste slip.
        if (/^(documentation|(suite|test|task) (setup|teardown|timeout|template))$/i.test(cell.text)) {
          const key = cell.text.toLowerCase();
          const prev = seenSettings.get(key);
          if (prev !== undefined) {
            out.push({
              line: lineNo,
              startCol: cell.startCol,
              endCol: cell.startCol + cell.text.length,
              message: `Duplicate setting "${cell.text}" (first set on line ${prev}) — only one takes effect.`,
              severity: "warning",
            });
            if (out.length >= 200) return out;
          } else {
            seenSettings.set(key, lineNo);
          }
        }
      }
      continue;
    }
    if (section !== "test cases" && section !== "tasks" && section !== "keywords") {
      // Track duplicate variable definitions (space- and pipe-separated alike).
      // RF silently lets the later definition win, so flagging is worthwhile.
      if (section === "variables" && !/^\s*\.\.\./.test(raw)) {
        const cells = splitRfCells(raw);
        const vm = cells.length ? cells[0].text.match(/^([$@&%]\{[^}]*\})$/) : null;
        if (vm) {
          const inner = vm[1].slice(2, -1);
          if (vm[1][0] === "$" && RESERVED_AUTO_VARS.has(inner)) {
            out.push({
              line: lineNo,
              startCol: cells[0].startCol,
              endCol: cells[0].startCol + vm[1].length,
              message: `"${vm[1]}" is a reserved automatic variable — overriding it is almost certainly a bug.`,
              severity: "warning",
            });
            if (out.length >= 200) return out;
          }
          const prev = seenVars.get(vm[1]);
          if (prev !== undefined) {
            out.push({
              line: lineNo,
              startCol: cells[0].startCol,
              endCol: cells[0].startCol + vm[1].length,
              message: `Duplicate variable ${vm[1]} (first defined on line ${prev}) — the later value wins.`,
              severity: "warning",
            });
            if (out.length >= 200) return out;
          } else {
            seenVars.set(vm[1], lineNo);
          }
        }
      }
      continue;
    }
    if (/^[^\s#*|]/.test(raw) && !/^\.\.\./.test(raw) && !/^\[/.test(raw)) {
      // Definition line: track duplicate test / keyword names (space format).
      const defName = raw.trim().toLowerCase();
      if (defName) {
        const seen = section === "keywords" ? seenKws : seenTests;
        const prev = seen.get(defName);
        if (prev !== undefined) {
          out.push({
            line: lineNo,
            startCol: 1,
            endCol: Math.max(2, raw.length + 1),
            message: `Duplicate ${section === "keywords" ? "keyword" : "test"} name "${raw.trim()}" (first defined on line ${prev}).`,
            severity: "warning",
          });
          if (out.length >= 200) return out;
        } else {
          seen.set(defName, lineNo);
        }
        currentDef = defName;
        if (section === "keywords" && BUILTIN_NAME_SET.has(defName)) {
          out.push({
            line: lineNo,
            startCol: 1,
            endCol: Math.max(2, raw.length + 1),
            message: `Keyword "${raw.trim()}" shadows a BuiltIn keyword — calls in this suite resolve here.`,
            severity: "hint",
          });
          if (out.length >= 200) return out;
        }
      }
      seenTags = new Map<string, number>(); // new block — tag duplicates start over
      continue; // definition line — never a call or control word
    }
    if (/^\|/.test(raw)) {
      // Pipe-separated definition at column 0 with exactly one non-empty
      // cell (`| Greeter |`); anything else is a call row handled below.
      const cells = splitRfCells(raw).map((c) => c.text).filter(Boolean);
      if (cells.length === 1 && !/^\.\.\.$/.test(cells[0]) && !/^\[/.test(cells[0])) {
        const seen = section === "keywords" ? seenKws : seenTests;
        const prev = seen.get(cells[0].toLowerCase());
        if (prev !== undefined) {
          out.push({
            line: lineNo,
            startCol: 1,
            endCol: cells[0].length + 1,
            message: `Duplicate ${section === "keywords" ? "keyword" : "test"} name "${cells[0]}" (first defined on line ${prev}).`,
            severity: "warning",
          });
          if (out.length >= 200) return out;
        } else {
          seen.set(cells[0].toLowerCase(), lineNo);
        }
        currentDef = cells[0].toLowerCase();
        if (section === "keywords" && BUILTIN_NAME_SET.has(cells[0].toLowerCase())) {
          out.push({
            line: lineNo,
            startCol: 1,
            endCol: cells[0].length + 1,
            message: `Keyword "${cells[0]}" shadows a BuiltIn keyword — calls in this suite resolve here.`,
            severity: "hint",
          });
          if (out.length >= 200) return out;
        }
        seenTags = new Map<string, number>(); // new block — tag duplicates start over
        continue; // consumed as a definition — never a call
      }
      // Multi-cell pipe rows fall through to call analysis below.
    }
    const first = firstMeaningfulCell(raw);
    if (!first) {
      // An assignment with no keyword produces nothing (`${x}=` alone is invalid).
      const cells0 = splitRfCells(raw);
      const first0 = cells0[0];
      if (first0 && /^[$@&%]\{[^}]+\}=$/.test(first0.text)) {
        const nextRaw = lines[li + 1] ?? "";
        if (!isContinuationRow(nextRaw)) {
          out.push({
            line: lineNo,
            startCol: first0.startCol,
            endCol: first0.startCol + first0.text.length,
            message: `Assignment "${first0.text}" has no keyword — nothing produces the value.`,
            severity: "warning",
          });
          if (out.length >= 200) return out;
        }
      }
      continue;
    }
    // Embedded JavaScript (`...` rows of Evaluate/Execute JavaScript / Wait For
    // Function): JavaScript code, not Robot calls — never validate them.
    if (isJsCodeRow(lines, li)) continue;
    // Bracket tags are never calls: only [Arguments]/[Return] are keyword-only.
    if (first.text.startsWith("[")) {
      const tagM = first.text.match(/^\[([^\]]*)\]?/);
      const hasClose = first.text.includes("]");
      if (!hasClose) {
        out.push({
          line: lineNo,
          startCol: first.startCol,
          endCol: first.startCol + first.text.length,
          message: `Unclosed "[" — setting tags need a closing "]".`,
          severity: "warning",
        });
        if (out.length >= 200) return out;
        continue;
      }
      const tag = ((tagM && tagM[1]) || "").trim().toLowerCase();
      if (!tag) {
        out.push({
          line: lineNo,
          startCol: first.startCol,
          endCol: first.startCol + first.text.length,
          message: "Empty [ ] tag — remove it or write the setting name.",
          severity: "warning",
        });
        if (out.length >= 200) return out;
        continue;
      }
      // Single-value tags: a repeat silently overrides — almost always a copy-paste slip.
      // ([Tags] accumulates, so it is deliberately excluded.)
      if (/^(documentation|setup|teardown|template|timeout|arguments|return)$/.test(tag)) {
        const prev = seenTags.get(tag);
        if (prev !== undefined) {
          out.push({
            line: lineNo,
            startCol: first.startCol,
            endCol: first.startCol + first.text.length,
            message: `Duplicate [${(tagM?.[1] ?? "").trim()}] (first on line ${prev}) — only one takes effect.`,
            severity: "warning",
          });
          if (out.length >= 200) return out;
        } else {
          seenTags.set(tag, lineNo);
        }
      }
      if ((section === "test cases" || section === "tasks") && (tag === "arguments" || tag === "return")) {
        out.push({
          line: lineNo,
          startCol: first.startCol,
          endCol: first.startCol + first.text.length,
          message: `"[${(tagM?.[1] ?? "").trim()}]" is only valid in keywords, not in tests.`,
          severity: "warning",
        });
        if (out.length >= 200) return out;
      }
      // [Template] names a keyword — verify it exists (empty clears the template).
      if (tag === "template") {
        const cells = splitRfCells(raw);
        const ki = cells.findIndex((c) => c.startCol === first.startCol);
        const value = ki >= 0 ? cells.slice(ki + 1).find((c) => c.text && !c.text.startsWith("#")) : undefined;
        const beforeLen = out.length;
        checkTemplate(lineNo, value);
        if (out.length > beforeLen && out.length >= 200) return out;
      }
      // [Setup]/[Teardown] run a keyword — verify it exists.
      if (tag === "setup" || tag === "teardown") {
        const cells = splitRfCells(raw);
        const ki = cells.findIndex((c) => c.startCol === first.startCol);
        const value = ki >= 0 ? cells.slice(ki + 1).find((c) => c.text && !c.text.startsWith("#")) : undefined;
        const beforeLen = out.length;
        checkKnownKw(lineNo, value, "setup keyword");
        if (out.length > beforeLen && out.length >= 200) return out;
      }
      // [Timeout] needs a duration (or nothing, which clears it).
      if (tag === "timeout") {
        const cells = splitRfCells(raw);
        const ki = cells.findIndex((c) => c.startCol === first.startCol);
        const value = ki >= 0 ? cells.slice(ki + 1).find((c) => c.text && !c.text.startsWith("#")) : undefined;
        const beforeLen = out.length;
        checkTimeout(lineNo, value);
        if (out.length > beforeLen && out.length >= 200) return out;
      }
      // `robot:`-prefixed tags are reserved — anything outside the known set is a typo.
      if (tag === "tags") {
        const cells = splitRfCells(raw);
        const ki = cells.findIndex((c) => c.startCol === first.startCol);
        if (ki >= 0) {
          for (const c of cells.slice(ki + 1)) {
            if (!c.text || c.text.startsWith("#")) break;
            if (/^robot:/i.test(c.text) && !c.text.includes("$") && !c.text.includes("%") && !ROBOT_RESERVED_TAGS.has(c.text.toLowerCase())) {
              out.push({
                line: lineNo,
                startCol: c.startCol,
                endCol: c.startCol + c.text.length,
                message: `Unknown reserved tag "${c.text}" — known: robot:exit, robot:skip, robot:continue-on-failure, robot:recursive-continue-on-failure, robot:exclude, robot:no-dry-run.`,
                severity: "hint",
              });
              if (out.length >= 200) return out;
            }
          }
        }
      }
      // Duplicate names inside one [Arguments] row shadow each other.
      if (tag === "arguments") {
        const cells = splitRfCells(raw);
        const ki = cells.findIndex((c) => c.startCol === first.startCol);
        if (ki >= 0) {
          const seenArgs = new Set<string>();
          for (const c of cells.slice(ki + 1)) {
            if (!c.text || c.text.startsWith("#")) break;
            // Positional (`${a}`) vs named-with-default (`${a}=x`) forms.
            const key = c.text.split("=")[0].trim();
            if (!key) continue;
            if (seenArgs.has(key)) {
              out.push({
                line: lineNo,
                startCol: c.startCol,
                endCol: c.startCol + c.text.length,
                message: `Duplicate argument name "${c.text}".`,
                severity: "warning",
              });
              if (out.length >= 200) return out;
              break;
            }
            seenArgs.add(key);
          }
        }
      }
      continue;
    }
    const up = first.text.toUpperCase();
    // ---- control balance ----
    if (CONTROL_OPEN.has(up)) {
      stack.push({ type: up, line: lineNo });
    } else if (up === "END") {
      if (!stack.length) {
        out.push({ line: lineNo, startCol: first.startCol, endCol: first.startCol + first.text.length, message: "END without a matching FOR/IF/WHILE/TRY/GROUP.", severity: "warning" });
      } else stack.pop();
    } else if (CONTROL_MID_IF.has(up)) {
      const top = stack[stack.length - 1];
      if (!top || top.type !== "IF") {
        out.push({ line: lineNo, startCol: first.startCol, endCol: first.startCol + first.text.length, message: `${first.text} without a matching IF.`, severity: "warning" });
      } else if (top.elseSeen) {
        out.push({ line: lineNo, startCol: first.startCol, endCol: first.startCol + first.text.length, message: `${first.text} after ELSE never runs — ELSE must be the last branch.`, severity: "warning" });
      } else if (up === "ELSE") {
        top.elseSeen = true;
      }
    } else if (CONTROL_MID_TRY.has(up)) {
      const top = stack[stack.length - 1];
      if (!top || top.type !== "TRY") {
        out.push({ line: lineNo, startCol: first.startCol, endCol: first.startCol + first.text.length, message: `${first.text} without a matching TRY.`, severity: "warning" });
      }
    } else if (up === "BREAK" || up === "CONTINUE") {
      if (!stack.some((s) => s.type === "FOR" || s.type === "WHILE")) {
        out.push({ line: lineNo, startCol: first.startCol, endCol: first.startCol + first.text.length, message: `${first.text} outside a FOR/WHILE loop.`, severity: "warning" });
      }
    } else if (up === "RETURN") {
      if (section !== "keywords") {
        out.push({ line: lineNo, startCol: first.startCol, endCol: first.startCol + first.text.length, message: "RETURN can only be used inside a keyword.", severity: "warning" });
      }
    }
    if (out.length >= 200) return out;
    // ---- too-few-args (exact workspace-keyword match only) ----
    const cells = splitRfCells(raw);
    const kwIdx = keywordCellIndex(cells);
    const kwCell = cells[kwIdx];
    if (!kwCell) continue;
    const kwText = kwCell.text;
    if (/^[$@&%]/.test(kwText) || kwText.startsWith("[") || kwText.startsWith("#")) continue;
    if (/^run keyword/i.test(kwText)) {
      // Legacy `Run Keyword If/Unless` — native IF blocks are clearer and faster.
      if (/^run keyword (if|unless)$/i.test(kwText)) {
        out.push({
          line: lineNo,
          startCol: kwCell.startCol,
          endCol: kwCell.startCol + kwText.length,
          message: `"${kwText}" is legacy — prefer a native IF / ELSE IF / END block.`,
          severity: "hint",
        });
        if (out.length >= 200) return out;
      }
      continue; // dynamic dispatch
    }
    // `...` continuation rows belong to the previous call — already checked there.
    if (/^\s*\.\.\./.test(raw)) continue;
    // Template data rows are arguments, not keyword calls — skip call validation.
    // (Arity is checked separately in the whole-block pass.)
    if (currentDef && templatedTests.has(currentDef) && first && !first.text.startsWith("[") && !isControlLine(first.text)) continue;
    // Deprecated loop-control aliases — BREAK / CONTINUE (optionally in IF) replaced them.
    {
      const depM = /^(exit|continue) for loop( if)?$/i.exec(kwText);
      if (depM) {
        const modern = depM[1].toLowerCase() === "exit" ? "BREAK" : "CONTINUE";
        out.push({
          line: lineNo,
          startCol: kwCell.startCol,
          endCol: kwCell.startCol + kwText.length,
          message: `"${kwText}" is deprecated — use ${depM[2] ? `IF with ${modern}` : modern} instead.`,
          severity: "hint",
        });
        if (out.length >= 200) return out;
      }
    }
    // ---- control headers need their structure (IF/ELSE IF/WHILE take a condition; FOR takes IN ...) ----
    if (/^(IF|ELSE IF|WHILE)$/i.test(kwText)) {
      const nextRaw = lines[li + 1] ?? "";
      if (!/^\s*\.\.\./.test(nextRaw)) {
        const hasArg = cells.slice(kwIdx + 1).some((c) => c.text && !c.text.startsWith("#"));
        if (!hasArg) {
          out.push({
            line: lineNo,
            startCol: kwCell.startCol,
            endCol: kwCell.startCol + kwText.length,
            message: `${kwText} requires a condition, e.g. \`${kwText}    \${ok}\`.`,
            severity: "warning",
          });
          if (out.length >= 200) return out;
        }
      }
    } else if (/^FOR$/i.test(kwText)) {
      const nextRaw = nextCodeRow(lines, li + 1);
      if (!isContinuationRow(nextRaw)) {
        const hasIn = cells.slice(kwIdx + 1).some((c) => /^(IN|IN RANGE|IN ENUMERATE|IN ZIP)$/i.test(c.text));
        if (!hasIn) {
          out.push({
            line: lineNo,
            startCol: kwCell.startCol,
            endCol: kwCell.startCol + kwText.length,
            message: `FOR loop needs IN, IN RANGE, IN ENUMERATE or IN ZIP, e.g. \`FOR    \${item}    IN    @{LIST}\`.`,
            severity: "warning",
          });
          if (out.length >= 200) return out;
        }
        // IN RANGE / ENUMERATE / ZIP with no values can never iterate.
        const kindIdx = cells.findIndex((c, i) => i > kwIdx && /^(IN|IN RANGE|IN ENUMERATE|IN ZIP)$/i.test(c.text));
        if (kindIdx >= 0 && !/^IN$/i.test(cells[kindIdx].text)) {
          const vals = cells.slice(kindIdx + 1).filter((c) => c.text && !c.text.startsWith("#"));
          if (!vals.length) {
            out.push({
              line: lineNo,
              startCol: cells[kindIdx].startCol,
              endCol: cells[kindIdx].startCol + cells[kindIdx].text.length,
              message: `"${cells[kindIdx].text}" needs at least one value, e.g. \`${cells[kindIdx].text}    10\`.`,
              severity: "warning",
            });
            if (out.length >= 200) return out;
          }
        }
      }
    }
    // Control blocks with an immediately empty body (`FOR` followed by `END`,
    // `ELSE` followed by `END`, …).
    if (/^(FOR|WHILE|IF|TRY|GROUP|ELSE|ELSE IF|EXCEPT|FINALLY)$/i.test(kwText)) {
      let k = li + 1;
      while (k < lines.length && (!lines[k].trim() || /^\s*#/.test(lines[k]))) k++;
      const nr = lines[k] ?? "";
      const nrCells = splitRfCells(nr);
      const nrKw = nrCells[keywordCellIndex(nrCells)]?.text?.toUpperCase() ?? "";
      if (nr && !isContinuationRow(nr) && /^(END|ELSE|ELSE IF|EXCEPT|FINALLY)$/.test(nrKw)) {
        out.push({
          line: lineNo,
          startCol: kwCell.startCol,
          endCol: kwCell.startCol + kwText.length,
          message: `${kwText} has an empty body — it does nothing.`,
          severity: "hint",
        });
        if (out.length >= 200) return out;
      }
    }
    // TRY / ELSE / FINALLY / END take no arguments — extras are a mistake
    // (a user keyword with the same name still resolves as a keyword call).
    if (/^(TRY|ELSE|FINALLY|END)$/i.test(kwText) && !byName.has(kwText.toLowerCase()) && !bufferKws.has(kwText.toLowerCase())) {
      const rest = cells.slice(kwIdx + 1).filter((c) => c.text && !c.text.startsWith("#"));
      if (rest.length) {
        out.push({
          line: lineNo,
          startCol: kwCell.startCol,
          endCol: kwCell.startCol + kwText.length,
          message: `"${kwText}" takes no arguments — remove "${rest.map((c) => c.text).join("  ")}".`,
          severity: "warning",
        });
        if (out.length >= 200) return out;
      }
    }
    // A lone `=` in a condition is assignment, not comparison — `==` was meant.
    if (/^(IF|ELSE IF|WHILE)$/i.test(kwText)) {
      const condCells = cells.slice(kwIdx + 1).filter((c) => c.text && !c.text.startsWith("#"));
      let k2 = li + 1;
      let guard = 0;
      while (isContinuationRow(lines[k2] ?? "") && guard++ < 10) {
        for (const c of splitRfCells(lines[k2])) {
          if (!c.text || c.text === "...") continue;
          if (c.text.startsWith("#")) break;
          condCells.push(c);
        }
        k2++;
      }
      // Strip quoted strings first (`"a=b"` is data); a bare `=` can only be
      // assignment here — conditions take no named arguments. `==`, `!=`,
      // `>=`, `<=` and walrus `:=` are excluded; `f(x, y=1)` kwargs stay silent
      // because `=` there follows a word character.
      const stripQuotes = (s: string) => s.replace(/"[^"]*"|'[^']*'/g, (m) => " ".repeat(m.length));
      const eq = condCells.find((c) => /(^|[^\w=!<>:=])=(?![=])/.test(stripQuotes(c.text)));
      if (eq) {
        out.push({
          line: lineNo,
          startCol: eq.startCol,
          endCol: eq.startCol + eq.text.length,
          message: `Single "=" in a condition assigns instead of comparing — use "==".`,
          severity: "warning",
        });
        if (out.length >= 200) return out;
      }
    }
    // ---- unreachable code after unconditional terminators (RETURN / BREAK / FAIL / …) ----
    if (/^(RETURN|BREAK|CONTINUE|FAIL|FATAL ERROR|PASS EXECUTION|SKIP)$/i.test(kwText)) {
      const retIndent = kwCell.startCol - 1;
      let found: { line: number; start: number; end: number; text: string } | null = null;
      for (let lj = li + 1; lj < lines.length; lj++) {
        const nr = lines[lj] ?? "";
        if (!nr.trim() || /^\s*#/.test(nr)) continue;
        if (isSectionHeader(nr)) break; // next section — block ended
        if (!/^\s/.test(nr)) break; // next definition — block ended
        const nc = splitRfCells(nr);
        let ni = 0;
        while (ni < nc.length && (nc[ni].text === "" || nc[ni].text === "...")) ni++;
        const nFirst = nc[ni];
        if (!nFirst) continue; // pure `...` line — treat as continuation, keep looking
        if (/^\s*\.\.\./.test(nr) === false && nFirst.text.startsWith("[")) break; // tags like [Teardown] still run
        const nUp = nFirst.text.toUpperCase();
        if (/^(END|ELSE|ELSE IF|EXCEPT|FINALLY|GROUP|FOR|WHILE|IF|TRY)$/.test(nUp)) break; // control boundary — reachable
        const nIndent = nFirst.startCol - 1;
        if (nIndent >= retIndent) {
          found = { line: lj + 1, start: nFirst.startCol, end: nFirst.startCol + nFirst.text.length, text: nFirst.text };
        }
        break;
      }
      if (found) {
        out.push({
          line: found.line,
          startCol: found.start,
          endCol: found.end,
          message: `Unreachable: "${found.text}" can never run because "${kwText}" on line ${lineNo} always exits first.`,
          severity: "warning",
        });
        if (out.length >= 200) return out;
      }
    }
    if (isControlLine(kwText)) continue;
    // `VAR` needs a variable name first; only `scope=` takes a fixed value set.
    if (/^VAR$/i.test(kwText)) {
      const nextRaw = nextCodeRow(lines, li + 1);
      if (!isContinuationRow(nextRaw)) {
        const rest = cells.slice(kwIdx + 1).filter((c) => c.text && !c.text.startsWith("#"));
        if (!rest.length) {
          out.push({
            line: lineNo,
            startCol: kwCell.startCol,
            endCol: kwCell.startCol + kwText.length,
            message: "`VAR` needs a variable, e.g. `VAR    ${x}    value`.",
            severity: "warning",
          });
          if (out.length >= 200) return out;
        } else {
          if (!/[$@&%]/.test(rest[0].text)) {
            out.push({
              line: lineNo,
              startCol: rest[0].startCol,
              endCol: rest[0].startCol + rest[0].text.length,
              message: `VAR expects a variable name like \${x} first, not "${rest[0].text}".`,
              severity: "warning",
            });
            if (out.length >= 200) return out;
          }
          for (const c of rest.slice(1)) {
            const sm = /^scope=(.*)$/i.exec(c.text);
            if (sm && !/^(LOCAL|TEST|TASK|SUITE|GLOBAL)$/i.test(sm[1])) {
              out.push({
                line: lineNo,
                startCol: c.startCol,
                endCol: c.startCol + c.text.length,
                message: `Unknown VAR scope "${sm[1]}" — use LOCAL, TEST, TASK, SUITE or GLOBAL.`,
                severity: "warning",
              });
              if (out.length >= 200) return out;
              break;
            }
          }
        }
      }
    }
    // `Log` level must be a valid RF log level (message first, level second).
    if (kwText.toLowerCase() === "log") {
      const nextRaw = nextCodeRow(lines, li + 1);
      if (!isContinuationRow(nextRaw)) {
        const after = cells.slice(kwIdx + 1).filter((c) => c.text && !c.text.startsWith("#"));
        if (after.length >= 2) {
          const lvl = after[1];
          const named = /^level=(.*)$/i.exec(lvl.text);
          const val = named ? named[1] : /=/.test(lvl.text) ? null : lvl.text;
          if (val && val !== "..." && !val.includes("$") && !val.includes("%") && !/^(trace|debug|info|warn|error)$/i.test(val)) {
            out.push({
              line: lineNo,
              startCol: lvl.startCol,
              endCol: lvl.startCol + lvl.text.length,
              message: `Log level "${val}" is not valid — use TRACE, DEBUG, INFO, WARN or ERROR.`,
              severity: "warning",
            });
            if (out.length >= 200) return out;
          }
        }
      }
    }
    // ---- unknown keyword (exact, embedded-arg, or buffer-local match required) ----
    // RF also allows single-space BDD prefixes ("Given Log ...") — strip the word.
    const bareKw = kwText.replace(/^(given|when|then|and|but)\s+/i, "");
    const checkName = bareKw.length >= 2 ? bareKw : kwText;
    const checkLow = checkName.toLowerCase();
    // `Alias.Name` where the alias points at the name's own file: validate args, not existence.
    let effLow = checkLow;
    {
      const dotM = /^(.+?)\.(.+)$/.exec(checkName);
      const tgt = dotM ? aliasToTarget.get(dotM[1].toLowerCase()) : undefined;
      if (dotM && tgt && dotM[2] && !/[$@&%]/.test(dotM[2])) {
        const norm = tgt.toLowerCase().replace(/\\/g, "/");
        const rest = dotM[2].toLowerCase();
        if ((index.keywords ?? []).some((k) => (k.name ?? "").toLowerCase() === rest && ((k.source ?? "").toLowerCase().replace(/\\/g, "/") === norm))) {
          effLow = rest;
        }
      }
    }
    if (checkName.length >= 2 && effLow === checkLow && !byName.has(checkLow) && !allNames.has(checkLow)) {
      const embedded = embeddedPatterns.some((p) => p.re.test(checkName));
      if (!embedded && !bufferKws.has(checkLow)) {
        const sugg = suggestSimilar(checkName);
        const display = sugg
          ? (index.keywords.find((k) => k.name.toLowerCase() === sugg)?.name ??
            [...BUILTIN_KEYWORDS, ...BROWSER_KEYWORDS, ...API_KEYWORDS].find((k) => k.name.toLowerCase() === sugg)?.name ??
            [...bufferKws].find((c) => c === sugg) ??
            sugg)
          : null;
        out.push({
          line: lineNo,
          startCol: kwCell.startCol,
          endCol: kwCell.startCol + kwText.length,
          message: display ? `Unknown keyword "${kwText}" — did you mean "${display}"?` : `Unknown keyword "${kwText}".`,
          severity: "warning",
        });
        if (out.length >= 200) return out;
      }
      continue; // unknown names have no arg data — nothing more to check
    }
    // Bare call to a keyword whose library was imported with an alias must use `Alias.Name`.
    if (kwSourceMap && !kwText.includes(".") && !bufferKws.has(checkLow)) {
      const srcs = kwSourceMap.get(checkLow);
      const catalogued = [...BUILTIN_KEYWORDS, ...BROWSER_KEYWORDS, ...API_KEYWORDS].some((k) => (k.name ?? "").toLowerCase() === checkLow);
      if (srcs?.length && !catalogued) {
        let alias: string | null = null;
        let allAliased = true;
        for (const s of srcs) {
          const a = targetToAlias.get(s);
          if (!a) { allAliased = false; break; }
          alias = alias ?? a;
        }
        if (allAliased && alias) {
          out.push({
            line: lineNo,
            startCol: kwCell.startCol,
            endCol: kwCell.startCol + kwText.length,
            message: `"${kwText}" must be called as "${alias}.${kwText}" — the library was imported with alias "${alias}".`,
            severity: "warning",
          });
          if (out.length >= 200) return out;
        }
      }
    }
    const cands = byName.get(effLow) ?? byName.get(kwText.toLowerCase());
    // Workspace keywords carry exact arg data; well-known BuiltIns fall back to
    // the static table — unless the file defines the name itself (shadowing).
    let minReq = cands?.length ? Math.min(...cands.map((c) => c.required)) : -1;
    if (minReq < 0 && !bufferKws.has(checkLow)) {
      const b = BUILTIN_MIN_ARGS[checkLow] ?? BUILTIN_MIN_ARGS[kwText.toLowerCase()];
      if (b == null) continue;
      minReq = b;
    }
    if (minReq <= 0) continue;
    // Argument cells after the keyword cell (skip comments).
    let provided = 0;
    for (let ci = kwIdx + 1; ci < cells.length; ci++) {
      const t = cells[ci].text;
      if (!t || t === "...") continue;
      if (t.startsWith("#")) break;
      provided++;
    }
    // A list/dict expansion may supply any number of args — never flag those.
    if (/@\{[^}]*\}|\&\{[^}]*\}/.test(raw)) continue;
    const nextRaw = nextCodeRow(lines, li + 1);
    if (isContinuationRow(nextRaw)) continue; // call continues on the next line
    if (provided < minReq) {
      out.push({
        line: lineNo,
        startCol: kwCell.startCol,
        endCol: kwCell.startCol + kwText.length,
        message: `Too few arguments for "${kwText}": expected at least ${minReq}, got ${provided}.`,
        severity: "warning",
      });
      if (out.length >= 200) return out;
    }
  }
  // ---- whole-block checks: empty tests/keywords, unused arguments, unused locals ----
  {
    type BlockDef = { kind: "test" | "keyword"; name: string; line: number; end: number };
    const defs: BlockDef[] = [];
    const headerLines: number[] = [];
    let sec2 = "";
    for (let li = 0; li < lines.length; li++) {
      const raw = lines[li] ?? "";
      const sn = matchSectionHeader(raw);
      if (sn != null) {
        headerLines.push(li + 1);
        const n = sn.toLowerCase();
        sec2 = n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : n.includes("keyword") ? "keywords" : "";
        continue;
      }
      if (sec2 !== "test cases" && sec2 !== "tasks" && sec2 !== "keywords") continue;
      const trimmed = raw.trim();
      if (!trimmed || trimmed.startsWith("#") || /^\.\.\./.test(raw) || /^\[/.test(trimmed)) continue;
      let nm: string | null = null;
      if (/^\|/.test(raw)) {
        const cells = splitRfCells(raw).map((c) => c.text).filter(Boolean);
        if (cells.length === 1 && !/^\.\.\.$/.test(cells[0])) nm = cells[0];
      } else if (/^[^\s#*|]/.test(raw)) {
        nm = trimmed;
      }
      if (nm) defs.push({ kind: sec2 === "keywords" ? "keyword" : "test", name: nm, line: li + 1, end: lines.length });
    }
    const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const usesInner = (text: string, inner: string) => new RegExp(`[$@&%]\\{${escRe(inner)}\\}`).test(text);
    // File-level globals (Variables section + workspace index) are defined
    // everywhere — never flag them as used-before-assigned.
    const fileGlobals = new Set<string>();
    for (const b of collectBufferVariables(content)) {
      if (b.kind === "variables") fileGlobals.add(b.name.slice(2, -1));
    }
    for (const v of index.variables ?? []) {
      const gm = /^[$@&%]\{([^}]+)\}$/.exec(v.name ?? "");
      if (gm) fileGlobals.add(gm[1]);
    }
    for (let di = 0; di < defs.length; di++) {
      const d = defs[di];
      let end = lines.length;
      if (di + 1 < defs.length && defs[di + 1].line > d.line) end = Math.min(end, defs[di + 1].line - 1);
      for (const h of headerLines) {
        if (h > d.line && h - 1 < end) end = h - 1;
      }
      d.end = Math.max(d.line, end);
      const rows = lines.slice(d.line, d.end).map((l, bi) => ({ l, no: d.line + 1 + bi }));
      const code = rows.filter((r) => r.l.trim() && !r.l.trim().startsWith("#"));
      // A block only "does" something if it has a call/control row or a tag
      // that runs a keyword ([Setup]/[Teardown]/[Template]); bare
      // [Documentation]/[Tags]/[Timeout] rows alone are not steps.
      const hasSteps = code.some((r) => {
        const c = firstMeaningfulCell(r.l);
        if (!c || !c.text.startsWith("[")) return true;
        return /^\[(setup|teardown|template)\]$/i.test(c.text);
      });
      if (!hasSteps) {
        out.push({
          line: d.line,
          startCol: 1,
          endCol: Math.max(2, (lines[d.line - 1] ?? "").length + 1),
          message: d.kind === "test" ? `Test "${d.name}" has no steps.` : `Keyword "${d.name}" has no steps and does nothing.`,
          severity: "hint",
        });
        if (out.length >= 200) return out;
        continue;
      }
      if (d.kind === "keyword" && !d.name.includes("${") && !d.name.includes("@{")) {
      // Unused [Arguments] (including `...`-continued rows).
      const declared: { inner: string; sigil: string; line: number; start: number; end: number; full: string }[] = [];
      const argRowNos = new Set<number>();
      const argHead = code.findIndex((r) => {
        const c = firstMeaningfulCell(r.l);
        return !!c && /^\[arguments\]$/i.test(c.text);
      });
      if (argHead >= 0) {
        const collect = (row: { l: string; no: number }, skipFirst: boolean) => {
          const cells = splitRfCells(row.l);
          const ai = cells.findIndex((c) => skipFirst ? /^\[arguments\]$/i.test(c.text) : false);
          const from = skipFirst ? ai + 1 : 0;
          for (const c of cells.slice(Math.max(0, from))) {
            if (!c.text || c.text === "..." || c.text.startsWith("#")) {
              if (c.text.startsWith("#")) break;
              continue;
            }
            const base = c.text.split("=")[0].trim();
            const mm = /^([$@&%])\{([^}]+)\}$/.exec(base);
            if (mm) declared.push({ inner: mm[2], sigil: mm[1], line: row.no, start: c.startCol, end: c.startCol + c.text.length, full: c.text });
          }
        };
        collect(code[argHead], true);
        argRowNos.add(code[argHead].no);
        for (let j = argHead + 1; j < code.length; j++) {
          if (!/^\s*\.\.\./.test(code[j].l)) break;
          collect(code[j], false);
          argRowNos.add(code[j].no);
        }
        const otherText = code.filter((r) => !argRowNos.has(r.no)).map((r) => r.l).join("\n");
        const declFulls = declared.map((x) => x.full);
        declared.forEach((a, idx) => {
          const usedElsewhere = usesInner(otherText, a.inner);
          const usedInDefault = declFulls.some((t, i) => i !== idx && usesInner(t, a.inner));
          if (!usedElsewhere && !usedInDefault) {
            out.push({
              line: a.line,
              startCol: a.start,
              endCol: a.end,
              message: `Argument "${a.sigil}{${a.inner}}" is never used in "${d.name}".`,
              severity: "hint",
            });
            if (out.length >= 200) return out;
          }
        });
      }
      }
      // Unused local assignments (`${x}=` rows and `VAR` rows).
      const assigns: { inner: string; name: string; line: number; start: number; end: number; exporter: boolean }[] = [];
      for (const r of code) {
        const cells = splitRfCells(r.l);
        if (!cells.length) continue;
        const kwI = keywordCellIndex(cells);
        const kw = cells[kwI]?.text ?? "";
        const isExporter = /^set (suite|test|global) variable$/i.test(kw);
        const first = cells[0];
        const am = first ? /^([$@&%]\{[^}]+\})=$/.exec(first.text) : null;
        if (am) {
          assigns.push({ inner: am[1].slice(2, -1), name: am[1], line: r.no, start: first.startCol, end: first.startCol + first.text.length, exporter: isExporter });
          continue;
        }
        if (/^VAR$/i.test(first?.text ?? "") && cells[1] && /^[$@&%]\{[^}]+\}$/.test(cells[1].text)) {
          assigns.push({ inner: cells[1].text.slice(2, -1), name: cells[1].text, line: r.no, start: cells[1].startCol, end: cells[1].startCol + cells[1].text.length, exporter: isExporter });
        }
      }
      for (const a of assigns) {
        if (a.exporter) continue;
        if (a.name[0] === "$" && RESERVED_AUTO_VARS.has(a.inner)) {
          out.push({
            line: a.line,
            startCol: a.start,
            endCol: a.end,
            message: `"${a.name}" is a reserved automatic variable — overriding it is almost certainly a bug.`,
            severity: "warning",
          });
          if (out.length >= 200) return out;
          continue;
        }
        const later = lines.slice(a.line, d.end).join("\n");
        if (usesInner(later, a.inner)) continue;
        out.push({
          line: a.line,
          startCol: a.start,
          endCol: a.end,
          message: `Variable ${a.name} is assigned but never used.`,
          severity: "hint",
        });
        if (out.length >= 200) return out;
      }
      // FOR loop variables never used in the loop body.
      for (let ri = 0; ri < code.length; ri++) {
        const rc = splitRfCells(code[ri].l);
        if (!/^FOR$/i.test(rc[keywordCellIndex(rc)]?.text ?? "")) continue;
        const ki = keywordCellIndex(rc);
        const inIdx = rc.findIndex((c, i) => i > ki && /^(IN|IN RANGE|IN ENUMERATE|IN ZIP)$/i.test(c.text));
        if (inIdx < 0) continue;
        const loopVars = rc.slice(ki + 1, inIdx).filter((c) => /^[$@&%]\{[^}]+\}$/.test(c.text));
        if (!loopVars.length) continue;
        // Bound the search at the matching END (depth-counted); unclosed loops
        // are covered by the unclosed-block warning instead.
        let depth = 1;
        let endRi = -1;
        for (let j = ri + 1; j < code.length; j++) {
          const jc = splitRfCells(code[j].l);
          const jk = jc[keywordCellIndex(jc)]?.text?.toUpperCase() ?? "";
          if (/^(FOR|WHILE|IF|TRY|GROUP)$/.test(jk)) depth++;
          else if (jk === "END") {
            depth--;
            if (depth === 0) {
              endRi = j;
              break;
            }
          }
        }
        if (endRi < 0) continue;
        const bodyText = code.slice(ri + 1, endRi).map((x) => x.l).join("\n");
        for (const v of loopVars) {
          if (usesInner(bodyText, v.text.slice(2, -1))) continue;
          out.push({
            line: code[ri].no,
            startCol: v.startCol,
            endCol: v.startCol + v.text.length,
            message: `Loop variable ${v.text} is never used in this loop.`,
            severity: "hint",
          });
          if (out.length >= 200) return out;
        }
      }
      // Variable used before it is assigned in this block (later assignment proves
      // local intent; globals from Variables/index/args/FOR-vars are exempt).
      {
        const stripComment = (l: string) =>
          l.includes("|")
            ? l.split("|").filter((c) => { const t = c.trim(); return t && !t.startsWith("#"); }).join(" | ")
            : l.split(/(?: {2,}|\t)#/)[0];
        type VDef = { inner: string; line: number };
        const defs: VDef[] = [];
        const defAt = (rNo: number, cells: { text: string; startCol: number }[]) => {
          const ki = keywordCellIndex(cells);
          const kw = cells[ki]?.text ?? "";
          if (/^\[arguments\]$/i.test(kw)) {
            for (const c of cells.slice(ki + 1)) {
              if (!c.text || c.text.startsWith("#")) break;
              const base = c.text.split("=")[0].trim();
              const dm = /^[$@&%]\{([^}]+)\}$/.exec(base);
              if (dm) defs.push({ inner: dm[1], line: rNo });
            }
          }
          const am = cells[0] && /^([$@&%]\{[^}]+\})=$/.exec(cells[0].text);
          if (am) defs.push({ inner: am[1].slice(2, -1), line: rNo });
          if (/^VAR$/i.test(cells[0]?.text ?? "") && cells[1] && /^[$@&%]\{([^}]+)\}$/.test(cells[1].text)) {
            defs.push({ inner: cells[1].text.slice(2, -1), line: rNo });
          }
          if (/^set (suite|test|global|task) variable$/i.test(kw)) {
            const nm = cells[ki + 1];
            const sm = nm && /^[$@&%]\{([^}]+)\}$/.exec(nm.text);
            if (sm) defs.push({ inner: sm[1], line: rNo });
          }
          if (/^FOR$/i.test(kw)) {
            const inIdx = cells.findIndex((c, i) => i > ki && /^(IN|IN RANGE|IN ENUMERATE|IN ZIP)$/i.test(c.text));
            for (const c of cells.slice(ki + 1, inIdx < 0 ? undefined : inIdx)) {
              const fm = /^[$@&%]\{([^}]+)\}$/.exec(c.text);
              if (fm) defs.push({ inner: fm[1], line: rNo });
            }
          }
          if (/^EXCEPT$/i.test(kw)) {
            const ai = cells.findIndex((c, i) => i > ki && /^AS$/i.test(c.text));
            const nm = ai >= 0 ? cells[ai + 1] : undefined;
            const em = nm && /^[$@&%]\{([^}]+)\}$/.exec(nm.text);
            if (em) defs.push({ inner: em[1], line: rNo });
          }
        };
        for (const r of code) {
          if (/^\[/.test((firstMeaningfulCell(r.l) ?? { text: "" }).text) && !/^\[(setup|teardown|template|timeout)\]$/i.test((firstMeaningfulCell(r.l) ?? { text: "" }).text)) continue;
          defAt(r.no, splitRfCells(r.l));
        }
        const useRe = /[$@&%]\{([^}]+)\}/g;
        for (const r of code) {
          const fm0 = firstMeaningfulCell(r.l);
          if (fm0 && /^\[/.test(fm0.text) && !/^\[(setup|teardown|template|timeout)\]$/i.test(fm0.text)) continue;
          const codeText = stripComment(r.l);
          let um: RegExpExecArray | null;
          useRe.lastIndex = 0;
          const seenHere = new Set<string>();
          while ((um = useRe.exec(codeText))) {
            const inner = um[1];
            if (!inner || seenHere.has(inner)) continue;
            seenHere.add(inner);
            if (fileGlobals.has(inner)) continue;
            if (RESERVED_AUTO_VARS.has(inner)) continue;
            const firstDef = defs.find((x) => x.inner === inner);
            if (firstDef && firstDef.line > r.no) {
              out.push({
                line: r.no,
                startCol: um.index + 1,
                endCol: um.index + 1 + um[0].length,
                message: `\${${inner}} is used here but first assigned on line ${firstDef.line}.`,
                severity: "hint",
              });
              if (out.length >= 200) return out;
            }
          }
        }
      }
      // Templated tests: every data row calls the template keyword — check arity.
      if (d.kind === "test") {
        let tmpl: string | null = null;
        for (const r of code) {
          const c = firstMeaningfulCell(r.l);
          if (c && /^\[template\]$/i.test(c.text)) {
            const cells = splitRfCells(r.l);
            const ai = cells.findIndex((x) => /^\[template\]$/i.test(x.text));
            const v = ai >= 0 ? cells.slice(ai + 1).find((x) => x.text && !x.text.startsWith("#")) : undefined;
            tmpl = v && v.text && v.text.toUpperCase() !== "NONE" && !v.text.includes("$") ? v.text : "";
            break;
          }
        }
        if (tmpl == null) tmpl = !suiteTemplate.includes("$") ? suiteTemplate : "";
        const templateName = tmpl;
        if (templateName) {
          const tLow = templateName.toLowerCase();
          const tCands = byName.get(tLow);
          let tReq = tCands?.length ? Math.min(...tCands.map((c) => c.required)) : -1;
          if (tReq < 0 && !bufferKws.has(tLow)) tReq = BUILTIN_MIN_ARGS[tLow] ?? -1;
          if (tReq > 0 && !bufferKws.has(tLow)) {
            // Accumulate cells across `...` continuations; skip tags/control rows.
            let acc: { text: string; startCol: number }[] | null = null;
            let accLine = 0;
            const flush = () => {
              if (acc && acc.length < tReq) {
                const firstCell = acc[0];
                out.push({
                  line: accLine,
                  startCol: firstCell.startCol,
                  endCol: firstCell.startCol + firstCell.text.length,
                  message: `Template row has ${acc.length} argument${acc.length === 1 ? "" : "s"}, but "${templateName}" needs at least ${tReq}.`,
                  severity: "warning",
                });
              }
              acc = null;
            };
            for (const r of code) {
              const rc = splitRfCells(r.l);
              const rk = rc[keywordCellIndex(rc)]?.text ?? "";
              if (!rk || rk.startsWith("[") || rk.startsWith("#") || isControlLine(rk)) {
                flush();
                if (out.length >= 200) return out;
                continue;
              }
              const dataCells = rc.filter((c) => c.text && c.text !== "..." && !c.text.startsWith("#"));
              if (!isContinuationRow(r.l)) {
                flush();
                if (out.length >= 200) return out;
                acc = [...dataCells];
                accLine = r.no;
              } else if (acc) {
                acc.push(...dataCells);
              }
            }
            flush();
            if (out.length >= 200) return out;
          }
        }
      }
    }
  }
  for (const u of findUnusedImports(content, index)) {
    out.push({
      line: u.line,
      startCol: u.startCol,
      endCol: u.endCol,
      message: `Unused import "${u.path}" — no keyword or variable from it is used in this file.`,
      severity: "hint",
    });
    if (out.length >= 200) return out;
  }
  for (const u of findUnusedKeywords(content)) {
    out.push({
      line: u.line,
      startCol: 1,
      endCol: Math.max(2, (lines[u.line - 1] ?? "").length + 1),
      message: `Unused keyword "${u.name}" — it is never called in this file.`,
      severity: "hint",
    });
    if (out.length >= 200) return out;
  }
  for (const s of stack) {
    const opener = lines[s.line - 1] ?? "";
    out.push({
      line: s.line,
      startCol: 1,
      endCol: Math.max(2, opener.length + 1),
      message: `${s.type} opened here is never closed with END.`,
      severity: "warning",
    });
    if (out.length >= 200) break;
  }
  return out;
}

/** Mirror RF static checks inline (owner "rf"). Returns marker counts per editor. */
export function syncRfMarkers(mon: any, editors: { ed: any; file: string }[], index: RfIndex, enabled = true): number[] {
  const counts: number[] = [];
  try {
    if (!mon) return editors.map(() => 0);
    if (!enabled) {
      for (const { ed } of editors) {
        try {
          const model = ed?.getModel?.();
          if (model) mon.editor.setModelMarkers(model, "rf", []);
        } catch { /* ignore */ }
        counts.push(0);
      }
      return counts;
    }
    for (const { ed, file: f } of editors) {
      const model = ed?.getModel?.();
      if (!model || !f || !isRobotFile(f)) {
        counts.push(0);
        continue;
      }
      let text = "";
      try {
        text = model.getValue?.() ?? "";
      } catch { /* ignore */ }
      if (!text || text.length > LIMITS.featureChars) {
        try {
          mon.editor.setModelMarkers(model, "rf", []);
        } catch { /* ignore */ }
        counts.push(0);
        continue;
      }
      const diags = computeRfDiagnostics(text, index);
      const markers = diags.slice(0, 200).map((d) => ({
        severity: d.severity === "hint" ? mon.MarkerSeverity.Hint : mon.MarkerSeverity.Warning,
        message: d.message,
        startLineNumber: d.line,
        startColumn: d.startCol,
        endLineNumber: d.line,
        endColumn: Math.max(d.startCol + 1, d.endCol),
        source: "rf",
      }));
      try {
        mon.editor.setModelMarkers(model, "rf", markers);
        counts.push(markers.length);
      } catch {
        counts.push(0);
      }
    }
  } catch { /* ignore */ }
  while (counts.length < editors.length) counts.push(0);
  return counts;
}

/** Mirror layer/parse diagnostics inline (owner "layer") so errors show as squiggles, not just the Problems panel. */
export function syncLayerMarkers(
  mon: any,
  editors: { ed: any; file: string }[],
  diagnostics: { message: string; line: number }[],
  file: string
) {
  try {
    if (!mon) return;
    for (const { ed, file: f } of editors) {
      const model = ed?.getModel?.();
      if (!model || f !== file || !f) continue;
      const lineCount: number = model.getLineCount?.() ?? 1;
      const markers = (diagnostics ?? [])
        .filter((d) => d && Number.isFinite(d.line) && d.line >= 1 && d.line <= lineCount)
        .slice(0, 200)
        .map((d) => {
          let endCol = 1;
          try {
            endCol = (model.getLineContent(d.line) ?? "").length + 1;
          } catch { /* ignore */ }
          return {
            severity: mon.MarkerSeverity.Warning,
            message: d.message,
            startLineNumber: d.line,
            startColumn: 1,
            endLineNumber: d.line,
            endColumn: Math.max(2, endCol),
            source: "layer",
          };
        });
      mon.editor.setModelMarkers(model, "layer", markers);
    }
  } catch { /* ignore */ }
}
