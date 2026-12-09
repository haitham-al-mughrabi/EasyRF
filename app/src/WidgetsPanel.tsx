import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { AlarmClock, BarChart3, BookOpen, Bookmark, Bot, CalendarDays, ChevronDown, ChevronUp, Clock3, CloudFog, CloudRainWind, CloudSun, Copy, Droplets, Eye, FileText, FlaskConical, Gauge, GitBranch, Globe, History, Hourglass, KeyRound, LayoutGrid, ListTodo, MapPin, MessageSquareQuote, Moon, Music, Package, Pause, Pin, Play, ScrollText, Square, StickyNote, Sun, Sunrise, Timer, Trash2, TriangleAlert, Users, VolumeX, Volume2, Wind, Wrench } from "lucide-react";
import { api } from "./api";
import { copyFallback } from "./dialog";
import { useT } from "./i18n";
import { formatDateTime } from "./format";
import { stripRootPrefix } from "./paths";
import { getActiveEnv } from "./env";
import type { PanelId, Settings } from "./settings";

// Widgets: a dashboard of live project cards (run, git, env, health,
// tags, suites) plus local tools (clock, calculator, prayer times, Quran
// audio). Each card shows one glanceable number plus a jump button
// into the panel that owns the detail. All data loads in parallel and
// every widget degrades independently when its source is unavailable.
export type WidgetId =
  | "run" | "git" | "env" | "health" | "tags" | "suites"
  | "clock" | "calc" | "prayer" | "quran" | "focus" | "todos" | "stats"
  | "weather" | "today" | "board" | "countdown"
  | "notes" | "bookmarks" | "chats"
  | "runs" | "docs" | "dupes" | "commits"
  | "calendar" | "worldclock" | "password" | "problems" | "launchpad";

export const WIDGET_DEFS: { id: WidgetId; titleKey: string }[] = [
  { id: "run", titleKey: "widgets.lastRun" },
  { id: "git", titleKey: "tabs.git" },
  { id: "env", titleKey: "topbar.env" },
  { id: "health", titleKey: "health.reportTitle" },
  { id: "tags", titleKey: "tabs.tags" },
  { id: "suites", titleKey: "widgets.suites" },
  { id: "clock", titleKey: "widgets.clock" },
  { id: "calc", titleKey: "widgets.calc" },
  { id: "prayer", titleKey: "widgets.prayer" },
  { id: "quran", titleKey: "widgets.quran" },
  { id: "focus", titleKey: "widgets.focus" },
  { id: "todos", titleKey: "widgets.todos" },
  { id: "stats", titleKey: "widgets.stats" },
  { id: "weather", titleKey: "widgets.weather" },
  { id: "today", titleKey: "widgets.today" },
  { id: "board", titleKey: "widgets.board" },
  { id: "countdown", titleKey: "widgets.countdown" },
  { id: "notes", titleKey: "widgets.notes" },
  { id: "bookmarks", titleKey: "widgets.bookmarks" },
  { id: "chats", titleKey: "widgets.chats" },
  { id: "runs", titleKey: "widgets.runs" },
  { id: "docs", titleKey: "widgets.docs" },
  { id: "dupes", titleKey: "widgets.dupes" },
  { id: "commits", titleKey: "widgets.commits" },
  { id: "calendar", titleKey: "widgets.calendar" },
  { id: "worldclock", titleKey: "widgets.worldclock" },
  { id: "password", titleKey: "widgets.password" },
  { id: "problems", titleKey: "widgets.problems" },
  { id: "launchpad", titleKey: "widgets.launchpad" },
];

const PRAYERS = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

const CITY_PRESETS: { city: string; country: string }[] = [
  { city: "Makkah", country: "Saudi Arabia" },
  { city: "Madinah", country: "Saudi Arabia" },
  { city: "Riyadh", country: "Saudi Arabia" },
  { city: "Jeddah", country: "Saudi Arabia" },
  { city: "Dammam", country: "Saudi Arabia" },
  { city: "Cairo", country: "Egypt" },
  { city: "Amman", country: "Jordan" },
  { city: "Jerusalem", country: "Palestine" },
  { city: "Dubai", country: "United Arab Emirates" },
  { city: "Abu Dhabi", country: "United Arab Emirates" },
  { city: "Doha", country: "Qatar" },
  { city: "Kuwait City", country: "Kuwait" },
  { city: "Manama", country: "Bahrain" },
  { city: "Muscat", country: "Oman" },
  { city: "Istanbul", country: "Turkey" },
  { city: "Ankara", country: "Turkey" },
  { city: "Karachi", country: "Pakistan" },
  { city: "Lahore", country: "Pakistan" },
  { city: "New Delhi", country: "India" },
  { city: "Dhaka", country: "Bangladesh" },
  { city: "Jakarta", country: "Indonesia" },
  { city: "Kuala Lumpur", country: "Malaysia" },
  { city: "London", country: "United Kingdom" },
  { city: "Paris", country: "France" },
  { city: "Berlin", country: "Germany" },
  { city: "New York", country: "United States" },
  { city: "Toronto", country: "Canada" },
  { city: "Sydney", country: "Australia" },
];
const PRAYER_CACHE_KEY = "easyrf.widgets.prayer.v1";
const QURAN_KEY = "easyrf.widgets.quran.v1";
const QURAN_RECITERS_KEY = "easyrf.widgets.quran.reciters.v1";

// Pin state flows through context (not props) so every Card gets a pin
// button without touching each call site — and, like Card itself, the
// context object lives at module scope so the 1s clock tick never remounts.
type PinCtx = {
  pinned: string[];
  togglePin: (id: WidgetId) => void;
  pinTitle: string;
  unpinTitle: string;
};
const WidgetPinCtx = createContext<PinCtx>({ pinned: [], togglePin: () => {}, pinTitle: "", unpinTitle: "" });

// Reorders widget cards so pinned ones render first (at the top of the
// wrapper), in pin order. Keys are injected from each Card's hideId so
// React moves DOM nodes instead of patching them in place. Returns a
// fragment, so the cards stay direct flex children of the scroll container.
function PinOrder({ pinned, dividerLabel, children }: { pinned: string[]; dividerLabel: string; children: ReactNode }) {
  const parts = Children.toArray(children).filter(isValidElement);
  const pinSet = new Set(pinned);
  const idOf = (c: ReactElement) => (c.props as any)?.hideId as string | undefined;
  const pinnedKids = parts
    .filter((c) => typeof idOf(c) === "string" && pinSet.has(idOf(c) as string))
    .sort((a, b) => pinned.indexOf(idOf(a) as string) - pinned.indexOf(idOf(b) as string));
  const restKids = parts.filter((c) => !(typeof idOf(c) === "string" && pinSet.has(idOf(c) as string)));
  const keyed = (c: ReactElement, fb: string) =>
    cloneElement(c, { key: (c.key ?? idOf(c) ?? fb) as string });
  return (
    <>
      {pinnedKids.length > 0 && (
        <div key="__widget-pinned-div" className="widget-pin-divider">
          <Pin size={11} /> {dividerLabel} ({pinnedKids.length})
        </div>
      )}
      {pinnedKids.map((c, i) => keyed(c, `wp-p${i}`))}
      {restKids.map((c, i) => keyed(c, `wp-r${i}`))}
    </>
  );
}

// Card lives at module scope on purpose: defining it inside WidgetsPanel
// would give it a new identity on every render, so React would unmount and
// remount every widget card on each 1s clock tick — wiping the list's
// scroll position and stealing focus. A stable top-level component keeps
// the DOM (and scroll) intact across ticks.
function Card({ title, action, hideId, onHide, hideLabel, children }: {
  title: ReactNode;
  action?: ReactNode;
  hideId?: WidgetId;
  onHide?: (id: WidgetId) => void;
  hideLabel?: string;
  children: ReactNode;
}) {
  const pin = useContext(WidgetPinCtx);
  const isPinned = !!hideId && pin.pinned.includes(hideId);
  return (
    <div className={`panel-card${isPinned ? " widget-pinned" : ""}`} style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 4 }}>
        <strong style={{ fontSize: 12 }}>{title}</strong>
        <span className="row" style={{ gap: 2 }}>
          {action}
          {hideId && (
            <button
              onClick={() => pin.togglePin(hideId)}
              title={isPinned ? pin.unpinTitle : pin.pinTitle}
              aria-label={isPinned ? pin.unpinTitle : pin.pinTitle}
              aria-pressed={isPinned}
              className={isPinned ? "widget-pin-btn on" : "widget-pin-btn"}
              style={{ display: "inline-flex", opacity: isPinned ? 1 : 0.55 }}
            >
              <Pin size={13} fill={isPinned ? "currentColor" : "none"} />
            </button>
          )}
          {hideId && (
            <button onClick={() => onHide?.(hideId)} title={hideLabel} aria-label={hideLabel} style={{ opacity: 0.55, display: "inline-flex" }}><Eye size={13} /></button>
          )}
        </span>
      </div>
      {children}
    </div>
  );
}

type CalcEntry = { expr: string; out: string; ts: number };

const SUWAR_AR = [
  "الفاتحة", "البقرة", "آل عمران", "النساء", "المائدة", "الأنعام", "الأعراف", "الأنفال", "التوبة", "يونس",
  "هود", "يوسف", "الرعد", "إبراهيم", "الحجر", "النحل", "الإسراء", "الكهف", "مريم", "طه",
  "الأنبياء", "الحج", "المؤمنون", "النور", "الفرقان", "الشعراء", "النمل", "القصص", "العنكبوت", "الروم",
  "لقمان", "السجدة", "الأحزاب", "سبأ", "فاطر", "يس", "الصافات", "ص", "الزمر", "غافر",
  "فصلت", "الشورى", "الزخرف", "الدخان", "الجاثية", "الأحقاف", "محمد", "الفتح", "الحجرات", "ق",
  "الذاريات", "الطور", "النجم", "القمر", "الرحمن", "الواقعة", "الحديد", "المجادلة", "الحشر", "الممتحنة",
  "الصف", "الجمعة", "المنافقون", "التغابن", "الطلاق", "التحريم", "الملك", "القلم", "الحاقة", "المعارج",
  "نوح", "الجن", "المزمل", "المدثر", "القيامة", "الإنسان", "المرسلات", "النبأ", "النازعات", "عبس",
  "التكوير", "الانفطار", "المطففين", "الانشقاق", "البروج", "الطارق", "الأعلى", "الغاشية", "الفجر", "البلد",
  "الشمس", "الليل", "الضحى", "الشرح", "التين", "العلق", "القدر", "البينة", "الزلزلة", "العاديات",
  "القارعة", "التكاثر", "العصر", "الهمزة", "الفيل", "قريش", "الماعون", "الكوثر", "الكافرون", "النصر",
  "المسد", "الإخلاص", "الفلق", "الناس",
];

type Reciter = { id: number; name: string; server: string; surahs: number[] };

export default function WidgetsPanel({ root, settings, onSettings, onFocus, onOpenEnv, onOpenRun, refreshKey, onJump, problems }: {
  root: string;
  settings: Settings;
  onSettings: (s: Settings) => void;
  onFocus: (id: PanelId) => void;
  onOpenEnv: () => void;
  onOpenRun: () => void;
  refreshKey?: number;
  onJump?: (absPath: string, line: number) => void;
  problems?: { fileCount: number; projectCount: number; fileName: string };
}) {
  const { t, lang, numerals, calendar } = useT();
  const prefs = { lang, numerals, calendar };

  type RunRec = { ts: number; suites: string[]; passed: number; failed: number; skipped: number; elapsed_secs: number };
  type GitSt = { branch: string; ahead: number; behind: number; staged: { path: string }[]; unstaged: { path: string }[]; untracked: string[]; clean: boolean };
  type WData = {
    run?: RunRec | null;
    runs?: RunRec[];
    git?: GitSt | null;
    env?: { name: string; vars: number; suites: number; log: string } | null;
    health?: { violations: number; undocumented: number; dupes: number } | null;
    docs?: { kwMissing: number; testMissing: number } | null;
    dupes?: number | null;
    tags?: { total: number; top: { tag: string; count: number }[] } | null;
    suites?: { total: number; truncated: boolean } | null;
    todos?: { total: number; top: { kind: string; count: number }[] } | null;
    stats?: { keywords: number; vars: number; files: number } | null;
  };
  const [data, setData] = useState<WData>({});
  const [loading, setLoading] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [use24, setUse24] = useState(true);

  // Live clock ticks locally — no backend needed. Skips ticks while a
  // select is focused so open native dropdowns are never disturbed.
  useEffect(() => {
    const id = setInterval(() => {
      const ae = document.activeElement;
      if (ae && ae.tagName === "SELECT") return;
      setNow(new Date());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Calculator state (local to this machine, kept across projects).
  const CALC_KEY = "easyrf.widgets.calc.v1";
  const CALC_HIST_VISIBLE_KEY = "easyrf.widgets.calc.histVisible.v1";
  const CALC_MAX = 50;
  const [calcExpr, setCalcExpr] = useState("");
  const [calcOut, setCalcOut] = useState<string | null>(null);
  const [calcHist, setCalcHist] = useState<CalcEntry[]>(() => {
    try {
      const arr = JSON.parse(localStorage.getItem(CALC_KEY) ?? "[]");
      if (!Array.isArray(arr)) return [];
      return arr
        .filter((x: any) => x && typeof x.expr === "string" && typeof x.out === "string")
        .map((x: any) => ({
          expr: String(x.expr).slice(0, 60),
          out: String(x.out).slice(0, 40),
          ts: Number.isFinite(Number(x.ts)) ? Number(x.ts) : 0,
        }))
        .slice(0, CALC_MAX);
    } catch {
      return [];
    }
  });
  const [calcHistOpen, setCalcHistOpen] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem(CALC_HIST_VISIBLE_KEY);
      return v == null ? true : v !== "0";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(CALC_HIST_VISIBLE_KEY, calcHistOpen ? "1" : "0");
    } catch { /* ignore */ }
  }, [calcHistOpen, CALC_HIST_VISIBLE_KEY]);

  function calcEval(raw: string): number {
    const clean = raw.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/,/g, ".").replace(/\s+/g, "");
    if (!clean || /[^0-9+\-*/()..%]/.test(clean)) throw new Error("bad");
    const pct = clean.replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
    if (/[^0-9+\-*/().\s]/.test(pct)) throw new Error("bad");
    const v = Function(`"use strict"; return (${pct})`)();
    if (typeof v !== "number" || !Number.isFinite(v)) throw new Error("bad");
    return Math.round(v * 1e10) / 1e10;
  }

  function calcPush(expr: string, out: string) {
    setCalcHist((h) => {
      const next = [{ expr, out, ts: Date.now() }, ...h].slice(0, CALC_MAX);
      try {
        localStorage.setItem(CALC_KEY, JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
  }

  function calcClearHist() {
    setCalcHist([]);
    try {
      localStorage.setItem(CALC_KEY, JSON.stringify([]));
    } catch { /* ignore */ }
  }

  function calcRemoveAt(idx: number) {
    setCalcHist((h) => {
      const next = h.filter((_, i) => i !== idx);
      try {
        localStorage.setItem(CALC_KEY, JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
  }

  function calcEquals() {
    if (!calcExpr.trim()) return;
    try {
      const v = calcEval(calcExpr);
      const out = String(v);
      setCalcOut(out);
      calcPush(calcExpr.trim(), out);
    } catch {
      setCalcOut(t("widgets.calcError"));
    }
  }

  function calcPress(k: string) {
    setCalcOut(null);
    if (k === "C") {
      setCalcExpr("");
    } else if (k === "⌫") {
      setCalcExpr((s) => s.slice(0, -1));
    } else if (k === "=") {
      calcEquals();
    } else if (k === "±") {
      setCalcExpr((s) => (s.startsWith("-") ? s.slice(1) : `-${s}`));
    } else {
      setCalcExpr((s) => (s.length >= 60 ? s : s + k));
    }
  }

  const CALC_KEYS = ["C", "⌫", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "±", "0", ".", "="];

  // Focus timer (pomodoro): work/break cycles with a soft beep. Runs on the
  // shared 1s clock; persisted lengths, session-only progress.
  const FOCUS_KEY = "easyrf.widgets.focus.v1";
  const [fWork, setFWork] = useState(25);
  const [fBreak, setFBreak] = useState(5);
  const [fMode, setFMode] = useState<"work" | "break">("work");
  const [fEndAt, setFEndAt] = useState<number | null>(null);
  const [fCycles, setFCycles] = useState(0);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(FOCUS_KEY) ?? "{}");
      if (Number.isInteger(raw?.work) && raw.work >= 1 && raw.work <= 180) setFWork(raw.work);
      if (Number.isInteger(raw?.brk) && raw.brk >= 1 && raw.brk <= 60) setFBreak(raw.brk);
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(FOCUS_KEY, JSON.stringify({ work: fWork, brk: fBreak }));
    } catch { /* ignore */ }
  }, [fWork, fBreak]);
  const fRunning = fEndAt != null;
  const fTotal = (fMode === "work" ? fWork : fBreak) * 60;
  const fLeft = fEndAt != null ? Math.max(0, Math.round((fEndAt - Date.now()) / 1000)) : fTotal;
  function beep() {
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      const ctx: AudioContext = new AC();
      const t0 = ctx.currentTime;
      for (const dt of [0, 0.45]) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(0.25, t0 + dt + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.4);
        o.connect(g).connect(ctx.destination);
        o.start(t0 + dt);
        o.stop(t0 + dt + 0.45);
      }
      setTimeout(() => { try { void ctx.close(); } catch { /* ignore */ } }, 1200);
    } catch { /* ignore */ }
  }
  // Complete the interval when the clock passes the deadline.
  useEffect(() => {
    if (fEndAt == null) return;
    if (Date.now() < fEndAt) return;
    setFEndAt(null);
    beep();
    if (fMode === "work") {
      setFCycles((c) => c + 1);
      setFMode("break");
    } else {
      setFMode("work");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);
  function focusToggle() {
    if (fEndAt != null) {
      setFEndAt(null);
    } else {
      setFEndAt(Date.now() + fLeft * 1000);
    }
  }
  function focusReset() {
    setFEndAt(null);
  }
  function focusSkip() {
    setFEndAt(null);
    if (fMode === "work") {
      setFCycles((c) => c + 1);
      setFMode("break");
    } else {
      setFMode("work");
    }
  }

  // ---- Recent commits (git log, capped) ----
  const [commits, setCommits] = useState<{ hash: string; author: string; date: string; message: string }[]>([]);

  useEffect(() => {
    if (!root) {
      setData({});
      setCommits([]);
      return;
    }
    setLoading(true);
    let dead = false;
    void (async () => {
      const [runs, git, cfg, stats, docs, dupes, tags, suites, todos, log] = await Promise.allSettled([
        api.listRuns(root).catch(() => []),
        api.gitStatus(root).catch(() => null),
        api.readProjectConfig(root).catch(() => null),
        api.projectStats(root).catch(() => null),
        api.projectDocs(root).catch(() => null),
        api.projectDuplicates(root).catch(() => null),
        api.projectTags(root).catch(() => []),
        api.listRobotSuites(root).catch(() => null),
        api.scanTodos(root).catch(() => []),
        api.gitLog(root, 5).catch(() => []),
      ]);
      if (dead) return;
      const v = <T,>(r: PromiseSettledResult<T>): T | null => (r.status === "fulfilled" ? r.value : null);
      const runList = (v(runs) ?? []) as RunRec[];
      const g = v(git) as GitSt | null;
      const c = v(cfg) as { easyrf: any } | null;
      const st = v(stats) as { violation_total: number } | null;
      const dc = v(docs) as { keywords_missing: unknown[]; tests_missing: unknown[] } | null;
      const dp = (v(dupes) ?? []) as unknown[];
      const tg = (v(tags) ?? []) as { tag: string; count: number }[];
      const sq = v(suites) as { files: string[]; truncated: boolean } | null;
      const td = (v(todos) ?? []) as { kind: string }[];
      const tdCounts = new Map<string, number>();
      for (const x of td) tdCounts.set(x.kind, (tdCounts.get(x.kind) ?? 0) + 1);
      const tdTop = [...tdCounts.entries()].map(([kind, count]) => ({ kind, count })).sort((a, b) => b.count - a.count).slice(0, 4);
      const stFull = v(stats) as { keywords_by_layer?: Record<string, number>; variables?: number; files?: Record<string, number> } | null;
      let env: WData["env"] = null;
      try {
        if (c?.easyrf) {
          const a = getActiveEnv(c.easyrf);
          env = { name: a.name, vars: a.vars.length, suites: a.suites.length, log: a.log_level || "INFO" };
        }
      } catch { /* keep null */ }
      setData({
        run: runList[0] ?? null,
        runs: runList.slice(0, 7),
        git: g,
        env,
        health: st && dc ? {
          violations: st.violation_total ?? 0,
          undocumented: (dc.keywords_missing?.length ?? 0) + (dc.tests_missing?.length ?? 0),
          dupes: dp.length,
        } : null,
        docs: dc ? {
          kwMissing: dc.keywords_missing?.length ?? 0,
          testMissing: dc.tests_missing?.length ?? 0,
        } : null,
        dupes: dp.length,
        tags: { total: tg.length, top: [...tg].sort((a, b) => b.count - a.count).slice(0, 5) },
        suites: sq ? { total: sq.files.length, truncated: !!sq.truncated } : null,
        todos: { total: td.length, top: tdTop },
        stats: stFull ? {
          keywords: Object.values(stFull.keywords_by_layer ?? {}).reduce((a, b) => a + (Number(b) || 0), 0),
          vars: Number(stFull.variables ?? 0),
          files: Object.values(stFull.files ?? {}).reduce((a, b) => a + (Number(b) || 0), 0),
        } : null,
      });
      const cl = (v(log) ?? []) as { hash: string; author: string; date: string; message: string }[];
      setCommits(cl.filter((x) => x && typeof x.hash === "string").slice(0, 3));
      setLoading(false);
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, nonce, refreshKey]);

  // Scroll preservation: the widget list is a scroll container nested inside
  // .dockbody (which is itself scrollable). Remember the user's position and
  // restore it if a re-render ever resets it (e.g. data arriving while the
  // user is scrolled mid-list). With Card at module scope the 1s clock tick
  // no longer remounts cards, so this is only a safety net.
  // NOTE: kept before the early `!root` return so hook order stays stable.
  const widgetListRef = useRef<HTMLDivElement | null>(null);
  const savedScrollTop = useRef(0);
  useLayoutEffect(() => {
    const el = widgetListRef.current;
    if (!el) return;
    if (el.scrollTop === 0 && savedScrollTop.current > 0 && el.scrollHeight > el.clientHeight) {
      el.scrollTop = savedScrollTop.current;
    }
  });

  if (!root) return <div className="muted">{t("vars.openProject")}</div>;

  const hidden = settings.widgets.hidden;
  const vis = (id: WidgetId) => !hidden.includes(id);
  function hideWidget(id: WidgetId) {
    if (!hidden.includes(id)) onSettings({ ...settings, widgets: { ...settings.widgets, hidden: [...hidden, id] } });
  }
  // Pinned widgets render first (top of the wrapper) via PinOrder below.
  // Unknown ids are ignored so old settings can never break the list.
  const pinnedIds = Array.isArray(settings.widgets.pinned)
    ? settings.widgets.pinned.filter((x): x is WidgetId => typeof x === "string" && (WIDGET_DEFS as { id: string }[]).some((w) => w.id === x))
    : [];
  function togglePin(id: WidgetId) {
    const next = pinnedIds.includes(id) ? pinnedIds.filter((x) => x !== id) : [...pinnedIds, id].slice(0, 20);
    onSettings({ ...settings, widgets: { ...settings.widgets, pinned: next } });
  }
  function commitDate(raw: string): string {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return raw.slice(0, 16);
    return formatDateTime(d, prefs);
  }
  const pinCtx: PinCtx = {
    pinned: pinnedIds,
    togglePin,
    pinTitle: t("widgets.pin"),
    unpinTitle: t("widgets.unpin"),
  };
  function showAllWidgets() {
    onSettings({ ...settings, widgets: { ...settings.widgets, hidden: [] } });
  }

  // ---- Prayer times (AlAdhan, free, no key) ----
  const [prayer, setPrayer] = useState<{ timings: Record<string, string> | null; loading: boolean; error: string }>({
    timings: null, loading: false, error: "",
  });
  const [detecting, setDetecting] = useState(false);
  const prayerCity = settings.widgets.prayerCity;
  const prayerCountry = settings.widgets.prayerCountry;
  const prayerMethod = settings.widgets.prayerMethod;
  const prayerPresetIdx = CITY_PRESETS.findIndex(
    (c) => c.city.toLowerCase() === prayerCity.trim().toLowerCase() && c.country.toLowerCase() === prayerCountry.trim().toLowerCase(),
  );

  function pickCity(idx: string) {
    const i = Number(idx);
    if (!Number.isInteger(i) || !CITY_PRESETS[i]) return;
    onSettings({
      ...settings,
      widgets: { ...settings.widgets, prayerCity: CITY_PRESETS[i].city, prayerCountry: CITY_PRESETS[i].country },
    });
  }

  function detectCity() {
    if (detecting) return;
    setDetecting(true);
    fetch("https://ipapi.co/json/")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((j) => {
        const city = String(j?.city ?? "").trim();
        const country = String(j?.country_name ?? "").trim();
        if (!city || !country) throw new Error("empty");
        onSettings({ ...settings, widgets: { ...settings.widgets, prayerCity: city.slice(0, 80), prayerCountry: country.slice(0, 80) } });
      })
      .catch((e) => {
        setPrayer((p) => ({ ...p, error: String(e?.message ?? e) }));
      })
      .finally(() => setDetecting(false));
  }
  useEffect(() => {
    const city = settings.widgets.prayerCity;
    const country = settings.widgets.prayerCountry;
    const method = settings.widgets.prayerMethod;
    if (!vis("prayer") || !city.trim()) return;
    const d = new Date();
    const stamp = `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
    const cacheKey = `${city}|${country}|${method}|${stamp}`;
    let dead = false;
    try {
      const raw = localStorage.getItem(PRAYER_CACHE_KEY);
      if (raw) {
        const c = JSON.parse(raw);
        if (c && c.key === cacheKey && c.timings) {
          setPrayer({ timings: c.timings, loading: false, error: "" });
          return;
        }
      }
    } catch { /* ignore */ }
    setPrayer((p) => ({ ...p, loading: true, error: "" }));
    fetch(`https://api.aladhan.com/v1/timingsByCity/${stamp}?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=${method}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((j) => {
        if (dead) return;
        const tm = j?.data?.timings;
        if (!tm) throw new Error("bad response");
        const t: Record<string, string> = {};
        for (const p of PRAYERS) t[p] = String(tm[p] ?? "").slice(0, 5);
        try {
          localStorage.setItem(PRAYER_CACHE_KEY, JSON.stringify({ key: cacheKey, timings: t }));
        } catch { /* ignore */ }
        setPrayer({ timings: t, loading: false, error: "" });
      })
      .catch((e) => {
        if (dead) return;
        setPrayer((p) => (p.timings ? { ...p, loading: false } : { ...p, loading: false, error: String(e?.message ?? e) }));
      });
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, nonce, settings.widgets.prayerCity, settings.widgets.prayerCountry, settings.widgets.prayerMethod, hidden.includes("prayer")]);

  function nextPrayer(timings: Record<string, string>): { name: string; time: string; inMs: number } | null {
    const n = new Date();
    const toDate = (hhmm: string, base: Date) => {
      const [h, m] = hhmm.split(":").map(Number);
      const dt = new Date(base);
      dt.setHours(h || 0, m || 0, 0, 0);
      return dt;
    };
    for (const p of PRAYERS) {
      if (!/^\d{1,2}:\d{2}$/.test(timings[p] ?? "")) continue;
      const dt = toDate(timings[p], n);
      if (dt.getTime() >= n.getTime()) return { name: p, time: timings[p], inMs: dt.getTime() - n.getTime() };
    }
    if (/^\d{1,2}:\d{2}$/.test(timings.Fajr ?? "")) {
      const tmr = new Date(n);
      tmr.setDate(tmr.getDate() + 1);
      const dt = toDate(timings.Fajr, tmr);
      return { name: "Fajr", time: timings.Fajr, inMs: dt.getTime() - n.getTime() };
    }
    return null;
  }

  // ---- Quran audio (mp3quran, free, no key) ----
  const [reciters, setReciters] = useState<Reciter[]>([]);
  const [qLoading, setQLoading] = useState(false);
  const [qError, setQError] = useState("");
  const [reciterId, setReciterId] = useState<number | null>(() => {
    try {
      const v = Number(localStorage.getItem(`${QURAN_KEY}.reciter`));
      return Number.isFinite(v) && v > 0 ? v : null;
    } catch {
      return null;
    }
  });
  const [surahId, setSurahId] = useState<number>(() => {
    try {
      const v = Number(localStorage.getItem(`${QURAN_KEY}.surah`));
      return v >= 1 && v <= 114 ? v : 1;
    } catch {
      return 1;
    }
  });
  useEffect(() => {
    if (!vis("quran")) return;
    let dead = false;
    try {
      const raw = localStorage.getItem(QURAN_RECITERS_KEY);
      if (raw) {
        const c = JSON.parse(raw);
        if (c && Array.isArray(c.list) && Date.now() - Number(c.ts || 0) < 7 * 864e5) {
          // Shape-guard: caches written before `surahs` existed must not crash the render.
          const clean = (c.list as unknown[]).filter((x): x is Reciter => {
            if (!x || typeof x !== "object") return false;
            const r = x as Partial<Reciter>;
            return Number.isFinite(Number(r.id)) && typeof r.name === "string" && !!r.name && typeof r.server === "string" && !!r.server;
          }).map((r) => ({
            ...r,
            surahs: Array.isArray(r.surahs) ? r.surahs.filter((n) => Number.isInteger(n) && n >= 1 && n <= 114) : [],
          }));
          if (clean.length) {
            setReciters(clean);
            return;
          }
        }
      }
    } catch { /* ignore */ }
    setQLoading(true);
    setQError("");
    fetch("https://mp3quran.net/api/v3/reciters?language=ar")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((j) => {
        if (dead) return;
        const arr = Array.isArray(j?.reciters) ? j.reciters : [];
        const list: Reciter[] = arr
          .map((x: any) => ({
            id: Number(x?.id),
            name: String(x?.name ?? "").slice(0, 80),
            server: String(x?.moshaf?.[0]?.server ?? ""),
            surahs: String(x?.moshaf?.[0]?.surah_list ?? "")
              .split(",")
              .map((s) => Number(s))
              .filter((n) => Number.isInteger(n) && n >= 1 && n <= 114),
          }))
          .filter((x: Reciter) => Number.isFinite(x.id) && x.name && x.server);
        try {
          localStorage.setItem(QURAN_RECITERS_KEY, JSON.stringify({ ts: Date.now(), list: list.slice(0, 200) }));
        } catch { /* ignore */ }
        setReciters(list.slice(0, 200));
        setQLoading(false);
      })
      .catch((e) => {
        if (dead) return;
        setQLoading(false);
        setQError(String(e?.message ?? e));
      });
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, hidden.includes("quran")]);
  const [audioError, setAudioError] = useState("");
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  useEffect(() => {
    try {
      if (reciterId) localStorage.setItem(`${QURAN_KEY}.reciter`, String(reciterId));
      localStorage.setItem(`${QURAN_KEY}.surah`, String(surahId));
    } catch { /* ignore */ }
  }, [reciterId, surahId]);
  const reciter = reciters.find((r) => r.id === reciterId) ?? reciters[0] ?? null;
  const reciterSurahs = reciter?.surahs?.length ? reciter.surahs : SUWAR_AR.map((_, i) => i + 1);
  const effectiveSurah = reciterSurahs.includes(surahId) ? surahId : reciterSurahs[0] ?? 1;
  const audioSrc = reciter ? `${reciter.server.replace(/\/$/, "")}/${String(effectiveSurah).padStart(3, "0")}.mp3` : null;
  const [bufUrl, setBufUrl] = useState<string | null>(null);
  const [bufFor, setBufFor] = useState<string | null>(null);
  const [bufPct, setBufPct] = useState<number | null>(null);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);
  const bufUrlRef = useRef<string | null>(null);
  // One audio pipeline for the lifetime of the panel: the element is owned
  // imperatively (never rendered as JSX), so React can never remount it or
  // run two streams at once. All buttons drive this same object.
  const audioObj = useMemo(() => {
    const a = new Audio();
    a.preload = "none";
    return a;
  }, []);
  const navRef = useRef({ list: [] as number[], cur: 1 });
  navRef.current = { list: reciterSurahs, cur: effectiveSurah };
  const rateRef = useRef(rate);
  rateRef.current = rate;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  useEffect(() => {
    const el = audioObj;
    const onPlay = () => {
      setPlaying(true);
      setAudioError("");
      el.playbackRate = rateRef.current;
      el.muted = mutedRef.current;
    };
    const onPause = () => setPlaying(false);
    const onEnd = () => {
      setPlaying(false);
      const { list, cur } = navRef.current;
      if (!list.length) return;
      const i = list.indexOf(cur);
      setSurahId(list[(i + 1) % list.length] ?? 1);
    };
    const onErr = () => {
      setPlaying(false);
      setAudioError(t("widgets.audioError"));
    };
    const onTime = () => {
      setPos(Math.floor(el.currentTime || 0));
      if (Number.isFinite(el.duration) && el.duration > 0) setDur(Math.floor(el.duration));
    };
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("ended", onEnd);
    el.addEventListener("error", onErr);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onTime);
    return () => {
      el.pause();
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("ended", onEnd);
      el.removeEventListener("error", onErr);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onTime);
      if (bufUrlRef.current) URL.revokeObjectURL(bufUrlRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    audioObj.pause();
    audioObj.removeAttribute("src");
    audioObj.load();
    if (bufUrlRef.current) URL.revokeObjectURL(bufUrlRef.current);
    bufUrlRef.current = null;
    setBufUrl(null);
    setBufFor(null);
    setBufPct(null);
    setPlaying(false);
    setAudioError("");
    setPos(0);
    setDur(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioSrc]);
  function fmtTime(s: number): string {
    const m = Math.floor(s / 60);
    const ss = String(s % 60).padStart(2, "0");
    return `${m}:${ss}`;
  }
  async function ensureBuffered(src: string): Promise<string | null> {
    if (bufUrl && bufFor === src) return bufUrl;
    setBufPct(0);
    // Primary path: backend curl with retries + resume into the temp dir,
    // then play the local file — immune to webview streaming stalls.
    try {
      const local = await api.downloadAudio(src);
      const url = convertFileSrc(local);
      if (bufUrlRef.current) URL.revokeObjectURL(bufUrlRef.current);
      bufUrlRef.current = null;
      setBufUrl(url);
      setBufFor(src);
      setBufPct(100);
      return url;
    } catch (e) {
      // Fall through to in-browser fetch below.
    }
    // Fallback: buffer in memory via fetch.
    try {
      const r = await fetch(src);
      if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
      const total = Number(r.headers.get("content-length") || 0);
      const reader = r.body.getReader();
      const chunks: BlobPart[] = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got += value.length;
        if (total > 0) setBufPct(Math.min(99, Math.round((got / total) * 100)));
      }
      const url = URL.createObjectURL(new Blob(chunks as BlobPart[], { type: "audio/mpeg" }));
      if (bufUrlRef.current) URL.revokeObjectURL(bufUrlRef.current);
      bufUrlRef.current = url;
      setBufUrl(url);
      setBufFor(src);
      setBufPct(100);
      return url;
    } catch (e) {
      setBufPct(null);
      setAudioError(String((e as Error)?.message ?? e));
      return null;
    }
  }
  async function toggleAudio() {
    const el = audioObj;
    if (!audioSrc) return;
    if (!el.paused) {
      el.pause();
      return;
    }
    setAudioError("");
    el.playbackRate = rate;
    el.muted = muted;
    const url = await ensureBuffered(audioSrc);
    if (!url) return;
    if (el.getAttribute("src") !== url) el.src = url;
    try {
      await el.play();
    } catch (e) {
      setAudioError(String((e as Error)?.message ?? e));
    }
  }
  function stopAudio() {
    audioObj.pause();
    try {
      audioObj.currentTime = 0;
    } catch { /* ignore */ }
    setPlaying(false);
  }
  function toggleMute() {
    const next = !muted;
    setMuted(next);
    audioObj.muted = next;
  }
  function cycleRate() {
    const speeds = [1, 1.25, 1.5, 2, 0.75];
    const next = speeds[(speeds.indexOf(rate) + 1) % speeds.length];
    setRate(next);
    audioObj.playbackRate = next;
  }
  function seekBy(sec: number) {
    try {
      audioObj.currentTime = Math.max(0, (audioObj.currentTime || 0) + sec);
    } catch { /* ignore */ }
  }

  // ---- Weather (Open-Meteo, free, no key; location via IP) ----
  type Wx = { temp: number; code: number; hum: number; wind: number; city: string; country: string } | null;
  const [wx, setWx] = useState<Wx>(null);
  const [wxLoading, setWxLoading] = useState(false);
  const [wxError, setWxError] = useState("");
  function wxCond(code: number): string {
    if (code === 0 || code === 1) return t("widgets.condClear");
    if (code <= 3) return t("widgets.condCloudy");
    if (code === 45 || code === 48) return t("widgets.condFog");
    if (code >= 51 && code <= 57) return t("widgets.condDrizzle");
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return t("widgets.condRain");
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return t("widgets.condSnow");
    return t("widgets.condStorm");
  }
  useEffect(() => {
    if (!vis("weather")) return;
    let dead = false;
    const GEO_KEY = "easyrf.widgets.geo.v1";
    const WX_KEY = "easyrf.widgets.weather.v1";
    (async () => {
      try {
        const raw = localStorage.getItem(WX_KEY);
        if (raw) {
          const c = JSON.parse(raw);
          if (c && Date.now() - Number(c.ts || 0) < 30 * 60e3 && c.wx) setWx(c.wx);
          else setWxLoading(true);
        } else setWxLoading(true);
      } catch { setWxLoading(true); }
      try {
        let geo: { lat: number; lon: number; city: string; country: string } | null = null;
        try {
          const gr = localStorage.getItem(GEO_KEY);
          if (gr) {
            const c = JSON.parse(gr);
            if (c && Date.now() - Number(c.ts || 0) < 7 * 864e5) geo = c.geo;
          }
        } catch { /* ignore */ }
        if (!geo) {
          const r = await fetch("https://ipapi.co/json/");
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          const j = await r.json();
          geo = { lat: Number(j.latitude), lon: Number(j.longitude), city: String(j.city || ""), country: String(j.country_name || "") };
          if (!Number.isFinite(geo.lat) || !Number.isFinite(geo.lon)) throw new Error("no location");
          try { localStorage.setItem(GEO_KEY, JSON.stringify({ ts: Date.now(), geo })); } catch { /* ignore */ }
        }
        const u = `https://api.open-meteo.com/v1/forecast?latitude=${geo.lat.toFixed(2)}&longitude=${geo.lon.toFixed(2)}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`;
        const r = await fetch(u);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const j = await r.json();
        const cur = j?.current;
        if (!cur) throw new Error("bad response");
        const w: Wx = {
          temp: Math.round(Number(cur.temperature_2m)),
          code: Number(cur.weather_code),
          hum: Math.round(Number(cur.relative_humidity_2m)),
          wind: Math.round(Number(cur.wind_speed_10m)),
          city: geo.city, country: geo.country,
        };
        if (dead) return;
        setWx(w);
        setWxLoading(false);
        setWxError("");
        try { localStorage.setItem(WX_KEY, JSON.stringify({ ts: Date.now(), wx: w })); } catch { /* ignore */ }
      } catch (e) {
        if (dead) return;
        setWxLoading(false);
        setWx((prev) => (prev ? prev : null));
        setWxError(String((e as Error)?.message ?? e));
      }
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, nonce, hidden.includes("weather")]);

  // ---- Board summary (local notes/kanban indexes) ----
  const [boardSum, setBoardSum] = useState<{ open: number; overdue: number; dueToday: number } | null>(null);
  useEffect(() => {
    try {
      const all = JSON.parse(localStorage.getItem("easyrf.kanban.v1") ?? "{}") as Record<string, { tasks?: { column: string; due?: string }[] }>;
      const b = all[root];
      const tasks = Array.isArray(b?.tasks) ? b.tasks : [];
      const today = new Date().toISOString().slice(0, 10);
      let open = 0, overdue = 0, dueToday = 0;
      for (const x of tasks) {
        if (x.column === "done" || x.column === "cancelled") continue;
        open++;
        if (x.due && x.due < today) overdue++;
        else if (x.due === today) dueToday++;
      }
      setBoardSum({ open, overdue, dueToday });
    } catch {
      setBoardSum({ open: 0, overdue: 0, dueToday: 0 });
    }
  }, [root, nonce]);

  // ---- Notes / Bookmarks / AI-chat summaries (local, per project) ----
  type MiniNote = { title: string; body: string; updated: number; link?: string };
  const [noteSum, setNoteSum] = useState<{ total: number; top: MiniNote[] }>({ total: 0, top: [] });
  const [bmSum, setBmSum] = useState<{ total: number; top: { label: string; file: string; line: number; updated: number }[] }>({ total: 0, top: [] });
  const [chatSum, setChatSum] = useState<{ total: number; latest: { title: string; updated: number; msgs: number } | null }>({ total: 0, latest: null });
  // Re-read the small local indexes periodically (15s bucket) and on demand
  // (refresh button / saves), so the glanceable cards stay fresh.
  const summaryTick = Math.floor(now.getTime() / 15000);
  useEffect(() => {
    if (!root) {
      setNoteSum({ total: 0, top: [] });
      setBmSum({ total: 0, top: [] });
      setChatSum({ total: 0, latest: null });
      return;
    }
    try {
      const all = JSON.parse(localStorage.getItem("easyrf.notes.v1") ?? "[]");
      const mine = (Array.isArray(all) ? all : []).filter((n: any) => n && n.root === root);
      const sorted = [...mine].sort((a, b) => (Number(b.updated) || 0) - (Number(a.updated) || 0));
      setNoteSum({
        total: mine.length,
        top: sorted.slice(0, 3).map((l: any) => ({
          title: String(l.title ?? ""),
          body: String(l.body ?? ""),
          updated: Number(l.updated) || 0,
          link: typeof l.link === "string" && l.link ? l.link : undefined,
        })),
      });
    } catch {
      setNoteSum({ total: 0, top: [] });
    }
    try {
      const all = JSON.parse(localStorage.getItem("easyrf.bookmarks.v1") ?? "{}");
      const list = (all && Array.isArray(all[root])) ? all[root] : [];
      const clean = list
        .filter((b: any) => b && typeof b.file === "string" && b.file)
        .map((b: any) => ({
          label: String(b.label ?? ""),
          file: String(b.file),
          line: Math.max(1, Math.floor(Number(b.line) || 1)),
          updated: Number(b.updated) || 0,
        }));
      const sorted = [...clean].sort((a, b) => b.updated - a.updated);
      setBmSum({ total: clean.length, top: sorted.slice(0, 3) });
    } catch {
      setBmSum({ total: 0, top: [] });
    }
    try {
      const all = JSON.parse(localStorage.getItem("easyrf.ai.chats.v1") ?? "{}");
      const list = (all && Array.isArray(all[root])) ? all[root] : [];
      const clean = list.filter((c: any) => c && typeof c.id === "string" && Array.isArray(c.messages));
      const sorted = [...clean].sort((a: any, b: any) => (Number(b.updated) || 0) - (Number(a.updated) || 0));
      const l = sorted[0];
      setChatSum({
        total: clean.length,
        latest: l ? { title: String(l.title || "Chat").slice(0, 80), updated: Number(l.updated) || 0, msgs: l.messages.length } : null,
      });
    } catch {
      setChatSum({ total: 0, latest: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, nonce, refreshKey, summaryTick]);

  // ---- Mini calendar (local month grid) ----
  const [calOff, setCalOff] = useState(0);

  // ---- Password generator (local, crypto-random) ----
  const PW_KEY = "easyrf.widgets.pass.v1";
  const [pwLen, setPwLen] = useState(() => {
    try {
      const n = Number(JSON.parse(localStorage.getItem(PW_KEY) ?? "{}")?.len);
      return Number.isInteger(n) && n >= 8 && n <= 64 ? n : 16;
    } catch {
      return 16;
    }
  });
  const [pwSym, setPwSym] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(PW_KEY) ?? "{}")?.sym;
      return raw == null ? true : !!raw;
    } catch {
      return true;
    }
  });
  const [pw, setPw] = useState("");
  const [pwCopied, setPwCopied] = useState(false);
  function genPw(len: number = pwLen, sym: boolean = pwSym) {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    const digits = "0123456789";
    const symbols = "!@#$%^&*()-_=+[]{};:,.<>?";
    const pool = letters + digits + (sym ? symbols : "");
    try {
      const buf = new Uint32Array(Math.max(8, Math.min(64, len)));
      crypto.getRandomValues(buf);
      setPw(Array.from(buf, (n) => pool[n % pool.length]).join(""));
    } catch {
      let s = "";
      for (let i = 0; i < len; i++) s += pool[Math.floor(Math.random() * pool.length)];
      setPw(s);
    }
    setPwCopied(false);
  }
  useEffect(() => {
    genPw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pwLen, pwSym]);
  useEffect(() => {
    try {
      localStorage.setItem(PW_KEY, JSON.stringify({ len: pwLen, sym: pwSym }));
    } catch { /* ignore */ }
  }, [pwLen, pwSym]);
  const pwBits = (() => {
    const pool = 52 + 10 + (pwSym ? 26 : 0);
    return Math.round(pwLen * Math.log2(pool));
  })();
  async function copyPw() {
    if (!pw) return;
    try {
      const ok = await copyFallback(pw);
      setPwCopied(ok);
      if (ok) setTimeout(() => setPwCopied(false), 1500);
    } catch { /* ignore */ }
  }

  // ---- Countdown (this machine) ----
  const CD_KEY = "easyrf.widgets.countdown.v1";
  const [cdLabel, setCdLabel] = useState(() => {
    try { return String(JSON.parse(localStorage.getItem(CD_KEY) ?? "{}")?.label ?? ""); } catch { return ""; }
  });
  const [cdDate, setCdDate] = useState(() => {
    try { return String(JSON.parse(localStorage.getItem(CD_KEY) ?? "{}")?.date ?? ""); } catch { return ""; }
  });
  useEffect(() => {
    try { localStorage.setItem(CD_KEY, JSON.stringify({ label: cdLabel, date: cdDate })); } catch { /* ignore */ }
  }, [cdLabel, cdDate]);
  const cdDays = (() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cdDate)) return null;
    const t = new Date();
    const a = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
    const b = new Date(`${cdDate}T00:00:00`).getTime();
    if (Number.isNaN(b)) return null;
    return Math.round((b - a) / 864e5);
  })();

  const r = data.run;
  const g = data.git;
  const dirty = g ? g.staged.length + g.unstaged.length + g.untracked.length : 0;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <span className="muted" style={{ fontSize: 12 }}>{t("health.reportTitle")}</span>
        <span style={{ flex: 1 }} />
        {hidden.length > 0 && (
          <button onClick={showAllWidgets} title={t("widgets.showAllHint")}>
            <Eye size={13} /> {t("widgets.hidden", { n: hidden.length } as any)}
          </button>
        )}
        <button onClick={() => setNonce((n) => n + 1)} disabled={loading} title={t("common.refresh")}>{t("common.refresh")}</button>
      </div>
      <div ref={widgetListRef} onScroll={(e) => { savedScrollTop.current = (e.currentTarget as HTMLDivElement).scrollTop; }} style={{ display: "flex", flexDirection: "column", gap: 12, overflowY: "auto", overflowAnchor: "none", paddingBottom: 4, flex: 1, minHeight: 0, alignItems: "stretch", overscrollBehavior: "contain" }}>
        <WidgetPinCtx.Provider value={pinCtx}>
        <PinOrder pinned={pinnedIds} dividerLabel={t("widgets.pinned")}>
        {vis("run") && (
        <Card title={t("widgets.lastRun")} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="run" action={<button onClick={() => onFocus("results")}>{t("tabs.results")}</button>}>
          {!r ? (
            <span className="muted" style={{ fontSize: 12 }}>{t("widgets.noRuns")}</span>
          ) : (
            <>
              <div dir="ltr" style={{ fontSize: 20, fontWeight: 700 }}>
                <span style={{ color: "var(--green)" }}>✓{r.passed}</span>{" "}
                <span style={{ color: r.failed ? "var(--red)" : "var(--muted)" }}>✗{r.failed}</span>{" "}
                {r.skipped > 0 && <span className="muted">○{r.skipped}</span>}
              </div>
              <div className="muted" dir="ltr" style={{ fontSize: 11, overflowWrap: "anywhere" }}>
                {r.suites.join(", ") || "—"}
              </div>
              <div className="muted" style={{ fontSize: 11 }}>{formatDateTime(new Date(r.ts * 1000), prefs)}</div>
            </>
          )}
        </Card>
        )}
        {vis("git") && (
        <Card title="⎇ Git" onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="git" action={<button onClick={() => onFocus("git")}>{t("tabs.git")}</button>}>
          {!g ? (
            <span className="muted" style={{ fontSize: 12 }}>{loading ? "…" : t("git.notRepo")}</span>
          ) : (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{g.branch || "…"}</div>
              <div className="muted" style={{ fontSize: 12 }}>
                {g.clean ? t("git.clean") : t("git.dirty", { n: dirty })}
                {(g.ahead > 0 || g.behind > 0) && <span dir="ltr"> · ↑{g.ahead} ↓{g.behind}</span>}
              </div>
            </>
          )}
        </Card>
        )}
        {vis("env") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><FlaskConical size={13} /> {data.env?.name ?? "…"}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="env" action={<button onClick={onOpenEnv}>{t("topbar.env")}</button>}>
          {data.env ? (
            <>
              <div dir="ltr" style={{ fontSize: 16, fontWeight: 700 }}>{data.env.vars} <span className="muted" style={{ fontSize: 11, fontWeight: 400 }}>{t("widgets.variables")}</span></div>
              <div className="muted" style={{ fontSize: 12 }}>{data.env.suites} {t("widgets.suites")} · {data.env.log}</div>
            </>
          ) : (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          )}
        </Card>
        )}
        {vis("health") && (
        <Card title={t("health.reportTitle")} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="health" action={<button onClick={() => onFocus("health")}>{t("tabs.health")}</button>}>
          {data.health ? (
            <div dir="ltr" style={{ fontSize: 13, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <span title={t("health.layersHint")} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><TriangleAlert size={13} /> <b>{data.health.violations}</b></span>
              <span title={t("health.docsHint")} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><FileText size={13} /> <b>{data.health.undocumented}</b></span>
              <span title={t("health.dupesHint")} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Users size={13} /> <b>{data.health.dupes}</b></span>
            </div>
          ) : (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          )}
          {data.health && (
            <div className="muted" style={{ fontSize: 11 }}>{t("widgets.violations")} · {t("widgets.undocumented")} · {t("widgets.duplicates")}</div>
          )}
        </Card>
        )}
        {vis("tags") && (
        <Card title={t("tabs.tags")} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="tags" action={<button onClick={() => onFocus("tags")}>{t("tabs.tags")}</button>}>
          {data.tags ? (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{data.tags.total}</div>
              <div className="muted" dir="ltr" style={{ fontSize: 11, overflowWrap: "anywhere" }}>
                {data.tags.top.map((x) => `${x.tag}×${x.count}`).join(" · ") || "—"}
              </div>
            </>
          ) : (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          )}
        </Card>
        )}
        {vis("suites") && (
        <Card title={t("widgets.suites")} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="suites" action={<button className="primary" onClick={onOpenRun}>{t("runner.run")}</button>}>
          {data.suites ? (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{data.suites.total}{data.suites.truncated ? "+" : ""}</div>
              <div className="muted" style={{ fontSize: 11 }}>{t("widgets.suitesHint")}</div>
            </>
          ) : (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          )}
        </Card>
        )}
        {vis("focus") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Timer size={13} /> {t("widgets.focus")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="focus">
          <div dir="ltr" style={{ fontSize: 22, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {String(Math.floor(fLeft / 60)).padStart(2, "0")}:{String(fLeft % 60).padStart(2, "0")}
          </div>
          <div className="muted" style={{ fontSize: 11 }}>
            {fMode === "work" ? t("widgets.work") : t("widgets.break")} · {t("widgets.cycle")} {fCycles + (fMode === "work" ? 1 : 0)}
            {fRunning ? ` · ${t("widgets.running")}` : ""}
          </div>
          <div style={{ height: 4, borderRadius: 2, background: "var(--border)", marginTop: 4 }}>
            <div style={{ height: "100%", borderRadius: 2, background: "var(--accent)", width: `${fTotal > 0 ? Math.round((100 * (fTotal - fLeft)) / fTotal) : 0}%` }} />
          </div>
          <div className="row wrap" style={{ gap: 4, marginTop: 6 }}>
            <button className="primary" onClick={focusToggle} style={{ minHeight: 30, fontSize: 12 }}>
              {fRunning ? t("widgets.pauseT") : t("widgets.start")}
            </button>
            <button onClick={focusReset} title={t("widgets.reset")} style={{ minHeight: 30, fontSize: 12 }}>↺</button>
            <button onClick={focusSkip} title={t("widgets.skip")} style={{ minHeight: 30, fontSize: 12, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Play size={13} /></button>
            <label className="muted" style={{ fontSize: 11, display: "inline-flex", gap: 4, alignItems: "center" }}>
              {t("widgets.workLen")}
              <input type="number" min={1} max={180} value={fWork} disabled={fRunning}
                onChange={(e) => setFWork(Math.min(180, Math.max(1, Math.round(Number(e.target.value) || 25))))}
                style={{ width: 52, fontSize: 12 }} />
            </label>
            <label className="muted" style={{ fontSize: 11, display: "inline-flex", gap: 4, alignItems: "center" }}>
              {t("widgets.breakLen")}
              <input type="number" min={1} max={60} value={fBreak} disabled={fRunning}
                onChange={(e) => setFBreak(Math.min(60, Math.max(1, Math.round(Number(e.target.value) || 5))))}
                style={{ width: 52, fontSize: 12 }} />
            </label>
          </div>
        </Card>
        )}
        {vis("todos") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><ListTodo size={13} /> {t("widgets.todos")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="todos" action={<button onClick={() => onFocus("notes")}>{t("tabs.notes")}</button>}>
          {!data.todos ? (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          ) : (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{data.todos.total}</div>
              <div className="muted" dir="ltr" style={{ fontSize: 11, overflowWrap: "anywhere" }}>
                {data.todos.top.map((x) => `${x.kind}×${x.count}`).join(" · ") || "—"}
              </div>
            </>
          )}
        </Card>
        )}
        {vis("stats") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><BarChart3 size={13} /> {t("widgets.stats")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="stats" action={<button onClick={() => onFocus("stats")}>{t("tabs.stats")}</button>}>
          {!data.stats ? (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          ) : (
            <div dir="ltr" style={{ fontSize: 13, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <span title={t("side.keywords")} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Wrench size={13} /> <b>{data.stats.keywords}</b></span>
              <span title={t("side.variables")} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Package size={13} /> <b>{data.stats.vars}</b></span>
              <span title={t("stats.files")} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><FileText size={13} /> <b>{data.stats.files}</b></span>
            </div>
          )}
        </Card>
        )}
        {vis("weather") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><CloudSun size={13} /> {t("widgets.weather")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="weather" action={<button onClick={() => setNonce((n) => n + 1)} disabled={wxLoading} title={t("common.refresh")}>↻</button>}>
          {!wx ? (
            <span className="muted" style={{ fontSize: 12 }}>{wxLoading ? "…" : wxError || t("widgets.weatherEmpty")}</span>
          ) : (
            <>
              <div dir="ltr" style={{ fontSize: 22, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
                {wx.code === 0 ? <Sun size={26} /> : wx.code <= 3 ? <CloudSun size={26} /> : wx.code === 45 || wx.code === 48 ? <CloudFog size={26} /> : wx.code <= 57 ? <CloudRainWind size={26} /> : wx.code <= 82 ? <CloudRainWind size={26} /> : wx.code <= 86 ? <CloudFog size={26} /> : <CloudRainWind size={26} />} {wx.temp}°
              </div>
              <div className="muted" style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6 }} dir="auto">
                {wxCond(wx.code)} · <Droplets size={12} /> {wx.hum}% · <Wind size={12} /> {wx.wind}
              </div>
              <div className="muted" style={{ fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} dir="auto">
                {[wx.city, wx.country].filter(Boolean).join(", ")}
              </div>
            </>
          )}
        </Card>
        )}
        {vis("today") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><CalendarDays size={13} /> {t("widgets.today")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="today">
          <div style={{ fontSize: 17, fontWeight: 700 }}>
            {now.toLocaleDateString(lang === "ar" ? "ar" : "en", { weekday: "long" })}
          </div>
          <div className="muted" style={{ fontSize: 12 }}>
            {now.toLocaleDateString(lang === "ar" ? "ar" : "en", { year: "numeric", month: "long", day: "numeric" })}
          </div>
          <div className="muted" dir="auto" style={{ fontSize: 12 }}>
            {(() => {
              try {
                return new Intl.DateTimeFormat(`${lang}-u-ca-islamic-umalqura`, { year: "numeric", month: "long", day: "numeric" }).format(now);
              } catch {
                return "";
              }
            })()}
          </div>
        </Card>
        )}
        {vis("board") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><LayoutGrid size={13} /> {t("widgets.board")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="board" action={<button onClick={() => onFocus("kanban")}>{t("tabs.kanban")}</button>}>
          {!boardSum ? (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          ) : (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{boardSum.open}</div>
              <div className="muted" style={{ fontSize: 12 }}>
                {boardSum.overdue > 0 && <span style={{ color: "var(--red)" }}>⚠ {boardSum.overdue} {t("widgets.boardOverdue")} · </span>}
                {boardSum.dueToday > 0 ? `${boardSum.dueToday} ${t("widgets.boardDueToday")}` : t("widgets.boardOpen")}
              </div>
            </>
          )}
        </Card>
        )}
        {vis("notes") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><StickyNote size={13} /> {t("widgets.notes")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="notes" action={<button onClick={() => onFocus("notes")}>{t("tabs.notes")}</button>}>
          {!noteSum.total ? (
            <span className="muted" style={{ fontSize: 12 }}>{t("widgets.notesEmpty")}</span>
          ) : (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{noteSum.total}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 2 }}>
                {noteSum.top.map((n) => (
                  <button
                    key={`${n.updated}-${n.title}`}
                    className="calc-history-main" style={{ padding: "3px 0" }}
                    // Open the Notes panel itself: jumping straight to a note's
                    // linked file errors when that file was moved or deleted
                    // ("No such file or directory"), so never jump from here.
                    onClick={() => onFocus("notes")}
                    title={n.title || t("tabs.notes")}
                  >
                    <code dir="auto">{n.title || n.body.slice(0, 80) || "—"}</code>
                    {n.updated > 0 && <span className="muted calc-history-ts">{formatDateTime(new Date(n.updated), prefs)}</span>}
                  </button>
                ))}
              </div>
            </>
          )}
        </Card>
        )}
        {vis("bookmarks") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Bookmark size={13} /> {t("widgets.bookmarks")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="bookmarks" action={<button onClick={() => onFocus("bookmarks")}>{t("tabs.bookmarks")}</button>}>
          {!bmSum.total ? (
            <span className="muted" style={{ fontSize: 12 }}>{t("widgets.bookmarksEmpty")}</span>
          ) : (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{bmSum.total}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 2 }}>
                {bmSum.top.map((b) => (
                  <button
                    key={`${b.file}:${b.line}`} className="calc-history-main" style={{ padding: "3px 0" }}
                    onClick={() => { if (onJump) onJump(b.file, b.line); else onFocus("bookmarks"); }}
                    title={`${stripRootPrefix(root, b.file)}:${b.line}`}
                  >
                    <code dir="auto">{b.label || stripRootPrefix(root, b.file)}:{b.line}</code>
                  </button>
                ))}
              </div>
            </>
          )}
        </Card>
        )}
        {vis("chats") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Bot size={13} /> {t("widgets.chats")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="chats" action={<button onClick={() => onFocus("ai")}>{t("widgets.chatsOpen")}</button>}>
          {!chatSum.total ? (
            <span className="muted" style={{ fontSize: 12 }}>{t("widgets.chatsEmpty")}</span>
          ) : (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{chatSum.total}</div>
              {chatSum.latest && (
                <button className="calc-history-main" style={{ padding: "3px 0" }} onClick={() => onFocus("ai")} title={chatSum.latest.title}>
                  <code dir="auto">{chatSum.latest.title}</code>
                  <span className="muted calc-history-ts">
                    {chatSum.latest.msgs} {t("widgets.chatsMsgs")} · {formatDateTime(new Date(chatSum.latest.updated), prefs)}
                  </span>
                </button>
              )}
            </>
          )}
        </Card>
        )}
        {vis("runs") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><History size={13} /> {t("widgets.runs")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="runs" action={<button onClick={() => onFocus("results")}>{t("tabs.results")}</button>}>
          {!data.runs?.length ? (
            <span className="muted" style={{ fontSize: 12 }}>{loading ? "…" : t("widgets.noRuns")}</span>
          ) : (
            <>
              <div dir="ltr" style={{ display: "flex", gap: 4, alignItems: "center" }}>
                {data.runs.map((x, i) => (
                  <span
                    key={`${x.ts}-${i}`}
                    title={`${x.passed}✓ ${x.failed}✗${x.skipped ? ` ○${x.skipped}` : ""} · ${formatDateTime(new Date(x.ts * 1000), prefs)}`}
                    style={{ width: 12, height: 12, borderRadius: 4, background: x.failed ? "var(--red)" : "var(--green)", opacity: 1 - i * 0.09 }}
                  />
                ))}
              </div>
              <div className="muted" style={{ fontSize: 11 }} dir="ltr">
                {data.runs.filter((x) => !x.failed).length}/{data.runs.length} {t("widgets.runsClean")}
              </div>
            </>
          )}
        </Card>
        )}
        {vis("docs") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><FileText size={13} /> {t("widgets.docs")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="docs" action={<button onClick={() => onFocus("docs")}>{t("tabs.docs")}</button>}>
          {!data.docs ? (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          ) : (
            <>
              <div dir="ltr" style={{ fontSize: 16, fontWeight: 700 }}>
                {(() => {
                  const total = data.stats?.keywords ?? 0;
                  if (total <= 0) return `${data.docs!.kwMissing + data.docs!.testMissing}`;
                  return `${Math.max(0, Math.round((100 * (total - data.docs!.kwMissing)) / total))}%`;
                })()}
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                {data.docs.kwMissing + data.docs.testMissing} {t("widgets.docsUndoc")}
              </div>
            </>
          )}
        </Card>
        )}
        {vis("dupes") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Copy size={13} /> {t("widgets.dupes")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="dupes" action={<button onClick={() => onFocus("dupes")}>{t("tabs.dupes")}</button>}>
          {data.dupes == null ? (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          ) : (
            <>
              <div dir="ltr" style={{ fontSize: 16, fontWeight: 700, color: data.dupes ? "var(--yellow)" : "var(--green)" }}>{data.dupes}</div>
              <div className="muted" style={{ fontSize: 12 }}>{t("widgets.dupesBlocks")}</div>
            </>
          )}
        </Card>
        )}
        {vis("commits") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><GitBranch size={13} /> {t("widgets.commits")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="commits" action={<button onClick={() => onFocus("git")}>{t("tabs.git")}</button>}>
          {!commits.length ? (
            <span className="muted" style={{ fontSize: 12 }}>{loading ? "…" : t("widgets.commitsEmpty")}</span>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {commits.map((c) => (
                <div key={c.hash} style={{ minWidth: 0 }}>
                  <div dir="auto" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={c.message}>
                    <code dir="ltr" className="muted" style={{ fontSize: 10.5 }}>{c.hash.slice(0, 7)}</code>{" "}{c.message || "—"}
                  </div>
                  <div className="muted" style={{ fontSize: 10.5 }} dir="auto">{c.author} · {commitDate(c.date)}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
        )}
        {vis("calendar") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><CalendarDays size={13} /> {t("widgets.calendar")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="calendar">
          {(() => {
            const base = new Date(now.getFullYear(), now.getMonth() + calOff, 1);
            const y = base.getFullYear(), m = base.getMonth();
            let weekStart = 0;
            try {
              const loc = new (Intl as any).Locale(lang === "ar" ? "ar" : "en");
              const fd = Number(loc?.weekInfo?.firstDay);
              weekStart = Number.isFinite(fd) ? fd % 7 : 0;
            } catch { weekStart = lang === "ar" ? 6 : 0; }
            const locale = lang === "ar" ? "ar" : "en";
            const heads: string[] = [];
            for (let i = 0; i < 7; i++) heads.push(new Date(2024, 0, 7 + ((weekStart + i) % 7)).toLocaleDateString(locale, { weekday: "short" }));
            const lead = (new Date(y, m, 1).getDay() - weekStart + 7) % 7;
            const days = new Date(y, m + 1, 0).getDate();
            const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
            const isThisMonth = calOff === 0;
            return (
              <>
                <div className="row" style={{ justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <button onClick={() => setCalOff((o) => o - 1)} aria-label="‹">‹</button>
                  <strong dir="auto" style={{ fontSize: 12 }}>{base.toLocaleDateString(locale, { month: "long", year: "numeric" })}</strong>
                  <span className="row" style={{ gap: 2 }}>
                    <button onClick={() => setCalOff(0)} title={t("widgets.calToday")} style={{ fontSize: 11 }}>•</button>
                    <button onClick={() => setCalOff((o) => o + 1)} aria-label="›">›</button>
                  </span>
                </div>
                <div dir="ltr" style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, textAlign: "center" }}>
                  {heads.map((h, i) => (<span key={`h${i}`} className="muted" style={{ fontSize: 10 }}>{h}</span>))}
                  {cells.map((d, i) => (
                    d == null ? <span key={`b${i}`} /> : (
                      <span
                        key={`d${d}`}
                        style={{
                          fontSize: 11, padding: "2px 0", borderRadius: 4,
                          ...(isThisMonth && d === now.getDate() ? { background: "var(--accent)", color: "#fff", fontWeight: 700 } : {}),
                        }}
                      >
                        {d}
                      </span>
                    )
                  ))}
                </div>
              </>
            );
          })()}
        </Card>
        )}
        {vis("worldclock") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Globe size={13} /> {t("widgets.worldclock")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="worldclock">
          {[
            { label: t("widgets.wcLocal"), tz: undefined as string | undefined },
            { label: "UTC", tz: "UTC" },
            { label: t("widgets.wcRiyadh"), tz: "Asia/Riyadh" },
          ].map((z) => (
            <div key={z.label} className="row" style={{ fontSize: 12, justifyContent: "space-between" }}>
              <span>{z.label}</span>
              <span dir="ltr" style={{ fontFamily: "var(--mono)", fontVariantNumeric: "tabular-nums" }}>
                {now.toLocaleTimeString(lang === "ar" ? "ar" : "en", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: !use24, ...(z.tz ? { timeZone: z.tz } : {}) })}
              </span>
            </div>
          ))}
        </Card>
        )}
        {vis("password") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><KeyRound size={13} /> {t("widgets.password")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="password" action={<button onClick={() => genPw()} title={t("widgets.passRegen")}>↻</button>}>
          <div dir="ltr" style={{ fontFamily: "var(--mono)", fontSize: 13, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minHeight: 18 }} title={pw}>
            {pw || "…"}
          </div>
          <div className="muted" style={{ fontSize: 10.5 }} dir="ltr">{pwBits} {t("widgets.passBits")}</div>
          <div className="row wrap" style={{ gap: 6, marginTop: 4 }}>
            <label className="muted" style={{ fontSize: 11, display: "inline-flex", gap: 4, alignItems: "center" }}>
              {t("widgets.passLen")}
              <input
                type="number" min={8} max={64} value={pwLen}
                onChange={(e) => setPwLen(Math.min(64, Math.max(8, Math.round(Number(e.target.value) || 16))))}
                style={{ width: 52, fontSize: 12 }}
              />
            </label>
            <label className="muted" style={{ fontSize: 11, display: "inline-flex", gap: 4, alignItems: "center" }}>
              <input type="checkbox" checked={pwSym} onChange={(e) => setPwSym(e.target.checked)} /> {t("widgets.passSymbols")}
            </label>
          </div>
          <div className="row" style={{ gap: 4, marginTop: 4 }}>
            <button onClick={() => genPw()} style={{ fontSize: 12 }}>{t("widgets.passRegen")}</button>
            <button className="primary" onClick={copyPw} style={{ fontSize: 12 }}>{pwCopied ? `✓ ${t("widgets.passCopied")}` : t("widgets.passCopy")}</button>
          </div>
        </Card>
        )}
        {vis("problems") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><TriangleAlert size={13} /> {t("widgets.problems")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="problems" action={<button onClick={() => onFocus("problems")}>{t("tabs.problems")}</button>}>
          {!problems || (problems.fileCount === 0 && problems.projectCount === 0) ? (
            <div style={{ fontSize: 13, color: "var(--green)", fontWeight: 700 }}>✓ {t("widgets.problemsNone")}</div>
          ) : (
            <>
              <div dir="ltr" style={{ fontSize: 16, fontWeight: 700, color: problems.fileCount ? "var(--red)" : "var(--muted)" }}>{problems.fileCount}</div>
              <div className="muted" style={{ fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} dir="auto">
                {problems.fileName ? stripRootPrefix(root, problems.fileName) : ""} · {problems.projectCount} {t("widgets.problemsTotal")}
              </div>
            </>
          )}
        </Card>
        )}
        {vis("launchpad") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><LayoutGrid size={13} /> {(t as any)("widgets.launchpad") ?? "Explorer launchpad"}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="launchpad">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {(["outline", "suites", "debug", "locators", "history", "coverage", "graph", "env", "db", "trace", "evidence", "todos"] as PanelId[]).map((id) => (
              <button key={id} onClick={() => onFocus(id)} style={{ fontSize: 11 }} title={`Open ${id} panel`}>
                {id}
              </button>
            ))}
          </div>
          <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>Jump to any explorer panel.</div>
        </Card>
        )}
        {vis("countdown") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Hourglass size={13} /> {t("widgets.countdown")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="countdown">
          <input value={cdLabel} onChange={(e) => setCdLabel(e.target.value.slice(0, 60))}
            placeholder={t("widgets.countdownLabel")} dir="auto" style={{ width: "100%", fontSize: 12, marginBottom: 4 }} />
          <input type="date" value={cdDate} onChange={(e) => setCdDate(e.target.value)} aria-label={t("widgets.countdownDate")} style={{ width: "100%", fontSize: 12 }} />
          <div dir="ltr" style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
            {cdDays == null ? "—" : cdDays === 0 ? t("widgets.countdownToday") : cdDays > 0 ? `${cdDays} ${t("widgets.countdownDays")}` : `${-cdDays} ${t("widgets.countdownAgo")}`}
          </div>
        </Card>
        )}
        {vis("clock") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Clock3 size={13} /> {t("widgets.clock")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="clock" action={<button onClick={() => setUse24((v) => !v)} title={use24 ? "12h" : "24h"}>{use24 ? "24h" : "12h"}</button>}>
          <div dir="ltr" style={{ fontSize: 22, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {now.toLocaleTimeString(lang === "ar" ? "ar" : "en", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: !use24 })}
          </div>
          <div className="muted" style={{ fontSize: 11 }}>
            {now.toLocaleDateString(lang === "ar" ? "ar" : "en", { weekday: "long", year: "numeric", month: "short", day: "numeric" })}
          </div>
        </Card>
        )}
        {vis("calc") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Gauge size={13} /> {t("widgets.calc")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="calc">
          <div dir="ltr" style={{ fontFamily: "var(--mono)", fontSize: 16, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minHeight: 22 }} title={calcExpr || "0"}>
            {calcExpr || "0"}
          </div>
          <div dir="ltr" style={{ fontFamily: "var(--mono)", fontSize: 13, color: calcOut === t("widgets.calcError") ? "var(--red)" : "var(--green)", minHeight: 18 }}>
            {calcOut != null ? `= ${calcOut}` : ""}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4, marginTop: 4 }}>
            {CALC_KEYS.map((k) => (
              <button
                key={k}
                onClick={() => calcPress(k)}
                className={k === "=" ? "primary" : ""}
                style={{ minHeight: 30, fontSize: 13, padding: 2 }}
              >
                {k}
              </button>
            ))}
          </div>
          {!!calcHist.length && (
            <div style={{ marginTop: 6 }}>
              <div className="row" style={{ gap: 4, marginBottom: 4 }}>
                <button
                  onClick={() => setCalcHistOpen((v) => !v)}
                  title={calcHistOpen ? t("widgets.calcHide") : t("widgets.calcShow")}
                  aria-expanded={calcHistOpen}
                  style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11 }}
                >
                  <History size={12} /> {t("widgets.calcHistory")} ({calcHist.length}) {calcHistOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
                <span style={{ flex: 1 }} />
                <button
                  onClick={calcClearHist}
                  title={t("widgets.calcClearHint")}
                  aria-label={t("widgets.calcClear")}
                  style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, opacity: 0.75 }}
                >
                  <Trash2 size={12} /> {t("widgets.calcClear")}
                </button>
              </div>
              {calcHistOpen && (
                <div className="calc-history">
                  {calcHist.map((h, i) => (
                    <div key={`${h.ts}-${h.expr}-${i}`} className="calc-history-row">
                      <button
                        className="calc-history-main"
                        onClick={() => { setCalcExpr(h.expr); setCalcOut(h.out); }}
                        title={t("widgets.calcUse")}
                      >
                        <code dir="ltr">{h.expr} = {h.out}</code>
                        {h.ts > 0 && <span className="muted calc-history-ts">{formatDateTime(new Date(h.ts), prefs)}</span>}
                      </button>
                      <button
                        className="calc-history-del"
                        onClick={() => calcRemoveAt(i)}
                        title={t("widgets.calcDelete")}
                        aria-label={t("widgets.calcDelete")}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
        )}
        {vis("prayer") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><MapPin size={13} /> {t("widgets.prayer")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="prayer" action={<button onClick={() => setNonce((n) => n + 1)} disabled={prayer.loading} title={t("common.refresh")}>↻</button>}>
          {!prayer.timings && !prayer.error ? (
            <span className="muted" style={{ fontSize: 12 }}>{prayer.loading ? "…" : t("widgets.prayerEmpty")}</span>
          ) : prayer.error && !prayer.timings ? (
            <span style={{ fontSize: 12, color: "var(--red)" }}>{prayer.error}</span>
          ) : (
            <>
              <div className="row" style={{ gap: 4 }}>
                <select value={prayerPresetIdx >= 0 ? String(prayerPresetIdx) : "custom"}
                  onChange={(e) => { if (e.target.value !== "custom") pickCity(e.target.value); }}
                  title={t("widgets.location")} aria-label={t("widgets.location")}
                  style={{ flex: 1, minWidth: 0, fontSize: 12 }}>
                  {prayerPresetIdx < 0 && <option value="custom">{prayerCity}, {prayerCountry}</option>}
                  {CITY_PRESETS.map((c, i) => (
                    <option key={`${c.city}-${c.country}`} value={String(i)}>{c.city}, {c.country}</option>
                  ))}
                </select>
                <button onClick={detectCity} disabled={detecting} title={t("widgets.detectLocation")} aria-label={t("widgets.detectLocation")} style={{ display: "inline-flex", alignItems: "center" }}>
                  {detecting ? "…" : <MapPin size={13} />}
                </button>
              </div>
              {(() => {
                const nx = prayer.timings ? nextPrayer(prayer.timings) : null;
                if (!nx) return null;
                const s = Math.max(0, Math.floor(nx.inMs / 1000));
                const hh = Math.floor(s / 3600);
                const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
                const ss = String(s % 60).padStart(2, "0");
                return (
                  <>
                    <div className="muted" style={{ fontSize: 11 }}>{t("widgets.nextPrayer")}</div>
                    <div dir="ltr" style={{ fontSize: 18, fontWeight: 700 }}>
                      {nx.name} <span style={{ color: "var(--accent)" }}>{nx.time}</span>
                    </div>
                    <div dir="ltr" style={{ fontSize: 12, fontVariantNumeric: "tabular-nums", color: "var(--muted)" }}>
                      −{hh}:{mm}:{ss}
                    </div>
                  </>
                );
              })()}
              <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 6, maxHeight: 190, overflowY: "auto" }}>
                {PRAYERS.map((p) => (
                  <div key={p} className="row" style={{ fontSize: 12 }}>
                    <span style={{ flex: 1 }}>{p}</span>
                    <span dir="ltr" style={{ fontFamily: "var(--mono)" }}>{prayer.timings?.[p] ?? "…"}</span>
                  </div>
                ))}
              </div>
              <div className="muted" style={{ fontSize: 10, marginTop: 4 }} dir="auto">
                {settings.widgets.prayerCity}, {settings.widgets.prayerCountry}
              </div>
            </>
          )}
        </Card>
        )}
        {vis("quran") && (
        <Card title={<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><BookOpen size={13} /> {t("widgets.quran")}</span>} onHide={hideWidget} hideLabel={t("widgets.hide")} hideId="quran">
          <div className="row wrap" style={{ gap: 4 }}>
            <select value={reciter?.id ?? ""} onChange={(e) => { setReciterId(Number(e.target.value) || null); setAudioError(""); setPlaying(false); }}
              title={t("widgets.reciter")} style={{ flex: "2 1 140px", minWidth: 0, fontSize: 12 }}>
              {!reciter && <option value="">{qLoading ? "…" : t("widgets.reciter")}</option>}
              {reciters.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            <select value={effectiveSurah} onChange={(e) => { setSurahId(Number(e.target.value) || 1); setAudioError(""); setPlaying(false); }}
              title={t("widgets.surah")} style={{ flex: "1 1 110px", minWidth: 0, fontSize: 12 }}>
              {reciterSurahs.map((id) => (
                <option key={id} value={id}>{id}. {SUWAR_AR[id - 1]}</option>
              ))}
            </select>
          </div>
          {qError && !reciters.length ? (
            <span style={{ fontSize: 12, color: "var(--red)" }}>{qError}</span>
          ) : audioSrc ? (
            <>
              <div className="row" style={{ marginTop: 6 }}>
                <button onClick={() => { setSurahId((s) => { const i = reciterSurahs.indexOf(effectiveSurah); return reciterSurahs[(i - 1 + reciterSurahs.length) % reciterSurahs.length] ?? 1; }); setAudioError(""); setPlaying(false); }} title="‹">‹</button>
                <span className="muted" dir="auto" style={{ flex: 1, fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {effectiveSurah}. {SUWAR_AR[effectiveSurah - 1]}
                </span>
                <button onClick={() => { setSurahId((s) => { const i = reciterSurahs.indexOf(effectiveSurah); return reciterSurahs[(i + 1) % reciterSurahs.length] ?? 1; }); setAudioError(""); setPlaying(false); }} title="›">›</button>
                <button onClick={() => { if (audioSrc) void api.openPath(audioSrc).catch((e) => setAudioError(String(e))); }} title={t("widgets.openBrowser")} aria-label={t("widgets.openBrowser")}>↗</button>
              </div>
              <div className="row" style={{ marginTop: 4 }}>
                <button className="primary" onClick={toggleAudio} title={playing ? t("widgets.pause") : t("widgets.playQuran")} style={{ minWidth: 40, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  {playing ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <button onClick={stopAudio} title={t("widgets.stop")} aria-label={t("widgets.stop")} style={{ display: "inline-flex", alignItems: "center" }}><Square size={13} /></button>
                <button onClick={() => seekBy(-10)} title={t("widgets.seekBack")} aria-label={t("widgets.seekBack")}>↺<span style={{ fontSize: 10 }}>10</span></button>
                <button onClick={() => seekBy(10)} title={t("widgets.seekFwd")} aria-label={t("widgets.seekFwd")}><span style={{ fontSize: 10 }}>10</span>↻</button>
                <button onClick={toggleMute} title={muted ? t("widgets.unmute") : t("widgets.mute")} aria-label={muted ? t("widgets.unmute") : t("widgets.mute")} style={{ display: "inline-flex", alignItems: "center" }}>
                  {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                </button>
                <button onClick={cycleRate} title={t("widgets.speed")} aria-label={t("widgets.speed")} style={{ fontVariantNumeric: "tabular-nums" }}>
                  {rate}×
                </button>
                <span className="muted" dir="ltr" style={{ fontSize: 11, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                  {audioError ? "" : playing ? <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Music size={12} /> {t("widgets.playing")} · {fmtTime(pos)}{dur > 0 ? ` / ${fmtTime(dur)}` : ""}</span> : bufPct != null && bufPct < 100 ? <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Hourglass size={12} /> {bufPct}%</span> : t("widgets.pausedHint")}
                </span>
              </div>
              {dur > 0 && (
                <div
                  role="slider"
                  aria-label={t("widgets.seekFwd")}
                  aria-valuemin={0}
                  aria-valuemax={dur}
                  aria-valuenow={pos}
                  onClick={(e) => {
                    const r = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
                    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width)));
                    try {
                      audioObj.currentTime = ratio * dur;
                    } catch { /* ignore */ }
                  }}
                  title={`${fmtTime(pos)} / ${fmtTime(dur)}`}
                  style={{ height: 8, borderRadius: 4, background: "var(--border)", cursor: "pointer", marginTop: 6, overflow: "hidden" }}
                >
                  <div style={{ height: "100%", width: `${Math.min(100, (pos / Math.max(1, dur)) * 100)}%`, background: "var(--accent)", borderRadius: 4 }} />
                </div>
              )}
              {audioError && (
                <div className="row" style={{ marginTop: 4 }}>
                  <span style={{ flex: 1, fontSize: 11, color: "var(--red)" }}>{audioError}</span>
                  <button onClick={() => { setAudioError(""); setBufPct(null); void toggleAudio(); }} title={t("common.refresh")}>↻</button>
                </div>
              )}
            </>
          ) : (
            <span className="muted" style={{ fontSize: 12 }}>{qLoading ? "…" : t("widgets.quranEmpty")}</span>
          )}
        </Card>
        )}
        </PinOrder>
        </WidgetPinCtx.Provider>
      </div>
    </div>
  );
}
