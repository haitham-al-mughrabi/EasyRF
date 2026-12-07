// Pro editor upgrades: CodeLens, rename/references, document links, colors,
// workspace symbols, ghost completions, cell navigation, auto-END, error lens
// and test gutter. All defensive — any failure is a no-op so the base editor
// keeps working.
import type React from "react";
import {
  parseRobotBlocks,
  splitRobotCells,
  findUnclosedOpener,
  splitRfCells,
  keywordCellIndex,
  getTestAtLine,
  getKeywordAtLine,
} from "./robotEditorFeatures";
import { isRobotFile, matchSectionHeader } from "./robotLanguage";
import { LIMITS } from "./limits";

export type ProLookupRef = React.MutableRefObject<{
  root: string;
  file: string;
  index: {
    keywords: { name: string; source: string; docType?: string; line: number; args: string[]; doc?: string }[];
    variables: { name: string; source: string; line: number; value: string }[];
  } | null;
}>;

export type ProCtx = {
  actionsRef: React.MutableRefObject<any>;
  editorsRef: React.MutableRefObject<Record<string, any>>;
  paneFilesRef: React.MutableRefObject<Record<string, string>>;
  testStatusRef?: React.MutableRefObject<Record<string, { status: string; elapsed: number }>>;
  settingsRef?: React.MutableRefObject<any>;
};

function isW(c: string | undefined) {
  return c !== undefined && /[A-Za-z0-9_]/.test(c);
}

function fileForModel(ctx: ProCtx, model: any): string {
  try {
    for (const [id, ed] of Object.entries(ctx.editorsRef.current ?? {})) {
      try {
        if (ed && (ed as any)?.getModel?.() === model) {
          return ctx.paneFilesRef.current?.[id] ?? "";
        }
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
  return "";
}

function countRefsInText(text: string, name: string): number {
  try {
    if (!name || !text) return 0;
    const esc = name.trim().split(/\s+/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
    if (!esc) return 0;
    const re = new RegExp(`(?:^|\\W)${esc}(?=\\W|$)`, "gi");
    let n = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      n++;
      if (n > 50) break;
      if (m.index === re.lastIndex) re.lastIndex++;
    }
    // Subtract the definition itself for keyword blocks.
    return Math.max(0, n - 1);
  } catch {
    return 0;
  }
}

function importTargetAt(line: string): { stmt: string; target: string; startCol: number } | null {
  const sm = line.match(/^\s*(Resource|Library|Variables)\s+(\S+)/);
  if (sm) return { stmt: sm[1], target: sm[2], startCol: line.indexOf(sm[2]) + 1 };
  if (/^\s*\|/.test(line)) {
    const cells = splitRfCells(line);
    if (cells.length >= 2 && /^(resource|library|variables)$/i.test(cells[0].text) && !cells[1].text.startsWith("#")) {
      return { stmt: cells[0].text, target: cells[1].text, startCol: cells[1].startCol };
    }
  }
  return null;
}

export function registerRobotProFeatures(mon: any, lookupRef: ProLookupRef, ctx: ProCtx) {
  // ---- CodeLens: Run above tests, refs + run above keywords, tags + locator ----
  try {
    mon.languages.registerCodeLensProvider("robotframework", {
      provideCodeLenses: (model: any) => {
        try {
          const st: any = ctx.settingsRef?.current?.editor ?? {};
          const enabled = st?.codeLens !== false;
          if (!enabled || !model || model.getLineCount() > LIMITS.featureLines) return { lenses: [], dispose: () => {} };
          const showTests = st?.codeLensTests !== false;
          const showKeywords = st?.codeLensKeywords !== false;
          if (!showTests && !showKeywords && st?.tagLens === false && st?.locatorLens === false) return { lenses: [], dispose: () => {} };
          const text: string = model.getValue?.() ?? "";
          if (!text || text.length > LIMITS.featureChars) return { lenses: [], dispose: () => {} };
          const blocks = parseRobotBlocks(text);
          const lenses: any[] = [];
          const statusMap = ctx.testStatusRef?.current ?? {};
          try {
            const flakyRaw = (typeof localStorage !== "undefined" ? localStorage.getItem("easyrf.flaky.v1") : null) ?? "";
            void flakyRaw;
          } catch { /* ignore */ }
          for (const b of blocks) {
            if (b.kind !== "test" && b.kind !== "keyword") continue;
            if (b.kind === "test" && !showTests) continue;
            if (b.kind === "keyword" && !showKeywords) continue;
            const lineText = model.getLineContent?.(b.line) ?? "";
            void lineText;
            if (b.kind === "test") {
              const stt = (statusMap as any)[b.name];
              const extra = stt
                ? stt.status === "pass" ? `  •  ✓ ${Math.round(stt.elapsed)}ms` : stt.status === "fail" ? `  •  ✗ ${Math.round(stt.elapsed)}ms` : ""
                : "";
              // Flaky from localStorage cache (set by App effect via computeFlaky).
              let flaky = "";
              try {
                const raw = localStorage.getItem("easyrf.flaky.v1") ?? "";
                if (raw) {
                  const m = JSON.parse(raw) as Record<string, { runs: number; fails: number }>;
                  const f = (m as any)[b.name];
                  if (f && f.runs >= 2 && f.fails > 0 && f.fails < f.runs && st?.flakyLens !== false) flaky = `  •  ↻ flaky ${f.fails}/${f.runs}`;
                }
              } catch { /* ignore */ }
              lenses.push({
                range: new mon.Range(b.line, 1, b.line, 1),
                command: { id: "easyrf.runTestUnderCursor", title: `▶ Run "${truncateLens(b.name)}"${extra}${flaky}`, arguments: [{ line: b.line, name: b.name }] },
              });
            } else {
              const refs = countRefsInText(text, b.name);
              lenses.push({
                range: new mon.Range(b.line, 1, b.line, 1),
                command: {
                  id: "easyrf.findUsages",
                  title: `${refs === 0 ? "0 refs" : `${refs} ref${refs === 1 ? "" : "s"}`}  •  ▶ Run`,
                  arguments: [{ line: b.line, name: b.name }],
                },
              });
            }
            if (lenses.length >= 120) break;
          }
          // Tag + locator lenses per row (capped).
          try {
            if ((st?.tagLens !== false || st?.locatorLens !== false) && lenses.length < 180) {
              const n = Math.min(model.getLineCount(), 2000);
              const tagRe = /\[Tags\]/i;
              for (let ln = 1; ln <= n; ln++) {
                const line: string = model.getLineContent?.(ln) ?? "";
                if (!line || line.length > 500) continue;
                if (st?.tagLens !== false && tagRe.test(line)) {
                  const tags = line.split(/(?: {2,}|\t)|\|/).map((c) => c.trim()).filter((c) => c && !/^\[Tags\]$/i.test(c) && !c.startsWith("#") && !c.startsWith("|"));
                  if (tags.length && lenses.length < 180) {
                    lenses.push({ range: new mon.Range(ln, 1, ln, 1), command: { id: "easyrf.gotoTest", title: `${tags.length} tag${tags.length === 1 ? "" : "s"}: ${tags.slice(0, 3).join(", ")}${tags.length > 3 ? "…" : ""}`, arguments: [{ line: ln }] } });
                  }
                } else if (st?.locatorLens !== false && /^\s+(Click|Fill Text|Type Text|Get Text|Wait For Elements State|Hover|Focus|Get Attribute|Press Keys)\b/i.test(line)) {
                  if (lenses.length < 180) {
                    lenses.push({ range: new mon.Range(ln, 1, ln, 1), command: { id: "easyrf.gotoSymbol", title: "◎ Test locator in Browser panel", arguments: [{ line: ln }] } });
                  }
                }
                if (lenses.length >= 180) break;
              }
            }
          } catch { /* ignore */ }
          return { lenses, dispose: () => {} };
        } catch {
          return { lenses: [], dispose: () => {} };
        }
      },
      resolveCodeLens: (_m: any, lens: any) => lens,
    });
  } catch { /* ignore */ }

  // Register lens commands globally when the API exists (standalone monaco).
  try {
    const cmds = (mon as any).commands ?? (mon as any).editor?.commands;
    if (cmds && typeof cmds.registerCommand === "function") {
      try {
        cmds.registerCommand("easyrf.pro.runLens", (_a: any, args: any) => {
          try {
            const name = args?.name as string | undefined;
            if (name) ctx.actionsRef.current?.runSingleTest?.(name);
          } catch { /* ignore */ }
        });
      } catch { /* ignore */ }
      try {
        cmds.registerCommand("easyrf.pro.refsLens", (_a: any, args: any) => {
          try {
            const name = args?.name as string | undefined;
            if (name) ctx.actionsRef.current?.showUsages?.(name);
          } catch { /* ignore */ }
        });
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }

  // ---- Rename: F2 inline (same file). Cross-file stays in the app modal. ----
  try {
    mon.languages.registerRenameProvider("robotframework", {
      provideRenameEdits: (model: any, position: any, newName: string) => {
        try {
          if ((ctx.settingsRef?.current as any)?.editor?.renameProvider === false) return null;
          if (!model || !newName || !newName.trim()) return null;
          const line: string = model.getLineContent(position.lineNumber) ?? "";
          const col = position.column;
          // Variable rename: ${OLD} -> ${NEW} everywhere in file.
          const varRe = /[$@&%]\{[^{}]*\}/g;
          let m: RegExpExecArray | null;
          while ((m = varRe.exec(line))) {
            const vs = m.index + 1;
            const ve = vs + m[0].length;
            if (col >= vs && col <= ve) {
              const oldV = m[0];
              const inner = newName.trim().replace(/^[$@&%]\{|}$/g, "");
              const sigil = oldV[0];
              const replacement = `${sigil}{${inner}}`;
              const text: string = model.getValue?.() ?? "";
              const edits: any[] = [];
              const re = new RegExp(oldV.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
              const lines = text.split("\n");
              for (let i = 0; i < lines.length; i++) {
                let idx = 0;
                const l = lines[i];
                let mm: RegExpExecArray | null;
                const rx = new RegExp(oldV.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
                while ((mm = rx.exec(l))) {
                  edits.push({ resource: model.uri, versionId: model.getVersionId(), textEdit: { range: new mon.Range(i + 1, mm.index + 1, i + 1, mm.index + 1 + oldV.length), text: replacement } });
                  if (edits.length >= 200) break;
                  idx++;
                  void idx;
                }
                if (edits.length >= 200) break;
              }
              void re;
              if (!edits.length) return null;
              return { edits };
            }
          }
          // Keyword rename: longest workspace match at cursor, same-file edits.
          const { index } = lookupRef.current;
          const low = line.toLowerCase();
          let best: string | null = null;
          const names: string[] = [...((index?.keywords ?? []).map((k) => k.name))];
          for (const n of names) {
            if (!n) continue;
            const nl = n.toLowerCase();
            let i = low.indexOf(nl);
            while (i !== -1) {
              const en = i + nl.length;
              if ((i === 0 || !isW(low[i - 1])) && (en >= low.length || !isW(low[en])) && col > i && col <= en) {
                if (!best || n.length > best.length) best = n;
              }
              i = low.indexOf(nl, i + 1);
            }
          }
          if (!best) return null;
          const cleanNew = newName.trim();
          if (!cleanNew || cleanNew.length > 120) return null;
          const matches = model.findMatches?.(best, false, false, false, null, false, 200) ?? [];
          const edits = matches.map((r: any) => ({
            resource: model.uri,
            versionId: model.getVersionId(),
            textEdit: { range: r.range, text: cleanNew },
          }));
          if (!edits.length) return null;
          return { edits };
        } catch {
          return null;
        }
      },
    });
  } catch { /* ignore */ }

  // ---- References: Shift+F12 peek (same file occurrences). ----
  try {
    mon.languages.registerReferenceProvider("robotframework", {
      provideReferences: (model: any, position: any) => {
        try {
          if ((ctx.settingsRef?.current as any)?.editor?.references === false) return [];
          if (!model) return [];
          const line: string = model.getLineContent(position.lineNumber) ?? "";
          const col = position.column;
          const varRe = /[$@&%]\{[^{}]*\}/g;
          let m: RegExpExecArray | null;
          while ((m = varRe.exec(line))) {
            if (col >= m.index + 1 && col <= m.index + 1 + m[0].length) {
              return (model.findMatches?.(m[0], false, false, false, null, false, 200) ?? []).map((r: any) => ({ uri: model.uri, range: r.range }));
            }
          }
          const { index } = lookupRef.current;
          const low = line.toLowerCase();
          let best: string | null = null;
          for (const k of index?.keywords ?? []) {
            if (!k.name) continue;
            const nl = k.name.toLowerCase();
            let i = low.indexOf(nl);
            while (i !== -1) {
              const en = i + nl.length;
              if ((i === 0 || !isW(low[i - 1])) && (en >= low.length || !isW(low[en])) && col > i && col <= en) {
                if (!best || k.name.length > best.length) best = k.name;
              }
              i = low.indexOf(nl, i + 1);
            }
          }
          if (best) {
            return (model.findMatches?.(best, false, false, false, null, false, 200) ?? []).map((r: any) => ({ uri: model.uri, range: r.range }));
          }
          const word = model.getWordAtPosition?.(position)?.word;
          if (word && word.length > 1) {
            return (model.findMatches?.(word, false, false, false, null, false, 200) ?? []).map((r: any) => ({ uri: model.uri, range: r.range }));
          }
          return [];
        } catch {
          return [];
        }
      },
    });
  } catch { /* ignore */ }

  // ---- Document links: Ctrl+Click import paths without hover. ----
  try {
    mon.languages.registerLinkProvider("robotframework", {
      provideLinks: (model: any) => {
        try {
          if ((ctx.settingsRef?.current as any)?.editor?.documentLinks === false) return { links: [] };
          if ((ctx.settingsRef?.current as any)?.editor?.definition === false) return { links: [] };
          if (!model || model.getLineCount() > LIMITS.featureLines) return { links: [] };
          const links: any[] = [];
          const n = Math.min(model.getLineCount(), 2000);
          for (let ln = 1; ln <= n; ln++) {
            const line: string = model.getLineContent(ln) ?? "";
            const imp = importTargetAt(line);
            if (!imp || !imp.target || imp.target.includes("$") || /^(https?:|\/|([A-Za-z]:))/.test(imp.target)) continue;
            links.push({ range: new mon.Range(ln, imp.startCol, ln, imp.startCol + imp.target.length), url: `easyrf-import:${encodeURIComponent(imp.target)}#${ln}` });
            if (links.length >= 200) break;
          }
          return { links };
        } catch {
          return { links: [] };
        }
      },
    });
  } catch { /* ignore */ }

  // ---- Colors: #rrggbb / #rgb picker in Variables + anywhere. ----
  try {
    mon.languages.registerColorProvider("robotframework", {
      provideDocumentColors: (model: any) => {
        try {
          if ((ctx.settingsRef?.current as any)?.editor?.colorPreview === false) return [];
          if (!model || model.getLineCount() > 3000) return [];
          const out: any[] = [];
          const n = Math.min(model.getLineCount(), 1500);
          for (let ln = 1; ln <= n; ln++) {
            const line: string = model.getLineContent(ln) ?? "";
            if (!line.includes("#")) continue;
            const re = /#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
            let m: RegExpExecArray | null;
            while ((m = re.exec(line))) {
              const hex = m[0];
              let r = 0, g = 0, b = 0;
              if (hex.length === 4) {
                r = parseInt(hex[1] + hex[1], 16) / 255;
                g = parseInt(hex[2] + hex[2], 16) / 255;
                b = parseInt(hex[3] + hex[3], 16) / 255;
              } else {
                r = parseInt(hex.slice(1, 3), 16) / 255;
                g = parseInt(hex.slice(3, 5), 16) / 255;
                b = parseInt(hex.slice(5, 7), 16) / 255;
              }
              out.push({ color: { red: r, green: g, blue: b, alpha: 1 }, range: new mon.Range(ln, m.index + 1, ln, m.index + 1 + hex.length) });
              if (out.length >= 100) return out;
            }
          }
          return out;
        } catch {
          return [];
        }
      },
      provideColorPresentations: (model: any, info: any) => {
        try {
          const { red, green, blue } = info.color;
          const hex = `#${[red, green, blue].map((v: number) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
          return [{ label: hex, textEdit: { range: info.range, text: hex } }];
        } catch {
          return [];
        }
      },
    });
  } catch { /* ignore */ }

  // ---- Workspace symbols: Cmd+T across files (keywords + variables + tests). ----
  try {
    mon.languages.registerWorkspaceSymbolProvider("robotframework", {
      provideWorkspaceSymbols: (query: string) => {
        try {
          if ((ctx.settingsRef?.current as any)?.editor?.workspaceSymbols === false) return [];
          const { index } = lookupRef.current;
          if (!index) return [];
          const q = (query ?? "").toLowerCase().trim();
          const out: any[] = [];
          const push = (name: string, kind: any, source: string, line: number) => {
            if (q && !name.toLowerCase().includes(q)) return;
            out.push({
              name,
              kind,
              location: { uri: mon.Uri?.file ? mon.Uri.file(`${lookupRef.current.root}/${source}`) : { path: `${lookupRef.current.root}/${source}` }, range: new mon.Range(line, 1, line, 1) },
              containerName: source,
            });
          };
          const SK = mon.languages.SymbolKind;
          for (const k of index.keywords ?? []) {
            if (out.length >= 200) break;
            push(k.name, SK.Function, k.source, k.line);
          }
          for (const v of (index as any).variables ?? []) {
            if (out.length >= 300) break;
            push(v.name, SK.Variable ?? SK.Field, v.source, v.line);
          }
          return out;
        } catch {
          return [];
        }
      },
    });
  } catch { /* ignore */ }

  // ---- Ghost completions: keyword tail as inline suggestion. ----
  try {
    (mon.languages as any).registerInlineCompletionsProvider?.("robotframework", {
      provideInlineCompletions: (model: any, position: any) => {
        try {
          const st = ctx.settingsRef?.current?.editor as any;
          if (st?.trustedWorkspace === false) return { items: [] };
          const enabled = st?.inlineCompletions !== false;
          if (!enabled || !model) return { items: [] };
          const { index } = lookupRef.current;
          if (!index) return { items: [] };
          const line: string = model.getLineContent(position.lineNumber) ?? "";
          const before = line.slice(0, position.column - 1);
          if (!before || /^\s*$/.test(before) || before.trim().length < 2) return { items: [] };
          if (/[$@&%{]\s*$/.test(before)) return { items: [] };
          const cell = splitRobotCells(before).pop() ?? "";
          const needle = cell.replace(/^\.\.\.\s*/, "").trim();
          if (needle.length < 2) return { items: [] };
          const low = needle.toLowerCase();
          const hit = (index.keywords ?? []).find((k) => k.name && k.name.toLowerCase().startsWith(low) && k.name.length > needle.length);
          if (!hit) return { items: [] };
          const tail = hit.name.slice(needle.length);
          return {
            items: [{ insertText: tail, range: new mon.Range(position.lineNumber, position.column, position.lineNumber, position.column), command: { id: "", title: "" } as any }],
          };
        } catch {
          return { items: [] };
        }
      },
      freeInlineCompletions: () => {},
    });
  } catch { /* ignore */ }

  // ---- Quick fixes: merge conflict hunks (Take Ours / Theirs / Both). ----
  try {
    mon.languages.registerCodeActionProvider("robotframework", {
      provideCodeActions: (model: any, _range: any, context: any) => {
        try {
          const cst: any = (ctx.settingsRef?.current as any)?.editor ?? {};
          if (cst?.quickfixMerge === false || cst?.lightbulb === false || cst?.conflictMarkers === false) return { actions: [], dispose: () => {} };
          if (!model || model.getLineCount() > 10000) return { actions: [], dispose: () => {} };
          const actions: any[] = [];
          const markers = (context?.markers ?? []).filter(
            (mk: any) => (mk as any).source === "conflict" || (mk as any).owner === "conflict"
          );
          if (!markers.length) return { actions: [], dispose: () => {} };
          const text: string = model.getValue?.() ?? "";
          const hunks = findConflictHunks(text);
          if (!hunks.length) return { actions: [], dispose: () => {} };
          for (const hk of markers.slice(0, 3)) {
            const ln = hk.startLineNumber as number;
            const hunk = hunks.find((h) => ln >= h.start && ln <= h.end);
            if (!hunk) continue;
            const last = model.getLineCount();
            const range = hunk.end < last
              ? { startLineNumber: hunk.start, startColumn: 1, endLineNumber: hunk.end + 1, endColumn: 1 }
              : { startLineNumber: Math.max(1, hunk.start - 1), startColumn: model.getLineMaxColumn?.(Math.max(1, hunk.start - 1)) ?? 1, endLineNumber: hunk.end, endColumn: model.getLineMaxColumn?.(hunk.end) ?? 1 };
            const mkEdit = (t: string) => ({
              resource: model.uri,
              versionId: model.getVersionId(),
              textEdit: { range, text: t },
            });
            const oursText = hunk.ours.join("\n") + (hunk.ours.length ? "\n" : "");
            const theirsText = hunk.theirs.join("\n") + (hunk.theirs.length ? "\n" : "");
            actions.push({
              title: `Take Ours (lines ${hunk.start}–${hunk.mid - 1})`,
              kind: "quickfix",
              edit: { edits: [mkEdit(oursText)] },
            });
            actions.push({
              title: `Take Theirs (lines ${hunk.mid + 1}–${hunk.end - 1})`,
              kind: "quickfix",
              edit: { edits: [mkEdit(theirsText)] },
            });
            actions.push({
              title: "Take Both (ours then theirs)",
              kind: "quickfix",
              edit: { edits: [mkEdit(oursText + theirsText)] },
            });
            if (actions.length >= 3) break;
          }
          return { actions: actions.slice(0, 3), dispose: () => {} };
        } catch {
          return { actions: [], dispose: () => {} };
        }
      },
    });
  } catch { /* ignore */ }

  // ---- On-type: auto-indent helpers are in language config; add Tab cell jump via actions (per editor). ----
}

function truncateLens(s: string, n = 48): string {
  const t = String(s ?? "");
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

/** 0-based index of the next cell-content start strictly after `col0`,
 *  or -1 when there is no further cell on the line. */
export function nextCellStart(line: string, col0: number): number {
  const m = / {2,}|\t/g;
  m.lastIndex = Math.max(0, col0);
  const mm = m.exec(line);
  if (!mm) return -1;
  let c = mm.index + mm[0].length;
  while (c < line.length && (line[c] === " " || line[c] === "\t")) c++;
  return c;
}

export type PrevCellMove = { kind: "move"; column: number } | { kind: "outdent" };

/** Where Shift+Tab should go from `col0` (0-based): the previous cell's
 *  start, or a real outdent when already in the first cell. */
export function prevCellMove(line: string, col0: number): PrevCellMove {
  const seps: number[] = [];
  const re = / {2,}|\t/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) seps.push(m.index);
  const prev = [...seps].reverse().find((s) => s < col0 - 1);
  if (prev === undefined) return { kind: "outdent" };
  let s = prev - 1;
  while (s >= 0 && line[s] !== " " && line[s] !== "\t") s--;
  if (s + 2 <= 1) return { kind: "outdent" };
  return { kind: "move", column: s + 2 };
}

/** Spaces for one Tab press: always a full separator (tabSize spaces),
 *  never a partial hop to the next tab stop (a 1-space "tab" doesn't even
 *  form an RF cell separator, which needs 2+ spaces). */
export function tabInsertText(_col1Based: number, tabSize: number, insertSpaces: boolean): string {
  const ts = Math.min(8, Math.max(2, tabSize | 0 || 4));
  if (!insertSpaces) return "\t";
  return " ".repeat(ts);
}

/** Standard single-cursor Tab: insert spaces/a tab at each cursor instead of
 *  indenting whole lines (what indentLines does). Ranges keep native Tab
 *  behavior via indentLines. */
function insertTabSpaces(ed: any, mon: any, ctx: ProCtx) {
  try {
    const model = ed.getModel?.();
    const sels = ed.getSelections?.() ?? [];
    if (!model || !sels.length) return;
    const anyRange = sels.some((s: any) => {
      try { return !s.isEmpty?.(); } catch { return true; }
    });
    if (anyRange) {
      try { (ed.getAction?.("editor.action.indentLines") as any)?.run?.(); } catch { /* ignore */ }
      return;
    }
    let tabSize = 4;
    let insertSpaces = true;
    try {
      const es = (ctx.settingsRef?.current as any)?.editor ?? {};
      if (Number.isFinite(es.tabSize)) tabSize = es.tabSize;
      else if (typeof model.getOptions?.().tabSize === "number") tabSize = model.getOptions().tabSize;
      if (es.insertSpaces === false) insertSpaces = false;
    } catch { /* ignore */ }
    const edits: any[] = [];
    const news: any[] = [];
    for (const s of sels) {
      const ln = s.positionLineNumber;
      const col = s.positionColumn;
      const text = tabInsertText(col, tabSize, insertSpaces);
      edits.push({ range: new mon.Range(ln, col, ln, col), text });
      const Ctor = (mon as any).Selection;
      news.push(
        Ctor
          ? new Ctor(ln, col + text.length, ln, col + text.length)
          : { selectionStartLineNumber: ln, selectionStartColumn: col + text.length, positionLineNumber: ln, positionColumn: col + text.length }
      );
    }
    ed.pushUndoStop?.();
    ed.executeEdits?.("easyrf.tab", edits);
    ed.setSelections?.(news);
  } catch { /* ignore */ }
}

/** Per-editor pro handlers: Tab cell jump, Enter auto-END, ${ auto-close. Call on every mount. */
export function attachProEditorHandlers(ed: any, mon: any, ctx: ProCtx) {
  try {
    if (!ed || (ed as any).__proAttached) return;
    (ed as any).__proAttached = true;
  } catch { /* ignore */ }

  // Tab → next cell (2+ spaces), Shift+Tab → prev cell.
  // The `!suggestWidgetVisible` guard leaves Tab-accept to the widget.
  // `cellNavOnTab: false` turns both into plain indent/outdent.
  try {
    ed.addCommand?.(mon.KeyCode.Tab, () => {
      try {
        if (ed.isInDiffEditor?.()) return;
        const model = ed.getModel?.();
        const pos = ed.getPosition?.();
        if (!model || !pos) return;
        const file = fileForModel(ctx, model);
        const cellNav = (ctx.settingsRef?.current as any)?.editor?.cellNavOnTab !== false;
        if (!file || !isRobotFile(file) || !cellNav) {
          insertTabSpaces(ed, mon, ctx);
          return;
        }
        const line: string = model.getLineContent(pos.lineNumber) ?? "";
        if (line.includes("|")) {
          insertTabSpaces(ed, mon, ctx);
          return;
        }
        const next = nextCellStart(line, pos.column - 1);
        if (next >= 0) {
          ed.setPosition({ lineNumber: pos.lineNumber, column: next + 1 });
          ed.revealPositionInCenterIfOutsideViewport?.(ed.getPosition?.());
        } else {
          insertTabSpaces(ed, mon, ctx);
        }
      } catch { /* ignore */ }
    }, "!suggestWidgetVisible");
    ed.addCommand?.(mon.KeyMod.Shift | mon.KeyCode.Tab, () => {
      try {
        const model = ed.getModel?.();
        const pos = ed.getPosition?.();
        if (!model || !pos) return;
        const line: string = model.getLineContent(pos.lineNumber) ?? "";
        const file = fileForModel(ctx, model);
        const cellNav = (ctx.settingsRef?.current as any)?.editor?.cellNavOnTab !== false;
        if ((file && !isRobotFile(file)) || line.includes("|") || !cellNav) {
          try { (ed.getAction?.("editor.action.outdentLines") as any)?.run?.(); } catch { /* ignore */ }
          return;
        }
        const r = prevCellMove(line, pos.column - 1);
        if (r.kind === "outdent") {
          try { (ed.getAction?.("editor.action.outdentLines") as any)?.run?.(); } catch { /* ignore */ }
        } else {
          ed.setPosition({ lineNumber: pos.lineNumber, column: r.column });
        }
      } catch { /* ignore */ }
    }, "!suggestWidgetVisible");
  } catch { /* ignore */ }

  // Enter after FOR/IF/WHILE/TRY/GROUP with autoCloseEnd → insert END skeleton.
  try {
    ed.onKeyDown?.((e: any) => {
      try {
        if (e.keyCode !== mon.KeyCode.Enter) return;
        const enabled = (ctx.settingsRef?.current?.editor as any)?.autoCloseEnd !== false;
        if (!enabled) return;
        const model = ed.getModel?.();
        const pos = ed.getPosition?.();
        if (!model || !pos || model.getLineCount() > LIMITS.featureLines) return;
        const file = fileForModel(ctx, model);
        if (file && !isRobotFile(file)) return;
        const line: string = model.getLineContent(pos.lineNumber) ?? "";
        const before = line.slice(0, pos.column - 1);
        // Only when cursor is at end of an opener row (body is empty so far).
        if (!/^\s*(FOR|WHILE|IF|TRY|GROUP)\b/i.test(before)) return;
        if (pos.column - 1 < line.length && line.slice(pos.column - 1).trim()) return;
        const opener = findUnclosedOpener((model.getValue?.() ?? "").split("\n"), pos.lineNumber);
        if (!opener) return;
        e.preventDefault?.();
        e.stopPropagation?.();
        const indent = line.match(/^\s*/)![0];
        const cellIndent = `${indent}    `;
        const edits = [
          { range: new mon.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column), text: `\n${cellIndent}\n${indent}END` },
        ];
        ed.executeEdits("easyrf.autoclose", edits);
        ed.setPosition({ lineNumber: pos.lineNumber + 1, column: cellIndent.length + 1 });
      } catch { /* ignore */ }
    });
  } catch { /* ignore */ }

  // Pro context-menu actions (also available via command palette in App).
  try {
    const defs: { id: string; label: string; order: number; run: () => void }[] = [
      { id: "easyrf.alignCellsPro", label: "Align Cells (Pro: Selection or File)", order: 40, run: () => (ctx.actionsRef.current as any)?.alignCellsPro?.() },
      { id: "easyrf.gotoTest", label: "Go to Test / Task in File…", order: 41, run: () => (ctx.actionsRef.current as any)?.gotoTestInFile?.() },
      { id: "easyrf.gotoSymbol", label: "Go to Keyword / Variable in File…", order: 42, run: () => (ctx.actionsRef.current as any)?.gotoSymbolInFile?.() },
      { id: "easyrf.toggleCodeLens", label: "Toggle CodeLens", order: 43, run: () => toggleSetting(ctx, "codeLens") },
      { id: "easyrf.toggleErrorLens", label: "Toggle Inline Errors (ErrorLens)", order: 44, run: () => toggleSetting(ctx, "errorLens") },
      { id: "easyrf.toggleGlyph", label: "Toggle Gutter Icons", order: 45, run: () => toggleSetting(ctx, "glyphMargin") },
      { id: "easyrf.pasteTsv", label: "Paste TSV as RF Cells", order: 46, run: () => (ctx.actionsRef.current as any)?.pasteTsvHere?.() },
      { id: "easyrf.extractVar", label: "Refactor: Extract Variable", order: 47, run: () => (ctx.actionsRef.current as any)?.extractVariableHere?.() },
      { id: "easyrf.inlineVar", label: "Refactor: Inline Variable", order: 48, run: () => (ctx.actionsRef.current as any)?.inlineVariableHere?.() },
    ];
    for (const d of defs) {
      try {
        ed.addAction({ id: d.id, label: d.label, contextMenuGroupId: "easyrf-pro", contextMenuOrder: d.order, run: d.run });
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }

  // Paste TSV auto-convert + drop .resource to import (DOM-level, guarded by dropPaste setting).
  try {
    if (!(ed as any).__dropPasteAttached) {
      (ed as any).__dropPasteAttached = true;
      const dom: HTMLElement | null = ed.getDomNode?.() ?? null;
      if (dom) {
        dom.addEventListener("paste", (ev: any) => {
          try {
            if ((ctx.settingsRef?.current as any)?.editor?.dropPaste === false) return;
            const txt: string = ev.clipboardData?.getData?.("text/plain") ?? "";
            if (!txt || !txt.includes("\t")) return;
            const model = ed.getModel?.();
            if (!model) return;
            const file = fileForModel(ctx, model);
            if (file && !isRobotFile(file)) return;
            // Only auto-convert multi-cell TSV (avoid hijacking normal pastes).
            const rows = txt.replace(/\r\n/g, "\n").split("\n").filter((l) => l.includes("\t")).slice(0, 50);
            if (!rows.length) return;
            ev.preventDefault?.();
            ev.stopPropagation?.();
            const pos = ed.getPosition?.();
            if (!pos) return;
            const converted = rows.map((r) => `    ${r.split("\t").map((c) => c.trim()).join("    ")}`).join("\n");
            // Use executeEdits at cursor (paste already prevented).
            try {
              const { Range } = (window as any).monaco?.Range ?? {};
              void Range;
            } catch { /* ignore */ }
            ed.executeEdits?.("easyrf.pasteTsvAuto", [{ range: new (mon as any).Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column), text: converted }]);
          } catch { /* ignore */ }
        });
        dom.addEventListener("drop", (ev: any) => {
          try {
            if ((ctx.settingsRef?.current as any)?.editor?.dropPaste === false) return;
            const dt = ev.dataTransfer;
            if (!dt) return;
            const uriList: string = dt.getData?.("text/uri-list") ?? dt.getData?.("text/plain") ?? "";
            if (!uriList) return;
            const first = uriList.split("\n").map((s: string) => s.trim()).filter(Boolean)[0] ?? "";
            const m = first.match(/([^/\\]+\.(resource|robot))(\?.*)?$/i);
            if (!m) return;
            const model = ed.getModel?.();
            if (!model) return;
            const file = fileForModel(ctx, model);
            if (!file || !isRobotFile(file)) return;
            ev.preventDefault?.();
            ev.stopPropagation?.();
            (ctx.actionsRef.current as any)?.insertResourceImport?.(m[1]);
          } catch { /* ignore */ }
        });
      }
    }
  } catch { /* ignore */ }
}

function toggleSetting(ctx: ProCtx, key: "codeLens" | "errorLens" | "glyphMargin") {
  try {
    const s = ctx.settingsRef?.current;
    const upd = (ctx.actionsRef.current as any)?.updateSettings;
    if (!s || !upd) return;
    const editor = { ...s.editor };
    editor[key] = !editor[key];
    upd({ ...s, editor });
  } catch { /* ignore */ }
}

/** ErrorLens: mirror model markers as faded afterLine text. Call after syncRfMarkers. */
export function syncErrorLens(mon: any, editors: { ed: any; file: string }[], enabled: boolean) {
  try {
    if (!mon) return;
    for (const { ed } of editors) {
      try {
        const model = ed?.getModel?.();
        if (!model) continue;
        const prev: string[] = (ed as any).__errorLensIds ?? [];
        try {
          if (prev.length) ed.deltaDecorations?.(prev, []);
        } catch { /* ignore */ }
        (ed as any).__errorLensIds = [];
        if (!enabled) continue;
        if (!isRobotFile((ed as any)?.__file ?? "") && model.getLineCount?.() > LIMITS.featureLines) continue;
        let markers: any[] = [];
        try {
          markers = mon.editor.getModelMarkers?.({ resource: model.uri }) ?? [];
        } catch { /* ignore */ }
        const mine = markers.filter((mk: any) => mk && (mk.owner === "rf" || mk.source === "rf" || mk.owner === "dry" || mk.source === "dry" || mk.owner === "conflict" || mk.source === "conflict" || mk.owner === "layer" || mk.source === "layer" || mk.owner === "spell" || mk.source === "spell")).slice(0, 60);
        if (!mine.length) continue;
        const byLine = new Map<number, string>();
        for (const mk of mine) {
          if (!byLine.has(mk.startLineNumber) && mk.message) byLine.set(mk.startLineNumber, String(mk.message).split("\n")[0].slice(0, 160));
        }
        const decos = [...byLine.entries()].slice(0, 60).map(([ln, msg]) => ({
          range: new mon.Range(ln, 1, ln, 1),
          options: { after: { content: `  ◉ ${msg}`, inlineClassName: "easyrf-errorlens" }, isWholeLine: false },
        }));
        try {
          (ed as any).__errorLensIds = ed.deltaDecorations?.([], decos) ?? [];
        } catch { /* ignore */ }
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

/** Test gutter: ✓/✗ in glyph margin + elapsed inline. testStatus maps test name → result. */
export function syncTestGutter(
  mon: any,
  editors: { ed: any; file: string }[],
  testStatus: Record<string, { status: string; elapsed: number }>,
  enabled: boolean,
) {
  try {
    if (!mon) return;
    for (const { ed } of editors) {
      try {
        const model = ed?.getModel?.();
        if (!model) continue;
        const prevG: string[] = (ed as any).__testGlyphIds ?? [];
        const prevI: string[] = (ed as any).__testInlineIds ?? [];
        try {
          if (prevG.length) ed.deltaDecorations?.(prevG, []);
          if (prevI.length) ed.deltaDecorations?.(prevI, []);
        } catch { /* ignore */ }
        (ed as any).__testGlyphIds = [];
        (ed as any).__testInlineIds = [];
        if (!enabled || !testStatus || !Object.keys(testStatus).length) continue;
        let text = "";
        try {
          text = model.getValue?.() ?? "";
        } catch { /* ignore */ }
        if (!text || text.length > LIMITS.featureChars) continue;
        const blocks = parseRobotBlocks(text).filter((b) => b.kind === "test");
        if (!blocks.length) continue;
        const glyphs: any[] = [];
        const inlines: any[] = [];
        for (const b of blocks) {
          const st = (testStatus as any)[b.name];
          if (!st) continue;
          const ok = st.status === "pass";
          const cls = ok ? "easyrf-test-pass" : "easyrf-test-fail";
          glyphs.push({
            range: new mon.Range(b.line, 1, b.line, 1),
            options: {
              isWholeLine: false,
              glyphMarginClassName: cls,
              glyphMarginHoverMessage: { value: `${b.name}\n\n${ok ? "Passed" : "Failed"} in ${Math.round(st.elapsed ?? 0)}ms — click ▶ to rerun` },
              overviewRuler: { color: ok ? "#34d399" : "#f87171", position: mon.editor?.OverviewRulerLane?.Right ?? 2 },
            },
          });
          let maxCol = 1;
          try {
            maxCol = model.getLineMaxColumn(b.line);
          } catch { /* ignore */ }
          inlines.push({
            range: new mon.Range(b.line, maxCol, b.line, maxCol),
            options: { after: { content: `  ${ok ? "✓" : "✗"} ${Math.round(st.elapsed ?? 0)}ms`, inlineClassName: ok ? "easyrf-test-inline-pass" : "easyrf-test-inline-fail" } },
          });
        }
        try {
          if (glyphs.length) (ed as any).__testGlyphIds = ed.deltaDecorations?.([], glyphs) ?? [];
          if (inlines.length) (ed as any).__testInlineIds = ed.deltaDecorations?.([], inlines) ?? [];
        } catch { /* ignore */ }
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

/** All tests/tasks in the current file for the Go-to-Test picker. */
export function listTestsInFile(content: string): { name: string; line: number }[] {
  try {
    return parseRobotBlocks(content ?? "").filter((b) => b.kind === "test").map((b) => ({ name: b.name, line: b.line }));
  } catch {
    return [];
  }
}

/** All keyword/variable definitions in the current file for Go-to-Symbol. */
export function listSymbolsInFile(content: string): { name: string; line: number; kind: string }[] {
  try {
    return parseRobotBlocks(content ?? "")
      .filter((b) => b.kind === "keyword" || b.kind === "variable")
      .map((b) => ({ name: b.name, line: b.line, kind: b.kind }));
  } catch {
    return [];
  }
}

/** Jump helpers shared by pickers. */
export function revealLine(ed: any, line: number) {
  try {
    ed?.revealLineInCenter?.(line);
    ed?.setPosition?.({ lineNumber: line, column: 1 });
    ed?.focus?.();
  } catch { /* ignore */ }
}

export { getTestAtLine, getKeywordAtLine };
export type { ProCtx as RobotProCtx };
void splitRobotCells;
void matchSectionHeader;

/** Unused ${var} defined in *** Variables *** but never referenced. Pure helper. */
export function findUnusedVariables(content: string): { line: number; name: string; startCol: number }[] {
  const out: { line: number; name: string; startCol: number }[] = [];
  try {
    if (!content || content.length > LIMITS.featureChars) return out;
    const lines = content.split("\n");
    if (lines.length > LIMITS.featureLines) return out;
    let section = "";
    const defs: { line: number; name: string; startCol: number }[] = [];
    for (let li = 0; li < lines.length; li++) {
      const raw = lines[li] ?? "";
      if (!raw.trim() || /^\s*#/.test(raw)) continue;
      const sn = matchSectionHeader(raw);
      if (sn != null) {
        section = /variable/i.test(sn) ? "variables" : "";
        continue;
      }
      if (section !== "variables" || /^\s*\.\.\./.test(raw)) continue;
      const cells = splitRfCells(raw);
      const m = cells.length ? cells[0].text.match(/^([$@&%]\{[^}]*\})$/) : null;
      if (m) defs.push({ line: li + 1, name: m[1], startCol: cells[0].startCol });
    }
    if (!defs.length) return out;
    const corpus = lines.filter((_, i) => !defs.some((d) => d.line === i + 1)).join("\n");
    for (const d of defs) {
      if (d.name.includes("$")) continue; // dynamic — can't judge
      if (!corpus.includes(d.name)) out.push(d);
      if (out.length >= 50) break;
    }
  } catch { /* ignore */ }
  return out;
}

/** Pro markers: unused variables as hints (owner "pro"). Call after syncRfMarkers. */
export function syncProMarkers(mon: any, editors: { ed: any; file: string }[], enabled = true) {
  try {
    if (!mon) return;
    for (const { ed } of editors) {
      try {
        const model = ed?.getModel?.();
        if (!model) continue;
        if (!enabled) {
          try { mon.editor.setModelMarkers(model, "pro", []); } catch { /* ignore */ }
          continue;
        }
        let text = "";
        try {
          text = model.getValue?.() ?? "";
        } catch { /* ignore */ }
        const unused = findUnusedVariables(text);
        const markers = unused.slice(0, 50).map((u) => ({
          severity: mon.MarkerSeverity.Hint,
          message: `Unused variable ${u.name} — defined here but never used.`,
          startLineNumber: u.line,
          startColumn: u.startCol,
          endLineNumber: u.line,
          endColumn: u.startCol + u.name.length,
          source: "pro",
        }));
        try {
          // Merge with existing pro markers (don't wipe rf/layer/spell owners).
          const prev = (mon.editor.getModelMarkers?.({ resource: model.uri }) ?? []).filter((m: any) => m.source !== "pro" && m.owner !== "pro");
          void prev;
          mon.editor.setModelMarkers(model, "pro", markers);
        } catch { /* ignore */ }
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

/** Bookmark gutter: ◆ in glyph margin for bookmarked lines (reads easyrf.bookmarks.v1). */
export function syncBookmarkGutter(mon: any, editors: { ed: any; file: string }[], enabled = true) {
  try {
    if (!mon) return;
    if (!enabled) {
      for (const { ed } of editors) {
        try {
          const prev: string[] = (ed as any).__bookmarkIds ?? [];
          if (prev.length) ed.deltaDecorations?.(prev, []);
          (ed as any).__bookmarkIds = [];
        } catch { /* ignore */ }
      }
      return;
    }
    let all: Record<string, { file: string; line: number }[]> = {};
    try {
      all = JSON.parse(localStorage.getItem("easyrf.bookmarks.v1") ?? "{}");
    } catch { /* ignore */ }
    const byFile = new Map<string, Set<number>>();
    for (const list of Object.values(all)) {
      for (const b of list as any[]) {
        if (!b || !b.file || !Number.isFinite(b.line)) continue;
        const s = byFile.get(b.file) ?? new Set<number>();
        s.add(b.line);
        byFile.set(b.file, s);
      }
    }
    for (const { ed, file } of editors) {
      try {
        const model = ed?.getModel?.();
        if (!model || !file) continue;
        const prev: string[] = (ed as any).__bookmarkIds ?? [];
        try {
          if (prev.length) ed.deltaDecorations?.(prev, []);
        } catch { /* ignore */ }
        const lines = byFile.get(file);
        if (!lines?.size) { (ed as any).__bookmarkIds = []; continue; }
        const decos = [...lines].slice(0, 100).filter((ln) => ln >= 1 && ln <= model.getLineCount()).map((ln) => ({
          range: new mon.Range(ln, 1, ln, 1),
          options: { isWholeLine: false, glyphMarginClassName: "easyrf-bookmark", glyphMarginHoverMessage: { value: "◆ Bookmark — see Bookmarks panel" } },
        }));
        (ed as any).__bookmarkIds = ed.deltaDecorations?.([], decos) ?? [];
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

/** Merge conflict hunks (<<<<<<< / ======= / >>>>>>>). Pure helper. */
export type ConflictHunk = { start: number; mid: number; end: number; ours: string[]; theirs: string[] };

export function findConflictHunks(content: string): ConflictHunk[] {
  const out: ConflictHunk[] = [];
  try {
    if (!content) return out;
    const lines = content.split("\n");
    if (lines.length > 10000) return out;
    let i = 0;
    while (i < lines.length) {
      const raw = lines[i] ?? "";
      if (/^<{7}( .*)?$/.test(raw.trim())) {
        const start = i + 1;
        let mid = -1;
        let end = -1;
        for (let j = i + 1; j < Math.min(lines.length, i + 500); j++) {
          const t = (lines[j] ?? "").trim();
          if (/^={7}$/.test(t)) { mid = j + 1; continue; }
          if (/^>{7}( .*)?$/.test(t)) { end = j + 1; break; }
        }
        if (mid > 0 && end > 0) {
          out.push({
            start, mid, end,
            ours: lines.slice(start, mid - 1),
            theirs: lines.slice(mid, end - 1),
          });
          i = end;
          if (out.length >= 50) break;
          continue;
        }
      }
      i++;
    }
  } catch { /* ignore */ }
  return out;
}

/** Conflict markers (owner "conflict", error severity). Call after syncRfMarkers. */
export function syncConflictMarkers(mon: any, editors: { ed: any; file: string }[], enabled = true) {
  try {
    if (!mon) return;
    for (const { ed } of editors) {
      try {
        const model = ed?.getModel?.();
        if (!model) continue;
        if (!enabled) {
          try { mon.editor.setModelMarkers(model, "conflict", []); } catch { /* ignore */ }
          const prev0: string[] = (ed as any).__conflictIds ?? [];
          try { if (prev0.length) ed.deltaDecorations?.(prev0, []); } catch { /* ignore */ }
          (ed as any).__conflictIds = [];
          continue;
        }
        let text = "";
        try { text = model.getValue?.() ?? ""; } catch { /* ignore */ }
        const hunks = findConflictHunks(text).slice(0, 20);
        const markers = hunks.map((h) => ({
          severity: mon.MarkerSeverity.Error,
          message: `Merge conflict (${h.end - h.start + 1} lines): choose Ours, Theirs, or Both via the lightbulb (or Merge view).`,
          startLineNumber: h.start,
          startColumn: 1,
          endLineNumber: h.end,
          endColumn: (model.getLineContent?.(h.end)?.length ?? 1) + 1,
          source: "conflict",
        }));
        try { mon.editor.setModelMarkers(model, "conflict", markers); } catch { /* ignore */ }
        // Gutter + overview ruler for hunks.
        const prev: string[] = (ed as any).__conflictIds ?? [];
        try { if (prev.length) ed.deltaDecorations?.(prev, []); } catch { /* ignore */ }
        if (!hunks.length) { (ed as any).__conflictIds = []; continue; }
        const decos = hunks.map((h) => ({
          range: new mon.Range(h.start, 1, h.end, 1),
          options: {
            isWholeLine: true,
            className: "easyrf-conflict",
            glyphMarginClassName: "easyrf-conflict-glyph",
            glyphMarginHoverMessage: { value: "Merge conflict — click the lightbulb for Take Ours / Theirs / Both" },
            overviewRuler: { color: "#f85149", position: mon.editor?.OverviewRulerLane?.Right ?? 2 },
          },
        }));
        (ed as any).__conflictIds = ed.deltaDecorations?.([], decos) ?? [];
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

/** Local history: keep last N snapshots per file in localStorage (text only, capped). */
const HIST_KEY = "easyrf.localHistory.v1";
const HIST_MAX_FILES = 30;
const HIST_MAX_SNAPS = 20;
const HIST_MAX_BYTES = 80 * 1024;

export function pushLocalHistory(file: string, text: string) {
  try {
    if (!file || !text || text.length > HIST_MAX_BYTES) return;
    const raw = localStorage.getItem(HIST_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, { t: number; text: string }[]>) : {};
    const list = all[file] ?? [];
    if (list.length && list[list.length - 1].text === text) return;
    list.push({ t: Date.now(), text });
    while (list.length > HIST_MAX_SNAPS) list.shift();
    all[file] = list;
    const keys = Object.keys(all);
    if (keys.length > HIST_MAX_FILES) {
      // Drop oldest files (by last snapshot time).
      keys.sort((a, b) => (all[a][all[a].length - 1]?.t ?? 0) - (all[b][all[b].length - 1]?.t ?? 0));
      for (const k of keys.slice(0, keys.length - HIST_MAX_FILES)) delete all[k];
    }
    localStorage.setItem(HIST_KEY, JSON.stringify(all));
  } catch { /* ignore quota */ }
}

export function listLocalHistory(file: string): { t: number; preview: string }[] {
  try {
    const raw = localStorage.getItem(HIST_KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as Record<string, { t: number; text: string }[]>;
    return (all[file] ?? []).map((s) => ({ t: s.t, preview: s.text.slice(0, 120).replace(/\n/g, " ⏎ ") })).reverse();
  } catch {
    return [];
  }
}

export function getLocalHistorySnapshot(file: string, idxFromNewest: number): string | null {
  try {
    const raw = localStorage.getItem(HIST_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, { t: number; text: string }[]>;
    const list = all[file] ?? [];
    const item = list[list.length - 1 - idxFromNewest];
    return item?.text ?? null;
  } catch {
    return null;
  }
}
