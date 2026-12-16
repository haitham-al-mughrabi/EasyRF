// Vendored lucide-animated panel icons (MIT) — see lucideMotionBase.tsx.
// Animation definitions are verbatim upstream; hover any icon to play it.
import { motion, useAnimation } from "motion/react";
import type { Transition, Variants } from "motion/react";
import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  type MouseEvent,
} from "react";
import {
  createMotionIcon,
  motionSvgWrap,
  type LucideMotionHandle,
  type LucideMotionProps,
} from "./lucideMotionBase";

const HOME_PATH_VARIANTS: Variants = {
  normal: { pathLength: 1, opacity: 1 },
  animate: { opacity: [0, 1], pathLength: [0, 1] },
};

export const MotionHome = createMotionIcon("MotionHome", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <motion.path
        animate={controls}
        d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"
        transition={{ duration: 0.6, opacity: { duration: 0.2 } }}
        variants={HOME_PATH_VARIANTS}
      />
    </>,
  ),
);

const WRENCH_ICON_VARIANTS: Variants = {
  normal: { rotate: 0, transition: { duration: 0.25, ease: "easeOut" } },
  animate: {
    rotate: [0, 12, -14, 4, 0],
    transition: { duration: 1.05, times: [0, 0.42, 0.68, 0.88, 1], ease: ["easeInOut", "easeInOut", "easeOut", "easeOut"] },
  },
};

export const MotionWrench = createMotionIcon("MotionWrench", (controls, size) => (
  <motion.svg
    animate={controls}
    fill="none"
    height={size}
    initial="normal"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    style={{ transformOrigin: "90% 10%", transformBox: "fill-box", display: "block" }}
    variants={WRENCH_ICON_VARIANTS}
    viewBox="0 0 24 24"
    width={size}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" />
  </motion.svg>
));

export const MotionBot = createMotionIcon("MotionBot", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M12 8V4H8" />
      <rect height="12" rx="2" width="16" x="4" y="8" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <motion.line
        animate={controls}
        initial="normal"
        variants={{ normal: { y1: 13, y2: 15 }, animate: { y1: [13, 14, 13], y2: [15, 14, 15], transition: { duration: 0.5, ease: "easeInOut", delay: 0.2 } } }}
        x1={15}
        x2={15}
      />
      <motion.line
        animate={controls}
        initial="normal"
        variants={{ normal: { y1: 13, y2: 15 }, animate: { y1: [13, 14, 13], y2: [15, 14, 15], transition: { duration: 0.5, ease: "easeInOut", delay: 0.2 } } }}
        x1={9}
        x2={9}
      />
    </>,
  ),
);

const PLAY_PATH_VARIANTS: Variants = {
  normal: { x: 0, rotate: 0 },
  animate: { x: [0, -1, 2, 0], rotate: [0, -10, 0, 0], transition: { duration: 0.5, times: [0, 0.2, 0.5, 1], stiffness: 260, damping: 20 } },
};

export const MotionPlay = createMotionIcon("MotionPlay", (controls, size) =>
  motionSvgWrap(size,
    <motion.polygon animate={controls} points="6 3 20 12 6 21 6 3" variants={PLAY_PATH_VARIANTS} />,
  ),
);

export const MotionSearch = createMotionIcon("MotionSearch", (controls, size) => (
  <motion.svg
    animate={controls}
    fill="none"
    height={size}
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    transition={{ duration: 1, bounce: 0.3 }}
    variants={{ normal: { x: 0, y: 0 }, animate: { x: [0, 0, -3, 0], y: [0, -4, 0, 0] } }}
    viewBox="0 0 24 24"
    width={size}
    xmlns="http://www.w3.org/2000/svg"
    style={{ display: "block" }}
  >
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </motion.svg>
));

const GITBRANCH_DURATION = 0.3;
const GITBRANCH_CALCULATE_DELAY = (i: number) => (i === 0 ? 0.1 : i * GITBRANCH_DURATION + 0.1);

export const MotionGitBranch = createMotionIcon("MotionGitBranch", (controls, size) =>
  motionSvgWrap(size,
    <>
      <motion.circle
        animate={controls}
        cx="18"
        cy="6"
        r="3"
        transition={{ duration: GITBRANCH_DURATION, delay: GITBRANCH_CALCULATE_DELAY(0), opacity: { delay: GITBRANCH_CALCULATE_DELAY(0) } }}
        variants={{ normal: { pathLength: 1, opacity: 1, transition: { delay: 0 } }, animate: { pathLength: [0, 1], opacity: [0, 1] } }}
      />
      <motion.line
        animate={controls}
        transition={{ duration: GITBRANCH_DURATION, delay: GITBRANCH_CALCULATE_DELAY(1), opacity: { delay: GITBRANCH_CALCULATE_DELAY(1) } }}
        variants={{ normal: { pathLength: 1, pathOffset: 0, opacity: 1, transition: { delay: 0 } }, animate: { pathLength: [0, 1], opacity: [0, 1], pathOffset: [1, 0] } }}
        x1="6"
        x2="6"
        y1="3"
        y2="15"
      />
      <motion.circle
        animate={controls}
        cx="6"
        cy="18"
        r="3"
        transition={{ duration: GITBRANCH_DURATION, delay: GITBRANCH_CALCULATE_DELAY(2), opacity: { delay: GITBRANCH_CALCULATE_DELAY(2) } }}
        variants={{ normal: { pathLength: 1, opacity: 1, transition: { delay: 0 } }, animate: { pathLength: [0, 1], opacity: [0, 1] } }}
      />
      <motion.path
        animate={controls}
        d="M18 9a9 9 0 0 1-9 9"
        transition={{ duration: GITBRANCH_DURATION, delay: GITBRANCH_CALCULATE_DELAY(1), opacity: { delay: GITBRANCH_CALCULATE_DELAY(1) } }}
        variants={{ normal: { pathLength: 1, pathOffset: 0, opacity: 1, transition: { delay: 0 } }, animate: { pathLength: [0, 1], opacity: [0, 1], pathOffset: [1, 0] } }}
      />
    </>,
  ),
);

const HISTORY_ARROW_TRANSITION: Transition = { type: "spring", stiffness: 250, damping: 25 };
const HISTORY_ARROW_VARIANTS: Variants = { normal: { rotate: "0deg" }, animate: { rotate: "-50deg" } };
const HISTORY_HAND_TRANSITION: Transition = { duration: 0.6, ease: [0.4, 0, 0.2, 1] };
const HISTORY_HAND_VARIANTS: Variants = {
  normal: { rotate: 0, originX: "0%", originY: "100%" },
  animate: { rotate: -360, originX: "0%", originY: "100%" },
};
const HISTORY_MINUTE_TRANSITION: Transition = { duration: 0.5, ease: "easeInOut" };
const HISTORY_MINUTE_VARIANTS: Variants = {
  normal: { rotate: 0, originX: "0%", originY: "0%" },
  animate: { rotate: -45, originX: "0%", originY: "0%" },
};

export const MotionHistory = createMotionIcon("MotionHistory", (controls, size) =>
  motionSvgWrap(size,
    <>
      <motion.g animate={controls} transition={HISTORY_ARROW_TRANSITION} variants={HISTORY_ARROW_VARIANTS}>
        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
      </motion.g>
      <motion.line animate={controls} initial="normal" transition={HISTORY_HAND_TRANSITION} variants={HISTORY_HAND_VARIANTS} x1="12" x2="12" y1="12" y2="7" />
      <motion.line animate={controls} initial="normal" transition={HISTORY_MINUTE_TRANSITION} variants={HISTORY_MINUTE_VARIANTS} x1="12" x2="16" y1="12" y2="14" />
    </>,
  ),
);

const GAUGE_DEFAULT_TRANSITION: Transition = { type: "spring", stiffness: 160, damping: 17, mass: 1 };

export const MotionGauge = createMotionIcon("MotionGauge", (controls, size) =>
  motionSvgWrap(size,
    <>
      <motion.path
        animate={controls}
        d="m12 14 4-4"
        transition={GAUGE_DEFAULT_TRANSITION}
        variants={{ animate: { translateX: 0.5, translateY: 3, rotate: 72 }, normal: { translateX: 0, rotate: 0, translateY: 0 } }}
      />
      <path d="M3.34 19a10 10 0 1 1 17.32 0" />
    </>,
  ),
);

const BOOKMARK_VARIANTS: Variants = {
  normal: { scaleY: 1, scaleX: 1 },
  animate: { scaleY: [1, 1.3, 0.9, 1.05, 1], scaleX: [1, 0.9, 1.1, 0.95, 1], transition: { duration: 0.6, ease: "easeOut" } },
};

export const MotionBookmark = createMotionIcon("MotionBookmark", (controls, size) =>
  motionSvgWrap(size,
    <motion.path
      animate={controls}
      d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"
      style={{ originY: 0.5, originX: 0.5 }}
      variants={BOOKMARK_VARIANTS}
    />,
  ),
);

const CHART_LINE_VARIANTS: Variants = {
  normal: { pathLength: 1, opacity: 1 },
  animate: { pathLength: [0, 1], opacity: [0, 1], transition: { delay: 0.15, duration: 0.3, opacity: { delay: 0.1 } } },
};

export const MotionChartLine = createMotionIcon("MotionChartLine", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M3 3v16a2 2 0 0 0 2 2h16" />
      <motion.path animate={controls} d="m7 13 3-3 4 4 5-5" variants={CHART_LINE_VARIANTS} />
    </>,
  ),
);

const LAYERS_DEFAULT_TRANSITION: Transition = { type: "spring", stiffness: 100, damping: 14, mass: 1 };

export const MotionLayers = createMotionIcon(
  "MotionLayers",
  (controls, size) =>
    motionSvgWrap(size,
      <>
        <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
        <motion.path
          animate={controls}
          d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"
          transition={LAYERS_DEFAULT_TRANSITION}
          variants={{ normal: { y: 0 }, firstState: { y: -9 }, secondState: { y: 0 } }}
        />
        <motion.path
          animate={controls}
          d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"
          transition={LAYERS_DEFAULT_TRANSITION}
          variants={{ normal: { y: 0 }, firstState: { y: -5 }, secondState: { y: 0 } }}
        />
      </>,
    ),
  ["firstState", "secondState"],
);

const LAYOUT_RECT_1: Variants = {
  normal: { translateX: 0, translateY: 0 },
  animate: { translateX: [0, 11, 11, 0], translateY: [0, 0, 0, 0], transition: { duration: 0.8, ease: "easeInOut", times: [0, 0.4, 0.6, 1] } },
};
const LAYOUT_RECT_2: Variants = {
  normal: { translateX: 0, translateY: 0 },
  animate: { translateX: [0, 0, 0, 0], translateY: [0, 11, 11, 0], transition: { duration: 0.8, ease: "easeInOut", times: [0, 0.4, 0.6, 1] } },
};
const LAYOUT_RECT_3: Variants = {
  normal: { translateX: 0, translateY: 0 },
  animate: { translateX: [0, -11, -11, 0], translateY: [0, 0, 0, 0], transition: { duration: 0.8, ease: "easeInOut", times: [0, 0.4, 0.6, 1] } },
};
const LAYOUT_RECT_4: Variants = {
  normal: { translateX: 0, translateY: 0 },
  animate: { translateX: [0, 0, 0, 0], translateY: [0, -11, -11, 0], transition: { duration: 0.8, ease: "easeInOut", times: [0, 0.4, 0.6, 1] } },
};

export const MotionLayoutGrid = createMotionIcon("MotionLayoutGrid", (controls, size) =>
  motionSvgWrap(size,
    <>
      <motion.rect animate={controls} height="7" initial="normal" rx="1" variants={LAYOUT_RECT_1} width="7" x="3" y="3" />
      <motion.rect animate={controls} height="7" initial="normal" rx="1" variants={LAYOUT_RECT_2} width="7" x="14" y="3" />
      <motion.rect animate={controls} height="7" initial="normal" rx="1" variants={LAYOUT_RECT_3} width="7" x="14" y="14" />
      <motion.rect animate={controls} height="7" initial="normal" rx="1" variants={LAYOUT_RECT_4} width="7" x="14" y="14" />
    </>,
  ),
);

export const MotionBookText = createMotionIcon("MotionBookText", (controls, size) => (
  <motion.svg
    animate={controls}
    fill="none"
    height={size}
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    variants={{ animate: { scale: [1, 1.04, 1], rotate: [0, -8, 8, -8, 0], y: [0, -2, 0], transition: { duration: 0.6, ease: "easeInOut", times: [0, 0.2, 0.5, 0.8, 1] } }, normal: { scale: 1, rotate: 0, y: 0 } }}
    viewBox="0 0 24 24"
    width={size}
    xmlns="http://www.w3.org/2000/svg"
    style={{ display: "block" }}
  >
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
    <path d="M8 11h8" />
    <path d="M8 7h6" />
  </motion.svg>
));

const COPY_DEFAULT_TRANSITION: Transition = { type: "spring", stiffness: 160, damping: 17, mass: 1 };

export const MotionCopy = createMotionIcon("MotionCopy", (controls, size) =>
  motionSvgWrap(size,
    <>
      <motion.rect
        animate={controls}
        height="14"
        rx="2"
        ry="2"
        transition={COPY_DEFAULT_TRANSITION}
        variants={{ normal: { translateY: 0, translateX: 0 }, animate: { translateY: -3, translateX: -3 } }}
        width="14"
        x="8"
        y="8"
      />
      <motion.path
        animate={controls}
        d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"
        transition={COPY_DEFAULT_TRANSITION}
        variants={{ normal: { x: 0, y: 0 }, animate: { x: 3, y: 3 } }}
      />
    </>,
  ),
);

const DOWNLOAD_ARROW_VARIANTS: Variants = {
  normal: { y: 0 },
  animate: { y: 2, transition: { type: "spring", stiffness: 200, damping: 10, mass: 1 } },
};

export const MotionDownload = createMotionIcon("MotionDownload", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <motion.g animate={controls} variants={DOWNLOAD_ARROW_VARIANTS}>
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" x2="12" y1="15" y2="3" />
      </motion.g>
    </>,
  ),
);

const ROUTE_CIRCLE_TRANSITION: Transition = { duration: 0.3, delay: 0.1, opacity: { delay: 0.15 } };
const ROUTE_CIRCLE_VARIANTS: Variants = {
  normal: { pathLength: 1, opacity: 1 },
  animate: { pathLength: [0, 1], opacity: [0, 1] },
};

export const MotionRoute = createMotionIcon("MotionRoute", (controls, size) =>
  motionSvgWrap(size,
    <>
      <motion.circle animate={controls} cx="6" cy="19" r="3" transition={ROUTE_CIRCLE_TRANSITION} variants={ROUTE_CIRCLE_VARIANTS} />
      <motion.path
        animate={controls}
        d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"
        transition={{ duration: 0.7, delay: 0.5, opacity: { delay: 0.5 } }}
        variants={{ normal: { pathLength: 1, opacity: 1, pathOffset: 0 }, animate: { pathLength: [0, 1], opacity: [0, 1], pathOffset: [1, 0] } }}
      />
      <motion.circle animate={controls} cx="18" cy="5" r="3" transition={ROUTE_CIRCLE_TRANSITION} variants={ROUTE_CIRCLE_VARIANTS} />
    </>,
  ),
);

const LOADER_G_VARIANTS: Variants = {
  normal: { rotate: 0 },
  animate: { rotate: 360, transition: { repeat: Number.POSITIVE_INFINITY, duration: 0.8, ease: "linear" } },
};
const LOADER_DEFAULT_TRANSITION: Transition = { type: "spring", stiffness: 50, damping: 10 };

export const MotionLoaderCircle = createMotionIcon("MotionLoaderCircle", (controls, size) =>
  motionSvgWrap(size,
    <motion.path
      animate={controls}
      d="M21 12a9 9 0 1 1-6.219-8.56"
      style={{ transformOrigin: "12px 12px" }}
      transition={LOADER_DEFAULT_TRANSITION}
      variants={LOADER_G_VARIANTS}
    />,
  ),
);

export const MotionSettings = createMotionIcon("MotionSettings", (controls, size) => (
  <motion.svg
    animate={controls}
    fill="none"
    height={size}
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    transition={{ type: "spring", stiffness: 50, damping: 10 }}
    variants={{ normal: { rotate: 0 }, animate: { rotate: 180 } }}
    viewBox="0 0 24 24"
    width={size}
    xmlns="http://www.w3.org/2000/svg"
    style={{ display: "block" }}
  >
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
    <circle cx="12" cy="12" r="3" />
  </motion.svg>
));

const FOLDER_KANBAN_COLUMNS: Variants = { animate: { transition: { staggerChildren: 0.2 } } };
const FOLDER_KANBAN_COLUMN: Variants = {
  normal: { opacity: 1 },
  animate: { opacity: [1, 0.2, 1], transition: { duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" } },
};

export const MotionFolderKanban = createMotionIcon("MotionFolderKanban", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
      <motion.g animate={controls} initial="normal" variants={FOLDER_KANBAN_COLUMNS}>
        <motion.path d="M8 10v4" variants={FOLDER_KANBAN_COLUMN} />
        <motion.path d="M12 10v2" variants={FOLDER_KANBAN_COLUMN} />
        <motion.path d="M16 10v6" variants={FOLDER_KANBAN_COLUMN} />
      </motion.g>
    </>,
  ),
);

// ---- custom multi-control icons (verbatim upstream logic) ----

const SPARKLE_VARIANTS: Variants = {
  initial: { y: 0, fill: "none" },
  hover: { y: [0, -1, 0, 0], fill: "currentColor", transition: { duration: 1, bounce: 0.3 } },
};
const SPARKLE_STAR_VARIANTS: Variants = {
  initial: { opacity: 1, x: 0, y: 0 },
  blink: () => ({ opacity: [0, 1, 0, 0, 0, 0, 1], transition: { duration: 2, type: "spring", stiffness: 70, damping: 10, mass: 0.4 } }),
};

export const MotionSparkles = forwardRef<LucideMotionHandle, LucideMotionProps>(
  ({ onMouseEnter, onMouseLeave, className, size = 15, strokeWidth: _sw2, color, style, ...rest }, ref) => {
    const sparkleControls = useAnimation();
    const starControls = useAnimation();
    const isControlledRef = useRef(false);
    useImperativeHandle(ref, () => {
      isControlledRef.current = true;
      return {
        startAnimation: () => {
          sparkleControls.start("hover");
          starControls.start("blink", { delay: 1 });
        },
        stopAnimation: () => {
          sparkleControls.start("initial");
          starControls.start("initial");
        },
      };
    }, [sparkleControls, starControls]);
    const handleMouseEnter = useCallback(
      (e: MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) onMouseEnter?.(e);
        else {
          sparkleControls.start("hover");
          starControls.start("blink", { delay: 1 });
        }
      },
      [onMouseEnter, sparkleControls, starControls],
    );
    const handleMouseLeave = useCallback(
      (e: MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) onMouseLeave?.(e);
        else {
          sparkleControls.start("initial");
          starControls.start("initial");
        }
      },
      [sparkleControls, starControls, onMouseLeave],
    );
    void _sw2;
    return (
      <div className={className} style={{ display: "inline-flex", ...style, ...(color ? { color } : null) }} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} {...rest}>
        {motionSvgWrap(size,
          <>
            <motion.path
              animate={sparkleControls}
              d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"
              variants={SPARKLE_VARIANTS}
            />
            <motion.path animate={starControls} d="M20 3v4" variants={SPARKLE_STAR_VARIANTS} />
            <motion.path animate={starControls} d="M22 5h-4" variants={SPARKLE_STAR_VARIANTS} />
            <motion.path animate={starControls} d="M4 17v2" variants={SPARKLE_STAR_VARIANTS} />
            <motion.path animate={starControls} d="M5 18H3" variants={SPARKLE_STAR_VARIANTS} />
          </>,
        )}
      </div>
    );
  },
);
MotionSparkles.displayName = "MotionSparkles";

const HEART_DRAW_VARIANTS: Variants = {
  normal: { pathLength: 1, opacity: 1 },
  hidden: { pathLength: 0, opacity: 0 },
  draw: { pathLength: [0, 1], opacity: [0, 1] },
};
const HEART_PULSE_VARIANTS: Variants = { normal: { scale: 1 }, pulse: { scale: [1, 1.08, 1] } };
const HEART_LINE_VARIANTS: Variants = {
  normal: { pathLength: 1, pathOffset: 0, opacity: 1 },
  animate: { pathLength: [0, 1], pathOffset: [1, 0], opacity: [0, 1] },
};

export const MotionHeartPulse = forwardRef<LucideMotionHandle, LucideMotionProps>(
  ({ onMouseEnter, onMouseLeave, className, size = 15, strokeWidth: _sw3, color, style, ...rest }, ref) => {
    const heartDrawControls = useAnimation();
    const heartPulseControls = useAnimation();
    const lineControls = useAnimation();
    const isControlledRef = useRef(false);
    const startAnimation = useCallback(async () => {
      heartDrawControls.start("hidden", { duration: 0 });
      await lineControls.start("animate", { duration: 0.6, ease: "linear", opacity: { duration: 0.1 } });
      await heartDrawControls.start("draw", { duration: 0.5, ease: "easeOut", opacity: { duration: 0.1 } });
      heartPulseControls.start("pulse", { duration: 0.9, repeat: 1, ease: "easeInOut" });
    }, [heartDrawControls, heartPulseControls, lineControls]);
    const stopAnimation = useCallback(() => {
      heartDrawControls.start("normal", { duration: 0.3 });
      heartPulseControls.start("normal", { duration: 0.3 });
      lineControls.start("normal", { duration: 0.3 });
    }, [heartDrawControls, heartPulseControls, lineControls]);
    useImperativeHandle(ref, () => {
      isControlledRef.current = true;
      return { startAnimation, stopAnimation };
    }, [startAnimation, stopAnimation]);
    const handleMouseEnter = useCallback(
      (e: MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) onMouseEnter?.(e);
        else void startAnimation();
      },
      [startAnimation, onMouseEnter],
    );
    const handleMouseLeave = useCallback(
      (e: MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) onMouseLeave?.(e);
        else stopAnimation();
      },
      [stopAnimation, onMouseLeave],
    );
    void _sw3;
    return (
      <div className={className} style={{ display: "inline-flex", ...style, ...(color ? { color } : null) }} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} {...rest}>
        {motionSvgWrap(size,
          <>
            <motion.g animate={heartPulseControls} style={{ originX: "12px", originY: "12px" }} variants={HEART_PULSE_VARIANTS}>
              <motion.path
                animate={heartDrawControls}
                d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"
                variants={HEART_DRAW_VARIANTS}
              />
            </motion.g>
            <motion.path
              animate={lineControls}
              d="M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"
              variants={HEART_LINE_VARIANTS}
            />
          </>,
        )}
      </div>
    );
  },
);
MotionHeartPulse.displayName = "MotionHeartPulse";
