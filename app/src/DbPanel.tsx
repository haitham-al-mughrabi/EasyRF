import { useEffect, useState } from "react";
import { Database } from "lucide-react";

type DbProfile = { name: string; kind: string; dsn: string };
const LS_KEY = "easyrf.db.profiles.v1";

function loadProfiles(): DbProfile[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((p) => p && typeof p.name === "string") : [];
  } catch {
    return [];
  }
}

// DB explorer: connection profiles (kept locally, never in the repo) plus
// a query editor that emits a ready-to-paste DatabaseLibrary snippet.
// Copy → paste into any *** Keywords *** block; no credentials on disk.
export default function DbPanel({ onInsert }: {
  onInsert: (text: string) => void;
}) {
  const [profiles, setProfiles] = useState<DbProfile[]>(loadProfiles);
  const [active, setActive] = useState("");
  const [query, setQuery] = useState("SELECT id, name FROM users LIMIT 10;");
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState("");
  const [dsn, setDsn] = useState("");

  useEffect(() => {
    try { localStorage.setItem(LS_KEY, JSON.stringify(profiles)); } catch { /* ignore */ }
    if (active && !profiles.some((p) => p.name === active)) setActive("");
  }, [profiles, active]);

  function addProfile() {
    const n = name.trim();
    if (!n || profiles.some((p) => p.name === n)) return;
    setProfiles((p) => [...p, { name: n, kind: "postgres", dsn: dsn.trim() }]);
    setName(""); setDsn("");
    setActive(n);
  }

  function snippet(): string {
    const p = profiles.find((x) => x.name === active);
    const conn = p?.dsn ? `    Connect To Database    psycopg2    ${p.dsn}\n` : "    # Connect To Database    psycopg2    ${DSN}\n";
    const q = query.trim().replace(/\n/g, "\n    ...    ") || "SELECT 1;";
    return `${conn}    @{rows}    Query    ${q}\n    Log    @{rows}\n    Disconnect From Database`;
  }

  async function copySnippet() {
    const s = snippet();
    try { await navigator.clipboard.writeText(s); }
    catch { /* clipboard unavailable — insert still works */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <Database size={13} />
        <b style={{ fontSize: 12 }}>Connections ({profiles.length})</b>
        <span style={{ flex: 1 }} />
        <button onClick={() => onInsert(snippet())} title="Insert the RF snippet into the editor">+ Insert RF</button>
        <button onClick={() => void copySnippet()} title="Copy the RF snippet">{copied ? "Copied " : "⧉ Copy"}</button>
      </div>
      <div className="panel-card">
        <div className="row">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Profile name (e.g. staging)" style={{ width: 150 }} />
          <input value={dsn} onChange={(e) => setDsn(e.target.value)} placeholder="DSN (kept in this machine only)" style={{ flex: 1 }} dir="ltr" />
          <button onClick={addProfile} disabled={!name.trim()}>Add</button>
        </div>
        {!!profiles.length && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
            {profiles.map((p) => (
              <span key={p.name} className="pill" style={p.name === active ? { outline: "1px solid var(--accent)" } : undefined}>
                <button onClick={() => setActive(p.name)} title={p.dsn || "no DSN saved"} style={{ fontWeight: p.name === active ? "bold" : undefined }}>{p.name}</button>
                <button style={{ marginInlineStart: 4 }} onClick={() => setProfiles((l) => l.filter((x) => x.name !== p.name))} title="Delete profile">✕</button>
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="panel-card">
        <b style={{ fontSize: 12 }}>Query → Robot snippet</b>
        <textarea value={query} onChange={(e) => setQuery(e.target.value)} rows={4} dir="ltr"
          style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} spellCheck={false} />
        <pre className="src" dir="ltr" style={{ whiteSpace: "pre-wrap", fontSize: 11 }}>{snippet()}</pre>
        <div className="muted" style={{ fontSize: 11 }}>Needs <span dir="ltr">DatabaseLibrary + driver</span> (e.g. <span dir="ltr">pip install robotframework-databaselibrary psycopg2-binary</span>).</div>
      </div>
    </div>
  );
}
