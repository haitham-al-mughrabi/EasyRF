// Proactive editor features for Robot Framework: symbols, folding,
// signature help, safe formatter, variable inlay hints, inline diagnostics,
// definitions, import quick-fixes, highlights, selection ranges.
// All providers are registered once; they read live workspace state
// through refs so they stay fresh without re-registering.

import { api } from "./api";
import { API_KEYWORDS, BROWSER_KEYWORDS, BUILTIN_KEYWORDS, ROBOT_BDD, ROBOT_SETTINGS, getRobotCell, isRobotFile } from "./robotLanguage";

export type RobotBlockKind = "section" | "test" | "keyword";

export type RobotBlock = {
  kind: RobotBlockKind;
  name: string;
  line: number; // 1-based definition line
  endLine: number; // 1-based inclusive end of block
};

const SECTION_RE = /^\s*\*{3}\s*(.+?)\s*\*{3}\s*$/;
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
    const sec = raw.match(SECTION_RE);
    if (sec) {
      blocks.push({ kind: "section", name: sec[1].trim(), line: lineNo, endLine: lineNo });
      current = sectionKey(sec[1]);
      continue;
    }
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    // Definition = starts at column 0 (no indent), not a pipe/comment/marker line.
    if (/^[^\s#*|.…]/.test(raw)) {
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
  if (!raw.trim() || /^\s*#/.test(raw) || /^\s*\*{3}.*\*{3}\s*$/.test(raw)) return null;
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
  if (!content || content.length > 300_000) return { pairs, mids };
  const lines = content.split("\n");
  if (lines.length > 6000) return { pairs, mids };
  let section = "";
  const stack: { type: string; line: number; startCol: number; endCol: number }[] = [];
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li] ?? "";
    const secM = raw.match(/^\s*\*{3}\s*(.+?)\s*\*{3}\s*$/);
    if (secM) {
      const n = secM[1].toLowerCase();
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
  if (!original || original.length > 300_000) return null;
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
  if (!original || original.length > 500_000) return null;
  let changed = false;
  const next = original.split("\n").map((raw) => {
    const line = raw.replace(/[ \t]+$/g, "");
    if (line !== raw) changed = true;
    return line;
  });
  if (!changed) return null;
  return next.join("\n");
}

/** Test/Task name defined at or above the given 1-based line (space format). */
export function getTestAtLine(content: string, lineNo: number): string | null {
  const lines = content.split("\n");
  let current = "";
  let cur: string | null = null;
  for (let i = 0; i < Math.min(lineNo, lines.length); i++) {
    const raw = lines[i] ?? "";
    const sec = raw.match(/^\s*\*{3}\s*(.+?)\s*\*{3}\s*$/);
    if (sec) {
      const n = sec[1].toLowerCase();
      current = n.includes("task") ? "tasks" : n.includes("test") ? "test cases" : "";
      continue;
    }
    const tr = raw.trim();
    if (!tr || tr.startsWith("#")) continue;
    if (/^[^\s#*|]/.test(raw) && (current === "test cases" || current === "tasks")) cur = tr;
  }
  return cur;
}

/** Root-relative target → import path relative to the importing file (POSIX style). */
export function relativeImportPath(fromAbsFile: string, rootAbs: string, targetRootRel: string): string {
  const norm = (p: string) => p.replace(/\\/g, "/").replace(/\/+$/, "");
  const root = norm(rootAbs);
  const fromDir = norm(fromAbsFile).slice(0, norm(fromAbsFile).lastIndexOf("/"));
  const targetAbs = `${root}/${targetRootRel.replace(/^\/+/, "")}`;
  const a = fromDir.split("/").filter(Boolean);
  const b = targetAbs.split("/").filter(Boolean);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const up = a.length - i;
  const parts = [...Array(up).fill(".."), ...b.slice(i)];
  const rel = parts.join("/");
  if (!rel.startsWith(".")) return rel; // same dir ("x.resource") or sub dir ("Sub/x.resource")
  return rel.replace(/^\.\//, "");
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
  slotsRef: React.MutableRefObject<{ mainFile: string; splitFile: string }>;
  mainEditorRef: React.MutableRefObject<any>;
  splitEditorRef: React.MutableRefObject<any>;
  actionsRef: React.MutableRefObject<any>;
};

export function registerRobotEditorFeatures(mon: any, lookupRef: RobotLookupRef, ctx?: RobotFeatureCtx) {
  // ---- document symbols (Outline / breadcrumbs / Cmd+Shift+O) ----
  try {
    mon.languages.registerDocumentSymbolProvider("robotframework", {
      provideDocumentSymbols: (model: any) => {
        try {
          const blocks = parseRobotBlocks(model.getValue() ?? "");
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
              kind: b.kind === "test" ? SymbolKind.Function : SymbolKind.Method,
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
          const text: string = model.getValue() ?? "";
          if (text.length > 300_000) return [];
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
      provideSignatureHelp: (model: any, position: any) => {
        try {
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
          const activeParameter = Math.max(0, Math.min(Math.max(0, cells.length - kwIdx - 2), Math.max(0, found.args.length - 1)));
          const label = found.args.length ? `${kwName}    ${found.args.join("    ")}` : kwName;
          return {
            value: {
              signatures: [{ label, documentation: found.doc, parameters: found.args.map((a) => ({ label: a })) }],
              activeSignature: 0,
              activeParameter: found.args.length ? activeParameter : 0,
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
          const { index } = lookupRef.current;
          if (!index) return { hints: [], dispose: () => {} };
          const byName = new Map((index.variables ?? []).map((v) => [v.name, v]));
          const kwByName = new Map(
            (index.keywords ?? []).filter((k) => k?.name && k.args?.length).map((k) => [k.name.toLowerCase(), k])
          );
          const hints: any[] = [];
          const start = Math.max(1, range.startLineNumber);
          const end = Math.min(model.getLineCount(), range.endLineNumber, start + 200);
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
          for (let ln = start; ln <= end; ln++) {
            const text: string = model.getLineContent(ln) ?? "";
            if (!text || text.length > 500) continue;
            // 1) variable values
            if (text.includes("{")) {
              let m: RegExpExecArray | null;
              VAR_RE.lastIndex = 0;
              while ((m = VAR_RE.exec(text))) {
                if (hints.length >= 80) break;
                const v = byName.get(m[0]);
                if (!v || !v.value || v.value.length > 48) continue;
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
            if (/^\s/.test(text) && kwByName.size) {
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
                let ai = 0;
                for (let ci = ki + 1; ci < cells.length && ai < kw.args.length; ci++) {
                  if (!cells[ci].text || cells[ci].text.startsWith("#")) break;
                  if (hints.length >= 80) break;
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
          const { index } = lookupRef.current;
          const line: string = model.getLineContent(position.lineNumber) ?? "";
          const col = position.column;
          // Variable under cursor?
          const varRe = /[$@&%]\{[^{}]*\}/g;
          let m: RegExpExecArray | null;
          let target: string | null = null;
          while ((m = varRe.exec(line))) {
            const vs = m.index + 1;
            const ve = vs + m[0].length;
            if (col >= vs && col <= ve) {
              target = m[0];
              break;
            }
          }
          const Kind = mon.languages.DocumentHighlightKind?.Text ?? 1;
          if (target) {
            const matches = model.findMatches(target, false, false, false, null, false, 200);
            return matches.map((r: any) => ({ range: r.range, kind: Kind }));
          }
          // Control structure under cursor? Highlight the matching opener/closer.
          try {
            const cell = controlCellOf(line);
            if (cell && col >= cell.startCol && col <= cell.startCol + cell.text.length) {
              const text: string = model.getValue?.() ?? "";
              if (text && text.length <= 300_000) {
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
          // Keyword under cursor: longest workspace/builtin match at position.
          const low = line.toLowerCase();
          const isW = (c: string | undefined) => c !== undefined && /[A-Za-z0-9_]/.test(c);
          let best: string | null = null;
          let bestSpan: [number, number] | null = null;
          const names: string[] = [
            ...(index?.keywords ?? []).map((k) => k.name),
            ...BUILTIN_KEYWORDS.map((k) => k.name),
            ...BROWSER_KEYWORDS.map((k) => k.name),
            ...API_KEYWORDS.map((k) => k.name),
          ];
          for (const name of names) {
            if (!name) continue;
            const n = name.toLowerCase();
            let i = low.indexOf(n);
            while (i !== -1) {
              const en = i + n.length;
              const ok = (i === 0 || !isW(low[i - 1])) && (en >= low.length || !isW(low[en]));
              if (ok && col > i && col <= en && (!best || n.length > best.length)) {
                best = name;
                bestSpan = [i + 1, en + 1];
              }
              i = low.indexOf(n, i + 1);
            }
            if (bestSpan && best && best.length >= 12) break;
          }
          if (!best || !bestSpan) return [];
          const matches = model.findMatches(best, false, false, false, null, false, 200);
          void bestSpan;
          return matches.map((r: any) => ({ range: r.range, kind: Kind }));
        } catch {
          return [];
        }
      },
    });
  } catch { /* ignore */ }

  // NOTE: no registerReferenceProvider on purpose. Shift+F12 is bound to the
  // project-wide "Find Usages" modal action; a second references provider would
  // make the same keystroke open both the modal and the same-file peek widget.
  // Same-file occurrences are already highlighted on cursor by the provider above.

  // ---- selection ranges: variable → cell → line → block ----
  try {
    mon.languages.registerSelectionRangeProvider("robotframework", {
      provideSelectionRanges: (model: any, positions: any[]) => {
        try {
          const out: any[][] = [];
          const text: string = model.getValue() ?? "";
          const blocks = text.length > 300_000 ? [] : parseRobotBlocks(text);
          for (const pos of positions) {
            const ranges: any[] = [];
            const line: string = model.getLineContent(pos.lineNumber) ?? "";
            // 1) variable under cursor
            const varRe = /[$@&%]\{[^{}]*\}/g;
            let m: RegExpExecArray | null;
            while ((m = varRe.exec(line))) {
              const vs = m.index + 1;
              const ve = vs + m[0].length;
              if (pos.column >= vs && pos.column <= ve) {
                ranges.push(new mon.Range(pos.lineNumber, vs, pos.lineNumber, ve));
                break;
              }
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
            // 4) enclosing test/keyword block
            const owner = blocks
              .filter((b) => b.kind !== "section" && b.line <= pos.lineNumber && pos.lineNumber <= b.endLine)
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
    const { fileImportsRef, slotsRef, mainEditorRef, splitEditorRef, actionsRef } = ctx;
    const paneForModel = (model: any): "main" | "split" => {
      try {
        if (model && model === mainEditorRef.current?.getModel?.()) return "main";
      } catch { /* ignore */ }
      return "split";
    };
    const fileForModel = (model: any): string => {
      try {
        if (model && model === mainEditorRef.current?.getModel?.()) return slotsRef.current?.mainFile ?? "";
      } catch { /* ignore */ }
      return slotsRef.current?.splitFile ?? "";
    };

    // ---- definitions: F12 / peek / Ctrl+Click for keywords, variables, imports ----
    try {
      mon.languages.registerDefinitionProvider("robotframework", {
        provideDefinition: async (model: any, position: any) => {
          try {
            const { root, index } = lookupRef.current;
            if (!model || !root || !index) return [];
            const line: string = model.getLineContent(position.lineNumber) ?? "";
            const col = position.column;
            const curFile = fileForModel(model);
            const pane = paneForModel(model);
            const open = (abs: string, ln: number) => {
              try { actionsRef.current?.openAt?.(abs, ln, pane); } catch { /* ignore */ }
            };
            // 1) Resource / Library / Variables path under cursor
            const imp = line.match(/^\s*(Resource|Library|Variables)\s+(\S+)/);
            if (imp && imp[2] && curFile) {
              const rawTarget: string = imp[2];
              const startCol = line.indexOf(rawTarget) + 1;
              if (col >= startCol && col <= startCol + rawTarget.length) {
                const target = rawTarget.replace(/^["']|["']$/g, "");
                if (!target.includes("$") && !/^(https?:|\/|([A-Za-z]:))/.test(target)) {
                  try {
                    const abs = await api.resolveImportFile(curFile, target);
                    if (abs) open(abs, 1);
                  } catch { /* ignore */ }
                  return [];
                }
              }
            }
            // 2) variable under cursor
            const varRe = /[$@&%]\{[^{}]*\}/g;
            let m: RegExpExecArray | null;
            while ((m = varRe.exec(line))) {
              const vs = m.index + 1;
              const ve = vs + m[0].length;
              if (col >= vs && col <= ve) {
                const v = index.variables.find((x) => x.name === m![0]);
                if (!v) return [];
                const abs = `${root}/${v.source}`.replace(/\/\//g, "/");
                if (curFile && abs === curFile) {
                  return [{ uri: model.uri, range: new mon.Range(v.line, 1, v.line, 1) }];
                }
                open(abs, v.line);
                return [];
              }
            }
            // 3) keyword under cursor (longest workspace match wins)
            const low = line.toLowerCase();
            const isW = (c: string | undefined) => c !== undefined && /[A-Za-z0-9_]/.test(c);
            let best: any = null;
            let bestSpan: [number, number] | null = null;
            for (const k of index.keywords) {
              if (!k.name) continue;
              const n = k.name.toLowerCase();
              let i = low.indexOf(n);
              while (i !== -1) {
                const en = i + n.length;
                const ok = (i === 0 || !isW(low[i - 1])) && (en >= low.length || !isW(low[en]));
                if (ok && col > i && col <= en && (!best || n.length > best.name.length)) {
                  best = k;
                  bestSpan = [i + 1, en + 1];
                }
                i = low.indexOf(n, i + 1);
              }
            }
            if (!best || !bestSpan) return [];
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
            const { root, file: focusedFile, index } = lookupRef.current;
            if (!model || !root || !index) return { actions: [], dispose: () => {} };
            const curFile = fileForModel(model);
            if (!curFile || !isRobotFile(curFile) || curFile !== focusedFile) return { actions: [], dispose: () => {} };
            if (model.getLineCount() > 6000) return { actions: [], dispose: () => {} };
            const line: string = model.getLineContent(range.startLineNumber) ?? "";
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
            const rel = relativeImportPath(curFile, root, cand.source);
            // Insert after the last import in *** Settings ***, else after the header, else new section.
            const text: string = model.getValue() ?? "";
            const lines = text.split("\n");
            let header = -1;
            let lastImport = -1;
            let nextSection = lines.length;
            for (let i = 0; i < lines.length; i++) {
              if (/^\s*\*{3}.*\*{3}\s*$/.test(lines[i])) {
                if (header === -1 && /settings/i.test(lines[i])) header = i;
                else if (header !== -1 && nextSection === lines.length) nextSection = i;
              } else if (header !== -1 && nextSection === lines.length && /^\s*(Resource|Library|Variables)\s+\S+/.test(lines[i])) {
                lastImport = i;
              }
            }
            let insertLine: number;
            let insertText: string;
            if (header === -1) {
              insertLine = 0;
              insertText = `*** Settings ***\nResource    ${rel}\n\n`;
            } else if (lastImport !== -1) {
              insertLine = lastImport;
              const maxCol = (model.getLineContent(insertLine + 1) ?? "").length + 1;
              return {
                actions: [
                  {
                    title: `Import "${cand.name}" from "${cand.source}"`,
                    kind: "quickfix",
                    edit: {
                      edits: [
                        {
                          resource: model.uri,
                          versionId: model.getVersionId(),
                          textEdit: {
                            range: {
                              startLineNumber: insertLine + 1,
                              startColumn: maxCol,
                              endLineNumber: insertLine + 1,
                              endColumn: maxCol,
                            },
                            text: `\nResource    ${rel}`,
                          },
                        },
                      ],
                    },
                  },
                ],
                dispose: () => {},
              };
            } else {
              insertLine = header;
              const maxCol = (model.getLineContent(insertLine + 1) ?? "").length + 1;
              return {
                actions: [
                  {
                    title: `Import "${cand.name}" from "${cand.source}"`,
                    kind: "quickfix",
                    edit: {
                      edits: [
                        {
                          resource: model.uri,
                          versionId: model.getVersionId(),
                          textEdit: {
                            range: {
                              startLineNumber: insertLine + 1,
                              startColumn: maxCol,
                              endLineNumber: insertLine + 1,
                              endColumn: maxCol,
                            },
                            text: `\nResource    ${rel}`,
                          },
                        },
                      ],
                    },
                  },
                ],
                dispose: () => {},
              };
            }
            void insertLine;
            void insertText;
            // No-settings-section case: prepend a new section at the top.
            return {
              actions: [
                {
                  title: `Import "${cand.name}" from "${cand.source}"`,
                  kind: "quickfix",
                  edit: {
                    edits: [
                      {
                        resource: model.uri,
                        versionId: model.getVersionId(),
                        textEdit: {
                          range: { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 1 },
                          text: `*** Settings ***\nResource    ${rel}\n\n`,
                        },
                      },
                    ],
                  },
                },
              ],
              dispose: () => {},
            };
          } catch {
            return { actions: [], dispose: () => {} };
          }
        },
      });
    } catch { /* ignore */ }
  }
}

/** Split a space-separated RF data line. Null when not a convertible data line. */
export function splitDataLine(line: string): { indent: string; cells: string[] } | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) return null;
  if (/^\*{3}.*\*{3}\s*$/.test(trimmed)) return null;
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

/** Convert space-separated rows to pipe format. */
export function toPipeLines(lines: string[]): { changed: boolean; lines: string[] } {
  let changed = false;
  const out = lines.map((raw) => {
    const p = splitDataLine(raw);
    if (!p) return raw;
    const built = `${p.indent}| ${p.cells.join(" | ")} |`;
    if (built !== raw) changed = true;
    return built;
  });
  return { changed, lines: out };
}

/** Convert pipe rows to 4-space format. */
export function toSpaceLines(lines: string[]): { changed: boolean; lines: string[] } {
  let changed = false;
  const out = lines.map((raw) => {
    const trimmed = raw.trim();
    if (!trimmed || !trimmed.includes("|") || trimmed.startsWith("#")) return raw;
    if (/^\*{3}.*\*{3}\s*$/.test(trimmed)) return raw;
    const indent = raw.match(/^\s*/)![0];
    const cells = trimmed
      .replace(/^\|+/, "")
      .replace(/\|+$/, "")
      .split("|")
      .map((c) => c.trim())
      .filter((c) => c);
    if (cells.length < 2) return raw;
    const built = `${indent}${cells.join("    ")}`;
    if (built !== raw) changed = true;
    return built;
  });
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
    if (!text || text.length > 300_000) return;
    const blocks = parseRobotBlocks(text);
    const owner = blocks
      .filter((b) => b.kind !== "section" && b.line <= pos.lineNumber && pos.lineNumber <= b.endLine)
      .sort((a, b) => b.line - a.line)[0];
    if (!owner) return;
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
      if (/^\s*\*{3}.*\*{3}\s*$/.test(raw) && ln !== owner.line && ln !== other.line) return;
    }
    const aLines: string[] = [];
    for (let ln = owner.line; ln <= owner.endLine; ln++) aLines.push(model.getLineContent(ln) ?? "");
    const bLines: string[] = [];
    for (let ln = other.line; ln <= other.endLine; ln++) bLines.push(model.getLineContent(ln) ?? "");
    ed.executeEdits("easyrf.moveblock", [
      { range: new mon.Range(owner.line, 1, owner.endLine, model.getLineMaxColumn(owner.endLine)), text: bLines.join("\n") },
      { range: new mon.Range(other.line, 1, other.endLine, model.getLineMaxColumn(other.endLine)), text: aLines.join("\n") },
    ]);
    // Place the cursor on the moved definition line.
    const movedTop = dir < 0 ? other.line : other.endLine - (owner.endLine - owner.line);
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
    if (!text || text.length > 300_000) return;
    const defs = parseRobotBlocks(text)
      .filter((b) => b.kind !== "section")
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

export function registerRobotEditorActions(
  ed: any,
  mon: any,
  deps: {
    actionsRef: React.MutableRefObject<any>;
    slotsRef: React.MutableRefObject<{ mainFile: string; splitFile: string }>;
    mainEditorRef: React.MutableRefObject<any>;
    splitEditorRef: React.MutableRefObject<any>;
  }
) {
  const { actionsRef, slotsRef, mainEditorRef } = deps;
  const applyLines = (fn: (lines: string[]) => { changed: boolean; lines: string[] }) => {
    try {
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
          const model = ed.getModel?.();
          const pos = ed.getPosition?.();
          if (!model || !pos) return;
          const line: string = model.getLineContent(pos.lineNumber) ?? "";
          const re = /[$@&%]\{[^{}]*\}/g;
          let m: RegExpExecArray | null;
          while ((m = re.exec(line))) {
            const vs = m.index + 1;
            const ve = vs + m[0].length;
            if (pos.column >= vs && pos.column <= ve) {
              actionsRef.current?.renameVariable?.(m[0]);
              return;
            }
          }
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.revealInExplorer",
      label: "Reveal in Explorer",
      order: 11,
      run: () => {
        try {
          const sameMain = (() => {
            try {
              return ed.getModel?.() === mainEditorRef.current?.getModel?.();
            } catch {
              return true;
            }
          })();
          const f = sameMain ? slotsRef.current?.mainFile : slotsRef.current?.splitFile;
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
      label: "Add [Documentation] Stub to Keyword",
      order: 14,
      run: () => {
        try {
          const model = ed.getModel?.();
          const pos = ed.getPosition?.();
          if (!model || !pos) return;
          const text: string = model.getValue() ?? "";
          if (text.length > 300_000) return;
          const owner = parseRobotBlocks(text)
            .filter((b) => b.kind === "keyword" && b.line <= pos.lineNumber && pos.lineNumber <= b.endLine)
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
      run: () => moveBlock(ed, mon, -1),
    },
    {
      id: "easyrf.moveBlockDown",
      label: "Move Test/Keyword Down",
      order: 16,
      run: () => moveBlock(ed, mon, 1),
    },
    {
      id: "easyrf.newTestHere",
      label: "New Test Case Here…",
      order: 17,
      run: () => {
        try {
          const sameMain = (() => {
            try {
              return ed.getModel?.() === mainEditorRef.current?.getModel?.();
            } catch {
              return true;
            }
          })();
          const f = sameMain ? slotsRef.current?.mainFile : slotsRef.current?.splitFile;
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
          const sameMain = (() => {
            try {
              return ed.getModel?.() === mainEditorRef.current?.getModel?.();
            } catch {
              return true;
            }
          })();
          const f = sameMain ? slotsRef.current?.mainFile : slotsRef.current?.splitFile;
          actionsRef.current?.openBuilder?.(f);
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.rerunFailed",
      label: "Rerun Failed Tests in File",
      order: 19,
      run: () => {
        try {
          actionsRef.current?.rerunFailedInFile?.();
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.surroundFor",
      label: "Surround With FOR Loop",
      order: 20,
      run: () => surroundBlock(ed, mon, "FOR    ${item}    IN    @{ITEMS}", "END"),
    },
    {
      id: "easyrf.surroundIf",
      label: "Surround With IF Block",
      order: 21,
      run: () => surroundBlock(ed, mon, "IF    ${condition}", "END"),
    },
    {
      id: "easyrf.surroundTry",
      label: "Surround With TRY / EXCEPT",
      order: 22,
      run: () => surroundTry(ed, mon),
    },
    {
      id: "easyrf.logVariable",
      label: "Insert Log for Variable Under Cursor",
      order: 23,
      run: () => {
        try {
          const model = ed.getModel?.();
          const pos = ed.getPosition?.();
          if (!model || !pos) return;
          const line: string = model.getLineContent(pos.lineNumber) ?? "";
          const re = /[$@&%]\{[^{}]*\}/g;
          let m: RegExpExecArray | null;
          while ((m = re.exec(line))) {
            const vs = m.index + 1;
            const ve = vs + m[0].length;
            if (pos.column >= vs && pos.column <= ve) {
              const indent = line.match(/^\s*/)?.[0] ?? "    ";
              const base = indent || "    ";
              ed.executeEdits("easyrf.logvar", [
                {
                  range: new mon.Range(pos.lineNumber + 1, 1, pos.lineNumber + 1, 1),
                  text: `${base}Log    ${m[0]}\n`,
                },
              ]);
              ed.setPosition({ lineNumber: pos.lineNumber + 1, column: base.length + 8 + m[0].length + 1 });
              ed.focus();
              return;
            }
          }
        } catch { /* ignore */ }
      },
    },
    {
      id: "easyrf.gotoNextTest",
      label: "Go to Next Test / Keyword",
      order: 24,
      run: () => gotoSiblingDef(ed, 1),
    },
    {
      id: "easyrf.gotoPrevTest",
      label: "Go to Previous Test / Keyword",
      order: 25,
      run: () => gotoSiblingDef(ed, -1),
    },
  ];
  for (const d of defs) {
    try {
      ed.addAction({
        id: d.id,
        label: d.label,
        contextMenuGroupId: "easyrf",
        contextMenuOrder: d.order,
        run: d.run,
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
} | null;

const CONTROL_OPEN = new Set(["FOR", "WHILE", "IF", "TRY", "GROUP"]);
const CONTROL_MID_IF = new Set(["ELSE", "ELSE IF"]);
const CONTROL_MID_TRY = new Set(["EXCEPT", "FINALLY"]);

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

function firstMeaningfulCell(line: string): { text: string; startCol: number } | null {
  const cells = splitRfCells(line);
  const i = keywordCellIndex(cells);
  return cells[i] ?? null;
}

export function computeRfDiagnostics(content: string, index: RfIndex): RfDiag[] {
  const out: RfDiag[] = [];
  if (!content || content.length > 300_000 || !index) return out;
  const lines = content.split("\n");
  if (lines.length > 6000) return out;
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
  const checkTemplate = (lineNo: number, value: { text: string; startCol: number } | undefined) => {
    if (!value || !value.text || value.text.toUpperCase() === "NONE") return;
    if (value.text.includes("$")) return; // variable — resolved at runtime
    if (!allNames.has(value.text.toLowerCase())) {
      out.push({
        line: lineNo,
        startCol: value.startCol,
        endCol: value.startCol + value.text.length,
        message: `Unknown template keyword "${value.text}".`,
        severity: "warning",
      });
    }
  };
  let section = "";
  let seenTests = new Map<string, number>();
  let seenKws = new Map<string, number>();
  const stack: { type: string; line: number }[] = [];
  const isControlLine = (first: string | null) => first != null && /^(FOR|WHILE|IF|ELSE|ELSE IF|TRY|EXCEPT|FINALLY|END|GROUP|BREAK|CONTINUE|RETURN|SKIP)$/i.test(first);
  for (let li = 0; li < lines.length; li++) {
    const lineNo = li + 1;
    const raw = lines[li] ?? "";
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    const secM = raw.match(/^\s*\*{3}\s*(.+?)\s*\*{3}\s*$/);
    if (secM) {
      const n = secM[1].toLowerCase();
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
        }
      }
      continue;
    }
    if (section !== "test cases" && section !== "tasks" && section !== "keywords") continue;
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
      }
      continue; // definition line — never a call or control word
    }
    const first = firstMeaningfulCell(raw);
    if (!first) continue;
    // Bracket tags are never calls: only [Arguments]/[Return] are keyword-only.
    if (first.text.startsWith("[")) {
      const tagM = first.text.match(/^\[([^\]]+)\]/);
      const tag = (tagM?.[1] ?? "").trim().toLowerCase();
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
    if (/^run keyword/i.test(kwText)) continue; // dynamic dispatch
    if (isControlLine(kwText)) continue;
    const cands = byName.get(kwText.toLowerCase());
    if (!cands?.length) continue;
    const minReq = Math.min(...cands.map((c) => c.required));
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
    const nextRaw = lines[li + 1] ?? "";
    if (/^\s*\.\.\./.test(nextRaw)) continue; // call continues on the next line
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
export function syncRfMarkers(mon: any, editors: { ed: any; file: string }[], index: RfIndex): number[] {
  const counts: number[] = [];
  try {
    if (!mon) return editors.map(() => 0);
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
      if (!text || text.length > 300_000) {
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
