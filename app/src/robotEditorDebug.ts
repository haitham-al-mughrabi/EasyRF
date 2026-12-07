// Breakpoints + dry-run lint + run-to-cursor + inline debug values.
// Simulated RF debugging: breakpoints persist per file, gutter shows them,
// run-to-cursor runs the test under cursor, dry-run surfaces syntax issues.
import { parseRobotBlocks } from "./robotEditorFeatures";
import { isRobotFile } from "./robotLanguage";
import { LIMITS } from "./limits";

const BP_KEY = "easyrf.breakpoints.v1";

type BPMap = Record<string, number[]>;

function loadAll(): BPMap {
  try {
    const raw = localStorage.getItem(BP_KEY);
    if (!raw) return {};
    const p = JSON.parse(raw);
    if (!p || typeof p !== "object") return {};
    const out: BPMap = {};
    for (const [k, v] of Object.entries(p as Record<string, unknown>)) {
      if (typeof k === "string" && Array.isArray(v)) {
        out[k] = (v as unknown[]).filter((x) => Number.isFinite(x)).map((x) => Number(x)).slice(0, 200);
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveAll(m: BPMap) {
  try {
    localStorage.setItem(BP_KEY, JSON.stringify(m));
  } catch { /* ignore quota */ }
}

export function getBreakpoints(file: string): number[] {
  try {
    return loadAll()[file] ?? [];
  } catch {
    return [];
  }
}

export function toggleBreakpoint(file: string, line: number): number[] {
  try {
    const all = loadAll();
    const list = new Set(all[file] ?? []);
    if (list.has(line)) list.delete(line);
    else list.add(line);
    all[file] = [...list].sort((a, b) => a - b).slice(0, 200);
    saveAll(all);
    return all[file];
  } catch {
    return [];
  }
}

export function clearBreakpoints(file: string) {
  try {
    const all = loadAll();
    delete all[file];
    saveAll(all);
  } catch { /* ignore */ }
}

export function syncBreakpointGutter(mon: any, editors: { ed: any; file: string }[], enabled = true) {
  try {
    if (!mon) return;
    if (!enabled) {
      for (const { ed } of editors) {
        try {
          const prev: string[] = (ed as any).__bpIds ?? [];
          if (prev.length) ed.deltaDecorations?.(prev, []);
          (ed as any).__bpIds = [];
        } catch { /* ignore */ }
      }
      return;
    }
    const all = loadAll();
    for (const { ed, file } of editors) {
      try {
        const model = ed?.getModel?.();
        if (!model || !file) continue;
        const prev: string[] = (ed as any).__bpIds ?? [];
        try {
          if (prev.length) ed.deltaDecorations?.(prev, []);
        } catch { /* ignore */ }
        const lines = all[file] ?? [];
        if (!lines.length || !isRobotFile(file)) { (ed as any).__bpIds = []; continue; }
        const n = model.getLineCount?.() ?? 0;
        const decos = lines.filter((ln) => ln >= 1 && ln <= n).slice(0, 200).map((ln) => ({
          range: new mon.Range(ln, 1, ln, 1),
          options: {
            isWholeLine: false,
            glyphMarginClassName: "easyrf-bp",
            glyphMarginHoverMessage: { value: `Breakpoint at line ${ln} — click with Alt to remove` },
            overviewRuler: { color: "#f85149", position: mon.editor?.OverviewRulerLane?.Left ?? 1 },
            stickiness: 1,
          },
        }));
        (ed as any).__bpIds = ed.deltaDecorations?.([], decos) ?? [];
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

/** Dry-run lint markers (owner "dry"): unclosed blocks + unknown settings already in rf, plus empty test bodies. */
export function computeDryRunDiagnostics(content: string): { line: number; startCol: number; endCol: number; message: string }[] {
  const out: { line: number; startCol: number; endCol: number; message: string }[] = [];
  try {
    if (!content || content.length > LIMITS.featureChars) return out;
    const blocks = parseRobotBlocks(content);
    for (const b of blocks) {
      if (b.kind === "test" && b.endLine <= b.line) {
        out.push({ line: b.line, startCol: 1, endCol: Math.max(2, b.name.length + 1), message: `Test "${b.name}" has no steps — dry-run would report an empty test.` });
      }
      if (out.length >= 50) break;
    }
  } catch { /* ignore */ }
  return out;
}

export function syncDryRunMarkers(mon: any, editors: { ed: any; file: string }[], enabled: boolean) {
  try {
    if (!mon) return;
    for (const { ed } of editors) {
      try {
        const model = ed?.getModel?.();
        if (!model) continue;
        if (!enabled || !isRobotFile((ed as any).__file ?? "")) {
          try { mon.editor.setModelMarkers(model, "dry", []); } catch { /* ignore */ }
          continue;
        }
        let text = "";
        try { text = model.getValue?.() ?? ""; } catch { /* ignore */ }
        const diags = computeDryRunDiagnostics(text).slice(0, 50).map((d) => ({
          severity: mon.MarkerSeverity.Info,
          message: d.message,
          startLineNumber: d.line,
          startColumn: d.startCol,
          endLineNumber: d.line,
          endColumn: d.endCol,
          source: "dry",
        }));
        try { mon.editor.setModelMarkers(model, "dry", diags); } catch { /* ignore */ }
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

/** Attach Alt+Click breakpoint toggle on glyph margin. Call per editor mount. */
export function attachBreakpointHandler(ed: any, mon: any, getFile: () => string, settingsRef?: any) {
  try {
    if ((ed as any).__bpAttached) return;
    (ed as any).__bpAttached = true;
    ed.onMouseDown?.((ev: any) => {
      try {
        try {
          const es: any = settingsRef?.current?.editor ?? null;
          if (es && (es.breakpointGutter === false || es.glyphMargin === false)) return;
        } catch { /* ignore */ }
        const t = ev.target?.type;
        const isGlyph = t === mon.editor.MouseTargetType.GUTTER_GLYPH_MARGIN || t === 2;
        if (!isGlyph || !ev.target?.position) return;
        if (!(ev.event?.altKey || ev.event?.metaKey)) return;
        const file = getFile();
        if (!file || !isRobotFile(file)) return;
        const ln = ev.target.position.lineNumber;
        toggleBreakpoint(file, ln);
        ev.event?.preventDefault?.();
        // Refresh this editor only.
        try { syncBreakpointGutter(mon, [{ ed, file }]); } catch { /* ignore */ }
      } catch { /* ignore */ }
    });
  } catch { /* ignore */ }
}
