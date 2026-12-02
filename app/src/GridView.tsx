// Grid/table view for *** Variables *** and *** Test Cases ***.
// Edits a 2D grid, writes back to RF text (4-space cells). Modal component.
import { useEffect, useMemo, useState } from "react";

function splitRow(line: string): string[] {
  if (!line.trim() || line.trim().startsWith("#")) return [line];
  if (line.includes("|")) {
    return line.trim().replace(/^\|+/, "").replace(/\|+$/, "").split("|").map((c) => c.trim());
  }
  return line.trim().split(/(?: {2,}|\t)/).map((c) => c.trim());
}

function joinRow(cells: string[], indent: string): string {
  const clean = cells.map((c) => (c ?? "").trim());
  while (clean.length > 1 && !clean[clean.length - 1]) clean.pop();
  if (!clean.some(Boolean)) return "";
  return `${indent}${clean.join("    ")}`;
}

export function parseGrid(content: string, section: "variables" | "tests"): { header: number; rows: { line: number; indent: string; cells: string[] }[]; end: number } {
  const lines = content.split("\n");
  let header = -1;
  let end = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i] ?? "";
    if (/^\s*\|?\s*\*{3}.*\*{3}\s*\|?\s*$/.test(l)) {
      const low = l.toLowerCase();
      const isVar = low.includes("variable");
      const isTest = low.includes("test") || low.includes("task");
      if (header === -1 && ((section === "variables" && isVar) || (section === "tests" && isTest))) header = i;
      else if (header !== -1) { end = i; break; }
    }
  }
  if (header === -1) return { header: -1, rows: [], end };
  const rows: { line: number; indent: string; cells: string[] }[] = [];
  for (let i = header + 1; i < end; i++) {
    const raw = lines[i] ?? "";
    if (!raw.trim() || raw.trim().startsWith("#")) continue;
    if (/^\s*\.\.\./.test(raw)) continue;
    if (section === "variables" && !/^\s*[$@&%]\{/.test(raw) && /^\s/.test(raw)) {
      // Body row in variables? Still show.
    }
    const indent = raw.match(/^\s*/)![0].slice(0, 8);
    rows.push({ line: i + 1, indent, cells: splitRow(raw).slice(0, 8) });
    if (rows.length >= 300) break;
  }
  return { header, rows, end };
}

export function applyGrid(content: string, section: "variables" | "tests", rows: { line: number; indent: string; cells: string[] }[]): string {
  const g = parseGrid(content, section);
  if (g.header === -1) return content;
  const lines = content.split("\n");
  // Map by original line; edited rows replace in place, deleted become "".
  const byLine = new Map(rows.map((r) => [r.line, r]));
  for (let i = g.header + 1; i < g.end; i++) {
    const r = byLine.get(i + 1);
    if (r) {
      const built = joinRow(r.cells, r.indent);
      lines[i] = built;
    }
  }
  return lines.join("\n");
}

export default function GridView({ content, onApply, onClose }: { content: string; onApply: (next: string) => void; onClose: () => void }) {
  const [tab, setTab] = useState<"variables" | "tests">("variables");
  const g = useMemo(() => parseGrid(content, tab), [content, tab]);
  const [rows, setRows] = useState(() => g.rows);
  // Reset when tab/content changes.
  useEffect(() => { setRows(parseGrid(content, tab).rows); }, [content, tab]);
  const setCell = (ri: number, ci: number, v: string) => {
    setRows((prev) => prev.map((r, i) => (i === ri ? { ...r, cells: r.cells.map((c, j) => (j === ci ? v : c)) } : r)));
  };
  const addRow = () => {
    setRows((prev) => [...prev.slice(0, 200), { line: -1, indent: "    ", cells: tab === "variables" ? ["${NEW}"] : ["New Test"] }]);
  };
  const delRow = (ri: number) => setRows((prev) => prev.filter((_, i) => i !== ri));
  const maxCols = Math.max(2, ...rows.map((r) => r.cells.length));
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ width: 760, maxWidth: "94vw" }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 8px" }}>Grid view — {tab === "variables" ? "*** Variables ***" : "Tests / Tasks"}</h3>
        <div className="row" style={{ marginBottom: 8 }}>
          <button className={tab === "variables" ? "active" : ""} onClick={() => setTab("variables")}>Variables</button>
          <button className={tab === "tests" ? "active" : ""} onClick={() => setTab("tests")}>Tests</button>
          <span style={{ flex: 1 }} />
          <button onClick={addRow}>+ Row</button>
          <button onClick={onClose}>Cancel</button>
          <button className="primary" onClick={() => {
            // Rebuild: keep original lines for untouched, append new rows at end of section.
            const existing = rows.filter((r) => r.line > 0);
            const added = rows.filter((r) => r.line === -1);
            let next = applyGrid(content, tab, existing);
            if (added.length) {
              const gg = parseGrid(next, tab);
              const lines = next.split("\n");
              const at = gg.header === -1 ? lines.length : gg.end;
              const ins = added.map((r) => joinRow(r.cells, r.indent || "    "));
              lines.splice(at, 0, ...ins);
              next = lines.join("\n");
            }
            // Remove deleted rows: rows present in original but missing now become blank.
            const origLines = parseGrid(content, tab).rows.map((r) => r.line);
            const kept = new Set(existing.map((r) => r.line));
            if (origLines.length !== existing.length) {
              const arr = next.split("\n");
              for (const ln of origLines) {
                if (!kept.has(ln)) arr[ln - 1] = "";
              }
              next = arr.join("\n").replace(/\n{3,}/g, "\n\n");
            }
            onApply(next);
          }}>Apply</button>
        </div>
        <div style={{ overflow: "auto", maxHeight: "60vh", border: "1px solid var(--border)", borderRadius: 8 }}>
          <table style={{ borderCollapse: "collapse", width: "100%", fontSize: 12 }}>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {Array.from({ length: maxCols }).map((_, ci) => (
                    <td key={ci} style={{ border: "1px solid var(--border)", padding: 0 }}>
                      <input value={r.cells[ci] ?? ""} onChange={(e) => setCell(ri, ci, e.target.value)}
                        style={{ width: "100%", border: "none", outline: "none", padding: "6px 8px", background: "transparent", fontFamily: "var(--mono)" }} />
                    </td>
                  ))}
                  <td style={{ border: "1px solid var(--border)", width: 36, textAlign: "center" }}>
                    <button onClick={() => delRow(ri)} title="Delete row">✕</button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td style={{ padding: 12 }} className="muted">No rows in this section.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>Edits write back as 4-space cells. Continuations and comments stay in code view.</div>
      </div>
    </div>
  );
}
