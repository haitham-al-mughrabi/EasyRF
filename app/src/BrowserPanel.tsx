import { useMemo, useState } from "react";
import type { KwDef, VarDef } from "./api";
import VariablePicker from "./VariablePicker";
import { useT } from "./i18n";
import { Wrench } from "lucide-react";

export const GROUP_ORDER = ["UI · Generic", "UI · Pages", "UI · Modules", "API · Calls", "API · Actions", "DB", "Libraries", "Utilities", "Other"];

export function groupOf(source: string, docType?: string): string {
  const p = source.replace(/\\/g, "/");
  if (p.includes("UI/Generic")) return "UI · Generic";
  if (p.includes("UI/Pages")) return "UI · Pages";
  if (p.includes("UI/Modules")) return "UI · Modules";
  if (p.includes("API/Calls")) return "API · Calls";
  if (p.includes("API/Actions")) return "API · Actions";
  if (p.includes("Keywords/DB")) return "DB";
  if (p.includes("Libraries/") || docType === "Library-Keyword") return "Libraries";
  if (p.includes("Utilities/")) return "Utilities";
  return "Other";
}

/** Shared keyword/variable browser used by the Keyword and Test builders. */
export default function BrowserPanel({ kws, vars, hasIndex, onAddKeyword, onAddVar, onSetDefaultVar, varTargets, varDefaultTarget, onAddVariable, onReload }: {
  kws: KwDef[];
  vars: VarDef[];
  hasIndex: boolean;
  onAddKeyword: (kw: KwDef) => void;
  onAddVar: (name: string) => void;
  onSetDefaultVar?: (key: string, value: string) => void;
  varTargets: string[];
  varDefaultTarget: string;
  onAddVariable: (name: string, value: string, targetRel: string) => Promise<string | void> | string | void;
  onReload: () => void;
}) {
  const [tab, setTab] = useState<"kw" | "vars">("kw");
  const [filter, setFilter] = useState("");
  const { t } = useT();

  const kwGroups = useMemo(() => {
    const f = filter.toLowerCase();
    const list = (f ? kws.filter((k) => k.name.toLowerCase().includes(f)) : kws).slice(0, 400);
    const m = new Map<string, KwDef[]>();
    for (const k of list) {
      const g = groupOf(k.source, k.docType);
      if (!m.has(g)) m.set(g, []);
      m.get(g)!.push(k);
    }
    return [...GROUP_ORDER.filter((g) => m.has(g)).map((g) => [g, m.get(g)!] as const),
      ...[...m.entries()].filter(([g]) => !GROUP_ORDER.includes(g))];
  }, [kws, filter]);

  return (
    <>
      <div className="panel-card panel-toolbar">
      <div className="row wrap" style={{ width: "100%" }}>
        <button className={tab === "kw" ? "active" : ""} onClick={() => setTab("kw")}>{t("browser.kw")} ({kws.length})</button>
        <button className={tab === "vars" ? "active" : ""} onClick={() => setTab("vars")}>{t("browser.vars")} ({vars.length})</button>
        <button onClick={onReload} title={t("common.refresh")}>↻</button>
      </div>
      <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("browser.filter")} style={{ width: "100%" }} />
      </div>
      {!hasIndex && <div className="muted">{t("browser.noIndex")}</div>}
      <div className="panel-card browser-list" style={{ overflow: "auto", maxHeight: 380 }}>
        {tab === "kw" && kwGroups.map(([g, list]) => (
          <details key={g} open={!!filter}>
            <summary className="tnode">{g} ({list.length})</summary>
            {list.map((k) => (
              <div key={`${k.source}${k.name}`} className="kwrow" onClick={() => onAddKeyword(k)}
                title={`${k.source}:${k.line}${k.doc ? `\n\n${k.doc}` : ""} — click to add as step`}>
                <Wrench size={12} style={{ verticalAlign: "-2px" }} /> {k.name}
                <div className="src">{k.args.length ? `[${k.args.join(", ")}] · ` : ""}{k.source.split("/").slice(-1)[0]}:{k.line}</div>
              </div>
            ))}
          </details>
        ))}
        {tab === "vars" && (
          <VariablePicker vars={vars} onInsert={onAddVar} onSetDefault={onSetDefaultVar} targets={varTargets} defaultTarget={varDefaultTarget} onAdd={onAddVariable} />
        )}
      </div>
      <div className="muted" style={{ fontSize: 11 }}>{t("browser.stdlib")}</div>
    </>
  );
}
