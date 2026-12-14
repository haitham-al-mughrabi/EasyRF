import { useMemo, useState } from "react";
import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import { Puzzle } from "lucide-react";
import { confirmNative, copyFallback } from "./dialog";

type SnippetCat = "control" | "browser" | "generic" | "api" | "files" | "checks" | "vars" | "structure";

type Snippet = { id: string; cat: SnippetCat; titleKey: string; descKey: string; code: string; source?: string };

type CustomSnippet = { id: string; title: string; code: string; updated: number };

const CUSTOM_KEY = "easyrf.snippets.custom.v1";
const CUSTOM_CAP = 100;

function loadCustom(): CustomSnippet[] {
  try {
    const arr = JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? "[]");
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((s: any) => s && typeof s.title === "string" && typeof s.code === "string")
      .map((s: any) => ({
        id: String(s.id ?? Date.now()),
        title: String(s.title).slice(0, 80),
        code: String(s.code).slice(0, 8000),
        updated: Number(s.updated ?? Date.now()),
      }))
      .slice(0, CUSTOM_CAP);
  } catch {
    return [];
  }
}

// User snippets live alongside the built-ins: same search, same insert,
// same copy. Stored globally (not per project) like custom dictionary words.
type CardSnippet = { id: string; cat: SnippetCat | "mine"; title: string; desc?: string; code: string; mine?: boolean; source?: string };

const CATS: { id: SnippetCat; key: string }[] = [
  { id: "control", key: "snippets.catControl" },
  { id: "browser", key: "snippets.catBrowser" },
  { id: "generic", key: "snippets.catGeneric" },
  { id: "api", key: "snippets.catApi" },
  { id: "files", key: "snippets.catFiles" },
  { id: "checks", key: "snippets.catChecks" },
  { id: "vars", key: "snippets.catVars" },
  { id: "structure", key: "snippets.catStructure" },
];

// Snippets: one-click Robot Framework building blocks inserted at the end
// of the open file. `source` drives auto-import via the existing insert
// pipeline (Library name or Resource path); omit it for BuiltIn-only code.
const SNIPPETS: Snippet[] = [
  // ---- Control ----
  {
    id: "for",
    cat: "control",
    titleKey: "snippets.for",
    descKey: "snippets.forHint",
    code: "FOR    ${item}    IN    @{ITEMS}\n    Log    ${item}\nEND",
  },
  {
    id: "for-range",
    cat: "control",
    titleKey: "snippets.forRange",
    descKey: "snippets.forRangeHint",
    code: "FOR    ${i}    IN RANGE    5\n    Log    ${i}\nEND",
  },
  {
    id: "if",
    cat: "control",
    titleKey: "snippets.if",
    descKey: "snippets.ifHint",
    code: "IF    ${cond}\n    Log    yes\nELSE\n    Log    no\nEND",
  },
  {
    id: "elseif",
    cat: "control",
    titleKey: "snippets.elseIf",
    descKey: "snippets.elseIfHint",
    code: "IF    ${a}\n    Log    a\nELSE IF    ${b}\n    Log    b\nELSE\n    Log    other\nEND",
  },
  {
    id: "try",
    cat: "control",
    titleKey: "snippets.try",
    descKey: "snippets.tryHint",
    code: "TRY\n    Click Some Button\nEXCEPT    Element not found\n    Log    fallback\nFINALLY\n    Close App\nEND",
  },
  {
    id: "while",
    cat: "control",
    titleKey: "snippets.while",
    descKey: "snippets.whileHint",
    code: "WHILE    ${retries} < 5\n    ${ok}=    Try Action\n    IF    ${ok}    BREAK\n    ${retries}=    Evaluate    ${retries} + 1\nEND",
  },
  {
    id: "repeat",
    cat: "control",
    titleKey: "snippets.repeat",
    descKey: "snippets.repeatHint",
    code: "Repeat Keyword    3    Log    hi",
  },
  {
    id: "exitloop",
    cat: "control",
    titleKey: "snippets.exitLoop",
    descKey: "snippets.exitLoopHint",
    code: "Exit For Loop If    ${done}",
  },
  {
    id: "runif",
    cat: "control",
    titleKey: "snippets.runif",
    descKey: "snippets.runifHint",
    code: "Run Keyword If    ${DEBUG}    Log To Console    debug on\nRun Keyword Unless    ${READY}    Wait Until Ready",
  },
  {
    id: "group",
    cat: "control",
    titleKey: "snippets.group",
    descKey: "snippets.groupHint",
    code: "GROUP    Login flow\n    Fill Username    ${USER}\n    Fill Password    ${PASS}\n    Click Login Button\nEND",
  },
  {
    id: "return",
    cat: "control",
    titleKey: "snippets.return",
    descKey: "snippets.returnHint",
    code: "Get Dashboard Title\n    [Documentation]    Returns the visible dashboard heading.\n    [Arguments]    ${timeout}=    10s\n    ${title}=    Get Text    h1.dashboard\n    RETURN    ${title}",
  },
  {
    id: "varsyntax",
    cat: "control",
    titleKey: "snippets.varsyntax",
    descKey: "snippets.varsyntaxHint",
    code: "VAR    ${token}    ${EMPTY}\nVAR    @{ids}    1    2    3    scope=TEST\nVAR    &{user}    name=test    role=admin",
  },
  {
    id: "skipif",
    cat: "control",
    titleKey: "snippets.skipif",
    descKey: "snippets.skipifHint",
    code: "Smoke On Chromium Only\n    [Documentation]    Skipped on other browsers.\n    Skip If    '${BROWSER}' != 'chromium'    Needs Chromium\n    Login As User    ${USER}",
  },
  // ---- Browser (Playwright) ----
  {
    id: "browser-open",
    cat: "browser",
    titleKey: "snippets.browserOpen",
    descKey: "snippets.browserOpenHint",
    code: "New Browser    headless=${False}\nNew Context    viewport={'width': 1280, 'height': 800}\nNew Page    ${URL}",
    source: "Browser",
  },
  {
    id: "browser-goto",
    cat: "browser",
    titleKey: "snippets.browserGoto",
    descKey: "snippets.browserGotoHint",
    code: "Go To    ${URL}",
    source: "Browser",
  },
  {
    id: "browser-click",
    cat: "browser",
    titleKey: "snippets.browserClick",
    descKey: "snippets.browserClickHint",
    code: "Click    ${LOCATOR}",
    source: "Browser",
  },
  {
    id: "browser-fill",
    cat: "browser",
    titleKey: "snippets.browserFill",
    descKey: "snippets.browserFillHint",
    code: "Fill Text    ${LOCATOR}    ${TEXT}\nPress Keys    ${LOCATOR}    Enter",
    source: "Browser",
  },
  {
    id: "browser-wait",
    cat: "browser",
    titleKey: "snippets.browserWait",
    descKey: "snippets.browserWaitHint",
    code: "Wait For Elements State    ${LOCATOR}    visible    timeout=10s",
    source: "Browser",
  },
  {
    id: "browser-text",
    cat: "browser",
    titleKey: "snippets.browserText",
    descKey: "snippets.browserTextHint",
    code: "${text}=    Get Text    ${LOCATOR}\nShould Contain    ${text}    ${EXPECTED}",
    source: "Browser",
  },
  {
    id: "browser-shot",
    cat: "browser",
    titleKey: "snippets.browserShot",
    descKey: "snippets.browserShotHint",
    code: "Take Screenshot    fullPage=${True}",
    source: "Browser",
  },
  // ---- Generic UI layer ----
  {
    id: "g-click",
    cat: "generic",
    titleKey: "snippets.gClick",
    descKey: "snippets.gClickHint",
    code: "Generic Click Element    ${LOCATOR}",
    source: "POM/Keywords/UI/Generic/Clickables.resource",
  },
  {
    id: "g-fill",
    cat: "generic",
    titleKey: "snippets.gFill",
    descKey: "snippets.gFillHint",
    code: "Generic Fill Input Field Element    ${LOCATOR}    ${TEXT}",
    source: "POM/Keywords/UI/Generic/Fillers.resource",
  },
  {
    id: "g-hover",
    cat: "generic",
    titleKey: "snippets.gHover",
    descKey: "snippets.gHoverHint",
    code: "Generic Hover On Element    ${LOCATOR}",
    source: "POM/Keywords/UI/Generic/Clickables.resource",
  },
  {
    id: "g-check",
    cat: "generic",
    titleKey: "snippets.gCheck",
    descKey: "snippets.gCheckHint",
    code: "Generic Check Element    ${LOCATOR}",
    source: "POM/Keywords/UI/Generic/Togglers.resource",
  },
  {
    id: "g-upload",
    cat: "generic",
    titleKey: "snippets.gUpload",
    descKey: "snippets.gUploadHint",
    code: "Generic Upload File    ${LOCATOR}    ${FILE_PATH}",
    source: "POM/Keywords/UI/Generic/Uploaders.resource",
  },
  {
    id: "g-capture",
    cat: "generic",
    titleKey: "snippets.gCapture",
    descKey: "snippets.gCaptureHint",
    code: "${txt}=    Generic Capture Element Text    ${LOCATOR}",
    source: "POM/Keywords/UI/Generic/Captures.resource",
  },
  {
    id: "g-assert",
    cat: "generic",
    titleKey: "snippets.gAssert",
    descKey: "snippets.gAssertHint",
    code: "Assert Text    ${LOCATOR}    ${EXPECTED}",
    source: "POM/Keywords/UI/Generic/Assertors.resource",
  },
  {
    id: "g-date",
    cat: "generic",
    titleKey: "snippets.gDate",
    descKey: "snippets.gDateHint",
    code: "Generic Date Picker    ${DATE}",
    source: "POM/Keywords/UI/Generic/Pickers.resource",
  },
  // ---- API ----
  {
    id: "api",
    cat: "api",
    titleKey: "snippets.api",
    descKey: "snippets.apiHint",
    code: "Health Should Be OK\n    [Documentation]    Calls the health endpoint.\n    ${resp}=    GET    /health\n    Should Be Equal As Strings    ${resp.status}    200",
    source: "RequestsLibrary",
  },
  {
    id: "api-session",
    cat: "api",
    titleKey: "snippets.apiSession",
    descKey: "snippets.apiSessionHint",
    code: "Create Session    api    ${BASE_URL}",
    source: "RequestsLibrary",
  },
  {
    id: "api-get",
    cat: "api",
    titleKey: "snippets.apiGet",
    descKey: "snippets.apiGetHint",
    code: "${resp}=    GET On Session    api    /users\n    Should Be Equal As Strings    ${resp.status}    200",
    source: "RequestsLibrary",
  },
  {
    id: "api-post",
    cat: "api",
    titleKey: "snippets.apiPost",
    descKey: "snippets.apiPostHint",
    code: "&{payload}=    Create Dictionary    name=test\n${resp}=    POST On Session    api    /users    json=${payload}\n    Should Be Equal As Strings    ${resp.status}    201",
    source: "RequestsLibrary",
  },
  // ---- Files & OS ----
  {
    id: "file-exists",
    cat: "files",
    titleKey: "snippets.fileExists",
    descKey: "snippets.fileExistsHint",
    code: "File Should Exist    ${PATH}",
    source: "OperatingSystem",
  },
  {
    id: "file-create",
    cat: "files",
    titleKey: "snippets.fileCreate",
    descKey: "snippets.fileCreateHint",
    code: "Create File    ${PATH}    ${CONTENT}",
    source: "OperatingSystem",
  },
  {
    id: "file-list",
    cat: "files",
    titleKey: "snippets.fileList",
    descKey: "snippets.fileListHint",
    code: "@{files}=    List Directory    ${DIR}",
    source: "OperatingSystem",
  },
  {
    id: "file-env",
    cat: "files",
    titleKey: "snippets.fileEnv",
    descKey: "snippets.fileEnvHint",
    code: "${v}=    Get Environment Variable    NAME    default=${EMPTY}",
    source: "OperatingSystem",
  },
  // ---- Checks ----
  {
    id: "check-equal",
    cat: "checks",
    titleKey: "snippets.checkEqual",
    descKey: "snippets.checkEqualHint",
    code: "Should Be Equal    ${ACTUAL}    ${EXPECTED}",
  },
  {
    id: "check-contains",
    cat: "checks",
    titleKey: "snippets.checkContains",
    descKey: "snippets.checkContainsHint",
    code: "Should Contain    ${TEXT}    ${PART}",
  },
  {
    id: "check-len",
    cat: "checks",
    titleKey: "snippets.checkLen",
    descKey: "snippets.checkLenHint",
    code: "Length Should Be    ${ITEMS}    3",
  },
  {
    id: "check-true",
    cat: "checks",
    titleKey: "snippets.checkTrue",
    descKey: "snippets.checkTrueHint",
    code: "Should Be True    ${COND}",
  },
  // ---- Variables ----
  {
    id: "vars",
    cat: "vars",
    titleKey: "snippets.vars",
    descKey: "snippets.varsHint",
    code: "*** Variables ***\n${BASE_URL}      https://staging.example.com\n${USER}          test.user\n${PASS}          secret\n@{BROWSERS}     chromium",
  },
  {
    id: "vars-list",
    cat: "vars",
    titleKey: "snippets.varsList",
    descKey: "snippets.varsListHint",
    code: "@{items}=    Create List    a    b    c",
    source: "Collections",
  },
  {
    id: "vars-dict",
    cat: "vars",
    titleKey: "snippets.varsDict",
    descKey: "snippets.varsDictHint",
    code: "&{user}=    Create Dictionary    name=test    role=admin",
    source: "Collections",
  },
  {
    id: "vars-time",
    cat: "vars",
    titleKey: "snippets.varsTime",
    descKey: "snippets.varsTimeHint",
    code: "${now}=    Get Current Date",
    source: "DateTime",
  },
  {
    id: "vars-rand",
    cat: "vars",
    titleKey: "snippets.varsRand",
    descKey: "snippets.varsRandHint",
    code: "${r}=    Generate Random String    8",
    source: "String",
  },
  // ---- Structure ----
  {
    id: "bdd",
    cat: "structure",
    titleKey: "snippets.bdd",
    descKey: "snippets.bddHint",
    code: "Given User Is On Login Page\nWhen User Logs In With    ${USER}    ${PASS}\nThen Dashboard Should Be Visible",
  },
  {
    id: "test",
    cat: "structure",
    titleKey: "snippets.test",
    descKey: "snippets.testHint",
    code: "Smoke Login\n    [Documentation]    Happy-path login.\n    [Tags]    smoke\n    [Setup]    Open App\n    Login As User    ${USER}    ${PASS}\n    Dashboard Should Be Visible\n    [Teardown]    Close App",
  },
  {
    id: "keyword",
    cat: "structure",
    titleKey: "snippets.keyword",
    descKey: "snippets.keywordHint",
    code: "Login As User\n    [Documentation]    Logs in with the given credentials.\n    [Arguments]    ${user}    ${password}\n    Fill Username    ${user}\n    Fill Password    ${password}\n    Click Login Button",
  },
  {
    id: "setup",
    cat: "structure",
    titleKey: "snippets.setup",
    descKey: "snippets.setupHint",
    code: "*** Settings ***\nSuite Setup       Open App\nSuite Teardown    Close App\nTest Setup        Reset State\nTest Teardown     Capture Screenshot On Failure",
  },
  {
    id: "tags-block",
    cat: "structure",
    titleKey: "snippets.tagsBlock",
    descKey: "snippets.tagsBlockHint",
    code: "Tagged Smoke\n    [Documentation]    Tagged regression sample.\n    [Tags]    smoke    regression\n    Log    hello",
  },
  {
    id: "teardown-capture",
    cat: "structure",
    titleKey: "snippets.teardownCapture",
    descKey: "snippets.teardownCaptureHint",
    code: "Test Teardown     Run Keyword If Test Failed    Take Screenshot",
    source: "Browser",
  },
  {
    id: "wait",
    cat: "control",
    titleKey: "snippets.wait",
    descKey: "snippets.waitHint",
    code: "Wait Until Keyword Succeeds    30s    2s    Dashboard Should Be Visible\nGet Text    id=status    ==    Ready",
  },
];

/** One-click inserts straight from the Generic UI layer. `resource` is the
 *  auto-imported Resource path; `args` are placeholder values. */
const GENERIC_KW: { name: string; resource: string; args: string[] }[] = [
  { name: "Generic Click Element", resource: "POM/Keywords/UI/Generic/Clickables.resource", args: ["${LOCATOR}"] },
  { name: "Generic Hover On Element", resource: "POM/Keywords/UI/Generic/Clickables.resource", args: ["${LOCATOR}"] },
  { name: "Generic Click Element Using Javascript", resource: "POM/Keywords/UI/Generic/Clickables.resource", args: ["${LOCATOR}"] },
  { name: "Generic Fill Input Field Element", resource: "POM/Keywords/UI/Generic/Fillers.resource", args: ["${LOCATOR}", "${TEXT}"] },
  { name: "Generic Unfilled Input Field Element", resource: "POM/Keywords/UI/Generic/Fillers.resource", args: ["${LOCATOR}"] },
  { name: "Fill Input Field Using Javascript", resource: "POM/Keywords/UI/Generic/Fillers.resource", args: ["${LOCATOR}", "${TEXT}"] },
  { name: "Generic Check Element", resource: "POM/Keywords/UI/Generic/Togglers.resource", args: ["${LOCATOR}"] },
  { name: "Generic Uncheck Element", resource: "POM/Keywords/UI/Generic/Togglers.resource", args: ["${LOCATOR}"] },
  { name: "Toggle An Toggler", resource: "POM/Keywords/UI/Generic/Togglers.resource", args: ["${LOCATOR}"] },
  { name: "Generic Upload File", resource: "POM/Keywords/UI/Generic/Uploaders.resource", args: ["${LOCATOR}", "${FILE_PATH}"] },
  { name: "Generic Capture Element Text", resource: "POM/Keywords/UI/Generic/Captures.resource", args: ["${LOCATOR}"] },
  { name: "Generic Capture Element Attribute", resource: "POM/Keywords/UI/Generic/Captures.resource", args: ["${LOCATOR}", "href"] },
  { name: "Assert Text", resource: "POM/Keywords/UI/Generic/Assertors.resource", args: ["${LOCATOR}", "${EXPECTED}"] },
  { name: "Verify Expected Element State", resource: "POM/Keywords/UI/Generic/Assertors.resource", args: ["${LOCATOR}", "visible"] },
  { name: "Capture & Assert Text", resource: "POM/Keywords/UI/Generic/Assertors.resource", args: ["${LOCATOR}", "${EXPECTED}"] },
  { name: "Generic Date Picker", resource: "POM/Keywords/UI/Generic/Pickers.resource", args: ["${DATE}"] },
  { name: "Generic Menu Element Picker", resource: "POM/Keywords/UI/Generic/Clickables.resource", args: ["${MENU}", "${ITEM}"] },
  { name: "Generic XPath Creator By Element Text", resource: "POM/Keywords/UI/Generic/Getters.resource", args: ["${TEXT}"] },
  { name: "Add Image Source To Logs", resource: "POM/Keywords/UI/Generic/Reporting.resource", args: ["${IMAGE_PATH}"] },
  { name: "Generic Custom Automation Alertion", resource: "POM/Keywords/UI/Generic/Alertion.resource", args: ["${MESSAGE}"] },
];

function importLabel(source?: string): string | null {
  if (!source) return null;
  if (!source.includes("/") && !source.includes(".")) return `Library    ${source}`;
  const low = source.toLowerCase();
  if (low.endsWith(".resource") || low.endsWith(".robot")) return `Resource    ${source.split("/").slice(-1)[0]}`;
  return `Library    ${source.split("/").slice(-1)[0]}`;
}

export default function SnippetsPanel({ onInsert }: { onInsert: (text: string, source?: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [cat, setCat] = useState<SnippetCat | "all" | "mine">("all");
  const [copied, setCopied] = useState("");
  const [custom, setCustom] = useState<CustomSnippet[]>(loadCustom);
  const [form, setForm] = useState<{ id: string; title: string; code: string } | null>(null);
  const [genericFilter, setGenericFilter] = useState("");

  function saveCustom(next: CustomSnippet[]) {
    setCustom(next);
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(next.slice(0, CUSTOM_CAP)));
    } catch { /* ignore */ }
  }

  function persistForm() {
    if (!form || !form.title.trim() || !form.code.trim()) return;
    const entry: CustomSnippet = {
      id: form.id || `${Date.now()}`,
      title: form.title.trim().slice(0, 80),
      code: form.code.replace(/\r\n/g, "\n").slice(0, 8000),
      updated: Date.now(),
    };
    if (form.id && custom.some((c) => c.id === form.id)) {
      saveCustom(custom.map((c) => (c.id === form.id ? entry : c)));
    } else {
      saveCustom([entry, ...custom]);
    }
    setForm(null);
  }

  const shown: CardSnippet[] = useMemo(() => {
    const f = filter.trim().toLowerCase();
    const builtin: CardSnippet[] = SNIPPETS.map((s) => ({
      id: s.id, cat: s.cat, title: t(s.titleKey as any) as string, desc: t(s.descKey as any) as string, code: s.code, source: s.source,
    }));
    const mine: CardSnippet[] = custom.map((c) => ({ id: `custom-${c.id}`, cat: "mine" as const, title: c.title, code: c.code, mine: true }));
    let all = [...mine, ...builtin];
    if (cat === "mine") all = all.filter((s) => s.mine);
    else if (cat !== "all") all = all.filter((s) => s.cat === cat);
    if (!f) return all;
    return all.filter((s) => `${s.title}\n${s.code}\n${s.desc ?? ""}`.toLowerCase().includes(f));
  }, [filter, t, custom, cat]);

  const shownGeneric = useMemo(() => {
    const f = genericFilter.trim().toLowerCase();
    if (!f) return GENERIC_KW;
    return GENERIC_KW.filter((g) => `${g.name}\n${g.resource}`.toLowerCase().includes(f));
  }, [genericFilter]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of SNIPPETS) m.set(s.cat, (m.get(s.cat) ?? 0) + 1);
    return m;
  }, []);

  async function copy(code: string, id: string) {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      copyFallback(code);
    }
    setCopied(id);
    setTimeout(() => setCopied(""), 1500);
  }

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("snippets.filterPh")} style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <select value={cat} onChange={(e) => setCat(e.target.value as any)} title={t("snippets.catHint")}>
          <option value="all">{t("snippets.catAll")} ({SNIPPETS.length + custom.length})</option>
          <option value="mine">★ {t("snippets.customBadge")} ({custom.length})</option>
          {CATS.map((c) => (
            <option key={c.id} value={c.id}>{t(c.key as any)} ({counts.get(c.id) ?? 0})</option>
          ))}
        </select>
        <button onClick={() => setForm({ id: "", title: "", code: "" })}>+ {t("snippets.customNew")}</button>
        <span className="muted" style={{ fontSize: 12 }}>{t("snippets.hint")}</span>
      </div>
      <div className="row wrap" style={{ marginBottom: 8 }}>
        <button className={cat === "all" ? "active" : ""} onClick={() => setCat("all")}>{t("snippets.catAll")}</button>
        {CATS.map((c) => (
          <button key={c.id} className={cat === c.id ? "active" : ""} onClick={() => setCat(cat === c.id ? "all" : c.id)} title={t(c.key as any)}>
            {t(c.key as any)}
          </button>
        ))}
      </div>
      {form && (
        <div className="panel-card">
          <div className="row wrap">
            <label style={{ flex: "1 1 200px", fontSize: 12 }}>{t("snippets.customTitle")}
              <input value={form.title} autoFocus onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={t("snippets.customTitlePh")} dir="auto" style={{ width: "100%", marginTop: 2 }} />
            </label>
          </div>
          <label style={{ display: "block", fontSize: 12, marginTop: 6 }}>{t("snippets.customCode")}
            <textarea value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder={t("snippets.customCodePh")} dir="ltr" rows={5}
              style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
          </label>
          <div className="row" style={{ marginTop: 8, justifyContent: "flex-end" }}>
            <button onClick={() => setForm(null)}>{t("common.cancel")}</button>
            <button className="primary" disabled={!form.title.trim() || !form.code.trim()} onClick={persistForm}>{t("common.save")}</button>
          </div>
        </div>
      )}
      <details className="panel-card" style={{ marginBottom: 10 }}>
        <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
          <Puzzle size={13} style={{ verticalAlign: "-2px" }} /> {t("snippets.genericTitle")} ({shownGeneric.length})
          <span className="muted" style={{ fontWeight: 400, marginInlineStart: 8 }}>{t("snippets.genericHint")}</span>
        </summary>
        <div className="row" style={{ marginTop: 8 }}>
          <input value={genericFilter} onChange={(e) => setGenericFilter(e.target.value)}
            placeholder={t("snippets.genericFilterPh")} style={{ flex: 1, minWidth: 140 }} />
        </div>
        {!shownGeneric.length && <PanelEmpty id="snippets" title={t("snippets.empty")} />}
        <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 8, maxHeight: 260, overflow: "auto" }}>
          {shownGeneric.map((g) => {
            const line = `${g.name}    ${g.args.join("    ")}`;
            return (
              <div key={g.name} className="row" style={{ alignItems: "center" }}>
                <code dir="ltr" className="muted" style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 11.5 }} title={`${line}\n${g.resource}`}>
                  {g.name}
                </code>
                <span className="pill" title={g.resource} style={{ fontSize: 10, maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {g.resource.split("/").slice(-1)[0]}
                </span>
                <button onClick={() => void copy(line, `generic-${g.name}`)} title={t("snippets.copyHint")}>
                  {copied === `generic-${g.name}` ? t("snippets.copied") : t("snippets.copy")}
                </button>
                <button className="primary" onClick={() => onInsert(line, g.resource)} title={t("snippets.insertHint")}>+ {t("snippets.insert")}</button>
              </div>
            );
          })}
        </div>
      </details>
      {!shown.length && <PanelEmpty id="snippets" title={t("snippets.empty")} />}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(180px, 100%), 1fr))", gap: 10, minWidth: 0 }}>
        {shown.map((s) => (
          <div key={s.id} className="panel-card" style={{ minWidth: 0, maxWidth: "100%" }}>
            <div className="row wrap" style={{ alignItems: "center" }}>
              <b dir="auto" style={{ minWidth: 0, overflowWrap: "anywhere" }}>{s.title}</b>
              {s.mine && <span className="pill" style={{ fontSize: 10 }}>{t("snippets.customBadge")}</span>}
              {!s.mine && <span className="pill" style={{ fontSize: 10 }}>{t(CATS.find((c) => c.id === s.cat)?.key as any)}</span>}
              <span style={{ flex: 1 }} />
              <button className="primary" onClick={() => onInsert(s.code, s.source)} title={t("snippets.insertHint")}>+ {t("snippets.insert")}</button>
              <button onClick={() => void copy(s.code, s.id)} title={t("snippets.copyHint")}>
                {copied === s.id ? t("snippets.copied") : t("snippets.copy")}
              </button>
              {s.mine && (
                <>
                  <button onClick={() => {
                    const c = custom.find((x) => `custom-${x.id}` === s.id);
                    if (c) setForm({ id: c.id, title: c.title, code: c.code });
                  }} title={t("snippets.customEditHint")}>✎</button>
                  <button onClick={() => {
                    const c = custom.find((x) => `custom-${x.id}` === s.id);
                    if (!c) return;
                    void confirmNative(t("snippets.customDelete", { n: c.title })).then((ok) => {
                      if (ok) saveCustom(custom.filter((x) => x.id !== c.id));
                    });
                  }} title={t("snippets.customDeleteHint")} style={{ color: "var(--red)" }}>✕</button>
                </>
              )}
            </div>
            {s.desc && <div className="muted" dir="auto" style={{ fontSize: 11, margin: "2px 0 6px" }}>{s.desc}</div>}
            {s.source && (
              <div className="muted" dir="ltr" style={{ fontSize: 10.5, fontFamily: "var(--mono)", marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={s.source}>
                ➕ {importLabel(s.source)}
              </div>
            )}
            <pre className="log" dir="ltr" style={{ maxHeight: 160, fontSize: 11.5, textAlign: "left" }}>{s.code}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}
