// Round-5 editor upgrades for EasyRF code editor.
// Every feature is gated by its own settings key (see settings.ts +
// codeEditorConfig.ts functional groups (navigate, select-cursor, lines-text, ...). When OFF the feature is a no-op,
// so disabling in Settings truly turns it off.
// All functions are defensive: any failure is a silent no-op.

import { isRobotFile, matchSectionHeader } from "./robotLanguage";

export type Round5Ctx = {
  actionsRef: React.MutableRefObject<any>;
  settingsRef: React.MutableRefObject<any>;
  editorsRef?: React.MutableRefObject<Record<string, any>>;
  paneFilesRef?: React.MutableRefObject<Record<string, string>>;
};

function edOn(ctx: Round5Ctx | undefined, key: string, def = true): boolean {
  try {
    const v = (ctx?.settingsRef?.current as any)?.editor?.[key];
    return typeof v === "boolean" ? v : def;
  } catch { return def; }
}

function toast(ctx: Round5Ctx | undefined, msg: string, kind: "info" | "warning" | "success" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function fileForEditor(ed: any, ctx: Round5Ctx): string {
  try {
    const model = curModel(ed);
    for (const [id, other] of Object.entries(ctx.editorsRef?.current ?? {})) {
      try {
        if (other && (other as any)?.getModel?.() === model) return ctx.paneFilesRef?.current?.[id] ?? "";
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
  return "";
}

// ---------------------------------------------------------------------------
// 1. Auto-fold sections on open — pure helper + mount hook
// ---------------------------------------------------------------------------

/** 1-based header lines of fold-worthy Settings/Variables/Comments sections. Pure. */
export function sectionsToAutoFoldPure(content: string): number[] {
  const out: number[] = [];
  try {
    if (!content || !content.includes("***")) return out;
    const lines = content.split("\n");
    if (lines.length > 5000) return out;
    type Sec = { line: number; kind: string };
    const secs: Sec[] = [];
    for (let i = 0; i < lines.length; i++) {
      const name = matchSectionHeader(lines[i] ?? "");
      if (name == null) continue;
      const n = name.toLowerCase();
      const kind = n.includes("setting") ? "settings" : n.includes("variable") ? "variables" : n.includes("comment") ? "comments" : "";
      if (kind) secs.push({ line: i + 1, kind });
    }
    for (let s = 0; s < secs.length; s++) {
      const start = secs[s].line;
      const end = s + 1 < secs.length ? secs[s + 1].line - 1 : lines.length;
      if (end - start >= 3) out.push(start);
      if (out.length >= 10) break;
    }
  } catch { /* ignore */ }
  return out;
}

export function autoFoldSectionsOnMount(ed: any, _mon: any, ctx: Round5Ctx) {
  try {
    if (!ed || (ed as any).__autoFoldDone) return;
    (ed as any).__autoFoldDone = true;
    if (!edOn(ctx, "autoFoldOnOpen", false)) return;
    if ((ctx.settingsRef?.current as any)?.editor?.folding === false) return;
    const f = fileForEditor(ed, ctx);
    if (f && !isRobotFile(f)) return;
    const model = curModel(ed);
    if (!model || (model.getLineCount?.() ?? 0) > 5000) return;
    let text = "";
    try { text = model.getValue?.() ?? ""; } catch { return; }
    if (!text || text.length > 300_000) return;
    const targets = sectionsToAutoFoldPure(text);
    if (!targets.length) return;
    setTimeout(() => {
      try {
        if (!edOn(ctx, "autoFoldOnOpen", false)) return;
        for (const ln of targets) {
          try {
            ed.setPosition?.({ lineNumber: ln, column: 1 });
            ed.trigger?.("easyrf.autofold", "editor.fold", {});
          } catch { /* ignore single fold */ }
        }
        // Return cursor to top of file for a predictable landing spot.
        try {
          const pos = ed.getPosition?.();
          void pos;
        } catch { /* ignore */ }
      } catch { /* ignore */ }
    }, 350);
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// 2. Back/Forward cursor history — pure helpers + attach + actions
// ---------------------------------------------------------------------------

export type NavPos = { line: number; col: number };

export function navPushPure(
  hist: NavPos[], idx: number, pos: NavPos, maxLen = 100
): { hist: NavPos[]; idx: number } {
  try {
    const clean: NavPos[] = Array.isArray(hist) ? hist.filter((p) => p && Number.isFinite(p.line) && p.line >= 1).slice(-maxLen) : [];
    let i = Number.isFinite(idx) ? Math.min(Math.max(-1, idx), clean.length - 1) : clean.length - 1;
    const last = i >= 0 ? clean[i] : clean[clean.length - 1];
    if (last && last.line === pos.line && Math.abs((last.col ?? 1) - (pos.col ?? 1)) <= 2) {
      return { hist: clean, idx: i >= 0 ? i : clean.length - 1 };
    }
    const next = [...clean.slice(0, i + 1), { line: pos.line, col: pos.col ?? 1 }].slice(-maxLen);
    return { hist: next, idx: next.length - 1 };
  } catch { return { hist, idx }; }
}

export function navGoPure(hist: NavPos[], idx: number, dir: 1 | -1): { pos: NavPos; idx: number } | null {
  try {
    if (!hist.length) return null;
    const ni = idx + dir;
    if (ni < 0 || ni >= hist.length) return null;
    return { pos: hist[ni], idx: ni };
  } catch { return null; }
}

export function attachNavigateHistory(ed: any, _mon: any, ctx: Round5Ctx) {
  try {
    if (!ed || (ed as any).__navHistAttached) return;
    (ed as any).__navHistAttached = true;
    (ed as any).__navHist = [] as NavPos[];
    (ed as any).__navIdx = -1;
    (ed as any).__navLastPush = 0;
    ed.onDidChangeCursorPosition?.((ev: any) => {
      try {
        if (!edOn(ctx, "navigateHistory")) return;
        if ((ed as any).__navJumping) return;
        const p = ev?.position;
        if (!p || !Number.isFinite(p.lineNumber)) return;
        const now = Date.now();
        const lastPush = (ed as any).__navLastPush ?? 0;
        const hist = (ed as any).__navHist as NavPos[];
        const last = hist[(ed as any).__navIdx];
        // Record line jumps immediately; same-line moves only every 1.5s.
        if (last && last.line === p.lineNumber && now - lastPush < 1500) return;
        const r = navPushPure(hist, (ed as any).__navIdx, { line: p.lineNumber, col: p.column ?? 1 });
        (ed as any).__navHist = r.hist;
        (ed as any).__navIdx = r.idx;
        (ed as any).__navLastPush = now;
      } catch { /* ignore */ }
    });
  } catch { /* ignore */ }
}

function navJump(ed: any, ctx: Round5Ctx, dir: 1 | -1) {
  try {
    if (!edOn(ctx, "navigateHistory")) return;
    const hist = (ed as any)?.__navHist as NavPos[];
    if (!hist?.length) { toast(ctx, "No cursor history yet — move around first", "info"); return; }
    const r = navGoPure(hist, (ed as any).__navIdx ?? hist.length - 1, dir);
    if (!r) { toast(ctx, dir === 1 ? "Already at newest position" : "Already at oldest position", "info"); return; }
    (ed as any).__navIdx = r.idx;
    (ed as any).__navJumping = true;
    try {
      ed.revealLineInCenter?.(r.pos.line);
      ed.setPosition?.({ lineNumber: r.pos.line, column: Math.max(1, r.pos.col ?? 1) });
      ed.focus?.();
    } catch { /* ignore */ }
    setTimeout(() => { try { (ed as any).__navJumping = false; } catch { /* ignore */ } }, 300);
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// 3. Sort imports A-Z — pure helper (action registered below)
// ---------------------------------------------------------------------------

const IMPORT_STMT = /^\s*(Resource|Library|Variables)\s+\S+/;
const IMPORT_STMT_PIPE = /^\s*\|\s*(Resource|Library|Variables)\s*\|/i;

/** Sort import statement lines in place within *** Settings ***. Pure. */
export function sortImportsPure(text: string): string | null {
  try {
    if (typeof text !== "string" || !text) return null;
    const lines = text.split("\n");
    if (lines.length > 5000) return null;
    // Only operate inside the Settings section.
    let inSettings = false;
    const idxs: number[] = [];
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i] ?? "";
      const sec = matchSectionHeader(raw);
      if (sec != null) {
        inSettings = /setting/i.test(sec);
        continue;
      }
      if (!inSettings) continue;
      if (/^\s*#/.test(raw) || !raw.trim()) continue;
      if (IMPORT_STMT.test(raw) || IMPORT_STMT_PIPE.test(raw)) idxs.push(i);
    }
    if (idxs.length < 2) return null;
    const cur = idxs.map((i) => lines[i]);
    const sorted = [...cur].sort((a, b) => a.trim().toLowerCase().localeCompare(b.trim().toLowerCase()));
    if (sorted.every((s, k) => s === cur[k])) return null;
    const next = [...lines];
    idxs.forEach((li, k) => { next[li] = sorted[k]; });
    const out = next.join("\n");
    return out === text ? null : out;
  } catch { return null; }
}

// ---------------------------------------------------------------------------
// 4. Extended color preview — pure CSS color parser + provider
// ---------------------------------------------------------------------------

export type CssColor = { r: number; g: number; b: number; a: number };

function clamp01(v: number): number {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  try {
    h = ((h % 360) + 360) % 360;
    s = Math.min(1, Math.max(0, s));
    l = Math.min(1, Math.max(0, l));
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [r + m, g + m, b + m];
  } catch { return [0, 0, 0]; }
}

/** Parse a single rgb()/rgba()/hsl()/hsla() call. Pure. `fn` includes parens. */
export function parseCssColorPure(fn: string): CssColor | null {
  try {
    const m = /^\s*(rgba?|hsla?)\s*\(\s*(.+?)\s*\)\s*$/i.exec(fn ?? "");
    if (!m) return null;
    const kind = m[1].toLowerCase();
    const parts = m[2].split(",").map((s) => s.trim());
    if ((kind === "rgb" || kind === "hsl") && parts.length !== 3) return null;
    if ((kind === "rgba" || kind === "hsla") && parts.length !== 4) return null;
    if (kind === "rgb" || kind === "rgba") {
      const comp = (v: string) => {
        const t = v.trim();
        if (t.endsWith("%")) return clamp01(parseFloat(t) / 100);
        return clamp01(parseFloat(t) / 255);
      };
      const r = comp(parts[0]), g = comp(parts[1]), b = comp(parts[2]);
      if (![r, g, b].every(Number.isFinite)) return null;
      return { r, g, b, a: 1 };
    }
    // hsl/hsla: h deg, s%, l%
    const h = parseFloat(parts[0]);
    const s = parts[1].endsWith("%") ? parseFloat(parts[1]) / 100 : parseFloat(parts[1]);
    const l = parts[2].endsWith("%") ? parseFloat(parts[2]) / 100 : parseFloat(parts[2]);
    if (![h, s, l].every(Number.isFinite)) return null;
    const [r, g, b] = hslToRgb(h, s, l);
    return { r: clamp01(r), g: clamp01(g), b: clamp01(b), a: 1 };
  } catch { return null; }
}

export function registerExtendedColorProvider(mon: any, ctx: Round5Ctx) {
  try {
    for (const lang of ["robotframework", "python", "yaml", "json"]) {
      try {
        mon.languages.registerColorProvider(lang, {
          provideDocumentColors: (model: any) => {
            try {
              const ed: any = (ctx.settingsRef?.current as any)?.editor ?? {};
              if (ed?.colorPreview === false) return [];
              if (ed?.colorPreviewExtended === false) return [];
              if (!model || model.getLineCount() > 3000) return [];
              const out: any[] = [];
              const n = Math.min(model.getLineCount(), 1500);
              const re = /\b(?:rgba?|hsla?)\s*\([^)]{1,60}\)/gi;
              for (let ln = 1; ln <= n; ln++) {
                const line: string = model.getLineContent(ln) ?? "";
                if (!line || line.length > 1000) continue;
                if (!/(rgb|hsl)/i.test(line)) continue;
                re.lastIndex = 0;
                let m: RegExpExecArray | null;
                while ((m = re.exec(line))) {
                  const c = parseCssColorPure(m[0]);
                  if (!c) continue;
                  out.push({
                    color: { red: c.r, green: c.g, blue: c.b, alpha: 1 },
                    range: new mon.Range(ln, m.index + 1, ln, m.index + 1 + m[0].length),
                  });
                  if (out.length >= 100) return out;
                }
              }
              return out;
            } catch { return []; }
          },
          provideColorPresentations: (model: any, info: any) => {
            try {
              const { red, green, blue } = info.color;
              const hex = `#${[red, green, blue].map((v: number) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
              return [{ label: hex, textEdit: { range: info.range, text: hex } }];
            } catch { return []; }
          },
        });
      } catch { /* ignore per-language */ }
    }
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Register Round-5 editor actions + attach per-editor handlers
// ---------------------------------------------------------------------------

export function registerRound5Actions(ed: any, mon: any, ctx: Round5Ctx) {
  const add = (def: { id: string; label: string; order?: number; keybindings?: number[]; run: () => void }) => {
    try { ed.addAction({ ...def, contextMenuGroupId: "easyrf-r5", contextMenuOrder: def.order ?? 90, run: def.run }); } catch { /* ignore */ }
  };

  add({
    id: "easyrf.goBack", label: "Go Back (Cursor History)", order: 90,
    keybindings: [mon.KeyMod.Alt | mon.KeyCode.LeftArrow],
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.navigateHistory === false) return;
      navJump(ed, ctx, -1);
    },
  });
  add({
    id: "easyrf.goForward", label: "Go Forward (Cursor History)", order: 91,
    keybindings: [mon.KeyMod.Alt | mon.KeyCode.RightArrow],
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.navigateHistory === false) return;
      navJump(ed, ctx, 1);
    },
  });

  add({
    id: "easyrf.sortImports", label: "Sort Imports A-Z", order: 92,
    run: () => {
      if ((ctx.settingsRef?.current as any)?.editor?.sortImports === false) {
        toast(ctx, "Sort imports is off — enable Settings → Code editor → Sort imports A-Z", "warning");
        return;
      }
      try {
        const model = curModel(ed);
        if (!model) return;
        const f = fileForEditor(ed, ctx);
        if (f && !isRobotFile(f)) { toast(ctx, "Sort imports works in .robot/.resource files", "info"); return; }
        const text: string = model.getValue?.() ?? "";
        const next = sortImportsPure(text);
        if (!next) { toast(ctx, "Imports already sorted", "info"); return; }
        ed.executeEdits("easyrf.sortImports", [{
          range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())),
          text: next,
        }]);
        toast(ctx, "Imports sorted", "success");
      } catch { /* ignore */ }
    },
  });
}

export function attachRound5Handlers(ed: any, mon: any, ctx: Round5Ctx) {
  void mon;
  try { attachNavigateHistory(ed, mon, ctx); } catch { /* ignore */ }
}
