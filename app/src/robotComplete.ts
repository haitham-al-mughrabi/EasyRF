// Pure completion list builders (no monaco, no DOM, no Tauri):
// unit-testable in Node via esbuild (see scripts/complete-logic.test.mjs).
// App.tsx maps CompletionEntry -> Monaco suggestion items (kinds, ranges,
// additionalTextEdits) and owns Settings/model/range concerns.
import {
  API_KEYWORDS,
  AUTO_VAR_DOCS,
  BROWSER_KEYWORDS,
  BUILTIN_KEYWORDS,
  CONTROL_DOCS,
  JS_GLOBALS,
  JS_KEYWORDS,
  JS_SNIPPETS,
  ROBOT_BDD,
  ROBOT_CONTROL,
  ROBOT_SNIPPETS,
  baseOfSource,
  fuzzyScore,
  jsDotMembersFor,
  keywordInsertText,
  langOfSource,
} from "./robotLanguage";

export type WsKeyword = {
  name: string;
  source: string;
  docType?: string;
  line: number;
  args: string[];
  doc?: string;
};

export type WsVariable = {
  name: string;
  source: string;
  line: number;
  value: string;
};

export type BufVar = { name: string; line: number };

export type CompletionEntry = {
  label: string;
  detail: string;
  documentation: string;
  sortText: string;
  filterText: string;
  kind: "function" | "keyword" | "snippet" | "variable" | "value" | "method";
  insertText: string;
  snippetRules?: boolean;
  /** Workspace source for App-level auto-import edit (undefined = no import). */
  autoSrc?: string;
  autoStatement?: "Resource" | "Variables";
  /** Buffer-local / automatic variable: never auto-import. */
  local?: boolean;
};

const sortOf = (score: number) => String(1000 - score).padStart(6, "0");

/** Language-first detail so the origin survives the narrow detail column. */
export function keywordDetail(k: { name: string; source: string; docType?: string }): string {
  const lang = langOfSource(k.source ?? "", k.docType);
  const base = baseOfSource(k.source ?? "");
  const type = k.docType ?? "Keyword";
  return lang ? `${lang} · ${type} · ${base}` : `${type} · ${k.source}`;
}

export function keywordDoc(k: { name: string; source: string; docType?: string; doc?: string; args?: string[] }): string {
  const lang = langOfSource(k.source ?? "", k.docType);
  const head = lang ? `${lang} ${k.docType ?? "Keyword"} · ${k.source}` : `${k.docType ?? "Keyword"} · ${k.source}`;
  return [head, k.doc, k.args?.length ? `Arguments: ${k.args.join("  ")}` : ""].filter(Boolean).join("\n\n");
}

function variableDetail(v: { name: string; source: string }): string {
  const lang = langOfSource(v.source ?? "");
  return lang ? `${lang} · ${baseOfSource(v.source)}` : v.source;
}

/** Dedupe workspace keywords by lowercase name. Richest doc wins; rest counted. */
export function mergeWorkspaceKeywords(keywords: WsKeyword[] | undefined): { k: WsKeyword; dups: number }[] {
  const merged = new Map<string, { k: WsKeyword; dups: number }>();
  for (const k of keywords ?? []) {
    if (!k.name || !String(k.name).trim()) continue;
    // Normalize whitespace: the index may carry trailing spaces ("Click " vs
    // "Click" render identically but keyed apart without this).
    const key = String(k.name).trim().replace(/\s+/g, " ").toLowerCase();
    const prev = merged.get(key);
    if (!prev) {
      merged.set(key, { k, dups: 0 });
    } else {
      const a = String(prev.k.doc ?? "").length + (prev.k.args?.length ?? 0) * 8;
      const b = String(k.doc ?? "").length + (k.args?.length ?? 0) * 8;
      if (b > a) merged.set(key, { k, dups: prev.dups + 1 });
      else prev.dups++;
    }
    if (merged.size > 2000) break;
  }
  return [...merged.values()];
}

function autoStatementFor(source: string): "Resource" | "Variables" {
  const low = String(source ?? "").toLowerCase();
  return low.endsWith(".py") || low.endsWith(".pyw") || low.endsWith(".yaml") || low.endsWith(".yml")
    ? "Variables"
    : "Resource";
}

/** Variable-tail completions (`... ${use|`): workspace + buffer-local + automatic. */
export function buildVariableTailSuggestions(
  needle: string,
  vars: WsVariable[] | undefined,
  bufVars: BufVar[],
): CompletionEntry[] {
  const byScore = new Map<string, { name: string; score: number; v: any }>();
  const keepBest = (name: string, score: number, v: any) => {
    const key = String(name).trim().replace(/\s+/g, " ").toLowerCase();
    const prev = byScore.get(key);
    if (!prev || score > prev.score) byScore.set(key, { name, score, v });
  };
  for (const v of vars ?? []) {
    if (!v.name || !String(v.name).trim()) continue;
    const s = fuzzyScore(needle, v.name);
    if (s >= 0) keepBest(v.name, s, v);
  }
  for (const b of bufVars ?? []) {
    if (!b.name || !String(b.name).trim()) continue;
    if (byScore.has(String(b.name).trim().replace(/\s+/g, " ").toLowerCase())) continue;
    const s = fuzzyScore(needle, b.name);
    if (s >= 0) keepBest(b.name, s, { source: `Local (line ${b.line})`, value: "", local: true });
  }
  for (const key of Object.keys(AUTO_VAR_DOCS)) {
    if (byScore.has(String(key).trim().replace(/\s+/g, " ").toLowerCase())) continue;
    const s = fuzzyScore(needle, key);
    if (s >= 0) keepBest(key, s, { source: "Automatic variable", value: "", local: true });
  }
  return [...byScore.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 40)
    .map((s) => {
      const local = !!(s.v as any).local;
      const stmt = local ? undefined : autoStatementFor(s.v.source ?? "");
      return {
        label: s.name,
        detail: local ? s.v.source : variableDetail(s.v),
        documentation: s.v.value ? `Default: ${s.v.value}` : s.v.source,
        sortText: sortOf(s.score),
        filterText: s.name,
        kind: "variable" as const,
        insertText: s.name,
        local,
        ...(stmt ? { autoSrc: s.v.source, autoStatement: stmt } : {}),
      };
    });
}

export type KeywordCellOptions = {
  keywords: WsKeyword[] | undefined;
  variables: WsVariable[] | undefined;
  completionArgs: boolean;
  /** Already-used file tags when completing inside [Tags]. */
  fileTags: string[];
  inTags: boolean;
  /** True when the previous row can be continued with `...`. */
  showContinuation: boolean;
  /** True when right after a FOR loop variable (offer IN variants). */
  showInVariants: boolean;
};

/** Normal keyword-cell completions: workspace + stdlib + control + BDD +
 *  snippets + variables + tags. Deduped by label; workspace shadows stdlib. */
export function buildKeywordCellSuggestions(norm: string, o: KeywordCellOptions): CompletionEntry[] {
  const out: CompletionEntry[] = [];
  const seen = new Set<string>();
  const push = (
    label: string,
    item: Omit<CompletionEntry, "label" | "sortText" | "filterText">,
    boost = 0,
  ) => {
    if (!label || !String(label).trim()) return; // never emit blank rows
    // Normalized key so "Click " and "Click" (or double spaces) collapse to
    // one row instead of rendering as visual duplicates.
    const key = String(label).trim().replace(/\s+/g, " ").toLowerCase();
    if (seen.has(key)) return;
    const s = norm ? fuzzyScore(norm, label) : 50 + boost;
    if (s < 0) return;
    seen.add(key);
    out.push({ ...item, label, sortText: sortOf(s), filterText: label });
  };

  for (const { k, dups } of mergeWorkspaceKeywords(o.keywords)) {
    if (out.length > 600) break;
    const ins = o.completionArgs ? keywordInsertText(k.name, k.args ?? []) : { text: k.name, snippet: false };
    push(k.name, {
      kind: "function",
      insertText: ins.text,
      ...(ins.snippet ? { snippetRules: true } : {}),
      detail: dups > 0 ? `${keywordDetail(k)} (+${dups})` : keywordDetail(k),
      documentation: keywordDoc(k),
      autoSrc: k.source,
      autoStatement: "Resource",
    });
  }
  for (const b of BUILTIN_KEYWORDS) {
    push(b.name, {
      kind: "function",
      insertText: b.name,
      detail: "Python · BuiltIn",
      documentation: `Python · BuiltIn\n\n${b.doc}`,
    });
  }
  for (const b of BROWSER_KEYWORDS) {
    push(
      b.name,
      {
        kind: "function",
        insertText: b.name,
        detail: "JS · Browser",
        documentation: `JS · Browser\n\n${b.doc}`,
      },
      2,
    );
  }
  for (const b of API_KEYWORDS) {
    push(
      b.name,
      {
        kind: "function",
        insertText: b.name,
        detail: "Python · API",
        documentation: `Python · API\n\n${b.doc}`,
      },
      1,
    );
  }
  for (const c of ROBOT_CONTROL) {
    push(
      c,
      {
        kind: "keyword",
        insertText: c,
        detail: "Robot · Control",
        documentation: `Robot · Control\n\n${CONTROL_DOCS[c] ?? "Robot control structure."}`,
      },
      c === "FOR" || c === "WHILE" || c === "IF" || c === "TRY" || c === "END" ? 30 : 15,
    );
  }
  for (const b of ROBOT_BDD) {
    if (!norm || b.toLowerCase().startsWith(norm.toLowerCase()) || norm.length <= 2) {
      push(b, { kind: "keyword", insertText: b, detail: "Robot · BDD", documentation: "" }, 5);
    }
  }
  const snippetBoost = !norm ? 25 : 0;
  for (const sn of ROBOT_SNIPPETS) {
    if (!sn.label || !String(sn.label).trim() || !sn.insertText) continue;
    if (!norm || fuzzyScore(norm, sn.label) >= 0 || norm.length < 2) {
      const s = !norm ? 50 + snippetBoost : fuzzyScore(norm, sn.label);
      if (s < 0) continue;
      const key = sn.label.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        label: sn.label,
        kind: "snippet",
        insertText: sn.insertText,
        snippetRules: true,
        detail: "Robot · Snippet",
        documentation: sn.doc,
        sortText: sortOf(s),
        filterText: sn.label,
      });
    }
  }
  if (/^[$@&%]/.test(norm)) {
    for (const v of o.variables ?? []) {
      push(v.name, {
        kind: "variable",
        insertText: v.name,
        detail: variableDetail(v),
        documentation: "",
        autoSrc: v.source,
        autoStatement: autoStatementFor(v.source),
      });
    }
  }
  if (o.showContinuation) {
    const key = "...";
    if (!seen.has(key)) {
      seen.add(key);
      out.push({
        label: "...",
        kind: "keyword",
        insertText: "...",
        detail: "Robot · Continue row",
        documentation: "",
        sortText: "000001",
        filterText: "...",
      });
    }
  }
  if (o.showInVariants) {
    for (const v of ["IN", "IN RANGE", "IN ENUMERATE", "IN ZIP"]) {
      const key = v.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        label: v,
        kind: "keyword",
        insertText: v,
        detail: "Robot · Loop",
        documentation: "",
        sortText: "000002",
        filterText: v,
      });
    }
  }
  if (o.inTags) {
    const seenTag = new Set<string>();
    for (let ti = 0; ti < o.fileTags.length && out.length < 600; ti++) {
      const t = o.fileTags[ti];
      const key = t.toLowerCase();
      if (seenTag.has(key) || seen.has(key)) continue;
      seenTag.add(key);
      const s = norm ? fuzzyScore(norm, t) : 50;
      if (s < 0) continue;
      seen.add(key);
      out.push({
        label: t,
        kind: "value",
        insertText: t,
        detail: "Robot · Tag (this file)",
        documentation: "",
        sortText: sortOf(s),
        filterText: t,
      });
    }
  }
  out.sort((a, b) => (a.sortText < b.sortText ? -1 : 1));
  return out.slice(0, 150);
}

const JS_STMT_START =
  /^(const|let|var|function|return|if|else|for|while|do|switch|case|default|break|continue|try|catch|finally|throw|new|delete|typeof|instanceof|await|async|yield|class|extends|static|super|this)\b/;

/** Conservative "this cell looks like JavaScript" check for the fallback path
 *  (JS outside an Evaluate call, e.g. missing `...` continuations). Only
 *  strong signals match so normal RF typing is never polluted. */
export function looksLikeJsCodeCell(text: string): boolean {
  const t = (text ?? "").trim();
  if (!t || t.length > 200) return false;
  if (JS_STMT_START.test(t)) return true;
  if (t.includes("=>") || t.includes(";")) return true;
  if (/^(\/\/|[(){}[\]])/.test(t)) return true;
  return false;
}

/** JS completions for JS-looking cells that have no Evaluate-call context
 *  (missing parent row or `...` markers). Pure; App merges these after the
 *  Robot list so both stay visible. */
export function buildJsFallbackEntries(cellBeforeCursor: string, cap = 40): CompletionEntry[] {
  const m = (cellBeforeCursor ?? "").match(/[A-Za-z_$][A-Za-z0-9_$]*(\.[A-Za-z0-9_$]*)*\.?$/);
  const prefix = m ? m[0] : "";
  const dot = prefix.lastIndexOf(".");
  const memberBase = dot >= 0 ? prefix.slice(0, dot) || null : null;
  const memberPrefix = dot >= 0 ? prefix.slice(dot + 1) : "";
  const needle = memberBase ? memberPrefix : prefix;
  const out: CompletionEntry[] = [];
  const seen = new Set<string>();
  const push = (label: string, item: Omit<CompletionEntry, "label" | "sortText" | "filterText">) => {
    if (!label || !String(label).trim()) return;
    const key = label.toLowerCase();
    if (seen.has(key)) return;
    const s = needle ? fuzzyScore(needle, label) : 45;
    if (s < 0) return;
    seen.add(key);
    out.push({ ...item, label, sortText: sortOf(s), filterText: label });
  };
  if (memberBase) {
    for (const mm of jsDotMembersFor(memberBase)) {
      push(mm.name, {
        kind: "method",
        insertText: mm.name,
        detail: `JS · ${memberBase}`,
        documentation: mm.doc,
      });
    }
  } else {
    for (const k of JS_KEYWORDS) {
      push(k.name, { kind: "keyword", insertText: k.name, detail: "JS", documentation: k.doc });
    }
    for (const g of JS_GLOBALS) {
      push(g.name, { kind: "variable", insertText: g.name, detail: "JS", documentation: g.doc });
    }
    for (const s of JS_SNIPPETS) {
      if (needle && fuzzyScore(needle, s.label) < 0) continue;
      push(s.label, {
        kind: "snippet",
        insertText: s.insertText,
        snippetRules: true,
        detail: "JS snippet",
        documentation: s.doc,
      });
    }
  }
  out.sort((a, b) => (a.sortText < b.sortText ? -1 : 1));
  return out.slice(0, cap);
}
