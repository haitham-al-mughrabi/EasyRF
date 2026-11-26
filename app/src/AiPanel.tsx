import { useState } from "react";
import { AiProviderSelect } from "./ProjectWizard";
import type { AiProvider } from "./api";

// AI shell (from beginning): BYOK, local-first. Sends only current file + layer + errors.
export default function AiPanel({ currentFile, currentContent }: { currentFile: string; currentContent: string }) {
  const [provider, setProvider] = useState<AiProvider>("ollama");
  const [key, setKey] = useState("");
  const [prompt, setPrompt] = useState("");
  const [out, setOut] = useState("");

  async function ask() {
    setOut("thinking…");
    try {
      if (provider === "ollama") {
        const res = await fetch("http://localhost:11434/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: "llama3.1", prompt: `File: ${currentFile}\n${currentContent.slice(0, 4000)}\nTask: ${prompt}`, stream: false }),
        });
        const j = await res.json();
        setOut(j.response ?? JSON.stringify(j).slice(0, 2000));
      } else {
        setOut("Cloud providers: paste key to enable. Shell only — wire your endpoint here; context is current file + layer, never the whole repo.");
      }
    } catch (e: any) {
      setOut(`Ollama not reachable (${e}). Start it for offline AI, or switch provider + key.`);
    }
  }

  return (
    <div style={{ borderTop: "1px solid #ddd", padding: 8 }}>
      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
        <strong>AI</strong>
        <AiProviderSelect value={provider} onChange={setProvider} />
      </div>
      {provider !== "ollama" && (
        <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="API key (stored in session only)" style={{ width: "100%", margin: "4px 0" }} />
      )}
      <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Generate keyword / explain / fix…" style={{ width: "100%", height: 60 }} />
      <button onClick={ask}>Ask (current file context)</button>
      <pre style={{ whiteSpace: "pre-wrap", fontSize: 11 }}>{out}</pre>
    </div>
  );
}
