import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";
import { aiBackendFor, type Settings } from "./settings";
import { useT } from "./i18n";
import { renderMd } from "./NotesPanel";
import { confirmNative, copyFallback } from "./dialog";

type Msg = { role: "user" | "assistant" | "error"; text: string; time: number };
type Chat = { id: string; title: string; updated: number; messages: Msg[] };

const CHAT_KEY = "easyrf.ai.chats.v1";
const CHAT_CAP = 30;
const MSG_CAP = 200;

function loadChats(root: string): Chat[] {
  try {
    const all = JSON.parse(localStorage.getItem(CHAT_KEY) ?? "{}") as Record<string, Chat[]>;
    const list = all[root];
    if (!Array.isArray(list)) return [];
    return list
      .filter((c) => c && typeof c.id === "string" && Array.isArray(c.messages))
      .map((c) => ({
        id: c.id,
        title: String(c.title || "Chat").slice(0, 80),
        updated: Number(c.updated || Date.now()),
        messages: c.messages
          .filter((m: any) => m && (m.role === "user" || m.role === "assistant" || m.role === "error") && typeof m.text === "string")
          .slice(-MSG_CAP)
          .map((m: any) => ({ role: m.role, text: String(m.text).slice(0, 8000), time: Number(m.time || Date.now()) })),
      }))
      .slice(0, CHAT_CAP);
  } catch {
    return [];
  }
}

function storeChats(root: string, chats: Chat[]) {
  try {
    const all = JSON.parse(localStorage.getItem(CHAT_KEY) ?? "{}") as Record<string, Chat[]>;
    all[root] = chats.slice(0, CHAT_CAP);
    localStorage.setItem(CHAT_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

// AI panel: BYOK, local-first. Sends only the current file (+ optional
// diagnostics, plus the last few turns) with the prompt. Keys stay in
// component memory, never saved.
// All providers go through the backend (system curl) so browser CORS is a
// non-issue — notably for Anthropic.
export default function AiPanel({ settings, root, currentFile, currentContent, diagnostics, sessionKey, onSessionKey, onInsertCode }: {
  settings: Settings; root: string; currentFile: string; currentContent: string; diagnostics?: string[];
  sessionKey: string; onSessionKey: (k: string) => void;
  onInsertCode?: (code: string) => void;
}) {
  const { t } = useT();
  const key = sessionKey;
  const setKey = onSessionKey;
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const [inserted, setInserted] = useState<number | null>(null);
  const [includeDiag, setIncludeDiag] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const genRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const { provider, model, endpoint } = settings.ai;

  const active = useMemo(() => chats.find((c) => c.id === activeId) ?? null, [chats, activeId]);
  const msgs = active?.messages ?? [];

  // Load per-project history; keep one empty draft when there is none.
  useEffect(() => {
    const list = loadChats(root);
    setChats(list);
    setActiveId(list[0]?.id ?? null);
    setBusy(false);
    genRef.current++;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [msgs, busy, activeId]);

  function persist(next: Chat[], nextActive: string | null) {
    setChats(next);
    setActiveId(nextActive);
    storeChats(root, next);
  }

  function ensureActive(): Chat {
    if (active) return active;
    const c: Chat = { id: `${Date.now()}`, title: t("ai.newChat"), updated: Date.now(), messages: [] };
    persist([c, ...chats], c.id);
    return c;
  }

  function pushMsg(chatId: string, m: Msg, title?: string) {
    setChats((prev) => {
      const next = prev.map((c) =>
        c.id === chatId
          ? { ...c, messages: [...c.messages, m].slice(-MSG_CAP), updated: Date.now(), title: title ?? c.title }
          : c,
      );
      storeChats(root, next);
      return next;
    });
  }

  function contextBlock(): string {
    const ctx = `File: ${currentFile || "(no file open)"}\n${currentContent.slice(0, 4000)}`;
    const diag = includeDiag && diagnostics?.length ? `\nOpen problems:\n${diagnostics.slice(0, 20).join("\n")}` : "";
    return `${ctx}${diag}`;
  }

  function historyBlock(excludeTail = 0): string {
    const last = msgs.filter((m) => m.role !== "error").slice(-6, excludeTail || undefined);
    if (!last.length) return "";
    return `\nEarlier in this conversation:\n${last.map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text.slice(0, 800)}`).join("\n")}\n`;
  }

  async function runAsk(chatId: string, userText: string) {
    const myGen = ++genRef.current;
    setBusy(true);
    try {
      const sys = "You are a Robot Framework expert helping inside the EasyRF IDE. Be concise. Answer with concrete .robot/.py snippets when useful.";
      const answer = await api.aiAsk(aiBackendFor(provider), endpoint, model, key, sys, `${contextBlock()}${historyBlock()}\nTask: ${userText}`);
      if (genRef.current !== myGen) return; // stopped or switched away
      pushMsg(chatId, { role: "assistant", text: answer, time: Date.now() });
    } catch (e: any) {
      if (genRef.current !== myGen) return;
      pushMsg(chatId, { role: "error", text: String(e), time: Date.now() });
    } finally {
      if (genRef.current === myGen) setBusy(false);
    }
  }

  async function ask(task: string) {
    const q = task.trim();
    if (busy || !q) return;
    const chat = ensureActive();
    const title = chat.messages.length === 0 ? q.slice(0, 40) : undefined;
    pushMsg(chat.id, { role: "user", text: q, time: Date.now() }, title);
    setPrompt("");
    void runAsk(chat.id, q);
  }

  function stop() {
    genRef.current++;
    setBusy(false);
  }

  function retry() {
    if (busy || !active) return;
    const lastUser = [...active.messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    // Drop a trailing error bubble, keep the question, ask again.
    setChats((prev) => {
      const next = prev.map((c) =>
        c.id === active.id && c.messages.length && c.messages[c.messages.length - 1].role === "error"
          ? { ...c, messages: c.messages.slice(0, -1), updated: Date.now() }
          : c,
      );
      storeChats(root, next);
      return next;
    });
    void runAsk(active.id, lastUser.text);
  }

  function newChat() {
    stop();
    const c: Chat = { id: `${Date.now()}`, title: t("ai.newChat"), updated: Date.now(), messages: [] };
    persist([c, ...chats], c.id);
    setPrompt("");
  }

  function openChat(id: string) {
    if (id === activeId) return;
    stop();
    setActiveId(id);
    setShowHistory(false);
  }

  function deleteChat(id: string) {
    void confirmNative(t("ai.confirmDeleteChat")).then((ok) => {
      if (!ok) return;
      stop();
      const next = chats.filter((c) => c.id !== id);
      persist(next, activeId === id ? (next[0]?.id ?? null) : activeId);
    });
  }

  function exportChat(c: Chat) {
    const lines = [`# ${c.title}`, ""];
    for (const m of c.messages) {
      lines.push(m.role === "user" ? "## You" : m.role === "assistant" ? "## AI" : "## Error", "", m.text, "");
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `easyrf-ai-${new Date(c.updated).toISOString().slice(0, 10)}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function copyAnswer(text: string, i: number) {
    const done = () => {
      setCopied(i);
      setTimeout(() => setCopied((c) => (c === i ? null : c)), 1200);
    };
    try {
      void navigator.clipboard.writeText(text).then(done).catch(() => { copyFallback(text); done(); });
    } catch {
      copyFallback(text);
      done();
    }
  }

  /** First fenced code block, else the whole answer. */
  function codeOf(text: string): string {
    const m = /```(?:\w*\n)?([\s\S]*?)```/.exec(text);
    return (m ? m[1] : text).trim();
  }

  function insertAnswer(text: string, i: number) {
    if (!onInsertCode) return;
    onInsertCode(codeOf(text));
    setInserted(i);
    setTimeout(() => setInserted((c) => (c === i ? null : c)), 1200);
  }

  const QUICKS: { labelKey: string; hintKey: string; taskKey: string; disabled?: boolean }[] = [
    { labelKey: "ai.explain", hintKey: "ai.explainHint", taskKey: "ai.taskExplain" },
    { labelKey: "ai.review", hintKey: "ai.reviewHint", taskKey: "ai.taskReview", disabled: !diagnostics?.length },
    { labelKey: "ai.generate", hintKey: "ai.generateHint", taskKey: "ai.taskGenerate" },
    { labelKey: "ai.writeTest", hintKey: "ai.writeTestHint", taskKey: "ai.taskTest" },
    { labelKey: "ai.fix", hintKey: "ai.fixHint", taskKey: "ai.taskFix", disabled: !diagnostics?.length },
    { labelKey: "ai.document", hintKey: "ai.documentHint", taskKey: "ai.taskDocument" },
  ];

  const lastIsError = msgs.length > 0 && msgs[msgs.length - 1].role === "error";

  return (
    <div className="panel ai-panel">
      <div className="panel-card">
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          <strong>{t("side.ai")}</strong>
          <span className="pill">{provider} · {model}</span>
          <span style={{ flex: 1 }} />
          {!!chats.length && (
            <button
              className={showHistory ? "active" : ""}
              onClick={() => setShowHistory((s) => !s)}
              title={t("ai.historyHint")}
            >
              {t("ai.history")} ({chats.length})
            </button>
          )}
          <button onClick={newChat} disabled={busy} title={t("ai.newChatHint")}>+ {t("ai.newChat")}</button>
        </div>
        {showHistory && !!chats.length && (
          <div className="ai-history">
            {chats.map((c) => (
              <div key={c.id} className={`ai-history-row${c.id === activeId ? " on" : ""}`}>
                <button
                  className="ai-history-open"
                  onClick={() => openChat(c.id)}
                  title={t("ai.openChat")}
                >
                  <b dir="auto">{c.title}</b>
                  <span className="muted">{c.messages.length} · {new Date(c.updated).toLocaleDateString()}</span>
                </button>
                <button onClick={() => exportChat(c)} title={t("ai.exportChatHint")} aria-label={t("ai.exportChatHint")}>⤓</button>
                <button onClick={() => deleteChat(c.id)} title={t("ai.deleteChat")} aria-label={t("ai.deleteChat")} style={{ color: "var(--red)" }}>✕</button>
              </div>
            ))}
          </div>
        )}
        <div style={{ fontSize: 11, color: "var(--muted)", margin: "6px 0" }}>{t("ai.hint")}</div>
        {provider !== "ollama" && provider !== "lmstudio" && (
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={t("ai.keyPh")} title={t("ai.keyHint")} style={{ width: "100%", marginBottom: 6 }} />
        )}
        <div className="ai-actions">
          {QUICKS.map((q) => (
            <button key={q.labelKey} onClick={() => ask(t(q.taskKey as any))} disabled={busy} title={t(q.hintKey as any)}>
              {t(q.labelKey as any)}
            </button>
          ))}
        </div>
        <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, color: "var(--muted)", cursor: "pointer", marginTop: 2 }}>
          <input type="checkbox" checked={includeDiag} onChange={(e) => setIncludeDiag(e.target.checked)} />
          {t("ai.includeDiag")} ({diagnostics?.length ?? 0})
        </label>
      </div>

      <div className="panel-card ai-chat-card">
      <div className="ai-chat" ref={scrollRef}>
        {!msgs.length && (
          <div className="muted" style={{ fontSize: 12, padding: "12px 4px" }}>{t("ai.chatEmpty")}</div>
        )}
        {msgs.map((m, i) => (
          <div key={`${m.time}-${i}`} className={`ai-msg ai-${m.role}`}>
            <div className="ai-who">{m.role === "user" ? t("ai.you") : m.role === "assistant" ? t("ai.assistant") : "⚠"}</div>
            {m.role === "assistant" ? (
              <div className="md-preview" dir="auto" dangerouslySetInnerHTML={renderMd(m.text)} />
            ) : (
              <div className="ai-text" dir="auto">{m.text}</div>
            )}
            {m.role === "assistant" && (
              <div className="row" style={{ marginTop: 6 }}>
                <button onClick={() => copyAnswer(m.text, i)} title={t("snippets.copyHint")}>
                  {copied === i ? t("snippets.copied") : t("ai.copyAnswer")}
                </button>
                {onInsertCode && (
                  <button className="primary" onClick={() => insertAnswer(m.text, i)} title={t("ai.insertHint")}>
                    {inserted === i ? t("ai.inserted") : t("ai.insertCode")}
                  </button>
                )}
              </div>
            )}
            {m.role === "error" && (
              <div className="row" style={{ marginTop: 6 }}>
                <button onClick={retry} disabled={busy} title={t("ai.retryHint")}>{t("ai.retry")}</button>
              </div>
            )}
          </div>
        ))}
        {busy && <div className="muted" style={{ fontSize: 12, padding: "4px 2px" }}>{t("ai.thinking")}</div>}
      </div>
      </div>

      <div className="panel-card ai-composer">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (prompt.trim()) void ask(prompt);
            }
          }}
          placeholder={t("ai.promptPh")}
          rows={3}
          style={{ width: "100%", resize: "vertical" }}
        />
        <div className="row" style={{ marginTop: 6 }}>
          <span className="muted" style={{ fontSize: 11 }}>{t("ai.context", { f: (currentFile || "").split("/").slice(-1)[0] || "—" } as any)}</span>
          <span style={{ flex: 1 }} />
          {!!msgs.length && <button onClick={() => newChat()} disabled={busy} title={t("ai.clearHint")}>{t("ai.clearChat")}</button>}
          {busy ? (
            <button className="danger" onClick={stop} title={t("ai.stopHint")}>{t("ai.stop")}</button>
          ) : (
            <>
              {lastIsError && <button onClick={retry} title={t("ai.retryHint")}>{t("ai.retry")}</button>}
              <button className="primary" onClick={() => prompt.trim() && ask(prompt)} disabled={!prompt.trim()}>
                {t("ai.askShort")}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
