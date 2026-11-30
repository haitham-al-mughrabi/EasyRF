import { useMemo, useState } from "react";
import { useT } from "./i18n";
import { confirmNative, copyFallback } from "./dialog";

type Snippet = { id: string; titleKey: string; descKey: string; code: string };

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
type CardSnippet = { id: string; title: string; desc?: string; code: string; mine?: boolean };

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
  const [custom, setCustom] = useState<CustomSnippet[]>(loadCustom);
  const [form, setForm] = useState<{ id: string; title: string; code: string } | null>(null);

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
      id: s.id, title: t(s.titleKey as any) as string, desc: t(s.descKey as any) as string, code: s.code,
    }));
    const mine: CardSnippet[] = custom.map((c) => ({ id: `custom-${c.id}`, title: c.title, code: c.code, mine: true }));
    const all = [...mine, ...builtin];
    if (!f) return all;
    return all.filter((s) => `${s.title}\n${s.code}`.toLowerCase().includes(f));
  }, [filter, t, custom]);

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
          placeholder={t("snippets.filterPh")} style={{ width: 180 }} />
        <button onClick={() => setForm({ id: "", title: "", code: "" })}>+ {t("snippets.customNew")}</button>
        <span className="muted" style={{ fontSize: 12 }}>{t("snippets.hint")}</span>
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
      {!shown.length && <div className="muted">{t("snippets.empty")}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 10 }}>
        {shown.map((s) => (
          <div key={s.id} className="panel-card">
            <div className="row" style={{ alignItems: "center" }}>
              <b dir="auto">{s.title}</b>
              {s.mine && <span className="pill" style={{ fontSize: 10 }}>{t("snippets.customBadge")}</span>}
              <span style={{ flex: 1 }} />
              <button className="primary" onClick={() => onInsert(s.code)} title={t("snippets.insertHint")}>+ {t("snippets.insert")}</button>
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
            <pre className="log" dir="ltr" style={{ maxHeight: 160, fontSize: 11.5, textAlign: "left" }}>{s.code}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}
