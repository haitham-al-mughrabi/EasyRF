import { useMemo, useState } from "react";
import type { VarDef } from "./api";
import { useT } from "./i18n";

const ENUM_OPTIONS: Record<string, string[]> = {
  BROWSER: ["chrome", "firefox", "edge", "headlesschrome", "headlessfirefox"],
  BROWSER_CHANNEL: ["chromium", "chrome", "firefox", "webkit"],
  BROWSER_FAMILY: ["chromium", "firefox", "webkit"],
  DEVELOPMENT_ENVIRONMENT: ["local", "uat", "stage", "prod"],
  EXECUTION_ENV: ["local", "ci"],
  SELENIUM_TIMEOUT: ["5s", "10s", "20s", "30s"],
  SELENIUM_IMPLICIT_WAIT: ["0s", "5s", "10s"],
  SELENIUM_SPEED: ["0s", "0.2s", "0.5s"],
  LOG_LEVEL: ["TRACE", "DEBUG", "INFO", "WARN", "ERROR"],
};

const keyOf = (name: string) => name.replace(/^[$@&%]\{/, "").replace(/\}$/, "");
const normVal = (v: string) => v.replace(/^\$\{/, "").replace(/\}$/, "").trim().toLowerCase();
const isBoolVal = (v: string) => ["true", "false"].includes(normVal(v));

function categoryOf(source: string): string {
  const p = source.toLowerCase();
  if (p.includes("configurations/execution")) return "Browser & Execution";
  if (p.includes("endpoints/")) return "Endpoints";
  if (p.includes("constants/")) return "Constants";
  if (p.includes("locators/")) return "Locators";
  if (p.includes("filepaths/")) return "File Paths";
  if (p.includes("datasources/")) return "Test Data";
  if (p.includes("baselines/")) return "Baselines";
  if (p.includes("assertions/")) return "Assertions";
  if (p.includes("validations/")) return "Validations";
  if (p.includes("configurations/")) return "Configuration";
  return source.split("/").slice(-1)[0];
}

const CATEGORY_ORDER = [
  "Browser & Execution", "Endpoints", "Constants", "Locators", "File Paths",
  "Test Data", "Baselines", "Assertions", "Validations", "Configuration",
];

function optionsFor(v: VarDef): string[] | null {
  const key = keyOf(v.name);
  if (ENUM_OPTIONS[key]) return ENUM_OPTIONS[key];
  if (v.value && isBoolVal(v.value)) return ["True", "False"];
  return null;
}

export default function VariablePicker({ vars, onInsert, onSetDefault, targets, defaultTarget, onAdd }: {
  vars: VarDef[];
  onInsert: (name: string) => void;
  onSetDefault?: (key: string, value: string) => void;
  targets?: string[];
  defaultTarget?: string;
  onAdd?: (name: string, value: string, targetRel: string) => Promise<string | void> | string | void;
}) {
  const [filter, setFilter] = useState("");
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newValue, setNewValue] = useState("");
  const [newTarget, setNewTarget] = useState("");
  const [newNote, setNewNote] = useState("");
  const [adding, setAdding] = useState(false);
  const { t } = useT();

  async function submitNew() {
    let nm = newName.trim();
    if (!nm) {
      setNewNote(t("err.varNameRequired"));
      return;
    }
    if (!/^[$@&%]/.test(nm)) nm = `\${${nm}}`;
    if (!/^.+\}$/.test(nm)) nm = `${nm}}`;
    const tgt = newTarget || defaultTarget || (targets ?? [])[0] || "";
    if (!tgt) {
      setNewNote(t("err.varTargetRequired"));
      return;
    }
    setAdding(true);
    try {
      const msg = await onAdd?.(nm, newValue.trim(), tgt);
      setNewNote(typeof msg === "string" && msg ? msg : t("note.varAdded", { n: nm + (newValue.trim() ? ` = ${newValue.trim()}` : ""), t: tgt }));
      onInsert(nm);
      setNewName("");
      setNewValue("");
    } catch (e: any) {
      setNewNote(String(e));
    } finally {
      setAdding(false);
    }
  }

  const groups = useMemo(() => {
    const f = filter.toLowerCase();
    const list = (f ? vars.filter((v) => v.name.toLowerCase().includes(f) || (v.value || "").toLowerCase().includes(f)) : vars).slice(0, 400);
    const m = new Map<string, VarDef[]>();
    for (const v of list) {
      const g = categoryOf(v.source);
      if (!m.has(g)) m.set(g, []);
      m.get(g)!.push(v);
    }
    const ordered: [string, VarDef[]][] = CATEGORY_ORDER.filter((g) => m.has(g)).map((g) => [g, m.get(g)!]);
    const rest: [string, VarDef[]][] = [...m.entries()].filter(([g]) => !CATEGORY_ORDER.includes(g));
    return [...ordered, ...rest];
  }, [vars, filter]);

  return (
    <div>
      <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("varpicker.filter")} style={{ width: "100%", marginBottom: 6 }} />
      <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 4, flexWrap: "wrap" }}>
        <div className="muted" style={{ flex: 1 }}>{t("varpicker.hint", { n: vars.length })}</div>
        {onAdd && <button onClick={() => { setShowNew((s) => !s); setNewNote(""); }} title={t("tip.varCreate")}>{t("varpicker.new")}</button>}
      </div>
      {showNew && onAdd && (
        <div className="var-card" style={{ marginBottom: 8 }}>
          <div className="row">
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t("varpicker.namePh")}
              title={t("tip.varName")} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
            <input value={newValue} onChange={(e) => setNewValue(e.target.value)} placeholder={t("varpicker.newValuePh")}
              title={t("tip.varDefault")} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
          </div>
          <div className="row wrap" style={{ marginTop: 6 }}>
            <select value={newTarget || defaultTarget || (targets ?? [])[0] || ""} onChange={(e) => setNewTarget(e.target.value)} title={t("tip.varTarget")} style={{ flex: 1, fontSize: 12 }}>
              {[...new Set([...(defaultTarget ? [defaultTarget] : []), ...(targets ?? [])])].map((tg) => (
                <option key={tg} value={tg}>{tg}</option>
              ))}
            </select>
            <button className="primary" disabled={adding} onClick={submitNew}>{adding ? t("common.adding") : t("common.add")}</button>
          </div>
          {newNote && <div className="muted" style={{ marginTop: 4 }}>{newNote}</div>}
        </div>
      )}
      {groups.map(([g, list]) => (
        <details key={g} open={!!filter}>
          <summary className="tnode">{g} <span style={{ color: "var(--muted)" }}>({list.length})</span></summary>
          <div style={{ display: "grid", gap: 6, padding: "4px 0 8px 4px" }}>
            {list.map((v) => {
              const opts = optionsFor(v);
              const key = keyOf(v.name);
              const pick = picked[v.name];
              return (
                <div key={`${v.source}${v.name}`} className="var-card">
                  <div className="row">
                    <code className="var-name" onClick={() => onInsert(v.name)} title={t("tip.varInsert", { n: v.name })}>{v.name}</code>
                    {v.value && <span className="pill" title={t("tip.varDefaultValue")}>= {v.value}</span>}
                    <span style={{ flex: 1 }} />
                    <button title={t("tip.varInsert", { n: v.name })} onClick={() => onInsert(v.name)}>＋</button>
                    {opts && onSetDefault && (
                      <button
                        title={pick ? t("tip.varSaveDefault", { k: key, v: pick }) : t("tip.varPickSave")}
                        disabled={!pick}
                        onClick={() => pick && onSetDefault(key, pick)}
                      >
                        ⚙{pick ? ` ${pick}` : ""}
                      </button>
                    )}
                  </div>
                  <div className="src">{v.source}:{v.line}</div>
                  {opts && (
                    <div className="opt-row">
                      {opts.map((o) => (
                        <button
                          key={o}
                          className={`opt-chip${pick === o ? " sel" : ""}${!pick && v.value && normVal(v.value) === o.toLowerCase() ? " cur" : ""}`}
                          title={t("tip.varUse", { o }) + (!pick ? t("tip.varUsePick") : "")}
                          onClick={() => { setPicked((p) => ({ ...p, [v.name]: o })); onInsert(v.name); }}
                        >
                          {o}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </details>
      ))}
      {!groups.length && <div className="muted">{t("varpicker.empty")}</div>}
    </div>
  );
}
