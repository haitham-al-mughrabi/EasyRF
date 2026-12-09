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

function color256(n: number): string {
  if (n < 0 || n > 255) return "#ffffff";
  if (n < 8) return STD_FG[n];
  if (n < 16) return BRIGHT_FG[n - 8];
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
  fg?: string;
  bg?: string;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
};

function applySgr(st: SgrState, params: string) {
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
    else if (p === 22) { st.bold = undefined; st.dim = undefined; }
    else if (p === 23) st.italic = undefined;
    else if (p === 24) st.underline = undefined;
    else if (p === 39) st.fg = undefined;
    else if (p === 49) st.bg = undefined;
    else if (p >= 30 && p <= 37) st.fg = STD_FG[p - 30];
    else if (p >= 90 && p <= 97) st.fg = BRIGHT_FG[p - 90];
    else if (p >= 40 && p <= 47) st.bg = STD_FG[p - 40];
    else if (p >= 100 && p <= 107) st.bg = BRIGHT_FG[p - 100];
    else if ((p === 38 || p === 48) && i + 2 < parts.length && parts[i + 1] === 5) {
      const c = color256(parts[i + 2]);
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
  if (!st.fg && !st.bg && !st.bold && !st.dim && !st.italic && !st.underline) return undefined;
  const s: CSSProperties = {};
  // Bold intensifies plain colors (classic terminal behavior).
  if (st.fg) {
    const idx = STD_FG.indexOf(st.fg.toLowerCase());
    s.color = st.bold && idx >= 0 ? BRIGHT_FG[idx] : st.fg;
  }
  if (st.bg) s.backgroundColor = st.bg;
  if (st.bold) s.fontWeight = "bold";
  if (st.dim) s.opacity = 0.75;
  if (st.italic) s.fontStyle = "italic";
  if (st.underline) s.textDecoration = "underline";
  return s;
}

type Seg = { text: string; style?: CSSProperties };

function parseSgr(line: string): Seg[] {
  const clean = line.replace(OSC_RE, "").replace(CSI_NON_SGR_RE, "").replace(/\r/g, "");
  const out: Seg[] = [];
  const st: SgrState = {};
  let last = 0;
  SGR_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  const push = (text: string) => {
    if (text) out.push({ text, style: styleOf(st) });
  };
  while ((m = SGR_RE.exec(clean))) {
    push(clean.slice(last, m.index));
    applySgr(st, m[1]);
    last = m.index + m[0].length;
  }
  push(clean.slice(last));
  return out;
}

// ---------------- file:line links ----------------

// Known source-ish extensions + required :line keeps precision (skips
// URLs, times, version strings).
const LINK_RE = /(^|[\s"'(\[{])([\w~.+@-][\w\-./\\+@~]*\.(?:robot|resource|py|pyi|txt|md|markdown|rst|html|xml|json|yaml|yml|toml|cfg|args|ts|tsx|js|jsx|css|scss|log|sh|java|go|rs)):(\d+)(?::(\d+))?(?!\d)/g;

export type TerminalLineOpts = {
  onOpenFile: (relPath: string, lineNo?: number) => void;
  /** Raw find query (case-insensitive highlight). */
  find?: string;
  /** Shared running counter → global occurrence index across lines. */
  counter: { n: number };
  /** Global occurrence index marked as current (-1 = none). */
  current?: number;
};

export function renderTerminalLine(line: string, key: string | number, opts: TerminalLineOpts): ReactNode {
  const segs = parseSgr(line);
  if (!segs.length) return "\u00a0";
  const find = (opts.find ?? "").trim().toLowerCase();
  const out: ReactNode[] = [];
  let k = 0;
  const emitText = (text: string, style: CSSProperties | undefined, link?: { rel: string; lineNo: number }) => {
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
        return (
          <button
            key={elKey}
            className="term-link"
            onClick={(e) => { e.stopPropagation(); opts.onOpenFile(link.rel, link.lineNo); }}
            title={`${link.rel}:${link.lineNo} — open in editor`}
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
    if (!find) {
      out.push(emit(text, -1));
      return;
    }
    const low = text.toLowerCase();
    let last = 0;
    let i = low.indexOf(find);
    while (i >= 0) {
      if (i > last) out.push(emit(text.slice(last, i), -1));
      out.push(emit(text.slice(i, i + find.length), opts.counter.n++));
      last = i + find.length;
      i = low.indexOf(find, last);
    }
    if (last < text.length) out.push(emit(text.slice(last), -1));
    else if (last === 0) out.push(emit(text, -1));
  };
  for (const seg of segs) {
    LINK_RE.lastIndex = 0;
    let last = 0;
    let m: RegExpExecArray | null;
    let matched = false;
    while ((m = LINK_RE.exec(seg.text))) {
      matched = true;
      const [, pre, rel, lineNo] = m;
      emitText(seg.text.slice(last, m.index) + pre, seg.style);
      emitText(rel, seg.style, { rel, lineNo: parseInt(lineNo, 10) });
      last = m.index + m[0].length;
    }
    if (!matched) emitText(seg.text, seg.style);
    else if (last < seg.text.length) emitText(seg.text.slice(last), seg.style);
  }
  return out;
}
