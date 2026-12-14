import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import { CircleDot, FileText, Package, type LucideIcon } from "lucide-react";
import { confirmNative, copyFallback } from "./dialog";
import { joinRoot } from "./paths";

type FileImports = { file: string; imports: { kind: string; path: string; line: number; broken: boolean }[] };

const KIND_ICON: Record<string, LucideIcon> = { Resource: FileText, Library: Package, Variables: Package };

// Import Graph: every static Resource/Library/Variables import in the
// project with broken targets flagged. Click a target to open it;
// create a stub for missing root-relative files in one click.
export default function ImportsPanel({ root, onJump, onChanged }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
  onChanged: () => void;
}) {
  const { t } = useT();
  const [files, setFiles] = useState<FileImports[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [brokenOnly, setBrokenOnly] = useState(false);
  const [busy, setBusy] = useState("");

  function refresh() {
    if (!root) return;
    setErr("");
    api.projectImports(root).then(setFiles).catch((e) => setErr(String(e)));
  }

  useEffect(() => {
    setFiles([]);
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  const abs = (rel: string) => joinRoot(root, rel);

  async function openTarget(fromRel: string, path: string) {
    try {
      const target = await api.resolveImportFile(abs(fromRel), path, root || undefined);
      if (target) {
        onJump(target, 1);
        return;
      }
    } catch { /* fall through to toast */ }
    setBusy(t("imports.unresolvable", { n: path }));
    setTimeout(() => setBusy(""), 2500);
  }

  async function createStub(path: string) {
    try {
      const created = await api.createStubFile(joinRoot(root, path));
      onChanged();
      refresh();
      setBusy(t("imports.created", { n: created }));
      setTimeout(() => setBusy(""), 2500);
    } catch (e: any) {
      setBusy(String(e));
      setTimeout(() => setBusy(""), 3000);
    }
  }

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return files
      .map((g) => ({
        ...g,
        imports: g.imports.filter((i) =>
          (!brokenOnly || i.broken) &&
          (!f || `${g.file}\n${i.path}\n${i.kind}`.toLowerCase().includes(f))),
      }))
      .filter((g) => g.imports.length);
  }, [files, filter, brokenOnly]);

  const total = files.reduce((a, g) => a + g.imports.length, 0);
  const broken = files.reduce((a, g) => a + g.imports.filter((i) => i.broken).length, 0);

  if (!root) return <div className="muted">{t("imports.openProject")}</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("imports.filterPh")} style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <button className={brokenOnly ? "active" : ""} onClick={() => setBrokenOnly(!brokenOnly)}
          title={t("imports.brokenOnlyHint")}>
          {t("imports.brokenOnly")} ({broken})
        </button>
        <span className="muted" style={{ fontSize: 12 }}>{t("imports.summary", { f: files.length, i: total })}</span>
        <span style={{ flex: 1 }} />
        <button onClick={refresh} title={t("common.refresh")}>{t("common.refresh")}</button>
      </div>
      {(busy || broken > 0) && (
        <div className="muted" style={{ fontSize: 12, marginBottom: 6, color: broken > 0 ? "var(--red)" : undefined }} dir="auto">
          {busy || t("imports.brokenHint", { n: broken })}
        </div>
      )}
      {!shown.length && <PanelEmpty id="imports" title={t("imports.empty")} />}
      {shown.map((g) => (
        <div key={g.file} className="panel-card">
          <div className="row wrap" style={{ alignItems: "center" }}>
            <span className="git-path" dir="ltr" style={{ cursor: "pointer", fontWeight: 600 }}
              onClick={() => onJump(abs(g.file), 1)} title={t("imports.jumpFile", { n: g.file })}>
              {g.file}
            </span>
            <span className="muted" style={{ fontSize: 11 }}>{t("imports.count", { n: g.imports.length })}</span>
            <span style={{ flex: 1 }} />
            {g.imports.some((i) => i.broken) && <span title={t("imports.hasBroken")}><CircleDot size={12} style={{ color: "var(--red)", verticalAlign: "-2px" }} /></span>}
          </div>
          <div style={{ marginTop: 4, paddingInlineStart: 8 }}>
            {g.imports.map((im, idx) => (
              <div key={`${im.line}${idx}`} className="git-row">
                <span className="pill" style={{ fontSize: 11 }}>{(() => { const KI = KIND_ICON[im.kind] ?? FileText; return <KI size={11} />; })()} {im.kind}</span>
                <span dir="ltr" style={{
                  fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer",
                  color: im.broken ? "var(--red)" : undefined, overflowWrap: "anywhere",
                }}
                  onClick={() => void openTarget(g.file, im.path)}
                  title={t("imports.openHint", { n: im.path })}>
                  {im.broken ? "✖ " : ""}{im.path}
                </span>
                <span className="muted" style={{ fontSize: 11 }} dir="ltr">:{im.line}</span>
                <span style={{ flex: 1 }} />
                {im.broken && !/[*:?$]/.test(im.path) && im.path.includes("/") && (
                  <button onClick={() => {
                    void confirmNative(t("imports.confirmCreate", { n: im.path })).then((ok) => {
                      if (ok) void createStub(im.path);
                    });
                  }} title={t("imports.createHint", { n: im.path })}>+ {t("imports.create")}</button>
                )}
                <button onClick={() => {
                  try {
                    void navigator.clipboard.writeText(im.path);
                  } catch {
                    copyFallback(im.path);
                  }
                }} title={t("imports.copyHint")}>⧉</button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
