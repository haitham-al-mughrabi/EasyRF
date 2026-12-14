import { useEffect, useMemo, useState } from "react";
import { api, type VarDef } from "./api";
import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import { copyFallback } from "./dialog";
import { joinRoot } from "./paths";

type Kind = "all" | "scalar" | "list" | "dict" | "env";

function kindOf(name: string): Kind | "other" {
  if (name.startsWith("${")) return "scalar";
  if (name.startsWith("@{")) return "list";
  if (name.startsWith("&{")) return "dict";
  if (name.startsWith("%{")) return "env";
  return "other";
}

// Variables Explorer: every ${scalar}, @{list}, &{dict} and %{env}
// definition from the workspace index. Search, filter by kind, copy the
// reference token, jump to the definition line, or find usages.
export default function VarsPanel({ root, onJump, onUsages }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
  onUsages: (name: string) => void;
}) {
  const { t } = useT();
  const [vars, setVars] = useState<VarDef[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  const [copied, setCopied] = useState("");
  const [showSecrets, setShowSecrets] = useState(false);

  function isSecret(name: string): boolean {
    return /SECRET|PASSWORD|PASSWD|TOKEN|API[_-]?KEY|PRIVATE[_-]?KEY/i.test(name);
  }

  useEffect(() => {
    if (!root) return;
    setErr("");
    api.indexWorkspace(root).then((idx) => setVars(idx.variables)).catch((e) => setErr(String(e)));
  }, [root]);

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return vars
      .filter((v) => (kind === "all" || kindOf(v.name) === kind))
      .filter((v) => !f || `${v.name}\n${v.source}\n${v.value}`.toLowerCase().includes(f))
      .slice(0, 500);
  }, [vars, filter, kind]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { scalar: 0, list: 0, dict: 0, env: 0 };
    for (const v of vars) {
      const k = kindOf(v.name);
      if (k in c) c[k] += 1;
    }
    return c;
  }, [vars]);

  async function copy(name: string) {
    try {
      await navigator.clipboard.writeText(name);
    } catch {
      copyFallback(name);
    }
    setCopied(name);
    setTimeout(() => setCopied(""), 1200);
  }

  if (!root) return <div className="muted">{t("vars.openProject")}</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  const kinds: Kind[] = ["all", "scalar", "list", "dict", "env"];

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("vars.filterPh")} style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <select value={kind} onChange={(e) => setKind(e.target.value as Kind)} title={t("vars.kindHint")} style={{ fontSize: 12 }}>
          {kinds.map((k) => <option key={k} value={k}>{t(`vars.kind.${k}` as any)}</option>)}
        </select>
        <span className="muted" style={{ fontSize: 12 }}>
          {t("vars.summary", { n: vars.length, s: counts.scalar, l: counts.list, d: counts.dict })}
        </span>
        <span style={{ flex: 1 }} />
        <button onClick={() => setShowSecrets((s) => !s)} title={showSecrets ? "Hide secret values" : "Show secret values (masked by default)"}>
          {showSecrets ? "🙈" : "🔒"}
        </button>
        <button onClick={() => {
          if (root) api.indexWorkspace(root).then((idx) => setVars(idx.variables)).catch((e) => setErr(String(e)));
        }} title={t("common.refresh")}>{t("common.refresh")}</button>
      </div>
      <div className="panel-card vars-list">
      {!shown.length && <PanelEmpty id="vars" title={t("vars.empty")} />}
      {shown.slice(0, 200).map((v, i) => {
        const secret = isSecret(v.name);
        const display = !v.value ? "" : secret && !showSecrets ? "••••••••" : v.value.slice(0, 80);
        return (
        <div key={`${v.source}${v.line}${i}`} className="git-row">
          <span className="pill" dir="ltr" style={{ fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer" }}
            onClick={() => void copy(v.name)} title={t("vars.copyHint", { n: v.name })}>
            {kindOf(v.name) === "scalar" ? "＄" : kindOf(v.name) === "list" ? "☰" : kindOf(v.name) === "dict" ? "▦" : "٪"} {v.name}{secret ? " 🔒" : ""}
          </span>
          {v.value && (
            <span className="muted" dir="ltr" style={{ fontFamily: "var(--mono)", fontSize: 11, overflowWrap: "anywhere", flex: "0 1 auto", minWidth: 0, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
              title={secret && !showSecrets ? "Secret masked — click 🔒 to reveal" : v.value}>
              = {display}
            </span>
          )}
          <span style={{ flex: "1 0 auto", minWidth: 8 }} />
          <span className="git-path" dir="ltr" style={{ cursor: "pointer", flex: "0 1 auto", minWidth: 0 }}
            onClick={() => onJump(joinRoot(root, v.source), v.line)}
            title={t("vars.jumpHint", { n: v.source })}>
            {v.source}:{v.line}
          </span>
          <button onClick={() => void copy(v.name)} title={t("vars.copyHint", { n: v.name })}>
            {copied === v.name ? t("vars.copied") : "⧉"}
          </button>
          <button onClick={() => onUsages(v.name)} title={t("vars.usagesHint", { n: v.name })}>⌖</button>
        </div>
        );
      })}
      {shown.length > 200 && <div className="muted">{t("vars.andMore", { n: shown.length - 200 })}</div>}
      </div>
    </div>
  );
}
