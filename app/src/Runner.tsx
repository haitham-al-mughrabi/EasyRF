import { useState } from "react";
import { api } from "./api";

export default function Runner({ root }: { root: string }) {
  const [log, setLog] = useState("runner output…");
  const [busy, setBusy] = useState(false);

  async function run() {
    if (!root) return;
    setBusy(true);
    try {
      const py = await api.detectPython();
      setLog(`using ${py.python} (robot=${py.robot})\nrunning Smoke…`);
      const out = await api.runTests(root, ["Tests/Smoke.robot"], []);
      setLog(out.slice(-8000));
    } catch (e: any) {
      setLog(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ borderTop: "1px solid #ddd", padding: 6 }}>
      <button onClick={run} disabled={!root || busy}>{busy ? "Running…" : "▶ Run Smoke"}</button>
      <pre style={{ maxHeight: 140, overflow: "auto", fontSize: 11, background: "#111", color: "#cfc", padding: 6 }}>{log}</pre>
    </div>
  );
}
