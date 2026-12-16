import { useEffect, useMemo, useState } from "react";
import { Check, ClipboardList, Pin, PinOff, Search, Trash2 } from "lucide-react";
import PanelEmpty from "./PanelEmpty";
import { confirmNative } from "./dialog";
import { DEFAULT_SETTINGS, type ClipboardSettings } from "./settings";
import {
  clearClips,
  loadClips,
  removeClip,
  togglePinClip,
  touchClip,
  writeWithoutTrack,
  type ClipItem,
} from "./clipboardHistory";

function timeAgo(ts: number): string {
  const mins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return "";
  }
}

function counts(text: string): string {
  const lines = text.split("\n").length;
  return lines <= 1 ? `${text.length} chars` : `${lines} lines · ${text.length} chars`;
}

function previewOf(text: string, expanded: boolean): string {
  if (expanded) return text;
  const lines = text.split("\n");
  return lines.slice(0, 6).join("\n");
}

// Clipboard: in-app copy history. Auto-captures every copy made inside
// Robo-H (editor Ctrl+C + all Copy buttons via the clipboardHistory hook),
// newest first, pinned on top. Re-copy is silent (no duplicate entry);
// Insert appends the text to the open file via the standard insert pipeline.
// Limits + auto-clear timer come from Settings → Clipboard (passed as prop
// so the status line stays fresh — App re-renders on every settings change).
export default function ClipboardPanel({ settings, onInsert }: {
  settings: ClipboardSettings;
  onInsert: (text: string) => void;
}) {
  const cb = settings ?? DEFAULT_SETTINGS.clipboard;
  const [items, setItems] = useState<ClipItem[]>(() => loadClips());
  const [filter, setFilter] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => setItems(loadClips());
    refresh();
    window.addEventListener("easyrf:clipboard-changed", refresh);
    return () => window.removeEventListener("easyrf:clipboard-changed", refresh);
  }, []);

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    const list = f ? items.filter((c) => c.text.toLowerCase().includes(f)) : [...items];
    list.sort(
      (a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.time - a.time,
    );
    return list;
  }, [items, filter]);

  async function doCopy(c: ClipItem) {
    try {
      await writeWithoutTrack(c.text);
    } catch {
      /* ignore */
    }
    touchClip(c.id);
    setCopiedId(c.id);
    setTimeout(() => setCopiedId((v) => (v === c.id ? null : v)), 1200);
  }

  function doClear() {
    const pinned = items.filter((c) => c.pinned).length;
    void confirmNative(
      pinned
        ? `Clear ${items.length - pinned} unpinned clipping(s)? Pinned ones stay.`
        : `Clear all ${items.length} clipping(s)?`,
    ).then((ok) => {
      if (ok) clearClips(true);
    });
  }

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <ClipboardList size={13} />
        <span style={{ position: "relative", flex: "1 1 140px", minWidth: 0, display: "inline-flex" }}>
          <Search size={12} style={{ position: "absolute", insetInlineStart: 7, top: "50%", transform: "translateY(-50%)", opacity: 0.55 }} />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter clippings…"
            aria-label="Filter clippings"
            style={{ flex: 1, minWidth: 0, maxWidth: "100%", paddingInlineStart: 24 }}
          />
        </span>
        <span className="muted" style={{ fontSize: 12 }}>{items.length} clipping(s)</span>
        <span style={{ flex: 1 }} />
        <button onClick={doClear} disabled={!items.length} title="Clear unpinned clippings (pinned stay)">
          <Trash2 size={12} /> Clear
        </button>
      </div>
      <div className="muted" style={{ fontSize: 12, margin: "0 2px 8px" }}>
        {!cb.enabled
          ? "Recording is paused — enable it in Settings → Clipboard. Existing clippings stay."
          : cb.autoClear
            ? `Auto-captures copies made inside Robo-H. Unpinned clippings older than ${cb.autoClearMinutes}m are auto-cleared (pinned always stay).`
            : "Auto-captures copies made inside Robo-H. Click a card to expand, re-copy, or insert into the open file."}
      </div>
      {!shown.length && (
        <PanelEmpty
          id="clipboard"
          title={items.length ? "No clippings match this filter." : "No clippings yet — copy anything in Robo-H and it lands here."}
          hint={items.length ? undefined : "Select text in the editor and press ⌘/Ctrl+C, or use Copy in Snippets / Variables / Docs."}
          action={items.length ? <button onClick={() => setFilter("")}>Clear filter</button> : undefined}
        />
      )}
      {shown.slice(0, 100).map((c) => {
        const isOpen = expanded === c.id;
        return (
          <div key={c.id} className="panel-card" style={{ minWidth: 0, maxWidth: "100%" }}>
            <div className="row wrap" style={{ alignItems: "center" }}>
              {c.pinned && <Pin size={11} aria-label="Pinned" style={{ color: "var(--accent)" }} />}
              <span className="muted" style={{ fontSize: 11 }} title={new Date(c.time).toLocaleString()}>
                {timeAgo(c.time)}
              </span>
              {c.source && <span className="pill" style={{ fontSize: 10 }}>{c.source}</span>}
              <span className="muted" style={{ fontSize: 11 }}>{counts(c.text)}</span>
              <span style={{ flex: 1 }} />
              <button
                onClick={() => { togglePinClip(c.id); }}
                title={c.pinned ? "Unpin" : "Pin to top"}
                aria-label={c.pinned ? "Unpin" : "Pin to top"}
              >
                {c.pinned ? <PinOff size={12} /> : <Pin size={12} />}
              </button>
              <button
                onClick={() => {
                  void confirmNative("Delete this clipping?").then((ok) => {
                    if (ok) removeClip(c.id);
                  });
                }}
                title="Delete clipping"
                style={{ color: "var(--red)" }}
              >
                ✕
              </button>
            </div>
            <button
              onClick={() => setExpanded(isOpen ? null : c.id)}
              title={isOpen ? "Collapse" : "Expand"}
              style={{
                display: "block", width: "100%", textAlign: "left", background: "none",
                border: "none", padding: 0, marginTop: 6, cursor: "pointer",
              }}
            >
              <pre
                className="log"
                dir="auto"
                style={{
                  maxHeight: isOpen ? 320 : 108, overflow: "auto",
                  fontSize: 11.5, textAlign: "left", whiteSpace: "pre-wrap",
                  overflowWrap: "break-word", margin: 0,
                }}
              >
                {previewOf(c.text, isOpen)}
                {!isOpen && c.text.split("\n").length > 6 ? "\n…" : ""}
              </pre>
            </button>
            <div className="row wrap" style={{ marginTop: 6 }}>
              <button onClick={() => void doCopy(c)} title="Copy back to the system clipboard">
                {copiedId === c.id ? <><Check size={12} /> Copied</> : "Copy"}
              </button>
              <button className="primary" onClick={() => onInsert(c.text)} title="Append to the open file">+ Insert</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
