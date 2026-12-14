import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import { ClipboardCopy } from "lucide-react";
import { confirmNative, copyFallback } from "./dialog";

export type RunProfile = {
  id: string;
  name: string;
  suites: string;
  tests: string;
  includeTags: string;
  excludeTags: string;
  vars: string;
  updated: number;
};

const LS_KEY = "easyrf.profiles.v1";

function loadAll(root: string): RunProfile[] {
  try {
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Record<string, RunProfile[]>;
    const list = all[root];
    if (!Array.isArray(list)) return [];
    return list
      .filter((p) => p && typeof (p as any).name === "string")
      .map((p: any) => ({
        id: String(p.id ?? Date.now()),
        name: String(p.name ?? "").slice(0, 80),
        suites: String(p.suites ?? ""),
        tests: String(p.tests ?? ""),
        includeTags: String(p.includeTags ?? ""),
        excludeTags: String(p.excludeTags ?? ""),
        vars: String(p.vars ?? ""),
        updated: Number(p.updated ?? Date.now()),
      }))
      .slice(0, 100);
  } catch {
    return [];
  }
}

function storeAll(root: string, list: RunProfile[]) {
  try {
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Record<string, RunProfile[]>;
    all[root] = list.slice(0, 100);
    localStorage.setItem(LS_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

const splitList = (s: string) => s.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);
const splitLines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

export type QueueItem = {
  key: string;
  name: string;
  suites: string[];
  tests: string[];
  vars: string[];
  tagsInclude: string[];
  tagsExclude: string[];
  status: "pending" | "running" | "done" | "failed" | "cancelled";
  result?: { passed: number; failed: number; skipped: number } | null;
};

const STATUS_ICON: Record<QueueItem["status"], string> = {
  pending: "○",
  running: "▶",
  done: "✓",
  failed: "✗",
  cancelled: "—",
};

function toQueueInput(p: RunProfile) {
  return {
    name: p.name,
    suites: splitList(p.suites).length ? splitList(p.suites) : ["Tests"],
    tests: splitList(p.tests),
    vars: splitLines(p.vars),
    tagsInclude: splitList(p.includeTags),
    tagsExclude: splitList(p.excludeTags),
  };
}

// Run Profiles: named execution presets (suites + tests + tags + vars).
// One click fills the Runner and starts the run — no retyping flags.
// Tick several and Run selected to execute them back-to-back as a queue.
export default function ProfilesPanel({ root, onRun, queue, onRunQueue, onCancelQueue }: {
  root: string;
  onRun: (p: { suites: string[]; tests: string[]; vars: string[]; tagsInclude: string[]; tagsExclude: string[] }) => void;
  queue: QueueItem[];
  onRunQueue: (items: { name: string; suites: string[]; tests: string[]; vars: string[]; tagsInclude: string[]; tagsExclude: string[] }[]) => void;
  onCancelQueue: () => void;
}) {
  const { t } = useT();
  const [items, setItems] = useState<RunProfile[]>([]);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState<RunProfile | null>(null);
  const [sel, setSel] = useState<string[]>([]);
  const [verifyMsg, setVerifyMsg] = useState("");

  useEffect(() => {
    if (root) setItems(loadAll(root));
    else setItems([]);
  }, [root]);

  function save(next: RunProfile[]) {
    setItems(next);
    if (root) storeAll(root, next);
  }

  function persistForm() {
    if (!form || !form.name.trim()) return;
    const entry: RunProfile = { ...form, name: form.name.trim().slice(0, 80), updated: Date.now() };
    if (items.some((x) => x.id === entry.id)) save(items.map((x) => (x.id === entry.id ? entry : x)));
    else save([{ ...entry, id: `${Date.now()}` }, ...items]);
    setForm(null);
    setVerifyMsg("");
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "easyrf-profiles.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function importFile(f: File) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const arr = JSON.parse(String(r.result ?? "[]"));
        if (!Array.isArray(arr)) throw new Error("bad file");
        const fresh: RunProfile[] = arr
          .filter((p: any) => p && typeof p.name === "string" && p.name.trim())
          .slice(0, 100)
          .map((p: any, i: number) => ({
            id: `${Date.now()}-${i}`,
            name: String(p.name).slice(0, 80),
            suites: String(p.suites ?? ""),
            tests: String(p.tests ?? ""),
            includeTags: String(p.includeTags ?? ""),
            excludeTags: String(p.excludeTags ?? ""),
            vars: String(p.vars ?? ""),
            updated: Date.now(),
          }));
        save([...fresh, ...items].slice(0, 100));
      } catch { /* ignore bad file */ }
    };
    r.readAsText(f);
  }

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    const list = f ? items.filter((p) => `${p.name}\n${p.suites}\n${p.includeTags}`.toLowerCase().includes(f)) : items;
    return [...list].sort((a, b) => b.updated - a.updated);
  }, [items, filter]);

  const queueActive = queue.some((q) => q.status === "pending" || q.status === "running");

  if (!root) return <div className="muted">{t("profiles.openProject")}</div>;

  return (
    <div className="panel">
      {queue.length > 0 && (
        <div className="panel-card">
          <div className="row wrap" style={{ marginBottom: 6 }}>
            <b dir="auto">{t("profiles.queueTitle")} ({queue.filter((q) => q.status === "done").length}/{queue.length})</b>
            <span style={{ flex: 1 }} />
            {queueActive && <button onClick={onCancelQueue} title={t("profiles.cancelQueueHint")} style={{ color: "var(--red)" }}>■ {t("profiles.cancelQueue")}</button>}
          </div>
          {queue.map((q) => (
            <div key={q.key} className="git-row">
              <span title={t(`profiles.queue.${q.status}` as any)} style={{
                color: q.status === "done" ? "var(--green)" : q.status === "failed" ? "var(--red)" : q.status === "running" ? "var(--accent)" : "var(--muted)",
                fontWeight: 700,
              }}>{STATUS_ICON[q.status]}</span>
              <span dir="auto" style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{q.name}</span>
              {q.result && (
                <span className="muted" dir="ltr" style={{ fontSize: 11, fontFamily: "var(--mono)" }}>
                  ✓{q.result.passed} ✗{q.result.failed} ○{q.result.skipped}
                </span>
              )}
              <span className="muted" style={{ fontSize: 11 }}>{t(`profiles.queue.${q.status}` as any)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="panel-card panel-toolbar">
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("profiles.filterPh")} style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <button className="primary" onClick={() => setForm({
          id: "", name: "", suites: "Tests", tests: "", includeTags: "", excludeTags: "", vars: "", updated: Date.now(),
        })}>+ {t("profiles.new")}</button>
        {sel.length > 0 && (
          <>
            <button className="primary" disabled={queueActive} onClick={() => {
              const picked = items.filter((p) => sel.includes(p.id)).map(toQueueInput);
              if (picked.length) {
                onRunQueue(picked);
                setSel([]);
              }
            }} title={t("profiles.runSelectedHint")}>▶ {t("profiles.runSelected", { n: sel.length })}</button>
            <button onClick={() => setSel([])} title={t("profiles.clearSelHint")}>{t("profiles.clearSel")}</button>
          </>
        )}
        <span style={{ flex: 1 }} />
        <button onClick={exportJson} disabled={!items.length} title={t("profiles.exportHint")}>⤓ JSON</button>
        <label className="pill" style={{ cursor: "pointer" }} title={t("profiles.importHint")}>
          {t("profiles.import")}
          <input type="file" accept=".json,application/json" style={{ display: "none" }} onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) importFile(f);
          }} />
        </label>
      </div>
      {form && (
        <div className="panel-card">
          <div className="row wrap">
            <label style={{ flex: "1 1 200px", fontSize: 12 }}>{t("profiles.name")}
              <input value={form.name} autoFocus onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t("profiles.namePh")} style={{ width: "100%", marginTop: 2 }} />
            </label>
            <label style={{ flex: "1 1 200px", fontSize: 12 }}>{t("profiles.suites")}
              <input value={form.suites} onChange={(e) => setForm({ ...form, suites: e.target.value })}
                placeholder={t("profiles.suitesPh")} dir="ltr" style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)" }} />
            </label>
          </div>
          <div className="row wrap" style={{ marginTop: 6 }}>
            <label style={{ flex: "1 1 150px", fontSize: 12 }}>{t("profiles.tests")}
              <input value={form.tests} onChange={(e) => setForm({ ...form, tests: e.target.value })}
                placeholder={t("profiles.testsPh")} dir="ltr" style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)" }} />
            </label>
            <label style={{ flex: "1 1 150px", fontSize: 12 }}>{t("profiles.includeTags")}
              <input value={form.includeTags} onChange={(e) => setForm({ ...form, includeTags: e.target.value })}
                placeholder={t("profiles.tagsPh")} dir="ltr" style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)" }} />
            </label>
            <label style={{ flex: "1 1 150px", fontSize: 12 }}>{t("profiles.excludeTags")}
              <input value={form.excludeTags} onChange={(e) => setForm({ ...form, excludeTags: e.target.value })}
                placeholder={t("profiles.tagsPh")} dir="ltr" style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)" }} />
            </label>
          </div>
          <label style={{ display: "block", fontSize: 12, marginTop: 6 }}>{t("profiles.vars")}
            <textarea value={form.vars} onChange={(e) => setForm({ ...form, vars: e.target.value })}
              placeholder={t("profiles.varsPh")} dir="ltr" rows={2}
              style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
          </label>
          <div className="row" style={{ marginTop: 8, justifyContent: "flex-end" }}>
            <button onClick={async () => {
              setVerifyMsg("");
              const suites = splitList(form.suites).length ? splitList(form.suites) : ["Tests"];
              try {
                const abs = suites.map((s) => `${root.replace(/\/$/, "")}/${s}`);
                const found = await api.pathsExist(abs);
                const missing = suites.filter((_, i) => !found[i]);
                setVerifyMsg(missing.length ? t("profiles.verifyMissing", { n: missing.join(", ") }) : t("profiles.verifyOk"));
              } catch (e: any) {
                setVerifyMsg(String(e));
              }
            }} title={t("profiles.verifyHint")}>{t("profiles.verify")}</button>
            <button onClick={() => { setForm(null); setVerifyMsg(""); }}>{t("common.cancel")}</button>
            <button className="primary" disabled={!form.name.trim()} onClick={persistForm}>{t("common.save")}</button>
          </div>
          {verifyMsg && <div className="muted" dir="auto" style={{ fontSize: 11, marginTop: 4 }}>{verifyMsg}</div>}
        </div>
      )}
      {!shown.length && !form && <div className="muted">{t("profiles.empty")}</div>}
      {shown.map((p) => (
        <div key={p.id} className="git-row">
          <input type="checkbox" checked={sel.includes(p.id)} title={t("profiles.selectHint", { n: p.name })}
            onChange={() => setSel((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <b dir="auto">{p.name}</b>
            <div className="muted" dir="ltr" style={{ fontSize: 11, fontFamily: "var(--mono)", overflowWrap: "anywhere" }}>
              {[p.suites || "Tests", p.tests && `--test ${p.tests}`, p.includeTags && `--include ${p.includeTags}`,
                p.excludeTags && `--exclude ${p.excludeTags}`, splitLines(p.vars).map((v) => `--variable ${v}`).join(" ")]
                .filter(Boolean).join(" · ")}
            </div>
          </div>
          <button className="primary" onClick={() => onRun(toQueueInput(p))} title={t("profiles.runHint", { n: p.name })}>▶ {t("profiles.run")}</button>
          <button onClick={() => setForm({ ...p })} title={t("profiles.editHint")}>✎</button>
          <button onClick={() => {
            const copy: RunProfile = { ...p, id: `${Date.now()}`, name: `${p.name} (${t("profiles.copySuffix")})`, updated: Date.now() };
            save([copy, ...items]);
          }} title={t("profiles.dupHint")}>⧉</button>
          <button onClick={() => {
            try {
              void navigator.clipboard.writeText(JSON.stringify(p));
            } catch {
              copyFallback(JSON.stringify(p));
            }
          }} title={t("profiles.copyHint")}><ClipboardCopy size={12} /></button>
          <button onClick={() => {
            void confirmNative(t("profiles.confirmDelete", { n: p.name })).then((ok) => {
              if (ok) save(items.filter((x) => x.id !== p.id));
            });
          }} title={t("common.delete")} style={{ color: "var(--red)" }}>✕</button>
        </div>
      ))}
    </div>
  );
}
