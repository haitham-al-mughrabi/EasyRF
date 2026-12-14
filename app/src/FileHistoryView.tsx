// File history timeline view: every committed change to one file (git,
// rename aware) plus local save snapshots. View / compare / restore any
// version. Shared by the File history dock panel and the popup modal.
//
// Business gaps handled here (not in the caller):
// - no project / no file        → disabled control + empty state
// - not a git repo              → local snapshots + one-click init
// - untracked / never committed → "no commits yet" + local snapshots
// - renamed file                → --follow history, old → new chip
// - binary version              → no text preview, restore still works
// - deleted on disk             → history still loads, restore recreates
// - huge version                → server truncates, UI notes it
// - restore is worktree-only    → reviewable, never auto-commits; the
//   pre-restore buffer is pushed to local history first (undoable).
import { useEffect, useMemo, useState } from "react";
import { DiffEditor } from "@monaco-editor/react";
import { api, type GitFileCommit } from "./api";
import { useT } from "./i18n";
import { confirmNative, copyFallback } from "./dialog";
import { stripRootPrefix } from "./paths";
import { languageForFile } from "./EditorPane";
import { getLocalHistorySnapshot, listLocalHistory, pushLocalHistory } from "./robotEditorPro";
import { Clock, GitBranch, History, RotateCcw, Search, X } from "lucide-react";

type Sel =
  | { kind: "commit-content"; c: GitFileCommit; text: string }
  | { kind: "commit-diff"; c: GitFileCommit; text: string }
  | { kind: "worktree-diff"; text: string }
  | { kind: "local"; idx: number; t: number; text: string };

const DIFF_CAP_NOTE = "(truncated";

function fmtTime(t: number) {
  try {
    return new Date(t).toLocaleString();
  } catch {
    return String(t);
  }
}

export default function FileHistoryView({ root, absPath, buffer, theme, onRestored, onOpenGit, onNotify, onClose }: {
  root: string;
  absPath: string;
  /** Current editor buffer (unsaved edits included) for comparisons. */
  buffer: string;
  theme: string;
  /** Reload tree + editor + badges after init/restore. */
  onRestored: () => void;
  onOpenGit: (rel: string) => void;
  onNotify: (msg: string, kind?: "success" | "error" | "info" | "warning") => void;
  /** When set, the view shows a close button and Esc closes (modal mode). */
  onClose?: () => void;
}) {
  const { t } = useT();
  const rel = useMemo(() => (root ? stripRootPrefix(root, absPath) : absPath), [root, absPath]);
  const name = absPath.split("/").slice(-1)[0] || absPath;
  const language = useMemo(() => { try { return languageForFile(absPath); } catch { return "plaintext"; } }, [absPath]);

  const [commits, setCommits] = useState<GitFileCommit[] | null>(null);
  const [notRepo, setNotRepo] = useState(false);
  const [untrackedNote, setUntrackedNote] = useState(false);
  const [workDiff, setWorkDiff] = useState<string | null>(null);
  const [locals, setLocals] = useState<{ t: number; preview: string }[]>([]);
  const [filter, setFilter] = useState("");
  const [showLocal, setShowLocal] = useState(true);
  const [sel, setSel] = useState<Sel | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  function reloadLocal() {
    try {
      setLocals(listLocalHistory(absPath));
    } catch {
      setLocals([]);
    }
  }

  async function load() {
    if (!root || !absPath) return;
    setLoading(true);
    setErr("");
    setNotRepo(false);
    setUntrackedNote(false);
    setSel(null);
    setWorkDiff(null);
    reloadLocal();
    try {
      const log = await api.gitFileLog(root, rel, 100);
      setCommits(log);
      if (!log.length) setUntrackedNote(true);
      // Uncommitted changes for the worktree card (best effort).
      try {
        const d = await api.gitDiff(root, rel, false);
        setWorkDiff(d || "");
      } catch {
        setWorkDiff(null);
      }
    } catch (e: any) {
      const msg = String(e?.message ?? e);
      if (/not a git repository/i.test(msg)) {
        setNotRepo(true);
        setCommits([]);
      } else {
        setErr(msg);
        setCommits([]);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, absPath]);

  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q || !commits) return commits ?? [];
    return commits.filter((c) => `${c.message}\n${c.author}\n${c.hash}\n${c.date}`.toLowerCase().includes(q));
  }, [commits, filter]);

  async function viewContent(c: GitFileCommit) {
    setErr("");
    try {
      const text = await api.gitFileContent(root, rel, c.hash);
      setSel({ kind: "commit-content", c, text });
    } catch (e: any) {
      // Binary / missing: surface the reason, keep the timeline usable.
      onNotify(String(e?.message ?? e), "error");
    }
  }

  async function viewDiff(c: GitFileCommit) {
    setErr("");
    try {
      const text = await api.gitFileDiff(root, rel, c.hash);
      setSel({ kind: "commit-diff", c, text });
    } catch (e: any) {
      onNotify(String(e?.message ?? e), "error");
    }
  }

  function viewLocal(idx: number, snapT: number) {
    const text = getLocalHistorySnapshot(absPath, idx);
    if (text == null) {
      onNotify(t("fh.noSnapshot"), "info");
      return;
    }
    setSel({ kind: "local", idx, t: snapT, text });
  }

  async function doRestore(c: GitFileCommit) {
    const short = c.hash.slice(0, 7);
    const ok = await confirmNative(t("fh.confirmRestore", { n: name, h: short }));
    if (!ok) return;
    if (busy) return;
    setBusy(true);
    try {
      // Safety net: the current buffer stays recoverable via local history.
      try { pushLocalHistory(absPath, buffer); } catch { /* ignore */ }
      const msg = await api.gitFileRestore(root, rel, c.hash);
      reloadLocal();
      onRestored();
      onNotify(msg || t("fh.restored", { h: short }), "success");
      // Refresh the worktree card; the log itself is unchanged (unstaged).
      try {
        setWorkDiff(await api.gitDiff(root, rel, false));
      } catch { /* ignore */ }
    } catch (e: any) {
      onNotify(String(e?.message ?? e), "error");
    } finally {
      setBusy(false);
    }
  }

  async function doInit() {
    if (busy) return;
    setBusy(true);
    try {
      const msg = await api.gitInit(root);
      onNotify(msg || t("fh.repoReady"), "success");
      onRestored();
      await load();
    } catch (e: any) {
      onNotify(String(e?.message ?? e), "error");
    } finally {
      setBusy(false);
    }
  }

  function copyText(text: string) {
    try {
      void navigator.clipboard.writeText(text).catch(() => copyFallback(text));
    } catch {
      void copyFallback(text);
    }
  }

  const selTitle =
    sel?.kind === "commit-content" ? t("fh.viewAt", { h: sel.c.hash.slice(0, 7) })
    : sel?.kind === "commit-diff" ? t("fh.diffAt", { h: sel.c.hash.slice(0, 7) })
    : sel?.kind === "local" ? t("fh.localAt", { d: fmtTime(sel.t) })
    : sel?.kind === "worktree-diff" ? t("fh.uncommittedDiff")
    : "";

  return (
    <div className="fh-root">
      <div className="row" style={{ marginBottom: 8, alignItems: "center" }}>
        <History size={15} aria-hidden />
        <strong style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={absPath}>
          {t("fh.title", { n: name })}
        </strong>
        <span className="muted mono" style={{ fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={rel}>
          {rel}
        </span>
        <span style={{ flex: 1 }} />
        <button onClick={() => void load()} disabled={loading} title={t("common.refresh")}>↻</button>
        <button onClick={() => onOpenGit(rel)} title={t("fh.openInGit")}>
          <GitBranch size={12} style={{ verticalAlign: "-2px" }} /> {t("fh.openInGit")}
        </button>
        {onClose && <button onClick={onClose} title={t("common.close")}><X size={13} /></button>}
      </div>

      <div className="row" style={{ marginBottom: 8 }}>
        <span style={{ position: "relative", flex: 1, minWidth: 160 }}>
          <Search size={12} style={{ position: "absolute", left: 8, top: 8, opacity: 0.5 }} aria-hidden />
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("fh.filterPh")}
            style={{ width: "100%", paddingInlineStart: 26 }} />
        </span>
        <label className="muted" style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}>
          <input type="checkbox" checked={showLocal} onChange={(e) => setShowLocal(e.target.checked)} />
          <Clock size={12} aria-hidden /> {t("fh.showLocal")}
        </label>
      </div>

      {err && <div style={{ color: "var(--red)", fontSize: 12, marginBottom: 8 }}>{err}</div>}

      <div className="fh-body">
        <div className="fh-list">
          {loading && <div className="muted">{t("fh.loading")}</div>}

          {!loading && notRepo && (
            <div className="panel-card fh-note">
              <div style={{ fontSize: 12, marginBottom: 4 }}><b>{t("fh.noRepoTitle")}</b></div>
              <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>{t("fh.noRepoBody")}</div>
              <button className="primary" disabled={busy} onClick={() => void doInit()}>{t("fh.initRepo")}</button>
            </div>
          )}

          {!loading && !notRepo && workDiff != null && workDiff.trim() !== "" && (
            <div className="panel-card fh-work">
              <div className="row" style={{ alignItems: "center" }}>
                <span className="pill bad">{t("fh.uncommitted")}</span>
                <span style={{ flex: 1 }} />
                <button onClick={() => setSel({ kind: "worktree-diff", text: workDiff })} title={t("fh.viewUncommitted")}>
                  {t("fh.viewDiff")}
                </button>
              </div>
              <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>{t("fh.uncommittedHint")}</div>
            </div>
          )}

          {!loading && !notRepo && untrackedNote && (
            <div className="panel-card fh-note">
              <div className="muted" style={{ fontSize: 12 }}>{t("fh.noCommits", { n: name })}</div>
            </div>
          )}

          {!loading && !notRepo && (commits ?? []).length > 0 && shown.map((c) => (
            <div key={c.hash} className="panel-card fh-commit">
              <div className="row" style={{ alignItems: "center" }}>
                <span className="git-hash" title={c.hash}>{c.hash.slice(0, 7)}</span>
                <span className="fh-msg" title={`${c.message}\n${c.author} · ${c.date}`}>{c.message || t("fh.emptyMsg")}</span>
              </div>
              <div className="muted fh-meta">
                {c.date} · {c.author}
                {c.renamed_from ? (
                  <span className="fh-rename" title={t("fh.renamed", { o: c.renamed_from, n: c.path ?? rel })}>
                    {" "}· {c.renamed_from.split("/").slice(-1)[0]} → {(c.path ?? rel).split("/").slice(-1)[0]}
                  </span>
                ) : null}
              </div>
              <div className="row fh-actions">
                <button onClick={() => void viewContent(c)} title={t("fh.viewHint")}>{t("fh.view")}</button>
                <button onClick={() => void viewDiff(c)} title={t("fh.diffHint")}>{t("fh.diff")}</button>
                <button onClick={() => void doRestore(c)} disabled={busy} title={t("fh.restoreHint")}>
                  <RotateCcw size={11} style={{ verticalAlign: "-1px" }} /> {t("fh.restore")}
                </button>
                <button onClick={() => copyText(c.hash)} title={c.hash}>{t("fh.copyHash")}</button>
              </div>
            </div>
          ))}

          {!loading && !notRepo && (commits ?? []).length > 0 && !shown.length && (
            <div className="muted" style={{ fontSize: 12 }}>{t("fh.noMatch")}</div>
          )}

          {!loading && showLocal && (
            <div className="fh-local">
              <div className="muted git-group-title">
                <Clock size={11} style={{ verticalAlign: "-1px" }} /> {t("fh.localTitle", { n: locals.length })}
              </div>
              {!locals.length && <div className="muted" style={{ fontSize: 12 }}>{t("fh.noLocal")}</div>}
              {locals.map((s, i) => (
                <div key={`${s.t}-${i}`} className="git-row fh-local-row">
                  <span className="muted" style={{ fontSize: 11 }}>{fmtTime(s.t)}</span>
                  <span className="git-path" style={{ cursor: "pointer" }} title={s.preview}
                    onClick={() => viewLocal(i, s.t)}>
                    {s.preview || t("fh.emptySnapshot")}
                  </span>
                  <button onClick={() => viewLocal(i, s.t)} title={t("fh.viewHint")}>{t("fh.view")}</button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="fh-detail">
          {!sel && <div className="muted fh-empty">{t("fh.pickHint")}</div>}
          {sel && (sel.kind === "commit-diff" || sel.kind === "worktree-diff") && (
            <>
              <div className="row" style={{ marginBottom: 6, alignItems: "center" }}>
                <strong style={{ fontSize: 12 }}>{selTitle}</strong>
                <span style={{ flex: 1 }} />
                {sel.text.includes(DIFF_CAP_NOTE) && <span className="muted" style={{ fontSize: 11 }}>{t("fh.truncated")}</span>}
                <button onClick={() => copyText(sel.text)} title={t("fh.copyDiff")}>⧉</button>
                <button onClick={() => setSel(null)} title={t("common.close")}><X size={12} /></button>
              </div>
              <pre className="log fh-pre">{sel.text}</pre>
            </>
          )}
          {sel && (sel.kind === "commit-content" || sel.kind === "local") && (
            <>
              <div className="row" style={{ marginBottom: 6, alignItems: "center" }}>
                <strong style={{ fontSize: 12 }}>{selTitle}</strong>
                <span className="muted" style={{ fontSize: 11 }}>{t("fh.compareNote")}</span>
                <span style={{ flex: 1 }} />
                {sel.kind === "commit-content" && (
                  <button onClick={() => void doRestore(sel.c)} disabled={busy} title={t("fh.restoreHint")}>
                    <RotateCcw size={11} style={{ verticalAlign: "-1px" }} /> {t("fh.restore")}
                  </button>
                )}
                <button onClick={() => copyText(sel.text)} title={t("fh.copyVersion")}>⧉</button>
                <button onClick={() => setSel(null)} title={t("common.close")}><X size={12} /></button>
              </div>
              <div className="fh-diffwrap">
                <DiffEditor
                  height="100%"
                  theme={theme}
                  language={language}
                  original={sel.text}
                  modified={buffer}
                  options={{ readOnly: true, renderSideBySide: false, automaticLayout: true, minimap: { enabled: false } } as any}
                  beforeMount={() => {}}
                  onMount={() => {}}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
