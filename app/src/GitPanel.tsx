import { useEffect, useMemo, useState } from "react";
import { api, type ChangedFile, type GraphCommit } from "./api";
import type { GitSettings } from "./settings";
import { useT } from "./i18n";
import { confirmNative, copyFallback } from "./dialog";
import { joinRoot } from "./paths";
import { Bookmark, History, Sparkles, Tag, Undo2, X } from "lucide-react";

type GitStatus = {
  branch: string; ahead: number; behind: number;
  staged: { path: string; code: string }[];
  unstaged: { path: string; code: string }[];
  untracked: string[]; clean: boolean;
};
type GitCommit = { hash: string; author: string; date: string; message: string };
type GitBranch = { name: string; current: boolean };
type GitStash = { index: number; message: string };
type AiCfg = { provider: string; endpoint: string; model: string; key: string };

// Version-control section: status, staging, commits, branches, stash, history.
// Everything goes through backend git commands — no shell needed.
export default function GitPanel({ root, onChanged, ai, fileFilter, onClearFileFilter, onOpenTimeline, git }: {
  root: string;
  onChanged: (opts?: { worktree?: boolean }) => void;
  ai: AiCfg;
  fileFilter?: string | null;
  onClearFileFilter?: () => void;
  /** Open the full per-file timeline (history modal) for the filtered file. */
  onOpenTimeline?: (rel: string) => void;
  /** Version-control preferences from Settings → Git (identity, init branch, confirms). */
  git: GitSettings;
}) {
  const { t } = useT();
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [isRepo, setIsRepo] = useState(true);
  const [log, setLog] = useState<GitCommit[]>([]);
  const [logFilter, setLogFilter] = useState("");
  const [branches, setBranches] = useState<GitBranch[]>([]);
  const [tags, setTags] = useState<{ name: string; date: string }[]>([]);
  const [newTag, setNewTag] = useState("");
  const [stashes, setStashes] = useState<GitStash[]>([]);
  const [msg, setMsg] = useState("");
  const [ccType, setCcType] = useState("");
  const [ccScope, setCcScope] = useState("");

  function composedMsg() {
    const m = msg.trim();
    if (!ccType) return m;
    return `${ccType}${ccScope.trim() ? `(${ccScope.trim()})` : ""}: ${m}`;
  }
  const [newBranch, setNewBranch] = useState("");
  const [showBranch, setShowBranch] = useState(false);
  const [gtab, setGtab] = useState<"changes" | "history" | "branches" | "stash">("changes");
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [review, setReview] = useState("");
  const [err, setErr] = useState("");
  const [diff, setDiff] = useState<{ path: string; staged: boolean; text: string; title?: string } | null>(null);
  const [graph, setGraph] = useState<GraphCommit[] | null>(null);
  const [commitFiles, setCommitFiles] = useState<ChangedFile[] | null>(null);

  // ---- commit graph lane layout ----
  const LANE_COLORS = ["#6b9bff", "#34d399", "#fbbf24", "#c084fc", "#ff8fb3", "#38bdf8"];
  type Rail = { x0: number; y0: number; x1: number; y1: number; c: number };
  type GraphRow = { lane: number; dot: number; rails: Rail[] };
  const graphCommits = useMemo(() => {
    if (!graph) return [];
    const q = logFilter.trim().toLowerCase();
    if (!q) return graph;
    return graph.filter((c) => `${c.message}\n${c.author}\n${c.hash}\n${c.refs.join(" ")}`.toLowerCase().includes(q));
  }, [graph, logFilter]);
  const graphLayout = useMemo<GraphRow[]>(() => {
    const lanes: (string | null)[] = [];
    const colorOf = new Map<string, number>();
    let nextColor = 0;
    const col = (h: string) => {
      let c = colorOf.get(h);
      if (c === undefined) { c = nextColor++ % LANE_COLORS.length; colorOf.set(h, c); }
      return c;
    };
    return graphCommits.map((c) => {
      let lane = lanes.indexOf(c.hash);
      if (lane === -1) {
        const free = lanes.indexOf(null);
        if (free === -1) { lanes.push(c.hash); lane = lanes.length - 1; }
        else { lanes[free] = c.hash; lane = free; }
      }
      const before = [...lanes];
      const dot = col(c.hash);
      lanes[lane] = null;
      c.parents.forEach((p, i) => {
        col(p);
        if (i === 0) lanes[lane] = p;
        else {
          const free = lanes.indexOf(null);
          if (free === -1) lanes.push(p);
          else lanes[free] = p;
        }
      });
      const after = [...lanes];
      const rails: Rail[] = [];
      const w = Math.max(before.length, after.length, 1);
      for (let l = 0; l < w; l++) {
        const b = before[l] ?? null;
        const a = after[l] ?? null;
        if (l === lane) {
          if (b === c.hash) rails.push({ x0: l, y0: 0, x1: l, y1: 0.5, c: dot });
        } else if (b !== null && a !== null && b === a) {
          rails.push({ x0: l, y0: 0, x1: l, y1: 1, c: col(b) });
        } else {
          if (b !== null) rails.push({ x0: l, y0: 0, x1: l, y1: 0.5, c: col(b) });
          if (a !== null) rails.push({ x0: l, y0: 0.5, x1: l, y1: 1, c: col(a) });
        }
      }
      c.parents.forEach((p) => {
        const pl = after.indexOf(p);
        if (pl !== -1) rails.push({ x0: lane, y0: 0.5, x1: pl, y1: 1, c: col(p) });
      });
      return { lane, dot, rails };
    });
  }, [graphCommits]);
  const graphWidth = useMemo(() => {
    let w = 1;
    for (const c of graph ?? []) w = Math.max(w, c.parents.length + 1);
    return Math.min(Math.max(w, 1), 8);
  }, [graph]);

  function refPills(refs: string[]): { label: string; kind: "head" | "br" | "rem" | "tag" }[] {
    const out: { label: string; kind: "head" | "br" | "rem" | "tag" }[] = [];
    for (const r of refs) {
      if (r === "HEAD") { out.push({ label: "HEAD", kind: "head" }); continue; }
      const headArrow = r.startsWith("HEAD -> ");
      const name = headArrow ? r.slice("HEAD -> ".length) : r;
      if (headArrow) out.push({ label: "HEAD", kind: "head" });
      if (name.startsWith("tag: ")) out.push({ label: name.slice(5), kind: "tag" });
      else if (name.includes("/")) out.push({ label: name, kind: "rem" });
      else if (name) out.push({ label: name, kind: "br" });
    }
    return out;
  }

  async function refresh() {
    if (!root) return;
    setErr("");
    try {
      const [s, l, b, st, tg, g] = await Promise.all([
        api.gitStatus(root),
        (fileFilter ? api.gitFileLog(root, fileFilter, 100) : api.gitLog(root, 20)).catch(() => [] as GitCommit[]),
        api.gitBranches(root).catch(() => [] as GitBranch[]),
        api.gitStashList(root).catch(() => [] as GitStash[]),
        api.gitTags(root).catch(() => [] as { name: string; date: string }[]),
        (fileFilter ? Promise.resolve(null) : api.gitGraph(root, 60).catch(() => null)),
      ]);
      setStatus(s);
      setLog(l);
      setBranches(b);
      setStashes(st);
      setTags(tg);
      setGraph(g);
      setIsRepo(true);
    } catch (e: any) {
      if (/not a git repository/.test(String(e))) {
        setIsRepo(false);
        setStatus(null);
      } else {
        setErr(String(e));
      }
    }
  }

  useEffect(() => {
    setDiff(null);
    setCommitFiles(null);
    setMsg("");
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, fileFilter]);

  async function run(fn: () => Promise<unknown>, after: boolean | { worktree: boolean } = true) {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      await fn();
      if (after) {
        await refresh();
        onChanged(typeof after === "object" ? after : undefined);
      }
    } catch (e: any) {
      setErr(String(e));
    } finally {
      setBusy(false);
    }
  }

  /** Commit with the Settings → Git identity (empty = repo git config default). */
  function doCommit() {
    const m = composedMsg();
    run(() => api.gitCommit(root, m, git.authorName || undefined, git.authorEmail || undefined)
      .then(() => { setMsg(""); setCcScope(""); }));
  }

  /** Destructive guard: skip the dialog when Settings → Git confirms are off. */
  function confirmDestructive(message: string, fn: () => void) {
    if (!git.confirmDestructive) { fn(); return; }
    void confirmNative(message).then((ok) => { if (ok) fn(); });
  }

  async function showCommit(c: { hash: string; message: string }) {
    setErr("");
    setCommitFiles(null);
    try {
      const [text, files] = await Promise.all([
        api.gitShow(root, c.hash),
        api.gitCommitFiles(root, c.hash).catch(() => [] as ChangedFile[]),
      ]);
      setDiff({ path: c.hash.slice(0, 7), staged: false, text: text || t("git.noDiff"), title: c.message });
      setCommitFiles(files);
    } catch (e: any) {
      setErr(String(e));
    }
  }

  async function showDiff(path: string, staged: boolean, untracked = false) {
    setErr("");
    setCommitFiles(null);
    try {
      if (untracked) {
        const abs = joinRoot(root, path);
        const text = await api.readFile(abs);
        const lines = text.split("\n").length;
        const head = lines > 400 ? text.split("\n").slice(0, 400).join("\n") + `\n… (${lines - 400} more lines)` : text;
        setDiff({ path, staged, text: head || t("git.emptyFile"), title: t("git.newFileDiff", { n: path }) });
        return;
      }
      const text = await api.gitDiff(root, path, staged);
      setDiff({ path, staged, text: text || t("git.noDiff") });
    } catch (e: any) {
      setErr(String(e));
    }
  }

  async function aiReview() {
    if (reviewBusy) return;
    setReviewBusy(true);
    setErr("");
    try {
      const staged = api.gitDiff(root, undefined, true).catch(() => "");
      const work = api.gitDiff(root, undefined, false).catch(() => "");
      const [s, w] = await Promise.all([staged, work]);
      const target = (s.trim() ? s : w).trim().slice(0, 6000);
      if (!target) {
        setErr(t("git.noChangesForAi"));
        return;
      }
      const answer = await api.aiAsk(
        ai.provider, ai.endpoint, ai.model, ai.key,
        "You are a senior Robot Framework reviewer. Be blunt and specific.",
        `Review this diff. Flag bugs, layering violations (Generic→Pages→Modules / Calls→Actions), fragile locators, missing [Documentation], and test smells. One bullet per issue with file:line. End with a one-line verdict (ship it / needs work).\n\n${target}`,
        { temperature: 0.3 },
      );
      setReview(answer.trim());
    } catch (e: any) {
      setErr(String(e));
    } finally {
      setReviewBusy(false);
    }
  }

  async function aiMessage() {
    if (aiBusy) return;
    setAiBusy(true);
    setErr("");
    try {
      const staged = api.gitDiff(root, undefined, true).catch(() => "");
      const work = api.gitDiff(root, undefined, false).catch(() => "");
      const [s, w] = await Promise.all([staged, work]);
      const target = (s.trim() ? s : w).trim().slice(0, 4000);
      if (!target) {
        setErr(t("git.noChangesForAi"));
        return;
      }
      const answer = await api.aiAsk(
        ai.provider, ai.endpoint, ai.model, ai.key,
        "You write concise git commit messages: one imperative summary line (<72 chars), then optionally a blank line and 2-3 bullets. Output only the message, no fences.",
        `Write a commit message for this diff:\n${target}`
      );
      setMsg(answer.trim());
    } catch (e: any) {
      setErr(String(e));
    } finally {
      setAiBusy(false);
    }
  }

  if (!root) return <div className="muted">{t("git.openProject")}</div>;

  if (!isRepo) {
    return (
      <div>
        <div className="muted" style={{ marginBottom: 6 }}>{t("git.notRepo")}</div>
        {err && <div style={{ color: "var(--red)", fontSize: 12 }}>{err}</div>}
        <button className="primary" disabled={busy} onClick={() => run(() => api.gitInit(root, undefined, git.authorName || undefined, git.authorEmail || undefined, git.defaultBranch || "main"))}>
          {t("git.init")}
        </button>
      </div>
    );
  }

  const changed = (status?.staged.length ?? 0) + (status?.unstaged.length ?? 0) + (status?.untracked.length ?? 0);

  return (
    <div className="git-panel" style={{ minWidth: 0, maxWidth: "100%" }}>
      <div className="git-card git-toolbar" style={{ minWidth: 0, maxWidth: "100%" }}>
        <span className="git-branch-chip" title={t("git.branch")}>⎇ {status?.branch || "…"}</span>
        {(status?.ahead ?? 0) > 0 && <span className="pill">↑{status?.ahead}</span>}
        {(status?.behind ?? 0) > 0 && <span className="pill">↓{status?.behind}</span>}
        {status?.clean ? <span className="pill ok">{t("git.clean")}</span> : <span className="pill bad">{t("git.dirty", { n: changed })}</span>}
        <span style={{ flex: 1 }} />
        <button onClick={refresh} disabled={busy} title={t("common.refresh")}>↻</button>
        <button onClick={() => run(() => api.gitStage(root, []))} disabled={busy || changed === 0} title={t("git.stageAllHint")}>{t("git.stageAll")}</button>
        <button onClick={() => run(() => api.gitUnstage(root, []))} disabled={busy || !(status?.staged.length)} title={t("git.unstageAllHint")}>{t("git.unstageAll")}</button>
        <button onClick={() => run(() => api.gitStashPush(root, undefined), { worktree: true })} disabled={busy || changed === 0} title={t("git.stashHint")}>{t("git.stashBtn")}</button>
        <button onClick={() => run(() => api.gitFetch(root))} disabled={busy} title={t("git.fetchHint")}>{t("git.fetch")}</button>
        <button onClick={() => run(() => api.gitPull(root), { worktree: true })} disabled={busy} title={t("git.pullHint")}>⤓ {t("git.pull")}</button>
        <button onClick={() => run(() => api.gitPush(root))} disabled={busy} title={t("git.pushHint")}>⤒ {t("git.push")}</button>
        <button onClick={() => run(() => api.gitPushUpstream(root))} disabled={busy} title={t("git.pushUpstreamHint")}>⤒⇧</button>
        <button onClick={() => { void confirmNative(t("git.confirmPushTags")).then((ok) => { if (ok) run(() => api.gitPushTags(root)); }); }} disabled={busy} title={t("git.pushTagsHint")}><Tag size={12} style={{ verticalAlign: "-2px" }} /> {t("git.push")}</button>
      </div>
      {err && <div className="git-card" style={{ color: "var(--red)", fontSize: 12 }}>{err}</div>}

      {diff && (
        <div className="git-card git-diff" style={{ minWidth: 0, maxWidth: "100%" }}>
          <div className="row wrap" style={{ justifyContent: "space-between", marginBottom: 6 }}>
            <strong style={{ fontFamily: "var(--mono)", fontSize: 12, minWidth: 0, flex: "1 1 auto", overflowWrap: "anywhere" }}>{diff.title ?? (diff.staged ? t("git.stagedDiff") : t("git.unstagedDiff"))}{diff.title ? "" : ` · ${diff.path}`}</strong>
            <button onClick={() => { setDiff(null); setCommitFiles(null); }} style={{ flex: "none" }}>✕</button>
          </div>
          {!!commitFiles?.length && (
            <div style={{ marginBottom: 6 }}>
              <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>{t("git.changedFiles", { n: commitFiles.length })}</div>
              <div className="git-files">
                {commitFiles.map((f) => (
                  <span key={f.path} className={`git-file-chip st${f.status}`} title={f.old_path ? `${f.old_path} → ${f.path}` : f.path}>
                    {f.status} {f.path}
                  </span>
                ))}
              </div>
            </div>
          )}
          <pre className="log" style={{ maxHeight: 220 }}>{diff.text}</pre>
        </div>
      )}

      <div className="row" style={{ flexWrap: "wrap", flexShrink: 0 }}>
        {(["changes", "history", "branches", "stash"] as const).map((id) => (
          <button key={id} className={gtab === id ? "active" : ""}
            onClick={() => setGtab(id)}
            title={id === "changes" ? t("git.changes") : id === "history" ? t("git.history") : id === "branches" ? t("git.branches") : t("git.stash", { n: stashes.length })}>
            {id === "changes" && <>{t("git.changes")}{changed ? ` (${changed})` : ""}</>}
            {id === "history" && t("git.history")}
            {id === "branches" && t("git.branches")}
            {id === "stash" && t("git.stash", { n: stashes.length })}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", gap: 10, paddingInlineEnd: 2 }}>
      {gtab === "changes" && (
      <>
      <div className="git-card git-commit-box" style={{ flex: "none", minWidth: 0, maxWidth: "100%" }}>
        <div className="row wrap" style={{ marginBottom: 4 }}>
          <select value={ccType} onChange={(e) => setCcType(e.target.value)} title={t("git.ccTypeHint")} style={{ maxWidth: 110, minWidth: 0, flex: "0 1 auto" }}>
            <option value="">{t("git.ccNone")}</option>
            {["feat", "fix", "docs", "style", "refactor", "test", "chore"].map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          {ccType !== "" && (
            <input value={ccScope} onChange={(e) => setCcScope(e.target.value)} placeholder={t("git.ccScopePh")} style={{ flex: "0 1 110px", minWidth: 0, maxWidth: "100%" }} />
          )}
        </div>
        <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t("git.commitPh")}
          style={{ width: "100%", maxWidth: "100%", minWidth: 0 }} disabled={busy}
          onKeyDown={(e) => { if (e.key === "Enter" && msg.trim()) doCommit(); }} />
        <div className="git-commit-actions">
          <button onClick={aiMessage} disabled={aiBusy || busy} title={t("git.aiMessageHint")}>{aiBusy ? "…" : <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Sparkles size={12} /> {t("git.aiMessage")}</span>}</button>
          <button onClick={aiReview} disabled={reviewBusy || busy} title={t("git.aiReviewHint" as any)}>{reviewBusy ? "…" : t("git.aiReview" as any)}</button>
          <button disabled={busy} title={t("git.amendHint")}
            onClick={() => {
              confirmDestructive(t("git.confirmAmend"), () => {
                run(() => api.gitAmend(root, composedMsg() || undefined).then(() => { setMsg(""); setCcScope(""); }));
              });
            }}>
            {t("git.amend")}
          </button>
          <span className="spacer" />
          <button className="primary" disabled={busy || !msg.trim()} onClick={() => doCommit()}>
            {t("git.commit")}
          </button>
        </div>
        {review && (
          <div className="git-card" style={{ borderColor: "var(--accent)", minWidth: 0, maxWidth: "100%" }}>
            <div className="row wrap" style={{ alignItems: "center" }}>
              <strong style={{ fontSize: 12, minWidth: 0, flex: "1 1 auto", overflowWrap: "anywhere" }}>{t("git.aiReviewTitle" as any)}</strong>
              <span style={{ flex: "1 0 auto", minWidth: 8 }} />
              <button onClick={() => { try { void navigator.clipboard.writeText(review).catch(() => copyFallback(review)); } catch { copyFallback(review); } }} title={t("ai.copyAnswer" as any)} style={{ flex: "none" }}>⧉</button>
              <button onClick={() => setReview("")} title={t("common.close")} style={{ flex: "none" }}>✕</button>
            </div>
            <div className="ai-text" dir="auto" style={{ whiteSpace: "pre-wrap", fontSize: 12 }}>{review}</div>
          </div>
        )}
      </div>

      <div className="git-card" style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        <div className="muted git-group-title">{t("git.changes")}{changed ? ` (${changed})` : ""}</div>
        {!changed && <div className="muted">{t("git.cleanTree")}</div>}
      {!!status?.staged.length && (
        <div className="git-group">
          <div className="muted git-group-title">{t("git.staged", { n: status.staged.length })}</div>
          {status.staged.map((f) => (
            <div key={f.path} className="git-row">
              <span className="git-code staged" title={f.code}>{f.code.trim() || "•"}</span>
              <span className="git-path" onClick={() => showDiff(f.path, true)} title={t("git.viewDiff")}>{f.path}</span>
              <button onClick={() => run(() => api.gitUnstage(root, [f.path]))} disabled={busy} title={t("git.unstage")}>−</button>
            </div>
          ))}
        </div>
      )}
      {!!status?.unstaged.length && (
        <div className="git-group">
          <div className="muted git-group-title">{t("git.unstaged", { n: status.unstaged.length })}</div>
          {status.unstaged.map((f) => (
            <div key={f.path} className="git-row">
              <span className="git-code" title={f.code}>{f.code.trim() || "•"}</span>
              <span className="git-path" onClick={() => showDiff(f.path, false)} title={t("git.viewDiff")}>{f.path}</span>
              <button onClick={() => run(() => api.gitStage(root, [f.path]))} disabled={busy} title={t("git.stage")}>+</button>
              <button onClick={() => { confirmDestructive(t("git.confirmDiscard", { n: f.path }), () => { run(() => api.gitDiscard(root, [f.path]), { worktree: true }); }); }} disabled={busy} title={t("git.discard")}><span className="flip-rtl">↩</span></button>
            </div>
          ))}
        </div>
      )}
      {!!status?.untracked.length && (
        <div className="git-group">
          <div className="muted git-group-title">{t("git.untracked", { n: status.untracked.length })}</div>
          {status.untracked.map((p) => (
            <div key={p} className="git-row">
              <span className="git-code" title="??">?</span>
              <span className="git-path" onClick={() => showDiff(p, false, true)} title={t("git.viewNewFile")} style={{ cursor: "pointer" }}>{p}</span>
              <button onClick={() => run(() => api.gitStage(root, [p]))} disabled={busy} title={t("git.stage")}>+</button>
            </div>
          ))}
        </div>
      )}
      </div>
      </>)}
      {gtab === "branches" && (
      <>
        <div className="git-card" style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
          <div className="muted git-group-title">{t("git.branches")}</div>
          {branches.map((b) => (
            <div key={b.name} className={`git-branch${b.current ? " current" : ""}`}>
              <span className={`dot${b.current ? "" : " off"}`}>{b.current ? "●" : "○"}</span>
              <span className="git-path" style={{ cursor: b.current ? "default" : "pointer" }}
                onClick={() => { if (!b.current) run(() => api.gitCheckout(root, b.name, false), { worktree: true }); }}
                title={b.current ? b.name : t("git.switchTo", { n: b.name })}>{b.name}</span>
              {!b.current && (
                <button disabled={busy} title={t("git.deleteBranch", { n: b.name })}
                  onClick={() => { confirmDestructive(t("git.confirmDeleteBranch", { n: b.name }), () => { run(() => api.gitDeleteBranch(root, b.name)); }); }} style={{ padding: "0 4px", display: "inline-flex", alignItems: "center" }}><X size={12} /></button>
              )}
            </div>
          ))}
          <button style={{ marginTop: 6 }} disabled={busy} onClick={() => setShowBranch((s) => !s)}>+ {t("git.newBranch")}</button>
          {showBranch && (
            <div className="row wrap" style={{ marginTop: 6 }}>
              <input value={newBranch} onChange={(e) => setNewBranch(e.target.value)} placeholder={t("git.newBranchPh")}
                style={{ flex: "1 1 120px", minWidth: 0, maxWidth: "100%" }} autoFocus
                onKeyDown={(e) => { if (e.key === "Enter" && newBranch.trim()) { run(() => api.gitCheckout(root, newBranch.trim(), true).then(() => { setNewBranch(""); setShowBranch(false); }), { worktree: true }); } if (e.key === "Escape") setShowBranch(false); }} />
              <button disabled={busy || !newBranch.trim()} onClick={() => run(() => api.gitCheckout(root, newBranch.trim(), true).then(() => { setNewBranch(""); setShowBranch(false); }), { worktree: true })}>{t("common.add")}</button>
            </div>
          )}
        </div>
        <div className="git-card">
          <div className="muted git-group-title">{t("git.tags", { n: tags.length })}</div>
          {tags.map((g) => (
            <div key={g.name} className="git-row">
              <span className="git-hash"><Bookmark size={12} /></span>
              <span className="git-path" style={{ cursor: "default" }} title={g.name}>{g.name}</span>
              {g.date ? <span className="muted" style={{ fontSize: 11 }}>{g.date}</span> : null}
            </div>
          ))}
          <div className="row wrap" style={{ marginTop: 6 }}>
            <input value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder={t("git.newTagPh")} style={{ flex: "1 1 120px", minWidth: 0, maxWidth: "100%", fontSize: 12 }}
              onKeyDown={(e) => { if (e.key === "Enter" && newTag.trim()) { run(() => api.gitCreateTag(root, newTag.trim()).then(() => setNewTag(""))); } }} />
            <button disabled={busy || !newTag.trim()} onClick={() => run(() => api.gitCreateTag(root, newTag.trim()).then(() => setNewTag("")))} title={t("git.createTagHint")}>+ {t("git.tag")}</button>
          </div>
        </div>
        </>)}
        {gtab === "stash" && (
        <>
        <div className="git-card" style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
          <div className="muted git-group-title">{t("git.stash", { n: stashes.length })}</div>
          {!stashes.length && <div className="muted">{t("git.noStash")}</div>}
          {stashes.map((s) => (
            <div key={s.index} className="git-row">
              <span className="git-hash">@{s.index}</span>
              <span className="git-path" style={{ cursor: "default" }} title={s.message}>{s.message || t("git.stashDefault")}</span>
              <button onClick={() => run(() => api.gitStashPop(root), { worktree: true })} disabled={busy} title={t("git.stashPopHint")}><span className="flip-rtl">↩</span></button>
              <button onClick={() => run(() => api.gitStashApply(root, s.index), { worktree: true })} disabled={busy} title={t("git.stashApplyHint")}>⤓</button>
              <button onClick={() => { confirmDestructive(t("git.confirmDropStash"), () => { run(() => api.gitStashDrop(root, s.index)); }); }} disabled={busy} title={t("git.stashDropHint")}>✕</button>
            </div>
          ))}
        </div>
        </>)}
        {gtab === "history" && (
        <>
        <div className="git-card" style={{ flex: 1, minHeight: 0, overflowY: "auto", minWidth: 0, maxWidth: "100%" }}>
          <div className="row wrap" style={{ justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span className="muted git-group-title" style={{ marginBottom: 0, minWidth: 0, flex: "1 1 auto", overflowWrap: "anywhere" }}>{t("git.history")}{graph && !fileFilter ? ` · ${t("git.graph")}` : ""}{fileFilter ? ` — ${fileFilter}` : ""}</span>
            <button disabled={busy} title={t("git.uncommitHint")} style={{ flex: "none" }}
              onClick={() => { confirmDestructive(t("git.confirmUncommit"), () => { run(() => api.gitUncommit(root)); }); }}>
              {t("git.uncommit")}
            </button>
          </div>
          {fileFilter && (
            <span className="row" style={{ gap: 6 }}>
              {onOpenTimeline && git.fileHistory !== false && (
                <button onClick={() => onOpenTimeline(fileFilter)} title={t("fh.pickHint")}>
                  <History size={12} style={{ verticalAlign: "-2px" }} /> {t("cmd.fileHistory")}
                </button>
              )}
              <button onClick={() => onClearFileFilter?.()}>{t("git.showAllHistory")}</button>
            </span>
          )}
          <input value={logFilter} onChange={(e) => setLogFilter(e.target.value)} placeholder={t("git.historyFilterPh")} style={{ width: "100%", maxWidth: "100%", minWidth: 0, marginBottom: 6, fontSize: 12 }} />
          {graph && !fileFilter ? (
            <>
              {!graphCommits.length && <div className="muted">{t("git.noHistory")}</div>}
              <div className="git-graph-list">
              {graphCommits.map((c, i) => {
                const g = graphLayout[i];
                const pills = refPills(c.refs);
                const wpx = graphWidth * 14 + 8;
                return (
                  <div key={c.hash} className="git-commit-row graph" title={`${c.hash}\n${c.author}\n${t("git.viewCommit")}`} onClick={() => showCommit(c)} style={{ cursor: "pointer" }}>
                    <svg className="git-graph" width={wpx} height={52} viewBox={`0 0 ${wpx} 52`}>
                      {g?.rails.map((r, k) => (
                        <line key={k}
                          x1={(r.x0 + 0.5) * 14 + 4} y1={r.y0 * 52} x2={(r.x1 + 0.5) * 14 + 4} y2={r.y1 * 52}
                          stroke={LANE_COLORS[r.c % LANE_COLORS.length]} strokeWidth={2} strokeLinecap="round" />
                      ))}
                      {g && <circle cx={(g.lane + 0.5) * 14 + 4} cy={26}
                        r={5} fill={LANE_COLORS[g.dot % LANE_COLORS.length]} stroke="var(--bg)" strokeWidth={2} />}
                    </svg>
                    <div className="git-commit-body">
                      <div className="git-commit-msg">
                        <span className="git-commit-text">{c.message}</span>
                        {pills.map((p, k) => <span key={k} className={`ref-pill ${p.kind}`}>{p.label}</span>)}
                      </div>
                      <div className="git-commit-meta">
                        <span className="git-hash">{c.hash.slice(0, 7)}</span>
                        <span className="muted">·</span>
                        <span className="muted">{c.date}</span>
                        <span className="muted">·</span>
                        <span className="muted git-author">{c.author}</span>
                        <button title={t("git.revertCommit")} style={{ padding: "0 4px" }}
                          onClick={(e) => { e.stopPropagation(); confirmDestructive(t("git.confirmRevert", { n: c.hash.slice(0, 7) }), () => { run(() => api.gitRevert(root, c.hash), { worktree: true }); }); }}><Undo2 size={12} /></button>
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>
            </>
          ) : (
          <>
          {!log.length && <div className="muted">{t("git.noHistory")}</div>}
          {log.filter((c) => {
            const q = logFilter.trim().toLowerCase();
            return !q || `${c.message}\n${c.author}\n${c.hash}`.toLowerCase().includes(q);
          }).map((c) => (
            <div key={c.hash} className="git-commit-row" title={`${c.hash}\n${c.author}\n${t("git.viewCommit")}`} onClick={() => showCommit(c)} style={{ cursor: "pointer" }}>
              <div className="git-commit-msg">{c.message}</div>
              <div className="git-commit-meta">
                <span className="git-hash">{c.hash.slice(0, 7)}</span>
                <span className="muted">·</span>
                <span className="muted">{c.date}</span>
                <button title={t("git.revertCommit")} style={{ padding: "0 4px" }}
                  onClick={(e) => { e.stopPropagation(); confirmDestructive(t("git.confirmRevert", { n: c.hash.slice(0, 7) }), () => { run(() => api.gitRevert(root, c.hash), { worktree: true }); }); }}><Undo2 size={12} /></button>
              </div>
            </div>
          ))}
          </>
          )}
        </div>
      </>)}
      </div>
    </div>
  );
}
