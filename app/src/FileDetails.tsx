import { useEffect, useState } from "react";
import { api, type FileInfo } from "./api";
import { humanSize } from "./FileDialogs";
import { useT, type TKey } from "./i18n";
import { FileIcon } from "./icons";
import {
  CalendarClock,
  CalendarPlus,
  Check,
  Copy,
  FolderOpen,
  HardDrive,
  Info,
  LoaderCircle,
  MapPin,
  Ruler,
  Tag,
  X,
} from "lucide-react";

export type DetailRow = { label: string; value: string };

const KIND_BY_EXT: Record<string, TKey> = {
  png: "details.kind.image", jpg: "details.kind.image", jpeg: "details.kind.image",
  gif: "details.kind.image", bmp: "details.kind.image", webp: "details.kind.image",
  svg: "details.kind.image", tiff: "details.kind.image", ico: "details.kind.image",
  heic: "details.kind.image", avif: "details.kind.image", psd: "details.kind.image",
  ai: "details.kind.image", eps: "details.kind.image", raw: "details.kind.image", dng: "details.kind.image",
  mp3: "details.kind.audio", wav: "details.kind.audio", flac: "details.kind.audio",
  aac: "details.kind.audio", ogg: "details.kind.audio", oga: "details.kind.audio",
  m4a: "details.kind.audio", wma: "details.kind.audio", opus: "details.kind.audio",
  aiff: "details.kind.audio",
  mp4: "details.kind.video", avi: "details.kind.video", mov: "details.kind.video",
  mkv: "details.kind.video", webm: "details.kind.video", m4v: "details.kind.video",
  wmv: "details.kind.video", flv: "details.kind.video", "3gp": "details.kind.video",
  zip: "details.kind.archive", rar: "details.kind.archive", "7z": "details.kind.archive",
  tar: "details.kind.archive", gz: "details.kind.archive", bz2: "details.kind.archive",
  xz: "details.kind.archive", cab: "details.kind.archive", iso: "details.kind.archive",
  dmg: "details.kind.archive", pkg: "details.kind.archive",
  py: "details.kind.code", js: "details.kind.code", ts: "details.kind.code",
  java: "details.kind.code", c: "details.kind.code", cpp: "details.kind.code",
  rb: "details.kind.code", go: "details.kind.code", rs: "details.kind.code",
  sh: "details.kind.code", ps1: "details.kind.code", bat: "details.kind.code",
  robot: "details.kind.code", resource: "details.kind.code",
  ttf: "details.kind.font", otf: "details.kind.font", woff: "details.kind.font", woff2: "details.kind.font",
  apk: "details.kind.app", exe: "details.kind.app", msi: "details.kind.app",
  deb: "details.kind.app", rpm: "details.kind.app",
  pdf: "details.kind.document", doc: "details.kind.document", docx: "details.kind.document",
  xls: "details.kind.document", xlsx: "details.kind.document", ppt: "details.kind.document",
  pptx: "details.kind.document", odt: "details.kind.document", ods: "details.kind.document",
  epub: "details.kind.document", rtf: "details.kind.document", tex: "details.kind.document",
  txt: "details.kind.text", md: "details.kind.text", log: "details.kind.text",
  csv: "details.kind.text", tsv: "details.kind.text", json: "details.kind.text",
  jsonl: "details.kind.text", xml: "details.kind.text", html: "details.kind.text",
  yaml: "details.kind.text", yml: "details.kind.text", toml: "details.kind.text",
  ini: "details.kind.text", sql: "details.kind.text", css: "details.kind.text",
};

function fmtDate(secs: number | null): string {
  if (secs == null) return "—";
  try {
    return new Date(secs * 1000).toLocaleString();
  } catch {
    return "—";
  }
}

/** Shared fetch for dialog + embedded card. `size` overrides the backend value (binary placeholders). */
function useFileInfo(path: string, size?: number | null) {
  const [info, setInfo] = useState<FileInfo | null>(null);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    setInfo(null);
    setError("");
    api.fileInfo(path)
      .then((i) => { if (alive) setInfo(size != null ? { ...i, size } : i); })
      .catch((e: any) => { if (alive) setError(String(e?.message ?? e)); });
    return () => { alive = false; };
  }, [path, size, nonce]);

  return { info, error, retry: () => setNonce((n) => n + 1) };
}

function kindKeyOf(info: FileInfo): TKey {
  if (info.is_dir) return "details.kind.folder";
  return KIND_BY_EXT[info.extension] ?? "details.kind.other";
}

function Stat({ icon, label, value, mono, wide }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
  wide?: boolean;
}) {
  return (
    <div className={`fdetails-stat${wide ? " wide" : ""}`}>
      <span className="fdetails-stat-ic" aria-hidden>{icon}</span>
      <span className="fdetails-stat-tx">
        <span className="fdetails-stat-lb">{label}</span>
        <span className={`fdetails-stat-vl${mono ? " mono" : ""}`} dir={mono ? "ltr" : undefined} title={value}>{value}</span>
      </span>
    </div>
  );
}

function LoadingGrid() {
  return (
    <div className="fdetails-grid" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="fdetails-sk" style={{ gridColumn: i === 3 ? "1 / -1" : undefined }} />
      ))}
    </div>
  );
}

export function FileDetailsCard({ path, size, extra }: {
  path: string;
  size?: number | null;
  extra?: DetailRow[];
}) {
  const { t } = useT();
  const { info, error, retry } = useFileInfo(path, size);

  if (error) {
    return (
      <div className="fdetails-state">
        <span className="fdetails-state-ic error" aria-hidden><Info size={16} /></span>
        <span>{t("details.failed")}</span>
        <button onClick={retry}>{t("common.refresh")}</button>
      </div>
    );
  }
  if (!info) {
    return (
      <div className="fdetails-state">
        <span className="fdetails-state-ic spin" aria-hidden><LoaderCircle size={16} /></span>
        <span className="muted">{t("details.loading")}</span>
      </div>
    );
  }

  const kindKey = kindKeyOf(info);
  const parent = info.path.includes("/") ? info.path.split("/").slice(0, -1).join("/") || "/" : info.path;
  return (
    <div className="fdetails-grid">
      <Stat icon={<HardDrive size={15} />} label={t("details.size")} value={`${info.size.toLocaleString("en-US")} · ${humanSize(info.size)}`} mono />
      <Stat icon={<Tag size={15} />} label={t("details.kind")} value={`${t(kindKey)}${info.extension ? ` (.${info.extension})` : ""}`} />
      <Stat icon={<CalendarClock size={15} />} label={t("details.modified")} value={fmtDate(info.modified)} />
      <Stat icon={<CalendarPlus size={15} />} label={t("details.created")} value={fmtDate(info.created)} />
      {!info.is_dir && <Stat wide icon={<MapPin size={15} />} label={t("details.location")} value={parent} mono />}
      {(extra ?? []).map((r, i) => (
        <Stat key={i} wide={extra!.length === 1} icon={<Ruler size={15} />} label={r.label} value={r.value} mono />
      ))}
    </div>
  );
}

export default function FileDetailsDialog({ path, extra, onClose, onError }: {
  path: string;
  extra?: DetailRow[];
  onClose: () => void;
  onError?: (msg: string) => void;
}) {
  const { t } = useT();
  const { info, error, retry } = useFileInfo(path);
  const [copied, setCopied] = useState(false);
  const parent = path.includes("/") ? path.split("/").slice(0, -1).join("/") || "/" : path;
  const name = path.split("/").filter(Boolean).pop() ?? path;

  // Esc closes; auto-reset the "copied" tick.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  async function copyPath() {
    try {
      await navigator.clipboard.writeText(path);
      setCopied(true);
    } catch { /* clipboard unavailable — ignore */ }
  }

  const kindLabel = info ? `${t(kindKeyOf(info))}${info.extension ? ` (.${info.extension})` : ""}` : "";
  const sizeLabel = info ? `${info.size.toLocaleString("en-US")} · ${humanSize(info.size)}` : "";

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal fdetails" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t("details.title")}>
        <div className="fdetails-head">
          <span className="fdetails-tile" aria-hidden>
            {info?.is_dir
              ? <FolderOpen size={24} />
              : <FileIcon packId="lucide" path={path} size={24} />}
          </span>
          <span className="fdetails-head-tx">
            <b className="fdetails-name" title={name}>{name}</b>
            <span className="fdetails-sub">
              {info ? (
                <>
                  <span className="fdetails-pill">{info.is_dir ? t("details.kind.folder") : kindLabel}</span>
                  <span className="muted mono" dir="ltr">{sizeLabel}</span>
                </>
              ) : (
                <span className="muted">{t("details.loading")}</span>
              )}
            </span>
            <span className="fdetails-pathrow">
              <code className="fdetails-path" dir="ltr" title={path}>{path}</code>
              <button
                className="icon-btn fdetails-copy"
                onClick={() => void copyPath()}
                title={t("tab.copyPath")}
                aria-label={t("tab.copyPath")}
              >
                {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
              </button>
              {copied && <span className="fdetails-copied">{t("details.copied")}</span>}
            </span>
          </span>
          <button className="icon-btn fdetails-x" onClick={onClose} title={t("common.close")} aria-label={t("common.close")}>
            <X size={15} aria-hidden />
          </button>
        </div>

        <div className="fdetails-body">
          {error ? (
            <div className="fdetails-state">
              <span className="fdetails-state-ic error" aria-hidden><Info size={16} /></span>
              <span>{t("details.failed")}</span>
              <button onClick={retry}>{t("common.refresh")}</button>
            </div>
          ) : !info ? (
            <LoadingGrid />
          ) : (
            <div className="fdetails-grid">
              <Stat icon={<HardDrive size={15} />} label={t("details.size")} value={`${info.size.toLocaleString("en-US")} · ${humanSize(info.size)}`} mono />
              <Stat icon={<Tag size={15} />} label={t("details.kind")} value={kindLabel} />
              <Stat icon={<CalendarClock size={15} />} label={t("details.modified")} value={fmtDate(info.modified)} />
              <Stat icon={<CalendarPlus size={15} />} label={t("details.created")} value={fmtDate(info.created)} />
              {!info.is_dir && <Stat wide icon={<MapPin size={15} />} label={t("details.location")} value={parent} mono />}
              {(extra ?? []).map((r, i) => (
                <Stat key={i} icon={<Ruler size={15} />} label={r.label} value={r.value} mono wide={i === (extra?.length ?? 0) - 1 && (extra?.length ?? 0) % 2 === 1} />
              ))}
            </div>
          )}
        </div>

        <div className="fdetails-foot">
          <button onClick={() => void copyPath()}>
            {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />} {copied ? t("details.copied") : t("tab.copyPath")}
          </button>
          <button onClick={() => { void api.openPath(parent).catch((e: any) => onError?.(String(e?.message ?? e))); }}>
            <FolderOpen size={13} aria-hidden /> {t("details.openFolder")}
          </button>
          <span style={{ flex: 1 }} />
          <button className="primary" onClick={onClose}>{t("common.close")}</button>
        </div>
      </div>
    </div>
  );
}
