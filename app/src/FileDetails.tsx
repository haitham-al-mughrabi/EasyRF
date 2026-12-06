import { useEffect, useState } from "react";
import { api, type FileInfo } from "./api";
import { humanSize } from "./FileDialogs";
import { useT, type TKey } from "./i18n";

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

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div style={{ display: "flex", gap: 8, fontSize: 12, padding: "3px 0" }}>
      <span className="muted" style={{ width: 110, flexShrink: 0 }}>{label}</span>
      <span dir="ltr" style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontFamily: mono ? "var(--mono)" : undefined }}>{value}</span>
    </div>
  );
}

export function FileDetailsCard({ path, size, extra }: {
  path: string;
  size?: number | null;
  extra?: DetailRow[];
}) {
  const { t } = useT();
  const [info, setInfo] = useState<FileInfo | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setInfo(null);
    setError("");
    api.fileInfo(path)
      .then((i) => { if (alive) setInfo(i); })
      .catch((e: any) => { if (alive) setError(String(e?.message ?? e)); });
    return () => { alive = false; };
  }, [path]);

  if (error) return <div style={{ color: "var(--red)", fontSize: 12 }}>{t("details.failed")}</div>;
  if (!info) return <div className="muted" style={{ fontSize: 12 }}>{t("details.loading")}</div>;

  const sizeBytes = size ?? info.size;
  const kindKey: TKey = info.is_dir ? "details.kind.folder" : (KIND_BY_EXT[info.extension] ?? "details.kind.other");
  const parent = info.path.includes("/") ? info.path.split("/").slice(0, -1).join("/") || "/" : info.path;

  return (
    <div style={{ textAlign: "start" }}>
      <Row label={t("details.name")} value={info.name} mono />
      <Row label={t("details.kind")} value={`${t(kindKey)}${info.extension ? ` (.${info.extension})` : ""}`} />
      <Row label={t("details.size")} value={`${sizeBytes.toLocaleString("en-US")} · ${humanSize(sizeBytes)}`} mono />
      {!info.is_dir && <Row label={t("details.location")} value={parent} mono />}
      <Row label={t("details.modified")} value={fmtDate(info.modified)} />
      <Row label={t("details.created")} value={fmtDate(info.created)} />
      {(extra ?? []).map((r, i) => <Row key={i} label={r.label} value={r.value} mono />)}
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
  const parent = path.includes("/") ? path.split("/").slice(0, -1).join("/") || "/" : path;

  async function copyPath() {
    try {
      await navigator.clipboard.writeText(path);
    } catch { /* clipboard unavailable — ignore */ }
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ width: 480 }} onClick={(e) => e.stopPropagation()}>
        <h3>{t("details.title")}</h3>
        <div className="muted" style={{ marginBottom: 10, fontFamily: "var(--mono)", fontSize: 11, overflowWrap: "anywhere" }} dir="ltr">{path}</div>
        <FileDetailsCard path={path} extra={extra} />
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
          <button onClick={() => void copyPath()}>{t("tab.copyPath")}</button>
          <button onClick={() => { void api.openPath(parent).catch((e: any) => onError?.(String(e?.message ?? e))); }}>{t("details.openFolder")}</button>
          <button className="primary" onClick={onClose}>{t("common.close")}</button>
        </div>
      </div>
    </div>
  );
}
