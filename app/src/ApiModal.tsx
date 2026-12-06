import ApiClient from "./ApiClient";
import { useT } from "./i18n";
import { Globe, X } from "lucide-react";

// The API client as a popup instead of a bottom-dock tab. Opened from the
// top-header API button or the command palette. The wide dialog lets the
// request/response columns sit side by side (they stack in the narrow dock).
export default function ApiModal({ root, variables, onClose }: {
  root: string;
  variables: { name: string; value: string }[];
  onClose: () => void;
}) {
  const { t } = useT();

  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" style={{ maxWidth: 1060, width: "min(1100px, 96vw)", maxHeight: "90vh", overflow: "auto" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", margin: "0 0 8px" }}>
          <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: 7 }}><Globe size={16} /> {t("apiModal.title")}</h3>
          <span style={{ flex: 1 }} />
          <button onClick={onClose} title={t("common.close")}><X size={14} /></button>
        </div>
        <ApiClient root={root} variables={variables} />
      </div>
    </div>
  );
}
