import type { ReactNode } from "react";

// Fast custom hover preview: replaces the slow native `title` tooltips.
// Shows after ~200ms (caller-owned timer) near the hovered row, flipping
// to the other side when it would overflow the viewport.
export default function HoverPreview({ x, y, icon, title, lines, hint }: {
  x: number;
  y: number;
  icon?: ReactNode;
  title: string;
  lines?: string[];
  hint?: string;
}) {
  const W = 300;
  const H = 190;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const left = x + W + 12 > vw ? Math.max(8, x - W - 12) : x;
  const top = Math.min(Math.max(8, y - 10), Math.max(8, vh - H));
  return (
    <div
      className="hover-preview"
      style={{ left, top, maxWidth: W }}
      role="tooltip"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="hover-preview-head">
        {icon}
        <b className="hover-preview-title" dir="auto">{title}</b>
      </div>
      {lines && lines.length > 0 && (
        <div className="hover-preview-lines">
          {lines.map((l, i) => (
            <div key={i} className="hover-preview-line" dir="auto">{l}</div>
          ))}
        </div>
      )}
      {hint && <div className="hover-preview-hint">{hint}</div>}
    </div>
  );
}
