import { useEffect, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";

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
export default function GitPanel({ root, onChanged, ai }: {
  root: string;
  onChanged: () => void;
  ai: AiCfg;
}) {
  const { t } = useT();
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [isRepo, setIsRepo] = useState(true);
  const [log, setLog] = useState<GitCommit[]>([]);
  const [branches, setBranches] = useState<GitBranch[]>([]);
  const [stashes, setStashes] = useState<GitStash[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [err, setErr] = useState("");
  const [diff, setDiff] = useState<{ path: string; staged: boolean; text: string } | null>(null);

  async function refresh() {
    if (!root) return;
    setErr("");
    try {
      const [s, l, b, st] = await Promise.all([
        api.gitStatus(root),
        api.gitLog(root, 20).catch(() => [] as GitCommit[]),
        api.gitBranches(root).catch(() => [] as GitBranch[]),
        api.gitStashList(root).catch(() => [] as GitStash[]),
      ]);
      setStatus(s);
      setLog(l);
      setBranches(b);
      setStashes(st);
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
  }, [root]);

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

  async function showDiff(path: string, staged: boolean) {
    setErr("");
    try {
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
        <strong title={t("git.branch")}>⎇ {status?.branch || "…"}</strong>
        {(status?.ahead ?? 0) > 0 && <span className="pill">↑{status?.ahead}</span>}
        {(status?.behind ?? 0) > 0 && <span className="pill">↓{status?.behind}</span>}
        {status?.clean ? <span className="pill ok">{t("git.clean")}</span> : <span className="pill bad">{t("git.dirty", { n: changed })}</span>}
        <span style={{ flex: 1 }} />
        <button onClick={refresh} disabled={busy} title={t("common.refresh")}>↻</button>
        <button onClick={() => run(() => api.gitStage(root, []))} disabled={busy || changed === 0} title={t("git.stageAllHint")}>{t("git.stageAll")}</button>
        <button onClick={() => run(() => api.gitStashPush(root, undefined))} disabled={busy || changed === 0} title={t("git.stashHint")}>{t("git.stash")}</button>
        <button onClick={() => run(() => api.gitFetch(root))} disabled={busy} title={t("git.fetchHint")}>{t("git.fetch")}</button>
        <button onClick={() => run(() => api.gitPull(root))} disabled={busy} title={t("git.pullHint")}>⤓ {t("git.pull")}</button>
        <button onClick={() => run(() => api.gitPush(root))} disabled={busy} title={t("git.pushHint")}>⤒ {t("git.push")}</button>
        <button onClick={() => run(() => api.gitPushUpstream(root))} disabled={busy} title={t("git.pushUpstreamHint")}>⤒⇧</button>
      </div>
      {err && <div style={{ color: "var(--red)", fontSize: 12, marginBottom: 6 }}>{err}</div>}

      <div className="row" style={{ marginBottom: 8 }}>
        <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t("git.commitPh")}
          style={{ flex: 1, minWidth: 200 }} disabled={busy}
          onKeyDown={(e) => { if (e.key === "Enter" && msg.trim()) run(() => api.gitCommit(root, msg).then(() => setMsg(""))); }} />
        <button onClick={aiMessage} disabled={aiBusy || busy} title={t("git.aiMessageHint")}>{aiBusy ? "…" : `✨ ${t("git.aiMessage")}`}</button>
        <button className="primary" disabled={busy || !msg.trim()} onClick={() => run(() => api.gitCommit(root, msg).then(() => setMsg("")))}>
          {t("git.commit")}
        </button>
        <button disabled={busy} title={t("git.amendHint")}
          onClick={() => {
            if (!confirm(t("git.confirmAmend"))) return;
            run(() => api.gitAmend(root, msg.trim() || undefined).then(() => setMsg("")));
          }}>
          {t("git.amend")}
        </button>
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
              <button onClick={() => { if (confirm(t("git.confirmDiscard", { n: f.path }))) run(() => api.gitDiscard(root, [f.path])); }} disabled={busy} title={t("git.discard")}>↩</button>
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
              <span className="git-path">{p}</span>
              <button onClick={() => run(() => api.gitStage(root, [p]))} disabled={busy} title={t("git.stage")}>+</button>
            </div>
          ))}
        </div>
      )}

      {diff && (
        <div className="git-diff">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <strong style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{diff.staged ? t("git.stagedDiff") : t("git.unstagedDiff")} · {diff.path}</strong>
            <button onClick={() => setDiff(null)}>✕</button>
          </div>
          <pre className="log" style={{ maxHeight: 220 }}>{diff.text}</pre>
        </div>
      )}

      <div className="git-cols">
        <div className="git-group">
          <div className="muted git-group-title">{t("git.branches")}</div>
          {branches.map((b) => (
            <div key={b.name} className="git-row">
              <span>{b.current ? "●" : "○"}</span>
              <span className="git-path" style={{ cursor: b.current ? "default" : "pointer" }}
                onClick={() => { if (!b.current) run(() => api.gitCheckout(root, b.name, false)); }}
                title={b.current ? b.name : t("git.switchTo", { n: b.name })}>{b.name}</span>
            </div>
          ))}
          <button style={{ marginTop: 4 }} disabled={busy} onClick={() => {
            const name = prompt(t("git.newBranchPh"));
            if (name?.trim()) run(() => api.gitCheckout(root, name.trim(), true));
          }}>+ {t("git.newBranch")}</button>
        </div>
        <div className="git-group">
          <div className="muted git-group-title">{t("git.stash", { n: stashes.length })}</div>
          {!stashes.length && <div className="muted">{t("git.noStash")}</div>}
          {stashes.map((s) => (
            <div key={s.index} className="git-row">
              <span className="git-hash">@{s.index}</span>
              <span className="git-path" style={{ cursor: "default" }}>{s.message || t("git.stashDefault")}</span>
              <button onClick={() => run(() => api.gitStashPop(root))} disabled={busy} title={t("git.stashPopHint")}>↩</button>
              <button onClick={() => { if (confirm(t("git.confirmDropStash"))) run(() => api.gitStashDrop(root, s.index)); }} disabled={busy} title={t("git.stashDropHint")}>✕</button>
            </div>
          ))}
        </div>
        <div className="git-group">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span className="muted git-group-title">{t("git.history")}</span>
            <button disabled={busy} title={t("git.uncommitHint")}
              onClick={() => { if (confirm(t("git.confirmUncommit"))) run(() => api.gitUncommit(root)); }}>
              {t("git.uncommit")}
            </button>
          </div>
          {!log.length && <div className="muted">{t("git.noHistory")}</div>}
          {log.map((c) => (
            <div key={c.hash} className="git-row" title={`${c.hash}\n${c.author}`}>
              <span className="git-hash">{c.hash.slice(0, 7)}</span>
              <span className="git-path" style={{ cursor: "default" }}>{c.message}</span>
              <span className="muted">{c.date}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
