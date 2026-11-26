import { useState } from "react";
import { api } from "./api";

export default function NewKeywordModal({ file, content, onClose, onInserted }: { file: string; content: string; onClose: () => void; onInserted: (f: string) => void }) {
  const [name, setName] = useState("My New Keyword");
  const [args, setArgs] = useState("${arg1}");
  const layer = file.includes("/UI/Generic/") ? "UI/Generic"
    : file.includes("/UI/Pages/") ? "UI/Pages"
    : file.includes("/UI/Modules/") ? "UI/Modules"
    : file.includes("/API/Calls/") ? "API/Calls"
    : file.includes("/API/Actions/") ? "API/Actions"
    : "UI/Pages";

  async function create() {
    const stub = await api.keywordTemplate(layer, name);
    const withArgs = stub.replace("[Arguments]    ${args}", args ? `[Arguments]    ${args}` : "");
    await api.writeFile(file, content.endsWith("\n") ? `${content}${withArgs}\n` : `${content}\n${withArgs}\n`);
    onInserted(file);
    onClose();
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "#fff", padding: 16, width: 420 }}>
        <h3>New Keyword → {layer}</h3>
        <div style={{ fontSize: 12, color: "#666" }}>{file}</div>
        <input value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%", margin: "8px 0" }} />
        <input value={args} onChange={(e) => setArgs(e.target.value)} placeholder="${arg1}" style={{ width: "100%", marginBottom: 8 }} />
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onClose}>Cancel</button>
          <button onClick={create}>Create in file</button>
        </div>
      </div>
    </div>
  );
}
