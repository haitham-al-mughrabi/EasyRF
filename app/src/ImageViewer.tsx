import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { humanSize } from "./FileDialogs";
import { useT } from "./i18n";
import FileDetailsDialog from "./FileDetails";

// Raster images the system webview renders natively. Everything else
// (tiff/heic/psd/raw/…) falls through to the binary placeholder card.
// SVG stays a text file: it opens in the editor so its source is editable.
const IMAGE_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".avif": "image/avif",
};

export function imageMimeFor(path: string): string | null {
  const dot = path.lastIndexOf(".");
  const ext = dot === -1 ? "" : path.slice(dot).toLowerCase();
  return IMAGE_MIME[ext] ?? null;
}

export function isImageFile(path: string): boolean {
  return imageMimeFor(path) != null;
}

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
        <button onClick={() => setShowDetails(true)} title={t("details.title")}>ⓘ</button>
        <button onClick={load} title={t("viewer.reload")}>↻</button>
        <button onClick={onRevealExplorer} title={t("tab.revealExplorer")}>🔍</button>
        <button onClick={() => { void api.openPath(path).catch(() => {}); }} title={t("viewer.openBrowser")}>↗</button>
        <button onClick={onClose} title={t("tab.close")}>✕</button>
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
              <div className="empty-title">🖼 {path.split("/").slice(-1)[0]}</div>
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
              <div className="empty-title">🖼 {path.split("/").slice(-1)[0]}</div>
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
