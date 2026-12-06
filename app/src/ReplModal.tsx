// REPL: try a single keyword/line without running a full suite.
// Creates a temp test file in Results dir and runs it, shows output.
import { useState } from "react";
import { api } from "./api";
import { joinRoot } from "./paths";

export default function ReplModal({ root, onClose, onRun }: { root: string; onClose: () => void; onRun: (suiteFile: string) => void }) {
  const [kw, setKw] = useState("Log    hello from REPL");
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState("");

  async function run() {
    if (!root || !kw.trim() || busy) return;
    setBusy(true);
    setOut("Running…");
    try {
      const ts = Date.now();
      const path = joinRoot(root, `Results/repl_${ts}.robot`);
      const content = `*** Settings ***\nLibrary    BuiltIn\n\n*** Test Cases ***\nREPL Trial\n    ${kw.trim()}\n`;
      await api.createFile(path, null, content);
      setOut(`Created ${path}\nRunning…`);
      onRun(path);
      setOut(`Running ${path} — see Results panel for output.`);
    } catch (e: any) {
      setOut(`Failed: ${String(e).slice(0, 500)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ width: 560 }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 8px" }}>REPL — try a keyword</h3>
        <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Runs a one-test temp suite in <span style={{ fontFamily: "var(--mono)" }}>Results/repl_*.robot</span>. Safe to experiment.</div>
        <input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="Log    hello"
          style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 13, padding: "8px 10px" }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) void run(); if (e.key === "Escape") onClose(); }} />
        <div className="row" style={{ marginTop: 8 }}>
          <span style={{ flex: 1 }} />
          <button onClick={onClose}>Close</button>
          <button className="primary" disabled={busy || !kw.trim()} onClick={() => void run()}>{busy ? "Running…" : "Run"}</button>
        </div>
        {!!out && <div className="log" style={{ marginTop: 8 }}>{out}</div>}
      </div>
    </div>
  );
}
