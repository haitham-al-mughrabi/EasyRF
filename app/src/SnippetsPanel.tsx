import { useMemo, useState } from "react";
import { useT } from "./i18n";
import { copyFallback } from "./dialog";

type Snippet = { id: string; titleKey: string; descKey: string; code: string };

// Snippets: one-click Robot Framework building blocks inserted at the end
// of the open file (with auto-import via the existing insert pipeline).
const SNIPPETS: Snippet[] = [
  {
    id: "for",
    titleKey: "snippets.for",
    descKey: "snippets.forHint",
    code: "FOR    ${item}    IN    @{ITEMS}\n    Log    ${item}\nEND",
  },
  {
    id: "if",
    titleKey: "snippets.if",
    descKey: "snippets.ifHint",
    code: "IF    ${cond}\n    Log    yes\nELSE\n    Log    no\nEND",
  },
  {
    id: "try",
    titleKey: "snippets.try",
    descKey: "snippets.tryHint",
    code: "TRY\n    Click Some Button\nEXCEPT    Element not found\n    Log    fallback\nFINALLY\n    Close App\nEND",
  },
  {
    id: "while",
    titleKey: "snippets.while",
    descKey: "snippets.whileHint",
    code: "WHILE    ${retries} < 5\n    ${ok}=    Try Action\n    IF    ${ok}    BREAK\n    ${retries}=    Evaluate    ${retries} + 1\nEND",
  },
  {
    id: "bdd",
    titleKey: "snippets.bdd",
    descKey: "snippets.bddHint",
    code: "Given User Is On Login Page\nWhen User Logs In With    ${USER}    ${PASS}\nThen Dashboard Should Be Visible",
  },
  {
    id: "test",
    titleKey: "snippets.test",
    descKey: "snippets.testHint",
    code: "Smoke Login\n    [Documentation]    Happy-path login.\n    [Tags]    smoke\n    [Setup]    Open App\n    Login As User    ${USER}    ${PASS}\n    Dashboard Should Be Visible\n    [Teardown]    Close App",
  },
  {
    id: "keyword",
    titleKey: "snippets.keyword",
    descKey: "snippets.keywordHint",
    code: "Login As User\n    [Documentation]    Logs in with the given credentials.\n    [Arguments]    ${user}    ${password}\n    Fill Username    ${user}\n    Fill Password    ${password}\n    Click Login Button",
  },
  {
    id: "setup",
    titleKey: "snippets.setup",
    descKey: "snippets.setupHint",
    code: "*** Settings ***\nSuite Setup       Open App\nSuite Teardown    Close App\nTest Setup        Reset State\nTest Teardown     Capture Screenshot On Failure",
  },
  {
    id: "vars",
    titleKey: "snippets.vars",
    descKey: "snippets.varsHint",
    code: "*** Variables ***\n${BASE_URL}      https://staging.example.com\n${USER}          test.user\n${PASS}          secret\n@{BROWSERS}     chromium",
  },
  {
    id: "runif",
    titleKey: "snippets.runif",
    descKey: "snippets.runifHint",
    code: "Run Keyword If    ${DEBUG}    Log To Console    debug on\nRun Keyword Unless    ${READY}    Wait Until Ready",
  },
  {
    id: "wait",
    titleKey: "snippets.wait",
    descKey: "snippets.waitHint",
    code: "Wait Until Keyword Succeeds    30s    2s    Dashboard Should Be Visible\nGet Text    id=status    ==    Ready",
  },
  {
    id: "api",
    titleKey: "snippets.api",
    descKey: "snippets.apiHint",
    code: "Health Should Be OK\n    [Documentation]    Calls the health endpoint.\n    ${resp}=    GET    /health\n    Should Be Equal As Strings    ${resp.status}    200",
  },
  {
    id: "group",
    titleKey: "snippets.group",
    descKey: "snippets.groupHint",
    code: "GROUP    Login flow\n    Fill Username    ${USER}\n    Fill Password    ${PASS}\n    Click Login Button\nEND",
  },
  {
    id: "return",
    titleKey: "snippets.return",
    descKey: "snippets.returnHint",
    code: "Get Dashboard Title\n    [Documentation]    Returns the visible dashboard heading.\n    [Arguments]    ${timeout}=    10s\n    ${title}=    Get Text    h1.dashboard\n    RETURN    ${title}",
  },
  {
    id: "varsyntax",
    titleKey: "snippets.varsyntax",
    descKey: "snippets.varsyntaxHint",
    code: "VAR    ${token}    ${EMPTY}\nVAR    @{ids}    1    2    3    scope=TEST\nVAR    &{user}    name=test    role=admin",
  },
  {
    id: "skipif",
    titleKey: "snippets.skipif",
    descKey: "snippets.skipifHint",
    code: "Smoke On Chromium Only\n    [Documentation]    Skipped on other browsers.\n    Skip If    '${BROWSER}' != 'chromium'    Needs Chromium\n    Login As User    ${USER}    ${PASS}",
  },
];

export default function SnippetsPanel({ onInsert }: { onInsert: (text: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, setCopied] = useState("");

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return SNIPPETS;
    return SNIPPETS.filter((s) =>
      `${s.id}\n${s.code}`.toLowerCase().includes(f) ||
      (t(s.titleKey as any) as string).toLowerCase().includes(f),
    );
  }, [filter, t]);

  async function copy(s: Snippet) {
    try {
      await navigator.clipboard.writeText(s.code);
    } catch {
      copyFallback(s.code);
    }
    setCopied(s.id);
    setTimeout(() => setCopied(""), 1500);
  }

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("snippets.filterPh")} style={{ width: 180 }} />
        <span className="muted" style={{ fontSize: 12 }}>{t("snippets.hint")}</span>
      </div>
      {!shown.length && <div className="muted">{t("snippets.empty")}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 10 }}>
        {shown.map((s) => (
          <div key={s.id} className="panel-card">
            <div className="row" style={{ alignItems: "center" }}>
              <b dir="auto">{t(s.titleKey as any)}</b>
              <span style={{ flex: 1 }} />
              <button className="primary" onClick={() => onInsert(s.code)} title={t("snippets.insertHint")}>+ {t("snippets.insert")}</button>
              <button onClick={() => void copy(s)} title={t("snippets.copyHint")}>
                {copied === s.id ? t("snippets.copied") : t("snippets.copy")}
              </button>
            </div>
            <div className="muted" dir="auto" style={{ fontSize: 11, margin: "2px 0 6px" }}>{t(s.descKey as any)}</div>
            <pre className="log" dir="ltr" style={{ maxHeight: 160, fontSize: 11.5, textAlign: "left" }}>{s.code}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}
