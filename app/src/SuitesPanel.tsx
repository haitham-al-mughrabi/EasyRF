import { useEffect, useMemo, useState } from "react";
import { api, type SuiteTests } from "./api";
import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import { joinRoot } from "./paths";
import { FlaskConical, Play } from "lucide-react";

// Suites / Test Explorer: pick suite files and individual tests, then run
// exactly that selection. Test lists come from the backend discovery
// (list_robot_suites + list_suite_tests) so tags are accurate.
export default function SuitesPanel({ root, onJump, onRun }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
  onRun: (sel: { suites: string[]; tests: string[] }) => void;
}) {
  const { t } = useT();
  const [suites, setSuites] = useState<string[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [selSuites, setSelSuites] = useState<string[]>([]);
  const [tests, setTests] = useState<SuiteTests[]>([]);
  const [selTests, setSelTests] = useState<string[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!root) return;
    setErr("");
    api.listRobotSuites(root)
      .then((r) => { setSuites(r.files); setTruncated(r.truncated); })
      .catch((e) => setErr(String(e)));
  }, [root]);

  async function loadTests(forSuites: string[]) {
    if (!root || !forSuites.length) { setTests([]); return; }
    setLoading(true);
    try {
      const r = await api.listSuiteTests(root, forSuites.slice(0, 50));
      setTests(r);
    } catch (e: any) {
      setErr(String(e?.message ?? e));
    } finally {
      setLoading(false);
    }
  }

  function toggleSuite(s: string) {
    const next = selSuites.includes(s) ? selSuites.filter((x) => x !== s) : [...selSuites, s];
    setSelSuites(next);
    setSelTests([]);
    void loadTests(next);
  }

  const f = filter.trim().toLowerCase();
  const shownSuites = useMemo(
    () => (f ? suites.filter((s) => s.toLowerCase().includes(f)) : suites).slice(0, 300),
    [suites, f],
  );
  const flatTests = useMemo(
    () => tests.flatMap((g) => g.tests.map((x) => ({ ...x, suite: g.suite, file: g.file }))),
    [tests],
  );
  const shownTests = f ? flatTests.filter((x) => `${x.name} ${x.tags.join(" ")}`.toLowerCase().includes(f)) : flatTests;

  if (!root) return <div className="muted">Open a project to browse suites.</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <FlaskConical size={13} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter suites / tests…" style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <span className="muted" style={{ fontSize: 12 }}>{suites.length} suites{truncated ? "+" : ""} · {selTests.length || flatTests.length} tests</span>
        <span style={{ flex: 1 }} />
        <button className="primary" disabled={!selSuites.length && !selTests.length}
          onClick={() => onRun({ suites: selSuites.length ? selSuites : ["Tests"], tests: selTests })}
          title="Run the selected suites / tests">▶ Run ({selTests.length || selSuites.length || 0})</button>
      </div>
      {loading && <div className="muted">Loading tests…</div>}
      <div className="cols-2" style={{ overflow: "auto" }}>
        <div className="panel-card">
          <b style={{ fontSize: 12 }}>Suites</b>
          {!!selSuites.length && <button style={{ marginInlineStart: 6 }} onClick={() => { setSelSuites([]); setTests([]); setSelTests([]); }}>{t("common.clear")}</button>}
          {shownSuites.map((s) => (
            <label key={s} className="git-row" dir="ltr" style={{ cursor: "pointer", fontSize: 12 }}>
              <input type="checkbox" checked={selSuites.includes(s)} onChange={() => toggleSuite(s)} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={s}>{s}</span>
            </label>
          ))}
          {!shownSuites.length && <PanelEmpty id="suites" title="No suites match." />}
        </div>
        <div className="panel-card">
          <b style={{ fontSize: 12 }}>Tests{tests.length ? ` (${flatTests.length})` : ""}</b>
          {!tests.length && <div className="muted" style={{ fontSize: 12 }}>Tick a suite to list its tests.</div>}
          {shownTests.slice(0, 300).map((x) => (
            <label key={`${x.suite}::${x.name}`} className="git-row" style={{ cursor: "pointer", fontSize: 12 }}>
              <input type="checkbox" checked={selTests.includes(x.name)}
                onChange={() => setSelTests((p) => (p.includes(x.name) ? p.filter((y) => y !== x.name) : [...p, x.name]))} />
              <span dir="auto" style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                onDoubleClick={() => onJump(joinRoot(root, x.file), x.line)} title={`${x.suite} · line ${x.line} — double-click to open`}>
                {x.name}
              </span>
              {!!x.tags.length && <span className="pill" title={x.tags.join(", ")}>{x.tags.length}</span>}
            </label>
          ))}
        </div>
      </div>
      <div className="muted hide-narrow" style={{ fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
        <Play size={11} /> Double-click a test to open it · selection runs with the active profile + env.
      </div>
    </div>
  );
}
