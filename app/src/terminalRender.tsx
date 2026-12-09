import { Fragment, type CSSProperties, type ReactNode } from "react";

// Rendering for terminal transcript lines: SGR colors, clickable
// file:line links, and find-highlighting. Non-color escape sequences
// (cursor motion, OSC hyperlinks, progress-bar redraws) are stripped so
// stored transcript lines can be kept raw (with colors intact).

const OSC_RE = /\x1b\][^\x07]*(?:\x07|\x1b\\)/g;
// CSI sequences whose final byte is NOT 'm' (i.e. not SGR colors).
const CSI_NON_SGR_RE = /\x1b\[[0-9;?]*[ -/]*[@-ln-~]/g;
const SGR_RE = /\x1b\[([0-9;]*)m/g;

/** Plain text of a transcript line (no escapes) — for find/search. */
export function stripAnsiOutput(s: string): string {
  return s.replace(OSC_RE, "").replace(CSI_NON_SGR_RE, "").replace(SGR_RE, "").replace(/\r/g, "");
}

export function countOccurrences(hayLower: string, needleLower: string): number {
  if (!needleLower) return 0;
  let n = 0;
  let i = 0;
  for (;;) {
    i = hayLower.indexOf(needleLower, i);
    if (i < 0) return n;
    n += 1;
    i += needleLower.length;
  }
}

// ---------------- SGR colors ----------------

const STD_FG = [
  "#808080", "#cd0000", "#00cd00", "#cdcd00",
  "#5c5cff", "#cd00cd", "#00cdcd", "#e5e5e5",
];
const BRIGHT_FG = [
  "#7f7f7f", "#ff0000", "#00ff00", "#ffff00",
  "#5c5cff", "#ff00ff", "#00ffff", "#ffffff",
];
// Readable-on-light variants (GitHub-light inspired). Used when the terminal
// background is light and `ansiContrast` is on — plain brights like yellow
// or white would otherwise vanish on paper.
const LIGHT_STD_FG = [
  "#24292f", "#cf222e", "#116329", "#7c4d00",
  "#0550ae", "#8250df", "#1b7c83", "#57606a",
];
const LIGHT_BRIGHT_FG = [
  "#57606a", "#ff7b72", "#1a7f37", "#9a6700",
  "#218bff", "#a475f9", "#3192aa", "#24292f",
];
type AnsiPalette = { std: string[]; bright: string[] };
const DARK_PALETTE: AnsiPalette = { std: STD_FG, bright: BRIGHT_FG };
const LIGHT_PALETTE: AnsiPalette = { std: LIGHT_STD_FG, bright: LIGHT_BRIGHT_FG };

function color256(n: number, pal: AnsiPalette = DARK_PALETTE): string {
  if (n < 0 || n > 255) return "#ffffff";
  if (n < 8) return pal.std[n];
  if (n < 16) return pal.bright[n - 8];
  if (n < 232) {
    const v = n - 16;
    const r = Math.floor(v / 36);
    const g = Math.floor((v % 36) / 6);
    const b = v % 6;
    const c = (x: number) => (x === 0 ? 0 : 55 + x * 40);
    return `#${[c(r), c(g), c(b)].map((x) => Math.min(255, x).toString(16).padStart(2, "0")).join("")}`;
  }
  const g = 8 + (n - 232) * 10;
  const h = g.toString(16).padStart(2, "0");
  return `#${h}${h}${h}`;
}

type SgrState = {
  pal?: AnsiPalette;
  fg?: string;
  bg?: string;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
};

function applySgr(st: SgrState, params: string, pal: AnsiPalette) {
  const parts = (params === "" ? ["0"] : params.split(";")).map((x) => {
    const n = parseInt(x, 10);
    return Number.isFinite(n) ? n : -1;
  });
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p === 0) {
      st.fg = undefined; st.bg = undefined;
      st.bold = undefined; st.dim = undefined;
      st.italic = undefined; st.underline = undefined;
    } else if (p === 1) st.bold = true;
    else if (p === 2) st.dim = true;
    else if (p === 3) st.italic = true;
    else if (p === 4) st.underline = true;
    else if (p === 9) st.strike = true;
    else if (p === 22) { st.bold = undefined; st.dim = undefined; }
    else if (p === 23) st.italic = undefined;
    else if (p === 24) st.underline = undefined;
    else if (p === 29) st.strike = undefined;
    else if (p === 39) st.fg = undefined;
    else if (p === 49) st.bg = undefined;
    else if (p >= 30 && p <= 37) st.fg = pal.std[p - 30];
    else if (p >= 90 && p <= 97) st.fg = pal.bright[p - 90];
    else if (p >= 40 && p <= 47) st.bg = pal.std[p - 40];
    else if (p >= 100 && p <= 107) st.bg = pal.bright[p - 100];
    else if ((p === 38 || p === 48) && i + 2 < parts.length && parts[i + 1] === 5) {
      const c = color256(parts[i + 2], pal);
      if (p === 38) st.fg = c; else st.bg = c;
      i += 2;
    } else if ((p === 38 || p === 48) && i + 4 < parts.length && parts[i + 1] === 2) {
      const [r, g, b] = [parts[i + 2], parts[i + 3], parts[i + 4]].map((x) =>
        Math.min(255, Math.max(0, x)));
      const c = `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
      if (p === 38) st.fg = c; else st.bg = c;
      i += 4;
    }
  }
}

function styleOf(st: SgrState): CSSProperties | undefined {
  if (!st.fg && !st.bg && !st.bold && !st.dim && !st.italic && !st.underline && !st.strike) return undefined;
  const s: CSSProperties = {};
  // Bold intensifies plain colors (classic terminal behavior).
  if (st.fg) {
    const pal = st.pal ?? DARK_PALETTE;
    const idx = pal.std.indexOf(st.fg.toLowerCase());
    if (idx < 0) {
      const bIdx = pal.bright.indexOf(st.fg.toLowerCase());
      s.color = bIdx >= 0 && st.bold ? pal.bright[bIdx] : st.fg;
    } else {
      s.color = st.bold ? pal.bright[idx] : st.fg;
    }
  }
  if (st.bg) s.backgroundColor = st.bg;
  if (st.bold) s.fontWeight = "bold";
  if (st.dim) s.opacity = 0.75;
  if (st.italic) s.fontStyle = "italic";
  if (st.underline || st.strike) {
    s.textDecoration = [st.underline ? "underline" : "", st.strike ? "line-through" : ""].filter(Boolean).join(" ");
  }
  return s;
}

type Seg = { text: string; style?: CSSProperties };

// ---------------- find matching (case / whole-word aware) ----------------

function escRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** [start, end) spans of q in text. Null when the query is empty.
 *  With `regex` on, a `re:` prefix switches to raw RegExp mode. */
export function findRanges(
  text: string,
  qRaw: string,
  caseSensitive: boolean,
  wholeWord: boolean,
  regex = false,
): Array<[number, number]> | null {
  const q = qRaw.trim();
  if (!q) return null;
  if (regex && /^re:/i.test(q)) {
    try {
      const re = new RegExp(q.slice(3), caseSensitive ? "g" : "gi");
      const out: Array<[number, number]> = [];
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        if (m[0].length === 0) {
          re.lastIndex++;
          continue;
        }
        out.push([m.index, m.index + m[0].length]);
      }
      return out;
    } catch {
      return [];
    }
  }
  if (!caseSensitive && !wholeWord) {
    const low = text.toLowerCase();
    const needle = q.toLowerCase();
    const out: Array<[number, number]> = [];
    let last = 0;
    let i = low.indexOf(needle);
    while (i >= 0) {
      out.push([i, i + needle.length]);
      last = i + needle.length;
      i = low.indexOf(needle, last);
    }
    return out;
  }
  try {
    const re = new RegExp(
      (wholeWord ? "\\b" : "") + escRe(q) + (wholeWord ? "\\b" : ""),
      caseSensitive ? "g" : "gi",
    );
    const out: Array<[number, number]> = [];
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (m[0].length === 0) {
        re.lastIndex++;
        continue;
      }
      out.push([m.index, m.index + m[0].length]);
    }
    return out;
  } catch {
    return [];
  }
}

export function countFindMatches(
  text: string,
  qRaw: string,
  caseSensitive: boolean,
  wholeWord: boolean,
  regex = false,
): number {
  return findRanges(text, qRaw, caseSensitive, wholeWord, regex)?.length ?? 0;
}

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** A transcript line as an HTML fragment (inline styles, escaped text). */
export function ansiToHtml(line: string, light = false): string {
  const segs = parseSgr(line, light);
  if (!segs.length) return "&nbsp;";
  return segs
    .map((s) => {
      if (!s.style) return escHtml(s.text);
      const css = (
        [
          ["color", s.style.color],
          ["background-color", s.style.backgroundColor],
          ["font-weight", s.style.fontWeight],
          ["font-style", s.style.fontStyle],
          ["text-decoration", s.style.textDecoration],
          ["opacity", s.style.opacity],
        ] as Array<[string, unknown]>
      )
        .filter(([, v]) => v != null && v !== "")
        .map(([k, v]) => `${k}:${String(v)}`)
        .join(";");
      return `<span${css ? ` style="${css}"` : ""}>${escHtml(s.text)}</span>`;
    })
    .join("");
}

function parseSgr(line: string, light = false): Seg[] {
  const clean = line.replace(OSC_RE, "").replace(CSI_NON_SGR_RE, "").replace(/\r/g, "");
  const out: Seg[] = [];
  const pal = light ? LIGHT_PALETTE : DARK_PALETTE;
  const st: SgrState = { pal };
  let last = 0;
  SGR_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  const push = (text: string) => {
    if (text) out.push({ text, style: styleOf(st) });
  };
  while ((m = SGR_RE.exec(clean))) {
    push(clean.slice(last, m.index));
    applySgr(st, m[1], pal);
    last = m.index + m[0].length;
  }
  push(clean.slice(last));
  return out;
}

// ---------------- file:line links ----------------

// Known source-ish extensions + required :line keeps precision (skips
// URLs, times, version strings).
const PATH_EXTS =
  "robot|resource|py|pyi|txt|md|markdown|rst|html|xml|json|yaml|yml|toml|cfg|args|ts|tsx|js|jsx|css|scss|log|sh|java|go|rs";
const LINK_RE = new RegExp(
  `(^|[\\s"'\\(\\[{])([\\w~.+@-][\\w\\-./\\\\+@~]*\\.(?:${PATH_EXTS})):([0-9]+)(?::([0-9]+))?(?![0-9])`,
  "g",
);
// Bare file paths (no :line). Only used when explicitly enabled —
// lower precision than file:line links, so it stays opt-in.
const BARE_RE = new RegExp(
  `(^|[\\s"'\\(\\[{])([\\w~.+@-][\\w\\-./\\\\+@~]*\\.(?:${PATH_EXTS}))(?![\\w])`,
  "g",
);
// Absolute http(s) URLs (opt-in render; opens externally).
// Trailing prose punctuation is trimmed back off in code.
const URL_RE = /(^|[\s"'(\[{])(https?:\/\/[^\s"'<>\]()\\]+)/g;

export type TerminalLineOpts = {
  onOpenFile: (relPath: string, lineNo?: number) => void;
  /** Raw find query (case-insensitive highlight). */
  find?: string;
  /** Shared running counter → global occurrence index across lines. */
  counter: { n: number };
  /** Global occurrence index marked as current (-1 = none). */
  current?: number;
  /** Render clickable file:line links (default true). */
  links?: boolean;
  /** Render ANSI SGR colors (default true; off = plain text). */
  ansi?: boolean;
  /** Render bare file paths as links too (requires links). */
  bareLinks?: boolean;
  /** Render http(s) URLs as links (requires links). */
  linksUrls?: boolean;
  /** Open an http(s) URL externally. */
  onOpenUrl?: (url: string) => void;
  /** Case-sensitive find highlight (find bar Aa). */
  findCase?: boolean;
  /** Whole-word find highlight (find bar "ab"). */
  findWord?: boolean;
  /** `re:` prefix enables raw RegExp find (find bar .*). */
  findRegex?: boolean;
  /** Use the light-background ANSI palette (auto-contrast on paper). */
  lightBg?: boolean;
};

export function renderTerminalLine(line: string, key: string | number, opts: TerminalLineOpts): ReactNode {
  const doLinks = opts.links !== false;
  const doAnsi = opts.ansi !== false;
  const segs = doAnsi ? parseSgr(line, !!opts.lightBg) : [{ text: stripAnsiOutput(line), style: undefined as CSSProperties | undefined }];
  if (!segs.length) return "\u00a0";
  const findQ = (opts.find ?? "").trim();
  const findCase = !!opts.findCase;
  const findWord = !!opts.findWord;
  const findRegex = !!opts.findRegex;
  const out: ReactNode[] = [];
  let k = 0;
  const emitText = (text: string, style: CSSProperties | undefined, link?: { rel?: string; lineNo?: number; url?: string }) => {
    if (!text) return;
    const emit = (chunk: string, hitIdx: number) => {
      const elKey = `${key}-${k++}`;
      if (hitIdx >= 0) {
        const isCur = hitIdx === opts.current;
        return (
          <span key={elKey} className={isCur ? "term-find-cur" : "term-find-hit"} data-fcur={isCur ? "1" : undefined}>
            {chunk}
          </span>
        );
      }
      if (link) {
        const isUrl = link.url != null;
        return (
          <button
            key={elKey}
            className="term-link"
            onClick={(e) => {
              e.stopPropagation();
              if (isUrl) opts.onOpenUrl?.(link.url as string);
              else opts.onOpenFile(link.rel as string, link.lineNo);
            }}
            title={
              isUrl
                ? `${link.url} — open externally`
                : link.lineNo != null
                  ? `${link.rel}:${link.lineNo} — open in editor`
                  : `${link.rel} — open in editor`
            }
          >
            {chunk}
          </button>
        );
      }
      return style ? (
        <span key={elKey} style={style}>{chunk}</span>
      ) : (
        <Fragment key={elKey}>{chunk}</Fragment>
      );
    };
    if (!findQ) {
      out.push(emit(text, -1));
      return;
    }
    const spans = findRanges(text, findQ, findCase, findWord, findRegex) ?? [];
    let last = 0;
    for (const [s, e] of spans) {
      if (s > last) out.push(emit(text.slice(last, s), -1));
      out.push(emit(text.slice(s, e), opts.counter.n++));
      last = e;
    }
    if (last < text.length) out.push(emit(text.slice(last), -1));
    else if (last === 0) out.push(emit(text, -1));
  };
  const doUrls = doLinks && opts.linksUrls !== false && !!opts.onOpenUrl;
  // Outermost pass: absolute http(s) URLs (trimmed of trailing prose
  // punctuation). File-link passes run on the plain leftovers.
  const urlSplit = (text: string, style: CSSProperties | undefined) => {
    if (!doUrls) {
      fileSplit(text, style);
      return;
    }
    URL_RE.lastIndex = 0;
    let last = 0;
    let m: RegExpExecArray | null;
    let matched = false;
    while ((m = URL_RE.exec(text))) {
      matched = true;
      const [, pre, raw] = m;
      const trail = raw.match(/[.,;:!?)\]}'"]+$/);
      const url = trail ? raw.slice(0, -trail[0].length) : raw;
      fileSplit(text.slice(last, m.index) + pre, style);
      if (url) emitText(url, style, { url });
      last = m.index + m[0].length - (trail ? trail[0].length : 0);
    }
    if (!matched) fileSplit(text, style);
    else if (last < text.length) fileSplit(text.slice(last), style);
  };
  // Middle pass: file:line links.
  const doBare = doLinks && !!opts.bareLinks;
  // Leaf pass for chunks without file:line links — optionally linkifies
  // bare file paths (opt-in, lower precision).
  const bareSplit = (text: string, style: CSSProperties | undefined) => {
    if (!doBare) {
      emitText(text, style);
      return;
    }
    BARE_RE.lastIndex = 0;
    let last = 0;
    let m: RegExpExecArray | null;
    let matched = false;
    while ((m = BARE_RE.exec(text))) {
      matched = true;
      const [, pre, rel] = m;
      emitText(text.slice(last, m.index) + pre, style);
      emitText(rel, style, { rel });
      last = m.index + m[0].length;
    }
    if (!matched) emitText(text, style);
    else if (last < text.length) emitText(text.slice(last), style);
  };
  const fileSplit = (text: string, style: CSSProperties | undefined) => {
    if (!doLinks) {
      emitText(text, style);
      return;
    }
    LINK_RE.lastIndex = 0;
    let last = 0;
    let m: RegExpExecArray | null;
    let matched = false;
    while ((m = LINK_RE.exec(text))) {
      matched = true;
      const [, pre, rel, lineNo] = m;
      bareSplit(text.slice(last, m.index) + pre, style);
      emitText(rel, style, { rel, lineNo: parseInt(lineNo, 10) });
      last = m.index + m[0].length;
    }
    if (!matched) bareSplit(text, style);
    else if (last < text.length) bareSplit(text.slice(last), style);
  };
  for (const seg of segs) {
    urlSplit(seg.text, seg.style);
  }
  return out;
}
