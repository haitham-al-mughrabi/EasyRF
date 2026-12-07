import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, type DiskUsage, type ProcessInfo, type RunRecord, type SystemStats } from "./api";
import { useT } from "./i18n";
import type { Settings } from "./settings";

export type EditorSnapshot = {
  panes: number;
  tabs: number;
  dirty: number;
  openChars: number;
  pinned: number;
  indexKeywords: number;
  indexVars: number;
  diagnostics: number;
  problems: number;
};

export type RunnerSnapshot = {
  bridgeRunning: boolean;
  bridgeClients: number;
  bridgeNames: string;
  queueLen: number;
  runSeq: number;
  saveSeq: number;
};

type PerfTab = "overview" | "cpu" | "processes" | "editor" | "runners" | "storage";

const TAB_KEY = "easyrf.perf.tab.v1";
const TABS: PerfTab[] = ["overview", "cpu", "processes", "editor", "runners", "storage"];

function loadTab(): PerfTab {
  try {
    const v = localStorage.getItem(TAB_KEY);
    if (v && (TABS as string[]).includes(v)) return v as PerfTab;
  } catch { /* ignore */ }
  return "overview";
}

function fmtBytes(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  if (n < 1024) return `${Math.round(n)} B`;
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = n;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u += 1;
  }
  return `${v >= 100 ? v.toFixed(0) : v.toFixed(1)} ${units[u]}`;
}

function fmtNum(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return Math.round(n).toLocaleString();
}

function fmtPct(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return `${n.toFixed(1)}%`;
}

function clampPct(n: number | null | undefined): number | null {
  if (n == null || !Number.isFinite(n)) return null;
  return Math.min(100, Math.max(0, n));
}

function fmtUptime(s: number | null | undefined): string {
  if (s == null || !Number.isFinite(s)) return "—";
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function agoSec(ts: number | null): number | null {
  if (!ts) return null;
  return Math.max(0, Math.round((Date.now() - ts) / 1000));
}

function lsBytes(): { total: number; keys: { key: string; bytes: number }[] } {
  try {
    const keys: { key: string; bytes: number }[] = [];
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const v = localStorage.getItem(k) ?? "";
      const b = (k.length + v.length) * 2;
      total += b;
      keys.push({ key: k, bytes: b });
    }
    keys.sort((a, b) => b.bytes - a.bytes);
    return { total, keys: keys.slice(0, 12) };
  } catch {
    return { total: 0, keys: [] };
  }
}

function ssBytes(): number {
  try {
    let total = 0;
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (!k) continue;
      total += (k.length + (sessionStorage.getItem(k) ?? "").length) * 2;
    }
    return total;
  } catch {
    return 0;
  }
}

function Spark({ data, color, height = 36 }: { data: number[]; color: string; height?: number }) {
  if (!data.length) return <div className="muted" style={{ fontSize: 11 }}>—</div>;
  const w = 160;
  const h = height;
  const max = Math.max(1, ...data);
  const min = Math.min(...data);
  const span = Math.max(1, max - min);
  const pts = data
    .map((v, i) => {
      const x = data.length === 1 ? w : (i / (data.length - 1)) * w;
      const y = h - 3 - ((v - min) / span) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg width={w} height={h} style={{ display: "block", maxWidth: "100%" }} aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function kindColor(kind: string): string {
  switch (kind) {
    case "app": return "var(--accent)";
    case "robot": return "var(--green)";
    case "pabot": return "var(--purple, var(--accent))";
    case "python": return "var(--yellow)";
    case "node": return "var(--green)";
    case "ollama": return "var(--purple, var(--accent))";
    case "git": return "var(--muted)";
    default: return "var(--muted)";
  }
}

// Performance: live consumption of the whole app — JS heap, DOM, FPS,
// OS CPU/RAM, live processes (app/python/robot/pabot/…), editor buffers,
// runners/bridge, storage quota + project disk, and system.
// Sampling cost is governed by Settings → Performance (interval, history,
// low-overhead mode, project-size + process toggles).
// All numbers are sampled live: webview APIs for heap/DOM/FPS/storage,
// sysinfo via Tauri for OS + processes, editor/runner state via props.
export default function PerformancePanel({ root, settings, onSettings, editor, runner, onJump }: {
  root: string;
  settings: Settings;
  onSettings: (s: Settings) => void;
  editor: EditorSnapshot;
  runner: RunnerSnapshot;
  onJump?: (absPath: string, line: number) => void;
}) {
  const { t } = useT();
  const perf = settings.performance;
  const includeProcs = (perf as any).includeProcesses !== false;
  const [tab, setTab] = useState<PerfTab>(loadTab);
  const [heap, setHeap] = useState<{ used: number | null; total: number | null; limit: number | null }>({ used: null, total: null, limit: null });
  const [heapAvail, setHeapAvail] = useState(true);
  const [dom, setDom] = useState(0);
  const [fps, setFps] = useState<number | null>(null);
  const [longTasks, setLongTasks] = useState(0);
  const [resources, setResources] = useState(0);
  const [resBytes, setResBytes] = useState<number | null>(null);
  const [quota, setQuota] = useState<{ usage: number | null; quota: number | null }>({ usage: null, quota: null });
  const [ls, setLs] = useState<{ total: number; keys: { key: string; bytes: number }[] }>({ total: 0, keys: [] });
  const [ss, setSs] = useState(0);
  const [heapHist, setHeapHist] = useState<number[]>([]);
  const [fpsHist, setFpsHist] = useState<number[]>([]);
  const [domHist, setDomHist] = useState<number[]>([]);
  const [cpuHist, setCpuHist] = useState<number[]>([]);
  const [memHist, setMemHist] = useState<number[]>([]);
  const [disk, setDisk] = useState<DiskUsage | null>(null);
  const [diskErr, setDiskErr] = useState("");
  const [diskLoading, setDiskLoading] = useState(false);
  const [diskAt, setDiskAt] = useState<number | null>(null);
  const [sys, setSys] = useState<SystemStats | null>(null);
  const [sysErr, setSysErr] = useState("");
  const [sysAt, setSysAt] = useState<number | null>(null);
  const [procs, setProcs] = useState<ProcessInfo[] | null>(null);
  const [procsErr, setProcsErr] = useState("");
  const [procsAt, setProcsAt] = useState<number | null>(null);
  const [procFilter, setProcFilter] = useState("");
  const [procSort, setProcSort] = useState<"mem" | "cpu">("mem");
  const [runs, setRuns] = useState<RunRecord[] | null>(null);
  const [nonce, setNonce] = useState(0);
  const [copied, setCopied] = useState(false);

  const fpsFrames = useRef(0);
  const fpsLast = useRef(0);
  const longCount = useRef(0);
  const perfRef = useRef(perf);
  perfRef.current = perf;
  const sysBusy = useRef(false);
  const procBusy = useRef(false);
  const diskBusy = useRef(false);

  function pickTab(id: PerfTab) {
    setTab(id);
    try { localStorage.setItem(TAB_KEY, id); } catch { /* ignore */ }
  }

  // Long-task counter (main-thread jank). One observer per mount.
  useEffect(() => {
    longCount.current = 0;
    setLongTasks(0);
    try {
      const PO = (window as any).PerformanceObserver;
      if (!PO) return;
      const ob = new PO((list: any) => {
        longCount.current += list.getEntries?.().length ?? 0;
        setLongTasks(longCount.current);
      });
      ob.observe({ entryTypes: ["longtask"] });
      return () => {
        try { ob.disconnect(); } catch { /* ignore */ }
      };
    } catch {
      return;
    }
  }, []);

  const sample = useCallback(() => {
    if (!perfRef.current.enabled) return;
    try {
      const mem = (performance as any).memory;
      if (!mem || typeof mem.usedJSHeapSize !== "number") {
        setHeapAvail(false);
        setHeap({ used: null, total: null, limit: null });
      } else {
        setHeapAvail(true);
        const used = mem.usedJSHeapSize;
        const total = typeof mem.totalJSHeapSize === "number" ? mem.totalJSHeapSize : null;
        const limit = typeof mem.jsHeapSizeLimit === "number" ? mem.jsHeapSizeLimit : null;
        setHeap({ used, total, limit });
        setHeapHist((h) => [...h, used].slice(-perfRef.current.historyLen));
      }
    } catch {
      setHeapAvail(false);
    }
    try {
      const n = document.getElementsByTagName("*").length;
      setDom(n);
      setDomHist((h) => [...h, n].slice(-perfRef.current.historyLen));
    } catch { /* ignore */ }
    if (!perfRef.current.lowOverhead) {
      try {
        const entries = performance.getEntriesByType("resource") as any[];
        setResources(entries.length);
        let bytes: number | null = null;
        if (entries.length) {
          let sum = 0;
          let any = false;
          for (const e of entries.slice(-200)) {
            if (typeof e.transferSize === "number" && e.transferSize > 0) {
              sum += e.transferSize;
              any = true;
            }
          }
          bytes = any ? sum : null;
        }
        setResBytes(bytes);
      } catch {
        setResources(0);
      }
    }
    try {
      setLs(lsBytes());
      setSs(ssBytes());
    } catch { /* ignore */ }
    try {
      const nav = (navigator as any);
      if (nav?.storage?.estimate) {
        void nav.storage.estimate().then((e: any) => {
          setQuota({
            usage: typeof e?.usage === "number" ? e.usage : null,
            quota: typeof e?.quota === "number" ? e.quota : null,
          });
        }).catch(() => {});
      }
    } catch { /* ignore */ }
  }, []);

  const refreshSys = useCallback(async () => {
    if (!perfRef.current.enabled || sysBusy.current) return;
    sysBusy.current = true;
    try {
      const s = await api.systemStats();
      // Sanitize backend numbers: never trust IPC to be finite/in-range.
      const cpu = Number.isFinite(s.cpuUsage) ? Math.max(0, s.cpuUsage) : 0;
      const cores = Array.isArray(s.cpuPerCore) ? s.cpuPerCore.map((c) => (Number.isFinite(c) ? Math.max(0, c) : 0)) : [];
      const clean: SystemStats = {
        ...s,
        cpuUsage: cpu,
        cpuPerCore: cores,
        cpu_count: cores.length || s.cpu_count || 0,
      };
      setSys(clean);
      setSysErr("");
      setSysAt(Date.now());
      setCpuHist((h) => [...h, cpu].slice(-perfRef.current.historyLen));
      if (Number.isFinite(s.memUsed)) {
        setMemHist((h) => [...h, s.memUsed].slice(-perfRef.current.historyLen));
      }
    } catch (e: any) {
      setSysErr(String((e as any)?.message ?? e ?? "failed"));
    } finally {
      sysBusy.current = false;
    }
    const wantProcs = (perfRef.current as any).includeProcesses !== false;
    if (!wantProcs) {
      setProcs(null);
      setProcsErr("");
      setProcsAt(null);
      return;
    }
    if (procBusy.current) return;
    procBusy.current = true;
    try {
      const p = await api.processSnapshot();
      const clean = (Array.isArray(p) ? p : []).filter((x) => x && Number.isFinite(x.pid)).slice(0, 60);
      setProcs(clean);
      setProcsErr("");
      setProcsAt(Date.now());
    } catch (e: any) {
      setProcsErr(String((e as any)?.message ?? e ?? "failed"));
    } finally {
      procBusy.current = false;
    }
  }, []);

  // FPS probe: count rAF frames over 1s windows. Skipped in low-overhead mode.
  useEffect(() => {
    if (!perf.enabled || perf.lowOverhead) {
      setFps(null);
      return;
    }
    let dead = false;
    let raf = 0;
    fpsFrames.current = 0;
    fpsLast.current = performance.now();
    const tick = () => {
      if (dead) return;
      fpsFrames.current += 1;
      const now = performance.now();
      if (now - fpsLast.current >= 1000) {
        const v = Math.round((fpsFrames.current * 1000) / Math.max(1, now - fpsLast.current));
        if (!dead) {
          setFps(v);
          setFpsHist((h) => [...h, v].slice(-perfRef.current.historyLen));
        }
        fpsFrames.current = 0;
        fpsLast.current = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
    };
  }, [perf.enabled, perf.lowOverhead]);

  // Timed sampling (webview side + OS side together so numbers line up).
  useEffect(() => {
    sample();
    void refreshSys();
    if (!perf.enabled || !perf.autoRefresh) return;
    const id = setInterval(() => {
      sample();
      void refreshSys();
    }, Math.min(10000, Math.max(1000, perf.refreshMs)));
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perf.enabled, perf.autoRefresh, perf.refreshMs, nonce, root, (perf as any).includeProcesses]);

  const refreshDisk = useCallback(async () => {
    if (!root || !perfRef.current.enabled || !perfRef.current.includeProjectSize || diskBusy.current) return;
    diskBusy.current = true;
    setDiskLoading(true);
    setDiskErr("");
    try {
      const d = await api.projectDiskUsage(root);
      setDisk(d);
      setDiskAt(Date.now());
    } catch (e: any) {
      setDiskErr(String((e as any)?.message ?? e ?? "failed"));
      setDisk(null);
    } finally {
      setDiskLoading(false);
      diskBusy.current = false;
    }
  }, [root]);

  useEffect(() => {
    setDisk(null);
    setDiskErr("");
    setDiskAt(null);
    if (root && perf.enabled && perf.includeProjectSize) void refreshDisk();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, perf.enabled, perf.includeProjectSize, nonce]);

  useEffect(() => {
    if (!root) {
      setRuns(null);
      return;
    }
    api.listRuns(root).then(setRuns).catch(() => setRuns([]));
  }, [root, runner.runSeq, nonce]);

  const procGroups = useMemo(() => {
    const list = procs ?? [];
    const sum = (kind: string) => {
      const g = list.filter((p) => p.kind === kind);
      return {
        n: g.length,
        mem: g.reduce((a, p) => a + (Number.isFinite(p.memBytes) ? p.memBytes : 0), 0),
        cpu: g.reduce((a, p) => a + (Number.isFinite(p.cpuUsage) ? p.cpuUsage : 0), 0),
      };
    };
    return {
      app: list.find((p) => p.kind === "app") ?? null,
      python: sum("python"),
      robot: sum("robot"),
      pabot: sum("pabot"),
      node: sum("node"),
      ollama: sum("ollama"),
    };
  }, [procs]);

  const shownProcs = useMemo(() => {
    const q = procFilter.trim().toLowerCase();
    let list = procs ?? [];
    if (q) {
      list = list.filter((p) =>
        `${p.kind} ${p.name} ${p.pid} ${p.cmd}`.toLowerCase().includes(q),
      );
    }
    const sorted = [...list].sort((a, b) =>
      procSort === "cpu"
        ? (b.cpuUsage ?? 0) - (a.cpuUsage ?? 0) || (b.memBytes ?? 0) - (a.memBytes ?? 0)
        : (b.memBytes ?? 0) - (a.memBytes ?? 0) || (b.cpuUsage ?? 0) - (a.cpuUsage ?? 0),
    );
    return sorted.slice(0, 30);
  }, [procs, procFilter, procSort]);

  function refreshAll() {
    sample();
    void refreshSys();
    void refreshDisk();
    setNonce((n) => n + 1);
  }

  function exportJson() {
    const payload = {
      at: new Date().toISOString(),
      root,
      heap: heapAvail ? heap : { unavailable: true },
      dom,
      fps,
      longTasks,
      resources,
      resBytes,
      quota,
      localStorage: ls,
      sessionStorageBytes: ss,
      disk,
      diskSampledAt: diskAt ? new Date(diskAt).toISOString() : null,
      system: sys,
      systemSampledAt: sysAt ? new Date(sysAt).toISOString() : null,
      processes: procs,
      processesSampledAt: procsAt ? new Date(procsAt).toISOString() : null,
      editor,
      runner: {
        bridgeRunning: runner.bridgeRunning,
        bridgeClients: runner.bridgeClients,
        bridgeNames: runner.bridgeNames,
        queueLen: runner.queueLen,
      },
      runs: (runs ?? []).slice(0, 20),
      sources: {
        heap: "webview performance.memory (Chromium only)",
        fps: "webview rAF probe",
        system: "OS via Tauri sysinfo",
        processes: "OS via Tauri sysinfo",
        disk: "backend directory walk",
      },
      device: {
        cpus: (navigator as any).hardwareConcurrency ?? null,
        deviceMemory: (navigator as any).deviceMemory ?? null,
        platform: (navigator as any).platform ?? "",
        userAgent: navigator.userAgent,
        language: navigator.language,
        online: navigator.onLine,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `easyrf-performance-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function copySummary() {
    const appMem = sys ? fmtBytes(sys.appMem) : "—";
    const lines = [
      `# ${t("perf.title" as any)}`,
      ``,
      `- heap: ${heapAvail ? `${fmtBytes(heap.used)} / ${fmtBytes(heap.total)} (limit ${fmtBytes(heap.limit)})` : "n/a (browser)"}`,
      `- dom: ${fmtNum(dom)} nodes · fps: ${fps ?? "—"} · long tasks: ${longTasks}`,
      `- cpu: ${sys ? fmtPct(sys.cpuUsage) : "—"} (${sys?.cpu_count ?? "?"} cores) · ram: ${sys ? `${fmtBytes(sys.memUsed)} / ${fmtBytes(sys.memTotal)}` : "—"}`,
      `- app: pid ${sys?.appPid ?? "?"} · cpu ${sys ? fmtPct(sys.appCpu) : "—"} · mem ${appMem}`,
      `- procs: python ${fmtBytes(procGroups.python.mem)} (${procGroups.python.n}) · robot ${fmtBytes(procGroups.robot.mem)} (${procGroups.robot.n}) · pabot ${fmtBytes(procGroups.pabot.mem)} (${procGroups.pabot.n})`,
      `- editor: ${editor.panes} pane(s), ${editor.tabs} tab(s), ${editor.dirty} dirty, ${fmtBytes(editor.openChars)} open`,
      `- index: ${editor.indexKeywords} keywords, ${editor.indexVars} variables · diagnostics: ${editor.diagnostics}`,
      `- runners: bridge ${runner.bridgeRunning ? `on (${runner.bridgeClients})` : "off"} · queue ${runner.queueLen} · runs ${runs?.length ?? "?"}`,
      `- storage: quota ${fmtBytes(quota.usage)} / ${fmtBytes(quota.quota)} · localStorage ${fmtBytes(ls.total)}`,
      `- project: ${disk ? `${fmtBytes(disk.totalBytes)} in ${disk.fileCount} files` : diskErr || "—"}`,
    ].join("\n");
    const done = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    };
    try {
      void navigator.clipboard.writeText(lines).then(done, done);
    } catch {
      done();
    }
  }

  const memPct = sys && sys.memTotal ? clampPct((sys.memUsed / Math.max(1, sys.memTotal)) * 100) : null;
  const heapPct = heap.used != null && heap.limit ? clampPct((heap.used / heap.limit) * 100) : null;
  const quotaPct = quota.usage != null && quota.quota ? clampPct((quota.usage / quota.quota) * 100) : null;
  const totalRuns = runs?.length ?? null;
  const lastRun = runs?.[0] ?? null;
  const sysAge = agoSec(sysAt);
  const procsAge = agoSec(procsAt);
  const staleAfter = Math.max(2, Math.ceil((perf.refreshMs || 2000) / 1000) * 2);
  const isStale = (age: number | null) => age != null && age > staleAfter;

  function tabLabel(id: PerfTab): string {
    switch (id) {
      case "overview": return t("perf.tabOverview" as any);
      case "cpu": return t("perf.tabCpu" as any);
      case "processes": return t("perf.tabProcs" as any);
      case "editor": return t("perf.tabEditor" as any);
      case "runners": return t("perf.tabRunners" as any);
      case "storage": return t("perf.tabStorage" as any);
    }
  }

  function ageLine(age: number | null, srcKey: string) {
    return (
      <span className="muted" style={{ fontSize: 11 }}>
        {age == null ? t("perf.na" as any) : t("perf.updatedAgo" as any, { n: String(age) })}
        {age != null && isStale(age) ? ` · ${t("perf.stale" as any)}` : ""}
        {` · ${t(srcKey as any)}`}
      </span>
    );
  }

  if (!perf.enabled) {
    return (
      <div className="panel">
        <div className="panel-card" style={{ maxWidth: 560 }}>
          <b className="perf-wrap">{t("perf.title" as any)}</b>
          <div className="muted perf-wrap" style={{ margin: "6px 0" }}>{t("perf.disabledHint" as any)}</div>
          <button className="primary" onClick={() => onSettings({ ...settings, performance: { ...perf, enabled: true } })}>
            {t("perf.enable" as any)}
          </button>
        </div>
      </div>
    );
  }

  const cards = (
    <div className="cards" style={{ maxWidth: 900 }}>
      <div className="card" style={{ minWidth: 0 }}><b>{sys ? fmtPct(sys.cpuUsage) : "…"}</b><span className="perf-ellipsis">{t("perf.cpu" as any)}</span>{sys && <span className="muted"> · {sys.cpu_count}×</span>}</div>
      <div className="card" style={{ minWidth: 0 }}><b>{sys ? fmtBytes(sys.memUsed) : "…"}</b><span className="perf-ellipsis">{t("perf.ram" as any)}</span>{memPct != null && <span className="muted"> · {memPct.toFixed(0)}%</span>}</div>
      <div className="card" style={{ minWidth: 0 }}><b>{heapAvail ? fmtBytes(heap.used) : "n/a"}</b><span className="perf-ellipsis">{t("perf.heap" as any)}</span>{heapPct != null && <span className="muted"> · {heapPct.toFixed(1)}%</span>}</div>
      <div className="card" style={{ minWidth: 0 }}><b>{fps ?? "—"}</b><span className="perf-ellipsis">{t("perf.fps" as any)}</span></div>
      <div className="card" style={{ minWidth: 0 }}><b>{fmtNum(dom)}</b><span className="perf-ellipsis">{t("perf.dom" as any)}</span></div>
      <div className="card" style={{ minWidth: 0 }}><b>{disk ? fmtBytes(disk.totalBytes) : diskLoading ? "…" : "—"}</b><span className="perf-ellipsis">{t("perf.project" as any)}</span></div>
      <div className="card" style={{ minWidth: 0 }}><b>{quota.usage != null ? fmtBytes(quota.usage) : "—"}</b><span className="perf-ellipsis">{t("perf.storage" as any)}</span>{quotaPct != null && <span className="muted"> · {quotaPct.toFixed(1)}%</span>}</div>
    </div>
  );

  const cpuTab = (
    <div className="perf-grid">
      <div className="panel-card" style={{ flex: "1 1 320px" }}>
        <div className="muted git-group-title">{t("perf.cpuTitle" as any)}</div>
        {(sysErr && !sys) && <div className="perf-wrap" style={{ color: "var(--red)", fontSize: 12 }}>{sysErr}</div>}
        {!sys && !sysErr && <div className="muted" style={{ fontSize: 12 }}>…</div>}
        {sys && (
          <>
            <div className="row" style={{ gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
              <div style={{ minWidth: 0 }}>
                <div className="muted" style={{ fontSize: 11 }}>{t("perf.cpuHist" as any)}</div>
                <Spark data={cpuHist} color="var(--accent)" />
                <div className="perf-src">{fmtPct(sys.cpuUsage)} · {sys.cpu_count} {t("perf.cores" as any)}</div>
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="muted" style={{ fontSize: 11 }}>{t("perf.ramHist" as any)}</div>
                <Spark data={memHist} color="var(--purple, var(--accent))" />
                <div className="perf-src">{fmtBytes(sys.memUsed)} / {fmtBytes(sys.memTotal)}</div>
              </div>
            </div>
            <div style={{ fontSize: 12, marginTop: 6, display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, gap: 8 }}>
                  <span className="muted">CPU</span><span className="perf-src">{fmtPct(sys.cpuUsage)}</span>
                </div>
                <div className="perf-bar">
                  <div style={{ width: `${clampPct(sys.cpuUsage) ?? 0}%`, background: "var(--accent)" }} />
                </div>
                {!!sys.cpuPerCore.length && (
                  <div style={{ display: "flex", gap: 2, marginTop: 4, minWidth: 0 }}>
                    {sys.cpuPerCore.map((c, i) => (
                      <div key={i} title={`core ${i}: ${fmtPct(c)}`} style={{ flex: "1 1 0", background: "var(--panel2)", borderRadius: 2, height: 14, position: "relative", overflow: "hidden", minWidth: 0 }}>
                        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: `${clampPct(c) ?? 0}%`, background: "var(--accent)", opacity: 0.75 }} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, gap: 8 }}>
                  <span className="muted">RAM</span><span className="perf-src perf-ellipsis">{fmtBytes(sys.memUsed)} / {fmtBytes(sys.memTotal)}{memPct != null && ` · ${memPct.toFixed(0)}%`}</span>
                </div>
                <div className="perf-bar">
                  <div style={{ width: `${memPct ?? 0}%`, background: "var(--green)" }} />
                </div>
                <div className="muted perf-wrap" style={{ fontSize: 11 }}>
                  {t("perf.swap" as any)}: {fmtBytes(sys.swapUsed)} / {fmtBytes(sys.swapTotal)} · {t("perf.uptime" as any)}: {fmtUptime(sys.uptime)} · <span dir="ltr">{sys.os}</span>{sys.osVersion ? ` ${sys.osVersion}` : ""}
                </div>
              </div>
              <span className="perf-wrap">{t("perf.appProc" as any)}: <b dir="ltr">pid {sys.appPid}</b> · CPU <b>{fmtPct(sys.appCpu)}</b> · RAM <b>{fmtBytes(sys.appMem)}</b></span>
            </div>
          </>
        )}
        <div className="muted perf-wrap" style={{ fontSize: 11, marginTop: 4 }}>{t("perf.cpuHint" as any)}</div>
        <div style={{ marginTop: 4 }}>{ageLine(sysAge, "perf.srcOs")}</div>
      </div>
      <div className="panel-card" style={{ flex: "1 1 280px" }}>
        <div className="muted git-group-title">{t("perf.appTitle" as any)}</div>
        <div className="row" style={{ gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
          <div style={{ minWidth: 0 }}>
            <div className="muted" style={{ fontSize: 11 }}>{t("perf.heapHist" as any)}</div>
            <Spark data={heapHist} color="var(--accent)" />
            <div className="perf-src">{heapAvail ? `${fmtBytes(heap.used)} / ${fmtBytes(heap.total)}` : t("perf.na" as any)}</div>
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="muted" style={{ fontSize: 11 }}>{t("perf.fpsHist" as any)}</div>
            <Spark data={fpsHist} color="var(--green)" />
            <div className="perf-src">{fps ?? "—"} fps{perf.lowOverhead ? ` (${t("perf.low" as any)})` : ""}</div>
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="muted" style={{ fontSize: 11 }}>{t("perf.domHist" as any)}</div>
            <Spark data={domHist} color="var(--yellow)" />
            <div className="perf-src">{fmtNum(dom)}</div>
          </div>
        </div>
        <div style={{ fontSize: 12, marginTop: 6, display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          {!heapAvail && <span className="muted perf-wrap">{t("perf.heapUnavail" as any)}</span>}
          <span className="perf-wrap">{t("perf.longTasks" as any)}: <b>{longTasks}</b></span>
          <span className="perf-wrap">{t("perf.resources" as any)}: <b>{resources}</b>{resBytes != null && <span className="muted"> · {fmtBytes(resBytes)}</span>}</span>
          <span className="perf-wrap">{t("perf.heapLimit" as any)}: <b>{heapAvail ? fmtBytes(heap.limit) : t("perf.na" as any)}</b></span>
        </div>
        <div className="muted perf-wrap" style={{ fontSize: 11, marginTop: 4 }}>{t("perf.appHint" as any)}</div>
        <div style={{ marginTop: 4 }}>{ageLine(null, "perf.srcWeb")}</div>
      </div>
    </div>
  );

  const procsTab = (
    <div className="panel-card">
      <div className="muted git-group-title">{t("perf.procTitle" as any)}</div>
      {!includeProcs && <div className="muted perf-wrap" style={{ fontSize: 12 }}>{t("perf.procOff" as any)}</div>}
      {includeProcs && procsErr && <div className="perf-wrap" style={{ color: "var(--red)", fontSize: 12 }}>{procsErr}</div>}
      {includeProcs && !procs && !procsErr && <div className="muted" style={{ fontSize: 12 }}>…</div>}
      {includeProcs && procs && (
        <>
          <div style={{ fontSize: 12, display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
            <span className="pill" title="EasyRF">app {fmtBytes(procGroups.app?.memBytes ?? sys?.appMem ?? null)}</span>
            <span className="pill" title="python interpreters">python {procGroups.python.n}× · {fmtBytes(procGroups.python.mem)}</span>
            <span className="pill" title="robot runs">robot {procGroups.robot.n}× · {fmtBytes(procGroups.robot.mem)}</span>
            <span className="pill" title="pabot parallel runs">pabot {procGroups.pabot.n}× · {fmtBytes(procGroups.pabot.mem)}</span>
            {procGroups.node.n > 0 && <span className="pill">node {procGroups.node.n}× · {fmtBytes(procGroups.node.mem)}</span>}
            {procGroups.ollama.n > 0 && <span className="pill">ollama {procGroups.ollama.n}× · {fmtBytes(procGroups.ollama.mem)}</span>}
          </div>
          <div className="row" style={{ marginBottom: 6, flexWrap: "wrap" }}>
            <input value={procFilter} onChange={(e) => setProcFilter(e.target.value)} placeholder={t("perf.procFilter" as any)} style={{ flex: "1 1 140px", minWidth: 0, fontSize: 12 }} />
            <button className={procSort === "mem" ? "primary" : ""} onClick={() => setProcSort("mem")} title="sort by RAM">RAM</button>
            <button className={procSort === "cpu" ? "primary" : ""} onClick={() => setProcSort("cpu")} title="sort by CPU">CPU</button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2, maxHeight: 320, overflowY: "auto", minWidth: 0 }}>
            {shownProcs.map((p) => (
              <div key={p.pid} className="kwrow perf-proc-row" title={`${p.name} · pid ${p.pid}\n${p.cmd || "(no cmd)"}`}>
                <span className="pill" style={{ borderColor: kindColor(p.kind), flex: "none" }}>{p.kind}</span>
                <span className="perf-proc-main">
                  <span dir="ltr" className="perf-ellipsis" style={{ display: "block", fontFamily: "var(--mono)", fontSize: 11 }}>
                    {p.name} <span className="muted">·{p.pid}</span>
                  </span>
                  {!!p.cmd && (
                    <span className="muted perf-proc-cmd" dir="ltr" style={{ fontSize: 11 }}>
                      {p.cmd}
                    </span>
                  )}
                </span>
                <span className="perf-src" style={{ flex: "none" }}>{fmtPct(p.cpuUsage)}</span>
                <span className="perf-src" style={{ flex: "none", minWidth: 64, textAlign: "right" }}>{fmtBytes(p.memBytes)}</span>
              </div>
            ))}
            {!shownProcs.length && <div className="muted" style={{ fontSize: 12 }}>{t("perf.procEmpty" as any)}</div>}
          </div>
        </>
      )}
      <div className="muted perf-wrap" style={{ fontSize: 11, marginTop: 4 }}>{t("perf.procHint" as any)}</div>
      <div style={{ marginTop: 4 }}>{ageLine(procsAge, "perf.srcOs")}</div>
    </div>
  );

  const editorTab = (
    <div className="panel-card">
      <div className="muted git-group-title">{t("perf.editorTitle" as any)}</div>
      <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
        <span className="perf-wrap">{t("perf.panes" as any)}: <b>{editor.panes}</b> · {t("perf.tabs" as any)}: <b>{editor.tabs}</b> · {t("perf.pinned" as any)}: <b>{editor.pinned}</b></span>
        <span className="perf-wrap">{t("perf.dirty" as any)}: <b style={{ color: editor.dirty ? "var(--yellow)" : "var(--green)" }}>{editor.dirty}</b> · {t("perf.openChars" as any)}: <b>{fmtBytes(editor.openChars)}</b></span>
        <span className="perf-wrap">{t("perf.index" as any)}: <b>{editor.indexKeywords}</b> kw · <b>{editor.indexVars}</b> var</span>
        <span className="perf-wrap">{t("perf.diags" as any)}: <b style={{ color: editor.diagnostics ? "var(--red)" : "var(--green)" }}>{editor.diagnostics}</b> · {t("perf.problems" as any)}: <b>{editor.problems}</b></span>
      </div>
      <div className="muted perf-wrap" style={{ fontSize: 11, marginTop: 4 }}>{t("perf.editorHint" as any)}</div>
      <div style={{ marginTop: 4 }}>{ageLine(null, "perf.srcEditor")}</div>
    </div>
  );

  const runnersTab = (
    <div className="panel-card">
      <div className="muted git-group-title">{t("perf.runnerTitle" as any)}</div>
      <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
        <span className="perf-wrap">{t("perf.bridge" as any)}: <b style={{ color: runner.bridgeRunning ? "var(--green)" : "var(--muted)" }}>{runner.bridgeRunning ? `${t("perf.on" as any)} (${runner.bridgeClients})` : t("perf.off" as any)}</b></span>
        {runner.bridgeRunning && !!runner.bridgeNames && <span className="perf-src perf-ellipsis" dir="ltr">{runner.bridgeNames}</span>}
        <span className="perf-wrap">{t("perf.queue" as any)}: <b>{runner.queueLen}</b> · {t("perf.runs" as any)}: <b>{totalRuns ?? "…"}</b></span>
        {lastRun && <span className="perf-wrap">{t("perf.lastRun" as any)}: <b dir="ltr">{lastRun.passed}✓ {lastRun.failed}✕ {lastRun.skipped}○</b> <span className="muted">{lastRun.elapsed_secs}s</span></span>}
        {!lastRun && <span className="muted">{t("perf.noRuns" as any)}</span>}
        {includeProcs && (procGroups.robot.n + procGroups.pabot.n + procGroups.python.n) > 0 && (
          <span className="perf-wrap">{t("perf.liveProcs" as any)}: <b dir="ltr">{procGroups.robot.n} robot · {procGroups.pabot.n} pabot · {procGroups.python.n} python</b> <span className="muted">· {fmtBytes(procGroups.robot.mem + procGroups.pabot.mem + procGroups.python.mem)}</span></span>
        )}
      </div>
      <div className="muted perf-wrap" style={{ fontSize: 11, marginTop: 4 }}>{t("perf.runnerHint" as any)}</div>
      <div style={{ marginTop: 4 }}>{ageLine(procsAge, "perf.srcBackend")}</div>
    </div>
  );

  const storageTab = (
    <div className="perf-grid">
      <div className="panel-card" style={{ flex: "1 1 280px" }}>
        <div className="muted git-group-title">{t("perf.storageTitle" as any)}</div>
        <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <span className="perf-wrap">{t("perf.quota" as any)}: <b dir="ltr">{fmtBytes(quota.usage)} / {fmtBytes(quota.quota)}</b></span>
          <span className="perf-wrap">{t("perf.localStorage" as any)}: <b>{fmtBytes(ls.total)}</b> · {t("perf.sessionStorage" as any)}: <b>{fmtBytes(ss)}</b></span>
          {!!ls.keys.length && (
            <span className="perf-src perf-wrap" dir="ltr">
              {ls.keys.slice(0, 5).map((k) => `${k.key.replace(/^easyrf\./, "")} ${fmtBytes(k.bytes)}`).join(" · ")}
            </span>
          )}
        </div>
        <div style={{ marginTop: 4 }}>{ageLine(null, "perf.srcWeb")}</div>
      </div>
      <div className="panel-card" style={{ flex: "1 1 320px" }}>
        <div className="muted git-group-title">{t("perf.projectTitle" as any)}</div>
        {!root && <div className="muted perf-wrap" style={{ fontSize: 12 }}>{t("perf.noProject" as any)}</div>}
        {root && diskLoading && !disk && <div className="muted" style={{ fontSize: 12 }}>…</div>}
        {root && diskErr && <div className="perf-wrap" style={{ color: "var(--red)", fontSize: 12 }}>{diskErr}</div>}
        {root && disk && (
          <div style={{ fontSize: 12, minWidth: 0 }}>
            <div className="perf-wrap">{fmtBytes(disk.totalBytes)} · {fmtNum(disk.fileCount)} {t("perf.files" as any)} · {fmtNum(disk.dirCount)} {t("perf.dirs" as any)}{disk.truncated ? " · truncated" : ""}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 4, minWidth: 0 }}>
              {Object.entries(disk.byExt).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([ext, bytes]) => {
                const max = Math.max(1, ...Object.values(disk.byExt));
                return (
                  <div key={ext} style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    <span className="perf-src perf-ellipsis" dir="ltr" style={{ width: 70, flex: "none" }}>{ext}</span>
                    <div className="perf-bar" style={{ flex: "1 1 auto" }}>
                      <div style={{ width: `${(bytes / max) * 100}%`, background: "var(--accent)" }} />
                    </div>
                    <span className="perf-src" style={{ flex: "none" }}>{fmtBytes(bytes)}</span>
                  </div>
                );
              })}
            </div>
            {!!disk.largest.length && (
              <div style={{ marginTop: 6, minWidth: 0 }}>
                <div className="muted" style={{ fontSize: 11 }}>{t("perf.largest" as any)}</div>
                {disk.largest.slice(0, 8).map((f) => (
                  <div key={f.path} className="kwrow perf-proc-row" style={{ cursor: onJump ? "pointer" : "default" }}
                    onClick={() => { if (onJump && root) onJump(`${root.replace(/\/$/, "")}/${f.path}`, 1); }}
                    title={f.path}>
                    <span className="perf-src perf-ellipsis" dir="ltr" style={{ flex: "1 1 auto" }}>{f.path}</span>
                    <span className="perf-src" style={{ flex: "none" }}>{fmtBytes(f.size)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <div style={{ marginTop: 4 }}>{ageLine(agoSec(diskAt), "perf.srcBackend")}</div>
      </div>
      <div className="panel-card" style={{ flex: "1 1 280px" }}>
        <div className="muted git-group-title">{t("perf.sysTitle" as any)}</div>
        <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <span className="perf-wrap">CPU: <b dir="ltr">{sys ? `${sys.cpu_count}× · ${fmtPct(sys.cpuUsage)}` : "—"}</b></span>
          <span className="perf-wrap">Platform: <b dir="ltr">{sys?.os ?? (navigator as any).platform ?? "—"}</b> · {navigator.onLine ? t("perf.online" as any) : t("perf.offline" as any)}</span>
          <span className="perf-src perf-wrap" dir="ltr">{sys?.osVersion ?? navigator.userAgent}</span>
          <span className="muted perf-wrap">{t("perf.sysHint" as any)}</span>
        </div>
        <div className="muted git-group-title" style={{ marginTop: 8 }}>{t("perf.tuningTitle" as any)}</div>
        <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
          <label className="checkline"><input type="checkbox" checked={perf.autoRefresh} onChange={(e) => onSettings({ ...settings, performance: { ...perf, autoRefresh: e.target.checked } })} /> <span className="perf-wrap">{t("perf.autoRefresh" as any)}</span></label>
          <label className="checkline"><input type="checkbox" checked={perf.includeProjectSize} onChange={(e) => onSettings({ ...settings, performance: { ...perf, includeProjectSize: e.target.checked } })} /> <span className="perf-wrap">{t("perf.includeProject" as any)}</span></label>
          <label className="checkline"><input type="checkbox" checked={includeProcs} onChange={(e) => onSettings({ ...settings, performance: { ...(perf as any), includeProcesses: e.target.checked } as any })} /> <span className="perf-wrap">{t("perf.includeProcs" as any)}</span></label>
          <label className="checkline"><input type="checkbox" checked={perf.lowOverhead} onChange={(e) => onSettings({ ...settings, performance: { ...perf, lowOverhead: e.target.checked } })} /> <span className="perf-wrap">{t("perf.lowOverhead" as any)}</span></label>
          <label className="checkline"><input type="checkbox" checked={perf.showInStatusbar} onChange={(e) => onSettings({ ...settings, performance: { ...perf, showInStatusbar: e.target.checked } })} /> <span className="perf-wrap">{t("perf.showBar" as any)}</span></label>
        </div>
      </div>
    </div>
  );

  const overviewTab = (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
      {cards}
      <div className="perf-grid">
        <div className="panel-card" style={{ flex: "1 1 280px" }}>
          <div className="muted git-group-title">{t("perf.cpuTitle" as any)}</div>
          <div className="perf-wrap" style={{ fontSize: 12 }}>CPU <b>{sys ? fmtPct(sys.cpuUsage) : "…"}</b> · RAM <b>{sys ? fmtBytes(sys.memUsed) : "…"}</b>{sys && <span className="muted"> / {fmtBytes(sys.memTotal)}</span>}</div>
          <div style={{ marginTop: 6, minWidth: 0 }}><Spark data={cpuHist} color="var(--accent)" /></div>
          <div style={{ marginTop: 4 }}>{ageLine(sysAge, "perf.srcOs")}</div>
        </div>
        <div className="panel-card" style={{ flex: "1 1 280px" }}>
          <div className="muted git-group-title">{t("perf.appTitle" as any)}</div>
          <div className="perf-wrap" style={{ fontSize: 12 }}>{heapAvail ? `${fmtBytes(heap.used)} / ${fmtBytes(heap.total)}` : t("perf.heapUnavail" as any)} · {fmtNum(dom)} DOM · {fps ?? "—"} fps</div>
          <div style={{ marginTop: 6, minWidth: 0 }}><Spark data={heapHist} color="var(--accent)" /></div>
          <div style={{ marginTop: 4 }}>{ageLine(null, "perf.srcWeb")}</div>
        </div>
        <div className="panel-card" style={{ flex: "1 1 280px" }}>
          <div className="muted git-group-title">{t("perf.runnerTitle" as any)}</div>
          <div className="perf-wrap" style={{ fontSize: 12 }}>
            {runner.bridgeRunning ? `${t("perf.on" as any)} (${runner.bridgeClients})` : t("perf.off" as any)} · {t("perf.queue" as any)} {runner.queueLen} · {t("perf.runs" as any)} {totalRuns ?? "…"}
            {includeProcs && (procGroups.robot.n + procGroups.pabot.n) > 0 && (
              <span> · <span dir="ltr">{procGroups.robot.n} robot · {procGroups.pabot.n} pabot</span></span>
            )}
          </div>
          <div className="perf-wrap" style={{ fontSize: 12, marginTop: 4 }}>
            {t("perf.editorTitle" as any)}: {editor.tabs} tabs · {editor.dirty} dirty · {fmtBytes(editor.openChars)}
          </div>
          <div className="perf-wrap" style={{ fontSize: 12, marginTop: 4 }}>
            {t("perf.storageTitle" as any)}: {disk ? fmtBytes(disk.totalBytes) : diskLoading ? "…" : "—"}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="panel" style={{ minWidth: 0 }}>
      <div className="panel-card panel-toolbar" style={{ minWidth: 0 }}>
        <button className="primary" onClick={refreshAll} title={t("common.refresh" as any)}>↻ {t("perf.refresh" as any)}</button>
        <button onClick={exportJson} title={t("perf.exportHint" as any)}>⤓ JSON</button>
        <button onClick={() => { if (copied) return; copySummary(); }} title={t("perf.copyHint" as any)}>{copied ? `✓` : `⧉ ${t("perf.copy" as any)}`}</button>
        <button onClick={() => { setHeapHist([]); setFpsHist([]); setDomHist([]); setCpuHist([]); setMemHist([]); longCount.current = 0; setLongTasks(0); }} title={t("perf.clearHint" as any)}>✕ {t("perf.clear" as any)}</button>
        <span style={{ flex: "1 1 auto" }} />
        <span className="muted perf-ellipsis" style={{ fontSize: 11, maxWidth: 220 }}>
          {perf.autoRefresh ? `${t("perf.live" as any)} · ${(perf.refreshMs / 1000).toFixed(0)}s` : t("perf.manual" as any)}{perf.lowOverhead ? ` · ${t("perf.low" as any)}` : ""}
        </span>
      </div>

      <div className="panel-card perf-tabs" role="tablist" aria-label={t("perf.title" as any)} style={{ minWidth: 0 }}>
        {TABS.map((id) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "active" : ""}
            onClick={() => pickTab(id)}
          >
            {tabLabel(id)}
          </button>
        ))}
      </div>

      {tab === "overview" && overviewTab}
      {tab === "cpu" && cpuTab}
      {tab === "processes" && procsTab}
      {tab === "editor" && editorTab}
      {tab === "runners" && runnersTab}
      {tab === "storage" && storageTab}
    </div>
  );
}
