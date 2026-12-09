import { useEffect, useMemo, useRef, useState } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { api } from "./api";
import { useT } from "./i18n";

// In-app PDF viewer: the system webview renders PDFs natively, so the file
// is loaded straight from disk via Tauri's asset protocol — multi-MB
// documents never pass through the text editor or IPC.
//
// NOTE: like ReportViewer this needs app.security.assetProtocol enabled in
// tauri.conf.json; a failed load surfaces an external-browser fallback
// instead of a silent blank page.
const LOAD_TIMEOUT_MS = 10000;

export default function PdfViewer({ path, nonce, onError }: { path: string; nonce: number; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | null>(null);

  const src = useMemo(() => {
    try {
      const base = convertFileSrc(path);
      return `${base}${base.includes("?") ? "&" : "?"}v=${nonce}#toolbar=1&navpanes=0`;
    } catch {
      return "";
    }
  }, [path, nonce]);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    if (!src) {
      setFailed(true);
      return;
    }
    // A failed asset-protocol load rarely fires onError on iframes, so treat
    // "no onLoad within N seconds" as a failed preview.
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFailed(true), LOAD_TIMEOUT_MS);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [src]);

  if (!src) {
    return (
      <div className="muted" style={{ padding: 16 }}>
        {path}
      </div>
    );
  }
  return (
    <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex" }}>
      <iframe
        key={`${path}:${nonce}`}
        src={src}
        title={path}
        className="report-frame"
        onLoad={() => {
          if (timer.current) window.clearTimeout(timer.current);
          setLoaded(true);
        }}
      />
      {failed && !loaded && (
        <div className="results-missing" style={{ position: "absolute", inset: 16, justifyContent: "center", alignItems: "flex-start" }}>
          <div><strong>⚠ {t("viewer.previewFailed")}</strong></div>
          <div className="muted">{t("viewer.previewFailedHint")}</div>
          <div className="src" dir="ltr">{path}</div>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="primary" onClick={() => { void api.openPath(path).catch((e: any) => onError?.(String(e?.message ?? e))); }}>{t("preview.openExternal")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
