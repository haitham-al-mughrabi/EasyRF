// Data-file actions: pure text/bytes transforms for the preview-supported
// types (csv, excel grids, markdown, xml, json, jsonl, yaml, shell,
// dockerfile, python variables). No DOM, no Tauri — covered by node tests
// via esbuild.
// Glue (Monaco actions, preview buttons, palette) lives in
// robotEditorData.ts, DataPreviews.tsx and App.tsx; those handle IO,
// toasts and buffer writes. Convention: transforms return the new text, or
// null when the input is invalid or already in the target state (glue
// treats null as "nothing to do" and toasts accordingly).

import { parseCsv, parseDockerfile, parsePyVariables, parseComposeOverview, stripHashComment, parseIniOverview, iniToJson, tomlToJson, xmlToJson, parseRequirements, githubSlug } from "./datafmt";

// ---------------------------------------------------------------------------
// Small shared helpers
// ---------------------------------------------------------------------------

/** "a/b/c.csv" + ".json" -> "a/b/c.json"; "a/Dockerfile" + ".json" -> "a/Dockerfile.json". */
export function siblingPath(path: string, extOrSuffix: string): string {
  const p = String(path ?? "");
  const slash = Math.max(p.lastIndexOf("/"), p.lastIndexOf("\\"));
  const dot = p.lastIndexOf(".");
  const suffix = extOrSuffix.startsWith(".") ? extOrSuffix : `.${extOrSuffix}`;
  if (dot > slash) return p.slice(0, dot) + suffix;
  return p + suffix;
}

/** Sheet names become filename parts: illegal chars -> "_", capped at 60. */
export function sanitizeSheetName(name: string): string {
  const s = String(name ?? "").trim().replace(/[\\/:"*?<>|]+/g, "_").replace(/\s+/g, " ").trim();
  return (s || "sheet").slice(0, 60);
}

/** Minimal CSV field quoting for a target delimiter. */
function csvField(v: string, delim: string): string {
  const s = String(v ?? "");
  if (s.includes('"') || s.includes("\n") || s.includes("\r") || s.includes(delim)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function tryParseJson(text: string): { ok: true; value: unknown } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e: unknown) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

// ---------------------------------------------------------------------------
// CSV / TSV
// ---------------------------------------------------------------------------

/** Whole CSV/TSV buffer -> pretty JSON array (first row = keys when headerRow). */
export function csvToJson(text: string, headerRow = true): string | null {
  try {
    const table = parseCsv(text);
    if (!table.rows.length) return null;
    const header = headerRow ? table.rows[0] : null;
    const body = headerRow ? table.rows.slice(1) : table.rows;
    const cols = Math.max(header?.length ?? 0, ...body.map((r) => r.length), 0);
    const keys = header && header.length
      ? header.map((h, i) => h.trim() || `column${i + 1}`)
      : Array.from({ length: cols }, (_, i) => `column${i + 1}`);
    const arr = body.map((r) => {
      const o: Record<string, string> = {};
      for (let i = 0; i < cols; i++) o[keys[i]] = r[i] ?? "";
      return o;
    });
    return JSON.stringify(arr, null, 2);
  } catch { return null; }
}

/** Whole CSV/TSV buffer -> GitHub-flavoured Markdown table. */
export function csvToMarkdownTable(text: string, headerRow = true): string | null {
  try {
    const table = parseCsv(text);
    if (!table.rows.length) return null;
    const rows = table.rows;
    const head = headerRow ? rows[0] : rows[0].map((_, i) => `Column ${i + 1}`);
    const body = headerRow ? rows.slice(1) : rows;
    const cols = Math.max(head.length, ...body.map((r) => r.length), 0);
    const pad = (r: string[]): string[] => Array.from({ length: cols }, (_, i) => (r[i] ?? "").replace(/\|/g, "\\|").replace(/\n/g, " "));
    const esc = (s: string): string => s;
    const lines = [
      `| ${pad(head).map(esc).join(" | ")} |`,
      `| ${Array.from({ length: cols }, () => "---").join(" | ")} |`,
      ...body.map((r) => `| ${pad(r).map(esc).join(" | ")} |`),
    ];
    return lines.join("\n");
  } catch { return null; }
}

/** Re-emit the buffer with a different delimiter (quotes + quoting fixed). */
export function csvSetDelimiter(text: string, delim: string): string | null {
  try {
    if (![",", ";", "\t", "|"].includes(delim)) return null;
    const table = parseCsv(text);
    if (!table.rows.length) return null;
    if (table.delimiter === delim) return null;
    return table.rows.map((r) => r.map((c) => csvField(c, delim)).join(delim)).join("\n");
  } catch { return null; }
}

/** Sort data rows by a column (name, 1-based number, or A1-style letter).
 *  Header row (when headerRow) is kept on top; re-emitted with the source
 *  delimiter. Null when the column can't be resolved or there's nothing
 *  to sort. */
/** Sort a CSV/TSV buffer by one column (name, 1-based number or A1 letters).
 *  Null when the column is missing or the buffer is already in that order. */
export function csvSortByColumn(text: string, col: string, headerRow = true, desc = false): string | null {
  try {
    const table = parseCsv(text);
    if (!table.rows.length) return null;
    const header = headerRow ? table.rows[0] : null;
    const body = headerRow ? table.rows.slice(1) : table.rows;
    if (body.length < 2) return null;
    const cols = Math.max(header?.length ?? 0, ...body.map((r) => r.length), 0);
    const q = col.trim();
    let idx = -1;
    if (header && q) {
      const qi = header.findIndex((h) => h.trim().toLowerCase() === q.toLowerCase());
      if (qi >= 0) idx = qi;
    }
    if (idx < 0 && /^\d+$/.test(q)) {
      const n = parseInt(q, 10);
      if (n >= 1 && n <= cols) idx = n - 1;
    }
    if (idx < 0 && /^[A-Za-z]+$/.test(q)) {
      let n = 0;
      for (const ch of q.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
      if (n >= 1 && n <= cols) idx = n - 1;
    }
    if (idx < 0) return null;
    const sorted = [...body].sort((a, b) =>
      (a[idx] ?? "").localeCompare(b[idx] ?? "", undefined, { numeric: true, sensitivity: "base" }),
    );
    if (desc) sorted.reverse();
    if (sorted.every((r, i) => r === body[i])) return null;
    const rows = headerRow ? [header as string[], ...sorted] : sorted;
    return rows.map((r) => Array.from({ length: cols }, (_, j) => csvField(r[j] ?? "", table.delimiter)).join(table.delimiter)).join("\n");
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// JSON
// ---------------------------------------------------------------------------

/** Canonical 2-space pretty print. Null when invalid or already pretty. */
export function jsonPretty(text: string, spaces = 2): string | null {
  const p = tryParseJson(text);
  if (!p.ok) return null;
  const next = JSON.stringify(p.value, null, spaces);
  return next === text.replace(/\r\n?/g, "\n").replace(/\s+$/, "") ? null : next;
}

/** Minify. Null when invalid or already minified. */
export function jsonMinify(text: string): string | null {
  const p = tryParseJson(text);
  if (!p.ok) return null;
  const next = JSON.stringify(p.value);
  return next === text.trim() ? null : next;
}

function sortJsonValue(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortJsonValue);
  if (v && typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const k of Object.keys(v as Record<string, unknown>).sort()) {
      o[k] = sortJsonValue((v as Record<string, unknown>)[k]);
    }
    return o;
  }
  return v;
}

/** Recursively sort object keys (arrays keep order). Preserves 2-space style. */
export function jsonSortKeys(text: string): string | null {
  const p = tryParseJson(text);
  if (!p.ok) return null;
  const next = JSON.stringify(sortJsonValue(p.value), null, 2);
  return next === text.replace(/\r\n?/g, "\n").replace(/\s+$/, "") ? null : next;
}

function yamlScalar(v: unknown): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "null";
  const s = String(v);
  if (s === "" || /[:#\[\]{},&*!|>'"%@`?\-]/.test(s[0]) || /[:#\n]/.test(s) || /^\s|\s$/.test(s) || /^(true|false|null|yes|no|on|off|\d)/i.test(s)) {
    return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}"`;
  }
  return s;
}

function jsonValueToYaml(v: unknown, indent: string): string[] {
  if (Array.isArray(v)) {
    if (!v.length) return [`${indent}[]`];
    const out: string[] = [];
    for (const item of v) {
      if (item && typeof item === "object") {
        const lines = jsonValueToYaml(item, `${indent}  `);
        out.push(`${indent}- ${lines[0]?.trimStart() ?? ""}`);
        out.push(...lines.slice(1));
      } else {
        out.push(`${indent}- ${yamlScalar(item)}`);
      }
    }
    return out;
  }
  if (v && typeof v === "object") {
    const entries = Object.entries(v as Record<string, unknown>);
    if (!entries.length) return [`${indent}{}`];
    const out: string[] = [];
    for (const [k, val] of entries) {
      const key = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(k) ? k : JSON.stringify(k);
      if (val && typeof val === "object") {
        const lines = jsonValueToYaml(val, `${indent}  `);
        const first = lines[0]?.trim() ?? "";
        if (first === "[]" || first === "{}") out.push(`${indent}${key}: ${first}`);
        else {
          out.push(`${indent}${key}:`);
          out.push(...lines);
        }
      } else {
        out.push(`${indent}${key}: ${yamlScalar(val)}`);
      }
    }
    return out;
  }
  return [`${indent}${yamlScalar(v)}`];
}

/** JSON buffer -> block-style YAML (JSON is valid YAML input; output is idiomatic YAML). */export function jsonToYaml(text: string): string | null {
  const p = tryParseJson(text);
  if (!p.ok) return null;
  const lines = jsonValueToYaml(p.value, "");
  const next = lines.join("\n");
  return next.trim() === text.trim() ? null : next;
}

// ---------------------------------------------------------------------------
// JSONL
// ---------------------------------------------------------------------------

/** JSONL buffer -> pretty JSON array. Null when no valid lines. */
export function jsonlToJsonArray(text: string): string | null {
  try {
    const items: unknown[] = [];
    for (const raw of text.split(/\r?\n/)) {
      if (!raw.trim()) continue;
      items.push(JSON.parse(raw));
    }
    if (!items.length) return null;
    return JSON.stringify(items, null, 2);
  } catch { return null; }
}

/** JSON array buffer -> JSONL (one object per line). Null unless top-level array. */
export function jsonArrayToJsonl(text: string): string | null {
  const p = tryParseJson(text);
  if (!p.ok || !Array.isArray(p.value)) return null;
  if (!p.value.length) return null;
  return p.value.map((v) => JSON.stringify(v)).join("\n");
}

/** JSONL buffer -> CSV text (union of top-level keys, first-seen order).
 *  Only flat objects participate; nested values are JSON-encoded. */
export function jsonlToCsv(text: string): string | null {
  try {
    const rows: Record<string, string>[] = [];
    const keys: string[] = [];
    const seen = new Set<string>();
    for (const raw of text.split(/\r?\n/)) {
      if (!raw.trim()) continue;
      let v: unknown;
      try {
        v = JSON.parse(raw);
      } catch {
        return null;
      }
      if (!v || typeof v !== "object" || Array.isArray(v)) return null;
      const o: Record<string, string> = {};
      for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
        if (!seen.has(k)) {
          seen.add(k);
          keys.push(k);
        }
        o[k] = val == null ? "" : typeof val === "object" ? JSON.stringify(val) : String(val);
      }
      rows.push(o);
    }
    if (!rows.length || !keys.length) return null;
    return [keys, ...rows.map((r) => keys.map((k) => r[k] ?? ""))].map((row) => row.map((c) => csvField(c, ",")).join(",")).join("\n");
  } catch { return null; }
}

/** CSV/TSV buffer -> YAML list of maps. Null when no data rows. */
export function csvToYaml(text: string, headerRow = true): string | null {
  try {
    const j = csvToJson(text, headerRow);
    if (j == null) return null;
    return jsonToYaml(j);
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// XML
// ---------------------------------------------------------------------------

/** Collapse inter-tag whitespace: `<a>\n  <b/>\n</a>` -> `<a><b/></a>`. */
export function xmlMinify(text: string): string | null {
  try {
    if (!text.trim()) return null;
    const next = text.replace(/>\s+</g, "><").trim();
    return next === text.trim() ? null : next;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// YAML (text-level: no full parser dependency)
// ---------------------------------------------------------------------------

type YamlBlock = { key: string | null; lines: string[] };

/**
 * Sort top-level `key:` blocks alphabetically (stable). Only applies when
 * every block in a document starts with a `key:` line — mixed content
 * (top-level lists, plain scalars) is left untouched (null) rather than
 * risk reordering semantics (anchors, merge keys stay within their block).
 */
export function yamlSortTopLevel(text: string): string | null {
  try {
    const lines = text.split("\n");
    // Split into documents on `---` separators (separators pinned in place).
    const docs: string[][] = [[]];
    for (const l of lines) {
      if (/^\s*---(\s+|$)/.test(l) && (docs[docs.length - 1].length > 0)) docs.push([]);
      docs[docs.length - 1].push(l);
    }
    let changed = false;
    const outDocs = docs.map((doc) => {
      // Leading blank/comment lines stay pinned at the top.
      let pre = 0;
      while (pre < doc.length && (doc[pre].trim() === "" || /^\s*#/.test(doc[pre]))) pre++;
      const head = doc.slice(0, pre);
      const rest = doc.slice(pre);
      if (!rest.length) return doc;
      // Trailing blank lines are the file terminator — pin them at the end
      // instead of dragging them along with the last block.
      let end = rest.length;
      while (end > 0 && rest[end - 1].trim() === "") end--;
      const footer = rest.slice(end);
      const core = rest.slice(0, end);
      if (!core.length) return doc;
      // Group into blocks: a block starts at a column-0 line.
      const blocks: YamlBlock[] = [];
      for (const l of core) {
        if (l.trim() !== "" && !/^\s/.test(l)) {
          const m = /^([A-Za-z0-9_][A-Za-z0-9_.-]*)\s*:(?:\s|$)/.exec(l);
          blocks.push({ key: m ? m[1] : null, lines: [l] });
        } else if (blocks.length) {
          blocks[blocks.length - 1].lines.push(l);
        } else {
          head.push(l);
        }
      }
      if (!blocks.length || blocks.some((b) => b.key == null)) return doc;
      const sorted = [...blocks].sort((a, b) => (a.key as string).localeCompare(b.key as string));
      if (sorted.every((b, i) => b === blocks[i])) return doc;
      changed = true;
      return [...head, ...sorted.flatMap((b) => b.lines), ...footer];
    });
    if (!changed) return null;
    return outDocs.map((d) => d.join("\n")).join("\n");
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Markdown
// ---------------------------------------------------------------------------

/** Headings (outside fenced code) -> `- [Title](#slug)` TOC, nested by level. */
export function mdToc(text: string): string | null {
  try {
    const lines = text.split("\n");
    const items: { level: number; title: string }[] = [];
    let fenced = false;
    for (const raw of lines) {
      if (/^```/.test(raw.trim())) {
        fenced = !fenced;
        continue;
      }
      if (fenced) continue;
      const m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(raw);
      if (m && m[2]) items.push({ level: m[1].length, title: m[2] });
    }
    if (!items.length) return null;
    const min = Math.min(...items.map((i) => i.level));
    return items.map((i) => `${"  ".repeat(i.level - min)}- [${i.title}](#${githubSlug(i.title)})`).join("\n");
  } catch { return null; }
}

/** Insert a generated TOC after the first H1 (or at the very top when the
 *  document starts with a deeper heading). Null when there are no headings
 *  or a Markdown link-list TOC already exists. */
export function mdInsertToc(text: string): string | null {
  try {
    const lines = text.split("\n");
    const items: { level: number; title: string; line: number }[] = [];
    let fenced = false;
    let hasToc = false;
    for (let li = 0; li < lines.length; li++) {
      const raw = lines[li];
      if (/^```/.test(raw.trim())) {
        fenced = !fenced;
        continue;
      }
      if (fenced) continue;
      if (/^\s*[-*]\s+\[.*\]\(#.*\)\s*$/.test(raw)) hasToc = true;
      const m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(raw);
      if (m && m[2]) items.push({ level: m[1].length, title: m[2], line: li });
    }
    if (!items.length || hasToc) return null;
    const min = Math.min(...items.map((i) => i.level));
    const toc = items.map((i) => `${"  ".repeat(i.level - min)}- [${i.title}](#${githubSlug(i.title)})`);
    const firstH1 = items.find((i) => i.level === 1);
    const at = firstH1 ? firstH1.line + 1 : 0;
    const next = at > 0
      ? [...lines.slice(0, at), "", ...toc, "", ...lines.slice(at)]
      : [...toc, "", ...lines.slice(at)];
    // Collapse the (usual) blank line that already follows an H1.
    const out = next.join("\n").replace(/\n{3,}/g, "\n\n");
    return out === text ? null : out;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Shell
// ---------------------------------------------------------------------------

/** Insert `#!/usr/bin/env <interp>` when the buffer has no shebang. */
export function shellEnsureShebang(text: string, interp = "bash"): string | null {
  try {
    if (!text.trim()) return null;
    const first = text.split("\n", 1)[0] ?? "";
    if (first.startsWith("#!")) return null;
    const clean = String(interp || "bash").replace(/[^A-Za-z0-9_+-]+/g, "") || "bash";
    return `#!/usr/bin/env ${clean}\n${text}`;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Dockerfile (via datafmt's structural parse)
// ---------------------------------------------------------------------------

/** One-line human summary: bases, stages, RUN/COPY counts, ports. */
export function dockerSummary(text: string, path: string): string | null {
  try {
    const info = parseDockerfile(text, path);
    if (info.isIgnoreFile) {
      return info.patterns.length ? `${info.patterns.length} ignore patterns` : null;
    }
    if (!info.stages.length && !info.runs.length && !info.copies.length) return null;
    const parts: string[] = [];
    if (info.stages.length) {
      parts.push(info.stages.map((s) => `FROM ${s.base}${s.name ? ` AS ${s.name}` : ""}`).join(" | "));
    }
    const counts: string[] = [];
    if (info.runs.length) counts.push(`${info.runs.length} RUN`);
    if (info.copies.length) counts.push(`${info.copies.length} COPY/ADD`);
    if (info.envs.length) counts.push(`${info.envs.length} ENV/ARG`);
    if (counts.length) parts.push(counts.join(" · "));
    if (info.exposes.length) parts.push(`EXPOSE ${info.exposes.join(", ")}`);
    return parts.join(" · ") || null;
  } catch { return null; }
}

/** Compose file -> one-line summary: service count + images, volumes. */
export function composeSummary(text: string): string | null {
  try {
    const info = parseComposeOverview(text);
    if (!info.services.length) return null;
    const parts: string[] = [
      `${info.services.length} service${info.services.length === 1 ? "" : "s"}`,
    ];
    const images = info.services.filter((s) => s.image).map((s) => `${s.name}: ${s.image}`);
    if (images.length) parts.push(images.slice(0, 5).join(" | "));
    if (info.volumes.length) parts.push(`${info.volumes.length} volumes`);
    if (info.networks.length) parts.push(`${info.networks.length} networks`);
    return parts.join(" · ");
  } catch { return null; }
}

/** Compose file -> one image reference per line (for `docker pull`). */
export function composeImages(text: string): string | null {
  try {
    const images = parseComposeOverview(text).services.map((s) => s.image).filter(Boolean);
    return images.length ? [...new Set(images)].join("\n") : null;
  } catch { return null; }
}

/** Remove byte-identical duplicate data rows (header kept). Null when none. */
export function csvDedupeRows(text: string, headerRow = true): string | null {
  try {
    const table = parseCsv(text);
    if (!table.rows.length) return null;
    const header = headerRow ? table.rows[0] : null;
    const body = headerRow ? table.rows.slice(1) : table.rows;
    const seen = new Set<string>();
    let dropped = 0;
    const kept = body.filter((r) => {
      const k = r.join("");
      if (seen.has(k)) {
        dropped++;
        return false;
      }
      seen.add(k);
      return true;
    });
    if (!dropped) return null;
    const rows = header ? [header, ...kept] : kept;
    return rows.map((r) => r.map((c) => csvField(c, table.delimiter)).join(table.delimiter)).join("\n");
  } catch { return null; }
}

/** String grid -> delimited text with minimal quoting. Null when empty. */
export function csvRowsToText(rows: string[][], delim: string): string | null {
  try {
    if (!rows.length) return null;
    return rows.map((r) => r.map((c) => csvField(c, delim)).join(delim)).join("\n");
  } catch { return null; }
}

/** Markdown -> plain text: strip fences, markers, links and tables. */
export function mdToText(text: string): string | null {
  try {
    if (!text.trim()) return null;
    const lines = text.split("\n");
    let fenced = false;
    let stripped = 0;
    const out: (string | null)[] = lines.map((raw) => {
      if (/^```/.test(raw.trim())) {
        fenced = !fenced;
        stripped++;
        return null; // fence markers are dropped entirely
      }
      if (fenced) return raw;
      let l = raw;
      const before = l;
      l = l.replace(/^(\s{0,3})(#{1,6})\s+/, "$1");
      l = l.replace(/^(\s*>+\s?)+/, "");
      l = l.replace(/^\s*([-*+]|\d+[.)])\s+/, "");
      // Table delimiter row (`|---|---|`): drop it, keep content rows.
      if (/^\|?(\s*:?-+:?\s*\|)+\s*$/.test(l) && /-/.test(l)) {
        stripped++;
        return null;
      }
      l = l.replace(/^(\|.*\|)\s*$/, (m) => m.split("|").slice(1, -1).map((c) => c.trim()).join(" | "));
      l = l.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
      l = l.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
      l = l.replace(/(`{1,3})([^`]*)\1/g, "$2");
      l = l.replace(/(\*\*|__)(.*?)\1/g, "$2");
      l = l.replace(/(^|[^*\w])\*([^*\n]+)\*/g, "$1$2");
      l = l.replace(/(^|[^_\w])_([^_\n]+)_/g, "$1$2");
      l = l.replace(/~~(.*?)~~/g, "$1");
      l = l.replace(/^\s*([-*_])(\s*\1){2,}\s*$/, "");
      if (l !== before) stripped++;
      return l;
    });
    if (!stripped) return null;
    return out
      .filter((l): l is string => l !== null)
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim() || null;
  } catch { return null; }
}

/** INI buffer -> block-style TOML. Values stay strings unless they already
 *  look like TOML numbers/booleans. Null when empty or converting fails. */
export function iniToToml(text: string): string | null {
  try {
    const info = parseIniOverview(text);
    const total = info.rootKeys.length + info.sections.reduce((a, s) => a + s.keys.length, 0);
    if (!total) return null;
    const tomlScalar = (v: string): string => {
      const t = v.trim();
      if (/^(true|false)$/.test(t)) return t;
      if (/^[+-]?(\d[\d_]*(\.\d[\d_]*)?([eE][+-]?\d+)?)$/.test(t)) return t.replace(/_/g, "");
      return `"${t.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
    };
    const lines: string[] = [];
    for (const p of info.rootKeys) lines.push(`${p.key} = ${tomlScalar(p.value)}`);
    for (const s of info.sections) {
      if (lines.length) lines.push("");
      lines.push(`[${s.name}]`);
      for (const p of s.keys) lines.push(`${p.key} = ${tomlScalar(p.value)}`);
    }
    return lines.join("\n");
  } catch { return null; }
}

/** Dockerfile -> runnable shell: shebang + set -e + every RUN step.
 *  Continuations were already joined by the structural parse. */
export function dockerfileRunScript(text: string, path: string): string | null {
  try {
    const runs = parseDockerfile(text, path).runs;
    if (!runs.length) return null;
    return `#!/bin/sh\nset -e\n\n${runs.map((r) => r.text).join("\n")}\n`;
  } catch { return null; }
}

/** Dockerfile buffer -> dotenv `KEY=value` lines from `ENV` instructions.
 *  Handles `ENV K=v K2="v 2"` pairs and the legacy `ENV KEY value` form.
 *  Null when no convertible pairs exist. */
export function dockerEnvToDotenv(text: string): string | null {
  try {
    const out: string[] = [];
    for (const raw of text.split(/\r?\n/)) {
      const t = raw.trim();
      if (!/^ENV\s+/i.test(t)) continue;
      const rest = t.replace(/^ENV\s+/i, "");
      let any = false;
      const re = /([A-Za-z_][\w.-]*)=("[^"]*"|'[^']*'|[^\s]+)/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(rest)) !== null) {
        out.push(`${m[1]}=${m[2]}`);
        any = true;
      }
      if (!any) {
        const lm = /^([A-Za-z_][\w.-]*)\s+(.+)$/.exec(rest);
        if (lm) out.push(`${lm[1]}=${lm[2].trim()}`);
      }
    }
    return out.length ? out.join("\n") : null;
  } catch { return null; }
}

/** Python variable file -> Robot Framework *** Variables *** rows.
 *  `${NAME}    value` per variable, display values verbatim. */
export function pyVarsToRobot(text: string): string | null {
  try {
    const vars = parsePyVariables(text).vars;
    if (!vars.length) return null;
    return vars.map((v) => `\${${v.name}}    ${v.value}`).join("\n");
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Excel grids (string grids from datafmt.cellsToGrid)
// ---------------------------------------------------------------------------

/** String grid -> CSV text (quotes + quoting fixed). */
export function xlsxGridToCsv(grid: string[][]): string | null {
  try {
    if (!grid.length) return null;
    return grid.map((r) => r.map((c) => csvField(c, ",")).join(",")).join("\n");
  } catch { return null; }
}

/** String grid -> GitHub-flavoured Markdown table. */
export function xlsxGridToMarkdown(grid: string[][], headerRow = true): string | null {
  try {
    if (!grid.length) return null;
    const header = headerRow ? grid[0] : null;
    const body = headerRow ? grid.slice(1) : grid;
    const cols = Math.max(header?.length ?? 0, ...body.map((r) => r.length), 0);
    if (!cols) return null;
    const head = header && header.some((h) => h.trim() !== "")
      ? header.map((h) => h.trim())
      : Array.from({ length: cols }, (_, i) => `Column ${i + 1}`);
    const pad = (r: string[]): string[] => Array.from({ length: cols }, (_, i) => (r[i] ?? "").replace(/\|/g, "\\|").replace(/\n/g, " "));
    return [
      `| ${pad(head).join(" | ")} |`,
      `| ${Array.from({ length: cols }, () => "---").join(" | ")} |`,
      ...body.map((r) => `| ${pad(r).join(" | ")} |`),
    ].join("\n");
  } catch { return null; }
}

/** String grid -> JSON array (first row = keys when headerRow and non-empty). */
export function xlsxGridToJson(grid: string[][], headerRow = true): string | null {
  try {
    if (!grid.length) return null;
    const header = headerRow ? grid[0] : null;
    const body = headerRow ? grid.slice(1) : grid;
    const cols = Math.max(header?.length ?? 0, ...body.map((r) => r.length), 0);
    if (!cols) return null;
    const keys = header && header.some((h) => h.trim() !== "")
      ? header.map((h, i) => h.trim() || `column${i + 1}`)
      : Array.from({ length: cols }, (_, i) => `column${i + 1}`);
    return JSON.stringify(
      body.map((r) => {
        const o: Record<string, string> = {};
        for (let i = 0; i < cols; i++) o[keys[i]] = r[i] ?? "";
        return o;
      }),
      null,
      2,
    );
  } catch { return null; }
}

/** Python variable file -> pretty JSON (name -> value). String values are
 *  unquoted (common escapes decoded); other types keep their source text
 *  verbatim. Null when no variables found. */
export function pyVarsToJson(text: string): string | null {
  try {
    const info = parsePyVariables(text);
    if (!info.vars.length) return null;
    const o: Record<string, string> = {};
    for (const v of info.vars) {
      o[v.name] = v.vtype === "str" ? unquotePyString(v.value) : v.value;
    }
    return JSON.stringify(o, null, 2);
  } catch { return null; }
}

function unquotePyString(raw: string): string {
  let s = raw.trim().replace(/^[rubfRUBF]+(?=['"])/, "");
  const q3 = s.startsWith('"""') ? '"""' : s.startsWith("'''") ? "'''" : null;
  if (q3 && s.endsWith(q3) && s.length >= 6) {
    s = s.slice(3, -3);
  } else if (s.length >= 2 && ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'")))) {
    s = s.slice(1, -1);
  } else {
    return s;
  }
  return s
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "\t")
    .replace(/\\r/g, "\r")
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");
}

// ---------------------------------------------------------------------------
// TOML / INI sorting (text-level block reorder; see yamlSortTopLevel).
// ---------------------------------------------------------------------------

/** TOML buffer -> block-sorted text (tables and top-level keys A-Z).
 *  Consecutive `[[array]]` elements stay together in file order (reordering
 *  them would change array semantics). Null when already sorted or when the
 *  document mixes in unsortable content. */
export function tomlSortTopLevel(text: string): string | null {
  try {
    const lines = text.split("\n");
    const docs: string[][] = [[]];
    for (const l of lines) {
      if (/^\s*---(\s+|$)/.test(l) && docs[docs.length - 1].length > 0) docs.push([]);
      docs[docs.length - 1].push(l);
    }
    let changed = false;
    const outDocs = docs.map((doc) => {
      let pre = 0;
      while (pre < doc.length && (doc[pre].trim() === "" || /^\s*#/.test(doc[pre]))) pre++;
      const head = doc.slice(0, pre);
      const rest = doc.slice(pre);
      if (!rest.length) return doc;
      let end = rest.length;
      while (end > 0 && rest[end - 1].trim() === "") end--;
      const footer = rest.slice(end);
      const core = rest.slice(0, end);
      if (!core.length) return doc;
      // Join bracket-balanced continuations so multi-line values sort whole.
      const chunks: string[] = [];
      {
        let buf = "";
        let depth = 0;
        let q: string | null = null;
        for (const raw of core) {
          buf += (buf ? "\n" : "") + raw;
          for (let k = 0; k < raw.length; k++) {
            const c = raw[k];
            if (q) {
              if (q.length === 3) {
                if (raw.startsWith(q, k)) {
                  q = null;
                  k += 2;
                }
              } else if (c === "\\") k++;
              else if (c === q) q = null;
            } else if (c === "#") {
              break;
            } else if (c === '"' || c === "'") {
              if (raw.startsWith(c.repeat(3), k)) {
                q = c.repeat(3);
                k += 2;
              } else q = c;
            } else if (c === "[" || c === "{") depth++;
            else if (c === "]" || c === "}") depth = Math.max(0, depth - 1);
          }
          const continued = /\\\s*$/.test(raw) && !q;
          if (depth === 0 && !q && !continued) {
            chunks.push(buf);
            buf = "";
          }
        }
        if (buf) chunks.push(buf);
      }
      type Item = { kind: "key"; key: string; text: string } | { kind: "other"; text: string };
      type Section = { name: string | null; array: boolean; items: Item[] };
      const sections: Section[] = [];
      let cur: Section | null = null;
      const sectionFor = (): Section => {
        if (!cur) {
          cur = { name: null, array: false, items: [] };
          sections.push(cur);
        }
        return cur;
      };
      const unquoteKey = (k: string): string => {
        const t = k.trim();
        if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
        return t;
      };
      for (const ch of chunks) {
        const oneLine = ch.split("\n", 1)[0] ?? "";
        const t = oneLine.trim();
        if (t === "" || t.startsWith("#")) {
          sectionFor().items.push({ kind: "other", text: ch });
          continue;
        }
        const am = /^\[\[\s*([^\]]+?)\s*\]\]/.exec(t);
        const tm = /^\[\s*([^\]]+?)\s*\]/.exec(t);
        if ((am || tm) && stripHashComment(ch).trim().endsWith(am ? "]]" : "]")) {
          const name = (am?.[1] ?? tm?.[1] ?? "").trim();
          if (!name || !/^([A-Za-z0-9_][\w.-]*|"[^"]*"|'[^']*')(\s*\.\s*([A-Za-z0-9_][\w.-]*|"[^"]*"|'[^']*'))*$/.test(name)) return doc;
          cur = { name, array: !!am, items: [{ kind: "other", text: ch }] };
          sections.push(cur);
          continue;
        }
        const km = /^([A-Za-z0-9_][A-Za-z0-9_.-]*|"[^"\n]*"|'[^'\n]*')\s*=/.exec(t);
        if (km) {
          sectionFor().items.push({ kind: "key", key: unquoteKey(km[1]), text: ch });
          continue;
        }
        return doc; // unsortable content — leave the document alone
      }
      if (!sections.some((s) => s.items.some((i) => i.kind === "key"))) return doc;
      // Sort keys within each section (stable).
      for (const s of sections) {
        const keys = s.items.filter((i): i is { kind: "key"; key: string; text: string } => i.kind === "key");
        if (keys.length < 2) continue;
        const order = keys.map((_, i) => i).sort((p, q) => keys[p].key.localeCompare(keys[q].key));
        if (order.every((ix, i) => keys[ix] === keys[i])) continue;
        changed = true;
        const keyTexts = order.map((ix) => keys[ix].text);
        let ki = 0;
        s.items = s.items.map((i) => (i.kind === "key" ? { kind: "key" as const, key: i.key, text: keyTexts[ki++] } : i));
      }
      // Sort table sections by name (root section pinned first; consecutive
      // same-name [[array]] sections fold into one unit, order preserved).
      const units: Section[][] = [];
      for (const s of sections) {
        if (s.name === null) {
          units.push([s]);
          continue;
        }
        const last = units[units.length - 1];
        if (s.array && last && last[0].array && last[0].name === s.name) last.push(s);
        else units.push([s]);
      }
      const rootUnits = units.filter((u) => u[0].name === null);
      const tableUnits = units.filter((u) => u[0].name !== null);
      const sortedTables = [...tableUnits].sort((a, b) => (a[0].name as string).localeCompare(b[0].name as string));
      if (sortedTables.some((u, i) => u !== tableUnits[i])) changed = true;
      if (!changed) return doc;
      const ordered = [...rootUnits, ...sortedTables];
      return [...head, ...ordered.flatMap((u) => u.flatMap((s) => s.items.map((i) => i.text))), ...footer];
    });
    if (!changed) return null;
    return outDocs.map((d) => d.join("\n")).join("\n");
  } catch { return null; }
}

/** INI buffer -> sorted text (sections A-Z, keys A-Z within each block).
 *  Null when already sorted or empty. Comment/blank/continuation lines stay
 *  attached to their block; only key lines trade places. */
export function iniSortTopLevel(text: string): string | null {
  try {
    const lines = text.split("\n");
    let pre = 0;
    while (pre < lines.length && (lines[pre].trim() === "" || /^\s*[;#]/.test(lines[pre]))) pre++;
    const head = lines.slice(0, pre);
    const rest = lines.slice(pre);
    if (!rest.length) return null;
    let end = rest.length;
    while (end > 0 && rest[end - 1].trim() === "") end--;
    const footer = rest.slice(end);
    const core = rest.slice(0, end);
    if (!core.length) return null;
    type Block = { name: string | null; lines: string[]; slots: number[]; keys: string[] };
    const blocks: Block[] = [];
    let cur: Block = { name: null, lines: [], slots: [], keys: [] };
    blocks.push(cur);
    for (const l of core) {
      const sm = /^\[([^\]]+)\]/.exec(l.trim());
      if (sm && !/^\s/.test(l)) {
        cur = { name: sm[1].trim(), lines: [l], slots: [], keys: [] };
        blocks.push(cur);
        continue;
      }
      const km = /^([^=:]+?)\s*[:=]/.exec(l.trim());
      if (km && !/^\s/.test(l)) {
        cur.keys.push(km[1].trim());
        cur.slots.push(cur.lines.length);
        cur.lines.push(l);
        continue;
      }
      // Comments, blanks and continuations stay exactly where they are.
      cur.lines.push(l);
    }
    if (!blocks.some((b) => b.keys.length)) return null;
    let changed = false;
    const sortedBlocks = [...blocks].sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
    // The root block ("") sorts first naturally — verify against that.
    if (sortedBlocks.some((b, i) => b !== blocks[i])) changed = true;
    const rebuilt = sortedBlocks.map((b) => {
      if (b.keys.length < 2) return b.lines;
      const order = b.keys.map((_, i) => i).sort((p, q) => b.keys[p].localeCompare(b.keys[q]));
      if (order.every((ix, i) => b.slots[ix] === b.slots[i])) return b.lines;
      changed = true;
      const keyLines = order.map((ix) => b.lines[b.slots[ix]]);
      const next = [...b.lines];
      b.slots.forEach((s, i) => { next[s] = keyLines[i]; });
      return next;
    });
    if (!changed) return null;
    return [...head, ...rebuilt.flatMap((b) => b), ...footer].join("\n");
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Cross-format converters (built by chaining the single-format transforms).
// ---------------------------------------------------------------------------

/** XML -> YAML via JSON (attributes become `@key`, repeats become lists). */
export function xmlToYaml(text: string): string | null {
  try {
    const j = xmlToJson(text);
    if (j == null) return null;
    return jsonToYaml(j);
  } catch { return null; }
}

/** TOML -> YAML via JSON. */
export function tomlToYaml(text: string): string | null {
  try {
    const j = tomlToJson(text);
    if (j == null) return null;
    return jsonToYaml(j);
  } catch { return null; }
}

/** INI -> YAML via JSON. */
export function iniToYaml(text: string): string | null {
  try {
    const j = iniToJson(text);
    if (j == null) return null;
    return jsonToYaml(j);
  } catch { return null; }
}

/** Python variable file -> dotenv `NAME=value` lines (strings unquoted). */
export function pyVarsToEnv(text: string): string | null {
  try {
    const vars = parsePyVariables(text).vars;
    if (!vars.length) return null;
    return vars
      .map((v) => {
        const val = v.vtype === "str" ? unquotePyString(v.value) : v.value;
        const oneLine = val.replace(/\s+/g, " ").trim();
        return /^[A-Za-z0-9_ .:/+@-]+$/.test(oneLine) ? `${v.name}=${oneLine}` : `${v.name}="${oneLine.replace(/"/g, '\\"')}"`;
      })
      .join("\n");
  } catch { return null; }
}

/** requirements.txt -> `pip install ...` one-liner. */
export function requirementsInstallCmd(text: string): string | null {
  try {
    const info = parseRequirements(text);
    if (!info.reqs.length) return null;
    const items = info.reqs.flatMap((r) => {
      if (r.spec === "(editable)") return [];
      const s = r.spec.replace(/\s*;\s*/g, "; ").trim();
      return [`${r.name}${s}`];
    });
    if (!items.length) return null;
    return `pip install ${items.join(" ")}`;
  } catch { return null; }
}
