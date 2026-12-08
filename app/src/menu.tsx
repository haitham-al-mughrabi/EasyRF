// Shared floating-menu helpers: every context/dock menu in the app should
// stay fully inside the viewport (never slip below the screen edge where the
// user can't reach it). `fitMenu` measures the mounted element and nudges it
// back on-screen; `MenuShell` applies it after every render (content can grow
// when submenus open, so the fit is re-checked each time).
import { useLayoutEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";

export function fitMenu(el: HTMLElement | null) {
  if (!el || typeof window === "undefined") return;
  const m = 8;
  const r = el.getBoundingClientRect();
  if (!r.width && !r.height) return;
  const dx =
    r.right > window.innerWidth - m
      ? window.innerWidth - m - r.right
      : r.left < m
        ? m - r.left
        : 0;
  const dy =
    r.bottom > window.innerHeight - m
      ? window.innerHeight - m - r.bottom
      : r.top < m
        ? m - r.top
        : 0;
  if (!dx && !dy) return;
  const st = el.style;
  if (st.left || st.top) {
    // Fixed menus positioned via inline left/top: shift the anchor itself so
    // the CSS open animation (transform-based) keeps working untouched.
    if (st.left && dx) st.left = `${(parseFloat(st.left) || 0) + dx}px`;
    if (st.top && dy) st.top = `${(parseFloat(st.top) || 0) + dy}px`;
  } else {
    // Absolutely-positioned flyouts (side submenus): nudge via transform.
    st.transform = `translate(${dx}px, ${dy}px)`;
  }
}

export function MenuShell({
  children,
  className,
  style,
  role = "menu",
  ...rest
}: {
  children: ReactNode;
  className: string;
  style?: CSSProperties;
  role?: string;
} & Omit<HTMLAttributes<HTMLDivElement>, "children" | "className" | "style" | "role">) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    fitMenu(ref.current);
  });
  return (
    <div ref={ref} className={className} role={role} style={style} {...rest}>
      {children}
    </div>
  );
}
