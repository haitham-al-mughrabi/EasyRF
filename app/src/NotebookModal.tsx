// Notebook: cells of RF steps, run each cell as a temp suite.
import { useState } from "react";
import { api } from "./api";
import { joinRoot } from "./paths";

type Cell = { id: string; code: string; out: string; busy: boolean };

export default function NotebookModal({ root, onClose, onRunSuite }: { root: string; onClose: () => void; onRunSuite: (suiteFile: string, testName: string) => void }) {
  const [cells, setCells] = useState<Cell[]>([{ id: `${Date.now()}`, code: "Log    hello from notebook", out: "", busy: false }]);
  const add = () => setCells((p) => [...p.slice(0, 20), { id: `${Date.now()}-${p.length}`, code: "", out: "", busy: false }]);
  const setCode = (id: string, code: string) => setCells((p) => p.map((c) => (c.id === id ? { ...c, code } : c)));
  const del = (id: string) => setCells((p) => (p.length <= 1 ? p : p.filter((c) => c.id !== id)));
  async function runCell(c: Cell, idx: number) {
    if (!root || !c.code.trim()) return;
    setCells((p) => p.map((x) => (x.id === c.id ? { ...x, busy: true, out: "Running…" } : x)));
    try {
      const path = joinRoot(root, `Results/notebook_${Date.now()}_${idx}.robot`);
      const content = `*** Settings ***\nLibrary    BuiltIn\n\n*** Test Cases ***\nNotebook Cell ${idx + 1}\n    ${c.code.trim().split("\n").join("\n    ")}\n`;
      await api.createFile(path, null, content);
      setCells((p) => p.map((x) => (x.id === c.id ? { ...x, out: `Running ${path} — see Results panel.`, busy: false } : x)));
      onRunSuite(path, `Notebook Cell ${idx + 1}`);
    } catch (e: any) {
      setCells((p) => p.map((x) => (x.id === c.id ? { ...x, out: `Failed: ${String(e).slice(0, 300)}`, busy: false } : x)));
    }
  }
  async function runAll() {
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (c.code.trim()) await runCell(c, i);
    }
  }
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ width: 680, maxWidth: "94vw", maxHeight: "86vh", overflow: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ marginBottom: 8 }}>
          <strong>Notebook — RF cells</strong>
          <span style={{ flex: 1 }} />
          <button onClick={add}>+ Cell</button>
          <button onClick={() => void runAll()}>Run All</button>
          <button onClick={onClose}>Close</button>
        </div>
        {cells.map((c, i) => (
          <div key={c.id} className="builder-grid" style={{ gridTemplateColumns: "1fr", marginBottom: 8, border: "1px solid var(--border)", borderRadius: 8, padding: 8 }}>
            <div className="row">
              <b>Cell {i + 1}</b>
              <span style={{ flex: 1 }} />
              <button disabled={c.busy || !c.code.trim()} onClick={() => void runCell(c, i)}>{c.busy ? "Running…" : "Run"}</button>
              <button onClick={() => del(c.id)}>✕</button>
            </div>
            <textarea value={c.code} onChange={(e) => setCode(c.id, e.target.value)} rows={3} placeholder="Log    hello" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
            {!!c.out && <div className="log">{c.out}</div>}
          </div>
        ))}
        <div className="muted" style={{ fontSize: 11 }}>Each cell becomes a one-test temp suite in Results/. Use for experiments, locators, API calls.</div>
      </div>
    </div>
  );
}
