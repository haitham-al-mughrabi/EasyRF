import { AlertTriangle, FileText } from "lucide-react";
import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import type { Diag } from "./api";

export type RobocopDiag = Diag & { severity?: string; rule?: string };

export default function ProblemsPanel({ diagnostics, rfDiags, projectDiags, robocopDiags, root, file, validating, onReveal, onOpenAt, onFixMissingImports, onValidate, onCreateFixFile, onLintFile }: {
  diagnostics: Diag[];
  rfDiags: { message: string; line: number }[];
  projectDiags: { file: string; diagnostics: Diag[] }[] | null;
  robocopDiags: { file: string; diagnostics: RobocopDiag[] }[] | null;
  root: string;
  file: string;
  validating: boolean;
  onReveal: (line: number) => void;
  onOpenAt: (abs: string, line: number) => void;
  onFixMissingImports: () => void;
  onValidate: () => void;
  onCreateFixFile: (fix: string) => void;
  onLintFile: () => void;
}) {
  const { t } = useT();
  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <button onClick={onFixMissingImports} disabled={!file} title={t("tip.fixImports")}>{t("bottom.problems.fix")}</button>
        <button onClick={onValidate} disabled={!root || validating} title={t("tip.validateProject")}>
          {validating ? t("bottom.problems.validating") : t("bottom.problems.validate")}
        </button>
        <button onClick={onLintFile} disabled={!root || !file} title="Lint the open file with Robocop">Robocop file</button>
      </div>
      <div className="panel-card">
      {diagnostics.map((d, i) => (
        <div key={`cur${i}`} onClick={() => onReveal(d.line)} title={t("tip.jumpToLine", { n: d.line })}
          style={{ color: "var(--yellow)", fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, minWidth: 0, maxWidth: "100%", flexWrap: "wrap", overflowWrap: "anywhere" }}>
          <AlertTriangle size={12} style={{ flexShrink: 0 }} /> L{d.line}: {d.message}
          {d.fix && (
            <button onClick={(e) => { e.stopPropagation(); onCreateFixFile(d.fix!); }} title={t("tip.createMissingFile", { n: d.fix })}
              style={{ marginInlineStart: 8 }}>+ {t("bottom.problems.createFile")}</button>
          )}
        </div>
      ))}
      {rfDiags.map((d, i) => (
        <div key={`rf${i}`} onClick={() => onReveal(d.line)} title={t("tip.jumpToLine", { n: d.line })}
          style={{ color: "var(--yellow)", fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, minWidth: 0, maxWidth: "100%", flexWrap: "wrap", overflowWrap: "anywhere" }}>
          <AlertTriangle size={12} style={{ flexShrink: 0 }} /> L{d.line}: {d.message}
        </div>
      ))}
      {projectDiags && (
        projectDiags.length === 0 ? (
          <div className="muted">{t("bottom.problems.projectClean")}</div>
        ) : (
          projectDiags.map((g) => (
            <div key={g.file} style={{ marginTop: 4 }}>
              <div className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}><FileText size={12} /> {g.file} ({g.diagnostics.length})</div>
              {g.diagnostics.map((d, i) => (
                <div key={i} onClick={() => onOpenAt(`${root.replace(/\/$/, "")}/${g.file}`, d.line)} title={t("tip.jumpToLine", { n: d.line })}
                  style={{ color: "var(--yellow)", fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer", marginInlineStart: 12, display: "flex", alignItems: "center", gap: 5 }}>
                  <AlertTriangle size={12} style={{ flexShrink: 0 }} /> L{d.line}: {d.message}
                  {d.fix && (
                    <button onClick={(e) => { e.stopPropagation(); onCreateFixFile(d.fix!); }} title={t("tip.createMissingFile", { n: d.fix })}
                      style={{ marginInlineStart: 8 }}>+ {t("bottom.problems.createFile")}</button>
                  )}
                </div>
              ))}
            </div>
          ))
        )
      )}
      {robocopDiags && (
        robocopDiags.length === 0 ? (
          <div className="muted">Robocop: clean</div>
        ) : (
          <div style={{ marginTop: 6 }}>
            <div className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12 }}>Robocop ({robocopDiags.reduce((a, g) => a + g.diagnostics.length, 0)} in {robocopDiags.length} files)</div>
            {robocopDiags.map((g) => (
              <div key={`rc-${g.file}`} style={{ marginTop: 4 }}>
                <div className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}><FileText size={12} /> {g.file} ({g.diagnostics.length})</div>
                {g.diagnostics.slice(0, 50).map((d, i) => {
                  const sev = (d.severity || "").toUpperCase();
                  const color = sev === "E" ? "var(--red)" : sev === "W" ? "var(--yellow)" : sev === "I" ? "var(--accent)" : "var(--muted)";
                  return (
                  <div key={i} onClick={() => onOpenAt(`${root.replace(/\/$/, "")}/${g.file}`, d.line)} title={`${d.rule ? `[${sev || "?"}] ${d.rule} — ` : ""}${t("tip.jumpToLine", { n: d.line })}`}
                    style={{ color, fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer", marginInlineStart: 12, display: "flex", alignItems: "center", gap: 5, minWidth: 0, maxWidth: "100%", flexWrap: "wrap", overflowWrap: "anywhere" }}>
                    <AlertTriangle size={12} style={{ flexShrink: 0 }} />
                    <span className="pill" dir="ltr" style={{ fontSize: 10 }}>{sev || "•"}</span>
                    <span>L{d.line}: {d.message}</span>
                  </div>
                  );
                })}
                {g.diagnostics.length > 50 && <div className="muted" style={{ fontSize: 11, marginInlineStart: 12 }}>+{g.diagnostics.length - 50} more</div>}
              </div>
            ))}
          </div>
        )
      )}
      {!diagnostics.length && !rfDiags.length && !projectDiags && !robocopDiags && <PanelEmpty id="problems" tone="ok" title={t("bottom.problems.none")} />}
      </div>
    </div>
  );
}
