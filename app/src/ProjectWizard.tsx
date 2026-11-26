import { useMemo, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { api, type AiProvider } from "./api";

const TEMPLATE_TREE = [
  "POM/Locators/Shared/",
  "POM/Keywords/UI/{Generic,Pages/Shared,Modules}",
  "POM/Keywords/API/{Calls/Shared,Actions}",
  "POM/Keywords/DB/",
  "Libraries/{Keywords,Utilities,Variables,Scripts}",
  "Resources/{Variables/*,Configurations,DataSources,Setup,Downloads,Uploads}",
  "Utilities/ · Tests/Smoke.robot · Results/ · robot.toml · robot.args",
];

function slugify(name: string) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function AiProviderSelect({ value, onChange }: { value: AiProvider; onChange: (p: AiProvider) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as AiProvider)}>
      <option value="ollama">Ollama (local)</option>
      <option value="openai">OpenAI</option>
      <option value="anthropic">Anthropic</option>
      <option value="custom">Custom OpenAI-compatible</option>
    </select>
  );
}

export default function ProjectWizard({ onClose, onCreated }: { onClose: () => void; onCreated: (p: string) => void }) {
  const [name, setName] = useState("my-automation");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [error, setError] = useState("");
  const [setupEnv, setSetupEnv] = useState(true);
  const [mkVenv, setMkVenv] = useState(true);
  const [installDeps, setInstallDeps] = useState(true);
  const [initBrowser, setInitBrowser] = useState(true);
  const [pkgs, setPkgs] = useState("robotframework robotframework-browser robotframework-requests");
  const [setupLog, setSetupLog] = useState<string[]>([]);

  const dest = useMemo(() => {
    const slug = slugify(name) || "untitled";
    if (!location) return "";
    return `${location.replace(/[/\\]+$/, "")}/${slug}`;
  }, [name, location]);

  async function browse() {
    // Native picker only exists inside the Tauri window, not a plain browser tab.
    if (!("__TAURI_INTERNALS__" in window || "__TAURI__" in window)) {
      setError("Native picker needs the Tauri app (run: cd app && npm run tauri dev) — or type the path manually.");
      return;
    }
    try {
      const dir = await open({ directory: true, multiple: false, title: "Choose project location" });
      if (typeof dir === "string" && dir) setLocation(dir);
    } catch (e: any) {
      setError(`Picker failed: ${String(e?.message ?? e)}. Type the path manually.`);
    }
  }

  function log(line: string) {
    setSetupLog((l) => [...l.slice(-200), line]);
  }

  async function firstWorking<T>(label: string, cands: string[], fn: (c: string) => Promise<T>): Promise<{ cand: string; value: T }> {
    let lastErr = "";
    for (const c of cands) {
      try {
        const value = await fn(c);
        return { cand: c, value };
      } catch (e: any) {
        lastErr = String(e);
        log(`${label} with ${c} failed, trying next…`);
      }
    }
    throw new Error(`${label} failed: ${lastErr}`);
  }

  async function create(openAfter = true) {
    if (!dest) return;
    setBusy(true);
    setError("");
    setSetupLog([]);
    const tail = (s: string) => s.slice(-1500);
    try {
      setPhase("Scaffolding template…");
      log(`scaffold → ${dest}`);
      await api.scaffoldNewProject(dest);
      let venvPy = "";
      if (setupEnv && mkVenv) {
        setPhase("Creating .venv…");
        log("creating .venv (system python3 → python → py)…");
        const r = await firstWorking("create .venv", ["python3", "python", "py"], (p) => api.createVenv(dest, p));
        venvPy = r.value;
        log(`venv ready: ${venvPy}`);
      }
      const interp = venvPy || "python3";
      if (setupEnv && installDeps) {
        const list = pkgs.split(/\s+/).filter(Boolean);
        if (list.length) {
          setPhase("Installing dependencies…");
          log(`pip install ${list.join(" ")} … (can take a few minutes)`);
          log(tail(await api.pipInstall(interp, list)));
        }
      }
      if (setupEnv && initBrowser) {
        setPhase("Initializing browsers…");
        log("rfbrowser init … (downloads browsers on first run)");
        try {
          log(tail(await api.rfbrowserInit(interp)));
        } catch (e: any) {
          log(`rfbrowser init failed — retry later from the Env panel: ${e}`);
        }
      }
      if (venvPy) {
        try {
          const cfg = await api.readProjectConfig(dest);
          cfg.easyrf.python.path = venvPy;
          await api.writeEasyrfConfig(dest, cfg.easyrf);
          log("easyrf.toml → python = project .venv");
        } catch (e: any) {
          log(`could not point easyrf.toml at venv: ${e}`);
        }
      }
      setPhase("");
      if (openAfter) onCreated(dest);
      onClose();
    } catch (e: any) {
      setError(String(e));
    } finally {
      setBusy(false);
      setPhase("");
    }
  }

  return (
    <div className="modal-back">
      <div className="modal" style={{ width: 540 }}>
        <h3 style={{ margin: "0 0 4px" }}>New project from template</h3>
        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
          Musaned structure (Browser, root imports). Existing non-empty folders are refused — open them instead.
        </div>

        <label style={{ fontSize: 12 }}>Project name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="my-automation" />

        <label style={{ fontSize: 12 }}>Location (parent folder)</label>
        <div className="row">
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="/path/to/parent" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
          <button onClick={browse}>Browse…</button>
        </div>

        <div style={{ fontSize: 12, margin: "8px 0", fontFamily: "var(--mono)", color: dest ? "var(--text)" : "var(--muted)" }}>
          will create: {dest || "— pick a location —"}
        </div>

        <details style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
          <summary>Template contents</summary>
          {TEMPLATE_TREE.map((t) => <div key={t} style={{ fontFamily: "var(--mono)" }}>{t}</div>)}
        </details>

        <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}>
          <input type="checkbox" checked={setupEnv} onChange={(e) => setSetupEnv(e.target.checked)} />
          Set up Python environment after scaffolding
        </label>
        {setupEnv && (
          <div style={{ marginLeft: 22, fontSize: 12, display: "grid", gap: 4, marginBottom: 4 }}>
            <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input type="checkbox" checked={mkVenv} onChange={(e) => setMkVenv(e.target.checked)} />
              Create project <span style={{ fontFamily: "var(--mono)" }}>.venv</span> + point easyrf.toml at it
            </label>
            <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input type="checkbox" checked={installDeps} onChange={(e) => setInstallDeps(e.target.checked)} />
              pip install dependencies
            </label>
            {installDeps && (
              <input value={pkgs} onChange={(e) => setPkgs(e.target.value)} title="pip packages"
                style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
            )}
            <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input type="checkbox" checked={initBrowser} onChange={(e) => setInitBrowser(e.target.checked)} />
              rfbrowser init (downloads browsers on first run)
            </label>
          </div>
        )}
        {!!setupLog.length && (
          <pre className="log" style={{ maxHeight: 130, marginBottom: 8 }}>{setupLog.join("\n")}</pre>
        )}

        {error && (
          <div style={{ fontSize: 12, color: "var(--red)", marginBottom: 8 }}>
            {error}
            {/not empty/.test(error) && dest && (
              <div style={{ marginTop: 4 }}>
                <button onClick={() => { onCreated(dest.replace(/\/[^/]+$/, "")); onClose(); }}>Open parent instead</button>
              </div>
            )}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onClose} disabled={busy}>Cancel</button>
          <button className="primary" disabled={!dest || busy} onClick={() => create(true)}>
            {busy ? phase || "Working…" : setupEnv ? "Scaffold, set up & Open" : "Scaffold & Open"}
          </button>
        </div>
      </div>
    </div>
  );
}
