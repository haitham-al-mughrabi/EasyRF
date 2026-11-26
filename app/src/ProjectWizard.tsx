import { useState } from "react";
import { api, type AiProvider } from "./api";

export default function ProjectWizard({ onClose, onCreated }: { onClose: () => void; onCreated: (p: string) => void }) {
  const [dest, setDest] = useState("");

  async function create() {
    if (!dest) return;
    await api.scaffoldNewProject(dest);
    onCreated(dest);
    onClose();
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "#fff", padding: 16, width: 460 }}>
        <h3>New project from template</h3>
        <div style={{ fontSize: 12 }}>Mirrors musaned structure (Browser, root imports). Includes Generic/Utilities/Setup/Listeners + empty Pages/Modules/Calls/Actions/DB.</div>
        <input value={dest} onChange={(e) => setDest(e.target.value)} placeholder="/path/to/new-project" style={{ width: "100%", margin: "8px 0" }} />
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onClose}>Cancel</button>
          <button onClick={create}>Scaffold</button>
        </div>
      </div>
    </div>
  );
}

export function AiProviderSelect({ value, onChange }: { value: AiProvider; onChange: (p: AiProvider) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as AiProvider)}>
      <option value="ollama">Ollama (local)</option>
      <option value="openai">OpenAI</option>
      <option value="anthropic">Anthropic</option>
      <option value="custom">Custom OpenAI-compatible</option>
    </select>
  );
}
