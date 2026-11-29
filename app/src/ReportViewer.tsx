import { useMemo } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";

// Renders a Robot Framework HTML report (log.html / report.html) inside the
// app. The file is loaded straight from disk via Tauri's asset protocol, so
// even multi-MB reports render without pulling their source into the editor.
export default function ReportViewer({ path, nonce }: { path: string; nonce: number }) {
  const src = useMemo(() => {
    try {
      const base = convertFileSrc(path);
      return `${base}${base.includes("?") ? "&" : "?"}v=${nonce}`;
    } catch {
      return "";
    }
  }, [path, nonce]);

  if (!src) {
    return (
      <div className="muted" style={{ padding: 16 }}>
        {path}
      </div>
    );
  }
  return (
    <iframe
      key={`${path}:${nonce}`}
      src={src}
      title={path}
      className="report-frame"
      // Reports are self-contained (inline JS/CSS). Scripts + popups cover
      // their UI; same-origin stays inside asset:// so it can't touch the app.
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
    />
  );
}
