import { useState } from "react";
import type { Settings } from "./settings";

// AI shell (from beginning): BYOK, local-first. Sends only current file + layer + errors.
export default function AiPanel({ settings, currentFile, currentContent }: {
  settings: Settings; currentFile: string; currentContent: string;
}) {
  const [key, setKey] = useState("");
  const [prompt, setPrompt] = useState("");
  const [out, setOut] = useState("");
  const { provider, model, endpoint } = settings.ai;

  async function ask() {
    setOut("thinking…");
    try {
      if (provider === "ollama") {
        const res = await fetch(`${endpoint.replace(/\/$/, "")}/api/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model, prompt: `File: ${currentFile}\n${currentContent.slice(0, 4000)}\nTask: ${prompt}`, stream: false }),
        });
        const j = await res.json();
        setOut(j.response ?? JSON.stringify(j).slice(0, 2000));
      } else {
        setOut(`[${provider}] shell only — configure ${model} at your endpoint; key is kept in session memory, context is current file + layer.`);
      }
    } catch (e: any) {
      setOut(`Endpoint ${endpoint} not reachable (${e}). Start Ollama for offline AI, or change provider in Settings.`);
    }
  }

  return (
    <div style={{ borderTop: "1px solid var(--border)", padding: 8 }}>
      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
        <strong>AI</strong>
        <span className="pill">{provider} · {model}</span>
      </div>
      <div style={{ fontSize: 11, color: "var(--muted)", margin: "2px 0" }}>Change provider/model/endpoint in ⚙ Settings.</div>
      {provider !== "ollama" && (
        <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="API key (session only, never stored)" style={{ width: "100%", margin: "4px 0" }} />
      )}
      <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Generate keyword / explain / fix…" style={{ width: "100%", height: 60 }} />
      <button onClick={ask}>Ask (current file context)</button>
      <pre style={{ whiteSpace: "pre-wrap", fontSize: 11 }}>{out}</pre>
    </div>
  );
}
