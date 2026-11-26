import { useEffect, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";

export default function UsagesModal({ name, hits, onJump, onClose }: {
  name: string;
  hits: { file: string; line: number; preview: string }[];
  onJump: (absFile: string, line: number) => void;
  onClose: () => void;
}) {
  const { t } = useT();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ width: 640 }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 4px" }}>{t("usages.title", { n: name })} <span className="pill">{hits.length}</span></h3>
        <div className="muted" style={{ marginBottom: 8 }}>{t("usages.sub")}</div>
        <div style={{ maxHeight: 380, overflow: "auto" }}>
          {!hits.length && <div className="muted">{t("usages.empty")}</div>}
          {hits.map((h, i) => (
            <div key={`${h.file}${h.line}${i}`} className="kwrow" onClick={() => { onJump(h.file, h.line); onClose(); }} title={`${h.file}:${h.line}`}>
              <span style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{h.preview || "(empty line)"}</span>
              <div className="src">{h.file}:{h.line}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
          <button onClick={onClose}>{t("common.close")}</button>
        </div>
      </div>
    </div>
  );
}
