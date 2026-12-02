// Refactors: extract/inline variable, move keyword, change signature.
// Pure text edits; cross-file rename delegates to backend via actionsRef.
import { parseRobotBlocks, splitRfCells, uniqueBlockName, findKeywordInsert, buildKeywordStub } from "./robotEditorFeatures";
import { matchSectionHeader } from "./robotLanguage";

export function extractVariableEdit(
  content: string,
  lineNo: number,
  col: number,
  varName: string,
): { text: string; newVar: string } | null {
  try {
    const lines = content.split("\n");
    const raw = lines[lineNo - 1] ?? "";
    if (!raw) return null;
    // Find word under cursor as value.
    const before = raw.slice(0, col - 1);
    const after = raw.slice(col - 1);
    const left = (before.match(/[\w${}[\].-]+$/)?.[0] ?? "").trim();
    const right = (after.match(/^[\w${}[\].-]+/)?.[0] ?? "").trim();
    const value = `${left}${right}`.trim();
    if (!value || value.length < 1 || value.length > 80) return null;
    if (/[$@&%]\{/.test(value)) return null; // already a variable
    const clean = varName.trim().replace(/^[$@&%]\{|}$/g, "");
    if (!clean) return null;
    const decl = `\${${clean}}`;
    // Insert into Variables section or top.
    let header = -1;
    for (let i = 0; i < lines.length; i++) {
      const sn = matchSectionHeader(lines[i] ?? "");
      if (sn != null && /variable/i.test(sn)) { header = i; break; }
    }
    const next = [...lines];
    // Replace first occurrence on this line with the variable.
    const idx = raw.indexOf(value);
    if (idx < 0) return null;
    next[lineNo - 1] = `${raw.slice(0, idx)}${decl}${raw.slice(idx + value.length)}`;
    const varRow = `${decl}    ${value}`;
    if (header >= 0) {
      // Insert after header (skip blanks).
      let at = header + 1;
      while (at < next.length && !(next[at] ?? "").trim()) at++;
      next.splice(at, 0, varRow);
    } else {
      next.unshift("*** Variables ***", varRow, "");
    }
    return { text: next.join("\n"), newVar: decl };
  } catch {
    return null;
  }
}

export function inlineVariableEdit(content: string, varName: string): { text: string; count: number } | null {
  try {
    if (!varName || !/[$@&%]\{/.test(varName)) return null;
    const lines = content.split("\n");
    // Find definition value in Variables section.
    let value: string | null = null;
    let defLine = -1;
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i] ?? "";
      if (!raw.includes(varName)) continue;
      const cells = splitRfCells(raw);
      if (cells.length >= 2 && cells[0].text === varName) {
        value = cells.slice(1).find((c) => c.text && !c.text.startsWith("#"))?.text ?? null;
        if (value) { defLine = i; break; }
      }
    }
    if (value == null) return null;
    const esc = varName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(esc, "g");
    let count = 0;
    const next = lines.map((l, i) => {
      if (i === defLine) return l; // keep def line for now, remove after
      if (!l.includes(varName)) return l;
      count += (l.match(re) ?? []).length;
      return l.replace(re, value!);
    });
    // Remove def line.
    next.splice(defLine, 1);
    return { text: next.join("\n"), count };
  } catch {
    return null;
  }
}

export function moveKeywordToFileEdit(content: string, keywordName: string): { block: string; text: string } | null {
  try {
    const blocks = parseRobotBlocks(content ?? "");
    const b = blocks.find((x) => x.kind === "keyword" && x.name.toLowerCase() === keywordName.toLowerCase());
    if (!b) return null;
    const lines = content.split("\n");
    const blockLines = lines.slice(b.line - 1, b.endLine);
    const block = blockLines.join("\n");
    const next = [...lines.slice(0, b.line - 1), ...lines.slice(b.endLine)];
    // Clean extra blanks (max one).
    const text = next.join("\n").replace(/\n{3,}/g, "\n\n");
    return { block, text };
  } catch {
    return null;
  }
}

export function changeSignatureEdit(content: string, keywordName: string, newArgs: string[]): { text: string } | null {
  try {
    const blocks = parseRobotBlocks(content ?? "");
    const b = blocks.find((x) => x.kind === "keyword" && x.name.toLowerCase() === keywordName.toLowerCase());
    if (!b) return null;
    const lines = [...content.split("\n")];
    // Find [Arguments] row inside block, or insert after definition.
    let argLine = -1;
    for (let ln = b.line + 1; ln <= b.endLine; ln++) {
      if (/^\s*\[Arguments\]/i.test(lines[ln - 1] ?? "")) { argLine = ln; break; }
    }
    const argRow = `    [Arguments]    ${newArgs.join("    ")}`;
    if (argLine > 0) lines[argLine - 1] = argRow;
    else lines.splice(b.line, 0, argRow);
    return { text: lines.join("\n") };
  } catch {
    return null;
  }
}

export function buildMoveTargetStub(existingContent: string, block: string): string {
  try {
    const lines = existingContent.split("\n");
    const ins = findKeywordInsert(lines);
    const baseName = block.split("\n")[0]?.trim() ?? "Moved Keyword";
    const name = uniqueBlockName(lines, baseName);
    const prefix = ins.needSection ? [...(lines.length && (lines[lines.length - 1] ?? "").trim() ? [""] : []), "*** Keywords ***"] : [...(ins.line > 0 && (lines[ins.line - 1] ?? "").trim() ? [""] : [])];
    // Replace first line (old name) with unique name.
    const body = block.split("\n");
    body[0] = name;
    const text = [...prefix, ...body].join("\n") + "\n";
    void buildKeywordStub;
    return text;
  } catch {
    return block;
  }
}
