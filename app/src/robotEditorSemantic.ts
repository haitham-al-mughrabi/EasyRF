// Semantic tokens + call hierarchy + unicode + doc/tag/locator helpers.
// All defensive: any failure is a no-op.
import { parseRobotBlocks, splitRfCells } from "./robotEditorFeatures";
import { isRobotFile, matchSectionHeader } from "./robotLanguage";
import { LIMITS } from "./limits";

export type SemCtx = {
  settingsRef?: React.MutableRefObject<any>;
  lookupRef?: React.MutableRefObject<any>;
};

function isW(c: string | undefined) {
  return c !== undefined && /[A-Za-z0-9_]/.test(c);
}

// Legend indices must match provider legend order.
export const SEM_LEGEND = {
  types: ["keyword", "variable", "control", "setting", "tag", "string", "number", "comment", "deprecated", "parameter"],
  modifiers: ["definition", "deprecated", "documentation"],
};

function tokenType(name: string): number {
  const i = SEM_LEGEND.types.indexOf(name);
  return i >= 0 ? i : 0;
}

export function registerSemanticTokens(mon: any, ctx: SemCtx) {
  try {
    mon.languages.registerDocumentSemanticTokensProvider?.("robotframework", {
      getLegend: () => ({ tokenTypes: SEM_LEGEND.types, tokenModifiers: SEM_LEGEND.modifiers }),
      provideDocumentSemanticTokens: (model: any) => {
        try {
          if (ctx.settingsRef?.current?.editor?.semanticHighlight === false) return null;
          if (!model || model.getLineCount() > LIMITS.featureLines) return null;
          const text: string = model.getValue?.() ?? "";
          if (!text || text.length > LIMITS.featureChars) return null;
          const lines = text.split("\n");
          // Encode as delta line/start/len/type/mod — monaco accepts `data: Uint32Array`.
          const data: number[] = [];
          let prevLine = 0;
          let prevStart = 0;
          const push = (line: number, start: number, len: number, type: string, mod = 0) => {
            if (len <= 0) return;
            if (data.length > 20000) return;
            const dl = line - prevLine;
            const ds = dl === 0 ? start - prevStart : start;
            data.push(dl, ds, len, tokenType(type), mod);
            prevLine = line;
            prevStart = start;
          };
          let section = "";
          for (let li = 0; li < lines.length; li++) {
            const raw = lines[li] ?? "";
            if (!raw.trim()) continue;
            const sn = matchSectionHeader(raw);
            if (sn != null) {
              const n = sn.toLowerCase();
              section = n.includes("setting") ? "settings" : n.includes("variable") ? "variables" : n.includes("task") ? "tasks" : n.includes("test") ? "cases" : n.includes("keyword") ? "keywords" : "";
              // Section header itself.
              const idx = raw.toLowerCase().indexOf(sn.toLowerCase());
              if (idx >= 0) push(li, idx, sn.length, "keyword", 0);
              continue;
            }
            if (/^\s*#/.test(raw)) continue;
            // Variables ${x} everywhere.
            const varRe = /[$@&%]\{[^{}]*\}/g;
            let m: RegExpExecArray | null;
            while ((m = varRe.exec(raw))) {
              push(li, m.index, m[0].length, "variable", 0);
              if (data.length > 20000) break;
            }
            // [Tags] / [Documentation] etc.
            const tagRe = /\[(Documentation|Tags|Setup|Teardown|Template|Timeout|Arguments|Return)\]/gi;
            while ((m = tagRe.exec(raw))) {
              push(li, m.index, m[0].length, "tag", 0);
            }
            // Control words at row start (indented).
            // NOTE: RF control (FOR/IF/END/...) + BDD + IN/AS are highlighted here
            // with RF cell awareness (splitRfCells: 2+ spaces / tab / pipe), NOT in
            // Monarch. Monarch uses substring matching, so /\bIN\b/ wrongly matches
            // the "in" in "Login" ("Log"+"in"). Cell awareness also keeps
            // "Login As Training Provider" (single cell, single spaces) uniform.
            // See https://github.com/microsoft/monaco-editor/issues/890
            if (/^\s/.test(raw) && section !== "settings" && section !== "variables") {
              const up = raw.trim().toUpperCase();
              const ctrl = /^(FOR|WHILE|IF|ELSE IF|ELSE|TRY|EXCEPT|FINALLY|END|GROUP|BREAK|CONTINUE|RETURN|SKIP|WHILE)\b/.exec(up);
              if (ctrl) {
                const col = raw.toUpperCase().indexOf(ctrl[1]);
                push(li, col, ctrl[1].length, "control", 0);
              }
              // Deprecated aliases get deprecated modifier.
              if (/^(EXIT FOR LOOP|CONTINUE FOR LOOP)\b/.test(up)) {
                const col = raw.search(/EXIT|CONTINUE/i);
                if (col >= 0) push(li, col, up.startsWith("EXIT") ? 13 : 17, "deprecated", 2);
              }
              // Cell-aware BDD / IN / AS (only as standalone RF cells, never inside
              // words or single-space sentences like "Login As Training Provider").
              try {
                const cells = splitRfCells(raw);
                if (cells.length) {
                  let firstIdx = 0;
                  while (
                    firstIdx < cells.length &&
                    (cells[firstIdx].text === "..." || /^\$\{.*\}=$/.test(cells[firstIdx].text))
                  ) {
                    firstIdx++;
                  }
                  const firstUp = (cells[firstIdx]?.text ?? "").toUpperCase();
                  // BDD prefix as first cell (Given/When/Then/And/But) — row start only.
                  if (["GIVEN", "WHEN", "THEN", "AND", "BUT"].includes(firstUp)) {
                    const c = cells[firstIdx];
                    if (c && /^[A-Za-z]+$/.test(c.text)) push(li, c.startCol - 1, c.text.length, "keyword", 0);
                  }
                  // FOR ... IN ... : IN variants as standalone cells (pipe/space aware).
                  if (firstUp === "FOR") {
                    for (let ci = firstIdx + 1; ci < cells.length; ci++) {
                      const t = (cells[ci]?.text ?? "").toUpperCase();
                      if (t === "IN" || t === "IN RANGE" || t === "IN ENUMERATE" || t === "IN ZIP") {
                        const c = cells[ci];
                        push(li, c.startCol - 1, c.text.length, "keyword", 0);
                      }
                    }
                  }
                  // EXCEPT ... AS ... : AS as standalone cell.
                  if (firstUp === "EXCEPT") {
                    for (let ci = firstIdx + 1; ci < cells.length; ci++) {
                      if ((cells[ci]?.text ?? "").toUpperCase() === "AS") {
                        const c = cells[ci];
                        push(li, c.startCol - 1, c.text.length, "keyword", 0);
                      }
                    }
                  }
                }
              } catch { /* ignore cell parse errors */ }
            }
            // Settings first cell.
            if (section === "settings") {
              const sm = /^\s*(Documentation|Metadata|Suite Setup|Suite Teardown|Test Setup|Test Teardown|Library|Resource|Variables|Name|Test Tags|Task Tags|Force Tags|Default Tags)\b/i.exec(raw);
              if (sm) push(li, raw.indexOf(sm[1]), sm[1].length, "setting", 0);
              // Library ... AS ... / WITH NAME ... : alias as standalone cells only,
              // so "Login As ..." sentences are never affected.
              try {
                const cells = splitRfCells(raw);
                if (cells.length >= 4 && /^LIBRARY$/i.test(cells[0]?.text ?? "")) {
                  const aliasCell = cells[2];
                  if (/^(AS|WITH NAME)$/i.test(aliasCell?.text ?? "")) {
                    push(li, aliasCell.startCol - 1, aliasCell.text.length, "keyword", 0);
                  }
                }
              } catch { /* ignore */ }
            }
            if (data.length > 20000) break;
          }
          return { data: new Uint32Array(data), resultId: undefined } as any;
        } catch {
          return null;
        }
      },
      releaseDocumentSemanticTokens: () => {},
    });
  } catch { /* ignore */ }
}

export function registerCallHierarchy(mon: any, lookupRef: any, settingsRef?: any) {
  try {
    mon.languages.registerCallHierarchyProvider?.("robotframework", {
      provideCallHierarchyItems: (model: any, position: any) => {
        try {
          try {
            const v = (settingsRef?.current as any)?.editor?.callHierarchy;
            if (v === false) return null;
          } catch { /* ignore */ }
          if (!model) return null;
          const line: string = model.getLineContent(position.lineNumber) ?? "";
          const col = position.column;
          const low = line.toLowerCase();
          const idx = lookupRef?.current?.index;
          let best: any = null;
          for (const k of idx?.keywords ?? []) {
            if (!k.name) continue;
            const nl = k.name.toLowerCase();
            let i = low.indexOf(nl);
            while (i !== -1) {
              const en = i + nl.length;
              if ((i === 0 || !isW(low[i - 1])) && (en >= low.length || !isW(low[en])) && col > i && col <= en) {
                if (!best || k.name.length > best.name.length) best = k;
              }
              i = low.indexOf(nl, i + 1);
            }
          }
          if (!best) return null;
          let text = "";
          try { text = model.getValue?.() ?? ""; } catch { /* ignore */ }
          return [{ name: best.name, kind: mon.languages.SymbolKind.Function, range: new mon.Range(position.lineNumber, 1, position.lineNumber, 1), selectionRange: new mon.Range(position.lineNumber, 1, position.lineNumber, 1), uri: model.uri, detail: best.source, _text: text, _line: position.lineNumber } as any];
        } catch {
          return null;
        }
      },
      provideIncomingCalls: async (item: any) => {
        try {
          const text: string = item._text ?? "";
          const name: string = item.name ?? "";
          if (!text || !name) return [];
          return findIncomingCalls(text, name).slice(0, 50).map((h) => ({
            from: { name: `Line ${h.line}`, kind: mon.languages.SymbolKind.Function, range: new mon.Range(h.line, 1, h.line, 1), selectionRange: new mon.Range(h.line, 1, h.line, 1), uri: item.uri, detail: h.preview },
            fromRanges: [{ range: new mon.Range(h.line, 1, h.line, 1), uri: item.uri }],
          }));
        } catch {
          return [];
        }
      },
      provideOutgoingCalls: (item: any, token: any) => {
        void token;
        try {
          const text: string = item._text ?? "";
          const ln: number = item._line ?? 1;
          if (!text) return [];
          return findOutgoingCalls(text, ln).slice(0, 50).map((o) => ({
            to: { name: o.name, kind: mon.languages.SymbolKind.Function, range: new mon.Range(o.line, 1, o.line, 1), selectionRange: new mon.Range(o.line, 1, o.line, 1), uri: item.uri, detail: "" },
            fromRanges: [{ range: new mon.Range(o.line, 1, o.line, 1), uri: item.uri }],
          }));
        } catch {
          return [];
        }
      },
    });
    // Lightweight fallback: also expose incoming/outgoing via code lens counts (already in pro).
    void lookupRef;
  } catch { /* ignore */ }
}

/** Incoming calls (same file text search). Pure helper for palette/actions. */
export function findIncomingCalls(content: string, name: string): { line: number; preview: string }[] {
  const out: { line: number; preview: string }[] = [];
  try {
    if (!content || !name) return out;
    const esc = name.trim().split(/\s+/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
    const re = new RegExp(`(?:^|\\W)${esc}(?=\\W|$)`, "i");
    const lines = content.split("\n");
    let section = "";
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i] ?? "";
      const sn = matchSectionHeader(raw);
      if (sn != null) {
        const n = sn.toLowerCase();
        section = n.includes("test") ? "tests" : n.includes("task") ? "tasks" : n.includes("keyword") ? "keywords" : "";
        continue;
      }
      if (section !== "tests" && section !== "tasks" && section !== "keywords") continue;
      if (/^[^\s#*|]/.test(raw)) continue; // definition line, not a call
      if (re.test(raw)) {
        out.push({ line: i + 1, preview: raw.trim().slice(0, 120) });
        if (out.length >= 100) break;
      }
    }
  } catch { /* ignore */ }
  return out;
}

/** Outgoing calls: keyword-like first cells inside a block. */
export function findOutgoingCalls(content: string, defLine: number): { line: number; name: string }[] {
  const out: { line: number; name: string }[] = [];
  try {
    const blocks = parseRobotBlocks(content ?? "");
    const owner = blocks.filter((b) => (b.kind === "test" || b.kind === "keyword") && b.line <= defLine && defLine <= b.endLine).sort((a, b) => b.line - a.line)[0];
    if (!owner) return out;
    const lines = content.split("\n");
    for (let ln = owner.line + 1; ln <= owner.endLine; ln++) {
      const raw = lines[ln - 1] ?? "";
      if (!raw.trim() || /^\s*#/.test(raw) || /^\s*\.\.\./.test(raw)) continue;
      if (!/^\s/.test(raw)) continue;
      const cells = splitRfCells(raw);
      const first = cells.find((c) => c.text && !c.text.startsWith("#") && c.text !== "...");
      if (!first || /^\[.*\]$/.test(first.text)) continue;
      if (/^(FOR|WHILE|IF|ELSE|ELSE IF|TRY|EXCEPT|FINALLY|END|GROUP|BREAK|CONTINUE|RETURN|VAR|SKIP|AS|IN)\b/i.test(first.text)) continue;
      out.push({ line: ln, name: first.text.slice(0, 80) });
      if (out.length >= 100) break;
    }
  } catch { /* ignore */ }
  return out;
}

// Unicode confusables beyond invisible chars (already flagged): mixed-script / lookalikes.
const CONFUSABLE_RE = /[\u00a0\u2000-\u200a\u202f\u205f\u3000\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff\u00ad\u0391-\u03a9\u0410-\u042f]/g;

export function findUnicodeIssues(line: string, allowed?: Set<string> | string): { col: number; char: string; code: string }[] {
  const out: { col: number; char: string; code: string }[] = [];
  try {
    const allow = allowed instanceof Set ? allowed : new Set(typeof allowed === "string" ? [...allowed] : []);
    let m: RegExpExecArray | null;
    CONFUSABLE_RE.lastIndex = 0;
    while ((m = CONFUSABLE_RE.exec(line))) {
      if (allow.size && allow.has(m[0])) continue;
      const cp = (m[0].codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0");
      out.push({ col: m.index + 1, char: m[0], code: `U+${cp}` });
      if (out.length >= 5) break;
    }
  } catch { /* ignore */ }
  return out;
}

export function syncUnicodeDecorations(mon: any, editors: { ed: any; file: string }[], enabled: boolean, allowedChars = "") {
  try {
    if (!mon) return;
    for (const { ed } of editors) {
      try {
        const model = ed?.getModel?.();
        if (!model) continue;
        const prev: string[] = (ed as any).__unicodeIds ?? [];
        try {
          if (prev.length) ed.deltaDecorations?.(prev, []);
        } catch { /* ignore */ }
        (ed as any).__unicodeIds = [];
        // All file types: confusables break Python/YAML names too. Only gate on size.
        if (!enabled || (model.getLineCount?.() ?? 0) > LIMITS.featureLines) continue;
        // Only scan visible-ish range: first 2000 lines.
        const n = Math.min(model.getLineCount?.() ?? 0, 2000);
        const allow = new Set(typeof allowedChars === "string" ? [...allowedChars].slice(0, 200) : []);
        const decos: any[] = [];
        for (let ln = 1; ln <= n; ln++) {
          const line: string = model.getLineContent?.(ln) ?? "";
          if (!line) continue;
          const issues = findUnicodeIssues(line, allow);
          for (const iss of issues) {
            decos.push({ range: new mon.Range(ln, iss.col, ln, iss.col + 1), options: { inlineClassName: "easyrf-unicode", hoverMessage: { value: `Confusable/invisible character ${iss.code} — may break names at runtime` } } });
            if (decos.length >= 100) break;
          }
          if (decos.length >= 100) break;
        }
        if (decos.length) (ed as any).__unicodeIds = ed.deltaDecorations?.([], decos) ?? [];
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

/** Render [Documentation] with line breaks as markdown for hover.
 *  Structured `Name:` / `Module:` / `Type:` / `Description:` fields (see the
 *  project templates) are reformatted so the hover reads nicely instead of
 *  showing one long `Name: X Module: Y Type: [Z]` line: the type becomes an
 *  inline-code badge and the description becomes the body. */
export function docPreviewMarkdown(doc: string): string {
  try {
    const raw = String(doc ?? "").replace(/\\n/g, "\n");
    if (!raw.trim()) return "";
    // Fast path: no structured fields.
    if (!/\b(Name|Module|Type|Description)\s*:/i.test(raw)) return raw.slice(0, 800);
    let head = raw;
    const mArg = /\bArguments?\s*:/i.exec(raw);
    if (mArg && mArg.index != null) head = raw.slice(0, mArg.index);
    const fieldRe = /\b(Name|Module|Type|Description)\s*:/gi;
    const markers: { key: string; index: number; end: number }[] = [];
    let m: RegExpExecArray | null;
    fieldRe.lastIndex = 0;
    while ((m = fieldRe.exec(head))) {
      markers.push({ key: (m[1] ?? "").toLowerCase(), index: m.index, end: m.index + m[0].length });
      if (markers.length >= 10) break;
      if (m.index === fieldRe.lastIndex) fieldRe.lastIndex++;
    }
    if (!markers.length) return raw.slice(0, 800);
    let name = "";
    let mod = "";
    let type = "";
    let description = "";
    const leading = head.slice(0, markers[0].index).trim().replace(/\s+/g, " ").trim();
    for (let i = 0; i < markers.length; i++) {
      const cur = markers[i];
      const nextIdx = i + 1 < markers.length ? markers[i + 1].index : head.length;
      const value = head.slice(cur.end, nextIdx).trim().replace(/\s+/g, " ").trim();
      if (!value) continue;
      if (cur.key === "name" && !name) name = value.slice(0, 160);
      else if (cur.key === "module" && !mod) mod = value.slice(0, 80);
      else if (cur.key === "type" && !type) {
        let s = value.replace(/^type\s*:\s*/i, "").trim();
        if (s.length >= 2 && ((s.startsWith("[") && s.endsWith("]")) || (s.startsWith("(") && s.endsWith(")")))) s = s.slice(1, -1).trim();
        type = s.slice(0, 80);
      } else if (cur.key === "description" && !description) description = value.slice(0, 600);
    }
    if (!name && !mod && !type && !description) return raw.slice(0, 800);
    const out: string[] = [];
    if (name) out.push(`**Name:** ${name}`);
    if (mod) out.push(`**Module:** ${mod}`);
    if (type) out.push(`**Type:** \`${type}\``);
    if (description) {
      if (out.length) out.push("");
      out.push(description);
    }
    if (leading) {
      if (out.length) out.push("");
      out.push(leading);
    }
    // Keep any trailing Arguments: section raw (already markdown-friendly).
    if (mArg && mArg.index != null) {
      const tail = raw.slice(mArg.index).trim();
      if (tail) {
        if (out.length) out.push("");
        out.push(tail.slice(0, 300));
      }
    }
    return out.join("\n\n").slice(0, 800) || raw.slice(0, 800);
  } catch {
    return "";
  }
}

/** Count tag usage in file for tag lens. */
export function countTagInFile(content: string, tag: string): number {
  try {
    const re = new RegExp(tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    let n = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(content))) {
      n++;
      if (n > 1000) break;
      if (m.index === re.lastIndex) re.lastIndex++;
    }
    return n;
  } catch {
    return 0;
  }
}

const LOCATOR_KEYWORDS = new Set(["click", "fill text", "type text", "get text", "wait for elements state", "hover", "focus", "scroll to element", "get attribute", "get element count", "press keys", "select options by", "check checkbox", "uncheck checkbox", "evaluate javascript"]);

export function isLocatorKeyword(name: string): boolean {
  try {
    return LOCATOR_KEYWORDS.has(String(name ?? "").toLowerCase().trim());
  } catch {
    return false;
  }
}
