// GitLens-lite: blame after line, history heat, coverage, flaky, TODO→Kanban.
// All best-effort; missing backend data simply yields no decorations.
import { api } from "./api";
import { isRobotFile } from "./robotLanguage";

type BlameLine = { author: string; date: string; hash: string };

async function gitBlameLines(root: string, file: string): Promise<Record<number, BlameLine>> {
  const out: Record<number, BlameLine> = {};
  try {
    if (!root || !file) return out;
    const rel = file.startsWith(root) ? file.slice(root.length).replace(/^[/\\]/, "") : file;
    const res = await api.runShell(root, `git blame --line-porcelain -- "${rel.replace(/"/g, "")}"`);
    if (res.code !== 0 || !res.output) return out;
    const lines = res.output.split("\n");
    let ln = 0;
    let author = "";
    let date = "";
    let hash = "";
    for (const l of lines) {
      if (/^[0-9a-f]{40} \d+ \d+/.test(l)) {
        hash = l.slice(0, 8);
        ln++;
      } else if (l.startsWith("author ")) author = l.slice(7).slice(0, 20);
      else if (l.startsWith("author-time ")) {
        try { date = new Date(Number(l.slice(12)) * 1000).toISOString().slice(0, 10); } catch { date = ""; }
        out[ln] = { author, date, hash };
      }
    }
  } catch { /* ignore */ }
  return out;
}

export async function syncBlameLens(mon: any, editors: { ed: any; file: string }[], root: string, enabled: boolean) {
  try {
    if (!mon || !enabled) {
      for (const { ed } of editors) {
        try {
          const prev: string[] = (ed as any).__blameIds ?? [];
          if (prev.length) ed.deltaDecorations?.(prev, []);
          (ed as any).__blameIds = [];
        } catch { /* ignore */ }
      }
      return;
    }
    for (const { ed, file } of editors) {
      try {
        if (!ed || !file || !isRobotFile(file)) continue;
        const model = ed.getModel?.();
        if (!model) continue;
        const blame = await gitBlameLines(root, file);
        if (!Object.keys(blame).length) continue;
        const prev: string[] = (ed as any).__blameIds ?? [];
        try { if (prev.length) ed.deltaDecorations?.(prev, []); } catch { /* ignore */ }
        const decos = Object.entries(blame).slice(0, 300).map(([lnStr, b]) => {
          const ln = Number(lnStr);
          let maxCol = 1;
          try { maxCol = model.getLineMaxColumn?.(ln) ?? 1; } catch { /* ignore */ }
          // Heat by age: recent (<7d) green, <30d yellow, else muted.
          let heat = "var(--faint)";
          try {
            const d = new Date(b.date).getTime();
            if (Number.isFinite(d)) {
              const ageDays = (Date.now() - d) / 86400000;
              heat = ageDays < 7 ? "var(--green)" : ageDays < 30 ? "var(--yellow)" : "var(--faint)";
            }
          } catch { /* ignore */ }
          return {
            range: new mon.Range(ln, maxCol, ln, maxCol),
            options: {
              after: { content: `  ${b.author} • ${b.date} • ${b.hash}`, inlineClassName: "easyrf-blame" },
              overviewRuler: { color: heat === "var(--green)" ? "#34d399" : heat === "var(--yellow)" ? "#fbbf24" : "#5b6478", position: mon.editor?.OverviewRulerLane?.Right ?? 2 },
            },
          };
        });
        (ed as any).__blameIds = ed.deltaDecorations?.([], decos) ?? [];
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

export async function syncCoverageLens(mon: any, editors: { ed: any; file: string }[], root: string, enabled: boolean) {
  try {
    if (!mon) return;
    for (const { ed, file } of editors) {
      try {
        const model = ed?.getModel?.();
        if (!model) continue;
        const prev: string[] = (ed as any).__covIds ?? [];
        try { if (prev.length) ed.deltaDecorations?.(prev, []); } catch { /* ignore */ }
        (ed as any).__covIds = [];
        if (!enabled || !file || !isRobotFile(file) || !root) continue;
        let unused: { name: string; line: number }[] = [];
        try {
          const res = await api.findUnused(root);
          unused = (res ?? []).filter((u: any) => u.source && file.endsWith(u.source)).map((u: any) => ({ name: u.name, line: u.line }));
        } catch { /* ignore */ }
        if (!unused.length) continue;
        const decos = unused.slice(0, 100).map((u) => ({
          range: new mon.Range(u.line, 1, u.line, 1),
          options: { isWholeLine: true, className: "easyrf-uncovered", hoverMessage: { value: `Uncovered: "${u.name}" never used in workspace` } },
        }));
        (ed as any).__covIds = ed.deltaDecorations?.([], decos) ?? [];
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
}

export type FlakyInfo = Record<string, { runs: number; fails: number; rate: number }>;

export async function computeFlaky(root: string, maxRuns = 5): Promise<FlakyInfo> {
  const out: FlakyInfo = {};
  try {
    if (!root) return out;
    const runs = await api.listRuns(root);
    const recent = (runs ?? []).slice(0, maxRuns);
    if (recent.length < 2) return out;
    const perTest: Record<string, { runs: number; fails: number }> = {};
    for (const r of recent) {
      if (!r.output_xml) continue;
      try {
        const tree = await api.reportTree(r.output_xml);
        const walk = (s: any) => {
          for (const t of s?.tests ?? []) {
            if (!t?.name) continue;
            const e = perTest[t.name] ?? { runs: 0, fails: 0 };
            e.runs++;
            if (String(t.status).toUpperCase() !== "PASS" && String(t.status).toUpperCase() !== "SKIP") e.fails++;
            perTest[t.name] = e;
          }
          for (const c of s?.suites ?? []) walk(c);
        };
        if ((tree as any)?.root) walk((tree as any).root);
      } catch { /* ignore one bad report */ }
    }
    for (const [name, v] of Object.entries(perTest)) {
      if (v.runs >= 2 && v.fails > 0 && v.fails < v.runs) {
        out[name] = { runs: v.runs, fails: v.fails, rate: v.fails / v.runs };
      }
    }
  } catch { /* ignore */ }
  return out;
}

export function createKanbanTask(root: string, title: string, desc: string): boolean {
  try {
    if (!root || !title.trim()) return false;
    const LS_KEY = "easyrf.kanban.v1";
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Record<string, any>;
    const board = all[root] ?? { tasks: [], columns: ["backlog", "todo", "dev", "done"], wip: {} };
    const task = { id: `${Date.now()}`, title: title.trim().slice(0, 120), desc: desc.slice(0, 500), column: "backlog", updated: Date.now(), priority: "none" as const, checklist: [] };
    board.tasks = [task, ...(board.tasks ?? [])];
    all[root] = board;
    localStorage.setItem(LS_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}
