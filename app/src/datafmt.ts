// Pure data-format helpers (no DOM, no Tauri): CSV parsing, Excel cell
// references + serial dates, XML entity unescaping. Covered by node tests.
import { walkXml } from "./minixml";

export type CsvTable = {
  rows: string[][];
  delimiter: string;
  truncated: boolean;
};

const DELIMS = [",", ";", "\t", "|", ":"] as const;

function detectDelimiter(line: string): string {
  let best = ",";
  let bestCount = -1;
  for (const d of DELIMS) {
    // naive count on the raw line is fine for detection (quotes rarely flip it)
    const count = line.split(d).length - 1;
    if (count > bestCount) {
      bestCount = count;
      best = d;
    }
  }
  return bestCount > 0 ? best : ",";
}

/** RFC-4180-ish parse: quotes, doubled quotes, CRLF/LF inside quotes. */
export function parseCsv(text: string, maxRows = 2000, maxCols = 100): CsvTable {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delim = detectDelimiter(firstLine);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let truncated = false;
  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    pushField();
    if (row.length === 1 && row[0] === "" && rows.length > 0) {
      // skip blank lines (but keep a single leading blank like other tools)
      row = [];
      return;
    }
    rows.push(row.slice(0, maxCols));
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === delim) {
      pushField();
    } else if (c === "\r") {
      if (text[i + 1] === "\n") i++;
      pushRow();
    } else if (c === "\n") {
      pushRow();
    } else {
      field += c;
    }
    if (rows.length >= maxRows) {
      truncated = true;
      break;
    }
  }
  if (!truncated && (field !== "" || row.length > 0)) pushRow();
  return { rows, delimiter: delim, truncated };
}

/** 0 -> A, 25 -> Z, 26 -> AA … */
export function colIndexToLetters(i: number): string {
  let s = "";
  let n = i;
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

/** "C5" -> { row: 4, col: 2 } (0-based). Returns null when unparseable. */
export function cellRefToIndices(ref: string): { row: number; col: number } | null {
  const m = /^([A-Za-z]+)(\d+)$/.exec(ref.trim());
  if (!m) return null;
  let col = 0;
  for (const ch of m[1].toUpperCase()) col = col * 26 + (ch.charCodeAt(0) - 64);
  return { row: parseInt(m[2], 10) - 1, col: col - 1 };
}

/**
 * Excel serial date -> { y, m, d, hasTime }. Handles the 1900 system
 * (incl. the Lotus 12345 leap-year quirk via the 1899-12-30 epoch) and 1904.
 */
export function excelSerialToParts(serial: number, date1904 = false): { y: number; m: number; d: number; hasTime: boolean } {
  const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const ms = Math.round(serial * 86400000);
  const dt = new Date(epoch + ms);
  return {
    y: dt.getUTCFullYear(),
    m: dt.getUTCMonth() + 1,
    d: dt.getUTCDate(),
    hasTime: Math.abs(serial % 1) > 1e-9,
  };
}

export function formatExcelDate(serial: number, date1904 = false, withTime = true): string {
  const p = excelSerialToParts(serial, date1904);
  const pad = (n: number) => String(n).padStart(2, "0");
  const date = `${p.y}-${pad(p.m)}-${pad(p.d)}`;
  if (!withTime || !p.hasTime) return date;
  const totalSecs = Math.round((serial % 1) * 86400);
  const hh = Math.floor(totalSecs / 3600);
  const mm = Math.floor((totalSecs % 3600) / 60);
  const ss = totalSecs % 60;
  return `${date} ${pad(hh)}:${pad(mm)}:${pad(ss)}`;
}

const BUILTIN_DATE_FMTS = new Set([
  14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36,
  45, 46, 47, 50, 57,
]);

/** Heuristic: does an Excel number-format code render as a date/time? */
export function isDateNumFmt(code: string | undefined, numFmtId: number | undefined): boolean {
  if (numFmtId !== undefined && BUILTIN_DATE_FMTS.has(numFmtId)) return true;
  if (!code) return false;
  // Strip quoted literals, bracket sections ([Red], [$-409], [h]) and escapes.
  const stripped = code
    .replace(/"[^"]*"/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\\(.)/g, "$1");
  // Only the first section matters for positive numbers.
  const first = stripped.split(";")[0];
  // Date/time placeholders present and no number placeholders alongside
  // (a code like `0.0" days"` is a number, not a date).
  return /[dmyhs]/i.test(first) && !/[0?#]/.test(first);
}

// ---------------------------------------------------------------------------
// Markdown -> safe HTML (dependency-free, GFM-ish subset). Raw HTML in the
// source is ESCAPED (never passed through) and javascript:/data: link
// targets are dropped, so the output is safe for dangerouslySetInnerHTML.
// ---------------------------------------------------------------------------

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function sanitizeUrl(url: string): string | null {
  const u = url.trim();
  if (u === "") return null;
  const m = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(u);
  if (m) {
    const scheme = m[1].toLowerCase();
    if (scheme !== "http" && scheme !== "https" && scheme !== "mailto") return null;
  }
  return u.replace(/"/g, "&quot;");
}

/** Inline formatting over already-escaped text. Code spans and links are
 * stashed in placeholders first so emphasis can never match inside them. */
function renderInline(src: string): string {
  const holders: string[] = [];
  const stash = (html: string): string => {
    holders.push(html);
    return `\u0000${holders.length - 1}\u0000`;
  };
  // 1. Code spans.
  let s = src.replace(/`([^`\n]+)`/g, (_m, c: string) => stash(`<code>${c}</code>`));
  // 2. Images (http(s) only; anything else degrades to alt text).
  s = s.replace(/!\[([^\]]*)\]\(((?:[^()\s]|\([^)]*\))*)(?:\s+"[^"]*")?\)/g, (_m, alt: string, url: string) => {
    const safe = sanitizeUrl(url);
    if (!safe || !/^https?:/i.test(safe)) return alt;
    return stash(`<img src="${safe}" alt="${alt}"/>`);
  });
  // 3. Links + autolinks.
  s = s.replace(/\[([^\]]*)\]\(((?:[^()\s]|\([^)]*\))*)(?:\s+"[^"]*")?\)/g, (_m, text: string, url: string) => {
    const safe = sanitizeUrl(url);
    if (!safe) return text;
    return stash(`<a href="${safe}">${text || safe}</a>`);
  });
  s = s.replace(/&lt;(https?:[^<>\s]+)&gt;/g, (_m, url: string) => stash(`<a href="${url}">${url}</a>`));
  // 4. Strikethrough.
  s = s.replace(/~~(?=\S)(.+?)(?<=\S)~~/g, "<del>$1</del>");
  // 5. Emphasis via delimiter matching (handles **bold *both*** nesting).
  s = renderEmphasis(s);
  // 6. Restore stashed spans/links.
  s = s.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => holders[parseInt(i, 10)] ?? "");
  return s;
}

type EmNode =
  | { kind: "text"; text: string }
  | { kind: "delim"; char: "*" | "_"; len: number; canOpen: boolean; canClose: boolean }
  | { kind: "tag"; html: string };

/** CommonMark-lite emphasis: match closers left-to-right against the nearest
 * unmatched opener, consuming 2 chars for <strong> when both sides allow it. */
function renderEmphasis(s: string): string {
  const nodes: EmNode[] = [];
  const isSpace = (c: string): boolean => c === " " || c === "\t" || c === "\n" || c === "";
  const isAlnum = (c: string): boolean => /[A-Za-z0-9]/.test(c);
  const re = /([*_]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) !== null) {
    if (m.index > last) nodes.push({ kind: "text", text: s.slice(last, m.index) });
    const seq: string = m[0];
    const char = (seq[0] === "*" ? "*" : "_") as "*" | "_";
    const before = m.index === 0 ? "" : s[m.index - 1];
    const after = m.index + seq.length >= s.length ? "" : s[m.index + seq.length];
    let canOpen = !isSpace(after);
    let canClose = !isSpace(before);
    if (char === "_") {
      if (before !== "" && isAlnum(before)) canOpen = false;
      if (after !== "" && isAlnum(after)) canClose = false;
    }
    nodes.push({ kind: "delim", char, len: seq.length, canOpen, canClose });
    last = m.index + seq.length;
  }
  if (last < s.length) nodes.push({ kind: "text", text: s.slice(last) });

  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].kind !== "delim") continue;
    let ci = i;
    for (;;) {
      const cn = nodes[ci];
      if (cn.kind !== "delim" || !cn.canClose || cn.len === 0) break;
      let j = -1;
      for (let k = ci - 1; k >= 0; k--) {
        const o = nodes[k];
        if (o.kind === "delim" && o.char === cn.char && o.canOpen && o.len > 0) {
          j = k;
          break;
        }
      }
      if (j < 0) break;
      const opener = nodes[j] as { kind: "delim"; char: "*" | "_"; len: number; canOpen: boolean; canClose: boolean };
      const strong = opener.len >= 2 && cn.len >= 2;
      const use = strong ? 2 : 1;
      opener.len -= use;
      cn.len -= use;
      const tag = strong ? "strong" : "em";
      const openBits: EmNode[] = [
        ...(opener.len > 0
          ? [{ kind: "delim", char: opener.char, len: opener.len, canOpen: opener.canOpen, canClose: opener.canClose } as EmNode]
          : []),
        { kind: "tag", html: `<${tag}>` },
      ];
      nodes.splice(j, 1, ...openBits);
      ci += openBits.length - 1; // closer shifted right
      const closeBits: EmNode[] = [
        { kind: "tag", html: `</${tag}>` },
        ...(cn.len > 0
          ? [{ kind: "delim", char: cn.char, len: cn.len, canOpen: cn.canOpen, canClose: cn.canClose } as EmNode]
          : []),
      ];
      nodes.splice(ci, 1, ...closeBits);
      if (cn.len === 0) break;
      ci += 1; // continue with the closer remainder
    }
    i = ci;
  }
  return nodes
    .map((n) => {
      if (n.kind === "text") return n.text;
      if (n.kind === "tag") return n.html;
      return n.char.repeat(n.len);
    })
    .join("");
}

function splitTableRow(line: string): string[] {
  let t = line.trim();
  if (t.startsWith("|")) t = t.slice(1);
  if (t.endsWith("|")) t = t.slice(0, -1);
  // Split on unescaped pipes.
  const cells: string[] = [];
  let cur = "";
  for (let i = 0; i < t.length; i++) {
    if (t[i] === "\\" && i + 1 < t.length && (t[i + 1] === "|" || t[i + 1] === "\\")) {
      cur += t[i + 1];
      i++;
    } else if (t[i] === "|") {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += t[i];
    }
  }
  cells.push(cur.trim());
  return cells;
}

function isDelimRow(line: string): string[] | null {
  const cells = splitTableRow(line);
  if (!cells.length) return null;
  const aligns: string[] = [];
  for (const c of cells) {
    const m = /^:?-+:?$/.exec(c.replace(/\s/g, ""));
    if (!m) return null;
    const t = c.replace(/\s/g, "");
    aligns.push(t.startsWith(":") && t.endsWith(":") ? "center" : t.endsWith(":") ? "right" : t.startsWith(":") ? "left" : "");
  }
  return aligns;
}

/** Render one block-level chunk; returns [html, nextIndex]. */
export function renderMarkdown(src: string): string {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let i = 0;


  while (i < lines.length) {
    const line = lines[i];
    // Fenced code.
    const fence = /^```(\w*)\s*$/.exec(line);
    if (fence) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      i++; // consume closing fence (or EOF)
      const cls = fence[1] ? ` class="language-${escapeHtml(fence[1])}"` : "";
      out.push(`<pre><code${cls}>${escapeHtml(buf.join("\n"))}</code></pre>`);
      continue;
    }
    // ATX heading.
    const h = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (h && h[2] !== "") {
      out.push(`<h${h[1].length}>${renderInline(escapeHtml(h[2]))}</h${h[1].length}>`);
      i++;
      continue;
    }
    // Horizontal rule.
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push("<hr/>");
      i++;
      continue;
    }
    // Blockquote (flatten nesting, parse inner as markdown).
    if (/^\s*>/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${renderMarkdown(buf.join("\n"))}</blockquote>`);
      continue;
    }
    // Table (header + delimiter row).
    if (line.includes("|")) {
      const aligns = i + 1 < lines.length ? isDelimRow(lines[i + 1]) : null;
      if (aligns) {
        const head = splitTableRow(line);
        const rows: string[][] = [];
        i += 2;
        while (i < lines.length && lines[i].trim() !== "" && lines[i].includes("|")) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        const n = Math.max(head.length, aligns.length);
        const a = (k: number) => (aligns[k] ? ` align="${aligns[k]}"` : "");
        let t = `<table class="pv-table"><thead><tr>${head.map((c, k) => `<th${a(k)}>${renderInline(escapeHtml(c))}</th>`).join("")}</tr></thead><tbody>`;
        for (const r of rows) {
          t += `<tr>${Array.from({ length: n }, (_, k) => `<td${a(k)}>${renderInline(escapeHtml(r[k] ?? ""))}</td>`).join("")}</tr>`;
        }
        out.push(t + "</tbody></table>");
        continue;
      }
    }
    // List.
    if (/^(\s*)([-*+]|\d+[.)])\s+/.test(line)) {
      // Collect flat items with indents, then nest.
      type Raw = { indent: number; ordered: boolean; text: string[] };
      const flat: Raw[] = [];
      while (i < lines.length) {
        const m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[i]);
        if (!m) break;
        flat.push({ indent: m[1].replace(/\t/g, "    ").length, ordered: /^\d/.test(m[2]), text: [m[3]] });
        i++;
        while (i < lines.length && lines[i].trim() !== "" && !/^(\s*)([-*+]|\d+[.)])\s+/.test(lines[i]) && !/^(#{1,6}\s+|```|>)/.test(lines[i]) && !lines[i].includes("|")) {
          flat[flat.length - 1].text.push(lines[i].trim());
          i++;
        }
      }
      const buildItems = (items: Raw[], from: number, minIndent: number): [string, number] => {
        let html = "";
        let k = from;
        const tag = items[from]?.ordered ? "ol" : "ul";
        while (k < items.length && items[k].indent >= minIndent) {
          const it = items[k];
          // children = following items with greater indent
          let l = k + 1;
          while (l < items.length && items[l].indent > it.indent) l++;
          let inner = "";
          if (l > k + 1) {
            const [childHtml, next] = buildItems(items, k + 1, it.indent + 1);
            void next;
            inner = childHtml;
            // buildItems consumed k+1..l-1; continue after l
            html += `<li>${renderInline(escapeHtml(it.text.join(" ")))}${inner}</li>`;
            k = l;
          } else {
            html += `<li>${renderInline(escapeHtml(it.text.join(" ")))}</li>`;
            k++;
          }
        }
        // wrap: caller wraps? wrap here per level
        return [`<${tag}>${html}</${tag}>`, k];
      };
      const [listHtml] = buildItems(flat, 0, 0);
      out.push(listHtml);
      continue;
    }
    // Blank line.
    if (line.trim() === "") {
      i++;
      continue;
    }
    // Paragraph (join wrapped lines; two trailing spaces = hard break).
    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,6}\s+|```|>)/.test(lines[i]) &&
      !/^(\s*)([-*+]|\d+[.)])\s+/.test(lines[i]) &&
      !/^\s*([-*_])(\s*\1){2,}\s*$/.test(lines[i]) &&
      !(lines[i].includes("|") && i + 1 < lines.length && isDelimRow(lines[i + 1]))
    ) {
      buf.push(lines[i]);
      i++;
    }
    const para = buf
      .map((l) => (/ {2}$/.test(l) ? renderInline(escapeHtml(l.replace(/ {2}$/, ""))) + "<br/>" : renderInline(escapeHtml(l))))
      .join(" ");
    out.push(`<p>${para}</p>`);
  }
  return out.join("\n");
}
export function unescapeXmlEntities(s: string): string {
  return s
    .replace(/&(lt|gt|amp|quot|apos);/g, (_m, e: string) =>
      e === "lt" ? "<" : e === "gt" ? ">" : e === "amp" ? "&" : e === "quot" ? '"' : "'",
    )
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, n: string) => String.fromCodePoint(parseInt(n, 16)));
}

// ---------------------------------------------------------------------------
// XLSX (Office Open XML spreadsheets). Pure functions over XML text +
// walkXml events — no DOM needed.
// ---------------------------------------------------------------------------

export type XlsxCell = { row: number; col: number; text: string; isDate: boolean };

/** sst shared strings: concatenation of descendant <t> text per <si>. */
export function parseXlsxSharedStrings(xml: string): string[] {
  const out: string[] = [];
  let inSi = false;
  let inT = false;
  let buf = "";
  walkXml(xml, {
    onOpen: (local) => {
      if (local === "si") {
        inSi = true;
        buf = "";
      } else if (local === "t" && inSi) {
        inT = true;
      }
    },
    onText: (t) => {
      if (inSi && inT) buf += t;
    },
    onClose: (local) => {
      if (local === "t") {
        inT = false;
      } else if (local === "si") {
        inSi = false;
        inT = false;
        out.push(unescapeXmlEntities(buf));
      }
    },
  });
  return out;
}

/** workbook.xml sheets: [{ name, rid }]. */
export function parseXlsxWorkbook(xml: string): { name: string; rid: string }[] {
  const sheets: { name: string; rid: string }[] = [];
  walkXml(xml, {
    onOpen: (local, attrs) => {
      if (local === "sheet") sheets.push({ name: attrs["name"] ?? "", rid: attrs["id"] ?? "" });
    },
    onText: () => {},
    onClose: () => {},
  });
  return sheets;
}

/** _rels/.rels: Relationship Id -> resolved part path for worksheet parts.
 * Targets may be package-absolute ("/xl/worksheets/sheet1.xml", as written
 * by Excel/openpyxl) or relative to xl/ — both resolve to "xl/..." paths. */
export function parseXlsxWorkbookRels(xml: string): Map<string, string> {
  const map = new Map<string, string>();
  const resolve = (target: string): string => {
    if (target.startsWith("/")) return target.slice(1);
    const parts: string[] = [];
    for (const s of `xl/${target}`.split("/")) {
      if (!s || s === ".") continue;
      if (s === "..") parts.pop();
      else parts.push(s);
    }
    return parts.join("/");
  };
  walkXml(xml, {
    onOpen: (local, attrs) => {
      if (local === "Relationship" && (attrs["Type"] ?? "").endsWith("/worksheet")) {
        const target = attrs["Target"] ?? "";
        if (target) map.set(attrs["Id"] ?? "", resolve(target));
      }
    },
    onText: () => {},
    onClose: () => {},
  });
  return map;
}

/** styles.xml -> predicate: is cellXfs[xfIndex] a date/time format? */
export function parseXlsxStyles(xml: string): { cellIsDate: (xfIndex: number) => boolean } {
  const codes = new Map<number, string>();
  const xfs: number[] = [];
  let inCellXfs = false;
  walkXml(xml, {
    onOpen: (local, attrs) => {
      if (local === "numFmt") {
        const id = parseInt(attrs["numFmtId"] ?? "-1", 10);
        if (id >= 0) codes.set(id, attrs["formatCode"] ?? "");
      } else if (local === "cellXfs") {
        inCellXfs = true;
      } else if (local === "xf" && inCellXfs) {
        xfs.push(parseInt(attrs["numFmtId"] ?? "0", 10));
      }
    },
    onText: () => {},
    onClose: (local) => {
      if (local === "cellXfs") inCellXfs = false;
    },
  });
  return {
    cellIsDate: (xfIndex: number) => {
      const id = xfs[xfIndex];
      if (id === undefined) return false;
      return isDateNumFmt(codes.get(id), id);
    },
  };
}

/**
 * worksheet XML -> flat cells. Handles: shared/inline strings, numbers,
 * booleans, errors, styled dates (via cellIsDate + date1904).
 */
export function parseXlsxSheet(
  xml: string,
  shared: string[],
  cellIsDate: (xfIndex: number) => boolean,
  date1904 = false,
): XlsxCell[] {
  const cells: XlsxCell[] = [];
  const stack: string[] = [];
  let curRow = -1;
  let lastCol = -1;
  let c: { row: number; col: number; t: string; s: number } | null = null;
  let vText = "";
  let inlineText = "";
  let inV = false;
  let inInlineT = false;

  const flushCell = () => {
    if (!c) return;
    let text = "";
    let isDate = false;
    if (c.t === "s") {
      text = shared[parseInt(vText, 10)] ?? "";
    } else if (c.t === "inlineStr") {
      text = unescapeXmlEntities(inlineText);
    } else if (c.t === "b") {
      text = vText.trim() === "1" ? "TRUE" : "FALSE";
    } else if (c.t === "e") {
      text = vText.trim();
    } else {
      const v = vText.trim();
      if (v !== "" && !Number.isNaN(Number(v)) && cellIsDate(c.s)) {
        text = formatExcelDate(Number(v), date1904);
        isDate = true;
      } else {
        text = v;
      }
    }
    if (text !== "") cells.push({ row: c.row, col: c.col, text, isDate });
    c = null;
  };

  walkXml(xml, {
    onOpen: (local, attrs) => {
      stack.push(local);
      if (local === "row") {
        curRow = attrs["r"] !== undefined ? parseInt(attrs["r"], 10) - 1 : curRow + 1;
        lastCol = -1;
      } else if (local === "c") {
        const ref = attrs["r"] ? cellRefToIndices(attrs["r"]) : null;
        const col = ref ? ref.col : lastCol + 1;
        const row = ref ? ref.row : curRow;
        lastCol = col;
        c = { row, col, t: attrs["t"] ?? "", s: parseInt(attrs["s"] ?? "-1", 10) };
        vText = "";
        inlineText = "";
        inV = false;
        inInlineT = false;
      } else if (local === "v" && c) {
        inV = true;
        vText = "";
      } else if (local === "t" && c && stack.includes("is")) {
        inInlineT = true;
      }
    },
    onText: (t) => {
      if (inV) vText += t;
      else if (inInlineT) inlineText += t;
    },
    onClose: (local) => {
      stack.pop();
      if (local === "v") inV = false;
      else if (local === "t") inInlineT = false;
      else if (local === "c") flushCell();
    },
  });
  return cells;
}

/** Flat cells -> capped string grid for rendering. */
export function cellsToGrid(
  cells: XlsxCell[],
  maxRows = 2000,
  maxCols = 100,
): { grid: string[][]; totalRows: number; totalCols: number; truncated: boolean } {
  let totalRows = 0;
  let totalCols = 0;
  for (const c of cells) {
    if (c.row + 1 > totalRows) totalRows = c.row + 1;
    if (c.col + 1 > totalCols) totalCols = c.col + 1;
  }
  const rows = Math.min(totalRows, maxRows);
  const cols = Math.min(totalCols, maxCols);
  const grid: string[][] = Array.from({ length: rows }, () => new Array<string>(cols).fill(""));
  for (const c of cells) {
    if (c.row < rows && c.col < cols) grid[c.row][c.col] = c.text;
  }
  return { grid, totalRows, totalCols, truncated: totalRows > rows || totalCols > cols };
}

// ---------------------------------------------------------------------------
// DOCX (Office Open XML word processing). Pure functions over XML text.
// ---------------------------------------------------------------------------

export type DocxRun = {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
};

export type DocxPara = {
  kind: "p";
  style: string;
  heading: number; // 0 = normal
  numbered: boolean;
  indent: number;
  runs: DocxRun[];
};

export type DocxTable = { kind: "table"; rows: DocxBlock[][][] };

export type DocxBlock = DocxPara | DocxTable;

type TableCtx = { rows: DocxBlock[][][]; row: DocxBlock[][] | null; cell: DocxBlock[] | null };

/** word/document.xml -> blocks (paragraphs, headings, lists, tables). */
export function parseDocxDocument(xml: string): DocxBlock[] {
  const body: DocxBlock[] = [];
  const tables: TableCtx[] = [];
  const stack: string[] = [];

  let para: DocxPara | null = null;
  let run: (DocxRun & { buf: string }) | null = null;
  let inRPr = false;
  let textTarget: "t" | null = null;
  let textBuf = "";

  const target = (): DocxBlock[] => {
    const top = tables[tables.length - 1];
    if (top && top.cell) return top.cell;
    return body;
  };

  const commitRun = () => {
    if (run && para) {
      const text = unescapeXmlEntities(run.buf);
      if (text !== "") para.runs.push({ ...run, text });
    }
    run = null;
  };

  walkXml(xml, {
    onOpen: (local, attrs) => {
      stack.push(local);
      if (local === "p") {
        para = { kind: "p", style: "", heading: 0, numbered: false, indent: 0, runs: [] };
      } else if (local === "pStyle" && para) {
        para.style = attrs["val"] ?? "";
        const hm = /^Heading\s?([1-9])/i.exec(para.style);
        if (hm) para.heading = parseInt(hm[1], 10);
        else if (/^Title$/i.test(para.style)) para.heading = 1;
      } else if (local === "numPr" && para) {
        para.numbered = true;
      } else if (local === "ilvl" && para) {
        para.indent = parseInt(attrs["val"] ?? "0", 10) || 0;
      } else if (local === "r") {
        run = { text: "", buf: "", bold: false, italic: false, underline: false, strike: false };
      } else if (local === "rPr") {
        inRPr = true;
      } else if (run && inRPr && (local === "b" || local === "bCs")) {
        run.bold = true;
      } else if (run && inRPr && (local === "i" || local === "iCs")) {
        run.italic = true;
      } else if (run && inRPr && local === "u") {
        run.underline = true;
      } else if (run && inRPr && (local === "strike" || local === "dstrike")) {
        run.strike = true;
      } else if (local === "t" && run) {
        textTarget = "t";
        textBuf = "";
      } else if (local === "tab" && run) {
        run.buf += "\t";
      } else if ((local === "br" || local === "cr") && run) {
        run.buf += "\n";
      } else if (local === "noBreakHyphen" && run) {
        run.buf += "-";
      } else if (local === "drawing" && run) {
        run.buf += "[image]";
      } else if (local === "tbl") {
        tables.push({ rows: [], row: null, cell: null });
      } else if (local === "tr") {
        const top = tables[tables.length - 1];
        if (top) top.row = [];
      } else if (local === "tc") {
        const top = tables[tables.length - 1];
        if (top) top.cell = [];
      }
    },
    onText: (t) => {
      if (textTarget === "t") textBuf += t;
    },
    onClose: (local) => {
      stack.pop();
      if (local === "t" && run && textTarget === "t") {
        run.buf += textBuf;
        textTarget = null;
      } else if (local === "rPr") {
        inRPr = false;
      } else if (local === "r") {
        commitRun();
      } else if (local === "p") {
        if (para) {
          const hasText = para.runs.some((r) => r.text.trim() !== "");
          if (hasText || para.heading > 0) target().push(para);
          para = null;
        }
      } else if (local === "tc") {
        const top = tables[tables.length - 1];
        if (top && top.row && top.cell) {
          top.row.push(top.cell);
          top.cell = null;
        }
      } else if (local === "tr") {
        const top = tables[tables.length - 1];
        if (top && top.row) {
          top.rows.push(top.row);
          top.row = null;
        }
      } else if (local === "tbl") {
        const done = tables.pop();
        if (done) target().push({ kind: "table", rows: done.rows });
      }
    },
  });
  return body;
}

