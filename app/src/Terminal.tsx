import { useRef, useState } from "react";
import { api } from "./api";

const HELP = [
  "Built-ins (run in project root):",
  "  help                    show this help",
  "  pwd                     print project root",
  "  add file <path>         create file (template auto by type/location)",
  "  add folder <path>       create folder",
  "  rn [suite …]            run robot now (default: Tests/Smoke.robot)",
  "  rf [args …]             robot framework CLI (bare `rf` = versions)",
  "  clear                   clear this panel",
  "Anything else runs in the system shell (non-interactive).",
].join("\n");

export default function Terminal({ root, onChanged }: { root: string; onChanged: () => void }) {
  const [lines, setLines] = useState<string[]>(["Terminal — project-aware. Type `help` for built-ins.", "Interactive programs are not supported."]);
  const [cmd, setCmd] = useState("");
  const [busy, setBusy] = useState(false);
  const [hist, setHist] = useState<string[]>([]);
  const histIdx = useRef(-1);

  function print(...parts: string[]) {
    setLines((l) => [...l, ...parts]);
  }

  async function shell(command: string) {
    try {
      const r = await api.runShell(root, command);
      print(`(exit ${r.code})`, r.output || "(no output)");
    } catch (e: any) {
      print(String(e));
    }
  }

  async function builtin(command: string): Promise<boolean> {
    const [head, ...rest] = command.split(/\s+/);
    const arg = rest.join(" ").trim();
    if (head === "help") {
      print(HELP);
      return true;
    }
    if (head === "pwd") {
      print(root);
      return true;
    }
    if (head === "clear") {
      setLines([]);
      return true;
    }
    if ((head === "add" && rest[0] === "file" && rest.slice(1).join(" ").trim()) || head === "touch") {
      const name = head === "touch" ? arg : rest.slice(1).join(" ").trim();
      if (!name) {
        print("usage: add file <path>");
        return true;
      }
      try {
        await api.createFile(`${root}/${name}`);
        onChanged();
        print(`created ${name}`);
      } catch (e: any) {
        print(String(e));
      }
      return true;
    }
    if ((head === "add" && rest[0] === "folder") || head === "mkdir") {
      const name = head === "mkdir" ? arg : rest.slice(1).join(" ").trim();
      if (!name) {
        print("usage: add folder <path>");
        return true;
      }
      try {
        await api.createDir(`${root}/${name}`);
        onChanged();
        print(`created ${name}/`);
      } catch (e: any) {
        print(String(e));
      }
      return true;
    }
    if (head === "rn") {
      // rn = run now: robot on given suites (or the default smoke suite).
      const suites = arg ? arg.split(/\s+/) : ["Tests/Smoke.robot"];
      print(`$ robot ${suites.join(" ")}`);
      try {
        const out = await api.runTests(root, suites, [], "INFO", "", "Results/Reports", [], [], [], false, 0);
        print(out.slice(-6000) || "(no output)");
      } catch (e: any) {
        print(String(e));
      }
      return true;
    }
    if (head === "rf") {
      // rf = robot framework CLI passthrough (bare `rf` prints versions).
      if (!arg) {
        await shell("python -m robot --version");
      } else {
        print(`$ robot ${arg}`);
        try {
          const out = await api.runTests(root, arg.split(/\s+/), [], "INFO", "", "Results/Reports", [], [], [], false, 0);
          print(out.slice(-6000) || "(no output)");
        } catch (e: any) {
          print(String(e));
        }
      }
      return true;
    }
    return false;
  }

  async function run(raw?: string) {
    const command = (raw ?? cmd).trim();
    if (!root || !command || busy) return;
    setBusy(true);
    print(`$ ${command}`);
    setHist((h) => [command, ...h].slice(0, 50));
    histIdx.current = -1;
    setCmd("");
    try {
      if (!(await builtin(command))) await shell(command);
    } finally {
      setBusy(false);
    }
  }

  function promptAdd(kind: "file" | "folder") {
    const name = prompt(kind === "file" ? "File path (relative to project root):" : "Folder path (relative to project root):");
    if (name?.trim()) void run(`add ${kind} ${name.trim()}`);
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
      <div className="row" style={{ marginBottom: 6, flexWrap: "wrap" }}>
        <button disabled={busy} onClick={() => promptAdd("file")} title="add file <path>">+ File</button>
        <button disabled={busy} onClick={() => promptAdd("folder")} title="add folder <path>">+ Folder</button>
        <button disabled={busy} onClick={() => run("pwd")} title="print project root">pwd</button>
        <button disabled={busy} onClick={() => run("rn")} title="rn — run Tests/Smoke.robot now">▶ rn</button>
        <button disabled={busy} onClick={() => run("rf")} title="rf — robot framework versions">rf</button>
        <button disabled={busy} onClick={() => setLines([])}>clear</button>
      </div>
      <pre className="log" style={{ flex: 1, maxHeight: "none" }}>{lines.slice(-300).join("\n")}</pre>
      <div className="row" style={{ marginTop: 6 }}>
        <span style={{ fontFamily: "var(--mono)" }}>$</span>
        <input value={cmd} onChange={(e) => setCmd(e.target.value)} onKeyDown={onKey}
          placeholder="help · add file Tests/x.robot · rn · rf --version · pip list …" disabled={!root || busy}
          style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
      </div>
    </div>
  );
}
