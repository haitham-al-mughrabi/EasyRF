// Vendored lucide-animated icons (MIT © Dmytro / pqoqubbw).
// Source: https://lucide-animated.com (per-icon shadcn registry JSON).
// Each icon below keeps its upstream animation definition verbatim
// (variants, transitions, paths) — only the wrapper is normalized:
// no `@/lib/utils` dep, `size` everywhere, `color` via currentColor.
// Hover the icon to play it; refs expose start/stopAnimation handles.
import { motion, useAnimation } from "motion/react";
import type { Transition, Variants } from "motion/react";
export type { Transition, Variants };

/** Animation controls type (mirrors useAnimation's return). */
export type MotionControls = ReturnType<typeof useAnimation>;
import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

export interface LucideMotionHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

export interface LucideMotionProps extends HTMLAttributes<HTMLDivElement> {
  size?: number | string;
  /** Accepted for Lucide-compatible API; baked into each icon's artwork. */
  strokeWidth?: number | string;
  color?: string;
}

type EnterSpec = string | string[];

/**
 * Shared shell for every vendored icon: hover plays `enter`, leave plays
 * `leave`. Pass an array (e.g. ["firstState", "secondState"]) for icons
 * whose upstream hover runs a sequence.
 */
export function createMotionIcon(
  displayName: string,
  renderSvg: (controls: MotionControls, size: number) => ReactNode,
  enter: EnterSpec = "animate",
  leave = "normal",
) {
  const Cmp = forwardRef<LucideMotionHandle, LucideMotionProps>(
    ({ onMouseEnter, onMouseLeave, className, size = 15, strokeWidth: _sw, color, style, ...rest }, ref) => {
      const px = typeof size === "number" ? size : Number(size) || 15;
      const controls = useAnimation();
      const isControlledRef = useRef(false);
      const runSeq = useCallback(
        async (seq: EnterSpec) => {
          if (Array.isArray(seq)) {
            for (const s of seq) await controls.start(s);
          } else {
            await controls.start(seq);
          }
        },
        [controls],
      );
      useImperativeHandle(
        ref,
        () => {
          isControlledRef.current = true;
          return {
            startAnimation: () => {
              void runSeq(enter);
            },
            stopAnimation: () => {
              void controls.start(leave);
            },
          };
        },
        [controls, runSeq, enter, leave],
      );
      const handleMouseEnter = useCallback(
        (e: MouseEvent<HTMLDivElement>) => {
          if (isControlledRef.current) onMouseEnter?.(e);
          else void runSeq(enter);
        },
        [runSeq, enter, onMouseEnter],
      );
      const handleMouseLeave = useCallback(
        (e: MouseEvent<HTMLDivElement>) => {
          if (isControlledRef.current) onMouseLeave?.(e);
          else void controls.start(leave);
        },
        [controls, leave, onMouseLeave],
      );
      void _sw;
      return (
        <div
          className={className}
          style={{ display: "inline-flex", ...style, ...(color ? { color } : null) }}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          {...rest}
        >
          {renderSvg(controls, px)}
        </div>
      );
    },
  );
  Cmp.displayName = displayName;
  return Cmp;
}

/** Inline-flex svg shell shared by icon bodies (size + currentColor). */
export function motionSvgWrap(size: number | string, children: ReactNode, extra?: { viewBox?: string; fill?: string }) {
  return (
    <svg
      fill={extra?.fill ?? "none"}
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox={extra?.viewBox ?? "0 0 24 24"}
      width={size}
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: "block" }}
    >
      {children}
    </svg>
  );
}

export type { CSSProperties };
