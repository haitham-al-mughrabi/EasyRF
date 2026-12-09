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
      const renderItem = (joined: string, inner: string): string => {
        // GitHub-style task lists: `- [ ] todo` / `- [x] done`.
        const tm = /^\[([ xX])\]\s+([\s\S]*)$/.exec(joined);
        if (tm) {
          const checked = tm[1].toLowerCase() === "x";
          return `<li><input type="checkbox" disabled${checked ? " checked" : ""}/> ${renderInline(escapeHtml(tm[2]))}${inner}</li>`;
        }
        return `<li>${renderInline(escapeHtml(joined))}${inner}</li>`;
      };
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
            html += renderItem(it.text.join(" "), inner);
            k = l;
          } else {
            html += renderItem(it.text.join(" "), "");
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

// ---------------------------------------------------------------------------
// Structured text previews (xml / jsonl / yaml / shell / dockerfile).
// Pure functions over file text — no DOM, covered by node tests.
// ---------------------------------------------------------------------------

/** Very small XML pretty-printer: newline between adjacent tags, indent by depth. */
export function prettyPrintXml(src: string, indent = "  "): string {
  const tokens = src
    .replace(/>\s*</g, ">\n<")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  let depth = 0;
  const out: string[] = [];
  for (const tok of tokens) {
    const isClose = /^<\//.test(tok);
    const isDecl = /^<\?/.test(tok) || /^<!/.test(tok);
    const selfClose = /\/>$/.test(tok);
    if (isClose) depth = Math.max(0, depth - 1);
    out.push(`${indent.repeat(depth)}${tok}`);
    if (!isClose && !selfClose && !isDecl && /^<[^!?/][^>]*>$/.test(tok)) depth += 1;
  }
  return out.join("\n");
}

export type XmlInfo = {
  ok: boolean;
  error: string;
  root: string;
  elements: number;
  attrs: number;
  pretty: string;
};

export function analyzeXml(src: string): XmlInfo {
  const fail = (error: string): XmlInfo => ({ ok: false, error, root: "", elements: 0, attrs: 0, pretty: src });
  if (!src.trim()) return { ok: true, error: "", root: "", elements: 0, attrs: 0, pretty: "" };
  // Strip comments / declarations / CDATA for balance checking.
  const cleaned = src
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "")
    .replace(/<\?[\s\S]*?\?>/g, "");
  const tagRe = /<(\/?)([A-Za-z_][\w:.-]*)([^>]*?)(\/?)>/g;
  const stack: string[] = [];
  let elements = 0;
  let attrs = 0;
  let root = "";
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(cleaned)) !== null) {
    const closing = m[1] === "/";
    const name = m[2];
    const rest = m[3] ?? "";
    const selfClose = m[4] === "/" || /\/\s*$/.test(rest);
    if (closing) {
      const top = stack.pop();
      if (top !== name) return fail(`mismatched closing tag </${name}> (expected </${top ?? "?"}>)`);
    } else if (selfClose) {
      elements += 1;
      if (!root) root = name;
      attrs += (rest.match(/[\w:.-]+\s*=/g) ?? []).length;
    } else {
      if (!root) root = name;
      stack.push(name);
      elements += 1;
      attrs += (rest.match(/[\w:.-]+\s*=/g) ?? []).length;
    }
  }
  if (stack.length) return fail(`unclosed tag <${stack[stack.length - 1]}> (${stack.length} unclosed)`);
  if (!elements) return fail("no elements found");
  return { ok: true, error: "", root, elements, attrs, pretty: prettyPrintXml(src) };
}

// ---------------------------------------------------------------------------
// JSON Lines (one JSON value per line).
// ---------------------------------------------------------------------------

export type JsonlRow = { line: number; ok: boolean; value: unknown; error: string; raw: string };

export function parseJsonLines(text: string, cap = 2000): { rows: JsonlRow[]; valid: number; invalid: number; truncated: boolean; keys: string[] } {
  const lines = text.split(/\r?\n/);
  const rows: JsonlRow[] = [];
  let valid = 0;
  let invalid = 0;
  let truncated = false;
  const keyCounts = new Map<string, number>();
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i] ?? "";
    if (!raw.trim()) continue;
    if (rows.length >= cap) {
      truncated = true;
      break;
    }
    try {
      const value = JSON.parse(raw);
      valid += 1;
      rows.push({ line: i + 1, ok: true, value, error: "", raw });
      if (value && typeof value === "object" && !Array.isArray(value)) {
        for (const k of Object.keys(value as Record<string, unknown>)) keyCounts.set(k, (keyCounts.get(k) ?? 0) + 1);
      }
    } catch (e: unknown) {
      invalid += 1;
      rows.push({ line: i + 1, ok: false, value: null, error: e instanceof Error ? e.message : String(e), raw });
    }
  }
  const keys = [...keyCounts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 20);
  return { rows, valid, invalid, truncated, keys };
}

// ---------------------------------------------------------------------------
// YAML overview (no dependency: top-level keys, docs, basic warnings).
// ---------------------------------------------------------------------------

export type YamlOverview = {
  topKeys: { key: string; line: number }[];
  docs: number;
  lines: number;
  warnings: string[];
};

export function parseYamlOverview(text: string): YamlOverview {
  const lines = text.split(/\r?\n/);
  const topKeys: { key: string; line: number }[] = [];
  const seen = new Map<string, number>();
  const warnings: string[] = [];
  let docs = 0;
  const dupes: string[] = [];
  lines.forEach((raw, i) => {
    const n = i + 1;
    if (/^\s*---\s/.test(raw) || raw.trim() === "---") docs += 1;
    if (/\t/.test(raw) && raw.trim() !== "" && !raw.trim().startsWith("#")) warnings.push(`line ${n}: tab indentation (use spaces)`);
    if (/[ \t]+$/.test(raw)) {
      if (warnings.filter((w) => w.includes("trailing")).length < 3) warnings.push(`line ${n}: trailing whitespace`);
    }
    const m = /^([A-Za-z0-9_][A-Za-z0-9_.-]*)\s*:(?:\s|$)/.exec(raw);
    if (m) {
      const key = m[1];
      if (seen.has(key)) dupes.push(key);
      else {
        seen.set(key, n);
        topKeys.push({ key, line: n });
      }
    }
  });
  for (const d of [...new Set(dupes)].slice(0, 5)) warnings.push(`duplicate top-level key: ${d}`);
  return { topKeys: topKeys.slice(0, 200), docs, lines: lines.length, warnings: warnings.slice(0, 8) };
}

// ---------------------------------------------------------------------------
// Shell scripts (shebang, functions, sourced files, TODOs).
// ---------------------------------------------------------------------------

export type ShellInfo = {
  shebang: string;
  lines: number;
  functions: { name: string; line: number }[];
  sources: { path: string; line: number }[];
  todos: { line: number; text: string }[];
};

export function parseShellScript(text: string): ShellInfo {
  const lines = text.split(/\r?\n/);
  const shebang = lines[0]?.startsWith("#!") ? lines[0].slice(2).trim() : "";
  const functions: ShellInfo["functions"] = [];
  const sources: ShellInfo["sources"] = [];
  const todos: ShellInfo["todos"] = [];
  lines.forEach((raw, i) => {
    const n = i + 1;
    const t = raw.trim();
    const m = /^function\s+([A-Za-z_][\w-]*)/.exec(t) ?? /^([A-Za-z_][\w-]*)\s*\(\s*\)/.exec(t);
    if (m) functions.push({ name: m[1], line: n });
    const s = /^(?:source|\.)\s+([^\s;#]+)/.exec(t);
    if (s) sources.push({ path: s[1], line: n });
    if (/(TODO|FIXME|XXX|HACK|NOTE|BUG)/.test(raw)) todos.push({ line: n, text: raw.trim().slice(0, 160) });
  });
  return { shebang, lines: lines.length, functions: functions.slice(0, 200), sources: sources.slice(0, 100), todos: todos.slice(0, 50) };
}

// ---------------------------------------------------------------------------
// Dockerfiles (+ .dockerignore pattern lists).
// ---------------------------------------------------------------------------

export type DockerStage = { base: string; name: string; line: number };
export type DockerInfo = {
  stages: DockerStage[];
  runs: { line: number; text: string }[];
  copies: { line: number; text: string }[];
  envs: { line: number; text: string }[];
  exposes: string[];
  workdirs: string[];
  entrypoint: string;
  cmd: string;
  patterns: { line: number; text: string }[];
  isIgnoreFile: boolean;
};

export function parseDockerfile(text: string, path: string): DockerInfo {
  const base = path.replace(/\\/g, "/").split("/").pop()?.toLowerCase() ?? "";
  const isIgnoreFile = base === ".dockerignore" || base === ".containerignore";
  const lines = text.split(/\r?\n/);
  // Join line continuations (backslash-newline) so multi-line RUNs stay whole.
  const logical: { text: string; line: number }[] = [];
  let buf = "";
  let start = 1;
  lines.forEach((raw, i) => {
    const n = i + 1;
    const continued = /\\\s*$/.test(raw);
    const part = continued ? raw.replace(/\\\s*$/, "") : raw;
    if (!buf) start = n;
    buf += (buf ? " " : "") + part.trim();
    if (!continued) {
      logical.push({ text: buf, line: start });
      buf = "";
    }
  });
  if (buf) logical.push({ text: buf, line: start });
  const stages: DockerStage[] = [];
  const runs: DockerInfo["runs"] = [];
  const copies: DockerInfo["copies"] = [];
  const envs: DockerInfo["envs"] = [];
  const exposes: string[] = [];
  const workdirs: string[] = [];
  let entrypoint = "";
  let cmd = "";
  const patterns: DockerInfo["patterns"] = [];
  if (isIgnoreFile) {
    lines.forEach((raw, i) => {
      const t = raw.trim();
      if (!t || t.startsWith("#")) return;
      patterns.push({ line: i + 1, text: t.slice(0, 200) });
    });
    return { stages, runs, copies, envs, exposes, workdirs, entrypoint, cmd, patterns, isIgnoreFile };
  }
  for (const { text: line, line: n } of logical) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const m = /^([A-Za-z]+)\s+(.*)$/.exec(t);
    if (!m) continue;
    const instr = m[1].toUpperCase();
    const arg = m[2].trim();
    if (instr === "FROM") {
      const fm = /^\s*([^\s]+)(?:\s+AS\s+([^\s]+))?/i.exec(arg);
      stages.push({ base: fm?.[1] ?? arg, name: fm?.[2] ?? "", line: n });
    } else if (instr === "RUN") runs.push({ line: n, text: arg.slice(0, 300) });
    else if (instr === "COPY" || instr === "ADD") copies.push({ line: n, text: `${instr} ${arg}`.slice(0, 300) });
    else if (instr === "ENV" || instr === "ARG") envs.push({ line: n, text: `${instr} ${arg}`.slice(0, 300) });
    else if (instr === "EXPOSE") exposes.push(...arg.split(/\s+/).filter(Boolean));
    else if (instr === "WORKDIR") workdirs.push(arg);
    else if (instr === "ENTRYPOINT") entrypoint = arg;
    else if (instr === "CMD") cmd = arg;
  }
  return { stages, runs, copies, envs, exposes, workdirs, entrypoint, cmd, patterns, isIgnoreFile };
}

// ---------------------------------------------------------------------------
// TOML (dependency-free subset: tables, key=value, comments, multiline arrays).
// ---------------------------------------------------------------------------

export type TomlPair = { key: string; line: number; value: string };
export type TomlSection = { name: string; line: number; array: boolean; keys: TomlPair[] };
export type TomlOverview = {
  sections: TomlSection[];
  rootKeys: TomlPair[];
  warnings: string[];
  valid: boolean;
  error: string;
};

/** Strip `#` comments, but only outside quoted strings. Generic enough for
 *  TOML values, YAML scalars and Compose files (all use # comments). */
export function stripHashComment(line: string): string {
  let out = "";
  let q: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      out += c;
      if (c === "\\" && q === '"' && i + 1 < line.length) {
        out += line[++i];
        continue;
      }
      if (c === q) q = null;
    } else if (c === '"' || c === "'") {
      q = c;
      out += c;
    } else if (c === "#") {
      break;
    } else {
      out += c;
    }
  }
  return out;
}

export function parseTomlOverview(text: string): TomlOverview {
  const sections: TomlSection[] = [];
  const rootKeys: TomlPair[] = [];
  const warnings: string[] = [];
  let valid = true;
  let error = "";
  const seenTables = new Map<string, number>();
  const seenKeys = new Map<string, Set<string>>(); // scope (""/table name) -> keys
  // Each `[[array]]` header starts a fresh element, so keys repeat legally
  // across elements: scope array tables per element with a sequence number.
  let arraySeq = 0;
  const keyScope = (cur: TomlSection | null): string =>
    cur ? `${cur.array ? `[[${arraySeq}]]` : "[]"}${cur.name}` : "";
  let cur: TomlSection | null = null;
  const lines = text.split(/\r?\n/);
  // Join bracket-balanced continuations (multiline arrays / inline tables).
  const logical: { text: string; line: number }[] = [];
  {
    let buf = "";
    let start = 1;
    let depth = 0;
    let q: string | null = null;
    lines.forEach((raw, i) => {
      const n = i + 1;
      if (!buf) start = n;
      buf += (buf ? "\n" : "") + raw;
      for (let k = 0; k < raw.length; k++) {
        const c = raw[k];
        if (q) {
          if (c === q) q = null;
        } else if (c === '"' || c === "'") q = c;
        else if (c === "[" || c === "{") depth++;
        else if (c === "]" || c === "}") depth = Math.max(0, depth - 1);
      }
      if (depth === 0 && !q) {
        logical.push({ text: buf, line: start });
        buf = "";
      }
    });
    if (buf) logical.push({ text: buf, line: start });
  }
  const keyRe = /^([A-Za-z0-9_.-]+|"[^"\n]*"|'[^'\n]*')\s*=(.*)$/s;
  for (const { text: rawLine, line: n } of logical) {
    const code = stripHashComment(rawLine).trim();
    if (!code) continue;
    const arrM = /^\[\[\s*([^\]]+?)\s*\]\]$/.exec(code);
    const tblM = /^\[\s*([^\]]+?)\s*\]$/.exec(code);
    if (arrM || tblM) {
      const name = (arrM?.[1] ?? tblM?.[1] ?? "").trim();
      if (!name) {
        valid = false;
        error = `line ${n}: empty table header`;
        continue;
      }
      const first = seenTables.get(name);
      if (first !== undefined && !arrM) warnings.push(`line ${n}: duplicate table [${name}] (first at line ${first})`);
      if (first === undefined) seenTables.set(name, n);
      if (arrM) arraySeq += 1;
      cur = { name, line: n, array: !!arrM, keys: [] };
      sections.push(cur);
      continue;
    }
    const km = keyRe.exec(code);
    if (!km) {
      valid = false;
      if (!error) error = `line ${n}: not a key=value pair or table header`;
      continue;
    }
    let key = km[1].trim();
    if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) key = key.slice(1, -1);
    const value = km[2].trim().replace(/\s+/g, " ").slice(0, 200);
    const scope = keyScope(cur);
    let set = seenKeys.get(scope);
    if (!set) {
      set = new Set();
      seenKeys.set(scope, set);
    }
    if (set.has(key)) warnings.push(`line ${n}: duplicate key "${key}"`);
    else set.add(key);
    (cur ? cur.keys : rootKeys).push({ key, line: n, value });
  }
  if (!valid) return { sections, rootKeys, warnings, valid: false, error };
  return { sections, rootKeys, warnings: warnings.slice(0, 8), valid: true, error: "" };
}

function parseTomlString(s: string): { ok: boolean; value: string } {
  // Basic "..." strings with common escapes.
  let out = "";
  for (let i = 1; i < s.length - 1; i++) {
    const c = s[i];
    if (c === "\\" && i + 1 < s.length - 1) {
      const e = s[++i];
      if (e === "n") out += "\n";
      else if (e === "t") out += "\t";
      else if (e === "r") out += "\r";
      else if (e === "b") out += "\b";
      else if (e === "f") out += "\f";
      else if (e === "\\") out += "\\";
      else if (e === '"') out += '"';
      else if (e === "u" || e === "U") {
        const len = e === "u" ? 4 : 8;
        const hex = s.slice(i + 1, i + 1 + len);
        if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length !== len) return { ok: false, value: "" };
        out += String.fromCodePoint(parseInt(hex, 16));
        i += len;
      } else return { ok: false, value: "" };
    } else {
      out += c;
    }
  }
  return { ok: true, value: out };
}

function splitTopLevel(s: string, sep: ","): string[] {
  const parts: string[] = [];
  let depth = 0;
  let q: string | null = null;
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      cur += c;
      if (c === q) q = null;
    } else if (c === '"' || c === "'") {
      q = c;
      cur += c;
    } else if (c === "[" || c === "{") {
      depth++;
      cur += c;
    } else if (c === "]" || c === "}") {
      depth = Math.max(0, depth - 1);
      cur += c;
    } else if (c === sep && depth === 0) {
      parts.push(cur);
      cur = "";
    } else {
      cur += c;
    }
  }
  parts.push(cur);
  return parts;
}

function parseTomlValue(raw: string): { ok: boolean; value: unknown } {
  const s = raw.trim();
  if (s === "true") return { ok: true, value: true };
  if (s === "false") return { ok: true, value: false };
  if (/^[+-]?(\d[\d_]*(\.\d[\d_]*)?([eE][+-]?\d+)?)$/.test(s)) {
    const num = Number(s.replace(/_/g, ""));
    return Number.isFinite(num) ? { ok: true, value: num } : { ok: false, value: null };
  }
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) {
    const r = parseTomlString(s);
    return r.ok ? { ok: true, value: r.value } : { ok: false, value: null };
  }
  if (s.length >= 2 && s.startsWith("'") && s.endsWith("'")) return { ok: true, value: s.slice(1, -1) };
  if (s.startsWith("[") && s.endsWith("]")) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return { ok: true, value: [] };
    const out: unknown[] = [];
    for (const part of splitTopLevel(inner, ",")) {
      if (!part.trim()) continue; // trailing comma
      const v = parseTomlValue(part);
      if (!v.ok) return { ok: false, value: null };
      out.push(v.value);
    }
    return { ok: true, value: out };
  }
  if (s.startsWith("{") && s.endsWith("}")) {
    const inner = s.slice(1, -1).trim();
    const o: Record<string, unknown> = {};
    if (inner) {
      for (const part of splitTopLevel(inner, ",")) {
        const m = /^([A-Za-z0-9_.-]+|"[^"\n]*"|'[^'\n]*')\s*=(.*)$/s.exec(part.trim());
        if (!m) return { ok: false, value: null };
        let k = m[1].trim();
        if ((k.startsWith('"') && k.endsWith('"')) || (k.startsWith("'") && k.endsWith("'"))) k = k.slice(1, -1);
        const v = parseTomlValue(m[2]);
        if (!v.ok) return { ok: false, value: null };
        o[k] = v.value;
      }
    }
    return { ok: true, value: o };
  }
  // Datetimes and anything else TOML-shaped: keep as a JSON string.
  if (/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(s)) {
    return { ok: true, value: s };
  }
  return { ok: false, value: null };
}

/** TOML buffer -> pretty JSON. Null when structurally invalid, empty, or a
 *  value falls outside the convertible subset. */
export function tomlToJson(text: string): string | null {
  try {
    if (!text.trim()) return null;
    const info = parseTomlOverview(text);
    if (!info.valid) return null;
    const root: Record<string, unknown> = {};
    const atPath = (dotted: string): Record<string, unknown> => {      let o = root;
      for (const part of dotted.split(".")) {
        const next = (o[part] as Record<string, unknown> | undefined);
        if (next && typeof next === "object" && !Array.isArray(next)) {
          o = next;
        } else {
          const fresh: Record<string, unknown> = {};
          o[part] = fresh;
          o = fresh;
        }
      }
      return o;
    };
    const arrays = new Map<string, unknown[]>();
    // Fidelity pass: re-scan the text with the same grammar, keeping full
    // (non-truncated) values for conversion.
    const assign = (target: Record<string, unknown>, key: string, raw: string): boolean => {
      const v = parseTomlValue(raw);
      if (!v.ok) return false;
      target[key] = v.value;
      return true;
    };
    const keyRe = /^([A-Za-z0-9_.-]+|"[^"\n]*"|'[^'\n]*')\s*=(.*)$/s;
    let cur: { name: string; array: boolean; target: Record<string, unknown> } | null = null;
    let allOk = false;    const lines = text.split(/\r?\n/);
    const logical: { text: string }[] = [];
    {
      let buf = "";
      let depth = 0;
      let q: string | null = null;
      for (const raw of lines) {
        buf += (buf ? "\n" : "") + raw;
        for (let k = 0; k < raw.length; k++) {
          const c = raw[k];
          if (q) {
            if (c === q) q = null;
          } else if (c === '"' || c === "'") q = c;
          else if (c === "[" || c === "{") depth++;
          else if (c === "]" || c === "}") depth = Math.max(0, depth - 1);
        }
        if (depth === 0 && !q) {
          logical.push({ text: buf });
          buf = "";
        }
      }
      if (buf) logical.push({ text: buf });
    }
    for (const { text: rawLine } of logical) {
      const code = stripHashComment(rawLine).trim();
      if (!code) continue;
      const arrM = /^\[\[\s*([^\]]+?)\s*\]\]$/.exec(code);
      const tblM = /^\[\s*([^\]]+?)\s*\]$/.exec(code);
      if (arrM || tblM) {
        const name = (arrM?.[1] ?? tblM?.[1] ?? "").trim();
        if (!name) return null;
        if (arrM) {
          const key = `[[${name}]]`;
          let arr = arrays.get(key);
          if (!arr) {
            arr = [];
            arrays.set(key, arr);
            // Attach at dotted path.
            const parts = name.split(".");
            const leaf = parts.pop() as string;
            const parent = parts.length ? atPath(parts.join(".")) : root;
            parent[leaf] = arr;
          }
          const fresh: Record<string, unknown> = {};
          arr.push(fresh);
          cur = { name, array: true, target: fresh };
        } else {
          cur = { name, array: false, target: atPath(name) };
        }
        continue;
      }
      const km = keyRe.exec(code);
      if (!km) return null;
      let key = km[1].trim();
      if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) key = key.slice(1, -1);
      const target = cur ? cur.target : root;
      if (!assign(target, key, km[2])) return null;
      allOk = true;
    }
    if (!allOk) return null;
    return JSON.stringify(root, null, 2);
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// INI (.ini / .cfg / .env / .properties): sections + key=value pairs.
// ---------------------------------------------------------------------------

export type IniPair = { key: string; line: number; value: string };
export type IniSection = { name: string; line: number; keys: IniPair[] };
export type IniOverview = {
  sections: IniSection[];
  rootKeys: IniPair[];
  warnings: string[];
};

export function parseIniOverview(text: string): IniOverview {
  const sections: IniSection[] = [];
  const rootKeys: IniPair[] = [];
  const warnings: string[] = [];
  const seenSections = new Map<string, number>();
  const seenKeys = new Map<string, Set<string>>(); // "" (root) or section name
  let cur: IniSection | null = null;
  let lastPair: IniPair | null = null;
  const keyScope = (): string => (cur ? cur.name : "");
  const lines = text.split(/\r?\n/);
  lines.forEach((raw, i) => {
    const n = i + 1;
    const t = raw.trim();
    if (!t) {
      lastPair = null;
      return;
    }
    if (t.startsWith(";") || t.startsWith("#") || t.startsWith("//")) return;
    const sm = /^\[([^\]]+)\]\s*(?:[;#].*)?$/.exec(t);
    if (sm) {
      const name = sm[1].trim();
      if (!name) {
        warnings.push(`line ${n}: empty section header`);
        return;
      }
      const first = seenSections.get(name);
      if (first !== undefined) warnings.push(`line ${n}: duplicate section [${name}] (first at line ${first})`);
      else seenSections.set(name, n);
      cur = { name, line: n, keys: [] };
      sections.push(cur);
      lastPair = null;
      return;
    }
    // Continuation: indented line following a pair belongs to its value.
    if (/^\s/.test(raw) && lastPair) {
      lastPair.value = `${lastPair.value}\n${t}`.slice(0, 300);
      return;
    }
    const km = /^([^=:]+?)\s*[:=]\s*(.*)$/.exec(t);
    if (!km) {
      warnings.push(`line ${n}: not a key=value pair or [section]`);
      lastPair = null;
      return;
    }
    const key = km[1].trim();
    if (!key) {
      warnings.push(`line ${n}: empty key`);
      lastPair = null;
      return;
    }
    const scope = keyScope();
    let set = seenKeys.get(scope);
    if (!set) {
      set = new Set();
      seenKeys.set(scope, set);
    }
    if (set.has(key)) warnings.push(`line ${n}: duplicate key "${key}"`);
    else set.add(key);
    const pair: IniPair = { key, line: n, value: km[2].trim().slice(0, 300) };
    (cur ? cur.keys : rootKeys).push(pair);
    lastPair = pair;
  });
  return { sections, rootKeys, warnings: warnings.slice(0, 8) };
}

/** INI buffer -> pretty JSON (sections as nested objects). Null when empty. */
export function iniToJson(text: string): string | null {
  try {
    const info = parseIniOverview(text);
    const total = info.rootKeys.length + info.sections.reduce((a, s) => a + s.keys.length, 0);
    if (!total) return null;
    const root: Record<string, unknown> = {};
    for (const p of info.rootKeys) root[p.key] = p.value;
    for (const s of info.sections) {
      const o: Record<string, unknown> = {};
      for (const p of s.keys) o[p.key] = p.value;
      root[s.name] = o;
    }
    return JSON.stringify(root, null, 2);
  } catch { return null; }
}

/** Dockerfile best-practice checks (pure text heuristics over the parse).
 *  Returns human-readable warnings with line numbers. */
export function lintDockerfile(text: string, path: string): string[] {
  try {
    const info = parseDockerfile(text, path);
    if (info.isIgnoreFile) return [];
    const out: string[] = [];
    for (const s of info.stages) {
      const base = s.base;
      if (!base.includes("@sha256:") && (/:latest$/i.test(base) || !/:/.test(base))) {
        out.push(`line ${s.line}: base image "${base}" is unpinned (use an explicit tag or digest)`);
      }
    }
    for (const r of info.runs) {
      const t = r.text;
      if (/apt-get\s+update\b/.test(t) && !/apt-get\s+install\b/.test(t)) {
        out.push(`line ${r.line}: apt-get update without install in the same RUN bakes a stale cache`);
      }
      if (/(^|\s|&&|;)\s*cd\s+\S/.test(` ${t}`) && !/WORKDIR/i.test(t)) {
        out.push(`line ${r.line}: cd does not persist across RUN steps — use WORKDIR`);
      }
      if (/(^|\s)sudo(\s|$)/.test(` ${t} `)) {
        out.push(`line ${r.line}: avoid sudo in builds (RUN already executes as root by default)`);
      }
    }
    // ADD instructions live in copies with their prefix.
    for (const c of info.copies) {
      if (c.text.startsWith("ADD ")) {
        out.push(`line ${c.line}: prefer COPY over ADD unless you need tar/URL fetching`);
      }
    }
    const raws = text.split("\n");
    raws.forEach((raw, i) => {
      if (/^\s*MAINTAINER\b/i.test(raw)) {
        out.push(`line ${i + 1}: MAINTAINER is deprecated — use a LABEL maintainer="..." instead`);
      }
    });
    if ((info.stages.length || info.runs.length || info.copies.length) && !info.entrypoint && !info.cmd) {
      out.push("no CMD or ENTRYPOINT — the image has no default command");
    }
    return out.slice(0, 12);
  } catch { return []; }
}

/** XML buffer -> pretty JSON (`@attr` for attributes, `#text` for mixed
 *  content, repeated siblings become arrays). Null when malformed or empty. */
export function xmlToJson(text: string): string | null {
  try {
    if (!text.trim()) return null;
    type Node = { name: string; attrs: Record<string, string>; children: Node[]; text: string };
    const stack: Node[] = [];
    let root: Node | null = null;
    let malformed = "";
    walkXml(text, {
      onOpen: (local, attrs) => {
        stack.push({ name: local, attrs, children: [], text: "" });
      },
      onText: (t) => {
        const top = stack[stack.length - 1];
        if (top) top.text += t;
      },
      onClose: (local) => {
        const node = stack.pop();
        if (!node || node.name !== local) {
          malformed = `mismatched closing tag </${local}>`;
          return;
        }
        const parent = stack[stack.length - 1];
        if (parent) parent.children.push(node);
        else if (!root) root = node;
        else malformed = "multiple root elements";
      },
    });
    if (malformed || stack.length || !root) return null;
    const finalRoot: Node = root;
    const convert = (n: Node): unknown => {
      const kids = n.children;
      const text = unescapeXmlEntities(n.text).trim();
      const attrEntries = Object.entries(n.attrs).filter(([, v]) => v !== undefined);
      if (!kids.length) {
        if (!attrEntries.length) return text;
        const o: Record<string, unknown> = {};
        for (const [k, v] of attrEntries) o[`@${k}`] = v;
        if (text) o["#text"] = text;
        return o;
      }
      const o: Record<string, unknown> = {};
      for (const [k, v] of attrEntries) o[`@${k}`] = v;
      const byName = new Map<string, Node[]>();
      for (const c of kids) {
        const arr = byName.get(c.name);
        if (arr) arr.push(c);
        else byName.set(c.name, [c]);
      }
      for (const [k, arr] of byName) o[k] = arr.length === 1 ? convert(arr[0]) : arr.map(convert);
      if (text) o["#text"] = text;
      return o;
    };
    return JSON.stringify({ [finalRoot.name]: convert(finalRoot) }, null, 2);
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Python requirements files (PEP 508-ish lines, -r includes, -e editables).
// ---------------------------------------------------------------------------

export type ReqEntry = { name: string; line: number; spec: string };
export type ReqInfo = {
  reqs: ReqEntry[];
  directives: { line: number; text: string }[];
  warnings: string[];
};

function stripReqComment(line: string): string {
  // Comments start at `#` preceded by start-of-line or whitespace; `#egg=`
  // URL fragments (no preceding space) are part of the requirement.
  let out = "";
  let q: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      out += c;
      if (c === "\\" && i + 1 < line.length) out += line[++i];
      else if (c === q) q = null;
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      out += c;
      continue;
    }
    if (c === "#" && (i === 0 || /\s/.test(line[i - 1]))) break;
    out += c;
  }
  return out;
}

/** `requirements*.txt`: pinned/named requirements, includes, editables. */
export function parseRequirements(text: string): ReqInfo {
  const reqs: ReqEntry[] = [];
  const directives: { line: number; text: string }[] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();
  text.split(/\r?\n/).forEach((raw, i) => {
    const n = i + 1;
    const t = stripReqComment(raw).trim();
    if (!t) return;
    // Options/includes always start with `-` (no valid package name does),
    // so they are unambiguous — except editable installs, handled next.
    if (/^--?[A-Za-z]/.test(t)) {
      // Editable install: `-e <path-or-url>[#egg=name]` / `--editable …`.
      const em = /^(?:-e\b|--editable\b)\s*(\S+)\s*$/.exec(t);
      if (em) {
        const egg = /#egg=([A-Za-z0-9_.-]+)/.exec(em[1]);
        const name = egg ? egg[1] : em[1].replace(/^\.\//, "");
        if (!seen.has(name.toLowerCase())) {
          seen.add(name.toLowerCase());
          reqs.push({ name, line: n, spec: "(editable)" });
        }
        return;
      }
      directives.push({ line: n, text: t.slice(0, 200) });
      return;
    }
    // PEP 508 direct reference: `name @ url[; marker]`.
    const dm = /^([A-Za-z0-9_][A-Za-z0-9_.-]*)\s*@\s*(\S+?)(\s*;\s*(.*))?$/.exec(t);
    if (dm) {
      const name = dm[1];
      let spec = `@ ${dm[2]}`;
      if (dm[4]) spec = `${spec} ; ${dm[4].trim()}`;
      if (seen.has(name.toLowerCase())) {
        warnings.push(`line ${n}: duplicate requirement "${name}"`);
        return;
      }
      seen.add(name.toLowerCase());
      reqs.push({ name, line: n, spec: spec.slice(0, 200) });
      return;
    }
    const m = /^([A-Za-z0-9_][A-Za-z0-9_.-]*)(\[[^\]]*\])?\s*((?:===|==|~=|!=|>=|<=|>|<)[^;]*?)?(?:\s*;\s*(.*))?$/.exec(t);
    if (!m) {
      warnings.push(`line ${n}: not a requirement or directive`);
      return;
    }
    const name = m[1];
    let spec = `${m[2] ?? ""}${m[3] ?? ""}`.trim();
    if (m[4]) spec = `${spec} ; ${m[4].trim()}`.trim();
    if (seen.has(name.toLowerCase())) {
      warnings.push(`line ${n}: duplicate requirement "${name}"`);
      return;
    }
    seen.add(name.toLowerCase());
    reqs.push({ name, line: n, spec: spec.slice(0, 200) });
  });
  return { reqs: reqs.slice(0, 2000), directives: directives.slice(0, 200), warnings: warnings.slice(0, 8) };
}

/** DOCX block tree -> Markdown. Headings, bullets, bold/italic/strike,
 *  tables; nothing else survives (underline has no Markdown equivalent). */
export function docxToMarkdown(blocks: DocxBlock[]): string | null {
  try {
    if (!blocks.length) return null;
    const inline = (runs: DocxRun[]): string =>
      runs
        .map((r) => {
          let t = r.text.replace(/\|/g, "\\|");
          if (r.bold) t = `**${t}**`;
          if (r.italic) t = `*${t}*`;
          if (r.strike) t = `~~${t}~~`;
          return t;
        })
        .join("");
    const block = (b: DocxBlock): string[] => {
      if (b.kind === "table") {
        const rows = b.rows.map((row) => row.map((cell) => cell.map((c) => inlineBlock(c)).join("<br/>")));
        if (!rows.length || !rows[0].length) return [];
        const head = rows[0];
        return [
          `| ${head.join(" | ")} |`,
          `| ${head.map(() => "---").join(" | ")} |`,
          ...rows.slice(1).map((row) => `| ${row.join(" | ")} |`),
        ];
      }
      const t = inline(b.runs).trim();
      if (!t) return [];
      if (b.kind === "p" && b.heading >= 1 && b.heading <= 6) return [`${"#".repeat(b.heading)} ${t}`, ""];
      if (b.numbered) return [`- ${t}`, ""];
      return [t, ""];
    };
    const inlineBlock = (b: DocxBlock): string => {
      if (b.kind === "table") return block(b).join(" ");
      return inline(b.runs);
    };
    const out = blocks.flatMap(block).join("\n").replace(/\n{3,}/g, "\n\n").trim();
    return out || null;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Makefiles: runnable targets + variable definitions (recipe lines ignored).
// ---------------------------------------------------------------------------

export type MakeTarget = { name: string; line: number; deps: string };
export type MakeVar = { name: string; line: number; value: string };
export type MakeInfo = { targets: MakeTarget[]; vars: MakeVar[] };

/** Column-0 `target: deps` rules and `NAME = value` definitions.
 *  Dot-directives (`.PHONY:`), pattern rules (`%.o:`) and recipes are
 *  skipped for the target list — only directly runnable names are shown. */
export function parseMakefile(text: string): MakeInfo {
  const targets: MakeTarget[] = [];
  const vars: MakeVar[] = [];
  const seen = new Set<string>();
  const lines = text.split(/\r?\n/);
  // Join backslash continuations (deps spanning lines).
  const logical: { text: string; line: number }[] = [];
  {
    let buf = "";
    let start = 1;
    lines.forEach((raw, i) => {
      const n = i + 1;
      if (!buf) start = n;
      buf += (buf ? " " : "") + raw.trimEnd();
      if (/\\\s*$/.test(raw)) {
        buf = buf.replace(/\\\s*$/, "");
      } else {
        logical.push({ text: buf, line: start });
        buf = "";
      }
    });
    if (buf.trim() !== "") logical.push({ text: buf, line: start });
  }
  for (const { text: rawLine, line: n } of logical) {
    const t = stripHashComment(rawLine).trim();
    if (!t) continue;
    // Recipe lines start with a tab; directives with a dot.
    if (/^\s/.test(rawLine)) continue;
    // Variable definition: NAME = value (also :=, ?=, +=).
    const vm = /^([A-Za-z_][\w.-]*)\s*([:?+]?=)\s*(.*)$/.exec(t);
    if (vm && !t.includes(":")) {
      // plain `=` without any colon is definitely a variable
      vars.push({ name: vm[1], line: n, value: vm[3].trim().slice(0, 200) });
      continue;
    }
    // Target rule: `name: deps` / `name:: deps` (but never `:=`).
    const tm = /^([A-Za-z0-9_][\w$%.-]*)\s*(::?)(?![=:])\s*([^;#]*)$/.exec(t);
    if (tm) {
      const name = tm[1].replace(/:+$/, "");
      if (!name || name.startsWith(".") || name.includes("%") || seen.has(name)) continue;
      seen.add(name);
      targets.push({ name, line: n, deps: tm[3].trim().replace(/\s+/g, " ").slice(0, 200) });
      continue;
    }
    if (vm) {
      vars.push({ name: vm[1], line: n, value: vm[3].trim().slice(0, 200) });
    }
  }
  return { targets: targets.slice(0, 500), vars: vars.slice(0, 500) };
}

// ---------------------------------------------------------------------------
// Log/tail output: single-line severity sniffing shared by the log preview
// and the copy-errors / copy-problems editor actions.
// ---------------------------------------------------------------------------

export type LogSev = "err" | "warn" | "ok" | "dim" | "";

/** Single-line severity sniff for log/tail output. */
export function classifyLogLine(line: string): LogSev {
  if (/fail|error|exception|traceback|panic|fatal|critical/i.test(line)) return "err";
  if (/warn|deprecated|retry|slow/i.test(line)) return "warn";
  if (/\bpass\b|\bok\b|success|done\b|completed/i.test(line)) return "ok";
  if (/debug|trace/i.test(line)) return "dim";
  return "";
}

// ---------------------------------------------------------------------------
// Markdown frontmatter (`---` YAML block at the very top of the document).
// ---------------------------------------------------------------------------

/** Split leading `---` frontmatter off a Markdown document.
 *  Only single-line `key: value` entries are picked up (nested YAML is left
 *  to the dedicated YAML preview). Returns null when there is no block. */
export function parseMdFrontmatter(text: string): { data: [string, string][]; rest: string } | null {
  try {
    const m = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
    if (!m) return null;
    const data: [string, string][] = [];
    for (const raw of (m[1] ?? "").split("\n")) {
      const t = raw.trim();
      if (!t || t.startsWith("#")) continue;
      const km = /^([A-Za-z0-9_][\w.-]*)\s*:\s*(.*)$/.exec(t);
      if (km) data.push([km[1], km[2].trim().slice(0, 200)]);
    }
    if (!data.length) return null;
    return { data, rest: text.slice(m[0].length) };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// OpenAPI / Swagger (JSON): endpoint table over `paths`.
// ---------------------------------------------------------------------------

export type OpenApiEndpoint = { method: string; path: string; summary: string };
export type OpenApiInfo = { version: string; title: string; endpoints: OpenApiEndpoint[] };

const OPENAPI_METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];

/** JSON value -> OpenAPI summary when it looks like a spec document.
 *  Only JSON specs are covered (YAML specs render through the YAML view). */
export function parseOpenApi(value: unknown): OpenApiInfo | null {
  try {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const doc = value as Record<string, unknown>;
    const version = typeof doc.openapi === "string" ? doc.openapi : typeof doc.swagger === "string" ? doc.swagger : "";
    if (!version) return null;
    const paths = doc.paths;
    if (!paths || typeof paths !== "object" || Array.isArray(paths)) return null;
    const info = doc.info && typeof doc.info === "object" && !Array.isArray(doc.info)
      ? (doc.info as Record<string, unknown>)
      : {};
    const title = typeof info.title === "string" ? info.title : "";
    const endpoints: OpenApiEndpoint[] = [];
    for (const [path, item] of Object.entries(paths as Record<string, unknown>)) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const ops = item as Record<string, unknown>;
      for (const m of OPENAPI_METHODS) {
        const op = ops[m];
        if (!op || typeof op !== "object" || Array.isArray(op)) continue;
        const o = op as Record<string, unknown>;
        const summary = typeof o.summary === "string" && o.summary
          ? o.summary
          : typeof o.operationId === "string" ? o.operationId : "";
        endpoints.push({ method: m.toUpperCase(), path, summary: summary.slice(0, 160) });
        if (endpoints.length >= 2000) break;
      }
      if (endpoints.length >= 2000) break;
    }
    return { version, title, endpoints };
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// Ignore-style pattern files (.gitignore / .gitattributes / .gitexclude).
// One rule per line; `#` starts a comment; `!` negates; trailing `/`
// matches directories only. Blank lines and comments are skipped.
// ---------------------------------------------------------------------------

export type IgnoreRule = { line: number; text: string; negated: boolean; dirOnly: boolean };
export type IgnoreInfo = { rules: IgnoreRule[]; warnings: string[] };

/** Parse gitignore-style pattern lines with duplicate detection. */
export function parseIgnorePatterns(text: string): IgnoreInfo {
  const rules: IgnoreRule[] = [];
  const warnings: string[] = [];
  const seen = new Map<string, number>();
  text.split(/\r?\n/).forEach((raw, i) => {
    const n = i + 1;
    if (!raw.trim()) return;
    if (/^[ \t]*#/.test(raw)) return;
    if (/[ \t]+$/.test(raw)) warnings.push(`line ${n}: trailing whitespace (patterns are space-sensitive)`);
    let t = raw.trim();
    let negated = false;
    if (t.startsWith("!")) {
      negated = true;
      t = t.slice(1);
    }
    // Escaped leading # or ! is a literal pattern, not a comment/negation.
    if (t.startsWith("\\#") || t.startsWith("\\!")) t = t.slice(1);
    if (!t) {
      warnings.push(`line ${n}: lone "!" with no pattern`);
      return;
    }
    const dirOnly = t.endsWith("/");
    const key = `${negated ? "!" : ""}${t}`;
    const prev = seen.get(key);
    if (prev !== undefined) warnings.push(`line ${n}: duplicate of line ${prev}: ${t.slice(0, 60)}`);
    else seen.set(key, n);
    rules.push({ line: n, text: t.slice(0, 200), negated, dirOnly });
  });
  return { rules: rules.slice(0, 2000), warnings: warnings.slice(0, 8) };
}
// ---------------------------------------------------------------------------

export type PyVar = { name: string; line: number; value: string; vtype: string };
export type PyDef = { name: string; line: number };
export type PyVarsInfo = {
  vars: PyVar[];
  doc: string;
  funcs: PyDef[];
  classes: PyDef[];
  warnings: string[];
};

const PY_KEYWORDS = new Set([
  "if", "elif", "else", "for", "while", "with", "def", "class", "return",
  "import", "from", "assert", "del", "global", "nonlocal", "raise", "try",
  "except", "finally", "pass", "break", "continue", "yield", "async", "await",
  "lambda", "in", "is", "not", "and", "or",
]);

/** Quote-aware scan for the `=` of a plain assignment. Returns its index or -1.
 *  Skips `==`, `!=`, `<=`, `>=`, `:=` (walrus), augmented (`+=`) and anything
 *  inside strings/comments. */
function findAssignEq(line: string): number {
  let q: string | null = null; // '"' | "'" | '"""' | "'''"
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === "\n" && q.length === 1) {
        q = null; // unterminated single-line string (invalid code) — recover
        continue;
      }
      if (q.length === 3) {
        if (line.startsWith(q, i)) {
          q = null;
          i += 2;
        }
      } else if (c === "\\") {
        i++;
      } else if (c === q) {
        q = null;
      }
      continue;
    }
    if (c === "#") break;
    if (c === '"' || c === "'") {
      if (line.startsWith(c.repeat(3), i)) {
        q = c.repeat(3);
        i += 2;
      } else {
        q = c;
      }
      continue;
    }
    if (c === "=") {
      const prev = line[i - 1] ?? "";
      const next = line[i + 1] ?? "";
      if (next === "=") {
        i++; // `==` — skip both chars
        continue;
      }
      if (prev === "=" || prev === "!" || prev === "<" || prev === ">" || prev === ":") continue;
      if ("+-*/%@&|^~".includes(prev)) continue; // `+=` etc.
      return i;
    }
  }
  return -1;
}

/** Display-only type guess for a Python value expression. */
export function classifyPyValue(raw: string): string {
  const t = raw.trim().replace(/^[rubfRUBF]+(?=['"])/, "");
  if (/^(True|False)$/.test(t)) return "bool";
  if (t === "None") return "None";
  if (/^0[xX][\da-fA-F_]+$/.test(t) || /^0[oO][0-7_]+$/.test(t) || /^0[bB][01_]+$/.test(t)) return "int";
  if (/^[+-]?(\d[\d_]*(\.\d[\d_]*)?([eE][+-]?\d+)?|\.\d[\d_]*([eE][+-]?\d+)?)$/.test(t)) {
    return /[.eE]/.test(t) ? "float" : "int";
  }
  if (t.length >= 2 && ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")))) return "str";
  if (t.startsWith("[")) return "list";
  if (t.startsWith("{")) {
    // dict vs set: a depth-0 colon outside strings means dict.
    let depth = 0;
    let q: string | null = null;
    for (let i = 1; i < t.length - 1; i++) {
      const c = t[i];
      if (q) {
        if (c === "\\") i++;
        else if (c === q) q = null;
      } else if (c === '"' || c === "'") q = c;
      else if (c === "[" || c === "{" || c === "(") depth++;
      else if (c === "]" || c === "}" || c === ")") depth = Math.max(0, depth - 1);
      else if (c === ":" && depth === 0) return "dict";
    }
    return "set";
  }
  if (t.startsWith("(")) return "tuple";
  return "expr";
}

/** Strip a trailing `# comment` (quote-aware) and collapse to one line. */
function pyDisplayValue(raw: string): string {
  let out = "";
  let q: string | null = null;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (q) {
      out += c;
      if (q.length === 3) {
        if (raw.startsWith(q, i)) {
          out += q.slice(1);
          i += 2;
          q = null;
        }
      } else if (c === "\\" && i + 1 < raw.length) {
        out += raw[++i];
      } else if (c === q) {
        q = null;
      }
      continue;
    }
    if (c === "#") break;
    if (c === '"' || c === "'") {
      if (raw.startsWith(c.repeat(3), i)) {
        q = c.repeat(3);
        out += q;
        i += 2;
      } else {
        q = c;
        out += c;
      }
      continue;
    }
    out += c;
  }
  return out.replace(/\s+/g, " ").trim().slice(0, 200);
}

/** Module-level `NAME = value` (and `NAME: Type = value`) assignments.
 *  Last definition wins; redefinitions are reported as warnings. */
export function parsePyVariables(text: string): PyVarsInfo {
  const vars: PyVar[] = [];
  const warnings: string[] = [];
  const seen = new Map<string, number>();
  let doc = "";
  const funcs: PyDef[] = [];
  const classes: PyDef[] = [];
  let docDone = false;
  const lines = text.split(/\r?\n/);
  // Join bracket-balanced / triple-quoted / backslash continuations so
  // multi-line values (dicts, lists, """strings""") stay whole.
  const logical: { text: string; line: number }[] = [];
  {
    let buf = "";
    let start = 1;
    let depth = 0;
    let q: string | null = null;
    lines.forEach((raw, i) => {
      const n = i + 1;
      if (!buf) start = n;
      buf += (buf ? "\n" : "") + raw;
      for (let k = 0; k < raw.length; k++) {
        const c = raw[k];
        if (q) {
          if (q.length === 3) {
            if (raw.startsWith(q, k)) {
              q = null;
              k += 2;
            }
          } else if (c === "\\") {
            k++;
          } else if (c === q) {
            q = null;
          }
        } else if (c === "#") {
          break;
        } else if (c === '"' || c === "'") {
          if (raw.startsWith(c.repeat(3), k)) {
            q = c.repeat(3);
            k += 2;
          } else {
            q = c;
          }
        } else if (c === "(" || c === "[" || c === "{") {
          depth++;
        } else if (c === ")" || c === "]" || c === "}") {
          depth = Math.max(0, depth - 1);
        }
      }
      const continued = /\\\s*$/.test(raw) && !q;
      if (depth === 0 && !q && !continued) {
        logical.push({ text: buf, line: start });
        buf = "";
      }
    });
    if (buf) logical.push({ text: buf, line: start });
  }
  const compoundRe = /^(def|class|import|from|if|elif|else|for|while|with|try|except|finally|return|assert|del|global|nonlocal|raise|pass|break|continue|yield|async|await|lambda)\b/;
  for (const { text: block, line: n } of logical) {
    const firstRaw = block.split("\n", 1)[0] ?? "";
    if (/^\s*$/.test(firstRaw)) continue;
    const t = firstRaw.trim();
    // Module docstring: first substantive statement is a lone triple-quoted string.
    if (!docDone && !t.startsWith("#") && !t.startsWith("@") && !compoundRe.test(t)) {
      docDone = true;
      const dm = /^\s*("""|''')([\s\S]*)\1\s*$/.exec(block);
      if (dm) {
        doc = dm[2].replace(/\s+/g, " ").trim().slice(0, 500);
        continue;
      }
    } else if (!docDone && !/^\s*(#|$|@)/.test(firstRaw) && !compoundRe.test(t)) {
      docDone = true;
    }
    if (/^\s/.test(firstRaw)) continue; // nested — not module level
    const dm = /^\s*(?:async\s+def|def)\s+([A-Za-z_]\w*)/.exec(t);
    if (dm) {
      funcs.push({ name: dm[1], line: n });
      continue;
    }
    const cm = /^\s*class\s+([A-Za-z_][\w.]*)/.exec(t);
    if (cm) {
      classes.push({ name: cm[1], line: n });
      continue;
    }
    if (t.startsWith("@") || compoundRe.test(t)) continue;
    const eq = findAssignEq(block);
    if (eq === -1) continue;
    const lhs = block.slice(0, eq).trim();
    const lm = /^([A-Za-z_]\w*)\s*(?::\s*(.+))?$/s.exec(lhs);
    if (!lm) continue; // tuple/subscript/attribute targets — not simple variables
    const first = lm[1];
    if (PY_KEYWORDS.has(first)) continue;
    // Chained assignment (`A = B = 1`): every name gets the final value.
    const names = [first];
    let value = block.slice(eq + 1);
    for (let guard = 0; guard < 10; guard++) {
      const vt = value.trim();
      const e2 = findAssignEq(vt);
      if (e2 === -1) break;
      const lhs2 = vt.slice(0, e2).trim();
      if (!/^([A-Za-z_]\w*)$/.test(lhs2) || PY_KEYWORDS.has(lhs2)) break;
      names.push(lhs2);
      value = vt.slice(e2 + 1);
    }
    const display = pyDisplayValue(value);
    const vtype = classifyPyValue(value.trim());
    for (const name of names) {
      const prev = seen.get(name);
      if (prev !== undefined) {
        warnings.push(`line ${n}: "${name}" redefined (first at line ${prev})`);
        const ix = vars.findIndex((v) => v.name === name);
        if (ix >= 0) vars[ix] = { name, line: n, value: display, vtype };
        else vars.push({ name, line: n, value: display, vtype });
      } else {
        seen.set(name, n);
        vars.push({ name, line: n, value: display, vtype });
      }
    }
  }
  return { vars: vars.slice(0, 2000), doc, funcs: funcs.slice(0, 500), classes: classes.slice(0, 500), warnings: warnings.slice(0, 8) };
}

// JSONC (JSON with line/block comments + trailing commas, e.g. tsconfig).
// The converters only strip what strict JSON forbids; comment-free input is
// passed through byte-identical (modulo trailing-comma cleanup).
// ---------------------------------------------------------------------------

// Remove line comments and block comments outside strings (quote-aware).
export function stripJsonComments(text: string): string {
  let out = "";
  let q: string | null = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      out += c;
      if (c === "\\" && i + 1 < text.length) {
        out += text[++i];
      } else if (c === q) {
        q = null;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      out += c;
      continue;
    }
    if (c === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      if (i < text.length) out += "\n";
      continue;
    }
    if (c === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2);
      i = end < 0 ? text.length : end + 1;
      continue;
    }
    out += c;
  }
  return out;
}

// Remove trailing commas: a comma directly before a closing brace/bracket
// (outside strings) is dropped; all other commas pass through untouched.
export function removeJsonTrailingCommas(text: string): string {
  let out = "";
  let q: string | null = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      out += c;
      if (c === "\\" && i + 1 < text.length) out += text[++i];
      else if (c === q) q = null;
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      out += c;
      continue;
    }
    if (c === ",") {
      let j = i + 1;
      while (j < text.length && /\s/.test(text[j])) j++;
      if (text[j] === "}" || text[j] === "]") continue; // drop trailing comma
    }
    out += c;
  }
  return out;
}

/** Tolerant parse for JSONC/JSON5-ish config files. */
export function parseJsonc(text: string): { ok: true; value: unknown } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(removeJsonTrailingCommas(stripJsonComments(text))) };
  } catch (e: unknown) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

// ---------------------------------------------------------------------------
// Docker Compose (indent-based service overview; no YAML dependency).
// ---------------------------------------------------------------------------

export type ComposeService = {
  name: string;
  line: number;
  image: string;
  build: string;
  ports: string[];
  volumes: string[];
  depends: string[];
};
export type ComposeInfo = {
  services: ComposeService[];
  volumes: string[];
  networks: string[];
  warnings: string[];
};

function unquoteScalar(s: string): string {
  const t = s.trim().replace(/,\s*$/, "");
  if (t.length >= 2 && ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'")))) {
    return t.slice(1, -1);
  }
  return t;
}

/** Split an inline `["a", 'b', c]` list (quote-aware). */
function splitInlineList(s: string): string[] {
  const t = s.trim();
  if (!t.startsWith("[") || !t.endsWith("]")) return [];
  const inner = t.slice(1, -1);
  const parts = splitTopLevel(inner, ",");
  return parts.map((p) => unquoteScalar(p)).filter((p) => p !== "");
}

/** Top-level `services:` (and `volumes:`/`networks:`) overview for Compose files. */
export function parseComposeOverview(text: string): ComposeInfo {
  const services: ComposeService[] = [];
  const volumes: string[] = [];
  const networks: string[] = [];
  const warnings: string[] = [];
  const lines = text.split(/\r?\n/);
  const indentOf = (l: string): number => (l.match(/^ */)?.[0].length ?? 0);
  // Locate top-level sections (column 0 `key:`).
  const sectionAt = (name: string): number =>
    lines.findIndex((l) => new RegExp(`^${name}\\s*:(\\s*$|\\s+)`).test(stripHashComment(l)));
  const collectList = (from: number, parentIndent: number): { items: string[]; end: number } => {
    // Dash lists (`- item`, incl. long-syntax entries spanning several lines)
    // and map-form lists (`depends_on:` with `svc:` children). Stops at the
    // first line that belongs to the parent again; deeper lines either extend
    // the current dash entry or are skipped as a map value.
    const items: string[] = [];
    let i = from;
    let itemIndent = -1;
    let dashMode = false;
    while (i < lines.length) {
      const raw = lines[i];
      if (raw.trim() === "" || /^\s*#/.test(raw)) {
        i++;
        continue;
      }
      const ind = indentOf(raw);
      if (ind <= parentIndent) break;
      const t = stripHashComment(raw).trim();
      if (itemIndent < 0) {
        const dm = /^-\s+(.*)$/.exec(t);
        if (dm) {
          items.push(unquoteScalar(dm[1]));
          itemIndent = ind;
          dashMode = true;
          i++;
          continue;
        }
        const km = /^([A-Za-z0-9_][\w.-]*)\s*:\s*(.*)$/.exec(t);
        if (km) {
          items.push(km[1]);
          itemIndent = ind;
          dashMode = false;
          i++;
          continue;
        }
        break;
      }
      if (ind < itemIndent) break;
      if (ind === itemIndent) {
        const dm = /^-\s+(.*)$/.exec(t);
        if (dm && dashMode) {
          items.push(unquoteScalar(dm[1]));
          i++;
          continue;
        }
        const km = /^([A-Za-z0-9_][\w.-]*)\s*:\s*(.*)$/.exec(t);
        if (km && !dashMode) {
          items.push(km[1]);
          i++;
          continue;
        }
        break;
      }
      // Deeper than the items: continuation of a long-syntax dash entry, or
      // a map value (skipped).
      if (dashMode && items.length) {
        const cont = t.replace(/^-\s+/, "");
        items[items.length - 1] = `${items[items.length - 1]} ${unquoteScalar(cont)}`.slice(0, 200);
      }
      i++;
    }
    return { items: items.slice(0, 100), end: i };
  };
  const si = sectionAt("services");
  if (si >= 0) {
    // Service entries: first child indent under `services:`.
    let k = si + 1;
    while (k < lines.length) {
      const raw = lines[k];
      if (raw.trim() === "" || /^\s*#/.test(raw)) {
        k++;
        continue;
      }
      if (indentOf(raw) === 0) break;
      const m = /^(\s*)([A-Za-z0-9_][\w.-]*)\s*:\s*(.*)$/.exec(stripHashComment(raw));
      if (!m) {
        k++;
        continue;
      }
      const svcIndent = m[1].length;
      const name = m[2];
      const svc: ComposeService = { name, line: k + 1, image: "", build: "", ports: [], volumes: [], depends: [] };
      k++;
      // Body: deeper-indented keys until indent drops back.
      while (k < lines.length) {
        const braw = lines[k];
        if (braw.trim() === "" || /^\s*#/.test(braw)) {
          k++;
          continue;
        }
        if (indentOf(braw) <= svcIndent) break;
        const bt = stripHashComment(braw).trim();
        const bm = /^([A-Za-z0-9_][\w.-]*)\s*:\s*(.*)$/.exec(bt);
        if (!bm) {
          k++;
          continue;
        }
        const key = bm[1];
        const rest = bm[2].trim();
        if (key === "image") {
          svc.image = unquoteScalar(rest).slice(0, 200);
          k++;
        } else if (key === "build") {
          if (rest) {
            svc.build = unquoteScalar(rest).slice(0, 200);
            k++;
          } else {
            // Block form: collect `context:`/`dockerfile:` children.
            const parts: string[] = [];
            const childIndent = indentOf(braw);
            k++;
            while (k < lines.length) {
              const craw = lines[k];
              if (craw.trim() === "" || /^\s*#/.test(craw)) {
                k++;
                continue;
              }
              if (indentOf(craw) <= childIndent) break;
              const cm = /^\s*([A-Za-z0-9_][\w.-]*)\s*:\s*(.*)$/.exec(stripHashComment(craw).trim());
              if (cm && (cm[1] === "context" || cm[1] === "dockerfile")) {
                parts.push(`${cm[1]}=${unquoteScalar(cm[2])}`);
              }
              k++;
            }
            svc.build = parts.join(" ").slice(0, 200) || "(block)";
          }
        } else if (key === "ports" || key === "volumes" || key === "depends_on") {
          const inline = splitInlineList(rest);
          const keyIndent = indentOf(braw);
          if (inline.length) {
            if (key === "ports") svc.ports = inline;
            else if (key === "volumes") svc.volumes = inline;
            else svc.depends = inline;
            k++;
          } else {
            const { items, end } = collectList(k + 1, keyIndent);
            if (key === "ports") svc.ports = items;
            else if (key === "volumes") svc.volumes = items;
            else svc.depends = items;
            k = end;
          }
        } else {
          k++;
        }
      }
      if (!svc.image && !svc.build) warnings.push(`line ${svc.line}: service "${name}" has no image: or build:`);
      services.push(svc);
      if (services.length >= 200) break;
    }
  }
  const collectTopNames = (section: string): string[] => {
    const idx = sectionAt(section);
    if (idx < 0) return [];
    const out: string[] = [];
    let k = idx + 1;
    let childIndent = -1;
    while (k < lines.length) {
      const raw = lines[k];
      if (raw.trim() === "" || /^\s*#/.test(raw)) {
        k++;
        continue;
      }
      if (indentOf(raw) === 0) break;
      if (childIndent < 0) childIndent = indentOf(raw);
      if (indentOf(raw) === childIndent) {
        const m = /^([A-Za-z0-9_][\w.-]*)\s*:/.exec(stripHashComment(raw).trim());
        if (m) out.push(m[1]);
      }
      k++;
      if (out.length >= 100) break;
    }
    return out;
  };
  volumes.push(...collectTopNames("volumes"));
  networks.push(...collectTopNames("networks"));
  // Unpinned images and double-bound host ports are the two most common
  // compose footguns worth flagging.
  const hostPorts = new Map<string, string>();
  for (const s of services) {
    if (s.image && !s.image.includes("@sha256:")) {
      const tag = s.image.includes(":") ? (s.image.split(":").pop() ?? "") : "";
      if (tag === "" || /^latest$/i.test(tag)) {
        warnings.push(`service "${s.name}" uses unpinned image "${s.image}"`);
      }
    }
    for (const p of s.ports) {
      const noProto = p.split("/")[0];
      const noIp = noProto.replace(/^\[[^\]]*\]:/, "");
      const parts = noIp.split(":");
      const host = parts.length >= 2 ? parts[parts.length - 2].trim() : "";
      if (!/^\d+$/.test(host)) continue;
      const prev = hostPorts.get(host);
      if (prev !== undefined && prev !== s.name) {
        warnings.push(`host port ${host} is bound by both "${prev}" and "${s.name}"`);
      } else if (prev === undefined) {
        hostPorts.set(host, s.name);
      }
    }
  }
  return { services, volumes, networks, warnings: warnings.slice(0, 8) };
}

// ---------------------------------------------------------------------------
// ODS spreadsheets (LibreOffice): content.xml tables -> flat cells.
// Reuses the XlsxCell grid pipeline so ODS renders in XlsxPreview.
// ---------------------------------------------------------------------------

/** All `<table:table>` sheets in an ODS content.xml. */
export function parseOdsSheets(xml: string): { name: string; cells: XlsxCell[] }[] {
  const sheets: { name: string; cells: XlsxCell[] }[] = [];
  let cur: { name: string; cells: XlsxCell[]; row: number; col: number } | null = null;
  let rowBuf: XlsxCell[] = [];
  let rowRepeat = 1;
  let cell: { repeat: number; vtype: string; value: string; parts: string[]; part: string; inP: boolean } | null = null;
  const flushCell = () => {
    if (!cell || !cur) return;
    const text = cell.parts.join("\n");
    let display = text;
    if (!display) {
      if (cell.vtype === "boolean") display = cell.value === "true" || cell.value === "1" ? "TRUE" : "FALSE";
      else display = cell.value;
    }
    if (display !== "") {
      for (let k = 0; k < cell.repeat; k++) {
        rowBuf.push({ row: 0, col: cur.col + k, text: display, isDate: false });
      }
    }
    cur.col += cell.repeat;
    cell = null;
  };
  walkXml(xml, {
    onOpen: (local, attrs) => {
      if (local === "table") {
        cur = { name: attrs["name"] ?? "Sheet", cells: [], row: -1, col: 0 };
        rowBuf = [];
        rowRepeat = 1;
      } else if (local === "table-row" && cur) {
        cur.col = 0;
        rowBuf = [];
        const rep = parseInt(attrs["number-rows-repeated"] ?? "1", 10);
        rowRepeat = Number.isFinite(rep) && rep > 0 ? Math.min(rep, 10000) : 1;
      } else if ((local === "table-cell" || local === "covered-table-cell") && cur) {
        const rep = parseInt(attrs["number-columns-repeated"] ?? "1", 10);
        const repeat = Number.isFinite(rep) && rep > 0 ? Math.min(rep, 1000) : 1;
        if (local === "covered-table-cell") {
          cur.col += repeat; // merged into another cell — blank space
        } else {
          cell = {
            repeat,
            vtype: attrs["value-type"] ?? "",
            value: attrs["value"] ?? attrs["date-value"] ?? attrs["time-value"] ?? attrs["boolean-value"] ?? "",
            parts: [],
            part: "",
            inP: false,
          };
        }
      } else if (local === "p" && cell) {
        cell.inP = true;
        cell.part = "";
      } else if (local === "s" && cell && cell.inP) {
        const n = parseInt(attrs["c"] ?? "1", 10);
        cell.part += " ".repeat(Number.isFinite(n) && n > 0 ? Math.min(n, 100) : 1);
      } else if ((local === "line-break") && cell && cell.inP) {
        cell.part += "\n";
      } else if (local === "tab" && cell && cell.inP) {
        cell.part += "\t";
      }
    },
    onText: (t) => {
      if (cell && cell.inP) cell.part += t;
    },
    onClose: (local) => {
      if (local === "p" && cell) {
        cell.inP = false;
        cell.parts.push(cell.part);
        cell.part = "";
      } else if (local === "table-cell") {
        flushCell();
      } else if (local === "table-row" && cur) {
        for (let r = 0; r < rowRepeat; r++) {
          for (const c of rowBuf) cur.cells.push({ ...c, row: cur.row + 1 + r });
        }
        cur.row += rowRepeat;
        rowBuf = [];
        rowRepeat = 1;
      } else if (local === "table" && cur) {
        sheets.push({ name: cur.name || "Sheet", cells: cur.cells });
        cur = null;
      }
    },
  });
  return sheets;
}

// ---------------------------------------------------------------------------
// ODT (LibreOffice text): flat paragraphs, headings, bullet lists, tables.
// Produces the same DocxBlock tree so DocxPreview renders ODT unchanged.
// ---------------------------------------------------------------------------

/** office:body/office:text of an ODT content.xml -> document blocks. */
export function parseOdtDocument(xml: string): DocxBlock[] {
  const body: DocxBlock[] = [];
  const tables: TableCtx[] = [];
  const stack: string[] = [];
  let para: DocxPara | null = null;
  let run: (DocxRun & { buf: string }) | null = null;
  let textBuf = "";
  let inP = false;
  let inH = false;
  let listDepth = 0;
  let pendingBullet = false;

  const target = (): DocxBlock[] => {
    const top = tables[tables.length - 1];
    if (top && top.cell) return top.cell;
    return body;
  };
  const flushText = () => {
    if (!run || textBuf === "") return;
    run.buf += unescapeXmlEntities(textBuf);
    textBuf = "";
  };
  const commitRun = () => {
    flushText();
    if (run && para) {
      if (run.buf !== "") para.runs.push({ ...run, text: run.buf });
    }
    run = null;
  };

  walkXml(xml, {
    onOpen: (local, attrs) => {
      stack.push(local);
      if (local === "p") {
        para = { kind: "p", style: "", heading: 0, numbered: false, indent: Math.max(0, listDepth - 1), runs: [] };
        inP = true;
        if (pendingBullet) {
          para.numbered = true;
          pendingBullet = false;
        }
      } else if (local === "h") {
        const lvl = Math.min(6, Math.max(1, parseInt(attrs["outline-level"] ?? "1", 10) || 1));
        para = { kind: "p", style: "", heading: lvl, numbered: false, indent: 0, runs: [] };
        inH = true;
      } else if (local === "span") {
        // ODT drops bold/italic in styles (needs style lookup); keep the text.
        if (!run && para) run = { text: "", buf: "", bold: false, italic: false, underline: false, strike: false };
      } else if ((local === "s" || local === "space") && run && (inP || inH)) {
        const n = parseInt(attrs["c"] ?? "1", 10);
        run.buf += " ".repeat(Number.isFinite(n) && n > 0 ? Math.min(n, 100) : 1);
      } else if ((local === "line-break" || local === "tab") && run) {
        run.buf += local === "tab" ? "\t" : "\n";
      } else if (local === "list") {
        listDepth++;
      } else if (local === "list-item") {
        pendingBullet = true;
      } else if (local === "tbl" || local === "table") {
        tables.push({ rows: [], row: null, cell: null });
      } else if (local === "table-row" || local === "tr") {
        const top = tables[tables.length - 1];
        if (top) top.row = [];
      } else if (local === "table-cell" || local === "covered-table-cell" || local === "tc") {
        const top = tables[tables.length - 1];
        if (!top || !top.row) return;
        if (local === "covered-table-cell") {
          top.row.push([]);
        } else {
          top.cell = [];
        }
      }
    },
    onText: (t) => {
      if (!para) return;
      if (!run) run = { text: "", buf: "", bold: false, italic: false, underline: false, strike: false };
      textBuf += t;
    },
    onClose: (local) => {
      stack.pop();
      if (local === "p" || local === "h") {
        commitRun();
        if (para) {
          const hasText = para.runs.some((r) => r.text.trim() !== "");
          if (hasText || para.heading > 0) target().push(para);
          para = null;
        }
        inP = false;
        inH = false;
      } else if (local === "list") {
        listDepth = Math.max(0, listDepth - 1);
      } else if (local === "table-cell" || local === "covered-table-cell" || local === "tc") {
        const top = tables[tables.length - 1];
        if (top && top.row && top.cell) {
          top.row.push(top.cell);
          top.cell = null;
        }
      } else if (local === "table-row" || local === "tr") {
        const top = tables[tables.length - 1];
        if (top && top.row) {
          top.rows.push(top.row);
          top.row = null;
        }
      } else if (local === "tbl" || local === "table") {
        const done = tables.pop();
        if (done) target().push({ kind: "table", rows: done.rows });
      }
    },
  });
  return body;
}

// ---------------------------------------------------------------------------
// Unified diffs: per-file add/delete stats.
// ---------------------------------------------------------------------------

export type DiffFileStat = { name: string; adds: number; dels: number };
export type DiffStat = { files: DiffFileStat[]; adds: number; dels: number; hunks: number };

/** Group diff lines by file (`diff --git` / `Index:` / `---`+`+++` pairs). */
export function parseDiffStat(text: string): DiffStat {
  const files: DiffFileStat[] = [];
  let cur: DiffFileStat | null = null;
  let adds = 0;
  let dels = 0;
  let hunks = 0;
  const byName = new Map<string, DiffFileStat>();
  const open = (name: string): DiffFileStat => {
    let f = byName.get(name);
    if (!f) {
      f = { name, adds: 0, dels: 0 };
      byName.set(name, f);
      files.push(f);
    }
    return f;
  };
  let pendingOld: string | null = null;
  for (const raw of text.split("\n")) {
    const line = raw;
    if (line.startsWith("diff --git ")) {
      const m = /^diff --git a\/(\S+)\s+b\/(\S+)/.exec(line);
      cur = open(m ? m[2] : line.slice("diff --git ".length).split(/\s/)[0] || "unknown");
      pendingOld = null;
      continue;
    }
    if (line.startsWith("Index: ")) {
      cur = open(line.slice("Index: ".length).trim() || "unknown");
      pendingOld = null;
      continue;
    }
    if (/^@@/.test(line)) {
      hunks++;
      continue;
    }
    if (line.startsWith("--- ")) {
      const n = line.slice(4).trim().split(/[\t ]/)[0];
      pendingOld = n === "/dev/null" ? null : n.replace(/^a\//, "");
      continue;
    }
    if (line.startsWith("+++ ")) {
      const n = line.slice(4).trim().split(/[\t ]/)[0];
      if (n === "/dev/null") {
        if (pendingOld) cur = open(pendingOld);
      } else {
        cur = open(n.replace(/^b\//, ""));
      }
      pendingOld = null;
      continue;
    }
    if (line.startsWith("+") && !line.startsWith("+++")) {
      adds++;
      if (cur) cur.adds++;
    } else if (line.startsWith("-") && !line.startsWith("---")) {
      dels++;
      if (cur) cur.dels++;
    }
  }
  return { files: files.slice(0, 500), adds, dels, hunks };
}



