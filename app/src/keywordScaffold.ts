// Pure scaffolds for Python- and JavaScript-backed keywords (no I/O, no React).
// The Keyword Builder UI collects name/doc/args and calls these to generate
// file contents and Robot blocks; the backend only reads/writes files.

export type ScaffoldArg = { kind: "$" | "@" | "&" | "%"; name: string; def: string; type?: string };
export type ScaffoldRet = { kind: "$" | "@" | "&" | "%"; name: string };

/** JS entry point: Browser/Selenium `Evaluate` vs `Execute` vs async variant. */
export type JsRunMode = "evaluate" | "execute" | "execute-async";
/** How RF keyword args reach the script: one @{args} list or one &{args} dict. */
export type JsArgMode = "list" | "dict";

/** "Check Page Scrollability" -> "check_page_scrollability". */
export function toSnakeCase(name: string): string {
  const s = (name ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const clean = s || "new_keyword";
  return /^[0-9]/.test(clean) ? `_${clean}` : clean;
}

/** "my_lib" / "my-lib" / "My Lib" -> "MyLib" (class name for a new module). */
export function toPascalCase(stem: string): string {
  const parts = (stem ?? "").split(/[^A-Za-z0-9]+/).filter(Boolean);
  const name = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join("");
  const clean = name || "NewLibrary";
  return /^[0-9]/.test(clean) ? `Lib${clean}` : clean;
}

export function isPyIdentifier(s: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(s ?? "");
}

/** RF argument -> Python parameter. Returns "" for empty names. */
export function pyParamFor(a: ScaffoldArg): string {
  const n = (a?.name ?? "").trim();
  if (!n || !isPyIdentifier(n)) return "";
  const t = (a?.type ?? "").trim();
  const ann = t ? `: ${t}` : "";
  const def = (a?.def ?? "").trim();
  // Quote defaults: Robot passes argument values as strings. PEP 8 spacing
  // (`x: int = ...`) applies only when annotated.
  const dflt = def ? `${ann ? " = " : "="}"${def.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"` : "";
  switch (a.kind) {
    case "@":
      return def ? "" : `*${n}${ann}`; // defaults make no sense on *args
    case "&":
      return def ? "" : `**${n}${ann}`;
    default:
      return `${n}${ann}${dflt}`;
  }
}

/** Error code for the argument list, or null when it maps cleanly to Python.
 *  RF requires list/dict collectors last (only dict may follow a list). */
export function validatePyArgs(args: ScaffoldArg[]): "bad-name" | "bad-default" | "bad-order" | null {
  let seenCollector = "";
  for (const a of args ?? []) {
    const n = (a?.name ?? "").trim();
    if (!n || !isPyIdentifier(n)) return "bad-name";
    const coll = a.kind === "@" || a.kind === "&";
    if (!coll && seenCollector) return "bad-order";
    if (coll) {
      if ((a?.def ?? "").trim()) return "bad-default";
      if (seenCollector === "&") return "bad-order";
      if (seenCollector === "@" && a.kind === "@") return "bad-order";
      seenCollector = a.kind;
    }
  }
  return null;
}

function docstringFor(doc: string): string {
  const d = (doc ?? "").trim().replace(/\r/g, "");
  if (!d) return "";
  if (!d.includes("\n")) {
    const q = d.includes('"""') ? "'''" : '"""';
    return `${q}${d.replace(/"""/g, "''")}${q}`;
  }
  const q = d.includes('"""') ? "'''" : '"""';
  const safe = d.replace(/"""/g, "''");
  return `${q}\n${safe}\n${q}`;
}

/** Module-level / method `def` block at column 0. `method` prepends `self`. */
export function buildPythonFunction(opts: {
  rfName: string;
  funcName: string;
  doc: string;
  args: ScaffoldArg[];
  method?: boolean;
  /** e.g. "bool" -> `def f(...)-> bool:`. */
  returnType?: string;
  /** e.g. ["smoke", "ui"] -> `@keyword("Name", tags=[...])`. */
  tags?: string[];
  /** `async def` for async libraries. */
  isAsync?: boolean;
}): string {
  const rfName = (opts.rfName ?? "").trim() || "New Keyword";
  const funcName = (opts.funcName ?? "").trim() || toSnakeCase(rfName);
  const params = (opts.args ?? []).map(pyParamFor).filter(Boolean);
  const sig = [...(opts.method ? ["self"] : []), ...params].join(", ");
  const doc = docstringFor(opts.doc);
  const tags = (opts.tags ?? []).map((s) => s.trim()).filter(Boolean);
  const tagArg = tags.length ? `, tags=[${tags.map((s) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, "'")}"`).join(", ")}]` : "";
  const ret = (opts.returnType ?? "").trim();
  const retAnn = ret ? ` -> ${ret}` : "";
  const head = `@keyword("${rfName.replace(/"/g, "'")}"${tagArg})\n${opts.isAsync ? "async " : ""}def ${funcName}(${sig})${retAnn}:`;
  const body = doc ? `    ${doc}\n    # TODO: implement\n    return None` : `    # TODO: implement\n    return None`;
  return `${head}\n${body}\n`;
}

/** Full new-file content: @library class mirroring project conventions. */
export function buildNewPyModule(opts: {
  className: string;
  rfName: string;
  funcName: string;
  doc: string;
  args: ScaffoldArg[];
  /** e.g. "SUITE" -> `ROBOT_LIBRARY_SCOPE = 'SUITE'` in the class body. */
  scope?: string;
  returnType?: string;
  tags?: string[];
  isAsync?: boolean;
}): string {
  const cls = isPyIdentifier(opts.className) ? opts.className : "NewLibrary";
  const docLine = (opts.doc ?? "").trim().split("\n")[0]?.trim() || (opts.rfName ?? "").trim() || "Helper keywords.";
  const method = indentBlock(
    buildPythonFunction({ rfName: opts.rfName, funcName: opts.funcName, doc: opts.doc, args: opts.args, method: true, returnType: opts.returnType, tags: opts.tags, isAsync: opts.isAsync }),
    "    "
  ).replace(/\n$/, "");
  const scope = (opts.scope ?? "").trim().toUpperCase();
  const scopeLine = ["TEST", "SUITE", "GLOBAL"].includes(scope) ? `    ROBOT_LIBRARY_SCOPE = '${scope}'\n` : "";
  return `from robot.api.deco import keyword, library


@library(doc_format='ROBOT')
class ${cls}:
    """${docLine}."""
${scopeLine}
${method}
`;
}

/** Prefix every non-empty line (keeps blank lines truly blank). */
export function indentBlock(s: string, pad: string): string {
  return (s ?? "")
    .split("\n")
    .map((l) => (l.trim() ? `${pad}${l}` : l))
    .join("\n");
}

/** Ensure `from robot.api.deco import ... keyword ...` exists (top of file). */
export function ensureDecoImport(content: string): string {
  const src = content ?? "";
  if (/from\s+robot\.api\.deco\s+import\s+[^\n]*\bkeyword\b/.test(src)) return src;
  const m = src.match(/from\s+robot\.api\.deco\s+import\s+([^\n#]+)([^\n]*)/);
  if (m && m[1]) {
    const names = m[1].split(",").map((s) => s.trim()).filter(Boolean);
    if (!names.includes("keyword")) names.push("keyword");
    return src.replace(m[0], `from robot.api.deco import ${names.join(", ")}${m[2] ?? ""}`);
  }
  const lines = src.split("\n");
  let at = 0;
  if (/^#!/.test(lines[0] ?? "")) at = 1; // keep shebang first
  lines.splice(at, 0, "from robot.api.deco import keyword");
  return lines.join("\n");
}

/** "class" when the file is a @library-class file whose class runs (or can
 *  receive the method); the inserter handles trailing module-level code. */
export function detectPyStyle(content: string): "class" | "module" {
  if (/^\s*@library\b/m.test(content ?? "") && /^\s*class\s+\w+/m.test(content ?? "")) return "class";
  return "module";
}

/** Index of the first @library class line, or -1. */
function firstLibClassLine(lines: string[]): number {
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*class\s+\w+/.test(lines[i])) {
      for (let k = Math.max(0, i - 4); k < i; k++) {
        if (/^\s*@library\b/.test(lines[k])) return i;
      }
    }
  }
  return -1;
}

/** True when a `def <funcName>(` or `@keyword("<rfName>")` already exists. */
export function pyFuncExists(content: string, funcName: string, rfName: string): boolean {
  const src = content ?? "";
  if (funcName && new RegExp(`(^|\\n)\\s*def\\s+${funcName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\(`).test(src)) {
    return true;
  }
  if (rfName) {
    const esc = rfName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`@keyword\\(\\s*["']${esc}["']`).test(src)) return true;
  }
  return false;
}

/** Append a column-0 `def` block to a module, or as a method of the first
 *  @library class (inserted at the class end, before trailing module code). */
export function appendPythonFunction(content: string, funcBlock: string, style: "class" | "module"): string {
  const src = content ?? "";
  const block = (funcBlock ?? "").trim();
  if (!block) return src;
  if (style !== "class") {
    if (!src.trim()) return `${block}\n`;
    return `${src.replace(/\s+$/, "")}\n\n\n${block}\n`;
  }
  const lines = src.split("\n");
  const clsAt = firstLibClassLine(lines);
  if (clsAt < 0) {
    if (!src.trim()) return `${block}\n`;
    return `${src.replace(/\s+$/, "")}\n\n\n${block}\n`;
  }
  // End of the class = first non-blank, non-comment column-0 line after it
  // (a column-0 decorator belongs to module-level code, not the class).
  let end = lines.length;
  for (let j = clsAt + 1; j < lines.length; j++) {
    const l = lines[j];
    if (!l.trim() || l.trim().startsWith("#")) continue;
    if (/^[^ \t]/.test(l)) {
      end = j;
      break;
    }
  }
  const method = indentBlock(block, "    ");
  const before = lines.slice(0, end).join("\n").replace(/\s+$/, "");
  const after = lines.slice(end).join("\n").replace(/^\s+/, "");
  if (!after) return `${before}\n\n${method}\n`;
  return `${before}\n\n${method}\n\n\n${after}\n`;
}

/** `${x}` / `@{x}` / `&{x}` / `%{x}` for Create List values. */
export function rfValueFor(a: ScaffoldArg): string {
  const n = (a?.name ?? "").trim();
  if (!n) return "";
  switch (a.kind) {
    case "@":
      return `@{${n}}`;
    case "&":
      return `\${${n}}`;
    case "%":
      return `%{${n}}`;
    default:
      return `\${${n}}`;
  }
}

/** Return variable reference for the call row / RETURN row. */
export function rfRetFor(r: ScaffoldRet): string {
  const n = (r?.name ?? "").trim();
  if (!n) return "";
  switch (r.kind) {
    case "@":
      return `@{${n}}`;
    case "&":
      return `&{${n}}`;
    case "%":
      return `%{${n}}`;
    default:
      return `\${${n}}`;
  }
}

/** `[Arguments]` cell: `${a}    ${b}=default    @{rest}`. */
export function rfArgsString(args: ScaffoldArg[]): string {
  return (args ?? [])
    .map((a) => {
      const n = (a?.name ?? "").trim();
      if (!n) return "";
      const base =
        a.kind === "@" ? `@{${n}}` : a.kind === "&" ? `&{${n}}` : a.kind === "%" ? `%{${n}}` : `\${${n}}`;
      const def = (a?.def ?? "").trim();
      return def ? `${base}=${def}` : base;
    })
    .filter(Boolean)
    .join("    ");
}

/** Full Robot keyword block wrapping an embedded script call.
 *  `runMode` picks the runner keyword; `timeout` appends `timeout=…` on the
 *  call row (mainly for async runs — drop it if your library rejects it);
 *  `argMode` packs RF args into one @{args} list or one &{args} dict. */
export function buildJsKeywordBlock(opts: {
  name: string;
  doc: string;
  args: ScaffoldArg[];
  returns: ScaffoldRet[];
  selector: string;
  jsCode: string;
  /** Which library keyword runs the script (default: evaluate). */
  runMode?: JsRunMode;
  /** Appended as `timeout=…` on the call row (mainly for async runs). */
  timeout?: string;
  /** Pack RF args into one @{args} list (default) or one &{args} dict. */
  argMode?: JsArgMode;
}): string {
  const name = (opts.name ?? "").trim() || "New Keyword";
  const docLines = (opts.doc ?? "").trim().split("\n").map((d) => d.trim()).filter(Boolean);
  const out: string[] = [name];
  if (docLines.length) {
    out.push(`    [Documentation]    ${docLines[0]}`);
    for (const d of docLines.slice(1)) out.push(`    ...    ${d}`);
  }
  const argStr = rfArgsString(opts.args ?? []);
  if (argStr) out.push(`    [Arguments]    ${argStr}`);
  const code = (opts.jsCode ?? "")
    .split("\n")
    .map((l) => l.replace(/\s+$/, ""))
    .filter((l) => l.trim());
  const first = code[0] ?? "return null;";
  const rest = code.slice(1);
  const rets = (opts.returns ?? []).map(rfRetFor).filter(Boolean);
  const dict = (opts.argMode ?? "list") === "dict";
  if ((opts.args ?? []).length) {
    if (dict) {
      const pairs = (opts.args ?? [])
        .map((a) => {
          const n = (a?.name ?? "").trim();
          return n ? `${n}=${rfValueFor(a)}` : "";
        })
        .filter(Boolean)
        .join("    ");
      out.push(pairs ? `    &{args}    Create Dictionary    ${pairs}` : `    &{args}    Create Dictionary`);
    } else {
      const vals = (opts.args ?? []).map(rfValueFor).filter(Boolean).join("    ");
      out.push(vals ? `    @{args}    Create List    ${vals}` : `    @{args}    Create List`);
    }
  }
  const assign = rets.length ? `${rets[0]}    ` : "";
  const selector = (opts.selector ?? "").trim() || "body";
  const runner = opts.runMode === "execute-async" ? "Execute Async Javascript"
    : opts.runMode === "execute" ? "Execute Javascript" : "Evaluate Javascript";
  const timeout = (opts.timeout ?? "").trim();
  const timeoutCell = timeout ? `    timeout=${timeout}` : "";
  out.push(`    ${assign}${runner}    ${selector}    ${first}${timeoutCell}`);
  for (const l of rest) out.push(`    ...    ${l}`);
  if ((opts.args ?? []).length) out.push(dict ? "    ...    arg=&{args}" : "    ...    arg=@{args}");
  if (rets.length > 1) {
    out.push(`    # TODO: '${rets[0]}' holds the JS result — assign ${rets.slice(1).join(" ")} from it as needed`);
  }
  if (rets.length) out.push(`    RETURN    ${rets.join("    ")}`);
  return out.join("\n") + "\n";
}
