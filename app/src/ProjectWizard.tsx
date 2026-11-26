import { useMemo, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { api, type AiProvider } from "./api";

const TEMPLATE_TREE = [
  "POM/Locators/Shared/",
  "POM/Keywords/UI/{Generic,Pages/Shared,Modules}",
  "POM/Keywords/API/{Calls/Shared,Actions}",
  "POM/Keywords/DB/",
  "Libraries/{Keywords,Utilities,Variables,Scripts}",
  "Resources/{Variables/*,Configurations,DataSources,Setup,Downloads,Uploads}",
  "Utilities/ · Tests/Smoke.robot · Results/ · robot.toml · robot.args",
];

function slugify(name: string) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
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

export default function ProjectWizard({ onClose, onCreated }: { onClose: () => void; onCreated: (p: string) => void }) {
  const [name, setName] = useState("my-automation");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const dest = useMemo(() => {
    const slug = slugify(name) || "untitled";
    if (!location) return "";
    return `${location.replace(/[/\\]+$/, "")}/${slug}`;
  }, [name, location]);

  async function browse() {
    // Native picker only exists inside the Tauri window, not a plain browser tab.
    if (!("__TAURI_INTERNALS__" in window || "__TAURI__" in window)) {
      setError("Native picker needs the Tauri app (run: cd app && npm run tauri dev) — or type the path manually.");
      return;
    }
    try {
      const dir = await open({ directory: true, multiple: false, title: "Choose project location" });
      if (typeof dir === "string" && dir) setLocation(dir);
    } catch (e: any) {
      setError(`Picker failed: ${String(e?.message ?? e)}. Type the path manually.`);
    }
  }

  async function create(openAfter = true) {
    if (!dest) return;
    setBusy(true);
    setError("");
    try {
      await api.scaffoldNewProject(dest);
      if (openAfter) onCreated(dest);
      onClose();
    } catch (e: any) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-back">
      <div className="modal" style={{ width: 540 }}>
        <h3 style={{ margin: "0 0 4px" }}>New project from template</h3>
        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
          Musaned structure (Browser, root imports). Existing non-empty folders are refused — open them instead.
        </div>

        <label style={{ fontSize: 12 }}>Project name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="my-automation" />

        <label style={{ fontSize: 12 }}>Location (parent folder)</label>
        <div className="row">
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="/path/to/parent" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
          <button onClick={browse}>Browse…</button>
        </div>

        <div style={{ fontSize: 12, margin: "8px 0", fontFamily: "var(--mono)", color: dest ? "var(--text)" : "var(--muted)" }}>
          will create: {dest || "— pick a location —"}
        </div>

        <details style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
          <summary>Template contents</summary>
          {TEMPLATE_TREE.map((t) => <div key={t} style={{ fontFamily: "var(--mono)" }}>{t}</div>)}
        </details>

        {error && (
          <div style={{ fontSize: 12, color: "var(--red)", marginBottom: 8 }}>
            {error}
            {/not empty/.test(error) && dest && (
              <div style={{ marginTop: 4 }}>
                <button onClick={() => { onCreated(dest.replace(/\/[^/]+$/, "")); onClose(); }}>Open parent instead</button>
              </div>
            )}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onClose}>Cancel</button>
          <button className="primary" disabled={!dest || busy} onClick={() => create(true)}>
            {busy ? "Scaffolding…" : "Scaffold & Open"}
          </button>
        </div>
      </div>
    </div>
  );
}
