import { useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import { formatDateTime } from "./format";
import { getActiveEnv } from "./env";
import type { PanelId, Settings } from "./settings";

// Widgets: a dashboard of live project cards (run, git, env, health,
// tags, suites) plus local tools (clock, calculator, prayer times, Quran
// audio). Each card shows one glanceable number plus a jump button
// into the panel that owns the detail. All data loads in parallel and
// every widget degrades independently when its source is unavailable.
export type WidgetId =
  | "run" | "git" | "env" | "health" | "tags" | "suites"
  | "clock" | "calc" | "prayer" | "quran";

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

export default function WidgetsPanel({ root, settings, onSettings, onFocus, onOpenEnv, onOpenRun, refreshKey }: {
  root: string;
  settings: Settings;
  onSettings: (s: Settings) => void;
  onFocus: (id: PanelId) => void;
  onOpenEnv: () => void;
  onOpenRun: () => void;
  refreshKey?: number;
}) {
  const { t, lang, numerals, calendar } = useT();
  const prefs = { lang, numerals, calendar };

  type RunRec = { ts: number; suites: string[]; passed: number; failed: number; skipped: number; elapsed_secs: number };
  type GitSt = { branch: string; ahead: number; behind: number; staged: { path: string }[]; unstaged: { path: string }[]; untracked: string[]; clean: boolean };
  type WData = {
    run?: RunRec | null;
    git?: GitSt | null;
    env?: { name: string; vars: number; suites: number; log: string } | null;
    health?: { violations: number; undocumented: number; dupes: number } | null;
    tags?: { total: number; top: { tag: string; count: number }[] } | null;
    suites?: { total: number; truncated: boolean } | null;
  };
  const [data, setData] = useState<WData>({});
  const [loading, setLoading] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [use24, setUse24] = useState(true);

  // Live clock ticks locally — no backend needed.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Calculator state (local to this machine, kept across projects).
  const CALC_KEY = "easyrf.widgets.calc.v1";
  const [calcExpr, setCalcExpr] = useState("");
  const [calcOut, setCalcOut] = useState<string | null>(null);
  const [calcHist, setCalcHist] = useState<{ expr: string; out: string }[]>(() => {
    try {
      const arr = JSON.parse(localStorage.getItem(CALC_KEY) ?? "[]");
      return Array.isArray(arr) ? arr.filter((x: any) => x && typeof x.expr === "string").slice(0, 5) : [];
    } catch {
      return [];
    }
  });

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
      const next = [{ expr, out }, ...h].slice(0, 5);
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

  useEffect(() => {
    if (!root) {
      setData({});
      return;
    }
    setLoading(true);
    let dead = false;
    void (async () => {
      const [runs, git, cfg, stats, docs, dupes, tags, suites] = await Promise.allSettled([
        api.listRuns(root).catch(() => []),
        api.gitStatus(root).catch(() => null),
        api.readProjectConfig(root).catch(() => null),
        api.projectStats(root).catch(() => null),
        api.projectDocs(root).catch(() => null),
        api.projectDuplicates(root).catch(() => null),
        api.projectTags(root).catch(() => []),
        api.listRobotSuites(root).catch(() => null),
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
      let env: WData["env"] = null;
      try {
        if (c?.easyrf) {
          const a = getActiveEnv(c.easyrf);
          env = { name: a.name, vars: a.vars.length, suites: a.suites.length, log: a.log_level || "INFO" };
        }
      } catch { /* keep null */ }
      setData({
        run: runList[0] ?? null,
        git: g,
        env,
        health: st && dc ? {
          violations: st.violation_total ?? 0,
          undocumented: (dc.keywords_missing?.length ?? 0) + (dc.tests_missing?.length ?? 0),
          dupes: dp.length,
        } : null,
        tags: { total: tg.length, top: [...tg].sort((a, b) => b.count - a.count).slice(0, 5) },
        suites: sq ? { total: sq.files.length, truncated: !!sq.truncated } : null,
      });
      setLoading(false);
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, nonce, refreshKey]);

  if (!root) return <div className="muted">{t("vars.openProject")}</div>;

  function Card({ title, action, hideId, children }: { title: string; action?: ReactNode; hideId?: WidgetId; children: ReactNode }) {
    return (
      <div className="panel-card" style={{ minHeight: 148, minWidth: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 4 }}>
          <strong style={{ fontSize: 12 }}>{title}</strong>
          <span className="row" style={{ gap: 2 }}>
            {action}
            {hideId && (
              <button onClick={() => hideWidget(hideId)} title={t("widgets.hide")} aria-label={t("widgets.hide")} style={{ opacity: 0.55 }}>👁</button>
            )}
          </span>
        </div>
        {children}
      </div>
    );
  }

  const hidden = settings.widgets.hidden;
  const vis = (id: WidgetId) => !hidden.includes(id);
  function hideWidget(id: WidgetId) {
    if (!hidden.includes(id)) onSettings({ ...settings, widgets: { ...settings.widgets, hidden: [...hidden, id] } });
  }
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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bufUrlRef = useRef<string | null>(null);
  // Fully buffer the track before playing so slow/flaky networks play
  // smoothly instead of start-stopping. Blob URLs are revoked on change.
  useEffect(() => () => {
    if (bufUrlRef.current) URL.revokeObjectURL(bufUrlRef.current);
  }, []);
  useEffect(() => {
    if (bufUrlRef.current) URL.revokeObjectURL(bufUrlRef.current);
    bufUrlRef.current = null;
    setBufUrl(null);
    setBufFor(null);
    setBufPct(null);
    setPlaying(false);
    setAudioError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioSrc]);
  async function ensureBuffered(src: string): Promise<string | null> {
    if (bufUrl && bufFor === src) return bufUrl;
    setBufPct(0);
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
    const el = audioRef.current;
    if (!el || !audioSrc) return;
    if (!el.paused) {
      el.pause();
      return;
    }
    setAudioError("");
    el.playbackRate = rate;
    el.muted = muted;
    const url = await ensureBuffered(audioSrc);
    if (!url) return;
    if (el.src !== url) el.src = url;
    try {
      await el.play();
    } catch (e) {
      setAudioError(String((e as Error)?.message ?? e));
    }
  }
  function stopAudio() {
    const el = audioRef.current;
    if (!el) return;
    el.pause();
    try {
      el.currentTime = 0;
    } catch { /* ignore */ }
    setPlaying(false);
  }
  function toggleMute() {
    const el = audioRef.current;
    const next = !muted;
    setMuted(next);
    if (el) el.muted = next;
  }
  function cycleRate() {
    const speeds = [1, 1.25, 1.5, 2, 0.75];
    const next = speeds[(speeds.indexOf(rate) + 1) % speeds.length];
    setRate(next);
    const el = audioRef.current;
    if (el) el.playbackRate = next;
  }
  function seekBy(sec: number) {
    const el = audioRef.current;
    if (!el) return;
    try {
      el.currentTime = Math.max(0, (el.currentTime || 0) + sec);
    } catch { /* ignore */ }
  }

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
            👁 {t("widgets.hidden", { n: hidden.length } as any)}
          </button>
        )}
        <button onClick={() => setNonce((n) => n + 1)} disabled={loading} title={t("common.refresh")}>{t("common.refresh")}</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, overflowY: "auto", paddingBottom: 4, flex: 1, minHeight: 0, alignItems: "stretch" }}>
        {vis("run") && (
        <Card title={t("widgets.lastRun")} hideId="run" action={<button onClick={() => onFocus("results")}>{t("tabs.results")}</button>}>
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
        <Card title="⎇ Git" hideId="git" action={<button onClick={() => onFocus("git")}>{t("tabs.git")}</button>}>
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
        <Card title={`🧪 ${data.env?.name ?? "…"}`} hideId="env" action={<button onClick={onOpenEnv}>{t("topbar.env")}</button>}>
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
        <Card title={t("health.reportTitle")} hideId="health" action={<button onClick={() => onFocus("health")}>{t("tabs.health")}</button>}>
          {data.health ? (
            <div dir="ltr" style={{ fontSize: 13, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <span title={t("health.layersHint")}>🚦 <b>{data.health.violations}</b></span>
              <span title={t("health.docsHint")}>📝 <b>{data.health.undocumented}</b></span>
              <span title={t("health.dupesHint")}>👯 <b>{data.health.dupes}</b></span>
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
        <Card title={t("tabs.tags")} hideId="tags" action={<button onClick={() => onFocus("tags")}>{t("tabs.tags")}</button>}>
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
        <Card title={t("widgets.suites")} hideId="suites" action={<button className="primary" onClick={onOpenRun}>{t("runner.run")}</button>}>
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
        {vis("clock") && (
        <Card title={`🕒 ${t("widgets.clock")}`} hideId="clock" action={<button onClick={() => setUse24((v) => !v)} title={use24 ? "12h" : "24h"}>{use24 ? "24h" : "12h"}</button>}>
          <div dir="ltr" style={{ fontSize: 22, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {now.toLocaleTimeString(lang === "ar" ? "ar" : "en", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: !use24 })}
          </div>
          <div className="muted" style={{ fontSize: 11 }}>
            {now.toLocaleDateString(lang === "ar" ? "ar" : "en", { weekday: "long", year: "numeric", month: "short", day: "numeric" })}
          </div>
        </Card>
        )}
        {vis("calc") && (
        <Card title={`🧮 ${t("widgets.calc")}`} hideId="calc">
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
            <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 2 }}>
              {calcHist.map((h, i) => (
                <div key={`${h.expr}${i}`} className="row" style={{ fontSize: 11 }}>
                  <code dir="ltr" className="muted" style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    title={`${h.expr} = ${h.out}`} onClick={() => { setCalcExpr(h.expr); setCalcOut(h.out); }}>
                    {h.expr} = {h.out}
                  </code>
                </div>
              ))}
            </div>
          )}
        </Card>
        )}
        {vis("prayer") && (
        <Card title={`🕌 ${t("widgets.prayer")}`} hideId="prayer" action={<button onClick={() => setNonce((n) => n + 1)} disabled={prayer.loading} title={t("common.refresh")}>↻</button>}>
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
                <button onClick={detectCity} disabled={detecting} title={t("widgets.detectLocation")} aria-label={t("widgets.detectLocation")}>
                  {detecting ? "…" : "📍"}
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
        <Card title={`📖 ${t("widgets.quran")}`} hideId="quran">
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
                <button className="primary" onClick={toggleAudio} title={playing ? t("widgets.pause") : t("widgets.playQuran")} style={{ minWidth: 40 }}>
                  {playing ? "⏸" : "▶"}
                </button>
                <button onClick={stopAudio} title={t("widgets.stop")} aria-label={t("widgets.stop")}>⏹</button>
                <button onClick={() => seekBy(-10)} title={t("widgets.seekBack")} aria-label={t("widgets.seekBack")}>↺<span style={{ fontSize: 10 }}>10</span></button>
                <button onClick={() => seekBy(10)} title={t("widgets.seekFwd")} aria-label={t("widgets.seekFwd")}><span style={{ fontSize: 10 }}>10</span>↻</button>
                <button onClick={toggleMute} title={muted ? t("widgets.unmute") : t("widgets.mute")} aria-label={muted ? t("widgets.unmute") : t("widgets.mute")}>
                  {muted ? "🔇" : "🔊"}
                </button>
                <button onClick={cycleRate} title={t("widgets.speed")} aria-label={t("widgets.speed")} style={{ fontVariantNumeric: "tabular-nums" }}>
                  {rate}×
                </button>
                <span className="muted" dir="ltr" style={{ fontSize: 11, fontVariantNumeric: "tabular-nums" }}>
                  {audioError ? "" : playing ? t("widgets.playing") : bufPct != null && bufPct < 100 ? `⏳ ${bufPct}%` : t("widgets.pausedHint")}
                </span>
              </div>
              <audio
                key={`${reciter?.id}-${effectiveSurah}`}
                ref={audioRef}
                controls
                preload="metadata"
                src={bufUrl ?? audioSrc ?? undefined}
                style={{ width: "100%", maxWidth: "100%", display: "block", marginTop: 4, height: 32 }}
                onPlay={() => { setPlaying(true); setAudioError(""); const el = audioRef.current; if (el) { el.playbackRate = rate; el.muted = muted; } }}
                onPause={() => setPlaying(false)}
                onEnded={() => { setPlaying(false); setSurahId((s) => { const i = reciterSurahs.indexOf(effectiveSurah); return reciterSurahs[(i + 1) % reciterSurahs.length] ?? 1; }); }}
                onError={() => { setPlaying(false); setAudioError(t("widgets.audioError")); }}
              />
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
      </div>
    </div>
  );
}
