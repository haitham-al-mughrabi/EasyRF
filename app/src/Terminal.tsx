import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";

const HELP = [
  "Built-ins (run in project root):",
  "  help                    show this help",
  "  pwd                     print project root",
  "  add file <path>         create file (template auto by type/location)",
  "  add folder <path>       create folder",
  "  rn [suite …]            run robot now (default: Tests/Smoke.robot)",
  "  rf [args …]             robot framework CLI (bare `rf` = versions)",
  "  !!                      repeat the last command",
  "  !<start>                 repeat the last command starting with <start>",
  "  clear                   clear this panel",
  "Anything else runs in the system shell (non-interactive).",
].join("\n");

const HIST_KEY = "easyrf.termhist.v1";
const HIST_CAP = 50;

function loadHist(root: string): string[] {
  try {
    const all = JSON.parse(localStorage.getItem(HIST_KEY) ?? "{}") as Record<string, unknown>;
    const list = all[root];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string").slice(0, HIST_CAP) : [];
  } catch {
    return [];
  }
}

function storeHist(root: string, hist: string[]) {
  try {
    const all = JSON.parse(localStorage.getItem(HIST_KEY) ?? "{}") as Record<string, unknown>;
    (all as Record<string, string[]>)[root] = hist.slice(0, HIST_CAP);
    localStorage.setItem(HIST_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

export default function Terminal({ root, onChanged, onRequestNew }: { root: string; onChanged: () => void; onRequestNew?: (kind: "resource" | "robot" | "pylib" | "variables" | "folder") => void }) {
  const { t } = useT();
  const [lines, setLines] = useState([`${t("terminal.banner1")}`, t("terminal.banner2")]);
  const [cmd, setCmd] = useState("");
  const [busy, setBusy] = useState(false);
  const [hist, setHist] = useState<string[]>(() => loadHist(root));
  const histIdx = useRef(-1);

  // Project-scoped history: reload when switching projects.
  useEffect(() => {
    setHist(loadHist(root));
    histIdx.current = -1;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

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
        print(t("term.usageFile"));
        return true;
      }
      try {
        await api.createFile(`${root}/${name}`);
        onChanged();
        print(t("term.createdFile", { n: name }));
      } catch (e: any) {
        print(String(e));
      }
      return true;
    }
    if ((head === "add" && rest[0] === "folder") || head === "mkdir") {
      const name = head === "mkdir" ? arg : rest.slice(1).join(" ").trim();
      if (!name) {
        print(t("term.usageFolder"));
        return true;
      }
      try {
        await api.createDir(`${root}/${name}`);
        onChanged();
        print(t("term.createdFolder", { n: name }));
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
    let command = (raw ?? cmd).trim();
    if (command === "!!" || command.startsWith("!")) {
      const prefix = command === "!!" ? "" : command.slice(1);
      const found = prefix ? hist.find((h) => h.startsWith(prefix)) : hist[0];
      if (!found) {
        if (prefix) print(t("term.noMatch", { n: prefix }));
        else print(t("term.noHistory"));
        return;
      }
      command = found;
    }
    if (!root || !command || busy) return;
    setBusy(true);
    print(`$ ${command}`);
    setHist((h) => {
      const next = [command, ...h.filter((x) => x !== command)].slice(0, HIST_CAP);
      storeHist(root, next);
      return next;
    });
    histIdx.current = -1;
    setCmd("");
    try {
      if (!(await builtin(command))) await shell(command);
    } finally {
      setBusy(false);
    }
  }

  function promptAdd(kind: "file" | "folder") {
    if (onRequestNew) {
      onRequestNew(kind === "folder" ? "folder" : "resource");
      return;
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
      <div className="row" style={{ marginBottom: 6, flexWrap: "wrap" }}>
        <button disabled={busy} onClick={() => promptAdd("file")} title={t("tip.termAddFile")}>{t("terminal.file")}</button>
        <button disabled={busy} onClick={() => promptAdd("folder")} title={t("tip.termAddFolder")}>{t("terminal.folder")}</button>
        <button disabled={busy} onClick={() => run("pwd")} title={t("tip.termPwd")}>pwd</button>
        <button disabled={busy} onClick={() => run("rn")} title={t("tip.termRn")}>▶ rn</button>
        <button disabled={busy} onClick={() => run("rf")} title={t("tip.termRf")}>rf</button>
        <button disabled={busy} onClick={() => setLines([])}>{t("terminal.clear")}</button>
        <button disabled={busy || !hist.length} onClick={() => { setHist([]); storeHist(root, []); histIdx.current = -1; }} title={t("terminal.clearHistHint")}>{t("terminal.clearHist")}</button>
      </div>
      <pre className="log" style={{ flex: 1, maxHeight: "none" }}>{lines.slice(-300).join("\n")}</pre>
      <div className="row" style={{ marginTop: 6 }}>
        <span style={{ fontFamily: "var(--mono)" }}>$</span>
        <input value={cmd} onChange={(e) => setCmd(e.target.value)} onKeyDown={onKey}
          placeholder={t("terminal.placeholder")} disabled={!root || busy}
          style={{ flex: 1, minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }} />
      </div>
    </div>
  );
}
