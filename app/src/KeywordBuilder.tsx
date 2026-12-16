import { useEffect, useMemo, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import { attachTripleQuoteCompletion } from "./EditorPane";
import { api, type KwDef, type ProjectConfig, type TreeNode, type VarDef } from "./api";
import { suggestTemplate } from "./fileTemplates";
import { DirPicker } from "./FileDialogs";
import BrowserPanel from "./BrowserPanel";
import {
  appendPythonFunction,
  buildJsKeywordBlock,
  buildNewPyModule,
  buildPythonFunction,
  detectPyStyle,
  ensureDecoImport,
  isPyIdentifier,
  pyFuncExists,
  toPascalCase,
  toSnakeCase,
  validatePyArgs,
  type ScaffoldArg,
} from "./keywordScaffold";

import { useT } from "./i18n";
import { Bot, Braces, Check, Copy as CopyIcon, FileCode2, FileText, RotateCcw, Search, X } from "lucide-react";
import { joinRoot, stripRootPrefix } from "./paths";

export type Index = { keywords: KwDef[]; variables: VarDef[] } | null;

export type ArgKind = "$" | "@" | "&" | "%";
export type ArgItem = { kind: ArgKind; name: string; def: string };
export type RetItem = { kind: ArgKind; name: string };
/** A single value passed to a step. Mirrors ArgItem: bare names, no ${} typing.
 *  Positional: just a value. Named: name=value (name is always bare). */
export type StepValueKind = ArgKind | "lit";
export type StepArgItem = { kind: StepValueKind; value: string; named: boolean; name: string };

function layerOf(path: string): string {
  const p = path.replace(/\\/g, "/");
  if (p.includes("UI/Generic")) return "UI/Generic";
  if (p.includes("UI/Pages")) return "UI/Pages";
  if (p.includes("UI/Modules")) return "UI/Modules";
  if (p.includes("API/Calls")) return "API/Calls";
  if (p.includes("API/Actions")) return "API/Actions";
  if (p.includes("Keywords/DB")) return "DB";
  if (p.includes("/Tests") || p.endsWith(".robot")) return "Tests";
  return "Other";
}

function cleanBare(s: string): string {
  return s
    .trim()
    .replace(/^[$@&%]\{/, "")
    .replace(/^\{/, "")
    .replace(/\}$/, "")
    .replace(/^[$@&%]/, "")
    .trim()
    .replace(/\s+/g, "_");
}

/** Split a step assignment (`${x}=`, `@{list}=`, `name`, `name=`) into its
 *  variable type + bare name. Bare names default to scalar (`$`). */
function parseAssignToken(s: string): { kind: ArgKind; name: string } {
  const t = (s ?? "").trim();
  if (!t) return { kind: "$", name: "" };
  const noEq = t.endsWith("=") ? t.slice(0, -1).trim() : t;
  if (!noEq) return { kind: "$", name: "" };
  const m = noEq.match(/^([$@&%])\{(.*)\}$/);
  if (m) return { kind: m[1] as ArgKind, name: cleanBare(m[2]) };
  if (/^[$@&%]/.test(noEq)) return { kind: noEq[0] as ArgKind, name: cleanBare(noEq) };
  return { kind: "$", name: cleanBare(noEq) };
}

/** Build a normalized assignment (`${name}=`). Returns "" when empty, so a
 *  bare `vvv` typed by the user becomes `${vvv}=` on insert. */
function formatAssign(kind: ArgKind, name: string): string {
  const n = cleanBare((name ?? "").replace(/=+\s*$/, ""));
  if (!n) return "";
  return `${kind}{${n}}=`;
}

function detectKind(tok: string): ArgKind {
  const c = tok.trim()[0];
  return c === "@" || c === "&" || c === "%" ? (c as ArgKind) : "$";
}

function parseArgToken(tok: string): ArgItem {
  const t = tok.trim();
  const eq = t.indexOf("=");
  const left = eq === -1 ? t : t.slice(0, eq).trim();
  const def = eq === -1 ? "" : t.slice(eq + 1).trim();
  return { kind: detectKind(left), name: cleanBare(left), def };
}

function parseRetToken(tok: string): RetItem {
  const t = tok.trim();
  // RETURN items have no default; ignore a stray "=...".
  const eq = t.indexOf("=");
  const left = eq === -1 ? t : t.slice(0, eq).trim();
  return { kind: detectKind(left), name: cleanBare(left) };
}

/** Split an [Arguments] string into tokens. Splits on 2+ spaces so that a
 *  default value containing single spaces ("hello world") stays intact. */
function splitArgTokens(s: string): string[] {
  return s
    .split(/\r?\n/)
    .flatMap((l) => l.split(/\s{2,}|\t/))
    .flatMap((p) => {
      const t = p.trim();
      if (!t) return [];
      if (t.includes("=")) return [t];
      return t.split(/\s+/);
    })
    .map((t) => t.trim())
    .filter(Boolean);
}

function splitRetTokens(s: string): string[] {
  return s.split(/\s+/).map((t) => t.trim()).filter(Boolean);
}

function formatArg(a: ArgItem): string {
  if (!a.name) return "";
  const w = `${a.kind}{${a.name}}`;
  return a.def ? `${w}=${a.def}` : w;
}

function formatRet(r: RetItem): string {
  if (!r.name) return "";
  return `${r.kind}{${r.name}}`;
}

function argsToString(list: ArgItem[]): string {
  return list.map(formatArg).filter(Boolean).join("    ");
}

function retsToString(list: RetItem[]): string {
  return list.map(formatRet).filter(Boolean).join("    ");
}

function parseBlock(block: string): { name: string; doc: string; args: ArgItem[]; returns: RetItem[]; rows: string[] } {
  const lines = block.split("\n");
  const out = { name: "", doc: "", args: [] as ArgItem[], returns: [] as RetItem[], rows: [] as string[] };
  if (!lines.length) return out;
  out.name = lines[0].trim();
  const docParts: string[] = [];
  let i = 1;
  const head = lines[1]?.trim() ?? "";
  if (head.toLowerCase().startsWith("[documentation]")) {
    docParts.push(head.slice("[documentation]".length).trim());
    i = 2;
    while (i < lines.length && lines[i].trim().startsWith("...")) {
      docParts.push(lines[i].trim().slice(3).trim());
      i++;
    }
    out.doc = docParts.join("\n");
  }
  const argTokens: string[] = [];
  const retTokens: string[] = [];
  const stripCont = (line: string) => line.trim().slice(3).trim();
  for (; i < lines.length; i++) {
    const raw = lines[i];
    const t = raw.trim();
    if (!t) continue;
    const low = t.toLowerCase();
    if (low.startsWith("[arguments]")) {
      const rest = t.slice("[arguments]".length).trim();
      if (rest) argTokens.push(...splitArgTokens(rest));
      // "..." lines after [Arguments] are more arguments, NOT steps.
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith("...")) {
        i++;
        const c = stripCont(lines[i]);
        if (c) argTokens.push(...splitArgTokens(c));
      }
      continue;
    }
    if (/^return\b/i.test(t) || /^\[return\]/i.test(t)) {
      const rest = t.replace(/^return\b/i, "").replace(/^\[return\]/i, "").trim();
      if (rest) retTokens.push(...splitRetTokens(rest));
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith("...")) {
        i++;
        const c = stripCont(lines[i]);
        if (c) retTokens.push(...splitRetTokens(c));
      }
      continue;
    }
    // Other [Settings] (e.g. [Tags]) are not steps.
    if (t.startsWith("[") && t.endsWith("]")) continue;
    if (t.startsWith("...")) {
      // Continuation of the previous step (named args split over lines).
      const c = t.slice(3).trim();
      if (!c) continue;
      if (out.rows.length) out.rows[out.rows.length - 1] += `    ${c}`;
      else out.rows.push(c);
      continue;
    }
    out.rows.push(t);
  }
  out.args = argTokens.map(parseArgToken).filter((a) => a.name);
  out.returns = retTokens.map(parseRetToken).filter((r) => r.name);
  return out;
}

function localPreview(layer: string, name: string, doc: string, args: ArgItem[], rows: string[], returns: RetItem[]): string {
  const tag = layer === "UI/Generic" || layer === "UI/Pages" ? "Single-Action-Keyword"
    : layer === "UI/Modules" ? "Module-Keyword"
    : layer === "API/Calls" ? "Single-Action Keyword"
    : layer === "DB" ? (name.toLowerCase().includes("action") ? "DB-Action Keyword" : "Single-Action Keyword")
    : "API-Action Keyword";
  const docLines = doc.split("\n");
  // Fall back to the keyword being edited so the preview never shows a
  // bare "<Name>" while an existing keyword is loaded.
  const title = name.trim() || "<Name>";
  let out = `${title}\n    [Documentation]    ${docLines[0] ?? ""}\n`;
  for (const d of docLines.slice(1)) out += `    ...    ${d}\n`;
  if (!doc) out = `${title}\n    [Documentation]    Name: ${title}\n    ...    Type: [${tag}]\n`;
  const argStr = argsToString(args);
  if (argStr) out += `    [Arguments]    ${argStr}\n`;
  if (!rows.length) out += "    No Operation\n";
  else for (const r of rows) out += `    ${r}\n`;
  const retStr = retsToString(returns);
  if (retStr) out += `    RETURN    ${retStr}\n`;
  return out;
}

/** Extract the raw Python source of one keyword for read-only preview.
 *  Robot names are space/underscore/case-insensitive, so `Create Database`,
 *  `create_database` and `CREATE DATABASE` all match. Explicit
 *  `@keyword("Name")` wins, then bare `@keyword` + snake equivalence.
 *  Returns the decorator + def + body, capped for the preview pane. */
function extractPyKeywordBlock(content: string, kwName: string, lineHint?: number): string | null {
  const lines = (content ?? "").split("\n");
  if (!lines.length || !kwName.trim()) return null;
  const want = kwName.trim();
  const norm = (s: string): string => s.toLowerCase().replace(/[\s_]+/g, "");
  const wantNorm = norm(want);
  const wantSnake = toSnakeCase(want).toLowerCase();
  const indentOf = (s: string): number => {
    const m = s.match(/^[ \t]*/);
    return m ? m[0].replace(/\t/g, "    ").length : 0;
  };
  type Cand = { defIdx: number; startIdx: number; explicit: boolean };
  const cands: Cand[] = [];
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t.startsWith("def ")) continue;
    const fname = t.slice(4).split("(")[0].trim();
    if (!fname || fname.startsWith("_")) continue;
    // Look back for a @keyword decorator (max 5 lines up, skipping blanks/comments).
    let explicit: string | null = null;
    let startIdx = i;
    for (let k = i - 1; k >= Math.max(0, i - 6); k--) {
      const lt = lines[k].trim();
      if (!lt || lt.startsWith("#")) continue;
      if (lt.startsWith("@keyword")) {
        startIdx = k;
        const m = lt.match(/@keyword\s*\(\s*["'](.+?)["']\s*\)/);
        explicit = m ? m[1] : "";
        break;
      }
      if (lt.startsWith("@") || lt.startsWith("def ") || lt.startsWith("class ")) break;
    }
    const isExplicit = explicit != null && explicit !== "" && norm(explicit) === wantNorm;
    const bareOk = explicit === "" && (norm(fname) === wantNorm || fname.toLowerCase() === wantSnake);
    // Un-decorated defs only count inside @library files — treat a
    // normalized match as a weak candidate (handled below via lineHint).
    const weak = explicit == null && norm(fname) === wantNorm;
    if (isExplicit || bareOk) {
      cands.push({ defIdx: i, startIdx, explicit: true });
    } else if (weak) {
      cands.push({ defIdx: i, startIdx, explicit: false });
    }
  }
  if (!cands.length) return null;
  let pick = cands.find((c) => c.explicit) ?? cands[0];
  if (lineHint && lineHint > 0) {
    // Prefer the candidate closest to the indexed definition line.
    let best = pick;
    let bestDist = Math.abs((pick.defIdx + 1) - lineHint);
    for (const c of cands) {
      const d = Math.abs((c.defIdx + 1) - lineHint);
      if (d < bestDist) { best = c; bestDist = d; }
    }
    pick = best;
  }
  const baseIndent = indentOf(lines[pick.defIdx] ?? "");
  const out: string[] = [];
  for (let j = pick.startIdx; j < lines.length && out.length < 120; j++) {
    if (j > pick.defIdx) {
      const l = lines[j];
      if (l.trim() === "") { out.push(l); continue; }
      const ind = indentOf(l);
      if (ind <= baseIndent) {
        const tt = l.trim();
        // A new top-level / sibling block ends the function. Module-level
        // functions end at any column-0 statement; methods end at the next
        // sibling (same indent) or class end (less indent).
        if (baseIndent === 0 ? ind === 0 : ind <= baseIndent) {
          if (/^(def\s|class\s|@|if\s|for\s|while\s|try:|with\s|import\s|from\s)/.test(tt)) break;
          // Any other de-indented code (e.g. assignments) also ends it.
          if (ind < baseIndent || (ind === baseIndent && !tt.startsWith("#"))) break;
        }
      }
    }
    out.push(lines[j]);
  }
  // Trim trailing blanks.
  while (out.length && out[out.length - 1].trim() === "") out.pop();
  return out.length ? out.join("\n") : null;
}

function sanitizeFileName(s: string): string {
  return s.trim().replace(/\\/g, "/").replace(/^\/+/, "").replace(/[\\:*?"<>|]/g, "").trim();
}

/** Built-in / control keywords that never appear in the project index. */
const BUILTINS = [
  "Log", "Sleep", "Set Variable", "Set Test Variable", "Should Be Equal",
  "IF", "ELSE IF", "ELSE", "FOR", "WHILE", "TRY", "EXCEPT", "FINALLY", "END",
  "RETURN", "No Operation", "Comment",
];

function isControlKw(kw: string): boolean {
  return ["IF", "ELSE IF", "ELSE", "FOR", "WHILE", "TRY", "EXCEPT", "FINALLY", "END"].includes(kw.toUpperCase());
}

const BLOCK_STARTS = ["IF", "FOR", "WHILE", "TRY", "GROUP"];
const BLOCK_MIDS = ["ELSE IF", "ELSE", "EXCEPT", "FINALLY"];
const BLOCK_ENDS = ["END"];

/** Upper-cased keyword of a raw step row ( honouring `${x}=  Kw` assignment ). */
function kwOfRow(row: string): string {
  const parts = splitStep(row);
  if (!parts.length) return "";
  const first = parts[0];
  const looksVar = /^[$@&%]\{.*\}=$/.test(first) || (/^[$@&%]\{.*\}$/.test(first) && parts.length > 1);
  if ((/=$/.test(first) || looksVar) && parts.length > 1) return (parts[1] ?? "").toUpperCase();
  return (parts[0] ?? "").toUpperCase();
}

/** Display depth per row: bodies indent +1, ELSE/EXCEPT/FINALLY/END dedent. */
function blockDepths(rows: string[]): number[] {
  const out: number[] = [];
  let depth = 0;
  for (const r of rows) {
    const kw = kwOfRow(r);
    if (BLOCK_ENDS.includes(kw) || BLOCK_MIDS.includes(kw)) out.push(Math.max(0, depth - 1));
    else out.push(depth);
    if (BLOCK_STARTS.includes(kw)) depth++;
    else if (BLOCK_ENDS.includes(kw)) depth = Math.max(0, depth - 1);
  }
  return out;
}

type BlockIssue = { row: number; code: "strayEnd" | "midNoBlock" | "midNeedsIf" | "midNeedsTry" | "unclosed" | "noArgs"; kw: string };

function validateBlocks(rows: string[]): BlockIssue[] {
  const issues: BlockIssue[] = [];
  const stack: { kw: string; row: number }[] = [];
  rows.forEach((r, i) => {
    const kw = kwOfRow(r);
    if (!kw) return;
    if (BLOCK_STARTS.includes(kw)) stack.push({ kw, row: i });
    else if (BLOCK_MIDS.includes(kw)) {
      const top = stack[stack.length - 1];
      if (!top) issues.push({ row: i, code: "midNoBlock", kw });
      else if (kw === "ELSE IF" && top.kw !== "IF") issues.push({ row: i, code: "midNeedsIf", kw });
      else if (kw === "ELSE" && top.kw !== "IF" && top.kw !== "TRY") issues.push({ row: i, code: "midNeedsIf", kw });
      else if ((kw === "EXCEPT" || kw === "FINALLY") && top.kw !== "TRY") issues.push({ row: i, code: "midNeedsTry", kw });
    } else if (BLOCK_ENDS.includes(kw)) {
      if (!stack.length) issues.push({ row: i, code: "strayEnd", kw });
      else stack.pop();
    }
    // TRY / ELSE / FINALLY / END take no arguments — flag stray cells.
    if ((kw === "END" || kw === "ELSE" || kw === "TRY" || kw === "FINALLY") && headerRest(r).trim()) {
      issues.push({ row: i, code: "noArgs", kw });
    }
  });
  for (const s of stack) issues.push({ row: s.row, code: "unclosed", kw: s.kw });
  return issues;
}

/** Raw text after the keyword (and optional `${x}=` assignment) of a step row. */
function headerRest(row: string): string {
  const parts = splitStep(row);
  if (!parts.length) return "";
  const first = parts[0];
  const looksVar = /^[$@&%]\{.*\}=$/.test(first) || (/^[$@&%]\{.*\}$/.test(first) && parts.length > 1);
  if ((/=$/.test(first) || looksVar) && parts.length > 1) return parts.slice(2).join("    ");
  return parts.slice(1).join("    ");
}

/** Control headers edited as one free-form expression (conditions, patterns). */
const RAW_HEADER_KWS = ["IF", "ELSE IF", "WHILE", "EXCEPT"];

export type BlockKind = "IF" | "FOR" | "WHILE" | "TRY" | "GROUP";
export type BlockMap = { kind: BlockKind; start: number; mids: { idx: number; kw: string }[]; end: number | null };

function midFits(top: string, kw: string): boolean {
  if (kw === "ELSE IF") return top === "IF";
  if (kw === "ELSE") return top === "IF" || top === "TRY";
  return top === "TRY"; // EXCEPT, FINALLY
}

function findBlocks(rows: string[]): BlockMap[] {
  const done: BlockMap[] = [];
  const stack: { kind: BlockKind; start: number; mids: { idx: number; kw: string }[] }[] = [];
  rows.forEach((r, i) => {
    const kw = kwOfRow(r);
    if ((BLOCK_STARTS as string[]).includes(kw)) stack.push({ kind: kw as BlockKind, start: i, mids: [] });
    else if ((BLOCK_MIDS as string[]).includes(kw)) {
      const top = stack[stack.length - 1];
      if (top && midFits(top.kind, kw)) top.mids.push({ idx: i, kw });
    } else if ((BLOCK_ENDS as string[]).includes(kw)) {
      const top = stack.pop();
      if (top) done.push({ ...top, end: i });
    }
  });
  for (const s of stack) done.push({ ...s, end: null });
  return done.sort((a, b) => a.start - b.start);
}

/** Innermost block containing `index` (headers count as inside their block). */
function enclosingBlock(rows: string[], index: number): BlockMap | null {
  if (index < 0 || index >= rows.length) return null;
  let best: BlockMap | null = null;
  for (const b of findBlocks(rows)) {
    if (b.start <= index && (b.end == null || index <= b.end)) {
      if (!best || b.start >= best.start) best = b;
    }
  }
  return best;
}

function splitStep(s: string): string[] {
  return s.split(/\s{2,}|\t/).map((t) => t.trim()).filter(Boolean);
}

/** Split a raw step row into assignment / keyword / args for the creator. */
function parseStepRow(row: string): { assign: string; kw: string; args: StepArgItem[] } {
  const parts = splitStep(row);
  if (!parts.length) return { assign: "", kw: "", args: [] };
  const first = parts[0];
  const looksVar = /^[$@&%]\{.*\}=$/.test(first) || (/^[$@&%]\{.*\}$/.test(first) && parts.length > 1 && !isControlKw(parts[1]));
  if (/=$/.test(first) && (looksVar || /^\$\{.+\}=$/.test(first))) {
    return { assign: first, kw: parts[1] ?? "", args: parseStepArgsString(parts.slice(2).join("    ")) };
  }
  if (looksVar && parts.length > 1) {
    return { assign: `${first}=`, kw: parts[1], args: parseStepArgsString(parts.slice(2).join("    ")) };
  }
  return { assign: "", kw: parts[0], args: parseStepArgsString(parts.slice(1).join("    ")) };
}

function composeStep(assign: string, kw: string, args: StepArgItem[]): string {
  const raw = assign.trim();
  // Auto-wrap a bare `vvv` / `vvv=` into `${vvv}=` on insert.
  const a = raw ? formatAssign(parseAssignToken(raw).kind, parseAssignToken(raw).name) || raw : "";
  const k = kw.trim();
  const g = formatStepArgs(args);
  const head = a ? (/=$/.test(a) ? `${a}    ${k}` : `${a}=    ${k}`) : k;
  return g ? (head ? `${head}    ${g}` : g) : head;
}

function parseStepValue(s: string): { kind: StepValueKind; value: string } {
  const t = s.trim();
  if (!t) return { kind: "lit", value: "" };
  const c = t[0];
  if (c === "$" || c === "@" || c === "&" || c === "%") return { kind: c as ArgKind, value: cleanBare(t) };
  return { kind: "lit", value: t };
}

/** Parse one step-call token. `name=value` (bare name) becomes named,
 *  everything else becomes a positional value. */
function parseStepArgToken(tok: string): StepArgItem {
  const t = tok.trim();
  if (!t) return { kind: "lit", value: "", named: false, name: "" };
  const eq = t.indexOf("=");
  if (eq !== -1) {
    const left = t.slice(0, eq).trim();
    const right = t.slice(eq + 1).trim();
    // Bare `name=` prefix means a named argument; a sigil prefix means the
    // whole token is one positional value (e.g. `${w}=600px` stubs).
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(left)) {
      const v = parseStepValue(right);
      return { kind: v.kind, value: v.value, named: true, name: left };
    }
    if (/^[$@&%]\{[^}]+\}$/.test(left)) {
      const v = parseStepValue(right);
      return { kind: v.kind, value: v.value, named: true, name: cleanBare(left) };
    }
  }
  const v = parseStepValue(t);
  return { kind: v.kind, value: v.value, named: false, name: "" };
}

function parseStepArgsString(s: string): StepArgItem[] {
  return splitStep(s).map(parseStepArgToken).filter((a) => a.value || (a.named && a.name));
}

function formatStepValue(a: Pick<StepArgItem, "kind" | "value">): string {
  if (!a.value) return "";
  return a.kind === "lit" ? a.value : `${a.kind}{${a.value}}`;
}

function formatStepArg(a: StepArgItem): string {
  const v = formatStepValue(a);
  if (!v) return a.named && a.name ? `${a.name}=` : "";
  return a.named && a.name ? `${a.name}=${v}` : v;
}

function formatStepArgs(list: StepArgItem[]): string {
  return list.map(formatStepArg).filter(Boolean).join("    ");
}

export default function KeywordBuilder({ root, file, index, onReloadIndex, onClose, onSaved, onConfigSaved, theme }: {
  root: string;
  file: string;
  index: Index;
  onReloadIndex: () => void;
  onClose: () => void;
  onSaved: (file: string) => void;
  onConfigSaved: (cfg: ProjectConfig) => void;
  theme?: string;
}) {
  const [targetFile, setTargetFile] = useState(file);
  const [newFileMode, setNewFileMode] = useState(false);
  const [newDir, setNewDir] = useState(() => (file ? file.split("/").slice(0, -1).join("/") || root : root));
  const [newName, setNewName] = useState("");
  const [treeData, setTreeData] = useState<TreeNode | null>(null);
  const [template, setTemplate] = useState("page");
  const [editName, setEditName] = useState("");
  const [fileKws, setFileKws] = useState<string[]>([]);
  const [fileKwMeta, setFileKwMeta] = useState<{ name: string; args: string[]; doc: string; line: number }[]>([]);
  const [previewTab, setPreviewTab] = useState<"edited" | "original">("edited");
  const [originalBlock, setOriginalBlock] = useState("");
  const [originalLoading, setOriginalLoading] = useState(false);
  const [previewCopied, setPreviewCopied] = useState(false);
  const [name, setName] = useState("");
  const [doc, setDoc] = useState("");
  const [args, setArgs] = useState<ArgItem[]>([]);
  const [returns, setReturns] = useState<RetItem[]>([]);
  const [rows, setRows] = useState<string[]>([]);
  const [selRow, setSelRow] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedNote, setSavedNote] = useState("");
  // ---- implementation: Robot steps, a Python function, or embedded JavaScript ----
  const [impl, setImpl] = useState<"robot" | "python" | "javascript">("robot");
  const [pyFile, setPyFile] = useState<string>("__new__");
  const [pyNewName, setPyNewName] = useState("");
  const [pyFunc, setPyFunc] = useState("");
  const [pyFuncTouched, setPyFuncTouched] = useState(false);
  const [pyCode, setPyCode] = useState("");
  const [pyCodeTouched, setPyCodeTouched] = useState(false);
  const [pyStyle, setPyStyle] = useState<"class" | "module">("class");
  const [pyReturn, setPyReturn] = useState("");
  const [pyTags, setPyTags] = useState("");
  const [pyAsync, setPyAsync] = useState(false);
  const [pyScope, setPyScope] = useState<"" | "TEST" | "SUITE" | "GLOBAL">("");
  const [pyTypes, setPyTypes] = useState<string[]>([]);
  const [jsRunMode, setJsRunMode] = useState<"evaluate" | "execute" | "execute-async">("evaluate");
  const [jsTimeout, setJsTimeout] = useState("");
  const [jsArgMode, setJsArgMode] = useState<"list" | "dict">("list");
  const [jsVarFilter, setJsVarFilter] = useState("");
  const [jsSnippetFilter, setJsSnippetFilter] = useState("");
  const [jsMidFilter, setJsMidFilter] = useState("");
  const [libCopied, setLibCopied] = useState("");
  const [pyLibKws, setPyLibKws] = useState<{ name: string; args: string[]; doc: string; line: number }[]>([]);
  const [pyLibLoading, setPyLibLoading] = useState(false);
  const [jsSelector, setJsSelector] = useState("body");
  const [jsCode, setJsCode] = useState("");
  const [jsCodeTouched, setJsCodeTouched] = useState(false);
  // ---- step creator ----
  const [stepAssign, setStepAssign] = useState("");
  const [stepAssignKind, setStepAssignKind] = useState<ArgKind>("$");
  const [stepKw, setStepKw] = useState("");
  const [stepArgs, setStepArgs] = useState<StepArgItem[]>([]);
  const [stepHeader, setStepHeader] = useState("");
  const [editingStep, setEditingStep] = useState(-1);
  /** Normalized name of the keyword whose args were last auto-loaded into the
   *  creator. Prevents typing/picking the same keyword from wiping manual edits,
   *  while still reloading when the keyword actually changes. */
  const lastAutoKw = useRef("");
  const { t } = useT();

  const kws = index?.keywords ?? [];
  const vars = index?.variables ?? [];

  const newAbs = useMemo(() => {
    const base = sanitizeFileName(newName);
    if (!base) return newDir || root;
    return `${(newDir || root).replace(/\/$/, "")}/${base}`;
  }, [newDir, newName, root]);

  const newAbsRel = useMemo(() => stripRootPrefix(root, newAbs), [newAbs, root]);

  const rootName = useMemo(() => root.split("/").filter(Boolean).pop() ?? root, [root]);

  /** Display path anchored at the project root; flags files outside the project. */
  const dispTarget = (abs: string): { text: string; outside: boolean; full: string } => {
    const b = root.replace(/\/$/, "").replace(/\\/g, "/");
    const s = (abs || "").replace(/\\/g, "/");
    if (b && (s === b || s.startsWith(`${b}/`))) {
      const rel = s === b ? "" : s.slice(b.length + 1);
      return { text: rel ? `${rootName} › ${rel}` : rootName, outside: false, full: abs };
    }
    return { text: abs, outside: true, full: abs };
  };

  const varTargets = useMemo(() => {
    const seen = new Set<string>();
    for (const v of vars) {
      if (v.source.endsWith(".resource") || v.source.endsWith(".py")) seen.add(v.source);
    }
    const curRaw = newFileMode ? newAbsRel : stripRootPrefix(root, targetFile);
    const cur = curRaw.replace(/\\/g, "/");
    if (cur && (cur.endsWith(".resource") || cur.endsWith(".py"))) {
      return [cur, ...[...seen].filter((s) => s !== cur)];
    }
    return [...seen];
  }, [vars, targetFile, newFileMode, newAbsRel, root]);
  const layer = layerOf(newFileMode ? newAbs : targetFile);

  useEffect(() => { setTargetFile(file); }, [file]);
  useEffect(() => { setNewDir(file ? file.split("/").slice(0, -1).join("/") || root : root); }, [file, root]);

  // Folder tree for the new-file picker (same picker as New file dialog).
  useEffect(() => {
    let alive = true;
    api.listTree(root).then((tr) => { if (alive) setTreeData(tr); }).catch(() => {});
    return () => { alive = false; };
  }, [root]);

  useEffect(() => {
    setTemplate(suggestTemplate(newFileMode ? newAbs : targetFile).template);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newAbs, newFileMode, targetFile]);

  useEffect(() => {
    if (!targetFile || newFileMode) {
      setFileKws([]);
      setFileKwMeta([]);
      return;
    }
    api.parseFile(targetFile).then((p) => {
      setFileKws(p.keywords.map((k) => k.name));
      setFileKwMeta(p.keywords.map((k) => ({ name: k.name, args: k.args ?? [], doc: k.doc ?? "", line: k.line ?? 0 })));
    }).catch(() => { setFileKws([]); setFileKwMeta([]); });
  }, [targetFile, newFileMode]);

  /** Absolute path -> project-root-relative (forward slashes). */
  const toRootRel = (abs: string): string => {
    const b = root.replace(/\/$/, "").replace(/\\/g, "/");
    const s = (abs || "").replace(/\\/g, "/");
    if (b && (s === b || s.startsWith(`${b}/`))) return s === b ? "" : s.slice(b.length + 1);
    return s;
  };

  // ---- Python / JavaScript implementation state ----
  const NEW_PY = "__new__";
  const isPyTarget = useMemo(() => (newFileMode ? newAbs : targetFile).toLowerCase().endsWith(".py"), [newFileMode, newAbs, targetFile]);
  const isPyEdit = !!editName && isPyTarget && !newFileMode;
  // A .py target can only hold Python keywords: force the Python editor for
  // both create and edit so the same fields show in both modes. Resource
  // targets keep the user-chosen implementation, except an existing keyword
  // being edited is always Robot steps.
  const effImpl = isPyTarget ? "python" : (editName ? "robot" : impl);

  // Creating inside a .py file targets the same file: point the Python
  // library picker at it so create and edit share one code path.
  useEffect(() => {
    if (!isPyTarget || newFileMode || editName) return;
    setPyFile(toRootRel(targetFile));
    setPyCodeTouched(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPyTarget, targetFile, newFileMode, editName]);
  const isNewPy = !pyFile || pyFile === NEW_PY;

  /** Existing .py libraries: proven keyword sources first, then any project file. */
  const pyCandidates = useMemo(() => {
    const set = new Set<string>();
    for (const k of kws) {
      const s = (k.source ?? "").replace(/\\/g, "/");
      if (s.toLowerCase().endsWith(".py")) set.add(s);
    }
    const skipDir = (rel: string) =>
      /(^|\/)\.git(\/|$)|(^|\/)\.venv(\/|$)|(^|\/)venv(\/|$)|(^|\/)node_modules(\/|$)|__pycache__|(^|\/)(dist|build|target|Results|results)(\/|$)/.test(rel);
    const walk = (n: TreeNode | null | undefined): void => {
      if (!n) return;
      if (n.is_dir) {
        for (const c of (n as any).children ?? []) walk(c);
        return;
      }
      const rel = toRootRel(n.path);
      if (rel.toLowerCase().endsWith(".py") && !skipDir(rel)) set.add(rel);
    };
    walk(treeData);
    return [...set].sort((a, b) => a.localeCompare(b));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treeData, kws, root]);

  const pyFuncDefault = useMemo(() => toSnakeCase(name), [name]);

  /** Argument list with per-arg Python type hints (parallel to `args`). */
  const pyTypedArgs = (): ScaffoldArg[] =>
    args.map((a, i) => ({ kind: a.kind, name: a.name, def: a.def, type: (pyTypes[i] ?? "").trim() }));

  /** Shared extras for every Python scaffold call site. */
  const pyScaffoldExtra = (): { returnType: string; tags: string[]; isAsync: boolean } => ({
    returnType: pyReturn.trim(),
    tags: pyTags.split(/[,\n]/).map((s) => s.trim()).filter(Boolean),
    isAsync: pyAsync,
  });

  // Keep the parallel type list aligned with the argument list.
  useEffect(() => {
    setPyTypes((prev) => {
      if (prev.length === args.length) return prev;
      const next = args.map((_, i) => prev[i] ?? "");
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [args.length]);

  // Detect class-based vs module-level style when an existing file is picked.
  useEffect(() => {
    if (effImpl !== "python" || isNewPy) {
      if (isNewPy) setPyStyle("class");
      return;
    }
    const abs = joinRoot(root, pyFile);
    api.readFile(abs).then((c) => setPyStyle(detectPyStyle(c))).catch(() => setPyStyle("module"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effImpl, pyFile, root]);

  useEffect(() => {
    if (!pyFuncTouched) setPyFunc(toSnakeCase(name));
  }, [name, pyFuncTouched]);

  const scaffoldPyCode = (): string => {
    const rf = name.trim() || "New Keyword";
    const fn = pyFunc.trim() || toSnakeCase(rf);
    const sargs = pyTypedArgs();
    const extra = pyScaffoldExtra();
    if (isNewPy) {
      const stem = (pyNewName.trim() || `Libraries/Keywords/${fn}.py`).split("/").pop()!.replace(/\.py$/i, "");
      return buildNewPyModule({ className: toPascalCase(stem), rfName: rf, funcName: fn, doc, args: sargs, scope: pyScope || undefined, ...extra });
    }
    return buildPythonFunction({ rfName: rf, funcName: fn, doc, args: sargs, method: pyStyle === "class", ...extra });
  };

  useEffect(() => {
    if (effImpl === "python" && !pyCodeTouched) setPyCode(scaffoldPyCode());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effImpl, pyFile, pyNewName, pyStyle, pyReturn, pyTags, pyAsync, pyScope, pyTypes]);

  const scaffoldJsCode = (): string =>
    `(elements, arg) => {\n    return document.documentElement.scrollHeight > document.documentElement.clientHeight;\n}`;

  const JS_SNIPPETS: { key: string; code: string; cat: string; desc: string }[] = [
    // ---- Scroll & Page ----
    {
      key: "scroll",
      cat: "Scroll & Page",
      desc: "true when the page can scroll",
      code: `(elements, arg) => {\n    return document.documentElement.scrollHeight > document.documentElement.clientHeight;\n}`,
    },
    {
      key: "scrollIntoView",
      cat: "Scroll & Page",
      desc: "scroll element into the center of the viewport",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.scrollIntoView({block: "center"});\n    return true;\n}`,
    },
    {
      key: "scrollToTop",
      cat: "Scroll & Page",
      desc: "scroll the page back to the top",
      code: `(elements, arg) => {\n    window.scrollTo({top: 0, behavior: "smooth"});\n    return true;\n}`,
    },
    {
      key: "scrollToBottom",
      cat: "Scroll & Page",
      desc: "scroll the page to the very bottom",
      code: `(elements, arg) => {\n    window.scrollTo({top: document.documentElement.scrollHeight, behavior: "smooth"});\n    return true;\n}`,
    },
    {
      key: "scrollBy",
      cat: "Scroll & Page",
      desc: "scroll by dx/dy — arg {x, y} or [x, y]",
      code: `(elements, arg) => {\n    let dx = 0, dy = 100;\n    if (Array.isArray(arg)) { dx = arg[0] || 0; dy = arg[1] ?? 100; }\n    else if (arg && typeof arg === "object") { dx = arg.x || arg.dx || 0; dy = arg.y ?? arg.dy ?? 100; }\n    else if (typeof arg === "number") { dy = arg; }\n    window.scrollBy(dx, dy);\n    return {x: window.scrollX, y: window.scrollY};\n}`,
    },
    {
      key: "scrollPos",
      cat: "Scroll & Page",
      desc: "current scroll position + max scroll",
      code: `(elements, arg) => {\n    const doc = document.documentElement;\n    return {x: window.scrollX, y: window.scrollY, maxY: doc.scrollHeight - doc.clientHeight};\n}`,
    },
    {
      key: "pageInfo",
      cat: "Scroll & Page",
      desc: "title, url, readyState, viewport size",
      code: `(elements, arg) => {\n    return {title: document.title, url: location.href, readyState: document.readyState, w: window.innerWidth, h: window.innerHeight};\n}`,
    },
    // ---- Click & Interaction ----
    {
      key: "click",
      cat: "Click & Mouse",
      desc: "native click on the first element",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.click();\n    return true;\n}`,
    },
    {
      key: "clickDispatch",
      cat: "Click & Mouse",
      desc: "framework-friendly click via MouseEvent",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.dispatchEvent(new MouseEvent("click", {bubbles: true, cancelable: true}));\n    return true;\n}`,
    },
    {
      key: "dblclick",
      cat: "Click & Mouse",
      desc: "double-click via MouseEvent",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.dispatchEvent(new MouseEvent("dblclick", {bubbles: true, cancelable: true}));\n    return true;\n}`,
    },
    {
      key: "hover",
      cat: "Click & Mouse",
      desc: "hover (mouseover + mouseenter)",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.dispatchEvent(new MouseEvent("mouseover", {bubbles: true}));\n    el.dispatchEvent(new MouseEvent("mouseenter", {bubbles: false}));\n    return true;\n}`,
    },
    {
      key: "focus",
      cat: "Click & Mouse",
      desc: "focus the element, verify activeElement",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.focus();\n    return document.activeElement === el;\n}`,
    },
    {
      key: "submit",
      cat: "Click & Mouse",
      desc: "submit the enclosing form",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const form = el.tagName === "FORM" ? el : el.closest("form");\n    if (!form) return false;\n    if (form.requestSubmit) form.requestSubmit(); else form.submit();\n    return true;\n}`,
    },
    // ---- Text & Content ----
    {
      key: "text",
      cat: "Text & Content",
      desc: "rendered text of the first element",
      code: `(elements, arg) => {\n    const el = elements[0];\n    return el ? el.innerText : null;\n}`,
    },
    {
      key: "textContent",
      cat: "Text & Content",
      desc: "raw textContent (includes hidden)",
      code: `(elements, arg) => {\n    const el = elements[0];\n    return el ? el.textContent : null;\n}`,
    },
    {
      key: "innerHTML",
      cat: "Text & Content",
      desc: "innerHTML of the first element",
      code: `(elements, arg) => {\n    const el = elements[0];\n    return el ? el.innerHTML : null;\n}`,
    },
    {
      key: "valueGet",
      cat: "Text & Content",
      desc: "input value of the first element",
      code: `(elements, arg) => {\n    const el = elements[0];\n    return el ? el.value ?? null : null;\n}`,
    },
    {
      key: "count",
      cat: "Text & Content",
      desc: "how many elements matched the selector",
      code: `(elements, arg) => {\n    return elements.length;\n}`,
    },
    {
      key: "exists",
      cat: "Text & Content",
      desc: "true when at least one element matched",
      code: `(elements, arg) => {\n    return elements.length > 0;\n}`,
    },
    {
      key: "allTexts",
      cat: "Text & Content",
      desc: "innerText of every matched element",
      code: `(elements, arg) => {\n    return elements.map((el) => el.innerText);\n}`,
    },
    // ---- Attributes & Style ----
    {
      key: "attr",
      cat: "Attributes & Style",
      desc: "get attribute — arg name or {name}",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return null;\n    const name = typeof arg === "object" && arg !== null ? arg.name || "value" : "value";\n    return el.getAttribute(name);\n}`,
    },
    {
      key: "attrSet",
      cat: "Attributes & Style",
      desc: "set attribute — arg {name, value}",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const o = (arg && typeof arg === "object") ? arg : {};\n    const name = o.name || (Array.isArray(arg) ? arg[0] : arg) || "data-x";\n    const value = o.value ?? (Array.isArray(arg) ? arg[1] : "") ?? "";\n    el.setAttribute(name, value);\n    return true;\n}`,
    },
    {
      key: "attrRemove",
      cat: "Attributes & Style",
      desc: "remove attribute — arg name",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const name = (arg && typeof arg === "object") ? arg.name || arg[0] : arg;\n    if (!name) return false;\n    el.removeAttribute(name);\n    return true;\n}`,
    },
    {
      key: "hasAttr",
      cat: "Attributes & Style",
      desc: "true when the element has the attribute",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const name = (arg && typeof arg === "object") ? arg.name || arg[0] : arg;\n    if (!name) return false;\n    return el.hasAttribute(name);\n}`,
    },
    {
      key: "allAttrs",
      cat: "Attributes & Style",
      desc: "all attributes as {name: value}",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return null;\n    const out = {};\n    for (const a of el.attributes) out[a.name] = a.value;\n    return out;\n}`,
    },
    {
      key: "hasClass",
      cat: "Attributes & Style",
      desc: "true when element has the CSS class",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const cls = (arg && typeof arg === "object") ? arg.name || arg.class || arg[0] : arg;\n    if (!cls) return false;\n    return el.classList.contains(cls);\n}`,
    },
    {
      key: "toggleClass",
      cat: "Attributes & Style",
      desc: "toggle CSS class — arg class name",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const cls = (arg && typeof arg === "object") ? arg.name || arg.class || arg[0] : arg;\n    if (!cls) return false;\n    return el.classList.toggle(cls);\n}`,
    },
    {
      key: "styleGet",
      cat: "Attributes & Style",
      desc: "computed style property — arg property",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return null;\n    const prop = (arg && typeof arg === "object") ? arg.name || arg.prop || arg[0] : arg;\n    if (!prop) return null;\n    return getComputedStyle(el)[prop];\n}`,
    },
    {
      key: "styleSet",
      cat: "Attributes & Style",
      desc: "set inline style — arg {prop, value}",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const o = (arg && typeof arg === "object") ? arg : {};\n    const prop = o.prop || o.name || (Array.isArray(arg) ? arg[0] : null);\n    const value = o.value ?? (Array.isArray(arg) ? arg[1] : "");\n    if (!prop) return false;\n    el.style[prop] = value;\n    return true;\n}`,
    },
    // ---- Forms ----
    {
      key: "form",
      cat: "Forms",
      desc: "fill input + fire input/change events",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const value = typeof arg === "object" && arg !== null ? arg.value || "" : arg || "";\n    el.focus();\n    el.value = value;\n    el.dispatchEvent(new Event("input", {bubbles: true}));\n    el.dispatchEvent(new Event("change", {bubbles: true}));\n    return true;\n}`,
    },
    {
      key: "formClear",
      cat: "Forms",
      desc: "clear input + fire input/change events",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.focus();\n    el.value = "";\n    el.dispatchEvent(new Event("input", {bubbles: true}));\n    el.dispatchEvent(new Event("change", {bubbles: true}));\n    return true;\n}`,
    },
    {
      key: "checkSet",
      cat: "Forms",
      desc: "set checkbox/radio — arg true/false",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const want = (arg && typeof arg === "object") ? (arg.checked ?? arg.value ?? arg[0]) : arg;\n    el.checked = want === true || want === "true" || want === 1 || want === "1";\n    el.dispatchEvent(new Event("change", {bubbles: true}));\n    el.dispatchEvent(new Event("click", {bubbles: true}));\n    return el.checked;\n}`,
    },
    {
      key: "selectGet",
      cat: "Forms",
      desc: "selected value/text of a <select>",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return null;\n    const opt = el.selectedOptions ? el.selectedOptions[0] : null;\n    return {value: el.value, text: opt ? opt.text : null};\n}`,
    },
    {
      key: "selectSet",
      cat: "Forms",
      desc: "select option by value — arg value",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const want = (arg && typeof arg === "object") ? (arg.value ?? arg[0]) : arg;\n    el.value = want;\n    el.dispatchEvent(new Event("input", {bubbles: true}));\n    el.dispatchEvent(new Event("change", {bubbles: true}));\n    return el.value === String(want);\n}`,
    },
    // ---- Query & Find ----
    {
      key: "xpathOne",
      cat: "Query & Find",
      desc: "find by XPath in arg[0] (project pattern)",
      code: `(elements, arg) => {\n    const xp = Array.isArray(arg) ? arg[0] : (arg && typeof arg === "object" ? arg.xpath || arg[0] : arg);\n    if (!xp) return null;\n    const q = document.evaluate(xp, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);\n    const el = q.singleNodeValue;\n    return el ? el.innerText : null;\n}`,
    },
    {
      key: "queryCount",
      cat: "Query & Find",
      desc: "count matches for CSS selector in arg",
      code: `(elements, arg) => {\n    const sel = (arg && typeof arg === "object") ? arg.selector || arg[0] : arg;\n    if (!sel) return elements.length;\n    return document.querySelectorAll(sel).length;\n}`,
    },
    {
      key: "findByText",
      cat: "Query & Find",
      desc: "first element containing text in arg",
      code: `(elements, arg) => {\n    const want = (arg && typeof arg === "object") ? arg.text || arg[0] : arg;\n    if (!want) return null;\n    const all = Array.from(document.querySelectorAll("button, a, span, div, li, td"));\n    const hit = all.find((el) => (el.innerText || "").includes(want));\n    if (hit) hit.scrollIntoView({block: "center"});\n    return hit ? hit.innerText : null;\n}`,
    },
    // ---- State & Geometry ----
    {
      key: "isVisible",
      cat: "State & Geometry",
      desc: "true when the element is rendered",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const r = el.getBoundingClientRect();\n    const cs = getComputedStyle(el);\n    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";\n}`,
    },
    {
      key: "isEnabled",
      cat: "State & Geometry",
      desc: "true when not disabled/readonly",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    return !el.disabled && !el.readOnly;\n}`,
    },
    {
      key: "rect",
      cat: "State & Geometry",
      desc: "bounding rect {x, y, w, h}",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return null;\n    const r = el.getBoundingClientRect();\n    return {x: r.x, y: r.y, w: r.width, h: r.height};\n}`,
    },
    // ---- Storage ----
    {
      key: "localGet",
      cat: "Storage",
      desc: "localStorage value — arg key",
      code: `(elements, arg) => {\n    const k = (arg && typeof arg === "object") ? arg.key || arg[0] : arg;\n    if (!k) return null;\n    return localStorage.getItem(k);\n}`,
    },
    {
      key: "localSet",
      cat: "Storage",
      desc: "localStorage set — arg {key, value}",
      code: `(elements, arg) => {\n    const o = (arg && typeof arg === "object") ? arg : {};\n    const k = o.key || (Array.isArray(arg) ? arg[0] : null);\n    const v = o.value ?? (Array.isArray(arg) ? arg[1] : "");\n    if (!k) return false;\n    localStorage.setItem(k, v);\n    return true;\n}`,
    },
    {
      key: "sessionGet",
      cat: "Storage",
      desc: "sessionStorage value — arg key",
      code: `(elements, arg) => {\n    const k = (arg && typeof arg === "object") ? arg.key || arg[0] : arg;\n    if (!k) return null;\n    return sessionStorage.getItem(k);\n}`,
    },
    // ---- Built-ins & Helpers (JS equivalents of BuiltIn-style utilities) ----
    {
      key: "logMsg",
      cat: "Built-ins & Helpers",
      desc: "console.log(arg) and return it — like BuiltIn Log",
      code: `(elements, arg) => {\n    console.log(arg);\n    return arg ?? null;\n}`,
    },
    {
      key: "sleep",
      cat: "Built-ins & Helpers",
      desc: "pause ms — needs Execute Async — like BuiltIn Sleep",
      code: `(elements, arg) => {\n    const ms = typeof arg === "number" ? arg : Number((arg && arg.ms) || arg || 1000);\n    return new Promise((res) => setTimeout(() => res(true), ms));\n}`,
    },
    {
      key: "assertText",
      cat: "Built-ins & Helpers",
      desc: "element text contains arg — like Should Contain",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const want = (arg && typeof arg === "object") ? arg.text ?? arg[0] : arg;\n    return (el.innerText || "").includes(String(want ?? ""));\n}`,
    },
    {
      key: "assertTitle",
      cat: "Built-ins & Helpers",
      desc: "page title contains arg — like Title Should Contain",
      code: `(elements, arg) => {\n    const want = (arg && typeof arg === "object") ? arg.text ?? arg[0] : arg;\n    return document.title.includes(String(want ?? ""));\n}`,
    },
    {
      key: "reload",
      cat: "Built-ins & Helpers",
      desc: "reload the page — like BuiltIn Reload Page",
      code: `(elements, arg) => {\n    location.reload();\n    return true;\n}`,
    },
    {
      key: "goBack",
      cat: "Built-ins & Helpers",
      desc: "browser back — like Go Back",
      code: `(elements, arg) => {\n    history.back();\n    return true;\n}`,
    },
    {
      key: "goForward",
      cat: "Built-ins & Helpers",
      desc: "browser forward — like Go Forward",
      code: `(elements, arg) => {\n    history.forward();\n    return true;\n}`,
    },
    {
      key: "cookieGet",
      cat: "Built-ins & Helpers",
      desc: "all cookies as string — like Get Cookies",
      code: `(elements, arg) => {\n    return document.cookie;\n}`,
    },
    {
      key: "now",
      cat: "Built-ins & Helpers",
      desc: "current timestamp ISO — like Get Time",
      code: `(elements, arg) => {\n    return new Date().toISOString();\n}`,
    },
    // ---- XPath extras ----
    {
      key: "xpathCount",
      cat: "Query & Find",
      desc: "count XPath matches — arg xpath",
      code: `(elements, arg) => {\n    const xp = Array.isArray(arg) ? arg[0] : (arg && typeof arg === "object" ? arg.xpath || arg[0] : arg);\n    if (!xp) return 0;\n    const r = document.evaluate(xp, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);\n    return r.snapshotLength;\n}`,
    },
    {
      key: "xpathTexts",
      cat: "Query & Find",
      desc: "texts of all XPath matches — arg xpath",
      code: `(elements, arg) => {\n    const xp = Array.isArray(arg) ? arg[0] : (arg && typeof arg === "object" ? arg.xpath || arg[0] : arg);\n    if (!xp) return [];\n    const r = document.evaluate(xp, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);\n    const out = [];\n    for (let i = 0; i < r.snapshotLength; i++) { const n = r.snapshotItem(i); out.push(n.innerText || n.textContent); }\n    return out;\n}`,
    },
    {
      key: "xpathAttr",
      cat: "Query & Find",
      desc: "attr of XPath hit — arg {xpath, name}",
      code: `(elements, arg) => {\n    const o = (arg && typeof arg === "object") ? arg : {};\n    const xp = o.xpath || (Array.isArray(arg) ? arg[0] : arg);\n    const name = o.name || (Array.isArray(arg) ? arg[1] : "value");\n    if (!xp || !name) return null;\n    const q = document.evaluate(xp, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);\n    const el = q.singleNodeValue;\n    return el ? el.getAttribute(name) : null;\n}`,
    },
    {
      key: "highlight",
      cat: "Query & Find",
      desc: "red outline for 1.5s — debug locator",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const prev = el.style.outline;\n    el.style.outline = "3px solid red";\n    setTimeout(() => { el.style.outline = prev; }, 1500);\n    return true;\n}`,
    },
    // ---- Locate then click ----
    {
      key: "xpathClick",
      cat: "Locate & Click",
      desc: "find by XPath then scroll + click",
      code: `(elements, arg) => {\n    const xp = Array.isArray(arg) ? arg[0] : (arg && typeof arg === "object" ? arg.xpath || arg[0] : arg);\n    if (!xp) return false;\n    const q = document.evaluate(xp, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);\n    const el = q.singleNodeValue;\n    if (!el) return false;\n    el.scrollIntoView({block: "center"});\n    el.click();\n    return true;\n}`,
    },
    {
      key: "textClick",
      cat: "Locate & Click",
      desc: "find button/link by text then click",
      code: `(elements, arg) => {\n    const want = (arg && typeof arg === "object") ? arg.text ?? arg[0] : arg;\n    if (!want) return false;\n    const all = Array.from(document.querySelectorAll("button, a, input[type=button], input[type=submit], [role=button]"));\n    const hit = all.find((el) => ((el.innerText || el.value) || "").includes(String(want)));\n    if (!hit) return false;\n    hit.scrollIntoView({block: "center"});\n    hit.click();\n    return true;\n}`,
    },
    {
      key: "selectorClick",
      cat: "Locate & Click",
      desc: "querySelector(sel) then scroll + click",
      code: `(elements, arg) => {\n    const sel = (arg && typeof arg === "object") ? arg.selector || arg[0] : arg;\n    if (!sel) return false;\n    const el = document.querySelector(sel);\n    if (!el) return false;\n    el.scrollIntoView({block: "center"});\n    el.click();\n    return true;\n}`,
    },
    {
      key: "scrollThenClick",
      cat: "Locate & Click",
      desc: "scroll element into view then click",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.scrollIntoView({block: "center"});\n    el.click();\n    return true;\n}`,
    },
    {
      key: "forceClick",
      cat: "Locate & Click",
      desc: "click hidden/blocked element via event",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    try { el.scrollIntoView({block: "center"}); } catch (e) {}\n    el.dispatchEvent(new MouseEvent("click", {bubbles: true, cancelable: true}));\n    return true;\n}`,
    },
    {
      key: "hoverThenClick",
      cat: "Locate & Click",
      desc: "hover to reveal then click",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.dispatchEvent(new MouseEvent("mouseover", {bubbles: true}));\n    el.click();\n    return true;\n}`,
    },
    {
      key: "xpathFill",
      cat: "Locate & Click",
      desc: "find by XPath then fill value + events",
      code: `(elements, arg) => {\n    const o = (arg && typeof arg === "object" && !Array.isArray(arg)) ? arg : {};\n    const xp = o.xpath || (Array.isArray(arg) ? arg[0] : arg);\n    const v = o.value ?? (Array.isArray(arg) ? arg[1] : "");\n    if (!xp) return false;\n    const q = document.evaluate(xp, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);\n    const el = q.singleNodeValue;\n    if (!el) return false;\n    el.focus();\n    el.value = v;\n    el.dispatchEvent(new Event("input", {bubbles: true}));\n    el.dispatchEvent(new Event("change", {bubbles: true}));\n    return true;\n}`,
    },
    // ---- Events ----
    {
      key: "fireChange",
      cat: "Events",
      desc: "dispatch change event on element",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.dispatchEvent(new Event("change", {bubbles: true}));\n    return true;\n}`,
    },
    {
      key: "fireInput",
      cat: "Events",
      desc: "dispatch input event on element",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.dispatchEvent(new Event("input", {bubbles: true}));\n    return true;\n}`,
    },
    {
      key: "pressKey",
      cat: "Events",
      desc: "keydown+keyup — arg key name or {key}",
      code: `(elements, arg) => {\n    const el = elements[0] || document.body;\n    const key = (arg && typeof arg === "object") ? arg.key || arg[0] : arg;\n    if (!key) return false;\n    el.dispatchEvent(new KeyboardEvent("keydown", {key: String(key), bubbles: true}));\n    el.dispatchEvent(new KeyboardEvent("keyup", {key: String(key), bubbles: true}));\n    return true;\n}`,
    },
    {
      key: "keyEnter",
      cat: "Events",
      desc: "press Enter on element",
      code: `(elements, arg) => {\n    const el = elements[0] || document.activeElement || document.body;\n    if (!el) return false;\n    el.dispatchEvent(new KeyboardEvent("keydown", {key: "Enter", code: "Enter", keyCode: 13, bubbles: true}));\n    el.dispatchEvent(new KeyboardEvent("keyup", {key: "Enter", code: "Enter", keyCode: 13, bubbles: true}));\n    return true;\n}`,
    },
    {
      key: "keyEscape",
      cat: "Events",
      desc: "press Escape on element",
      code: `(elements, arg) => {\n    const el = elements[0] || document.activeElement || document.body;\n    if (!el) return false;\n    el.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", code: "Escape", keyCode: 27, bubbles: true}));\n    el.dispatchEvent(new KeyboardEvent("keyup", {key: "Escape", code: "Escape", keyCode: 27, bubbles: true}));\n    return true;\n}`,
    },
    {
      key: "blurEl",
      cat: "Events",
      desc: "blur the element",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.blur();\n    return true;\n}`,
    },
    {
      key: "rightClick",
      cat: "Events",
      desc: "right-click via contextmenu event",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.dispatchEvent(new MouseEvent("contextmenu", {bubbles: true, cancelable: true}));\n    return true;\n}`,
    },
    {
      key: "dragBy",
      cat: "Events",
      desc: "drag element by dx,dy — arg {dx, dy}",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const o = (arg && typeof arg === "object") ? arg : {};\n    const dx = o.dx || (Array.isArray(arg) ? arg[0] : 0) || 0;\n    const dy = o.dy || (Array.isArray(arg) ? arg[1] : 0) || 0;\n    const r = el.getBoundingClientRect();\n    const x = r.x + r.width / 2, y = r.y + r.height / 2;\n    el.dispatchEvent(new MouseEvent("mousedown", {bubbles: true, clientX: x, clientY: y}));\n    document.dispatchEvent(new MouseEvent("mousemove", {bubbles: true, clientX: x + dx, clientY: y + dy}));\n    el.dispatchEvent(new MouseEvent("mouseup", {bubbles: true}));\n    return true;\n}`,
    },
    // ---- More useful stuff ----
    {
      key: "getTable",
      cat: "Text & Content",
      desc: "table rows as [[cell]] text matrix",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return [];\n    const rows = el.querySelectorAll("tr");\n    return Array.from(rows).map((tr) => Array.from(tr.querySelectorAll("th, td")).map((c) => (c.innerText || "").trim()));\n}`,
    },
    {
      key: "getOptions",
      cat: "Forms",
      desc: "select options as [{value, text}]",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el || !el.options) return [];\n    return Array.from(el.options).map((o) => ({value: o.value, text: o.text, selected: o.selected}));\n}`,
    },
    {
      key: "setDate",
      cat: "Forms",
      desc: "set date input value + events",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const v = (arg && typeof arg === "object" && !Array.isArray(arg)) ? arg.value ?? arg[0] : (Array.isArray(arg) ? arg[0] : arg);\n    el.focus();\n    el.value = v;\n    el.dispatchEvent(new Event("input", {bubbles: true}));\n    el.dispatchEvent(new Event("change", {bubbles: true}));\n    return el.value;\n}`,
    },
    {
      key: "removeDisabled",
      cat: "Forms",
      desc: "remove disabled + readonly so input accepts typing",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.removeAttribute("disabled");\n    el.disabled = false;\n    el.readOnly = false;\n    el.removeAttribute("readonly");\n    return true;\n}`,
    },
    {
      key: "waitForVisible",
      cat: "State & Geometry",
      desc: "poll for selector visible — needs Execute Async",
      code: `(elements, arg) => {\n    const o = (arg && typeof arg === "object" && !Array.isArray(arg)) ? arg : {};\n    const sel = o.selector || (Array.isArray(arg) ? arg[0] : arg) || "body";\n    const timeout = o.timeout || 5000;\n    return new Promise((resolve) => {\n      const t0 = Date.now();\n      const iv = setInterval(() => {\n        const el = document.querySelector(sel);\n        if (el && el.offsetParent !== null) { clearInterval(iv); resolve(true); }\n        else if (Date.now() - t0 > timeout) { clearInterval(iv); resolve(false); }\n      }, 200);\n    });\n}`,
    },
    // ---- Document ----
    {
      key: "docTitle",
      cat: "Document",
      desc: "document.title string",
      code: `(elements, arg) => {\n    return document.title;\n}`,
    },
    {
      key: "docURL",
      cat: "Document",
      desc: "current page URL",
      code: `(elements, arg) => {\n    return location.href;\n}`,
    },
    {
      key: "docDomain",
      cat: "Document",
      desc: "page hostname",
      code: `(elements, arg) => {\n    return location.hostname;\n}`,
    },
    {
      key: "docReady",
      cat: "Document",
      desc: "loading / interactive / complete",
      code: `(elements, arg) => {\n    return document.readyState;\n}`,
    },
    {
      key: "docCharset",
      cat: "Document",
      desc: "document character set",
      code: `(elements, arg) => {\n    return document.characterSet;\n}`,
    },
    {
      key: "docReferrer",
      cat: "Document",
      desc: "referrer URL or null",
      code: `(elements, arg) => {\n    return document.referrer || null;\n}`,
    },
    {
      key: "docLang",
      cat: "Document",
      desc: "html lang attribute",
      code: `(elements, arg) => {\n    return document.documentElement.lang || null;\n}`,
    },
    {
      key: "docActive",
      cat: "Document",
      desc: "focused element tag + id + text",
      code: `(elements, arg) => {\n    const el = document.activeElement;\n    if (!el) return null;\n    return {tag: el.tagName, id: el.id || null, text: (el.innerText || el.value || "").slice(0, 120)};\n}`,
    },
    {
      key: "docHasFocus",
      cat: "Document",
      desc: "true when the page has focus",
      code: `(elements, arg) => {\n    return document.hasFocus();\n}`,
    },
    {
      key: "docLinks",
      cat: "Document",
      desc: "all link hrefs (first 100)",
      code: `(elements, arg) => {\n    return Array.from(document.querySelectorAll("a[href]")).slice(0, 100).map((a) => a.href);\n}`,
    },
    {
      key: "docImages",
      cat: "Document",
      desc: "all image srcs (first 100)",
      code: `(elements, arg) => {\n    return Array.from(document.querySelectorAll("img[src]")).slice(0, 100).map((img) => img.src);\n}`,
    },
    {
      key: "docCount",
      cat: "Document",
      desc: "total element count on the page",
      code: `(elements, arg) => {\n    return document.getElementsByTagName("*").length;\n}`,
    },
    // ---- Window & Browser ----
    {
      key: "navAgent",
      cat: "Window & Browser",
      desc: "navigator.userAgent string",
      code: `(elements, arg) => {\n    return navigator.userAgent;\n}`,
    },
    {
      key: "navLang",
      cat: "Window & Browser",
      desc: "browser language",
      code: `(elements, arg) => {\n    return navigator.language;\n}`,
    },
    {
      key: "navOnline",
      cat: "Window & Browser",
      desc: "true when the browser is online",
      code: `(elements, arg) => {\n    return navigator.onLine;\n}`,
    },
    {
      key: "deviceRatio",
      cat: "Window & Browser",
      desc: "window.devicePixelRatio",
      code: `(elements, arg) => {\n    return window.devicePixelRatio || 1;\n}`,
    },
    {
      key: "locHash",
      cat: "Window & Browser",
      desc: "URL hash or null",
      code: `(elements, arg) => {\n    return location.hash || null;\n}`,
    },
    {
      key: "locSearch",
      cat: "Window & Browser",
      desc: "URL query string or null",
      code: `(elements, arg) => {\n    return location.search || null;\n}`,
    },
    {
      key: "locOrigin",
      cat: "Window & Browser",
      desc: "URL origin (scheme + host)",
      code: `(elements, arg) => {\n    return location.origin;\n}`,
    },
    // ---- Element ----
    {
      key: "closest",
      cat: "Element",
      desc: "nearest ancestor matching selector",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return null;\n    const sel = (arg && typeof arg === "object") ? arg.selector || arg[0] : arg;\n    if (!sel) return null;\n    const hit = el.closest(sel);\n    return hit ? {tag: hit.tagName, text: (hit.innerText || "").slice(0, 120)} : null;\n}`
    },
    {
      key: "matches",
      cat: "Element",
      desc: "true when element matches selector",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const sel = (arg && typeof arg === "object") ? arg.selector || arg[0] : arg;\n    if (!sel) return false;\n    return el.matches(sel);\n}`
    },
    {
      key: "parentTag",
      cat: "Element",
      desc: "parent element tag name",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el || !el.parentElement) return null;\n    return el.parentElement.tagName;\n}`
    },
    {
      key: "childrenCount",
      cat: "Element",
      desc: "number of child elements",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return 0;\n    return el.children.length;\n}`
    },
    {
      key: "getOuter",
      cat: "Element",
      desc: "outerHTML of the first element",
      code: `(elements, arg) => {\n    const el = elements[0];\n    return el ? el.outerHTML : null;\n}`
    },
    {
      key: "setHTML",
      cat: "Element",
      desc: "set innerHTML from arg",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    const html = (arg && typeof arg === "object" && !Array.isArray(arg)) ? arg.html ?? arg[0] : arg;\n    el.innerHTML = String(html ?? "");\n    return true;\n}`
    },
    {
      key: "removeEl",
      cat: "Element",
      desc: "remove the element from the DOM",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.remove();\n    return true;\n}`
    },
    {
      key: "hideEl",
      cat: "Element",
      desc: "hide element via display:none",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.style.display = "none";\n    return true;\n}`
    },
    {
      key: "showEl",
      cat: "Element",
      desc: "unhide element, verify visible",
      code: `(elements, arg) => {\n    const el = elements[0];\n    if (!el) return false;\n    el.style.display = "";\n    return el.offsetParent !== null;\n}`
    },
    // ---- Args & Data (RF variables) ----
    {
      key: "argEcho",
      cat: "Args & Data",
      desc: "return arg as-is",
      code: `(elements, arg) => {\n    return arg ?? null;\n}`
    },
    {
      key: "argKeys",
      cat: "Args & Data",
      desc: "keys of dict arg, or typeof scalar",
      code: `(elements, arg) => {\n    if (arg != null && typeof arg === "object") return Object.keys(arg);\n    return typeof arg;\n}`
    },
    {
      key: "argJson",
      cat: "Args & Data",
      desc: "arg serialized to JSON text",
      code: `(elements, arg) => {\n    return JSON.stringify(arg ?? null);\n}`
    },
    {
      key: "argType",
      cat: "Args & Data",
      desc: "null / array / typeof arg",
      code: `(elements, arg) => {\n    if (arg == null) return "null";\n    if (Array.isArray(arg)) return "array";\n    return typeof arg;\n}`
    },
    {
      key: "argLen",
      cat: "Args & Data",
      desc: "length of string / list / dict arg",
      code: `(elements, arg) => {\n    if (arg == null) return 0;\n    if (typeof arg === "string" || Array.isArray(arg)) return arg.length;\n    if (typeof arg === "object") return Object.keys(arg).length;\n    return String(arg).length;\n}`
    },
    {
      key: "jsonParse",
      cat: "Args & Data",
      desc: "parse JSON text arg to value",
      code: `(elements, arg) => {\n    if (arg != null && typeof arg === "object") return arg;\n    try { return JSON.parse(String(arg ?? "")); } catch (e) { return null; }\n}`
    },
    {
      key: "numRandom",
      cat: "Args & Data",
      desc: "random float 0 <= n < 1",
      code: `(elements, arg) => {\n    return Math.random();\n}`
    },
    {
      key: "numRandomInt",
      cat: "Args & Data",
      desc: "random int from arg min/max",
      code: `(elements, arg) => {\n    const o = (arg && typeof arg === "object" && !Array.isArray(arg)) ? arg : {};\n    const lo = Number(o.min ?? (Array.isArray(arg) ? arg[0] : 0) ?? 0);\n    const hi = Number(o.max ?? (Array.isArray(arg) ? arg[1] : 100) ?? 100);\n    return Math.floor(Math.random() * (hi - lo + 1)) + lo;\n}`
    },
    {
      key: "dateToday",
      cat: "Args & Data",
      desc: "today as YYYY-MM-DD",
      code: `(elements, arg) => {\n    const d = new Date();\n    const m = String(d.getMonth() + 1).padStart(2, "0");\n    const day = String(d.getDate()).padStart(2, "0");\n    return d.getFullYear() + "-" + m + "-" + day;\n}`
    },
    {
      key: "timeStamp",
      cat: "Args & Data",
      desc: "unix milliseconds",
      code: `(elements, arg) => {\n    return Date.now();\n}`
    },
    // ---- Storage extras ----
    {
      key: "cookieSet",
      cat: "Storage",
      desc: "set cookie from key/value",
      code: `(elements, arg) => {\n    const o = (arg && typeof arg === "object" && !Array.isArray(arg)) ? arg : {};\n    const k = o.key || (Array.isArray(arg) ? arg[0] : null);\n    const v = o.value ?? (Array.isArray(arg) ? arg[1] : "");\n    if (!k) return false;\n    let c = encodeURIComponent(k) + "=" + encodeURIComponent(v) + "; path=/";\n    if (o.days) { const d = new Date(); d.setTime(d.getTime() + Number(o.days) * 86400000); c += "; expires=" + d.toUTCString(); }\n    document.cookie = c;\n    return true;\n}`
    },
    {
      key: "cookieClear",
      cat: "Storage",
      desc: "delete cookie by key",
      code: `(elements, arg) => {\n    const k = (arg && typeof arg === "object") ? arg.key || arg[0] : arg;\n    if (!k) return false;\n    document.cookie = encodeURIComponent(k) + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";\n    return true;\n}`
    },
  ];

  /** Load a snippet into the JS editor, marking it hand-edited. */
  function useJsSnippet(code: string) {
    setJsCode(code);
    setJsCodeTouched(true);
  }

  /** Copy-on-click helper with transient "Copied" feedback on one button. */
  function copyLibText(text: string, id: string) {
    try {
      void navigator.clipboard?.writeText(text);
      setLibCopied(id);
      window.setTimeout(() => setLibCopied(""), 1200);
    } catch { /* clipboard unavailable */ }
  }

  /** Index-style argument token (e.g. `${x}`, `x=default`) -> builder arg. */
  function parseLibArg(tok: string): ArgItem {
    const t = (tok ?? "").trim();
    if (!t) return { kind: "$" as ArgKind, name: "", def: "" };
    if (/^[$@&%]/.test(t)) return parseArgToken(t);
    const eq = t.indexOf("=");
    if (eq !== -1) {
      return { kind: "$" as ArgKind, name: cleanBare(t.slice(0, eq)), def: t.slice(eq + 1).trim() };
    }
    return { kind: "$" as ArgKind, name: cleanBare(t), def: "" };
  }

  // Functions already in the selected Python library (reference + load/copy).
  useEffect(() => {
    if (effImpl !== "python" || newFileMode) {
      if (effImpl !== "python") return;
      setPyLibKws([]);
      return;
    }
    let abs: string | null = null;
    if (isPyTarget) abs = targetFile;
    else if (!isNewPy && pyFile) abs = joinRoot(root, pyFile);
    if (!abs) {
      setPyLibKws([]);
      return;
    }
    let alive = true;
    setPyLibLoading(true);
    api.parseFile(abs)
      .then((p) => {
        if (!alive) return;
        setPyLibKws((p.keywords ?? []).map((k) => ({ name: k.name, args: k.args ?? [], doc: k.doc ?? "", line: k.line ?? 0 })));
      })
      .catch(() => { if (alive) setPyLibKws([]); })
      .finally(() => { if (alive) setPyLibLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effImpl, isPyTarget, targetFile, newFileMode, isNewPy, pyFile, root]);

  /** Fill the form from a library function as a starting point (rename + save). */
  function loadPyLibFunc(k: { name: string; args: string[]; doc: string }) {
    const sargs = (k.args ?? []).map(parseLibArg).filter((a) => a.name);
    const typed = sargs.map((a) => ({ kind: a.kind, name: a.name, def: a.def }));
    const fn = toSnakeCase(k.name);
    const rf = (k.name ?? "").trim() || "New Keyword";
    setName(k.name);
    setDoc(k.doc ?? "");
    setArgs(sargs);
    setReturns([]);
    setPyFunc(fn);
    setPyFuncTouched(false);
    setPyTypes(sargs.map(() => ""));
    setPyReturn("");
    setPyTags("");
    setPyAsync(false);
    setPreviewTab("edited");
    setPyCode(buildPythonFunction({ rfName: rf, funcName: fn, doc: k.doc ?? "", args: typed, method: pyStyle === "class" }));
    setPyCodeTouched(false);
  }

  useEffect(() => {
    if (effImpl === "javascript" && !jsCodeTouched) setJsCode(scaffoldJsCode());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effImpl]);

  const jsBlockPreview = useMemo(
    () =>
      buildJsKeywordBlock({
        name: name.trim() || "New Keyword",
        doc,
        args: args.map((a) => ({ kind: a.kind, name: a.name, def: a.def })),
        returns: returns.map((r) => ({ kind: r.kind, name: r.name })),
        selector: jsSelector.trim() || "body",
        jsCode,
        runMode: jsRunMode,
        timeout: jsTimeout.trim(),
        argMode: jsArgMode,
      }),
    [name, doc, args, returns, jsSelector, jsCode, jsRunMode, jsTimeout, jsArgMode]
  );

  const pyTargetRel = isNewPy
    ? (pyNewName.trim() || `Libraries/Keywords/${pyFunc.trim() || pyFuncDefault || "new_keyword"}.py`)
    : pyFile;

  const pyPreview = useMemo(() => {
    if (!pyCode.trim()) return "";
    // Same-file Python target: the code itself is the preview, no Library
    // import line is added on save.
    if (isPyTarget) return pyCode.trim() + "\n";
    const stmt = `Library     ${pyTargetRel}`;
    return `${pyCode.trim()}\n\n# added to ${targetFile.split("/").slice(-1)} *** Settings *** on save:\n# ${stmt}`;
  }, [pyCode, pyTargetRel, targetFile, isPyTarget]);

  useEffect(() => {
    if (!editName || newFileMode) { setOriginalBlock(""); setOriginalLoading(false); return; }
    const pyTarget = targetFile.toLowerCase().endsWith(".py");
    if (pyTarget) {
      // Same-field editing: load the function source into the shared Python
      // editor (same fields as create) plus name/doc/args from the index.
      setOriginalLoading(true);
      setOriginalBlock("");
      setPreviewTab("edited");
      const rel = toRootRel(targetFile);
      setPyFile(rel);
      setPyCodeTouched(true);
      setPyFuncTouched(true);
      const meta = fileKwMeta.find((k) => k.name.toLowerCase() === editName.toLowerCase())
        ?? kws.filter((k) => (k.source ?? "").replace(/\\/g, "/").endsWith(toRootRel(targetFile).replace(/\\/g, "/")))
          .map((k) => ({ name: k.name, args: k.args ?? [], doc: k.doc ?? "", line: k.line ?? 0 }))
          .find((k) => k.name.toLowerCase() === editName.toLowerCase());
      const lineHint = meta?.line ?? 0;
      if (meta) {
        setName(meta.name);
        setDoc(meta.doc ?? "");
        setArgs((meta.args ?? []).map((a) => parseArgToken(`\${${a}}`)).filter((a) => a.name));
        setReturns([]);
        setRows([]);
        setSelRow(-1);
        clearStepCreator();
        setPyFunc(toSnakeCase(meta.name));
      } else {
        setName(editName);
        setPyFunc(toSnakeCase(editName));
      }
      api.readFile(targetFile).then((content) => {
        const block = extractPyKeywordBlock(content, editName, lineHint);
        setOriginalBlock(block ?? "");
        if (block) {
          setPyCode(block);
          const m = block.match(/def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/);
          if (m && m[1]) setPyFunc(m[1]);
        } else {
          // Fallback to a fresh function scaffold so the editor is never empty.
          const style = detectPyStyle(content);
          const sargs = (meta?.args ?? []).map((a) => ({ kind: "$" as const, name: a, def: "" }));
          setPyCode(buildPythonFunction({
            rfName: meta?.name ?? editName,
            funcName: toSnakeCase(meta?.name ?? editName),
            doc: meta?.doc ?? "",
            args: sargs,
            method: style === "class",
            ...pyScaffoldExtra(),
          }));
        }
      }).catch((e) => setError(String(e))).finally(() => setOriginalLoading(false));
      return;
    }
    setOriginalLoading(true);
    api.getKeywordBlock(targetFile, editName).then((b) => {
      if (!b) { setOriginalBlock(""); return; }
      setOriginalBlock(b);
      const f = parseBlock(b);
      setName(f.name);
      setDoc(f.doc);
      setArgs(f.args);
      setReturns(f.returns);
      setRows(f.rows);
      setSelRow(f.rows.length - 1);
      clearStepCreator();
    }).catch((e) => setError(String(e))).finally(() => setOriginalLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editName, targetFile]);

  function startNew() {
    setEditName("");
    setName("");
    setDoc("");
    setArgs([]);
    setReturns([]);
    setRows([]);
    setSelRow(-1);
    setError("");
    setOriginalBlock("");
    setOriginalLoading(false);
    setPreviewTab("edited");
    setPreviewCopied(false);
    setPyFunc("");
    setPyFuncTouched(false);
    setPyCode("");
    setPyCodeTouched(false);
    setPyReturn("");
    setPyTags("");
    setPyAsync(false);
    setPyScope("");
    setPyTypes([]);
    setJsRunMode("evaluate");
    setJsTimeout("");
    setJsArgMode("list");
    setSavedNote("");
    clearStepCreator();
  }

  /** Robot Framework names are case/space/underscore-insensitive. */
  function normKwName(s: string): string {
    return s.trim().toLowerCase().replace(/[\s_]+/g, "");
  }

  /** Raw `[Arguments]` tokens for a keyword name, searching the workspace
   *  index first, then the current file and Python-library caches.
   *  Returns null when the keyword is unknown (keep manual args). */
  function findKwArgTokens(name: string): string[] | null {
    const want = name.trim();
    if (!want) return null;
    const low = want.toLowerCase();
    const norm = normKwName(want);
    const hit = kws.find((k) => k.name.toLowerCase() === low)
      ?? kws.find((k) => normKwName(k.name) === norm);
    if (hit) return hit.args ?? [];
    const fm = fileKwMeta.find((k) => k.name.toLowerCase() === low)
      ?? fileKwMeta.find((k) => normKwName(k.name) === norm);
    if (fm) return fm.args ?? [];
    const py = pyLibKws.find((k) => k.name.toLowerCase() === low)
      ?? pyLibKws.find((k) => normKwName(k.name) === norm);
    if (py) return py.args ?? [];
    return null;
  }

  /** Load a keyword's args into the step creator. Control / block headers
   *  (IF/FOR/TRY/…) use the free-form header field instead of structured args. */
  function loadCreatorArgsForKeyword(kwName: string, opts?: { force?: boolean }) {
    const trimmed = kwName.trim();
    if (!trimmed) return;
    const up = trimmed.toUpperCase();
    if ([...BLOCK_STARTS, ...BLOCK_MIDS, ...BLOCK_ENDS].includes(up) || RAW_HEADER_KWS.includes(up)) {
      lastAutoKw.current = normKwName(trimmed);
      return;
    }
    const norm = normKwName(trimmed);
    if (!opts?.force && lastAutoKw.current === norm) return;
    const tokens = findKwArgTokens(trimmed);
    if (tokens == null) return;
    lastAutoKw.current = norm;
    if (!tokens.length) {
      setStepArgs([]);
      setStepHeader("");
      return;
    }
    setStepArgs(parseStepArgsString(tokens.join("    ")));
    setStepHeader("");
  }

  function onStepKwChange(v: string) {
    setStepKw(v);
    loadCreatorArgsForKeyword(v);
  }

  /** Assign name input: keep it bare internally, auto-detect `$`/`@`/`&`/`%`
   *  when the user pastes a full `${x}=` token. The `${}` + `=` wrapping
   *  happens on insert via `formatAssign`. */
  function onAssignNameChange(v: string) {
    const sig = v.match(/^\s*([$@&%])/)?.[1] as ArgKind | undefined;
    if (sig) setStepAssignKind(sig);
    setStepAssign(cleanBare(v.replace(/=+\s*$/, "")));
  }

  function pickKwIntoCreator(kw: KwDef) {
    const name = kw.name;
    const up = name.trim().toUpperCase();
    lastAutoKw.current = normKwName(name);
    setStepKw(name);
    if (RAW_HEADER_KWS.includes(up)) {
      setStepHeader("");
      setStepArgs([]);
      setStepAssign("");
      setStepAssignKind("$");
      return;
    }
    if ([...BLOCK_STARTS, ...BLOCK_MIDS, ...BLOCK_ENDS].includes(up)) {
      setStepHeader("");
      // FOR headers carry loop variables; reuse the signature when known.
      if (up === "FOR" && kw.args?.length) {
        setStepArgs(parseStepArgsString(kw.args.join("    ")));
      } else {
        setStepArgs([]);
      }
      return;
    }
    const toks = kw.args ?? [];
    if (toks.length) setStepArgs(parseStepArgsString(toks.join("    ")));
    else setStepArgs([]);
    setStepHeader("");
  }

  function addBlankStep() {
    // Fresh manual step: clear the creator, keep the selection as the
    // insertion anchor (the new step lands right after it).
    clearStepCreator();
  }

  /** Insert a full control skeleton (START..END) after the selection and
   *  select its first line, so the next Add lands *inside* the block. */
  function insertBlock(lines: string[]) {
    if (!lines.length) return;
    const at = selRow >= 0 && selRow < rows.length ? selRow + 1 : rows.length;
    setRows((r) => [...r.slice(0, at), ...lines, ...r.slice(at)]);
    setEditingStep(-1);
    setSelRow(at);
  }

  const allKeywordNames = useMemo(() => {
    const s = new Set<string>(BUILTINS);
    for (const k of kws) s.add(k.name);
    return [...s].sort((a, b) => a.localeCompare(b));
  }, [kws]);

  const stepKwU = stepKw.trim().toUpperCase();
  const isStructKw = useMemo(() => {
    const k = stepKw.trim().toUpperCase();
    return [...BLOCK_STARTS, ...BLOCK_MIDS, ...BLOCK_ENDS].includes(k);
  }, [stepKw]);
  const isRawHeaderKw = RAW_HEADER_KWS.includes(stepKwU);

  const composedStep = useMemo(() => {
    const k = stepKw.trim();
    if (!k) return "";
    if (RAW_HEADER_KWS.includes(k.toUpperCase())) {
      const h = stepHeader.trim();
      return h ? `${k}    ${h}` : k;
    }
    return composeStep(formatAssign(stepAssignKind, stepAssign), stepKw, stepArgs);
  }, [stepAssign, stepAssignKind, stepKw, stepArgs, stepHeader]);
  const creatorActive = editingStep >= 0 || stepKw.trim() !== "" || stepArgs.some((a) => a.value || a.name) || stepAssign.trim() !== "" || stepHeader.trim() !== "";

  function clearStepCreator() {
    setStepAssign("");
    setStepAssignKind("$");
    setStepKw("");
    setStepArgs([]);
    setStepHeader("");
    setEditingStep(-1);
    lastAutoKw.current = "";
  }

  function applyStepCreator() {
    const line = composedStep.trim();
    if (!line) return;
    if (editingStep >= 0) {
      setRows((all) => all.map((x, j) => (j === editingStep ? line : x)));
      setSelRow(editingStep);
    } else {
      // New steps land right after the selected row (inside a block when the
      // selection is a block start or a row within it), else at the end.
      const at = selRow >= 0 && selRow < rows.length ? selRow + 1 : rows.length;
      setRows((r) => [...r.slice(0, at), line, ...r.slice(at)]);
      setSelRow(at);
    }
    clearStepCreator();
  }

  function startEditStep(i: number) {
    const row = rows[i] ?? "";
    const p = parseStepRow(row);
    setStepKw(p.kw);
    lastAutoKw.current = normKwName(p.kw);
    if (RAW_HEADER_KWS.includes(p.kw.trim().toUpperCase())) {
      setStepHeader(headerRest(row));
      setStepArgs([]);
      setStepAssign("");
      setStepAssignKind("$");
    } else {
      const pa = parseAssignToken(p.assign);
      setStepAssign(pa.name);
      setStepAssignKind(pa.kind);
      setStepArgs(p.args);
      setStepHeader("");
    }
    setEditingStep(i);
    setSelRow(i);
  }

  function quickFill(kw: string, args = "") {
    setStepKw(kw);
    lastAutoKw.current = normKwName(kw);
    if (RAW_HEADER_KWS.includes(kw.trim().toUpperCase())) {
      setStepHeader(args);
      setStepArgs([]);
      setStepAssign("");
      setStepAssignKind("$");
    } else {
      setStepArgs(parseStepArgsString(args));
      setStepHeader("");
    }
    if (!stepAssign.trim()) setEditingStep(-1);
  }

  function addStepArg() {
    setStepArgs((a) => [...a, { kind: "lit" as StepValueKind, value: "", named: false, name: "" }]);
  }

  function updateStepArg(i: number, patch: Partial<StepArgItem>) {
    setStepArgs((all) => all.map((a, j) => (j === i ? { ...a, ...patch } : a)));
  }

  function delStepArg(i: number) {
    setStepArgs((all) => all.filter((_, j) => j !== i));
  }

  function moveStepArg(i: number, dir: -1 | 1) {
    setStepArgs((all) => {
      const j = i + dir;
      if (j < 0 || j >= all.length) return all;
      const next = [...all];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function addVar(v: string) {
    // Expression-style block headers take the variable as raw text;
    // structured args take it as a typed value; otherwise append to the
    // selected step row (legacy behaviour).
    if (creatorActive) {
      if (RAW_HEADER_KWS.includes(stepKw.trim().toUpperCase())) {
        setStepHeader((h) => (h ? `${h} ${v}` : v));
        return;
      }
      const t = v.trim();
      const eq = t.indexOf("=");
      const token = eq === -1 ? t : t.slice(eq + 1).trim() || t;
      const p = parseStepValue(token);
      setStepArgs((s) => [...s, { kind: p.kind, value: p.value, named: false, name: "" }]);
      return;
    }
    setRows((r) => {
      if (!r.length) return [v];
      const i = selRow >= 0 && selRow < r.length ? selRow : r.length - 1;
      const next = [...r];
      next[i] = `${next[i]} ${v}`;
      return next;
    });
  }

  async function setDefaultVar(key: string, value: string) {
    try {
      const cfg = await api.readProjectConfig(root);
      const setName = cfg.easyrf.run.env;
      const set = cfg.easyrf.variable_sets.find((x) => x.name === setName) ?? cfg.easyrf.variable_sets[0];
      if (!set && !(cfg.easyrf.envs?.length)) {
        setSavedNote(t("note.noVarSet"));
        return;
      }
      const target = set?.name ?? cfg.easyrf.run.env;
      const entry = `${key}:${value}`;
      const next = {
        ...cfg.easyrf,
        variable_sets: cfg.easyrf.variable_sets.map((x) =>
          x.name === target ? { ...x, vars: [...x.vars.filter((v) => v.split(":")[0].trim() !== key), entry] } : x
        ),
        envs: (cfg.easyrf.envs ?? []).map((x) =>
          x.name === target ? { ...x, vars: [...x.vars.filter((v) => v.split(":")[0].trim() !== key), entry] } : x
        ),
      };
      await api.writeEasyrfConfig(root, next);
      onConfigSaved(await api.readProjectConfig(root));
      setSavedNote(t("note.varDefault", { k: key, v: value, s: target }));
    } catch (e: any) {
      setError(String(e));
    }
  }

  async function addNewVariable(name: string, value: string, targetRel: string) {
    const abs = joinRoot(root, targetRel);
    await api.addVariable(abs, name, value);
    onReloadIndex();
    setSavedNote(t("note.varAdded", { n: name + (value ? ` = ${value}` : ""), t: targetRel }));
    return t("note.varAdded", { n: name, t: targetRel });
  }

  function moveRow(i: number, dir: -1 | 1) {
    setRows((r) => {
      const j = i + dir;
      if (j < 0 || j >= r.length) return r;
      const next = [...r];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setSelRow(i + dir);
    if (editingStep === i) setEditingStep(i + dir);
    else if (editingStep === i + dir) setEditingStep(i);
  }

  /** Delete a step row, keeping selection + creator in sync. */
  function removeRowAt(r: number) {
    setRows((all) => all.filter((_, j) => j !== r));
    if (selRow === r) setSelRow(-1);
    else if (selRow > r) setSelRow(selRow - 1);
    if (editingStep === r) clearStepCreator();
    else if (editingStep > r) setEditingStep(editingStep - 1);
  }

  function addArg() {
    setArgs((a) => [...a, { kind: "$" as ArgKind, name: "", def: "" }]);
  }

  function updateArg(i: number, patch: Partial<ArgItem>) {
    setArgs((all) => all.map((a, j) => (j === i ? { ...a, ...patch } : a)));
  }

  function delArg(i: number) {
    setArgs((all) => all.filter((_, j) => j !== i));
  }

  function moveArg(i: number, dir: -1 | 1) {
    setArgs((all) => {
      const j = i + dir;
      if (j < 0 || j >= all.length) return all;
      const next = [...all];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function addRet() {
    setReturns((r) => [...r, { kind: "$" as ArgKind, name: "" }]);
  }

  function updateRet(i: number, patch: Partial<RetItem>) {
    setReturns((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  function delRet(i: number) {
    setReturns((all) => all.filter((_, j) => j !== i));
  }

  function moveRet(i: number, dir: -1 | 1) {
    setReturns((all) => {
      const j = i + dir;
      if (j < 0 || j >= all.length) return all;
      const next = [...all];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  const argStr = useMemo(() => argsToString(args), [args]);
  const retStr = useMemo(() => retsToString(returns), [returns]);
  const displayName = name.trim() || editName.trim();
  const preview = useMemo(() => localPreview(layer, displayName, doc, args, rows, returns), [layer, displayName, doc, args, rows, returns]);
  const depths = useMemo(() => blockDepths(rows), [rows]);
  const blockIssues = useMemo(() => validateBlocks(rows), [rows]);
  const issueByRow = useMemo(() => {
    const m = new Map<number, BlockIssue[]>();
    for (const it of blockIssues) {
      const l = m.get(it.row) ?? [];
      l.push(it);
      m.set(it.row, l);
    }
    return m;
  }, [blockIssues]);

  /** Contextual hint for the keyword currently in the creator. */
  const structHint = useMemo(() => {
    const kw = stepKw.trim().toUpperCase();
    if (kw === "IF" || kw === "ELSE IF" || kw === "WHILE") return t("kw.hintCondition");
    if (kw === "FOR") return t("kw.hintFor");
    if (kw === "TRY" || kw === "END" || kw === "ELSE" || kw === "EXCEPT" || kw === "FINALLY") return t("kw.hintNoArgs");
    return "";
  }, [stepKw, t]);

  function blockMsg(it: BlockIssue): string {
    const n = it.row + 1;
    switch (it.code) {
      case "strayEnd": return t("kw.errStrayEnd", { n });
      case "midNoBlock": return t("kw.errMidNoBlock", { n, kw: it.kw });
      case "midNeedsIf": return t("kw.errMidNeedsIf", { n, kw: it.kw });
      case "midNeedsTry": return t("kw.errMidNeedsTry", { n, kw: it.kw });
      case "unclosed": return t("kw.errUnclosed", { n, kw: it.kw });
      case "noArgs": return t("kw.errNoArgs", { n, kw: it.kw });
    }
  }

  const activeBlock = useMemo(
    () => enclosingBlock(rows, editingStep >= 0 ? editingStep : selRow),
    [rows, editingStep, selRow]
  );

  /** Rewrite one structure row's trailing expression, preserving keyword case. */
  function updateBlockRow(idx: number, rest: string) {
    setRows((all) => all.map((x, j) => {
      if (j !== idx) return x;
      const p = parseStepRow(x);
      const kw = p.kw || kwOfRow(x);
      const assign = p.assign ? `${p.assign}    ` : "";
      const h = rest.trim();
      return h ? `${assign}${kw}    ${h}` : `${assign}${kw}`;
    }));
    if (editingStep === idx) setStepHeader(rest);
  }

  /** Insert a structure line (ELSE IF / ELSE / EXCEPT / FINALLY / END) at the
   *  end of `block` — just before its END, or appended when still open. */
  function insertStructRowAt(block: BlockMap, kind: string, rest = "") {
    const line = rest ? `${kind}    ${rest}` : kind;
    const at = block.end ?? rows.length;
    setRows((r) => [...r.slice(0, at), line, ...r.slice(at)]);
    setSelRow(at);
    setEditingStep(-1);
  }

  function removeMidRow(block: BlockMap, idx: number) {
    void block;
    removeRowAt(idx);
  }

  function toggleElse(block: BlockMap) {
    const m = block.mids.find((x) => x.kw === "ELSE");
    if (m) removeMidRow(block, m.idx);
    else insertStructRowAt(block, "ELSE");
  }

  function toggleFinally(block: BlockMap) {
    const m = block.mids.find((x) => x.kw === "FINALLY");
    if (m) removeMidRow(block, m.idx);
    else insertStructRowAt(block, "FINALLY");
  }

  function toggleTryElse(block: BlockMap) {
    const m = block.mids.find((x) => x.kw === "ELSE");
    if (m) removeMidRow(block, m.idx);
    else insertStructRowAt(block, "ELSE");
  }

  async function resolveTarget(): Promise<string> {
    let target = targetFile;
    if (newFileMode) {
      const base0 = sanitizeFileName(newName);
      if (!base0) throw new Error(t("err.newFileRequired"));
      const base = base0.toLowerCase().endsWith(".resource") ? base0 : `${base0}.resource`;
      target = `${(newDir || root).replace(/\/$/, "")}/${base}`;
      try {
        await api.createFile(target, template);
      } catch (e: any) {
        if (!String(e).includes("already exists")) throw e;
      }
    }
    if (!target) throw new Error("No target file.");
    return target;
  }

  /** Python-backed keyword: scaffold/append a @keyword function, import it. */
  async function savePython(): Promise<void> {
    const target = await resolveTarget();
    const rfName = name.trim();
    const funcName = pyFunc.trim() || toSnakeCase(rfName);
    if (!isPyIdentifier(funcName)) throw new Error(t("kw.errPyFunc"));
    const argErr = validatePyArgs(args.map((a) => ({ kind: a.kind, name: a.name, def: a.def })));
    if (argErr === "bad-name") throw new Error(t("kw.errPyArgName"));
    if (argErr === "bad-default") throw new Error(t("kw.errPyArgDefault"));
    if (argErr === "bad-order") throw new Error(t("kw.errPyArgOrder"));
    let rel = isNewPy ? pyNewName.trim() || `Libraries/Keywords/${funcName}.py` : pyFile;
    if (!rel.toLowerCase().endsWith(".py")) rel = `${rel}.py`;
    rel = rel.replace(/^\/+/, "");
    const abs = joinRoot(root, rel);
    const norm = (p: string): string => p.replace(/\\/g, "/").replace(/\/$/, "");
    // Same-file .py target (create or edit inside the library itself):
    // replace the existing function when editing, else append. No Library
    // import is added because the keyword lives in the target already.
    if (norm(abs) === norm(target)) {
      const cur = await api.readFile(target).catch(() => "");
      const codeTouched = pyCodeTouched && pyCode.trim().length > 0;
      const style = detectPyStyle(cur);
      const newBlock = (codeTouched
        ? pyCode.trim() + "\n"
        : buildPythonFunction({
            rfName,
            funcName,
            doc,
            args: pyTypedArgs(),
            method: style === "class",
            ...pyScaffoldExtra(),
          }));
      if (isPyEdit && editName) {
        const oldBlock = originalBlock || extractPyKeywordBlock(cur, editName) || "";
        if (oldBlock && cur.includes(oldBlock)) {
          await api.writeFile(target, cur.replace(oldBlock, newBlock.trim()));
          setSavedNote(t("note.kwSavedClean"));
          onReloadIndex();
          onSaved(target);
          return;
        }
        // Renamed or block not located: fall through to duplicate check + append.
        if (pyFuncExists(cur, funcName, rfName)) throw new Error(`"${funcName}" ${t("kw.errPyExists")} ${rel}`);
        await api.writeFile(target, appendPythonFunction(ensureDecoImport(cur), newBlock, style));
      } else {
        if (pyFuncExists(cur, funcName, rfName)) throw new Error(`"${funcName}" ${t("kw.errPyExists")} ${rel}`);
        await api.writeFile(target, appendPythonFunction(ensureDecoImport(cur), newBlock, style));
      }
      setSavedNote(t("note.kwSavedClean"));
      onReloadIndex();
      onSaved(target);
      return;
    }
    const codeTouched = pyCodeTouched && pyCode.trim().length > 0;
    if (isNewPy) {
      const stem = rel.split("/").pop()!.replace(/\.py$/i, "");
      const fresh =
        codeTouched && pyCode.includes(`def ${funcName}`)
          ? pyCode.trim() + "\n"
          : buildNewPyModule({
              className: toPascalCase(stem),
              rfName,
              funcName,
              doc,
              args: pyTypedArgs(),
              scope: pyScope || undefined,
              ...pyScaffoldExtra(),
            });
      const [exists] = await api.pathsExist([abs]).catch(() => [false] as boolean[]);
      if (exists) {
        const cur = await api.readFile(abs);
        if (pyFuncExists(cur, funcName, rfName)) throw new Error(`"${funcName}" ${t("kw.errPyExists")} ${rel}`);
        const style = detectPyStyle(cur);
        const block = codeTouched
          ? pyCode.trim() + "\n"
          : buildPythonFunction({
              rfName,
              funcName,
              doc,
              args: pyTypedArgs(),
              method: style === "class",
              ...pyScaffoldExtra(),
            });
        await api.writeFile(abs, appendPythonFunction(ensureDecoImport(cur), block, style));
      } else {
        await api.createFile(abs, null, ensureDecoImport(fresh.trim()) + "\n");
      }
    } else {
      const cur = await api.readFile(abs);
      if (pyFuncExists(cur, funcName, rfName)) throw new Error(`"${funcName}" ${t("kw.errPyExists")} ${rel}`);
      const style = detectPyStyle(cur);
      const block = codeTouched
        ? pyCode.trim() + "\n"
        : buildPythonFunction({
            rfName,
            funcName,
            doc,
            args: pyTypedArgs(),
            method: style === "class",
            ...pyScaffoldExtra(),
          });
      await api.writeFile(abs, appendPythonFunction(ensureDecoImport(cur), block, style));
    }
    const applied = await api.applyImportStatements(target, [`Library     ${rel}`]);
    setSavedNote(applied.length ? t("note.kwSaved", { n: applied.length, l: applied.join(", ") }) : t("note.kwSavedClean"));
    onReloadIndex();
    onSaved(abs);
  }

  /** JavaScript-backed keyword: RF wrapper around a script execution call. */
  async function saveJs(): Promise<void> {
    const target = await resolveTarget();
    const sel = jsSelector.trim();
    if (!sel) throw new Error(t("kw.errJsSelector"));
    if (!jsCode.trim()) throw new Error(t("kw.errCodeEmpty"));
    const block = buildJsKeywordBlock({
      name: name.trim(),
      doc,
      args: args.map((a) => ({ kind: a.kind, name: a.name, def: a.def })),
      returns: returns.map((r) => ({ kind: r.kind, name: r.name })),
      selector: sel,
      jsCode,
      runMode: jsRunMode,
      timeout: jsTimeout.trim(),
      argMode: jsArgMode,
    });
    await api.upsertKeywordInFile(target, null, block);
    const stmts = await api.importsForBody(root, target, `${block}\n${argStr}`);
    let applied: string[] = [];
    if (stmts.length) applied = await api.applyImportStatements(target, stmts);
    setSavedNote(applied.length ? t("note.kwSaved", { n: applied.length, l: applied.join(", ") }) : t("note.kwSavedClean"));
    onReloadIndex();
    onSaved(target);
  }

  async function save() {
    if (!name.trim()) {
      setError(t("err.nameRequired"));
      return;
    }
    // Guard: a Python file has no *** Keywords *** section — writing a Robot
    // or JavaScript block into it would corrupt the library.
    const saveTarget = newFileMode ? newAbs : targetFile;
    if (!newFileMode && saveTarget.toLowerCase().endsWith(".py") && editName && effImpl !== "python") {
      setError(t("kw.errPyEdit"));
      return;
    }
    if (!newFileMode && saveTarget.toLowerCase().endsWith(".py") && !editName && effImpl !== "python") {
      setError(t("kw.errPyEdit"));
      return;
    }
    setBusy(true);
    setError("");
    setSavedNote("");
    try {
      if (effImpl === "python") {
        await savePython();
        return;
      }
      if (effImpl === "javascript") {
        await saveJs();
        return;
      }
      const target = await resolveTarget();
      const steps = rows.map((r) => ({ keyword: r, args: "" }));
      const block = await api.keywordBlock(layerOf(target), name.trim(), doc, argStr, steps, retStr);
      await api.upsertKeywordInFile(target, editName || null, block);
      const stmts = await api.importsForBody(root, target, `${block}\n${argStr}`);
      let applied: string[] = [];
      if (stmts.length) applied = await api.applyImportStatements(target, stmts);
      setSavedNote(applied.length ? t("note.kwSaved", { n: applied.length, l: applied.join(", ") }) : t("note.kwSavedClean"));
      onSaved(target);
    } catch (e: any) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  const headerDisp = dispTarget(newFileMode ? newAbs : targetFile);
  const targetDisp = dispTarget(targetFile);

  return (
    <div className="modal-back">
      <div className="modal kwbuilder-modal">
        <div className="kwbuilder-head">
          <span className="kwb-ttl-ic"><FileText size={17} /></span>
          <div style={{ minWidth: 0 }}>
            <h3>{t("kw.title")} <span className={`kwb-layer${editName ? " hot" : ""}`}>{layer}</span></h3>
            <div className="kwb-head-sub">{t("kw.sub")}</div>
          </div>
          <span className="kwb-filepill" dir="ltr" title={headerDisp.full}>
            {headerDisp.outside ? `⚠ ${t("kw.outsideProject")} · ` : null}{headerDisp.text}
          </span>
          <span className="spacer" />
          <button className="kwbuilder-close" onClick={onClose} title={t("common.close")}><X size={15} /></button>
        </div>

        <div className="kwbuilder-grid">
          {/* ---- left: definition ---- */}
          <div className="kwbuilder-col left">
            <div className="kwbuilder-section">
              <h4>{t("kw.details")}<span className="spacer" />
                <label style={{ fontSize: 11, fontWeight: 400 }}><input type="checkbox" checked={newFileMode} onChange={(e) => setNewFileMode(e.target.checked)} /> {t("kw.newFile")}</label>
              </h4>
              {newFileMode ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <DirPicker root={root} tree={treeData} selected={newDir || root} onSelect={setNewDir} />
                  <div className="kwb-js-grid" style={{ gridTemplateColumns: "1fr auto" }}>
                    <div className="kwb-field"><span className="kwb-label">{t("kw.newName")}</span>
                      <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t("kw.newNamePh")}
                        dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                    </div>
                    <div className="kwb-field"><span className="kwb-label">Template</span>
                      <select value={template} onChange={(e) => setTemplate(e.target.value)} title={t("tip.fileTemplate")}>
                        {["page", "module", "calls", "actions", "db-command", "db-action", "locators", "constants", "test", "blank"].map((x) => <option key={x}>{x}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="kwb-target-card" title={targetDisp.full}>
                    <span className="kwb-target-ic"><FileText size={14} /></span>
                    <div className="kwb-target-tx">
                      <div className="kwb-target-top">{t("kw.target")} · {rootName} {targetDisp.outside && <span className="kwb-outside">⚠ {t("kw.outsideProject")}</span>}</div>
                      <div className="kwb-target-path" dir="ltr">{targetDisp.text}</div>
                    </div>
                  </div>
                  <div className="kwb-picker-row">
                    <span className="kwb-label">{t("common.editExisting")}</span>
                    <select value={editName} onChange={(e) => { e.target.value ? setEditName(e.target.value) : startNew(); }} title={t("common.editExisting")}>
                      <option value="">{t("kw.newKw")}</option>
                      {fileKws.map((k) => <option key={k} value={k}>✎ {k}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div className="kwb-field">
                <span className="kwb-label">{t("kw.name")}</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("kw.namePh")} style={{ width: "100%" }} />
              </div>
              <div className="kwb-field">
                <span className="kwb-label">{t("kw.doc")}</span>
                <textarea value={doc} onChange={(e) => setDoc(e.target.value)} placeholder={t("kw.docPh")} style={{ width: "100%", minHeight: 64 }} />
              </div>
              <div style={{ marginTop: 2 }}>
                <div className="kwb-label" style={{ marginBottom: 5 }}>{t("kw.impl")}</div>
                <div className="kwb-impl-seg">
                  {(["robot", "python", "javascript"] as const).map((m) => {
                    const locked = !!editName || isPyTarget;
                    const selected = effImpl === m;
                    return (
                      <button key={m} className={selected ? "primary" : ""} onClick={() => { if (!locked) setImpl(m); }} disabled={locked}
                        title={locked ? (isPyTarget ? t("kw.pyTargetLocked") : t("kw.implLocked")) : t(m === "robot" ? "kw.implRobot" : m === "python" ? "kw.implPython" : "kw.implJs")}>
                        {m === "robot" ? <Bot size={14} /> : m === "python" ? <FileCode2 size={14} /> : <Braces size={14} />}
                        {t(m === "robot" ? "kw.implRobot" : m === "python" ? "kw.implPython" : "kw.implJs")}
                      </button>
                    );
                  })}
                </div>
                <div className="kwb-impl-hint" style={{ marginTop: 5 }}>
                  {isPyTarget ? t("kw.pyTargetLocked") : editName ? t("kw.implLocked") : t("kw.implHint")}
                </div>
              </div>
            </div>

            <div className="kwbuilder-section">
              <h4>{t("kw.args")} <span className="count">({args.length})</span><span className="spacer" />
                <button className="btn-sm" onClick={addArg} title={t("kw.addArg")}>+ {t("kw.addArg")}</button>
              </h4>
              {args.map((a, i) => (
                <div key={i} className="row kwb-arg-row" style={{ marginBottom: 2 }}>
                  <select value={a.kind} onChange={(e) => updateArg(i, { kind: e.target.value as ArgKind })} title={t("kw.type")}
                    style={{ fontFamily: "var(--mono)", fontSize: 12 }}>
                    <option value="$">$ scalar</option>
                    <option value="@">@ list</option>
                    <option value="&">& dict</option>
                    <option value="%">% env</option>
                  </select>
                  <input value={a.name} onChange={(e) => updateArg(i, { name: cleanBare(e.target.value) })}
                    placeholder="alert_title" dir="ltr"
                    style={{ flex: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                  <span className="muted">=</span>
                  <input value={a.def} onChange={(e) => updateArg(i, { def: e.target.value.trim() })}
                    placeholder={t("kw.default")} dir="ltr"
                    style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                  <button title={t("common.moveUp")} onClick={() => moveArg(i, -1)}>↑</button>
                  <button title={t("common.moveDown")} onClick={() => moveArg(i, 1)}>↓</button>
                  <button title={t("common.delete")} onClick={() => delArg(i)}>✕</button>
                </div>
              ))}
              {!args.length && <div className="kwb-empty">—</div>}
            </div>

            <div className="kwbuilder-section">
              <h4>{t("kw.return")} <span className="count">({returns.length})</span><span className="spacer" />
                <button className="btn-sm" onClick={addRet} title={t("kw.addReturn")}>+ {t("kw.addReturn")}</button>
              </h4>
              {returns.map((r, i) => (
                <div key={i} className="row kwb-arg-row" style={{ marginBottom: 2 }}>
                  <select value={r.kind} onChange={(e) => updateRet(i, { kind: e.target.value as ArgKind })} title={t("kw.type")}
                    style={{ fontFamily: "var(--mono)", fontSize: 12 }}>
                    <option value="$">$ scalar</option>
                    <option value="@">@ list</option>
                    <option value="&">& dict</option>
                    <option value="%">% env</option>
                  </select>
                  <input value={r.name} onChange={(e) => updateRet(i, { name: cleanBare(e.target.value) })}
                    placeholder="result" dir="ltr"
                    style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                  <button title={t("common.moveUp")} onClick={() => moveRet(i, -1)}>↑</button>
                  <button title={t("common.moveDown")} onClick={() => moveRet(i, 1)}>↓</button>
                  <button title={t("common.delete")} onClick={() => delRet(i)}>✕</button>
                </div>
              ))}
              {!returns.length && <div className="kwb-empty">—</div>}
            </div>
          </div>

          {/* ---- middle: step creator + steps + preview ---- */}
          <div className="kwbuilder-col mid">
            {effImpl === "robot" ? (<>
            <div className="kwbuilder-section step-creator">
              <h4><Bot size={13} /> {t("kw.creator")} {editingStep >= 0 && <span className="count">· #{editingStep + 1}</span>}<span className="spacer" />
                {editingStep >= 0 && <button className="btn-sm" onClick={clearStepCreator}>{t("kw.clearStep")}</button>}
              </h4>
              <div className="kwb-hint-callout">{t("kw.creatorHint")}</div>
              <div className="row">
                {!isStructKw && (
                  <label style={{ fontSize: 12, flex: 1 }}>{t("kw.assignLabel")}
                    <div className="row" style={{ marginTop: 4, gap: 4 }}>
                      <select value={stepAssignKind} onChange={(e) => setStepAssignKind(e.target.value as ArgKind)} title={t("kw.type")}
                        style={{ fontFamily: "var(--mono)", fontSize: 12 }}>
                        <option value="$">$ scalar</option>
                        <option value="@">@ list</option>
                        <option value="&">& dict</option>
                        <option value="%">% env</option>
                      </select>
                      <input value={stepAssign} onChange={(e) => onAssignNameChange(e.target.value)} placeholder={t("kw.assignPh")} dir="ltr"
                        onKeyDown={(e) => { if (e.key === "Enter") applyStepCreator(); }}
                        style={{ flex: 1, minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }} />
                    </div>
                  </label>
                )}
                <label style={{ fontSize: 12, flex: 2 }}>{t("kw.kwLabel")}
                  <input value={stepKw} onChange={(e) => onStepKwChange(e.target.value)} placeholder={t("kw.kwPh")} dir="ltr" list="kwbuilder-kw-names"
                    style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }} />
                  <datalist id="kwbuilder-kw-names">
                    {allKeywordNames.map((n) => <option key={n} value={n} />)}
                  </datalist>
                </label>
              </div>
              {activeBlock && (
                <div className="block-panel">
                  <div className="row">
                    <span className="step-badge ctrl">{activeBlock.kind}</span>
                    <span style={{ fontSize: 12 }}>{t("kw.block")} · {t("kw.blockRows", { a: activeBlock.start + 1, b: (activeBlock.end ?? rows.length - 1) + 1 })}</span>
                    <span className="spacer" style={{ flex: 1 }} />
                    {activeBlock.end == null && <button onClick={() => insertBlock(["END"])} title={t("kw.closeBlock")}>{t("kw.closeBlock")}</button>}
                  </div>
                  {(activeBlock.kind === "IF" || activeBlock.kind === "TRY") && (
                    <>
                      {[{ idx: activeBlock.start, kw: activeBlock.kind }, ...activeBlock.mids.filter((m) => m.kw === "ELSE IF" || m.kw === "EXCEPT")].map((s) => (
                        <div key={s.idx} className="block-branch">
                          <span className="step-badge ctrl">{s.kw}</span>
                          <input value={headerRest(rows[s.idx] ?? "")} onChange={(e) => updateBlockRow(s.idx, e.target.value)}
                            placeholder={s.kw === "EXCEPT" ? t("kw.headerPhExcept") : t("kw.headerPh")} dir="ltr"
                            onFocus={() => setSelRow(s.idx)} />
                          <button className="icon-btn" title={t("kw.editStep")} onClick={() => startEditStep(s.idx)}>✎</button>
                        </div>
                      ))}
                      <div className="row wrap">
                        {activeBlock.kind === "IF" && <button onClick={() => insertStructRowAt(activeBlock!, "ELSE IF", "${condition}")}>{t("kw.addElseIf")}</button>}
                        {activeBlock.kind === "TRY" && <button onClick={() => insertStructRowAt(activeBlock!, "EXCEPT")}>{t("kw.addExcept")}</button>}
                        {activeBlock.mids.some((m) => m.kw === "ELSE")
                          ? <button onClick={() => toggleElse(activeBlock!)}>{t("kw.removeElse")}</button>
                          : <button onClick={() => toggleElse(activeBlock!)}>{t("kw.addElse")}</button>}
                        {activeBlock.kind === "TRY" && (activeBlock.mids.some((m) => m.kw === "FINALLY")
                          ? <button onClick={() => toggleFinally(activeBlock!)}>{t("kw.removeFinally")}</button>
                          : <button onClick={() => toggleFinally(activeBlock!)}>{t("kw.addFinally")}</button>)}
                      </div>
                    </>
                  )}
                  {(activeBlock.kind === "FOR" || activeBlock.kind === "WHILE" || activeBlock.kind === "GROUP") && (
                    <div className="block-branch">
                      <span className="step-badge ctrl">{activeBlock.kind}</span>
                      <input value={headerRest(rows[activeBlock.start] ?? "")} onChange={(e) => updateBlockRow(activeBlock!.start, e.target.value)}
                        placeholder={t("kw.headerPh")} dir="ltr"
                        onFocus={() => setSelRow(activeBlock!.start)} />
                      <button className="icon-btn" title={t("kw.editStep")} onClick={() => startEditStep(activeBlock!.start)}>✎</button>
                    </div>
                  )}
                </div>
              )}
              {isRawHeaderKw ? (
                <label style={{ fontSize: 12 }}>{t("kw.header")}
                  <input value={stepHeader} onChange={(e) => setStepHeader(e.target.value)} placeholder={t("kw.headerPh")} dir="ltr"
                    onKeyDown={(e) => { if (e.key === "Enter") applyStepCreator(); }}
                    style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }} />
                </label>
              ) : (stepKwU === "FOR" || !isStructKw) && (
                <>
                  <div className="row" style={{ marginTop: 2, marginBottom: 2 }}>
                    <span style={{ fontSize: 12 }}>{t("kw.stepArgs")} ({stepArgs.length})</span><span className="spacer" style={{ flex: 1 }} />
                    <button onClick={addStepArg} title={t("kw.addArg")}>{t("kw.addArg")}</button>
                  </div>
                  {stepArgs.map((a, i) => (
                    <div key={i} className="row" style={{ marginBottom: 2 }}>
                      {a.named ? (
                        <>
                          <input value={a.name} onChange={(e) => updateStepArg(i, { name: cleanBare(e.target.value) })}
                            placeholder="alert_title" dir="ltr" title="name"
                            style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                          <span className="muted">=</span>
                        </>
                      ) : (
                        <button title="name=" onClick={() => updateStepArg(i, { named: true })}
                          style={{ fontFamily: "var(--mono)", fontSize: 11, flex: "none" }}>name=</button>
                      )}
                      <select value={a.kind} onChange={(e) => updateStepArg(i, { kind: e.target.value as StepValueKind })} title={t("kw.type")}
                        style={{ fontFamily: "var(--mono)", fontSize: 12 }}>
                        <option value="$">$ scalar</option>
                        <option value="@">@ list</option>
                        <option value="&">& dict</option>
                        <option value="%">% env</option>
                        <option value="lit">= literal</option>
                      </select>
                      <input value={a.value}
                        onChange={(e) => updateStepArg(i, a.kind === "lit" ? { value: e.target.value } : { value: cleanBare(e.target.value) })}
                        placeholder={a.kind === "lit" ? t("kw.stepArgsPh") : "alert_title"} dir="ltr"
                        onKeyDown={(e) => { if (e.key === "Enter") applyStepCreator(); }}
                        style={{ flex: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                      {a.named && (
                        <button title="positional" onClick={() => updateStepArg(i, { named: false, name: "" })}
                          style={{ fontSize: 11, flex: "none" }}>⇤</button>
                      )}
                      <button title={t("common.moveUp")} onClick={() => moveStepArg(i, -1)}>↑</button>
                      <button title={t("common.moveDown")} onClick={() => moveStepArg(i, 1)}>↓</button>
                      <button title={t("common.delete")} onClick={() => delStepArg(i)}>✕</button>
                    </div>
                  ))}
                  {!stepArgs.length && <div className="muted" style={{ fontSize: 11 }}>—</div>}
                </>
              )}
              {composedStep.trim() && <div className="step-composed" dir="ltr" title={composedStep}>{t("kw.composed")} {composedStep}</div>}
              {structHint && <div className="muted" style={{ fontSize: 11 }}>{structHint}</div>}
              <div className="row wrap">
                <button className="primary" onClick={applyStepCreator} disabled={!composedStep.trim()}>
                  {editingStep >= 0 ? t("kw.updateStep") : t("kw.addStepBtn")}
                </button>
                <button onClick={addBlankStep} title={t("kw.addStep")}>{t("kw.addStep")}</button>
                {editingStep >= 0 && <button onClick={clearStepCreator}>{t("kw.clearStep")}</button>}
              </div>
              <div className="muted" style={{ fontSize: 11 }}>{t("kw.snippets")}</div>
              <div className="row wrap">
                <button onClick={() => quickFill("Log", "message")}>Log</button>
                <button onClick={() => quickFill("Sleep", "1s")}>Sleep</button>
                <button onClick={() => quickFill("IF", "${condition}")}>IF</button>
                <button onClick={() => quickFill("ELSE IF", "${condition}")}>ELSE IF</button>
                <button onClick={() => quickFill("ELSE")}>ELSE</button>
                <button onClick={() => quickFill("FOR", "${item}    IN    @{items}")}>FOR</button>
                <button onClick={() => quickFill("WHILE", "${condition}")}>WHILE</button>
                <button onClick={() => quickFill("TRY")}>TRY</button>
                <button onClick={() => quickFill("EXCEPT")}>EXCEPT</button>
                <button onClick={() => quickFill("FINALLY")}>FINALLY</button>
                <button onClick={() => quickFill("END")}>END</button>
              </div>
              <div className="muted" style={{ fontSize: 11 }}>{t("kw.blocks")}</div>
              <div className="muted hint" style={{ fontSize: 11 }}>{t("kw.blockHint")}</div>
              <div className="row wrap">
                <button onClick={() => insertBlock(["IF    ${condition}", "ELSE", "END"])}>IF…END</button>
                <button onClick={() => insertBlock(["FOR    ${item}    IN    @{items}", "END"])}>FOR…END</button>
                <button onClick={() => insertBlock(["WHILE    ${condition}", "END"])}>WHILE…END</button>
                <button onClick={() => insertBlock(["TRY", "EXCEPT", "FINALLY", "END"])}>TRY…END</button>
              </div>
            </div>

            <div className="kwbuilder-section">
              <h4>{t("kw.steps", { n: rows.length })}<span className="spacer" /><span className="count">{rows.length}</span></h4>
              {!!blockIssues.length && (
                <div className="kwb-hint-callout" style={{ color: "var(--yellow)", borderColor: "var(--yellow)" }}>
                  {blockIssues.map((it, k) => <span key={k}>⚠ {blockMsg(it)}<br /></span>)}
                </div>
              )}
              <div className="step-list">
                {rows.map((r, i) => {
                  const p = parseStepRow(r);
                  const ctrl = isControlKw(p.kw);
                  const argStr = formatStepArgs(p.args);
                  const d = depths[i] ?? 0;
                  const issues = issueByRow.get(i);
                  return (
                    <div key={i} className={`step-row${selRow === i ? " selected" : ""}`}
                      style={{ marginInlineStart: d * 18 }}
                      onClick={() => setSelRow(i)} title={issues ? `${r}\n${issues.map(blockMsg).join("\n")}` : r}>
                      <span className="step-num">{i + 1}</span>
                      {issues && <span title={issues.map(blockMsg).join("\n")}>⚠</span>}
                      {p.assign && <span className="step-badge assign" dir="ltr">{p.assign}</span>}
                      {ctrl && <span className="step-badge ctrl">{(p.kw || "?").toUpperCase()}</span>}
                      <span className="step-kw" dir="ltr">{p.kw || <span className="muted">(empty)</span>}</span>
                      <span className="step-args" dir="ltr">{argStr}</span>
                      <button className="icon-btn" title={t("kw.editStep")} onClick={(e) => { e.stopPropagation(); startEditStep(i); }}>✎</button>
                      <button className="icon-btn" title={t("common.moveUp")} onClick={(e) => { e.stopPropagation(); moveRow(i, -1); }}>↑</button>
                      <button className="icon-btn" title={t("common.moveDown")} onClick={(e) => { e.stopPropagation(); moveRow(i, 1); }}>↓</button>
                      <button className="icon-btn" title={t("common.delete")} onClick={(e) => { e.stopPropagation(); removeRowAt(i); }}>✕</button>
                    </div>
                  );
                })}
              </div>
              {!rows.length && <div className="kwb-empty">{t("kw.noSteps")}</div>}
            </div>
            </>) : effImpl === "python" ? (<>
            <div className="kwbuilder-section">
              <h4><FileCode2 size={13} /> {t("kw.implPython")}{isPyEdit && <span className="pill" style={{ marginInlineStart: 6 }}>{editName}</span>}<span className="spacer" />
                <button className="btn-sm"
                  onClick={() => { setPyCode(scaffoldPyCode()); setPyCodeTouched(false); setPyFuncTouched(false); }}
                  title={t("kw.pyRegen")}><RotateCcw size={12} /> {t("kw.pyRegen")}</button>
                {isPyEdit && <button className="btn-sm" onClick={() => onSaved(targetFile)} title={t("kw.openFile")}>{t("kw.openFile")}</button>}
              </h4>
              {isPyEdit && <div className="kwb-hint-callout">{t("kw.pyEditNote")}</div>}
              {isPyTarget ? (
                <div className="kwb-field"><span className="kwb-label">{t("kw.pyFile")}</span>
                  <input value={toRootRel(targetFile)} disabled dir="ltr"
                    title={t("kw.pyTargetLocked")}
                    style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                </div>
              ) : (
              <div className="kwb-field"><span className="kwb-label">{t("kw.pyFile")}</span>
                <select value={pyFile} onChange={(e) => { setPyFile(e.target.value); setPyCodeTouched(false); }}
                  dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }}>
                  <option value="__new__">{t("kw.pyNew")}</option>
                  {pyCandidates.map((p) => <option key={p} value={p}>{p}</option>)}
                  {pyFile && pyFile !== "__new__" && !pyCandidates.includes(pyFile) && <option value={pyFile}>{pyFile}</option>}
                </select>
              </div>
              )}
              {isNewPy && (
                <div className="kwb-field"><span className="kwb-label">{t("kw.pyNewName")}</span>
                  <input value={pyNewName} onChange={(e) => setPyNewName(e.target.value)} placeholder={t("kw.pyNewPh")}
                    dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                </div>
              )}
              <div className="kwb-field"><span className="kwb-label">{t("kw.pyFunc")}</span>
                <input value={pyFunc} placeholder={pyFuncDefault}
                  onChange={(e) => { setPyFunc(e.target.value.replace(/\s+/g, "_")); setPyFuncTouched(true); }}
                  dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
              </div>
              <div className="kwb-js-grid" style={{ gridTemplateColumns: "1fr auto" }}>
                <div className="kwb-field"><span className="kwb-label">{t("kw.pyReturn")}</span>
                  <input value={pyReturn} onChange={(e) => setPyReturn(e.target.value)}
                    placeholder={t("kw.pyReturnPh")} dir="ltr"
                    style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                </div>
                <label style={{ fontSize: 12, display: "flex", alignItems: "end", gap: 6, paddingBottom: 4 }}>
                  <input type="checkbox" checked={pyAsync} onChange={(e) => setPyAsync(e.target.checked)} />
                  {t("kw.pyAsync")}
                </label>
              </div>
              <div className="kwb-field"><span className="kwb-label">{t("kw.pyTags")}</span>
                <input value={pyTags} onChange={(e) => setPyTags(e.target.value)}
                  placeholder={t("kw.pyTagsPh")} dir="ltr"
                  style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
              </div>
              {isNewPy && (
                <div className="kwb-field"><span className="kwb-label">{t("kw.pyScope")}</span>
                  <select value={pyScope} onChange={(e) => { setPyScope(e.target.value as "" | "TEST" | "SUITE" | "GLOBAL"); setPyCodeTouched(false); }}
                    dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }}>
                    <option value="">—</option>
                    <option value="TEST">TEST</option>
                    <option value="SUITE">SUITE</option>
                    <option value="GLOBAL">GLOBAL</option>
                  </select>
                </div>
              )}
              {!!args.length && (
                <div className="kwb-field" style={{ marginTop: 2 }}>
                  <span className="kwb-label">{t("kw.pyArgTypes")}</span>
                  {args.map((a, i) => (
                    <div key={i} className="row kwb-arg-row" style={{ marginTop: 4, gap: 6, alignItems: "center" }}>
                      <span dir="ltr" style={{ fontFamily: "var(--mono)", fontSize: 12, minWidth: 90, overflow: "hidden", textOverflow: "ellipsis" }}>
                        {a.name || "…"}
                      </span>
                      <input value={pyTypes[i] ?? ""} onChange={(e) => {
                        const v = e.target.value;
                        setPyTypes((prev) => { const next = [...prev]; next[i] = v; return next; });
                      }}
                        placeholder="str" dir="ltr"
                        style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                    </div>
                  ))}
                </div>
              )}
              <div className="kwb-field"><span className="kwb-label">{t("kw.pyCode")}</span></div>
              <div className="kwb-editor">
                <div className="kwb-editor-bar"><span className="kwb-dot" style={{ background: "#f87171" }} /><span className="kwb-dot" style={{ background: "#fbbf24" }} /><span className="kwb-dot" style={{ background: "#34d399" }} /><span style={{ marginInlineStart: 4 }}>keyword.py — @keyword</span></div>
                <Editor
                  height={280}
                  language="python"
                  theme={theme ?? "vs-dark"}
                  value={pyCode}
                  onChange={(v) => { setPyCode(v ?? ""); setPyCodeTouched(true); }}
                  onMount={(e) => attachTripleQuoteCompletion(e)}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    automaticLayout: true,
                    scrollBeyondLastLine: false,
                    wordWrap: "on",
                    padding: { top: 8 },
                    renderLineHighlight: "all",
                  }}
                />
              </div>
            </div>
            </>) : (<>
            <div className="kwbuilder-section">
              <h4><Braces size={13} /> {t("kw.implJs")}<span className="count">{JS_SNIPPETS.length}</span><span className="spacer" />
                <button className="btn-sm"
                  onClick={() => { setJsCode(scaffoldJsCode()); setJsCodeTouched(false); }}
                  title={t("kw.pyRegen")}><RotateCcw size={12} /> {t("kw.pyRegen")}</button>
              </h4>
              <div className="kwb-js-grid">
                <div className="kwb-field"><span className="kwb-label">{t("kw.jsRunMode")}</span>
                  <select value={jsRunMode} onChange={(e) => setJsRunMode(e.target.value as "evaluate" | "execute" | "execute-async")}
                    dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }}>
                    <option value="evaluate">Evaluate Javascript</option>
                    <option value="execute">Execute Javascript</option>
                    <option value="execute-async">Execute Async Javascript</option>
                  </select>
                </div>
                <div className="kwb-field"><span className="kwb-label">{t("kw.jsArgPass")}</span>
                  <select value={jsArgMode} onChange={(e) => setJsArgMode(e.target.value as "list" | "dict")}
                    dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }}>
                    <option value="list">{t("kw.jsArgList")}</option>
                    <option value="dict">{t("kw.jsArgDict")}</option>
                  </select>
                </div>
                <div className="kwb-field"><span className="kwb-label">{t("kw.jsTimeout")}</span>
                  <input value={jsTimeout} onChange={(e) => setJsTimeout(e.target.value)}
                    placeholder={t("kw.jsTimeoutPh")} dir="ltr"
                    style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                </div>
              </div>
              <div className="kwb-hint-callout">{t("kw.jsTimeoutHint")}</div>
              <div className="kwb-field" style={{ marginTop: 2 }}>
                <span className="kwb-label">{t("kw.jsSnippets")} · {JS_SNIPPETS.length}</span>
                <div className="kwb-search">
                  <span className="kwb-search-ic"><Search size={14} /></span>
                  <input value={jsMidFilter} onChange={(e) => setJsMidFilter(e.target.value)} placeholder={t("kw.jsSnippetSearch")}
                    dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                </div>
                <div className="kwb-chip-group">
                  {(() => {
                    const q = jsMidFilter.trim().toLowerCase();
                    const filtered = q
                      ? JS_SNIPPETS.filter((s) => s.key.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q) || s.cat.toLowerCase().includes(q))
                      : JS_SNIPPETS;
                    if (!filtered.length) return <div className="kwb-empty">{t("varpicker.empty")}</div>;
                    const cats = [...new Set(filtered.map((s) => s.cat))];
                    return cats.map((cat) => (
                      <div key={cat}>
                        <div className="kwb-chip-cat">{cat}<span className="count">{filtered.filter((s) => s.cat === cat).length}</span></div>
                        <div className="kwb-chips">
                          {filtered.filter((s) => s.cat === cat).map((s) => (
                            <button key={s.key} className="kwb-chip" onClick={() => useJsSnippet(s.code)}
                              title={`${t("kw.jsSnippetUse", { n: s.key })} — ${s.desc}`}>{s.key}</button>
                          ))}
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>
              <div className="kwb-field">
                <span className="kwb-label">{t("kw.jsSelector")}</span>
                <input value={jsSelector} onChange={(e) => setJsSelector(e.target.value)} placeholder={t("kw.jsSelectorPh")}
                  dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
              </div>
              <div className="kwb-field">
                <span className="kwb-label">{t("kw.jsCode")}</span>
                <span className="kwb-impl-hint">{t("kw.jsCodeHint")}</span>
              </div>
              <div className="kwb-editor">
                <div className="kwb-editor-bar"><span className="kwb-dot" style={{ background: "#f87171" }} /><span className="kwb-dot" style={{ background: "#fbbf24" }} /><span className="kwb-dot" style={{ background: "#34d399" }} /><span style={{ marginInlineStart: 4 }}>keyword.js — (elements, arg) =&gt; …</span></div>
                <Editor
                  height={280}
                  language="javascript"
                  theme={theme ?? "vs-dark"}
                  value={jsCode}
                  onChange={(v) => { setJsCode(v ?? ""); setJsCodeTouched(true); }}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    automaticLayout: true,
                    scrollBeyondLastLine: false,
                    wordWrap: "on",
                    padding: { top: 8 },
                    renderLineHighlight: "all",
                  }}
                />
              </div>
            </div>
            </>)}

            <div className="kwbuilder-section">
              <h4>{t("kw.preview")}<span className="spacer" />
                {editName && !newFileMode && (
                  <span className="kwb-preview-tabs">
                    <button className={`btn-sm ${previewTab === "edited" ? "primary" : ""}`} onClick={() => setPreviewTab("edited")} title={t("kw.previewEditedTitle")}>{t("kw.previewEdited")}</button>
                    <button className={`btn-sm ${previewTab === "original" ? "primary" : ""}`} onClick={() => setPreviewTab("original")} title={t("kw.previewOriginalTitle")}>{t("kw.previewOriginal")}</button>
                  </span>
                )}
                <button className="btn-sm"
                  onClick={() => {
                    const txt = previewTab === "original" && editName && !newFileMode
                      ? (originalBlock || "")
                      : (effImpl === "python" ? pyPreview : effImpl === "javascript" ? jsBlockPreview : preview);
                    if (!txt) return;
                    try {
                      void navigator.clipboard?.writeText(txt);
                      setPreviewCopied(true);
                      window.setTimeout(() => setPreviewCopied(false), 1500);
                    } catch { /* clipboard unavailable */ }
                  }}
                  title={t("kw.copyPreview")}>{previewCopied ? t("kw.copied") : t("kw.copy")}</button>
              </h4>
              <div className="kwb-preview-wrap">
                {previewTab === "original" && editName && !newFileMode ? (
                  <pre className="log kwbuilder-preview" dir="ltr">{originalLoading ? t("kw.originalLoading") : (originalBlock || t("kw.noOriginal"))}</pre>
                ) : (
                  <pre className="log kwbuilder-preview">{effImpl === "python" ? pyPreview : effImpl === "javascript" ? jsBlockPreview : preview}</pre>
                )}
              </div>
              {editName && !newFileMode && previewTab === "edited" && originalBlock && (
                <div className="kwb-impl-hint">{t("kw.editedHint")}</div>
              )}
            </div>
          </div>

          {/* ---- right: library browser for Robot steps, library contents for Python, snippets + variables for JavaScript ---- */}
          <div className="kwbuilder-col right builder-browser">
            {effImpl === "robot" && (
            <div className="kwbuilder-section" style={{ flex: 1, minHeight: 0 }}>
              <h4>{t("kw.library")}</h4>
              <div style={{ minHeight: 0, display: "flex", flexDirection: "column", flex: 1 }}>
                <BrowserPanel
                  kws={kws}
                  vars={vars}
                  hasIndex={!!index}
                  onAddKeyword={pickKwIntoCreator}
                  onAddVar={addVar}
                  onSetDefaultVar={setDefaultVar}
                  varTargets={varTargets}
                  varDefaultTarget={varTargets[0] ?? ""}
                  onAddVariable={addNewVariable}
                  onReload={onReloadIndex}
                />
              </div>
            </div>
            )}
            {effImpl === "python" && (
            <div className="kwbuilder-section" style={{ flex: 1, minHeight: 0 }}>
              <h4><FileCode2 size={13} /> {t("kw.pyLibFuncs")}<span className="spacer" /><span className="count">({pyLibKws.length})</span></h4>
              <div className="kwb-hint-callout">{t("kw.pyLibHint")}</div>
              {pyLibLoading ? (
                <div className="kwb-empty">{t("kw.pyLibLoading")}</div>
              ) : pyLibKws.length ? (
                <div className="step-list">
                  {pyLibKws.map((k) => (
                    <div key={`${k.line}:${k.name}`} className="kwb-lib-card" title={[k.name, k.args.join("    "), k.doc].filter(Boolean).join("\n")}>
                      <div className="kwb-lib-top">
                        <span className="kwb-lib-name" dir="ltr">{k.name}</span>
                        <button className="kwb-use" title={t("kw.pyLibLoad")} onClick={() => loadPyLibFunc(k)}>{t("kw.pyLibLoad")}</button>
                        <button className="icon-btn sm" title={libCopied === `py:${k.name}` ? t("kw.copied") : `${t("kw.copy")}: ${k.name}`}
                          onClick={() => copyLibText(k.name, `py:${k.name}`)}>
                          {libCopied === `py:${k.name}` ? <Check size={13} aria-hidden /> : <CopyIcon size={13} aria-hidden />}
                        </button>
                      </div>
                      {!!k.args.length && <div className="kwb-lib-code" dir="ltr">{k.args.join("    ")}</div>}
                      {!!k.doc.trim() && <div className="kwb-lib-desc" dir="auto">{k.doc.split("\n")[0]}</div>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="kwb-empty">{t("kw.pyLibEmpty")}</div>
              )}
            </div>
            )}
            {effImpl === "javascript" && (
            <>
            <div className="kwbuilder-section">
              <h4><Braces size={13} /> {t("kw.jsSnippets")}<span className="spacer" /><span className="count">({JS_SNIPPETS.length})</span></h4>
              <div className="kwb-search">
                <span className="kwb-search-ic"><Search size={14} /></span>
                <input value={jsSnippetFilter} onChange={(e) => setJsSnippetFilter(e.target.value)} placeholder={t("kw.jsSnippetSearch")}
                  dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
              </div>
              <div className="lib-vars-wrap">
              <div className="step-list">
                {(() => {
                  const q = jsSnippetFilter.trim().toLowerCase();
                  const filtered = q
                    ? JS_SNIPPETS.filter((s) => s.key.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q) || s.cat.toLowerCase().includes(q))
                    : JS_SNIPPETS;
                  if (!filtered.length) return <div className="kwb-empty">{t("varpicker.empty")}</div>;
                  const cats = [...new Set(filtered.map((s) => s.cat))];
                  return (<>
                    {cats.map((cat) => (
                      <div key={cat}>
                        <div className="kwb-chip-cat" style={{ margin: "8px 2px 6px" }}>{cat}<span className="count">{filtered.filter((s) => s.cat === cat).length}</span></div>
                        {filtered.filter((s) => s.cat === cat).map((s) => (
                        <div key={s.key} className="kwb-lib-card" style={{ marginBottom: 6 }} title={`${s.key} — ${s.desc}\n${s.code.split("\n")[0]}`}>
                          <div className="kwb-lib-top">
                            <span className="kwb-lib-name" dir="ltr">{s.key}</span>
                            <button className="kwb-use" title={t("kw.jsSnippetUse", { n: s.key })} onClick={() => useJsSnippet(s.code)}>{t("kw.jsUse")}</button>
                          </div>
                          <div className="kwb-lib-desc" dir="ltr">{s.desc}</div>
                          <div className="kwb-lib-code" dir="ltr">{s.code.split("\n")[1]?.trim()}</div>
                        </div>
                        ))}
                      </div>
                    ))}
                  </>);
                })()}
              </div>
              </div>
            </div>
            <div className="kwbuilder-section" style={{ flex: 1, minHeight: 0 }}>
              <h4>{t("kw.jsVars")}<span className="spacer" /><span className="count">({vars.length})</span></h4>
              <div className="kwb-search">
                <span className="kwb-search-ic"><Search size={14} /></span>
                <input value={jsVarFilter} onChange={(e) => setJsVarFilter(e.target.value)} placeholder={t("kw.jsVarSearch")}
                  dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
              </div>
              <div className="lib-vars-wrap">
              <div className="step-list">
                {(() => {
                  const q = jsVarFilter.trim().toLowerCase();
                  const filtered = q
                    ? vars.filter((v) => v.name.toLowerCase().includes(q) || (v.value || "").toLowerCase().includes(q))
                    : vars;
                  const shown = filtered.slice(0, 80);
                  if (!filtered.length) return <div className="muted" style={{ fontSize: 12 }}>{t("varpicker.empty")}</div>;
                  return (<>
                    {shown.map((v) => (
                  <div key={`${v.source}${v.name}`} className="js-var-row" title={`${v.name}${v.value ? `\n${v.value}` : ""}\n${v.source}`}>
                    <div className="js-var-tx">
                      <span className="js-var-name" dir="ltr">{v.name}</span>
                      {!!(v.value || "").trim() && <div className="js-var-val" dir="auto">{v.value}</div>}
                      <div className="js-var-src" dir="auto">{v.source}</div>
                    </div>
                    <button className="icon-btn sm" title={libCopied === `var:${v.name}` ? t("kw.copied") : `${t("kw.copy")}: ${v.name}`}
                      onClick={() => copyLibText(v.name, `var:${v.name}`)}>
                      {libCopied === `var:${v.name}` ? <Check size={13} aria-hidden /> : <CopyIcon size={13} aria-hidden />}
                    </button>
                  </div>
                    ))}
                    {filtered.length > shown.length && (
                      <div className="muted" style={{ fontSize: 11, padding: "4px 2px" }}>
                        {shown.length} / {filtered.length} — {t("browser.filter")}
                      </div>
                    )}
                  </>);
                })()}
              </div>
              </div>
            </div>
            </>
            )}
          </div>
        </div>

        <div className="kwbuilder-foot">
          {error && <div style={{ color: "var(--red)", fontSize: 12 }}>{error}</div>}
          {savedNote && <div style={{ color: "var(--green)", fontSize: 12 }}>{savedNote}</div>}
          <span className="spacer" />
          <button onClick={onClose}>{t("common.cancel")}</button>
          <button className="primary" onClick={save} disabled={busy}>{busy ? t("kw.saving") : editName ? t("kw.update") : t("kw.add")}</button>
        </div>
      </div>
    </div>
  );
}
