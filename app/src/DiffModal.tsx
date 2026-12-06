// Diff modal: compare buffer vs disk vs HEAD using Monaco diffEditor.
import { DiffEditor } from "@monaco-editor/react";
import { useEffect, useState } from "react";
import { api } from "./api";
import { stripRootPrefix } from "./paths";

export default function DiffModal({ file, root, buffer, onClose, theme }: { file: string; root: string; buffer: string; onClose: () => void; theme: string }) {
  const [left, setLeft] = useState<string>("(loading…)");
  const [right, setRight] = useState<string>(buffer ?? "");
  const [mode, setMode] = useState<"disk" | "head">("disk");

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        if (mode === "disk") {
          const disk = await api.readFile(file);
          if (alive) { setLeft(disk ?? ""); setRight(buffer ?? ""); }
        } else {
          // HEAD via git show (rel computed from project root).
          const base = (root && stripRootPrefix(root, file) !== file ? root : file.split("/").slice(0, -1).join("/") || "/").replace(/\/$/, "");
          const rel = stripRootPrefix(base, file) || file.split("/").slice(-1)[0];
          const res = await api.runShell(base, `git show HEAD:"${rel.replace(/"/g, "")}"`);
          if (alive) {
            if (res.code === 0 && res.output) { setLeft(res.output); setRight(buffer ?? ""); }
            else { setLeft(`(no HEAD version: ${res.output.slice(0, 200)})`); setRight(buffer ?? ""); }
          }
        }
      } catch (e: any) {
        if (alive) { setLeft(`(diff unavailable: ${String(e).slice(0, 200)})`); setRight(buffer ?? ""); }
      }
    })();
    return () => { alive = false; };
  }, [file, root, buffer, mode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ width: 900, maxWidth: "96vw", height: "80vh", display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ marginBottom: 8 }}>
          <strong>Diff — {file.split("/").slice(-1)[0]}</strong>
          <span style={{ flex: 1 }} />
          <button className={mode === "disk" ? "active" : ""} onClick={() => setMode("disk")}>Buffer vs Disk</button>
          <button className={mode === "head" ? "active" : ""} onClick={() => setMode("head")}>Buffer vs HEAD</button>
          <button onClick={onClose}>Close</button>
        </div>
        <div style={{ flex: 1, minHeight: 0 }}>
          <DiffEditor height="100%" theme={theme} language="robotframework" original={left} modified={right}
            options={{ readOnly: true, renderSideBySide: true, automaticLayout: true, minimap: { enabled: false } } as any}
            beforeMount={() => {}} onMount={() => {}} />
        </div>
      </div>
    </div>
  );
}
