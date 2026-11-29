import { useEffect, useMemo, useState } from "react";
import { useT } from "./i18n";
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

// Run Profiles: named execution presets (suites + tests + tags + vars).
// One click fills the Runner and starts the run — no retyping flags.
export default function ProfilesPanel({ root, onRun }: {
  root: string;
  onRun: (p: { suites: string[]; tests: string[]; vars: string[]; tagsInclude: string[]; tagsExclude: string[] }) => void;
}) {
  const { t } = useT();
  const [items, setItems] = useState<RunProfile[]>([]);
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState<RunProfile | null>(null);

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

  if (!root) return <div className="muted">{t("profiles.openProject")}</div>;

  return (
    <div>
      <div className="row wrap" style={{ marginBottom: 8 }}>
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("profiles.filterPh")} style={{ width: 160 }} />
        <button className="primary" onClick={() => setForm({
          id: "", name: "", suites: "Tests", tests: "", includeTags: "", excludeTags: "", vars: "", updated: Date.now(),
        })}>+ {t("profiles.new")}</button>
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
        <div className="card" style={{ marginBottom: 8 }}>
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
            <button onClick={() => setForm(null)}>{t("common.cancel")}</button>
            <button className="primary" disabled={!form.name.trim()} onClick={persistForm}>{t("common.save")}</button>
          </div>
        </div>
      )}
      {!shown.length && !form && <div className="muted">{t("profiles.empty")}</div>}
      {shown.map((p) => (
        <div key={p.id} className="git-row">
          <div style={{ flex: 1, minWidth: 0 }}>
            <b dir="auto">{p.name}</b>
            <div className="muted" dir="ltr" style={{ fontSize: 11, fontFamily: "var(--mono)", overflowWrap: "anywhere" }}>
              {[p.suites || "Tests", p.tests && `--test ${p.tests}`, p.includeTags && `--include ${p.includeTags}`,
                p.excludeTags && `--exclude ${p.excludeTags}`, splitLines(p.vars).map((v) => `--variable ${v}`).join(" ")]
                .filter(Boolean).join(" · ")}
            </div>
          </div>
          <button className="primary" onClick={() => onRun({
            suites: splitList(p.suites).length ? splitList(p.suites) : ["Tests"],
            tests: splitList(p.tests),
            vars: splitLines(p.vars),
            tagsInclude: splitList(p.includeTags),
            tagsExclude: splitList(p.excludeTags),
          })} title={t("profiles.runHint", { n: p.name })}>▶ {t("profiles.run")}</button>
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
          }} title={t("profiles.copyHint")}>📋</button>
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
