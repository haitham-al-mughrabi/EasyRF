import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { humanSize } from "./FileDialogs";
import { imageMimeFor } from "./imageUtils";
import { useT } from "./i18n";
import { FileImage, Search } from "lucide-react";
import FileDetailsDialog from "./FileDetails";

// Raster images the system webview renders natively. See ./imageUtils.ts
// (SVG stays a text file: it opens in the editor so its source is editable).
const ZOOMS = [0.25, 0.5, 1, 2, 4];

export default function ImageViewer({ path, onRevealExplorer, onClose }: {
  path: string;
  onRevealExplorer: () => void;
  onClose: () => void;
}) {
  const { t } = useT();
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [size, setSize] = useState<number | null>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [imgError, setImgError] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [zoomIdx, setZoomIdx] = useState(2);
  const [fit, setFit] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const seq = useRef(0);

  const load = useCallback(() => {
    const my = ++seq.current;
    setLoadError("");
    setImgError(false);
    setDataUrl(null);
    setDims(null);
    const mime = imageMimeFor(path);
    if (!mime) {
      setLoadError(t("image.unsupported"));
      return;
    }
    api.readFileBase64(path).then((b64) => {
      if (seq.current !== my) return;
      setSize(Math.floor((b64.length * 3) / 4));
      setDataUrl(`data:${mime};base64,${b64}`);
    }).catch((e: any) => {
      if (seq.current === my) setLoadError(String(e?.message ?? e));
    });
  }, [path, t]);

  useEffect(() => {
    setZoomIdx(2);
    setFit(true);
    load();
  }, [path, load]);

  const zoom = ZOOMS[zoomIdx] ?? 1;

  return (
    <div className="editorwrap imageview">
      <div className="html-togglebar">
        <span className="seg" role="group" aria-label={t("image.zoom")}>
          <button className={fit ? "on" : ""} onClick={() => setFit(true)} title={t("image.fit")}>⤢ {t("image.fit")}</button>
          <button className={!fit ? "on" : ""} onClick={() => setFit(false)} title={t("image.actual")}>1:1</button>
        </span>
        {!fit && (
          <span className="seg" role="group" aria-label={t("image.zoom")}>
            <button onClick={() => setZoomIdx((i) => Math.max(0, i - 1))} disabled={zoomIdx <= 0} title={t("image.zoomOut")}>−</button>
            <button onClick={() => setZoomIdx(2)} title={t("image.actual")}>{Math.round(zoom * 100)}%</button>
            <button onClick={() => setZoomIdx((i) => Math.min(ZOOMS.length - 1, i + 1))} disabled={zoomIdx >= ZOOMS.length - 1} title={t("image.zoomIn")}>+</button>
          </span>
        )}
        <span className="muted" dir="ltr">
          {dims ? `${dims.w} × ${dims.h}px` : "…"}
          {size != null ? ` · ${humanSize(size)}` : ""}
        </span>
        <span style={{ flex: 1 }} />
        <button className="icon-btn" onClick={() => setShowDetails(true)} title={t("details.title")} aria-label={t("details.title")}><span aria-hidden>ⓘ</span></button>
        <button className="icon-btn" onClick={load} title={t("viewer.reload")} aria-label={t("viewer.reload")}><span aria-hidden>↻</span></button>
        <button className="icon-btn" onClick={onRevealExplorer} title={t("tab.revealExplorer")} aria-label={t("tab.revealExplorer")}><Search size={14} aria-hidden /></button>
        <button className="icon-btn" onClick={() => { void api.openPath(path).catch(() => {}); }} title={t("viewer.openBrowser")} aria-label={t("viewer.openBrowser")}><span aria-hidden>↗</span></button>
        <button className="icon-btn" onClick={onClose} title={t("tab.close")} aria-label={t("tab.close")}><span aria-hidden>✕</span></button>
      </div>
      {showDetails && (
        <FileDetailsDialog
          path={path}
          extra={dims ? [{ label: t("details.dimensions"), value: `${dims.w} × ${dims.h}px` }] : undefined}
          onClose={() => setShowDetails(false)}
        />
      )}
      <div className={`image-canvas${fit ? " fit" : ""}`}>
        {loadError ? (
          <div className="empty-editor">
            <div className="empty-card">
              <div className="empty-title"><FileImage size={14} /> {path.split("/").slice(-1)[0]}</div>
              <div className="muted">{loadError}</div>
              <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
                <button className="primary" onClick={() => { void api.openPath(path).catch(() => {}); }}>{t("viewer.openBrowser")}</button>
                <button onClick={onClose}>{t("tab.close")}</button>
              </div>
            </div>
          </div>
        ) : !dataUrl ? (
          <div className="muted">{t("image.loading")}</div>
        ) : imgError ? (
          <div className="empty-editor">
            <div className="empty-card">
              <div className="empty-title"><FileImage size={14} /> {path.split("/").slice(-1)[0]}</div>
              <div className="muted">{t("image.unsupported")}</div>
              {size != null && <div className="muted" dir="ltr">{humanSize(size)}</div>}
              <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
                <button className="primary" onClick={() => { void api.openPath(path).catch(() => {}); }}>{t("viewer.openBrowser")}</button>
                <button onClick={onClose}>{t("tab.close")}</button>
              </div>
            </div>
          </div>
        ) : (
          <img
            key={path}
            src={dataUrl}
            alt={path}
            style={fit || !dims ? undefined : { width: Math.max(1, Math.round(dims.w * zoom)) }}
            onLoad={(e) => {
              const el = e.currentTarget;
              if (el.naturalWidth > 0) setDims({ w: el.naturalWidth, h: el.naturalHeight });
            }}
            onError={() => setImgError(true)}
          />
        )}
      </div>
    </div>
  );
}
