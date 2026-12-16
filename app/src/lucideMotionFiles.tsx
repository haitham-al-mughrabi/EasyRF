// Vendored lucide-animated file/folder icons (MIT) — see lucideMotionBase.tsx.
// Animation definitions (variants, transitions, paths) are verbatim upstream;
// only the wrapper shell is normalized. Hover any icon to play it.
import { motion } from "motion/react";
import type { Variants } from "motion/react";
import { createMotionIcon, motionSvgWrap } from "./lucideMotionBase";

// ---- folders ----

const FOLDER_ROOT_VARIANTS: Variants = {
  normal: { opacity: 0.6 },
  animate: {
    opacity: [0.6, 1, 0.3, 0.6],
    transition: { duration: 0.8, ease: "easeInOut", repeat: Number.POSITIVE_INFINITY },
  },
};

export const MotionFolderRoot = createMotionIcon("MotionFolderRoot", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
      <motion.circle animate={controls} cx="12" cy="13" r="2" variants={FOLDER_ROOT_VARIANTS} />
      <motion.path animate={controls} d="M12 15v5" variants={FOLDER_ROOT_VARIANTS} />
    </>,
  ),
);

const FOLDER_OPEN_VARIANTS: Variants = {
  normal: { rotate: 0 },
  animate: { rotate: [0, -8, 6, -4, 0], transition: { ease: "easeInOut", rotate: { duration: 0.6 } } },
};

export const MotionFolderOpen = createMotionIcon("MotionFolderOpen", (controls, size) => (
  <motion.svg
    animate={controls}
    fill="none"
    height={size}
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    style={{ transformOrigin: "12px 12px", display: "block" }}
    variants={FOLDER_OPEN_VARIANTS}
    viewBox="0 0 24 24"
    width={size}
    xmlns="http://www.w3.org/2000/svg"
  >
    <motion.path
      animate={controls}
      d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"
      initial="normal"
      style={{ transformOrigin: "12px 12px" }}
      variants={FOLDER_OPEN_VARIANTS}
    />
  </motion.svg>
));

const FOLDER_CHECK_VARIANTS: Variants = {
  normal: { pathLength: 1, opacity: 1, transition: { duration: 0.3 } },
  animate: {
    pathLength: [0, 1],
    opacity: [0, 1],
    transition: { pathLength: { duration: 0.4, ease: "easeInOut" }, opacity: { duration: 0.4, ease: "easeInOut" } },
  },
};

export const MotionFolderCheck = createMotionIcon("MotionFolderCheck", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
      <motion.path
        animate={controls}
        d="m9 13 2 2 4-4"
        initial="normal"
        style={{ transformOrigin: "center" }}
        variants={FOLDER_CHECK_VARIANTS}
      />
    </>,
  ),
);

const FOLDER_ARCHIVE_BLINK: Variants = {
  normal: { opacity: 1 },
  animate: { opacity: [1, 0, 1], transition: { duration: 0.6, ease: "easeInOut" } },
};

export const MotionFolderArchive = createMotionIcon("MotionFolderArchive", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M20.9 19.8A2 2 0 0 0 22 18V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h5.1" />
      <motion.g animate={controls} initial="normal" variants={FOLDER_ARCHIVE_BLINK}>
        <circle cx="15" cy="19" r="2" />
        <path d="M15 11v-1" />
        <path d="M15 17v-2" />
      </motion.g>
    </>,
  ),
);

const FOLDER_DOWN_ARROW_VARIANTS: Variants = { normal: { y: 0 }, animate: { y: [0, 2, 0] } };

export const MotionFolderDown = createMotionIcon("MotionFolderDown", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
      <motion.g
        animate={controls}
        initial="normal"
        transition={{ times: [0, 0.4, 1], duration: 0.5 }}
        variants={FOLDER_DOWN_ARROW_VARIANTS}
      >
        <path d="M12 10v6" />
        <path d="m15 13-3 3-3-3" />
      </motion.g>
    </>,
  ),
);

const FOLDER_UP_ARROW_VARIANTS: Variants = { normal: { y: 0 }, animate: { y: [0, -2, 0] } };

export const MotionFolderUp = createMotionIcon("MotionFolderUp", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
      <motion.g
        animate={controls}
        initial="normal"
        transition={{ times: [0, 0.4, 1], duration: 0.5 }}
        variants={FOLDER_UP_ARROW_VARIANTS}
      >
        <path d="M12 10v6" />
        <path d="m9 13 3-3 3 3" />
      </motion.g>
    </>,
  ),
);

const FOLDER_CODE_VARIANTS: Variants = {
  normal: { x: 0, rotate: 0, opacity: 1 },
  animate: (direction: number) => ({
    x: [0, direction * 2, 0],
    rotate: [0, direction * -8, 0],
    opacity: 1,
    transition: { duration: 0.5, ease: "easeInOut" },
  }),
};

export const MotionFolderCode = createMotionIcon("MotionFolderCode", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z" />
      <motion.path animate={controls} custom={-1} d="M10 10.5 8 13l2 2.5" initial="normal" variants={FOLDER_CODE_VARIANTS} />
      <motion.path animate={controls} custom={1} d="m14 10.5 2 2.5-2 2.5" initial="normal" variants={FOLDER_CODE_VARIANTS} />
    </>,
  ),
);

const FOLDER_GIT_COMMIT_VARIANTS: Variants = {
  normal: { pathLength: 1, opacity: 1 },
  animate: (custom: number) => ({
    pathLength: [0, 1],
    opacity: [0, 1],
    transition: { delay: 0.15 * custom, opacity: { delay: 0.1 * custom } },
  }),
};

export const MotionFolderGit = createMotionIcon("MotionFolderGit", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
      <motion.circle animate={controls} custom={1} cx="12" cy="13" r="2" variants={FOLDER_GIT_COMMIT_VARIANTS} />
      <motion.path animate={controls} custom={2} d="M14 13h3" variants={FOLDER_GIT_COMMIT_VARIANTS} />
      <motion.path animate={controls} custom={0} d="M7 13h3" variants={FOLDER_GIT_COMMIT_VARIANTS} />
    </>,
  ),
);

// ---- files ----

export const MotionFlask = createMotionIcon("MotionFlask", (controls, size) => (
  <svg fill="currentColor" height={size} strokeLinecap="round" strokeLinejoin="round" strokeWidth="5.632" viewBox="0 0 512 512" width={size} xmlns="http://www.w3.org/2000/svg" style={{ display: "block", width: size, height: size }}>
    <motion.g
      animate={controls}
      variants={{
        normal: { rotate: 0, translateY: 0 },
        animate: { translateY: -12, rotate: [0, 5, -5, 3, -3, 0], transition: { ease: "linear", rotate: { duration: 0.8 } } },
      }}
    >
      <circle cx="151.273" cy="407.273" r="11.636" />
      <circle cx="244.364" cy="372.364" r="11.636" />
      <circle cx="290.909" cy="418.909" r="11.636" />
      <circle cx="221.091" cy="453.818" r="11.636" />
      <circle cx="372.364" cy="430.545" r="11.636" />
    </motion.g>
    <motion.path
      animate={controls}
      d="M456.145,436.364l-79.127-124.509c0-2.327-2.327-4.655-3.491-5.818l-34.909-55.855c-8.146-13.964-12.8-29.091-12.8-44.218 V67.491c13.964-4.655,23.273-17.455,23.273-32.582C349.091,15.127,333.964,0,314.182,0H197.818 c-19.782,0-34.909,15.127-34.909,34.909c0,19.782,15.127,34.909,34.909,34.909h69.818c6.982,0,11.636-4.655,11.636-11.636 s-4.655-11.636-11.636-11.636h-69.818c-6.982,0-11.636-4.655-11.636-11.636c0-6.982,4.655-11.636,11.636-11.636h116.364 c6.982,0,11.636,4.655,11.636,11.636c0,6.982-4.655,11.636-11.636,11.636s-11.636,4.655-11.636,11.636v147.782 c0,19.782,5.818,39.564,16.291,55.855l19.782,31.418c-30.255-5.818-64-2.327-88.436,10.473 c-23.273,11.636-60.509,13.964-87.273,4.655l30.255-46.545c10.473-16.291,16.291-36.073,16.291-55.855V104.727 c0-6.982-4.655-11.636-11.636-11.636s-11.636,4.655-11.636,11.636v101.236c0,15.127-4.655,30.255-12.8,43.055l-34.909,55.855 c-1.164,1.164-2.327,2.327-3.491,3.491c0,1.164,0,1.164-1.164,2.327L55.855,436.364c-5.818,9.309-9.309,19.782-9.309,31.418v9.309 c0,19.782,15.127,34.909,34.909,34.909h349.091c19.782,0,34.909-15.127,34.909-34.909v-9.309 C465.455,456.145,461.964,445.673,456.145,436.364z M443.345,477.091h-1.164c0,6.982-4.655,11.636-11.636,11.636H81.455 c-6.982,0-11.636-4.655-11.636-11.636v-9.309c0-6.982,2.327-12.8,5.818-18.618l75.636-119.855 c15.127,5.818,32.582,8.145,50.036,8.145c22.109,0,43.055-4.655,60.509-12.8c25.6-12.8,68.655-13.964,96.582-1.164l79.127,125.673 c3.491,5.818,5.818,11.636,5.818,18.618V477.091z"
      variants={{
        normal: { rotate: 0, scale: 1 },
        animate: {
          scale: 0.9,
          rotate: [0, 6, -6, 3, -3, 0],
          transition: { duration: 0.8, scale: { duration: 0.3, type: "spring", bounce: 0.4, stiffness: 150, damping: 10 } },
        },
      }}
    />
  </svg>
));

export const MotionBoxes = createMotionIcon("MotionBoxes", (controls, size) =>
  motionSvgWrap(size,
    <>
      <motion.path
        animate={controls}
        d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z m4.03 3.58 -4.74 -2.85 m4.74 2.85 5-3 m-5 3v5.17"
        variants={{ normal: { translateX: 0, translateY: 0 }, animate: { translateX: -1.5, translateY: 1.5 } }}
      />
      <motion.path
        animate={controls}
        d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z m5 3-5-3 m5 3 4.74-2.85 M17 16.5v5.17"
        variants={{ normal: { translateX: 0, translateY: 0 }, animate: { translateX: 1.5, translateY: 1.5 } }}
      />
      <motion.path
        animate={controls}
        d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z M12 8 7.26 5.15 m4.74 2.85 4.74-2.85 M12 13.5V8"
        variants={{ normal: { translateX: 0, translateY: 0 }, animate: { translateX: 0, translateY: -1.5 } }}
      />
    </>,
  ),
);

const TERMINAL_LINE_VARIANTS: Variants = {
  normal: { opacity: 1 },
  animate: { opacity: [1, 0, 1], transition: { duration: 0.8, repeat: Number.POSITIVE_INFINITY, ease: "linear" } },
};

export const MotionTerminal = createMotionIcon("MotionTerminal", (controls, size) =>
  motionSvgWrap(size,
    <>
      <polyline points="4 17 10 11 4 5" />
      <motion.line animate={controls} initial="normal" variants={TERMINAL_LINE_VARIANTS} x1="12" x2="20" y1="19" y2="19" />
    </>,
  ),
);

export const MotionFileCog = createMotionIcon("MotionFileCog", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M4.677 21.5a2 2 0 0 0 1.313.5H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v2.5" />
      <motion.g animate={controls} transition={{ type: "spring", stiffness: 50, damping: 10 }} variants={{ normal: { rotate: 0 }, animate: { rotate: 180 } }}>
        <path d="m3.2 12.9-.9-.4" />
        <path d="m3.2 15.1-.9.4" />
        <path d="m4.9 11.2-.4-.9" />
        <path d="m4.9 16.8-.4.9" />
        <path d="m7.5 10.3-.4.9" />
        <path d="m7.5 17.7-.4-.9" />
        <path d="m9.7 12.5-.9.4" />
        <path d="m9.7 15.5-.9-.4" />
        <circle cx="6" cy="14" r="3" />
      </motion.g>
    </>,
  ),
);

export const MotionFileText = createMotionIcon("MotionFileText", (controls, size) => (
  <motion.svg
    animate={controls}
    fill="none"
    height={size}
    initial="normal"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    variants={{ normal: { scale: 1 }, animate: { scale: 1.05, transition: { duration: 0.3, ease: "easeOut" } } }}
    viewBox="0 0 24 24"
    width={size}
    xmlns="http://www.w3.org/2000/svg"
    style={{ display: "block" }}
  >
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    <motion.path
      d="M10 9H8"
      stroke="currentColor"
      strokeWidth="2"
      variants={{ normal: { pathLength: 1, x1: 8, x2: 10 }, animate: { pathLength: [1, 0, 1], x1: [8, 10, 8], x2: [10, 10, 10], transition: { duration: 0.7, delay: 0.3 } } }}
    />
    <motion.path
      d="M16 13H8"
      stroke="currentColor"
      strokeWidth="2"
      variants={{ normal: { pathLength: 1, x1: 8, x2: 16 }, animate: { pathLength: [1, 0, 1], x1: [8, 16, 8], x2: [16, 16, 16], transition: { duration: 0.7, delay: 0.5 } } }}
    />
    <motion.path
      d="M16 17H8"
      stroke="currentColor"
      strokeWidth="2"
      variants={{ normal: { pathLength: 1, x1: 8, x2: 16 }, animate: { pathLength: [1, 0, 1], x1: [8, 16, 8], x2: [16, 16, 16], transition: { duration: 0.7, delay: 0.7 } } }}
    />
  </motion.svg>
));

const FILE_CHART_LINE_VARIANTS: Variants = {
  normal: { pathLength: 1, opacity: 1 },
  animate: { pathLength: [0, 1], opacity: [0, 1], transition: { delay: 0.15, duration: 0.3, opacity: { delay: 0.1 } } },
};

export const MotionFileChartLine = createMotionIcon("MotionFileChartLine", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <motion.path animate={controls} d="m8 17 2.5-2.5 2 2L16 13" variants={FILE_CHART_LINE_VARIANTS} />
    </>,
  ),
);

const FILE_CHECK_VARIANTS: Variants = {
  normal: { pathLength: 1, opacity: 1, transition: { duration: 0.3 } },
  animate: {
    pathLength: [0, 1],
    opacity: [0, 1],
    transition: { pathLength: { duration: 0.4, ease: "easeInOut" }, opacity: { duration: 0.4, ease: "easeInOut" } },
  },
};

export const MotionFileCheck = createMotionIcon("MotionFileCheck", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <motion.path animate={controls} d="m9 15 2 2 4-4" initial="normal" style={{ transformOrigin: "center" }} variants={FILE_CHECK_VARIANTS} />
    </>,
  ),
);

const GALLERY_PATH_VARIANTS: Variants = {
  normal: { opacity: 1 },
  animate: (i: number) => ({ opacity: [0, 1], transition: { delay: i * 0.15, duration: 0.2 } }),
};

export const MotionGalleryThumbnails = createMotionIcon("MotionGalleryThumbnails", (controls, size) =>
  motionSvgWrap(size,
    <>
      <rect height="14" rx="2" width="18" x="3" y="3" />
      {["M4 21h1", "M9 21h1", "M14 21h1", "M19 21h1"].map((d, index) => (
        <motion.path animate={controls} custom={index + 1} d={d} key={d} variants={GALLERY_PATH_VARIANTS} />
      ))}
    </>,
  ),
);

export const MotionFileStack = createMotionIcon("MotionFileStack", (controls, size) =>
  motionSvgWrap(size,
    <>
      <motion.path
        animate={controls}
        d="M21 7h-3a2 2 0 0 1-2-2V2"
        variants={{ normal: { translateX: 0, translateY: 0 }, animate: { translateX: -4, translateY: 4 } }}
      />
      <motion.path
        animate={controls}
        d="M21 6v6.5c0 .8-.7 1.5-1.5 1.5h-7c-.8 0-1.5-.7-1.5-1.5v-9c0-.8.7-1.5 1.5-1.5H17Z"
        variants={{ normal: { translateX: 0, translateY: 0 }, animate: { translateX: -4, translateY: 4 } }}
      />
      <path d="M7 8v8.8c0 .3.2.6.4.8.2.2.5.4.8.4H15" />
      <motion.path
        animate={controls}
        d="M3 12v8.8c0 .3.2.6.4.8.2.2.5.4.8.4H11"
        variants={{ normal: { translateX: 0, translateY: 0 }, animate: { translateX: 4, translateY: -4 } }}
      />
    </>,
  ),
);

export const MotionDatabaseBackup = createMotionIcon("MotionDatabaseBackup", (controls, size) =>
  motionSvgWrap(size,
    <>
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M3 12a9 3 0 0 0 5 2.69" />
      <path d="M21 9.3V5" />
      <path d="M3 5v14a9 3 0 0 0 6.47 2.88" />
      <motion.g
        animate={controls}
        style={{ transformOrigin: "17.5px 17px" }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
        variants={{ normal: { rotate: 0 }, animate: { rotate: 360 } }}
      >
        <path d="M12 12v4h4" />
        <path d="M13 20a5 5 0 0 0 9-3 4.5 4.5 0 0 0-4.5-4.5c-1.33 0-2.54.54-3.41 1.41L12 16" />
      </motion.g>
    </>,
  ),
);

const FILE_PEN_VARIANTS: Variants = {
  normal: { rotate: 0, x: 0, y: 0 },
  animate: { rotate: [-0.3, 0.2, -0.4], x: [0, -0.5, 1, 0], y: [0, 1, -0.5, 0], transition: { duration: 0.5, repeat: 1, ease: "easeInOut" } },
};

export const MotionFilePenLine = createMotionIcon("MotionFilePenLine", (controls, size) =>
  motionSvgWrap(size,
    <>
      <path d="m18 5-2.414-2.414A2 2 0 0 0 14.172 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2" />
      <motion.path
        animate={controls}
        d="M21.378 12.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"
        initial="normal"
        variants={FILE_PEN_VARIANTS}
      />
      <motion.path
        animate={controls}
        d="M8 18h1"
        transition={{ duration: 0.5 }}
        variants={{ normal: { d: "M8 18h1" }, animate: { d: "M8 18h5" } }}
      />
    </>,
  ),
);

const HAMMER_VARIANTS: Variants = {
  normal: { rotate: 0, transition: { duration: 0.3, ease: "easeOut" } },
  animate: { rotate: [0, -20, 25, 0], transition: { duration: 0.8, times: [0, 0.6, 0.8, 1], ease: ["easeInOut", "easeOut", "easeOut"] } },
};

export const MotionHammer = createMotionIcon("MotionHammer", (controls, size) => (
  <motion.svg
    animate={controls}
    fill="none"
    height={size}
    initial="normal"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    style={{ transformOrigin: "0% 100%", transformBox: "fill-box", display: "block" }}
    variants={HAMMER_VARIANTS}
    viewBox="0 0 24 24"
    width={size}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="m15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9" />
    <path d="m18 15 4-4" />
    <path d="M21.5 11.5l-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5" />
  </motion.svg>
));

const GITCOMPARE_CALCULATE_DELAY = (i: number) => (i === 0 ? 0.1 : i * 0.3 + 0.1);

export const MotionGitCompare = createMotionIcon("MotionGitCompare", (controls, size) =>
  motionSvgWrap(size,
    <>
      <motion.circle
        animate={controls}
        cx="18"
        cy="18"
        r="3"
        transition={{ duration: 0.3, delay: GITCOMPARE_CALCULATE_DELAY(0), opacity: { delay: GITCOMPARE_CALCULATE_DELAY(0) } }}
        variants={{ normal: { pathLength: 1, opacity: 1, transition: { delay: 0 } }, animate: { pathLength: [0, 1], opacity: [0, 1] } }}
      />
      <motion.path
        animate={controls}
        d="M13 6h3a2 2 0 0 1 2 2v7"
        transition={{ duration: 0.3, delay: GITCOMPARE_CALCULATE_DELAY(1), opacity: { delay: GITCOMPARE_CALCULATE_DELAY(1) } }}
        variants={{ normal: { pathLength: 1, pathOffset: 0, opacity: 1, transition: { delay: 0 } }, animate: { pathLength: [0, 1], opacity: [0, 1], pathOffset: [1, 0] } }}
      />
      <motion.path
        animate={controls}
        d="M11 18H8a2 2 0 0 1-2-2V9"
        transition={{ duration: 0.3, delay: GITCOMPARE_CALCULATE_DELAY(1), opacity: { delay: GITCOMPARE_CALCULATE_DELAY(1) } }}
        variants={{ normal: { pathLength: 1, pathOffset: 0, opacity: 1, transition: { delay: 0 } }, animate: { pathLength: [0, 1], opacity: [0, 1], pathOffset: [1, 0] } }}
      />
      <motion.circle
        animate={controls}
        cx="6"
        cy="6"
        r="3"
        transition={{ duration: 0.3, delay: GITCOMPARE_CALCULATE_DELAY(2), opacity: { delay: GITCOMPARE_CALCULATE_DELAY(2) } }}
        variants={{ normal: { pathLength: 1, opacity: 1, transition: { delay: 0 } }, animate: { pathLength: [0, 1], opacity: [0, 1] } }}
      />
    </>,
  ),
);

const EARTH_CIRCLE_VARIANTS: Variants = {
  normal: { pathLength: 1, opacity: 1 },
  animate: { pathLength: [0, 1], opacity: [0, 1] },
};

export const MotionEarth = createMotionIcon("MotionEarth", (controls, size) =>
  motionSvgWrap(size,
    <>
      <motion.path
        animate={controls}
        d="M21.54 15H17a2 2 0 0 0-2 2v4.54"
        transition={{ duration: 0.7, delay: 0.5, opacity: { delay: 0.5 } }}
        variants={{ normal: { pathLength: 1, opacity: 1, pathOffset: 0 }, animate: { pathLength: [0, 1], opacity: [0, 1], pathOffset: [1, 0] } }}
      />
      <motion.path
        animate={controls}
        d="M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"
        transition={{ duration: 0.7, delay: 0.5, opacity: { delay: 0.5 } }}
        variants={{ normal: { pathLength: 1, opacity: 1, pathOffset: 0 }, animate: { pathLength: [0, 1], opacity: [0, 1], pathOffset: [1, 0] } }}
      />
      <motion.path
        animate={controls}
        d="M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"
        transition={{ duration: 0.7, delay: 0.5, opacity: { delay: 0.5 } }}
        variants={{ normal: { pathLength: 1, opacity: 1, pathOffset: 0 }, animate: { pathLength: [0, 1], opacity: [0, 1], pathOffset: [1, 0] } }}
      />
      <motion.circle
        animate={controls}
        cx="12"
        cy="12"
        r="10"
        transition={{ duration: 0.3, delay: 0.1, opacity: { delay: 0.15 } }}
        variants={EARTH_CIRCLE_VARIANTS}
      />
    </>,
  ),
);
