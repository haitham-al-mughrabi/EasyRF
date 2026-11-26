import { useState } from "react";
import { open } from "@tauri-apps/plugin-shell";
import { api } from "./api";

export default function Results({ root }: { root: string }) {
  const [files, setFiles] = useState<string[]>([]);
  const [summary, setSummary] = useState<{ passed: number; failed: number; skipped: number; suites: { name: string; passed: number; failed: number }[] } | null>(null);
  const [err, setErr] = useState("");

  async function refresh() {
    setErr("");
    try {
      const f = await api.listResults(root);
      setFiles(f);
      const xml = f.find((x) => x.endsWith("output.xml"));
      if (xml) setSummary(await api.resultsSummary(xml));
      else setSummary(null);
    } catch (e: any) {
      setErr(String(e));
    }
  }

  return (
    <div>
      <div className="row">
        <button onClick={refresh} disabled={!root}>↻ Load Results</button>
        {err && <span style={{ color: "var(--red)" }}>{err}</span>}
      </div>
      {summary && (
        <div className="cards">
          <div className="card"><b style={{ color: "var(--green)" }}>{summary.passed}</b>passed</div>
          <div className="card"><b style={{ color: "var(--red)" }}>{summary.failed}</b>failed</div>
          <div className="card"><b style={{ color: "var(--muted)" }}>{summary.skipped}</b>skipped</div>
        </div>
      )}
      {summary && summary.suites.slice(0, 30).map((s) => (
        <div key={s.name} className="kwrow">
          {s.failed > 0 ? "🔴" : "🟢"} {s.name}
          <div className="src">pass {s.passed} · fail {s.failed}</div>
        </div>
      ))}
      {files.map((f) => (
        <div key={f} className="kwrow" onClick={() => open(f)} title="Open in browser">
          📄 {f.split("/").slice(-1)}
          <div className="src">{f}</div>
        </div>
      ))}
      {!files.length && <div style={{ color: "var(--muted)", fontSize: 12 }}>No Results yet — run a suite first.</div>}
    </div>
  );
}
