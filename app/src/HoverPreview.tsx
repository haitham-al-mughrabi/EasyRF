import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

// Fast custom hover preview: replaces the slow native `title` tooltips.
// Shows after ~200ms (caller-owned timer) near the hovered element.
//
// Positioning: `x` is the anchor's RIGHT edge (+10px gap, caller-computed),
// so the card normally sits just right of the anchor. When it would
// overflow the viewport it flips to hug the anchor's LEFT edge instead —
// measured from the real card size, never an assumed width, so narrow
// cards stay adjacent to their anchor instead of drifting far away.
export default function HoverPreview({ x, y, anchorLeft, icon, title, lines, hint }: {
  x: number;
  y: number;
  /** Anchor's left edge (for viewport-flip placement); defaults to x - 10. */
  anchorLeft?: number;
  icon?: ReactNode;
  title: string;
  lines?: string[];
  hint?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(() => ({ left: x, top: Math.max(8, y - 10) }));
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const m = 8; // screen margin
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = x;
    if (left + w + m > vw) {
      // Flip to the other side of the anchor, hugging it (10px gap).
      left = (anchorLeft ?? x - 10) - 10 - w;
      if (left < m) left = Math.max(m, vw - w - m); // no room either side: clamp right
    }
    const top = Math.min(Math.max(m, y - 10), Math.max(m, vh - h - m));
    setPos({ left, top });
  }, [x, y, anchorLeft, title, lines, hint]);
  return (
    <div
      ref={ref}
      className="hover-preview"
      style={{ left: pos.left, top: pos.top, maxWidth: 300 }}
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
