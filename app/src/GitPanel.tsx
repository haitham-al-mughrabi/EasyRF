import { useEffect, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import { confirmNative } from "./dialog";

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
export default function GitPanel({ root, onChanged, ai, fileFilter, onClearFileFilter }: {
  root: string;
  onChanged: () => void;
  ai: AiCfg;
  fileFilter?: string | null;
  onClearFileFilter?: () => void;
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
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [err, setErr] = useState("");
  const [diff, setDiff] = useState<{ path: string; staged: boolean; text: string; title?: string } | null>(null);

  async function refresh() {
    if (!root) return;
    setErr("");
    try {
      const [s, l, b, st, tg] = await Promise.all([
        api.gitStatus(root),
        (fileFilter ? api.gitFileLog(root, fileFilter, 100) : api.gitLog(root, 20)).catch(() => [] as GitCommit[]),
        api.gitBranches(root).catch(() => [] as GitBranch[]),
        api.gitStashList(root).catch(() => [] as GitStash[]),
        api.gitTags(root).catch(() => [] as { name: string; date: string }[]),
      ]);
      setStatus(s);
      setLog(l);
      setBranches(b);
      setStashes(st);
      setTags(tg);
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
    setMsg("");
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, fileFilter]);

  async function run(fn: () => Promise<unknown>, after = true) {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      await fn();
      if (after) {
        await refresh();
        onChanged();
      }
    } catch (e: any) {
      setErr(String(e));
    } finally {
      setBusy(false);
    }
  }

  async function showCommit(c: { hash: string; message: string }) {
    setErr("");
    try {
      const text = await api.gitShow(root, c.hash);
      setDiff({ path: c.hash.slice(0, 7), staged: false, text: text || t("git.noDiff"), title: c.message });
    } catch (e: any) {
      setErr(String(e));
    }
  }

  async function showDiff(path: string, staged: boolean, untracked = false) {
    setErr("");
    try {
      if (untracked) {
        const abs = `${root.replace(/\/$/, "")}/${path.replace(/^\/+/, "")}`;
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
        <button className="primary" disabled={busy} onClick={() => run(() => api.gitInit(root, undefined, undefined, undefined, "main"))}>
          {t("git.init")}
        </button>
      </div>
    );
  }

  const changed = (status?.staged.length ?? 0) + (status?.unstaged.length ?? 0) + (status?.untracked.length ?? 0);

  return (
    <div className="git-panel">
      <div className="row" style={{ flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
        <span className="git-branch-chip" title={t("git.branch")}>⎇ {status?.branch || "…"}</span>
        {(status?.ahead ?? 0) > 0 && <span className="pill">↑{status?.ahead}</span>}
        {(status?.behind ?? 0) > 0 && <span className="pill">↓{status?.behind}</span>}
        {status?.clean ? <span className="pill ok">{t("git.clean")}</span> : <span className="pill bad">{t("git.dirty", { n: changed })}</span>}
        <span style={{ flex: 1 }} />
        <button onClick={refresh} disabled={busy} title={t("common.refresh")}>↻</button>
        <button onClick={() => run(() => api.gitStage(root, []))} disabled={busy || changed === 0} title={t("git.stageAllHint")}>{t("git.stageAll")}</button>
        <button onClick={() => run(() => api.gitUnstage(root, []))} disabled={busy || !(status?.staged.length)} title={t("git.unstageAllHint")}>{t("git.unstageAll")}</button>
        <button onClick={() => run(() => api.gitStashPush(root, undefined))} disabled={busy || changed === 0} title={t("git.stashHint")}>{t("git.stashBtn")}</button>
        <button onClick={() => run(() => api.gitFetch(root))} disabled={busy} title={t("git.fetchHint")}>{t("git.fetch")}</button>
        <button onClick={() => run(() => api.gitPull(root))} disabled={busy} title={t("git.pullHint")}>⤓ {t("git.pull")}</button>
        <button onClick={() => run(() => api.gitPush(root))} disabled={busy} title={t("git.pushHint")}>⤒ {t("git.push")}</button>
        <button onClick={() => run(() => api.gitPushUpstream(root))} disabled={busy} title={t("git.pushUpstreamHint")}>⤒⇧</button>
        <button onClick={() => { void confirmNative(t("git.confirmPushTags")).then((ok) => { if (ok) run(() => api.gitPushTags(root)); }); }} disabled={busy} title={t("git.pushTagsHint")}>⤒🏷</button>
      </div>
      {err && <div style={{ color: "var(--red)", fontSize: 12, marginBottom: 6 }}>{err}</div>}

      <div className="git-commit-box">
        <div className="row" style={{ marginBottom: 4 }}>
          <select value={ccType} onChange={(e) => setCcType(e.target.value)} title={t("git.ccTypeHint")} style={{ maxWidth: 110 }}>
            <option value="">{t("git.ccNone")}</option>
            {["feat", "fix", "docs", "style", "refactor", "test", "chore"].map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          {ccType !== "" && (
            <input value={ccScope} onChange={(e) => setCcScope(e.target.value)} placeholder={t("git.ccScopePh")} style={{ width: 110 }} />
          )}
        </div>
        <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t("git.commitPh")}
          style={{ width: "100%" }} disabled={busy}
          onKeyDown={(e) => { if (e.key === "Enter" && msg.trim()) run(() => api.gitCommit(root, composedMsg()).then(() => { setMsg(""); setCcScope(""); })); }} />
        <div className="git-commit-actions">
          <button onClick={aiMessage} disabled={aiBusy || busy} title={t("git.aiMessageHint")}>{aiBusy ? "…" : `✨ ${t("git.aiMessage")}`}</button>
          <button disabled={busy} title={t("git.amendHint")}
            onClick={() => {
              void confirmNative(t("git.confirmAmend")).then((ok) => {
                if (!ok) return;
                run(() => api.gitAmend(root, composedMsg() || undefined).then(() => { setMsg(""); setCcScope(""); }));
              });
            }}>
            {t("git.amend")}
          </button>
          <span className="spacer" />
          <button className="primary" disabled={busy || !msg.trim()} onClick={() => run(() => api.gitCommit(root, composedMsg()).then(() => { setMsg(""); setCcScope(""); }))}>
            {t("git.commit")}
          </button>
        </div>
      </div>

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
              <button onClick={() => { void confirmNative(t("git.confirmDiscard", { n: f.path })).then((ok) => { if (ok) run(() => api.gitDiscard(root, [f.path])); }); }} disabled={busy} title={t("git.discard")}><span className="flip-rtl">↩</span></button>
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

      {diff && (
        <div className="git-diff">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <strong style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{diff.title ?? (diff.staged ? t("git.stagedDiff") : t("git.unstagedDiff"))}{diff.title ? "" : ` · ${diff.path}`}</strong>
            <button onClick={() => setDiff(null)}>✕</button>
          </div>
          <pre className="log" style={{ maxHeight: 220 }}>{diff.text}</pre>
        </div>
      )}

      <div className="git-cols">
        <div className="git-group">
          <div className="muted git-group-title">{t("git.branches")}</div>
          {branches.map((b) => (
            <div key={b.name} className={`git-branch${b.current ? " current" : ""}`}>
              <span className={`dot${b.current ? "" : " off"}`}>{b.current ? "●" : "○"}</span>
              <span className="git-path" style={{ cursor: b.current ? "default" : "pointer" }}
                onClick={() => { if (!b.current) run(() => api.gitCheckout(root, b.name, false)); }}
                title={b.current ? b.name : t("git.switchTo", { n: b.name })}>{b.name}</span>
              {!b.current && (
                <button disabled={busy} title={t("git.deleteBranch", { n: b.name })}
                  onClick={() => { void confirmNative(t("git.confirmDeleteBranch", { n: b.name })).then((ok) => { if (ok) run(() => api.gitDeleteBranch(root, b.name)); }); }} style={{ padding: "0 4px" }}>✕</button>
              )}
            </div>
          ))}
          <button style={{ marginTop: 4 }} disabled={busy} onClick={() => setShowBranch((s) => !s)}>+ {t("git.newBranch")}</button>
          {showBranch && (
            <div className="row" style={{ marginTop: 4 }}>
              <input value={newBranch} onChange={(e) => setNewBranch(e.target.value)} placeholder={t("git.newBranchPh")}
                style={{ flex: 1, minWidth: 120 }} autoFocus
                onKeyDown={(e) => { if (e.key === "Enter" && newBranch.trim()) { run(() => api.gitCheckout(root, newBranch.trim(), true).then(() => { setNewBranch(""); setShowBranch(false); })); } if (e.key === "Escape") setShowBranch(false); }} />
              <button disabled={busy || !newBranch.trim()} onClick={() => run(() => api.gitCheckout(root, newBranch.trim(), true).then(() => { setNewBranch(""); setShowBranch(false); }))}>{t("common.add")}</button>
            </div>
          )}
        </div>
        <div className="git-group">
          <div className="muted git-group-title">{t("git.tags", { n: tags.length })}</div>
          {tags.map((g) => (
            <div key={g.name} className="git-row">
              <span className="git-hash">🔖</span>
              <span className="git-path" style={{ cursor: "default" }} title={g.name}>{g.name}</span>
              {g.date ? <span className="muted" style={{ fontSize: 11 }}>{g.date}</span> : null}
            </div>
          ))}
          <div className="row" style={{ marginTop: 4 }}>
            <input value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder={t("git.newTagPh")} style={{ flex: 1, minWidth: 100, fontSize: 12 }}
              onKeyDown={(e) => { if (e.key === "Enter" && newTag.trim()) { run(() => api.gitCreateTag(root, newTag.trim()).then(() => setNewTag(""))); } }} />
            <button disabled={busy || !newTag.trim()} onClick={() => run(() => api.gitCreateTag(root, newTag.trim()).then(() => setNewTag("")))} title={t("git.createTagHint")}>+ {t("git.tag")}</button>
          </div>
        </div>
        <div className="git-group">
          <div className="muted git-group-title">{t("git.stash", { n: stashes.length })}</div>
          {!stashes.length && <div className="muted">{t("git.noStash")}</div>}
          {stashes.map((s) => (
            <div key={s.index} className="git-row">
              <span className="git-hash">@{s.index}</span>
              <span className="git-path" style={{ cursor: "default" }} title={s.message}>{s.message || t("git.stashDefault")}</span>
              <button onClick={() => run(() => api.gitStashPop(root))} disabled={busy} title={t("git.stashPopHint")}><span className="flip-rtl">↩</span></button>
              <button onClick={() => run(() => api.gitStashApply(root, s.index))} disabled={busy} title={t("git.stashApplyHint")}>⤓</button>
              <button onClick={() => { void confirmNative(t("git.confirmDropStash")).then((ok) => { if (ok) run(() => api.gitStashDrop(root, s.index)); }); }} disabled={busy} title={t("git.stashDropHint")}>✕</button>
            </div>
          ))}
        </div>
        <div className="git-group">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span className="muted git-group-title">{t("git.history")}{fileFilter ? ` — ${fileFilter}` : ""}</span>
            <button disabled={busy} title={t("git.uncommitHint")}
              onClick={() => { void confirmNative(t("git.confirmUncommit")).then((ok) => { if (ok) run(() => api.gitUncommit(root)); }); }}>
              {t("git.uncommit")}
            </button>
          </div>
          {fileFilter && (
            <button style={{ marginBottom: 4 }} onClick={() => onClearFileFilter?.()}>{t("git.showAllHistory")}</button>
          )}
          <input value={logFilter} onChange={(e) => setLogFilter(e.target.value)} placeholder={t("git.historyFilterPh")} style={{ width: "100%", marginBottom: 4, fontSize: 12 }} />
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
                  onClick={(e) => { e.stopPropagation(); void confirmNative(t("git.confirmRevert", { n: c.hash.slice(0, 7) })).then((ok) => { if (ok) run(() => api.gitRevert(root, c.hash)); }); }}>⏪</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
