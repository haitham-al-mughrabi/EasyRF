export default function UsagesModal({ name, hits, onJump, onClose }: {
  name: string;
  hits: { file: string; line: number; preview: string }[];
  onJump: (absFile: string, line: number) => void;
  onClose: () => void;
}) {
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ width: 640 }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 4px" }}>Usages of “{name}” <span className="pill">{hits.length}</span></h3>
        <div className="muted" style={{ marginBottom: 8 }}>Whole-token, case-insensitive matches in .resource / .robot files. Click to jump.</div>
        <div style={{ maxHeight: 380, overflow: "auto" }}>
          {!hits.length && <div className="muted">No usages found — safe to rename or delete.</div>}
          {hits.map((h, i) => (
            <div key={`${h.file}${h.line}${i}`} className="kwrow" onClick={() => { onJump(h.file, h.line); onClose(); }} title={`${h.file}:${h.line}`}>
              <span style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{h.preview || "(empty line)"}</span>
              <div className="src">{h.file}:{h.line}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
          <button onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
