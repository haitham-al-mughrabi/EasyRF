import { useEffect, useMemo, useRef, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { api, type AiProvider } from "./api";
import { useT, type TKey } from "./i18n";
import type { LucideIcon } from "lucide-react";
import { Database, FileText, FlaskConical, Folder, Globe, Plug, Sprout } from "lucide-react";

export type TemplateId = "minimal" | "browser" | "selenium" | "api" | "simple" | "data";

// Shared catalogue: the wizard picker and the welcome page render from this.
export const TEMPLATE_ORDER: TemplateId[] = ["browser", "selenium", "api", "simple", "data", "minimal"];
export const TEMPLATE_ICONS: Record<TemplateId, LucideIcon> = {
  browser: Globe,
  selenium: FlaskConical,
  api: Plug,
  simple: FileText,
  data: Database,
  minimal: Sprout,
};
export const TEMPLATE_TITLE_KEYS: Record<TemplateId, TKey> = {
  browser: "wizard.browserTitle",
  selenium: "wizard.selenTitle",
  api: "wizard.apiTitle",
  simple: "wizard.simpleTitle",
  data: "wizard.dataTitle",
  minimal: "wizard.minimalTitle",
};
export const TEMPLATE_DESC_KEYS: Record<TemplateId, TKey> = {
  browser: "wizard.browserDesc2",
  selenium: "wizard.selenDesc2",
  api: "wizard.apiDesc",
  simple: "wizard.simpleDesc",
  data: "wizard.dataDesc",
  minimal: "wizard.minimalDesc",
};
export const TEMPLATE_TAG_KEYS: Record<TemplateId, TKey[]> = {
  browser: ["wizard.recommended", "wizard.tagPlaywright", "wizard.tagExamples"],
  selenium: ["wizard.tagGrid", "wizard.tagExamples"],
  api: ["wizard.tagRequests", "wizard.tagNoBrowser", "wizard.tagExamples"],
  simple: ["wizard.tagFlat", "wizard.tagNoPom"],
  data: ["wizard.tagTestTemplate", "wizard.tagNoPom"],
  minimal: ["wizard.tagBrowserBased", "wizard.tagNoSamples"],
};

const MAIN_LIBS: Record<TemplateId, string> = {
  browser: "browser",
  selenium: "selenium",
  api: "requests",
  simple: "stdlib",
  data: "stdlib",
  minimal: "browser",
};

type TreeRow = { path: string; meta?: string; files?: boolean };

// Structured template outline (rendered as a real tree, always LTR so paths
// never get jumbled inside RTL layouts).
const TEMPLATE_TREES: Record<TemplateId, TreeRow[]> = {
  browser: [
    { path: "POM/Locators/Shared/", meta: "+ DynamicLocators" },
    { path: "POM/Keywords/UI/", meta: "Generic · Pages · Modules" },
    { path: "POM/Keywords/API/", meta: "Calls · Actions" },
    { path: "POM/Keywords/DB/" },
    { path: "Libraries/ · Utilities/" },
    { path: "Resources/", meta: "Variables · Configurations · DataSources · Setup · Downloads · Uploads" },
    { path: "Tests/", meta: "Smoke.robot" },
    { path: "robot.toml · robot.args · easyrf.toml", files: true },
  ],
  selenium: [
    { path: "POM/Locators/Shared/", meta: "+ DynamicLocators" },
    { path: "POM/Keywords/UI/", meta: "Generic · Pages · Modules" },
    { path: "POM/Keywords/API/", meta: "Calls · Actions" },
    { path: "POM/Keywords/DB/" },
    { path: "Libraries/ · Utilities/" },
    { path: "Resources/", meta: "Variables · Configurations · DataSources · Setup · Downloads · Uploads" },
    { path: "Tests/", meta: "Smoke.robot" },
    { path: "robot.toml · robot.args · easyrf.toml", files: true },
  ],
  minimal: [
    { path: "POM/Keywords/UI/", meta: "Generic (+ empty Pages/Modules shells)" },
    { path: "POM/Keywords/DB/" },
    { path: "POM/Locators/Shared/", meta: "DynamicLocators" },
    { path: "Libraries/ · Utilities/" },
    { path: "Resources/", meta: "Variables · Configurations · DataSources · Setup · Downloads · Uploads" },
    { path: "Tests/", meta: "Smoke.robot (starter)" },
    { path: "robot.toml · robot.args · easyrf.toml", files: true },
  ],
  api: [
    { path: "POM/Keywords/API/", meta: "Calls · Actions" },
    { path: "POM/Keywords/DB/" },
    { path: "Libraries/Keywords/", meta: "requests stack (8 files)" },
    { path: "Resources/", meta: "Variables · Configurations" },
    { path: "Tests/", meta: "ApiSmoke.robot" },
    { path: "robot.toml · robot.args · easyrf.toml", files: true },
  ],
  simple: [
    { path: "Tests/", meta: "Smoke.robot" },
    { path: "Resources/", meta: "keywords · variables" },
    { path: "Libraries/", meta: "helpers.py" },
    { path: "robot.toml · robot.args · easyrf.toml", files: true },
  ],
  data: [
    { path: "Tests/", meta: "LoginCases.robot (test template)" },
    { path: "Resources/", meta: "keywords" },
    { path: "Libraries/", meta: "validators.py" },
    { path: "robot.toml · robot.args · easyrf.toml", files: true },
  ],
};

function TemplateTree({ template }: { template: TemplateId }) {
  return (
    <div className="tpl-tree" dir="ltr">
      {TEMPLATE_TREES[template].map((n) => {
        const NodeIcon = n.files ? FileText : Folder;
        return (
        <div key={n.path} className="tpl-row">
          <span className="tpl-ico" aria-hidden="true"><NodeIcon size={13} /></span>
          <span className="tpl-path">{n.path}</span>
          {n.meta && <span className="tpl-meta">{n.meta}</span>}
        </div>
        );
      })}
    </div>
  );
}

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
  api: {
    full: "robotframework robotframework-requests robotframework-databaselibrary tabulate python-dateutil",
    minimal: "robotframework robotframework-requests tabulate python-dateutil",
  },
  simple: {
    full: "robotframework robotframework-requests tabulate python-dateutil",
    minimal: "robotframework",
  },
  data: {
    full: "robotframework tabulate python-dateutil",
    minimal: "robotframework",
  },
};

function slugify(name: string) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function readmeFor(name: string, description: string, author: string, template: TemplateId) {
  const desc = description.trim() || "Robot Framework automation project scaffolded with EasyRF.";
  const pomLayout = `- \`POM/Keywords/UI/{Generic,Pages,Modules}\` — single-action page keywords composed into modules
- \`POM/Keywords/API/{Calls,Actions}\` — single API calls composed into actions
- \`POM/Keywords/DB\` — database commands and composed actions
- \`Libraries/\` — reusable Python keywords and utilities
- \`Resources/\` — variables, endpoints, configurations, data sources
- \`Tests/\` — \`.robot\` suites (start here)
- \`Results/\` — generated reports (git-ignored)`;
  const flatLayout = `- \`Tests/\` — \`.robot\` suites (start here)
- \`Resources/\` — shared keywords and variables, imported directly by suites
- \`Libraries/\` — reusable Python keywords
- \`Results/\` — generated reports (git-ignored)`;
  const layout = template === "simple" || template === "data" ? flatLayout : pomLayout;
  return `# ${name.trim() || "my-automation"}

${desc}

## Layout

${layout}

## Run

\`\`\`sh
./run_tests_local.sh --install-dependencies   # first run: venv + deps
./run_tests_local.sh Tests
\`\`\`

Template: ${template}${author.trim() ? `\n\nAuthor: ${author.trim()}` : ""}
`;
}

export function AiProviderSelect({ value, onChange }: { value: AiProvider; onChange: (p: AiProvider) => void }) {
  const { t } = useT();
  return (
    <select value={value} onChange={(e) => setValue(e.target.value as AiProvider)}>
      <option value="ollama">Ollama (local)</option>
      <option value="openai">OpenAI</option>
      <option value="anthropic">Anthropic</option>
      <option value="custom">{t("settings.customProvider")}</option>
    </select>
  );
  function setValue(_v: AiProvider) {
    onChange(_v);
  }
}

export default function ProjectWizard({ onClose, onCreated, initialTemplate }: { onClose: () => void; onCreated: (p: string) => void; initialTemplate?: TemplateId }) {
  const [name, setName] = useState("my-automation");
  const [description, setDescription] = useState("");
  const [author, setAuthor] = useState("");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [error, setError] = useState("");
  const [scaffoldDone, setScaffoldDone] = useState(false);
  const [template, setTemplate] = useState<TemplateId>(initialTemplate ?? "browser");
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
  const setupLogRef = useRef<HTMLPreElement | null>(null);

  // Keep the progress log pinned to the latest line while work runs.
  useEffect(() => {
    const el = setupLogRef.current;
    if (el && busy) el.scrollTop = el.scrollHeight;
  }, [setupLog, busy]);

  const mainLib = MAIN_LIBS[template];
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

  const cardMeta: Record<TemplateId, { icon: LucideIcon; title: string; desc: string; tags: string[] }> = Object.fromEntries(
    TEMPLATE_ORDER.map((id) => [
      id,
      {
        icon: TEMPLATE_ICONS[id],
        title: t(TEMPLATE_TITLE_KEYS[id]),
        desc: t(TEMPLATE_DESC_KEYS[id]),
        tags: TEMPLATE_TAG_KEYS[id].map((k) => t(k)),
      },
    ])
  ) as Record<TemplateId, { icon: LucideIcon; title: string; desc: string; tags: string[] }>;
  const cardOrder: TemplateId[] = TEMPLATE_ORDER;
  const SummaryIcon = cardMeta[template].icon;

  function readmeText() {
    return readmeFor(name, description, author || gitAuthor, template);
  }

  async function browse() {
    if (!("__TAURI_INTERNALS__" in window || "__TAURI__" in window)) {
      setError(t("wizard.noNativePicker"));
      return;
    }
    try {
      const dir = await open({ directory: true, multiple: false, title: t("wizard.pickLocationTitle") });
      if (typeof dir === "string" && dir) setLocation(dir);
    } catch (e: any) {
      setError(t("wizard.pickerFailed", { e: String(e?.message ?? e) }));
    }
  }

  async function firstWorking<T>(label: string, cands: string[], fn: (c: string) => Promise<T>): Promise<{ cand: string; value: T }> {
    let lastErr = "";
    for (const c of cands) {
      try {
        return { cand: c, value: await fn(c) };
      } catch (e: any) {
        lastErr = String(e);
        log(t("wizard.logRetry", { label, c }));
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
      setPhase(t("wizard.phaseScaffold"));
      const excludes = isFull ? [...new Set(excludedPrefixes)] : [];
      log(`scaffold [${template}] → ${dest}`);
      if (excludes.length) log(t("wizard.logExcluding", { l: excludes.join(", ") }));
      await api.scaffoldNewProject(dest, template === "browser" ? undefined : template, excludes);
      setScaffoldDone(true);

      try {
        await api.writeFile(`${dest}/README.md`, readmeText());
        log(t("wizard.logReadme"));
      } catch (e: any) {
        log(t("wizard.logReadmeSkip", { e: String(e) }));
      }

      const cands = pythonSel ? [pythonSel] : ["python3", "python", "py"];
      let interp = cands[0];
      let venvPy = "";
      const venvDir = venvName.trim() || ".venv";
      if (envMode === "venv" && mkVenv) {
        setPhase(t("wizard.phaseVenv", { d: venvDir }));
        log(t("wizard.logVenv", { d: venvDir, c: cands.join(" → ") }));
        const r = await firstWorking(`create ${venvDir}`, cands, (c) => api.createVenv(dest, c, envMode === "venv" ? venvDir : undefined));
        venvPy = r.value;
        interp = venvPy;
        log(t("wizard.logVenvReady", { p: venvPy }));
      } else if (envMode === "system") {
        log(t("wizard.logSystem", { i: interp }));
      }

      if (installDeps) {
        const list = pkgs.split(/\s+/).filter(Boolean);
        if (list.length) {
          setPhase(t("wizard.phaseDeps"));
          log(t("wizard.logPip", { l: list.join(" ") }));
          log(tail(await api.pipInstall(interp, list)));
        }
      }
      if (mainLib === "browser" && initBrowser) {
        setPhase(t("wizard.phaseBrowsers"));
        log(t("wizard.logRf"));
        try {
          log(tail(await api.rfbrowserInit(interp)));
        } catch (e: any) {
          log(t("wizard.logRfFail", { e: String(e) }));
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
        log(t("wizard.logTomlFail", { e: String(e) }));
      }
      if (gitInit) {
        setPhase(t("wizard.phaseGit"));
        log("git init + initial commit…");
        try {
          const who = author.trim() || gitAuthor.trim();
          log(tail(await api.gitInit(dest, gitRemote.trim() || undefined, who || undefined, gitEmail.trim() || undefined, gitBranch.trim() || undefined)));
        } catch (e: any) {
          log(t("wizard.logGitFail", { e: String(e) }));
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

        <div className="stepper" role="tablist" aria-label={t("wizard.stepsLabel")}>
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
                  title={reachable ? t("tip.wizardStep", { s: i + 1, l: label }) : t("tip.wizardLocked")}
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
          <div className={`wizard-main${busy ? " is-busy" : ""}`}>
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
                    {cardOrder.map((id) => {
                      const meta = cardMeta[id];
                      return (
                        <button key={id} className={`lib-card${template === id ? " active" : ""}`} onClick={() => setTemplate(id)}>
                          <b><meta.icon size={14} /> {meta.title}</b>
                          <div className="muted">{meta.desc}</div>
                          <div className="lib-tags">{meta.tags.map((g) => <span key={g} className="pill">{g}</span>)}</div>
                        </button>
                      );
                    })}
                  </div>
                  {isFull && (
                    <>
                      <div className="opt-head"><b>{t("wizard.excludeTitle")}</b> <span className="muted">{t("wizard.excludeNote")}</span></div>
                      <div className="opt-cards">
                      {[
                        { id: "ui", label: t("wizard.sampleUI"), desc: t("wizard.sampleUIDesc"), templates: ["browser", "selenium"] as TemplateId[] },
                        { id: "api", label: t("wizard.sampleAPI"), desc: t("wizard.sampleAPIDesc"), templates: ["browser", "selenium", "api"] as TemplateId[] },
                        { id: "tests", label: t("wizard.sampleTests"), desc: template === "data" ? t("wizard.sampleTestsDataDesc") : template === "simple" ? t("wizard.sampleTestsSimpleDesc") : t("wizard.sampleTestsDesc"), templates: ["browser", "selenium", "api", "simple", "data"] as TemplateId[] },
                      ].filter((g) => g.templates.includes(template)).map((g) => {
                        const excluded = EXCLUDE_GROUPS.filter((x) => x.id === g.id).every((x) => x.prefixes.every((p) => excludedGroups.includes(p)));
                        return (
                          <label key={g.id} className={`opt-card${excluded ? " off" : ""}`}>
                            <input type="checkbox" checked={!excluded} onChange={(e) => {
                              const prefixes = EXCLUDE_GROUPS.filter((x) => x.id === g.id).flatMap((x) => x.prefixes);
                              setExcludedGroups((prev) => e.target.checked
                                ? prev.filter((p) => !prefixes.includes(p))
                                : [...new Set([...prev, ...prefixes])]);
                            }} />
                            <span className="opt-title">{g.label}</span>
                            <span className="opt-desc">{g.desc}</span>
                          </label>
                        );
                      })}
                      </div>
                      <div className="muted" style={{ marginTop: 4 }}>{t("wizard.excludeSkipped")}</div>
                    </>
                  )}
                  {!isFull && <div className="muted">{t("wizard.minimalOnly")}</div>}
                  <details className="tpl-details">
                    <summary>{t("wizard.templateContents")}</summary>
                    <TemplateTree template={template} />
                  </details>
                </div>
              )}

              {step === 2 && (
                <div className="form-section"><h4>{t("wizard.python")}</h4>
                  <div className="row">
                    <label style={{ fontSize: 12 }}>{t("wizard.interp")}</label>
                    <select value={pythonSel} onChange={(e) => setPythonSel(e.target.value)} style={{ flex: 1, minWidth: 0 }} title={t("tip.wizardInterp")}>
                      <option value="">{t("wizard.auto")}</option>
                      {pyGroups.pyenv.length > 0 && (
                        <optgroup label={t("wizard.grpPyenv")}>
                          {pyGroups.pyenv.map((p) => <option key={p.path} value={p.path}>{p.version} — {p.path}</option>)}
                        </optgroup>
                      )}
                      <optgroup label={t("wizard.grpSystem")}>
                        {pyGroups.system.length ? pyGroups.system.map((p) => <option key={p.path} value={p.path}>{p.version} — {p.path}</option>) : <option value="" disabled>{t("wizard.noPython")}</option>}
                      </optgroup>
                      {pyGroups.venv.length > 0 && (
                        <optgroup label={t("wizard.grpVenvs")}>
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
                    <select value={preset} onChange={(e) => { const v = e.target.value as typeof preset; setPreset(v); if (v !== "custom") setPkgs(PRESETS[template][v]); }} title={t("tip.wizardPkgs")}>
                      <option value="full">{t("wizard.full")}</option>
                      <option value="minimal">{t("wizard.minimal")}</option>
                      <option value="custom">{t("wizard.custom")}</option>
                    </select>
                  </div>
                  {(preset === "custom" || installDeps) && (
                    <>
                      <div className="muted pkgs-hint">{t("wizard.pkgsHint", { n: pkgs.split(/\s+/).filter(Boolean).length })}</div>
                      <textarea value={pkgs.split(/\s+/).filter(Boolean).join("\n")} dir="ltr"
                        rows={Math.min(10, Math.max(4, pkgs.split(/\s+/).filter(Boolean).length + 1))}
                        onChange={(e) => { setPkgs(e.target.value.split(/\s+/).filter(Boolean).join(" ")); setPreset("custom"); }}
                        title={t("tip.wizardPipPkgs")} className="pkgs-area" />
                    </>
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

          <div className={`wizard-side${busy ? " is-busy" : ""}`}>
            <div className="summary-card">
              <div><span className="k">{t("wizard.s2")}</span><br /><span className="v"><SummaryIcon size={13} /> {cardMeta[template].title}</span></div>
              {excludedPrefixes.length > 0 && <div><span className="k">{t("wizard.sumExcluded")}</span><br /><span className="v">{excludedPrefixes.length} {t("wizard.sumPaths")}</span></div>}
              <div><span className="k">{t("wizard.s3")}</span><br /><span className="v">{envMode === "venv" ? `${venvName.trim() || ".venv"} (project)` : "system"}{pythonSel ? ` · ${pythonSel.split("/").slice(-1)}` : ""}</span></div>
              <div><span className="k">{t("wizard.sumPackages")}</span><br /><span className="v">{installDeps ? pkgs.split(/\s+/).filter(Boolean).length : 0} {t("wizard.sumToInstall")}</span></div>
              <div><span className="k">{t("wizard.sumExtras")}</span><br /><span className="v">{extrasLabel}</span></div>
              <div><span className="k">{t("wizard.sumDest")}</span><br /><span className="v">{dest || "—"}</span></div>
            </div>
          </div>
        </div>

        {!!setupLog.length && (
          <div className="setup-log-wrap">
            <div className="setup-log-head">
              {busy ? <span className="spinner" /> : null}
              <span>{busy ? (phase || t("wizard.working")) : t("wizard.logDone")}</span>
            </div>
            <pre className="log" ref={setupLogRef} style={{ maxHeight: 130, marginTop: 6 }}>{setupLog.join("\n")}</pre>
          </div>
        )}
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
          {busy ? (
            <span className="wizard-progress"><span className="spinner" />{phase || t("wizard.working")}</span>
          ) : (
            <>
              <span className="muted" style={{ marginInlineEnd: "auto" }}>{t("wizard.stepOf", { s: step + 1 })}</span>
              {step > 0 && <button onClick={() => goTo(step - 1)} disabled={busy}>{t("wizard.back")}</button>}
              {step < 5 && <button className="primary" onClick={next} disabled={!phaseValid(step) || busy}>{t("wizard.next")}</button>}
              {step === 5 && (
                <button className="primary" disabled={busy || !dest} onClick={create}>
                  {t("wizard.create")}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
