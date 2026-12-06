import { useState } from "react";
import Runner from "./Runner";
import type { ProjectConfig } from "./api";
import type { Settings } from "./settings";
import { useT } from "./i18n";
import { Play, Timer } from "lucide-react";

// The Run dialog: full run configuration (suites, tests, tags, env,
// command preview, live log) as a popup instead of a bottom-dock tab.
// Opened from the top-header Run button or any run entry point
// (palette, shortcuts, rerun actions, profiles). Locked while a run is
// in flight so the log and Stop stay reachable.
export default function RunModal({ root, settings, config, runRequest, onConsumedRun, onFinished, onManage, onClose }: {
  root: string;
  settings: Settings;
  config: ProjectConfig | null;
  runRequest?: { suites: string[]; tests: string[]; vars: string[]; tagsInclude?: string[]; tagsExclude?: string[]; nonce: number } | null;
  onConsumedRun: () => void;
  onFinished?: (summary: { passed: number; failed: number; skipped: number } | null, nonce: number) => void;
  onManage: () => void;
  onClose: () => void;
}) {
  const { t } = useT();
  const [busy, setBusy] = useState(false);

  function tryClose() {
    if (!busy) onClose();
  }

  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) tryClose(); }}>
      <div className="modal" style={{ maxWidth: 880, width: "min(920px, 94vw)", maxHeight: "90vh", overflow: "auto" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", margin: "0 0 8px" }}>
          <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: 7 }}><Play size={16} /> {t("runModal.title")}</h3>
          <span style={{ flex: 1 }} />
          {busy && <span className="pill" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Timer size={12} /> {t("runner.running")}</span>}
          <button onClick={tryClose} disabled={busy} title={busy ? t("runModal.closeBusyHint") : t("common.close")}>✕</button>
        </div>
        {busy && <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>{t("runModal.runningNote")}</div>}
        <Runner root={root} settings={settings} config={config} onManage={onManage}
          runRequest={runRequest} onConsumedRun={onConsumedRun} onFinished={onFinished}
          onBusyChange={setBusy} />
      </div>
    </div>
  );
}
