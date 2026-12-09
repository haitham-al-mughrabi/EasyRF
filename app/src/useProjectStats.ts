// Project stats data (index, coverage, quarantine) extracted from StatsPanel.
// UI (tabs, search, tables) stays in the panel. Pure move — no behavior change.
import { useEffect, useState } from "react";
import { api } from "./api";

export type Stats = {
  files: Record<string, number>;
  keywords_by_layer: Record<string, number>;
  variables: number;
  violation_total: number;
  violations: { file: string; message: string; line: number }[];
  unused?: { kind: string; name: string; source: string; line: number }[];
};

export type Coverage = {
  loading: boolean; ran: number; passed: number; failed: number; skipped: number;
  bySuite: { suite: string; pass: number; fail: number; skip: number }[];
  unrun: string[]; lastRun: string;
};

const QUAR_KEY = "easyrf.quarantine.v1";

function loadQuarantine(): string[] {
  try {
    const raw = localStorage.getItem(QUAR_KEY);
    const p = raw ? JSON.parse(raw) : [];
    return Array.isArray(p) ? p.filter((x) => typeof x === "string").slice(0, 500) : [];
  } catch { return []; }
}

export default function useProjectStats(root: string) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [unused, setUnused] = useState<{ kind: string; name: string; source: string; line: number }[] | null>(null);
  const [err, setErr] = useState("");
  const [cov, setCov] = useState<Coverage | null>(null);
  const [quar, setQuar] = useState<string[]>(loadQuarantine);

  useEffect(() => {
    if (!root) return;
    api.projectStats(root).then(setStats).catch((e) => setErr(String(e)));
    api.findUnused(root).then(setUnused).catch(() => setUnused([]));
  }, [root]);

  function toggleQuar(name: string) {
    setQuar((prev) => {
      const next = prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name].slice(0, 500);
      try { localStorage.setItem(QUAR_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }

  async function loadCoverage() {
    if (!root || cov?.loading) return;
    setCov((c) => ({ loading: true, ran: c?.ran ?? 0, passed: c?.passed ?? 0, failed: c?.failed ?? 0, skipped: c?.skipped ?? 0, bySuite: c?.bySuite ?? [], unrun: c?.unrun ?? [], lastRun: c?.lastRun ?? "" }));
    try {
      const runs = await api.listRuns(root).catch(() => []);
      if (!runs.length) {
        setCov({ loading: false, ran: 0, passed: 0, failed: 0, skipped: 0, bySuite: [], unrun: [], lastRun: "" });
        return;
      }
      const latest = runs[0];
      const exists = await api.pathsExist([latest.output_xml]).catch(() => [true]);
      let flat: { suite: string; status: string }[] = [];
      if (exists[0]) {
        try {
          const tree = await api.reportTree(latest.output_xml);
          const walk = (s: any, out: { suite: string; status: string }[]) => {
            for (const tst of s.tests ?? []) out.push({ suite: s.name || "", status: tst.status });
            for (const sub of s.suites ?? []) walk(sub, out);
          };
          walk(tree.root, flat);
        } catch { /* keep empty */ }
      }
      const byMap = new Map<string, { pass: number; fail: number; skip: number }>();
      let passed = 0, failed = 0, skipped = 0;
      for (const f of flat) {
        let e = byMap.get(f.suite);
        if (!e) { e = { pass: 0, fail: 0, skip: 0 }; byMap.set(f.suite, e); }
        if (f.status === "PASS") { e.pass++; passed++; }
        else if (f.status === "SKIP") { e.skip++; skipped++; }
        else { e.fail++; failed++; }
      }
      let allSuites: string[] = [];
      try {
        const res = await api.listRobotSuites(root);
        allSuites = res.files ?? [];
      } catch { allSuites = []; }
      const ranNames = new Set([...byMap.keys()].map((s) => s.toLowerCase()));
      const ranFiles = new Set((latest.suites ?? []).map((s: string) => s.toLowerCase()));
      const unrun = allSuites.filter((f) => {
        const base = f.split("/").pop()?.replace(/\.robot$/i, "").toLowerCase() ?? "";
        return base && !ranNames.has(base) && !ranFiles.has(f.toLowerCase());
      }).slice(0, 100);
      setCov({
        loading: false, ran: flat.length, passed, failed, skipped,
        bySuite: [...byMap.entries()].map(([suite, v]) => ({ suite, ...v })).sort((a, b) => (b.fail - a.fail) || (b.pass + b.fail + b.skip) - (a.pass + a.fail + a.skip)),
        unrun, lastRun: latest.output_xml,
      });
    } catch {
      setCov((c) => ({ loading: false, ran: c?.ran ?? 0, passed: c?.passed ?? 0, failed: c?.failed ?? 0, skipped: c?.skipped ?? 0, bySuite: c?.bySuite ?? [], unrun: c?.unrun ?? [], lastRun: c?.lastRun ?? "" }));
    }
  }

  return { stats, unused, err, cov, quar, toggleQuar, loadCoverage };
}
