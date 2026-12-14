// Sequential run queue + rerun helpers extracted from App.tsx.
// Pure move — behavior identical. Owner: App passes root/tree/file +
// UI callbacks; hook owns runRequest/queue/runSeq state.
import { useRef, useState } from "react";
import { api, type TreeNode } from "./api";
import { stripRootPrefix } from "./paths";
import { getBreakpoints } from "./robotEditorDebug";

export type QueueItem = {
  key: string; name: string;
  suites: string[]; tests: string[]; vars: string[];
  tagsInclude: string[]; tagsExclude: string[];
  status: "pending" | "running" | "done" | "failed" | "cancelled";
  result?: { passed: number; failed: number; skipped: number } | null;
};

export type RunRequest = { suites: string[]; tests: string[]; vars: string[]; tagsInclude?: string[]; tagsExclude?: string[]; nonce: number };

export default function useRunQueue(opts: {
  root: string;
  tree: TreeNode | null;
  file: string;
  t: (key: any, params?: any) => string;
  showToast: (msg: string, kind: "success" | "error" | "warning" | "info", opts?: { source?: string; title?: string } | string) => void;
  focusPanel: (id: any) => void;
  openRun: () => void;
}) {
  const { root, tree, file, t, showToast, focusPanel, openRun } = opts;
  const [runRequest, setRunRequest] = useState<RunRequest | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const queueRef = useRef<QueueItem[]>([]);
  const queueNonceRef = useRef<number | null>(null);
  const [runSeq, setRunSeq] = useState(0);

  function setQueueBoth(next: QueueItem[]) {
    queueRef.current = next;
    setQueue(next);
  }

  function runCurrentFile() {
    if (!root || !file.endsWith(".robot")) return;
    const rel = stripRootPrefix(root, file);
    setRunRequest({ suites: [rel], tests: [], vars: [], nonce: Date.now() });
    openRun();
  }

  function runSingleTest(testName: string, suiteFile?: string) {
    const target = suiteFile ?? (file.endsWith(".robot") ? file : "");
    if (!root || !target) return;
    try {
      const bps = getBreakpoints(target);
      if (bps.length) showToast(`Breakpoints at ${bps.slice(0, 5).join(", ")} — running "${testName}" (stop simulated)`, "info", { source: "run" });
    } catch { /* ignore */ }
    const rel = stripRootPrefix(root, target);
    setRunRequest({ suites: [rel], tests: [testName], vars: [], nonce: Date.now() });
    openRun();
  }

  function rerunHistory(r: { suites: string[]; vars: string[] }) {
    if (!root) return;
    setRunRequest({ suites: r.suites.length ? r.suites : ["Tests"], tests: [], vars: r.vars ?? [], nonce: Date.now() });
    openRun();
  }

  function queueRun(p: { suites: string[]; tests: string[]; vars: string[]; tagsInclude: string[]; tagsExclude: string[] }): number {
    const nonce = Date.now() + Math.floor(Math.random() * 1000);
    queueNonceRef.current = nonce;
    setRunRequest({ ...p, nonce });
    openRun();
    return nonce;
  }

  function startQueue(items: { name: string; suites: string[]; tests: string[]; vars: string[]; tagsInclude: string[]; tagsExclude: string[] }[]) {
    if (!root || !items.length) return;
    const built: QueueItem[] = items.map((p, i) => ({
      key: `${Date.now()}-${i}`, name: p.name,
      suites: p.suites.length ? p.suites : ["Tests"], tests: p.tests, vars: p.vars,
      tagsInclude: p.tagsInclude, tagsExclude: p.tagsExclude, status: "pending" as const,
    }));
    built[0].status = "running";
    setQueueBoth(built);
    queueRun(built[0]);
  }

  function advanceQueue(summary: { passed: number; failed: number; skipped: number } | null, nonce: number) {
    if (nonce !== queueNonceRef.current) {
      if (queueRef.current.some((q) => q.status === "running")) {
        setQueueBoth(queueRef.current.map((q) => (q.status === "running" ? { ...q, status: "failed" as const } : q)));
      }
      if (summary) {
        showToast(t("toast.runDone", { p: summary.passed, f: summary.failed, s: summary.skipped }), "success", { source: "run" });
        focusPanel("results");
      }
      return;
    }
    queueNonceRef.current = null;
    const cur = queueRef.current;
    const idx = cur.findIndex((q) => q.status === "running");
    if (idx < 0) return;
    const item = cur[idx];
    const failed = !summary || summary.failed > 0;
    const marked = cur.map((q, i) => (i === idx ? { ...q, status: (failed ? "failed" as const : "done" as const), result: summary } : q));
    if (!summary) {
      setQueueBoth(marked.map((q) => (q.status === "pending" ? { ...q, status: "cancelled" as const } : q)));
      showToast(t("profiles.queueAborted", { n: item.name }), "warning", { source: "run" });
      return;
    }
    const next = marked.find((q) => q.status === "pending");
    if (!next) {
      setQueueBoth(marked);
      const fails = marked.filter((q) => q.status === "failed").length;
      showToast(t("profiles.queueDone", { d: marked.length, f: fails }), "success", { source: "run" });
      focusPanel("results");
      return;
    }
    setQueueBoth(marked.map((q) => (q.key === next.key ? { ...q, status: "running" as const } : q)));
    queueRun(next);
  }

  function cancelQueue() {
    queueNonceRef.current = null;
    setQueueBoth(queueRef.current.map((q) => (q.status === "pending" || q.status === "running" ? { ...q, status: "cancelled" as const } : q)));
    void api.stopRun().catch(() => {});
    showToast(t("profiles.queueCancelled"), "warning", { source: "run" });
  }

  function handleRunFinished(s: { passed: number; failed: number; skipped: number } | null, nonce: number) {
    setRunSeq((n) => n + 1);
    if (queueRef.current.length && queueRef.current.some((q) => q.status === "running" || q.status === "pending")) {
      advanceQueue(s, nonce);
      return;
    }
    if (s) {
      showToast(t("toast.runDone", { p: s.passed, f: s.failed, s: s.skipped }), "success", { source: "run" });
      focusPanel("results");
    }
  }

  function rerunSuite(suiteName: string) {
    if (!root || !suiteName.trim() || !tree) return;
    const matches: { rel: string; depth: number }[] = [];
    const visit = (n: TreeNode, depth: number) => {
      const rel = stripRootPrefix(root, n.path);
      if (n.is_dir) {
        if (n.name === suiteName) matches.push({ rel, depth });
        for (const c of n.children ?? []) visit(c, depth + 1);
      } else if (n.name.endsWith(".robot") && n.name.slice(0, -".robot".length) === suiteName) {
        matches.push({ rel, depth });
      }
    };
    visit(tree, 0);
    matches.sort((a, b) => a.depth - b.depth);
    const hit = matches[0];
    if (!hit) {
      showToast(t("toast.suiteNotFound", { n: suiteName }), "warning", { source: "run" });
      return;
    }
    setRunRequest({ suites: [hit.rel], tests: [], vars: [], nonce: Date.now() });
    openRun();
  }

  async function rerunFailed(xml: string, r: { suites: string[]; vars: string[] }) {
    if (!root) return;
    try {
      const names = await api.failedTests(xml);
      if (!names.length) {
        showToast(t("toast.noFailed"), "warning", { source: "run" });
        return;
      }
      setRunRequest({ suites: r.suites.length ? r.suites : ["Tests"], tests: names, vars: r.vars ?? [], nonce: Date.now() });
      openRun();
    } catch (e: any) {
      showToast(String(e), "error", { source: "run" });
    }
  }

  function rerunTests(tests: string[], suites: string[]) {
    if (!root || !tests.length) return;
    setRunRequest({ suites: suites.length ? suites : ["Tests"], tests, vars: [], nonce: Date.now() });
    openRun();
  }

  async function rerunFailedInFile() {
    if (!root) return;
    if (!file.endsWith(".robot")) {
      showToast(t("runner.initial"), "warning", { source: "run" });
      return;
    }
    const rel = stripRootPrefix(root, file);
    try {
      const runs = await api.listRuns(root).catch(() => []);
      const latest = runs?.[0];
      if (!latest?.output_xml) {
        showToast(t("results.empty"), "warning", { source: "run" });
        return;
      }
      const names = await api.failedTests(latest.output_xml);
      if (!names.length) {
        showToast(t("toast.noFailed"), "warning", { source: "run" });
        return;
      }
      setRunRequest({ suites: [rel], tests: names, vars: [], nonce: Date.now() });
      openRun();
    } catch (e: any) {
      showToast(String(e?.message ?? e), "error", { source: "run" });
    }
  }

  return {
    runRequest, setRunRequest, queue, runSeq,
    runCurrentFile, runSingleTest, rerunHistory, queueRun, startQueue,
    cancelQueue, handleRunFinished, rerunSuite, rerunFailed, rerunTests, rerunFailedInFile,
  };
}
