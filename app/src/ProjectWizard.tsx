import { useEffect, useMemo, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { api, type AiProvider } from "./api";
import { useT } from "./i18n";

type TemplateId = "minimal" | "browser" | "selenium";

const TEMPLATE_TREE = [
  "POM/Locators/Shared/ (+ DynamicLocators)",
  "POM/Keywords/UI/{Generic,Pages/Shared,Modules}",
  "POM/Keywords/API/{Calls/Shared,Actions}",
  "POM/Keywords/DB/ · Libraries/* · Utilities/*",
  "Resources/{Variables/*,Configurations,DataSources,Setup,Downloads,Uploads}",
  "Tests/Smoke.robot · Results/ · robot.toml · robot.args · easyrf.toml",
];

const TEMPLATES: { id: TemplateId; title: string; icon: string; blurb: string; tags: string[] }[] = [
  {
    id: "minimal",
    title: "Minimal",
    icon: "🌱",
    blurb: "Bare structure + Browser keywords + one passing smoke test. Clean slate.",
    tags: ["Browser-based", "No samples"],
  },
  {
    id: "browser",
    title: "Browser",
    icon: "🌐",
    blurb: "Full Musaned-style stack on Playwright. Login + API + smoke examples included.",
    tags: ["recommended", "Playwright", "Examples"],
  },
  {
    id: "selenium",
    title: "Selenium",
    icon: "🧪",
    blurb: "Full stack on SeleniumLibrary + webdriver-manager. Same structure as Browser.",
    tags: ["Grid-compatible", "Examples"],
  },
];

const EXCLUDE_GROUPS: { id: string; label: string; desc: string; prefixes: string[] }[] = [
  {
    id: "ui",
    label: "Sample UI flows",
    desc: "Example pages, modules and their locators",
    prefixes: [
      "POM/Keywords/UI/Pages",
      "POM/Keywords/UI/Modules/Login.resource",
      "POM/Locators/Training_Provider",
      "POM/Locators/Shared/Login.py",
      "POM/Locators/Shared/Main_Page_Navigation.py",
      "POM/Locators/Shared/Shared_Calender.py",
    ],
  },
  {
    id: "api",
    label: "Sample API flows",
    desc: "Example API calls and composed actions",
    prefixes: ["POM/Keywords/API/Calls", "POM/Keywords/API/Actions"],
  },
  {
    id: "tests",
    label: "Sample tests",
    desc: "Starter Smoke.robot suite",
    prefixes: ["Tests"],
  },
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
  minimal: {
    full: "robotframework robotframework-browser robotframework-requests tabulate python-dateutil",
    minimal: "robotframework robotframework-browser tabulate python-dateutil",
  },
};

function slugify(name: string) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function readmeFor(name: string, description: string, author: string, template: TemplateId) {
  const desc = description.trim() || "Robot Framework automation project scaffolded with EasyRF.";
  return `# ${name.trim() || "my-automation"}

${desc}

## Layout

- \`POM/Keywords/UI/{Generic,Pages,Modules}\` — single-action page keywords composed into modules
- \`POM/Keywords/API/{Calls,Actions}\` — single API calls composed into actions
- \`POM/Keywords/DB\` — database commands and composed actions
- \`Libraries/\` — reusable Python keywords and utilities
- \`Resources/\` — variables, endpoints, configurations, data sources
- \`Tests/\` — \`.robot\` suites (start here)
- \`Results/\` — generated reports (git-ignored)

## Run

\`\`\`sh
./run_tests_local.sh --install-dependencies   # first run: venv + deps
./run_tests_local.sh Tests
\`\`\`

Template: ${template}${author.trim() ? `\n\nAuthor: ${author.trim()}` : ""}
`;
}

export function AiProviderSelect({ value, onChange }: { value: AiProvider; onChange: (p: AiProvider) => void }) {
  return (
    <select value={value} onChange={(e) => setValue(e.target.value as AiProvider)}>
      <option value="ollama">Ollama (local)</option>
      <option value="openai">OpenAI</option>
      <option value="anthropic">Anthropic</option>
      <option value="custom">Custom OpenAI-compatible</option>
    </select>
  );
  function setValue(_v: AiProvider) {
    onChange(_v);
  }
}

export default function ProjectWizard({ onClose, onCreated }: { onClose: () => void; onCreated: (p: string) => void }) {
  const [name, setName] = useState("my-automation");
  const [description, setDescription] = useState("");
  const [author, setAuthor] = useState("");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [error, setError] = useState("");
  const [scaffoldDone, setScaffoldDone] = useState(false);
  const [template, setTemplate] = useState<TemplateId>("browser");
  const [excludedGroups, setExcludedGroups] = useState<string[]>([]);
  const [pythons, setPythons] = useState<{ path: string; version: string; source: string }[]>([]);
  const [pythonSel, setPythonSel] = useState("");
  const [envMode, setEnvMode] = useState<"venv" | "system">("venv");
  const [venvName, setVenvName] = useState(".venv");
  const [preset, setPreset] = useState<"full" | "minimal" | "custom">("full");
  const [pkgs, setPkgs] = useState(PRESETS.browser.full);
  const [mkVenv, setMkVenv] = useState(true);
  const [installDeps, setInstallDeps] = useState(true);
  const [initBrowser, setInitBrowser] = useState(true);
  const [gitInit, setGitInit] = useState(true);
  const [gitBranch, setGitBranch] = useState("main");
  const [gitAuthor, setGitAuthor] = useState("");
  const [gitEmail, setGitEmail] = useState("");
  const [gitRemote, setGitRemote] = useState("");
  const [openAfter, setOpenAfter] = useState(true);
  const [setupLog, setSetupLog] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const { t } = useT();

  const mainLib = template === "selenium" ? "selenium" : "browser";
  const isFull = template !== "minimal";

  useEffect(() => {
    if (preset !== "custom") setPkgs(PRESETS[template][preset]);
    setInitBrowser(mainLib === "browser");
  }, [template, preset]);

  const dest = useMemo(() => {
    const slug = slugify(name) || "untitled";
    if (!location) return "";
    return `${location.replace(/[/\\]+$/, "")}/${slug}`;
  }, [name, location]);

  useEffect(() => {
    const probeRoot = location || ".";
    api.listPythons(probeRoot).then(setPythons).catch(() => setPythons([]));
  }, [location, dest]);

  const pyGroups = useMemo(() => {
    const g: Record<string, typeof pythons> = { pyenv: [], system: [], venv: [] };
    for (const p of pythons) {
      const k = p.source === "pyenv" ? "pyenv" : p.source === "venv" ? "venv" : "system";
      (g[k] ??= []).push(p);
    }
    return g;
  }, [pythons]);

  function log(line: string) {
    setSetupLog((l) => [...l.slice(-200), line]);
  }

  function toggleExclude(id: string, on: boolean) {
    const group = EXCLUDE_GROUPS.find((g) => g.id === id);
    if (!group) return;
    setExcludedGroups((prev) => {
      const without = prev.filter((p) => !group.prefixes.includes(p));
      return on ? [...without, ...group.prefixes] : without;
    });
  }

  const excludedPrefixes = useMemo(() => {
    if (!isFull) return [] as string[];
    return EXCLUDE_GROUPS.flatMap((g) => g.prefixes).filter((p) => p.length > 0 && excludedGroups.includes(p));
  }, [excludedGroups, isFull]);

  const extrasLabel = useMemo(() => {
    const parts: string[] = [];
    if (mainLib === "browser" && initBrowser) parts.push("rfbrowser");
    if (gitInit) {
      const br = gitBranch.trim();
      parts.push(br && br !== "main" ? `git:${br}` : "git");
    }
    return parts.length ? parts.join(" · ") : "—";
  }, [mainLib, initBrowser, gitInit, gitBranch]);

  function readmeText() {
    return readmeFor(name, description, author || gitAuthor, template);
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
      const excludes = isFull ? [...new Set(excludedPrefixes)] : [];
      log(`scaffold [${template}] → ${dest}`);
      if (excludes.length) log(`excluding: ${excludes.join(", ")}`);
      await api.scaffoldNewProject(dest, template === "minimal" ? "minimal" : template === "selenium" ? "selenium" : undefined, excludes);
      setScaffoldDone(true);

      try {
        await api.writeFile(`${dest}/README.md`, readmeText());
        log("README.md written");
      } catch (e: any) {
        log(`README skipped: ${e}`);
      }

      const cands = pythonSel ? [pythonSel] : ["python3", "python", "py"];
      let interp = cands[0];
      let venvPy = "";
      const venvDir = venvName.trim() || ".venv";
      if (envMode === "venv" && mkVenv) {
        setPhase(`Creating ${venvDir}…`);
        log(`creating ${venvDir} (${cands.join(" → ")})…`);
        const r = await firstWorking(`create ${venvDir}`, cands, (c) => api.createVenv(dest, c, envMode === "venv" ? venvDir : undefined));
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
      if (mainLib === "browser" && initBrowser) {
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
        cfg.easyrf.run.main_library = mainLib;
        await api.writeEasyrfConfig(dest, cfg.easyrf);
        log(`easyrf.toml → python=${venvPy || pythonSel || "(auto)"}, main_library=${mainLib}`);
      } catch (e: any) {
        log(`could not update easyrf.toml: ${e}`);
      }
      if (gitInit) {
        setPhase("Initializing git…");
        log("git init + initial commit…");
        try {
          const who = author.trim() || gitAuthor.trim();
          log(tail(await api.gitInit(dest, gitRemote.trim() || undefined, who || undefined, gitEmail.trim() || undefined, gitBranch.trim() || undefined)));
        } catch (e: any) {
          log(`git setup failed (project still created): ${e}`);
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

  const stepsDone = [!!dest, true, true, installDeps || true, gitInit || true, scaffoldDone || !!dest];
  const stepLabels = [t("wizard.s1"), t("wizard.s2"), t("wizard.s3"), t("wizard.s4"), t("wizard.s5"), t("wizard.s6")];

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
      <div className="modal wizard-modal" style={{ maxHeight: "94vh", overflow: "auto" }}>
        <div className="wizard-head">
          <img src="/app-icon.png" alt="EasyRF" />
          <div>
            <h3>{t("wizard.new")}</h3>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              {t("wizard.sub")}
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
                  <span className="dot">{state === "done" ? "✓" : i + 1}</span>
                  <span className="lbl">{label}</span>
                </button>
              </span>
            );
          })}
        </div>

        <div className="wizard-grid">
          <div className="wizard-main">
            <div key={step} className="phase-slide">
              {step === 0 && (
                <div className="form-section"><h4>{t("wizard.project")}</h4>
                  <label style={{ fontSize: 12 }}>{t("wizard.name")}</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="my-automation" style={{ width: "100%" }} />
                  <label style={{ fontSize: 12 }}>{t("wizard.description")} <span className="muted">({t("wizard.readmeNote")})</span></label>
                  <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("wizard.descPh")} style={{ width: "100%" }} />
                  <label style={{ fontSize: 12 }}>{t("wizard.author")} <span className="muted">({t("wizard.gitCommitNote")})</span></label>
                  <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder={t("wizard.authorPh")} style={{ width: "100%" }} />
                  <label style={{ fontSize: 12 }}>{t("wizard.location")}</label>
                  <div className="row">
                    <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="/path/to/parent" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12, minWidth: 0 }} />
                    <button onClick={browse}>{t("wizard.browse")}</button>
                  </div>
                  <div className="dest-preview">{t("wizard.willCreate")} <span>{dest || t("wizard.pickLocation")}</span></div>
                </div>
              )}

              {step === 1 && (
                <div className="form-section"><h4>{t("wizard.template")}</h4>
                  <div className="lib-cards">
                    {(["minimal", "browser", "selenium"] as TemplateId[]).map((id) => (
                      <button key={id} className={`lib-card${template === id ? " active" : ""}`} onClick={() => setTemplate(id)}>
                        <b>{id === "minimal" ? "🌱" : id === "browser" ? "🌐" : "🧪"} {id === "minimal" ? t("wizard.minimalTitle") : id === "browser" ? t("wizard.browserTitle") : t("wizard.selenTitle")}</b>
                        <div className="muted">{id === "minimal" ? t("wizard.minimalDesc") : id === "browser" ? t("wizard.browserDesc2") : t("wizard.selenDesc2")}</div>
                        <div className="lib-tags">{(id === "minimal" ? [t("wizard.tagBrowserBased"), t("wizard.tagNoSamples")] : id === "browser" ? [t("wizard.recommended"), "Playwright", t("wizard.tagExamples")] : [t("wizard.tagGrid"), t("wizard.tagExamples")]).map((g) => <span key={g} className="pill">{g}</span>)}</div>
                      </button>
                    ))}
                  </div>
                  {isFull && (
                    <>
                      <div style={{ fontSize: 12, margin: "8px 0 4px" }}><b>{t("wizard.excludeTitle")}</b> <span className="muted">— {t("wizard.excludeNote")}</span></div>
                      {[
                        { id: "ui", label: t("wizard.sampleUI"), desc: t("wizard.sampleUIDesc") },
                        { id: "api", label: t("wizard.sampleAPI"), desc: t("wizard.sampleAPIDesc") },
                        { id: "tests", label: t("wizard.sampleTests"), desc: t("wizard.sampleTestsDesc") },
                      ].map((g) => {
                        const on = EXCLUDE_GROUPS.filter((x) => x.id === g.id).every((x) => x.prefixes.every((p) => excludedGroups.includes(p)));
                        return (
                          <label key={g.id} className="checkline">
                            <input type="checkbox" checked={!on} onChange={(e) => {
                              const prefixes = EXCLUDE_GROUPS.filter((x) => x.id === g.id).flatMap((x) => x.prefixes);
                              setExcludedGroups((prev) => e.target.checked
                                ? prev.filter((p) => !prefixes.includes(p))
                                : [...new Set([...prev, ...prefixes])]);
                            }} />
                            <span><b>{g.label}</b> <span className="muted">— {g.desc}</span></span>
                          </label>
                        );
                      })}
                      <div className="muted" style={{ marginTop: 4 }}>{t("wizard.excludeSkipped")}</div>
                    </>
                  )}
                  {!isFull && <div className="muted">{t("wizard.minimalOnly")}</div>}
                  <details style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>
                    <summary>{t("wizard.templateContents")}</summary>
                    {TEMPLATE_TREE.map((x) => <div key={x} style={{ fontFamily: "var(--mono)", overflowWrap: "anywhere" }}>{x}</div>)}
                  </details>
                </div>
              )}

              {step === 2 && (
                <div className="form-section"><h4>{t("wizard.python")}</h4>
                  <div className="row">
                    <label style={{ fontSize: 12 }}>{t("wizard.interp")}</label>
                    <select value={pythonSel} onChange={(e) => setPythonSel(e.target.value)} style={{ flex: 1, minWidth: 0 }} title="Used for venv creation and installs (blank = auto)">
                      <option value="">{t("wizard.auto")}</option>
                      {pyGroups.pyenv.length > 0 && (
                        <optgroup label="pyenv (managed)">
                          {pyGroups.pyenv.map((p) => <option key={p.path} value={p.path}>🐍 {p.version} — {p.path}</option>)}
                        </optgroup>
                      )}
                      <optgroup label="System">
                        {pyGroups.system.length ? pyGroups.system.map((p) => <option key={p.path} value={p.path}>{p.version} — {p.path}</option>) : <option value="" disabled>No system python found</option>}
                      </optgroup>
                      {pyGroups.venv.length > 0 && (
                        <optgroup label="Detected venvs">
                          {pyGroups.venv.map((p) => <option key={p.path} value={p.path}>{p.version} — {p.path}</option>)}
                        </optgroup>
                      )}
                    </select>
                    <button title={t("wizard.rescan")} onClick={() => api.listPythons(location || ".").then(setPythons).catch((e) => setError(String(e)))}>↻</button>
                  </div>
                  {pyGroups.pyenv.length === 0 && (
                    <div className="muted">{t("wizard.noPyenv")}</div>
                  )}
                  <div className="row" style={{ marginTop: 8 }}>
                    <label style={{ fontSize: 12 }}><input type="radio" checked={envMode === "venv"} onChange={() => setEnvMode("venv")} /> {t("wizard.venv")}</label>
                    <label style={{ fontSize: 12 }}><input type="radio" checked={envMode === "system"} onChange={() => setEnvMode("system")} /> {t("wizard.system")}</label>
                    {envMode === "venv" && (
                      <label style={{ fontSize: 12 }}>{t("wizard.folder")} <input value={venvName} onChange={(e) => setVenvName(e.target.value)} placeholder=".venv" style={{ width: 90, fontFamily: "var(--mono)" }} /></label>
                    )}
                  </div>
                  <div className="row" style={{ marginTop: 6 }}>
                    <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="checkbox" checked={mkVenv && envMode === "venv"} disabled={envMode === "system"} onChange={(e) => setMkVenv(e.target.checked)} /> {t("wizard.createVenvOnly")}
                    </label>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="form-section"><h4>{t("wizard.deps")}</h4>
                  <div className="row">
                    <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="checkbox" checked={installDeps} onChange={(e) => setInstallDeps(e.target.checked)} /> {t("wizard.pip")}
                    </label>
                    <select value={preset} onChange={(e) => { const v = e.target.value as typeof preset; setPreset(v); if (v !== "custom") setPkgs(PRESETS[mainLib][v]); }} title="Package set">
                      <option value="full">{t("wizard.full")}</option>
                      <option value="minimal">{t("wizard.minimal")}</option>
                      <option value="custom">{t("wizard.custom")}</option>
                    </select>
                  </div>
                  {(preset === "custom" || installDeps) && (
                    <input value={pkgs} onChange={(e) => { setPkgs(e.target.value); setPreset("custom"); }} title="pip packages"
                      style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12, overflowWrap: "anywhere" }} />
                  )}
                  {mainLib === "browser" && (
                    <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center", marginTop: 6 }}>
                      <input type="checkbox" checked={initBrowser} onChange={(e) => setInitBrowser(e.target.checked)} /> {t("wizard.rfInit")} <span className="muted">({t("wizard.rfInitNote")})</span>
                    </label>
                  )}
                </div>
              )}

              {step === 4 && (
                <div className="form-section"><h4>{t("wizard.repo")}</h4>
                  <div className="row">
                    <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="checkbox" checked={gitInit} onChange={(e) => setGitInit(e.target.checked)} /> {t("wizard.git")}
                    </label>
                    {gitInit && (
                      <label style={{ fontSize: 12 }}>{t("wizard.branch")} <input value={gitBranch} onChange={(e) => setGitBranch(e.target.value)} placeholder="main" style={{ width: 90, fontFamily: "var(--mono)" }} /></label>
                    )}
                  </div>
                  {gitInit && (
                    <>
                      <div className="row" style={{ marginTop: 6 }}>
                        <label style={{ fontSize: 12, flex: 1 }}>{t("wizard.author")} <input value={gitAuthor} onChange={(e) => setGitAuthor(e.target.value)} placeholder={author || "git config / EasyRF"} style={{ width: "100%" }} /></label>
                        <label style={{ fontSize: 12, flex: 1 }}>{t("wizard.email")} <input value={gitEmail} onChange={(e) => setGitEmail(e.target.value)} placeholder="you@example.com" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} /></label>
                      </div>
                      <label style={{ fontSize: 12 }}>{t("wizard.remoteLabel")} <span className="muted">({t("wizard.remoteNote")})</span></label>
                      <input value={gitRemote} onChange={(e) => setGitRemote(e.target.value)} placeholder={t("wizard.remotePh")}
                        style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                    </>
                  )}
                  <div className="muted" style={{ marginTop: 4 }}>{t("wizard.gitignore")}</div>
                  <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center", marginTop: 6 }}>
                    <input type="checkbox" checked={openAfter} onChange={(e) => setOpenAfter(e.target.checked)} /> {t("wizard.openAfter")}
                  </label>
                </div>
              )}

              {step === 5 && (
                <div className="form-section"><h4>{t("wizard.review")}</h4>
                  <div className="muted">{t("wizard.reviewSub")}</div>
                  <ol className="review-list">
                    <li>{t("wizard.rvScaffold")} <b>{template}</b> {t("wizard.rvTemplate")} → <span className="mono-break">{dest || "…"}</span></li>
                    {excludedPrefixes.length > 0 && <li>{t("wizard.rvSkip", { n: excludedPrefixes.length })}</li>}
                    {envMode === "venv" && mkVenv && <li>{t("wizard.rvVenv")} <span className="mono-break">{venvName.trim() || ".venv"}</span>{pythonSel ? ` with ${pythonSel}` : ""}</li>}
                    {envMode === "system" && <li>{t("wizard.rvSystem")}</li>}
                    {installDeps && <li>{t("wizard.rvPip", { n: pkgs.split(/\s+/).filter(Boolean).length })}</li>}
                    {mainLib === "browser" && initBrowser && <li>{t("wizard.rvRfInit")}</li>}
                    <li>{t("wizard.rvWrite", { l: mainLib })}</li>
                    {gitInit && <li>{t("wizard.rvGit")}{gitBranch.trim() ? t("wizard.rvGitBranch", { b: gitBranch.trim() }) : ""}{t("wizard.rvGitCommit")}{(author.trim() || gitAuthor.trim()) ? t("wizard.rvGitAs", { n: author.trim() || gitAuthor.trim() }) : ""}{gitRemote.trim() ? t("wizard.rvGitRemote") : ""}</li>}
                    {openAfter ? <li>{t("wizard.rvOpen")}</li> : <li>{t("wizard.rvFinish")}</li>}
                  </ol>
                  <div className="muted">{t("wizard.scaffoldNote")}</div>
                </div>
              )}
            </div>
          </div>

          <div className="wizard-side">
            <div className="summary-card">
              <div><span className="k">{t("wizard.s2")}</span><br /><span className="v">{template === "browser" ? "🌐 Browser" : template === "selenium" ? "🧪 Selenium" : "🌱 Minimal"}</span></div>
              {excludedPrefixes.length > 0 && <div><span className="k">{t("wizard.sumExcluded")}</span><br /><span className="v">{excludedPrefixes.length} {t("wizard.sumPaths")}</span></div>}
              <div><span className="k">{t("wizard.s3")}</span><br /><span className="v">{envMode === "venv" ? `${venvName.trim() || ".venv"} (project)` : "system"}{pythonSel ? ` · ${pythonSel.split("/").slice(-1)}` : ""}</span></div>
              <div><span className="k">{t("wizard.sumPackages")}</span><br /><span className="v">{installDeps ? pkgs.split(/\s+/).filter(Boolean).length : 0} {t("wizard.sumToInstall")}</span></div>
              <div><span className="k">{t("wizard.sumExtras")}</span><br /><span className="v">{extrasLabel}</span></div>
              <div><span className="k">{t("wizard.sumDest")}</span><br /><span className="v">{dest || "—"}</span></div>
            </div>
            <details style={{ fontSize: 12, color: "var(--muted)" }}>
              <summary>{t("wizard.templateContents")}</summary>
              {TEMPLATE_TREE.map((x) => <div key={x} style={{ fontFamily: "var(--mono)", overflowWrap: "anywhere" }}>{x}</div>)}
            </details>
          </div>
        </div>

        {!!setupLog.length && <pre className="log" style={{ maxHeight: 130, marginTop: 8 }}>{setupLog.join("\n")}</pre>}
        {error && (
          <div style={{ fontSize: 12, color: "var(--red)", marginTop: 8 }}>
            {error}
            <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
              {/not empty/.test(error) && dest && (
                <button onClick={() => { onCreated(dest.replace(/\/[^/]+$/, "")); onClose(); }}>{t("wizard.openParent")}</button>
              )}
              {scaffoldDone && dest && (
                <button onClick={() => { if (openAfter) onCreated(dest); onClose(); }}>{t("wizard.scaffoldOk")}</button>
              )}
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10 }}>
          <button onClick={onClose} disabled={busy}>{t("wizard.cancel")}</button>
          <span className="muted" style={{ marginInlineEnd: "auto" }}>{t("wizard.stepOf", { s: step + 1 })}</span>
          {step > 0 && <button onClick={() => goTo(step - 1)} disabled={busy}>{t("wizard.back")}</button>}
          {step < 5 && <button className="primary" onClick={next} disabled={!phaseValid(step) || busy}>{t("wizard.next")}</button>}
          {step === 5 && (
            <button className="primary" disabled={busy || !dest} onClick={create}>
              {busy ? phase || t("wizard.working") : t("wizard.create")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
