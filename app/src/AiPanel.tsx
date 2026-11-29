import { useState } from "react";
import { api } from "./api";
import type { Settings } from "./settings";
import { useT } from "./i18n";

// AI panel: BYOK, local-first. Sends only the current file (+ optional
// diagnostics) with the prompt. Keys stay in component memory, never saved.
// All providers go through the backend (system curl) so browser CORS is a
// non-issue — notably for Anthropic.
export default function AiPanel({ settings, currentFile, currentContent, diagnostics, sessionKey, onSessionKey }: {
  settings: Settings; currentFile: string; currentContent: string; diagnostics?: string[];
  sessionKey: string; onSessionKey: (k: string) => void;
}) {
  const { t } = useT();
  const key = sessionKey;
  const setKey = onSessionKey;
  const [prompt, setPrompt] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  const { provider, model, endpoint } = settings.ai;

  async function ask(task: string) {
    if (busy) return;
    setBusy(true);
    setOut(t("ai.thinking"));
    try {
      const ctx = `File: ${currentFile || "(no file open)"}\n${currentContent.slice(0, 4000)}`;
      const diag = diagnostics?.length ? `\nOpen problems:\n${diagnostics.slice(0, 20).join("\n")}` : "";
      const system = "You are a Robot Framework expert helping inside the EasyRF IDE. Be concise. Answer with concrete .robot/.py snippets when useful.";
      const answer = await api.aiAsk(provider, endpoint, model, key, system, `${ctx}${diag}\nTask: ${task}`);
      setOut(answer);
    } catch (e: any) {
      setOut(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <div className="panel-card">
      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
        <strong>{t("side.ai")}</strong>
        <span className="pill">{provider} · {model}</span>
      </div>
      <div style={{ fontSize: 11, color: "var(--muted)", margin: "6px 0" }}>{t("ai.hint")}</div>
      {provider !== "ollama" && (
        <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={t("ai.keyPh")} title={t("ai.keyHint")} style={{ width: "100%", marginBottom: 6 }} />
      )}
      <div className="row" style={{ flexWrap: "wrap", marginBottom: 6 }}>
        <button onClick={() => ask(t("ai.taskExplain"))} disabled={busy} title={t("ai.explainHint")}>{t("ai.explain")}</button>
        <button onClick={() => ask(t("ai.taskReview"))} disabled={busy || !diagnostics?.length} title={t("ai.reviewHint")}>{t("ai.review")}</button>
      </div>
      <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t("ai.promptPh")} style={{ width: "100%", height: 60 }} />
      <div className="row" style={{ marginTop: 6 }}>
      <button onClick={() => prompt.trim() && ask(prompt)} disabled={busy || !prompt.trim()}>{busy ? t("ai.thinking") : t("ai.ask")}</button>
      </div>
      <pre style={{ whiteSpace: "pre-wrap", fontSize: 11 }}>{out}</pre>
      </div>
    </div>
  );
}
