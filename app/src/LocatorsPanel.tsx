import { useEffect, useMemo, useState } from "react";
import { api, type VarDef } from "./api";
import type { Settings } from "./settings";
import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import { joinRoot } from "./paths";
import { Crosshair } from "lucide-react";
import { generateViaEasyAI, type LocatorFormat } from "./browserBridge";
import { copyFallback } from "./dialog";

// Locators repository: every variable defined under POM/Locators (or any
// *locator* file), with a strategy guess + basic health check. Insert into
// the editor, jump to definition, or copy for Browser keywords.
export default function LocatorsPanel({ root, onJump, onInsert, settings, sessionKey }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
  onInsert: (text: string) => void;
  settings?: Settings;
  sessionKey?: string;
}) {
  const { t } = useT();
  const [vars, setVars] = useState<VarDef[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [onlyBad, setOnlyBad] = useState(false);
  const [showAi, setShowAi] = useState(false);

  useEffect(() => {
    if (!root) return;
    setErr("");
    api.indexWorkspace(root)
      .then((idx) => setVars(idx.variables ?? []))
      .catch((e) => setErr(String(e)));
  }, [root]);

  function strategyOf(v: string): string {
    const s = v.trim().toLowerCase();
    if (s.startsWith("xpath=") || s.startsWith("//") || s.startsWith("(")) return "xpath";
    if (s.startsWith("css=") || s.startsWith(".") || s.startsWith("#")) return "css";
    if (s.startsWith("id=") || s.startsWith("name=")) return s.slice(0, s.indexOf("="));
    if (s.startsWith("text=") || s.startsWith("role=") || s.startsWith("test-id=") || s.startsWith("data-testid")) return "role/text";
    return "other";
  }
  function problemOf(v: string): string {
    const s = v.trim();
    if (!s) return "empty value";
    if (s.includes("  ")) return "double space — fragile";
    if (/^\/html\/body(\/\w+\[\d+\])+$/.test(s.toLowerCase())) return "absolute xpath — fragile";
    if (s.length > 220) return "very long — consider a shorter hook";
    return "";
  }

  const locs = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return vars
      .filter((v) => /locator/i.test(v.source))
      .map((v) => ({ ...v, strategy: strategyOf(v.value), problem: problemOf(v.value) }))
      .filter((v) => (!onlyBad || !!v.problem) && (!f || `${v.name} ${v.value} ${v.source}`.toLowerCase().includes(f)));
  }, [vars, filter, onlyBad]);
  const bad = useMemo(() => vars.filter((v) => /locator/i.test(v.source) && !!problemOf(v.value)).length, [vars]);

  if (!root) return <div className="muted">Open a project to browse locators.</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <Crosshair size={13} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter name / value / file…" style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <label className="muted" style={{ fontSize: 12 }}>
          <input type="checkbox" checked={onlyBad} onChange={(e) => setOnlyBad(e.target.checked)} /> fragile only{bad ? ` (${bad})` : ""}
        </label>
        <span style={{ flex: 1 }} />
        <button onClick={() => { if (root) api.indexWorkspace(root).then((idx) => setVars(idx.variables ?? [])).catch((e) => setErr(String(e))); }} title="Refresh">↻</button>
      </div>
      {settings && sessionKey !== undefined && (
        <div className="panel-card">
          <div className="row wrap" style={{ alignItems: "center" }}>
            <strong style={{ fontSize: 12 }}>✨ {t("locAi.title" as any)}</strong>
            <span style={{ flex: 1 }} />
            <button onClick={() => setShowAi((s) => !s)} title={t("locAi.titleHint" as any)}>
              {showAi ? t("ai.hide" as any) : t("ai.show" as any)}
            </button>
          </div>
          {showAi && <AiLocatorBox settings={settings} sessionKey={sessionKey} onInsert={onInsert} />}
        </div>
      )}
      {!locs.length && <PanelEmpty id="locators" title="No locators match." hint={<span>Variables under <span dir="ltr">POM/Locators</span> appear here automatically.</span>} />}
      {locs.slice(0, 300).map((v, i) => (
        <div key={`${v.source}${v.name}${i}`} className={`panel-card${v.problem ? " loc-card-fragile" : ""}`}>
          <div className="row wrap" style={{ alignItems: "center" }}>
            <b dir="auto" style={{ fontSize: 12, overflowWrap: "anywhere", minWidth: 0, flex: "1 1 auto" }}>{v.name}</b>
            <span className="pill" title="Guessed strategy">{v.strategy}</span>
            {v.problem && <span className="pill" style={{ background: "var(--yellow-soft)", color: "var(--yellow)" }} title={v.problem}>⚠ fragile</span>}
            <span style={{ flex: "1 0 auto", minWidth: 8 }} />
            <button onClick={() => onInsert(v.name)} title="Insert variable into editor">+ Insert</button>
            <button onClick={() => onJump(joinRoot(root, v.source), v.line)} title={`${v.source}:${v.line}`}>⌖</button>
          </div>
          <div className="src" dir="ltr" title={v.value || "(empty)"} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {v.value || "(empty)"}
          </div>
          <div className="muted" dir="ltr" style={{ fontSize: 11 }}>{v.source}:{v.line}</div>
        </div>
      ))}
    </div>
  );
}

type BridgeTab = { tab_id?: number | null; url: string; title: string };
type BridgeClient = { id: string; browser: string; tabs: BridgeTab[]; active_tab?: number | null };

/** Describe-an-element → resilient locator, powered by the workspace AI settings. */
function AiLocatorBox({ settings, sessionKey, onInsert }: {
  settings: Settings; sessionKey: string; onInsert: (text: string) => void;
}) {
  const { t } = useT();
  const [desc, setDesc] = useState("");
  const [format, setFormat] = useState<LocatorFormat>("xpath");
  const [scope, setScope] = useState("body");
  const [clients, setClients] = useState<BridgeClient[]>([]);
  const [clientId, setClientId] = useState("");
  const [tabId, setTabId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const [gen, setGen] = useState<{ locator: string; format: LocatorFormat; reason: string; matchCount: number } | null>(null);

  async function refreshBridge() {
    setErr("");
    try {
      const st = await api.bridgeStatus();
      const list = (st?.clients ?? []) as BridgeClient[];
      setClients(list);
      if (!list.some((c) => c.id === clientId)) {
        const first = list[0];
        setClientId(first?.id ?? "");
        const tabs = first?.tabs ?? [];
        const active = tabs.find((x) => x.tab_id === (first as any)?.active_tab) ?? tabs[0];
        setTabId(active?.tab_id ?? null);
      }
    } catch (e: any) {
      setErr(String(e?.message ?? e));
    }
  }

  useEffect(() => { void refreshBridge(); }, []);

  const tabs = (clients.find((c) => c.id === clientId)?.tabs ?? []) as BridgeTab[];

  async function generate() {
    const d = desc.trim();
    if (!d) { setErr(t("locAi.needDesc" as any)); return; }
    if (!clientId || tabId == null) { setErr(t("locAi.needBridge" as any)); return; }
    if (!settings || !sessionKey) { setErr(t("locAi.needBridge" as any)); return; }
    setBusy(true);
    setErr("");
    setGen(null);
    setStep("");
    try {
      const r = await generateViaEasyAI({
        settings, sessionKey, clientId, tabId,
        description: d, scope: scope.trim() || "body", eventType: null, format,
        onStep: (m) => setStep(m),
      });
      setGen(r);
      setStep("");
    } catch (e: any) {
      setErr(String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  function copy() {
    if (!gen) return;
    try {
      void navigator.clipboard.writeText(gen.locator).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }).catch(() => { copyFallback(gen.locator); setCopied(true); setTimeout(() => setCopied(false), 1200); });
    } catch {
      copyFallback(gen.locator);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
      <input
        value={desc}
        onChange={(e) => setDesc(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !busy) void generate(); }}
        placeholder={t("locAi.descPh" as any)}
        style={{ width: "100%" }}
        dir="auto"
      />
      <div className="row">
        <select value={format} onChange={(e) => setFormat(e.target.value as LocatorFormat)} title="Locator format">
          <option value="xpath">xpath</option>
          <option value="css">css</option>
        </select>
        <input value={scope} onChange={(e) => setScope(e.target.value)} placeholder={t("locAi.scopePh" as any)} style={{ flex: 1, minWidth: 60 }} dir="ltr" />
      </div>
      <div className="row">
        <select value={clientId} onChange={(e) => { setClientId(e.target.value); setTabId(null); }} style={{ flex: 1, minWidth: 0 }} title="Browser">
          {!clients.length && <option value="">—</option>}
          {clients.map((c) => <option key={c.id} value={c.id}>{c.browser || c.id.slice(0, 8)}</option>)}
        </select>
        <select
          value={tabId ?? ""}
          onChange={(e) => setTabId(e.target.value === "" ? null : Number(e.target.value))}
          style={{ flex: 2, minWidth: 0 }}
          title="Tab"
        >
          {!tabs.length && <option value="">{t("locAi.noTabs" as any)}</option>}
          {tabs.map((x, i) => (
            <option key={`${x.tab_id}-${i}`} value={x.tab_id ?? ""}>
              {(x.title || x.url || `tab ${i + 1}`).slice(0, 40)}
            </option>
          ))}
        </select>
        <button onClick={() => void refreshBridge()} title="Refresh">↻</button>
      </div>
      <div className="row">
        <button className="primary" onClick={() => void generate()} disabled={busy || !desc.trim()} title={t("locAi.generateHint" as any)}>
          {busy ? "…" : t("locAi.generate" as any)}
        </button>
        <span style={{ flex: 1 }} />
      </div>
      {(step || err) && <div className="muted" style={{ fontSize: 11 }}>{err ? <span style={{ color: "var(--red)" }}>{err}</span> : step}</div>}
      {gen && (
        <div className={`ai-fail-row${gen.matchCount === 1 ? " ok" : ""}`}>
          <b dir="ltr" style={{ overflowWrap: "anywhere" }}>{gen.locator}</b>
          <span className="muted">
            {gen.matchCount === 1 ? t("locAi.unique" as any) : t("locAi.matches" as any, { n: gen.matchCount })}
            {gen.reason ? ` · ${gen.reason.slice(0, 120)}` : ""}
          </span>
          <div className="row" style={{ marginTop: 4 }}>
            <button onClick={() => onInsert(gen.locator)} title="Insert into editor">+ Insert</button>
            <button onClick={copy} title="Copy">{copied ? t("locAi.copied" as any) : t("locAi.copy" as any)}</button>
          </div>
        </div>
      )}
    </div>
  );
}
