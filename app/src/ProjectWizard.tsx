import { useEffect, useMemo, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { api, type AiProvider } from "./api";

const TEMPLATE_TREE = [
  "POM/Locators/Shared/ (+ DynamicLocators)",
  "POM/Keywords/UI/{Generic,Pages/Shared,Modules}",
  "POM/Keywords/API/{Calls/Shared,Actions}",
  "POM/Keywords/DB/ · Libraries/* · Utilities/*",
  "Resources/{Variables/*,Configurations,DataSources,Setup,Downloads,Uploads}",
  "Tests/Smoke.robot · Results/ · robot.toml · robot.args · easyrf.toml",
];

const PRESETS: Record<string, Record<string, string>> = {
  browser: {
    full: "robotframework robotframework-browser robotframework-requests robotframework-databaselibrary tabulate python-dateutil",
    minimal: "robotframework robotframework-browser tabulate python-dateutil",
  },
  selenium: {
    full: "robotframework robotframework-seleniumlibrary robotframework-requests robotframework-databaselibrary webdriver-manager tabulate python-dateutil",
    minimal: "robotframework robotframework-seleniumlibrary tabulate python-dateutil",
  },
};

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
  const [scaffoldDone, setScaffoldDone] = useState(false);
  const [library, setLibrary] = useState<"browser" | "selenium">("browser");
  const [pythons, setPythons] = useState<{ path: string; version: string }[]>([]);
  const [pythonSel, setPythonSel] = useState("");
  const [envMode, setEnvMode] = useState<"venv" | "system">("venv");
  const [preset, setPreset] = useState<"full" | "minimal" | "custom">("full");
  const [pkgs, setPkgs] = useState(PRESETS.browser.full);
  const [mkVenv, setMkVenv] = useState(true);
  const [installDeps, setInstallDeps] = useState(true);
  const [initBrowser, setInitBrowser] = useState(true);
  const [gitInit, setGitInit] = useState(true);
  const [gitRemote, setGitRemote] = useState("");
  const [setupLog, setSetupLog] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);

  useEffect(() => {
    if (preset !== "custom") setPkgs(PRESETS[library][preset]);
    setInitBrowser(library === "browser");
  }, [library]);

  useEffect(() => {
    if (preset !== "custom") setPkgs(PRESETS[library][preset]);
  }, [preset]);

  const dest = useMemo(() => {
    const slug = slugify(name) || "untitled";
    if (!location) return "";
    return `${location.replace(/[/\\]+$/, "")}/${slug}`;
  }, [name, location]);

  useEffect(() => {
    const probeRoot = location || ".";
    api.listPythons(probeRoot).then(setPythons).catch(() => setPythons([]));
  }, [location, dest]);

  function log(line: string) {
    setSetupLog((l) => [...l.slice(-200), line]);
  }

  async function browse() {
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

  async function firstWorking<T>(label: string, cands: string[], fn: (c: string) => Promise<T>): Promise<{ cand: string; value: T }> {
    let lastErr = "";
    for (const c of cands) {
      try {
        return { cand: c, value: await fn(c) };
      } catch (e: any) {
        lastErr = String(e);
        log(`${label} with ${c} failed, trying next…`);
      }
    }
    throw new Error(`${label} failed: ${lastErr}`);
  }

  async function create() {
    if (!dest) return;
    setBusy(true);
    setError("");
    setScaffoldDone(false);
    setSetupLog([]);
    const tail = (s: string) => s.slice(-1500);
    try {
      setPhase("Scaffolding template…");
      log(`scaffold [${library}] → ${dest}`);
      await api.scaffoldNewProject(dest, library === "selenium" ? "selenium" : undefined);
      setScaffoldDone(true);

      const cands = pythonSel ? [pythonSel] : ["python3", "python", "py"];
      let interp = cands[0];
      let venvPy = "";
      if (envMode === "venv" && mkVenv) {
        setPhase("Creating .venv…");
        log(`creating .venv (${cands.join(" → ")})…`);
        const r = await firstWorking("create .venv", cands, (c) => api.createVenv(dest, c));
        venvPy = r.value;
        interp = venvPy;
        log(`venv ready: ${venvPy}`);
      } else if (envMode === "system") {
        log(`using system interpreter: ${interp} (no venv)`);
      }

      if (installDeps) {
        const list = pkgs.split(/\s+/).filter(Boolean);
        if (list.length) {
          setPhase("Installing dependencies…");
          log(`pip install ${list.join(" ")} … (can take a few minutes)`);
          log(tail(await api.pipInstall(interp, list)));
        }
      }
      if (library === "browser" && initBrowser) {
        setPhase("Initializing browsers…");
        log("rfbrowser init … (downloads browsers on first run)");
        try {
          log(tail(await api.rfbrowserInit(interp)));
        } catch (e: any) {
          log(`rfbrowser init failed — retry later from the Env panel: ${e}`);
        }
      }
      try {
        const cfg = await api.readProjectConfig(dest);
        if (venvPy) cfg.easyrf.python.path = venvPy;
        else if (pythonSel) cfg.easyrf.python.path = pythonSel;
        cfg.easyrf.run.main_library = library;
        await api.writeEasyrfConfig(dest, cfg.easyrf);
        log(`easyrf.toml → python=${venvPy || pythonSel || "(auto)"}, main_library=${library}`);
      } catch (e: any) {
        log(`could not update easyrf.toml: ${e}`);
      }
      if (gitInit) {
        setPhase("Initializing git…");
        log("git init + initial commit…");
        try {
          log(tail(await api.gitInit(dest, gitRemote.trim() || undefined)));
        } catch (e: any) {
          log(`git setup failed (project still created): ${e}`);
        }
      }
      setPhase("");
      onCreated(dest);
      onClose();
    } catch (e: any) {
      setError(String(e));
    } finally {
      setBusy(false);
      setPhase("");
    }
  }

  const stepsDone = [!!dest, true, true, installDeps, gitInit, scaffoldDone || !!dest];
  const stepLabels = ["Project", "Library", "Python", "Dependencies", "Repository", "Review"];

  function phaseValid(p: number) {
    if (p === 0) return !!dest;
    return true;
  }

  function goTo(p: number) {
    const clamped = Math.max(0, Math.min(5, p));
    if (clamped > maxStep + 1) return;
    if (clamped > step && !phaseValid(step)) return;
    setStep(clamped);
    setMaxStep((m) => Math.max(m, clamped));
  }

  function next() {
    if (phaseValid(step)) goTo(step + 1);
  }

  return (
    <div className="modal-back">
      <div className="modal wizard-modal" style={{ maxHeight: "92vh", overflow: "auto" }}>
        <div className="wizard-head">
          <img src="/app-icon.png" alt="EasyRF" />
          <div>
            <h3>New project</h3>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              Template + Python env + dependencies + git, in one flow.
            </div>
          </div>
        </div>

        <div className="stepper" role="tablist" aria-label="New project steps">
          {stepLabels.map((label, i) => {
            const reachable = i <= maxStep + 1;
            const state = stepsDone[i] && i !== step ? "done" : step === i ? "active" : "todo";
            return (
              <span key={label} style={{ display: "contents" }}>
                {i > 0 && <span className={`step-conn${stepsDone[i - 1] ? " fill" : ""}`} aria-hidden="true" />}
                <button
                  role="tab"
                  aria-selected={step === i}
                  onClick={() => reachable && goTo(i)}
                  disabled={!reachable}
                  title={reachable ? `Go to step ${i + 1}: ${label}` : "Complete earlier steps first"}
                  className={`step-node ${state}${reachable ? " clickable" : ""}`}
                >
                  <span className="dot">{state === "done" ? "\u2713" : i + 1}</span>
                  <span className="lbl">{label}</span>
                </button>
              </span>
            );
          })}
        </div>

        <div className="wizard-grid">
          <div className="wizard-main">
            <div key={step} className="phase-slide">
        <div className="form-section" style={step !== 0 ? { display: "none" } : undefined}><h4>1 · Project</h4>
          <label style={{ fontSize: 12 }}>Project name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="my-automation" style={{ width: "100%" }} />
          <label style={{ fontSize: 12 }}>Location (parent folder)</label>
          <div className="row">
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="/path/to/parent" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
            <button onClick={browse}>Browse…</button>
          </div>
          <div style={{ fontSize: 12, margin: "6px 0", fontFamily: "var(--mono)", color: dest ? "var(--text)" : "var(--muted)" }}>
            will create: {dest || "— pick a location —"}
          </div>
        </div>

        <div className="form-section" style={step !== 1 ? { display: "none" } : undefined}><h4>2 · UI library</h4>
          <div className="lib-cards">
            <button className={`lib-card${library === "browser" ? " active" : ""}`} onClick={() => setLibrary("browser")}>
              <b>🌐 Browser</b><span className="pill ok">recommended</span>
              <div className="muted">Playwright engine · fastest, most reliable. Needs rfbrowser init.</div>
            </button>
            <button className={`lib-card${library === "selenium" ? "active" : ""}`} onClick={() => setLibrary("selenium")}>
              <b>🧪 Selenium</b>
              <div className="muted">SeleniumLibrary + webdriver-manager. Classic Grid-compatible stack.</div>
            </button>
          </div>
        </div>

        <div className="form-section" style={step !== 2 ? { display: "none" } : undefined}><h4>3 · Python environment</h4>
          <div className="row">
            <label style={{ fontSize: 12 }}>Interpreter</label>
            <select value={pythonSel} onChange={(e) => setPythonSel(e.target.value)} style={{ flex: 1 }} title="Used for venv creation and installs (blank = auto)">
              <option value="">auto (python3 → python → py)</option>
              {pythons.map((p) => <option key={p.path} value={p.path}>{p.version} — {p.path}</option>)}
            </select>
            <button title="Re-scan interpreters" onClick={() => api.listPythons(location || ".").then(setPythons).catch((e) => setError(String(e)))}>↻</button>
          </div>
          <div className="row" style={{ marginTop: 6 }}>
            <label style={{ fontSize: 12 }}><input type="radio" checked={envMode === "venv"} onChange={() => setEnvMode("venv")} /> Project .venv (recommended)</label>
            <label style={{ fontSize: 12 }}><input type="radio" checked={envMode === "system"} onChange={() => setEnvMode("system")} /> System interpreter</label>
          </div>
        </div>

        <div className="form-section" style={step !== 3 ? { display: "none" } : undefined}><h4>4 · Dependencies</h4>
          <div className="row">
            <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}>
              <input type="checkbox" checked={installDeps} onChange={(e) => setInstallDeps(e.target.checked)} /> pip install
            </label>
            <select value={preset} onChange={(e) => { const v = e.target.value as typeof preset; setPreset(v); if (v !== "custom") setPkgs(PRESETS[library][v]); }} title="Package set">
              <option value="full">Full (recommended)</option>
              <option value="minimal">Minimal</option>
              <option value="custom">Custom…</option>
            </select>
          </div>
          {(preset === "custom" || installDeps) && (
            <input value={pkgs} onChange={(e) => { setPkgs(e.target.value); setPreset("custom"); }} title="pip packages"
              style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12 }} />
          )}
          <div className="row" style={{ marginTop: 6 }}>
            <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center", opacity: envMode === "system" ? 0.5 : 1 }}>
              <input type="checkbox" checked={mkVenv && envMode === "venv"} disabled={envMode === "system"} onChange={(e) => setMkVenv(e.target.checked)} /> create .venv
            </label>
            {library === "browser" && (
              <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}>
                <input type="checkbox" checked={initBrowser} onChange={(e) => setInitBrowser(e.target.checked)} /> rfbrowser init
              </label>
            )}
          </div>
        </div>

        <div className="form-section" style={step !== 4 ? { display: "none" } : undefined}><h4>5 · Repository</h4>
          <div className="row">
            <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}>
              <input type="checkbox" checked={gitInit} onChange={(e) => setGitInit(e.target.checked)} /> git init + initial commit
            </label>
          </div>
          {gitInit && (
            <input value={gitRemote} onChange={(e) => setGitRemote(e.target.value)} placeholder="remote URL (optional, sets origin)"
              style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12 }} />
          )}
          <div className="muted">A .gitignore (venv, outputs, IDE files) ships with the template.</div>
        </div>
        {step === 5 && (
        <div className="form-section"><h4>6 · Review & create</h4>
          <div className="muted">Check everything — creating runs these steps in order:</div>
          <ol style={{ fontSize: 13, margin: "6px 0 6px 18px", padding: 0, display: "grid", gap: 4 }}>
            <li>Scaffold <span style={{ fontFamily: "var(--mono)" }}>{library}</span> template → <span style={{ fontFamily: "var(--mono)" }}>{dest || "…"}</span></li>
            {envMode === "venv" && mkVenv && <li>Create project .venv</li>}
            {installDeps && <li>pip install {pkgs.split(/\s+/).filter(Boolean).length} package(s)</li>}
            {library === "browser" && initBrowser && <li>rfbrowser init (downloads browsers)</li>}
            <li>Write easyrf.toml (python + {library})</li>
            {gitInit && <li>git init + initial commit{gitRemote.trim() ? " + remote origin" : ""}</li>}
            <li>Open the project</li>
          </ol>
          <div className="muted">Browser downloads and pip installs can take several minutes on first run.</div>
        </div>
        )}
            </div>
          </div>

          <div className="wizard-side">
            <div className="summary-card">
              <div><span className="k">Template</span><br /><span className="v">{library === "browser" ? "🌐 Browser" : "🧪 Selenium"}</span></div>
              <div><span className="k">Python</span><br /><span className="v">{envMode === "venv" ? ".venv (project)" : "system"}{pythonSel ? ` · ${pythonSel.split("/").slice(-1)}` : ""}</span></div>
              <div><span className="k">Packages</span><br /><span className="v">{installDeps ? pkgs.split(/\s+/).filter(Boolean).length : 0} to install</span></div>
              <div><span className="k">Extras</span><br /><span className="v">{[library === "browser" && initBrowser ? "rfbrowser" : null, gitInit ? "git" : null].filter(Boolean).join(" · ") || "—"}</span></div>
              <div><span className="k">Destination</span><br /><span className="v">{dest || "—"}</span></div>
            </div>
            <details style={{ fontSize: 12, color: "var(--muted)" }}>
              <summary>Template contents</summary>
              {TEMPLATE_TREE.map((t) => <div key={t} style={{ fontFamily: "var(--mono)" }}>{t}</div>)}
            </details>
          </div>
        </div>

        {!!setupLog.length && <pre className="log" style={{ maxHeight: 130, marginTop: 8 }}>{setupLog.join("\n")}</pre>}
        {error && (
          <div style={{ fontSize: 12, color: "var(--red)", marginTop: 8 }}>
            {error}
            <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
              {/not empty/.test(error) && dest && (
                <button onClick={() => { onCreated(dest.replace(/\/[^/]+$/, "")); onClose(); }}>Open parent instead</button>
              )}
              {scaffoldDone && dest && (
                <button onClick={() => { onCreated(dest); onClose(); }}>Scaffold succeeded — open anyway</button>
              )}
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10 }}>
          <button onClick={onClose} disabled={busy}>Cancel</button>
          <span className="muted" style={{ marginRight: "auto" }}>Step {step + 1} of 6</span>
          {step > 0 && <button onClick={() => goTo(step - 1)} disabled={busy}>← Back</button>}
          {step < 5 && <button className="primary" onClick={next} disabled={!phaseValid(step) || busy}>Next →</button>}
          {step === 5 && (
            <button className="primary" disabled={busy || !dest} onClick={create}>
              {busy ? phase || "Working…" : "Scaffold, set up & Open"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
