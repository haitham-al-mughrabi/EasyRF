import { useRef, useState } from "react";
import { api } from "./api";

export default function Terminal({ root }: { root: string }) {
  const [lines, setLines] = useState<string[]>(["Terminal — commands run in the project root. Interactive programs are not supported."]);
  const [cmd, setCmd] = useState("");
  const [busy, setBusy] = useState(false);
  const [hist, setHist] = useState<string[]>([]);
  const histIdx = useRef(-1);

  async function run(raw?: string) {
    const command = (raw ?? cmd).trim();
    if (!root || !command || busy) return;
    setBusy(true);
    setLines((l) => [...l, `$ ${command}`]);
    setHist((h) => [command, ...h].slice(0, 50));
    histIdx.current = -1;
    setCmd("");
    try {
      const r = await api.runShell(root, command);
      setLines((l) => [...l, `(exit ${r.code})`, r.output || "(no output)"]);
    } catch (e: any) {
      setLines((l) => [...l, String(e)]);
    } finally {
      setBusy(false);
    }
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Enter") run();
    else if (e.key === "ArrowUp") {
      e.preventDefault();
      histIdx.current = Math.min(histIdx.current + 1, hist.length - 1);
      if (hist[histIdx.current]) setCmd(hist[histIdx.current]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      histIdx.current = Math.max(histIdx.current - 1, -1);
      setCmd(histIdx.current === -1 ? "" : hist[histIdx.current] ?? "");
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div className="row" style={{ marginBottom: 6 }}>
        <button disabled={busy} onClick={() => run("python -m robot --version")} title="Check Robot">robot --version</button>
        <button disabled={busy} onClick={() => run("python --version")} title="Check Python">python --version</button>
        <button disabled={busy} onClick={() => setLines([])}>clear</button>
      </div>
      <pre className="log" style={{ flex: 1, maxHeight: "none" }}>{lines.slice(-300).join("\n")}</pre>
      <div className="row" style={{ marginTop: 6 }}>
        <span style={{ fontFamily: "var(--mono)" }}>$</span>
        <input value={cmd} onChange={(e) => setCmd(e.target.value)} onKeyDown={onKey}
          placeholder="pip list, robot --version, ls Tests …" disabled={!root || busy}
          style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
      </div>
    </div>
  );
}
