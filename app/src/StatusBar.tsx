import { useEffect, useRef, useState, type ReactNode } from "react";
import type { StatusBarSettings } from "./settings";
import { useT } from "./i18n";
import { formatClock, localizeDigits, type DatePrefs } from "./format";
import { Clock3, Timer, TimerOff } from "lucide-react";

export type StatusItem = {
  label: ReactNode;
  title?: string;
  tone?: "ok" | "warn" | "bad";
  onClick?: () => void;
};

export type StatusBarProps = {
  left: StatusItem[];
  center?: StatusItem[];
  right?: StatusItem[];
  status: StatusBarSettings;
  prefs: DatePrefs;
};

function fmtHMS(totalSec: number, prefs: DatePrefs): string {
  const s = Math.max(0, Math.ceil(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const raw = h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return localizeDigits(raw, prefs.numerals);
}

function fmtStopwatch(ms: number, prefs: DatePrefs): string {
  const t = Math.max(0, Math.floor(ms / 100));
  const tenths = t % 10;
  const totalSec = Math.floor(t / 10);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const raw = h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${tenths}`;
  return localizeDigits(raw, prefs.numerals);
}

function beep() {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [0, 0.25, 0.5].forEach((off) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      o.frequency.value = 880;
      const t0 = ctx.currentTime + off;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
      o.start(t0);
      o.stop(t0 + 0.22);
    });
    setTimeout(() => ctx.close?.(), 1200);
  } catch {
    /* audio optional */
  }
}

function TimerWidget({ open, onToggle, onClose, prefs }: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  prefs: DatePrefs;
}) {
  const { t } = useT();
  const [inputMin, setInputMin] = useState("5");
  const [remaining, setRemaining] = useState(5 * 60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const endAt = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((endAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        setRunning(false);
        setDone(true);
        beep();
      }
    }, 200);
    return () => clearInterval(id);
  }, [running]);

  function start() {
    let base = remaining;
    if (done || base <= 0) {
      const mins = Math.max(0.05, Number(inputMin) || 5);
      base = Math.round(mins * 60);
      setRemaining(base);
    }
    setDone(false);
    endAt.current = Date.now() + base * 1000;
    setRunning(true);
    onClose();
  }

  function pause() {
    setRemaining(Math.max(0, Math.round((endAt.current - Date.now()) / 1000)));
    setRunning(false);
  }

  function reset() {
    setRunning(false);
    setDone(false);
    setRemaining(Math.round((Math.max(0.05, Number(inputMin) || 5)) * 60));
  }

  const label = done ? t("statusbar.done") : fmtHMS(remaining, prefs);
  const tone = done ? "bad" : running ? "warn" : "";

  return (
    <span style={{ position: "relative" }}>
      <span
        className={`status-item clickable${tone ? ` ${tone}` : ""}`}
        title={done ? t("statusbar.timerDone") : running ? t("statusbar.timerRunning", { t: fmtHMS(remaining, prefs) }) : t("statusbar.timerSet")}
        onClick={onToggle}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>{done ? <TimerOff size={12} /> : <Timer size={12} />} {label}</span>
      </span>
      {open && (
        <>
          <div className="sb-veil" onClick={onClose} />
          <div className="sb-pop" onClick={(e) => e.stopPropagation()}>
            <div className="sb-pop-title" style={{ display: "flex", alignItems: "center", gap: 5 }}><Timer size={12} /> {t("statusbar.timer")}</div>
            <div className="sb-pop-row">
              <input
                type="number"
                min={0.5}
                max={480}
                step={1}
                value={inputMin}
                disabled={running}
                onChange={(e) => {
                  setInputMin(e.target.value);
                  const mins = Number(e.target.value);
                  if (!running && Number.isFinite(mins) && mins > 0) {
                    setRemaining(Math.round(mins * 60));
                    setDone(false);
                  }
                }}
                title={t("statusbar.minutes")}
              />
              <span className="muted">{t("statusbar.minutes")}</span>
              <span className="sb-pop-time">{fmtHMS(remaining, prefs)}</span>
            </div>
            <div className="sb-pop-row wrap">
              {[1, 5, 10, 25].map((m) => (
                <button
                  key={m}
                  disabled={running}
                  onClick={() => {
                    setInputMin(String(m));
                    setRemaining(m * 60);
                    setDone(false);
                  }}
                >
                  {m}m
                </button>
              ))}
            </div>
            <div className="sb-pop-row">
              {!running ? (
                <button className="primary" onClick={start}>{t("statusbar.start")}</button>
              ) : (
                <button onClick={pause}>{t("statusbar.pause")}</button>
              )}
              <button onClick={reset}>{t("statusbar.reset")}</button>
            </div>
          </div>
        </>
      )}
    </span>
  );
}

function StopwatchWidget({ open, onToggle, onClose, prefs }: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  prefs: DatePrefs;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const { t } = useT();
  const base = useRef(0);
  const startAt = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setElapsed(base.current + (Date.now() - startAt.current));
    }, 100);
    return () => clearInterval(id);
  }, [running]);

  function start() {
    base.current = elapsed;
    startAt.current = Date.now();
    setRunning(true);
    onClose();
  }
  function pause() {
    setElapsed(base.current + (Date.now() - startAt.current));
    setRunning(false);
  }
  function reset() {
    setRunning(false);
    setElapsed(0);
    base.current = 0;
    setLaps([]);
  }

  return (
    <span style={{ position: "relative" }}>
      <span
        className={`status-item clickable${running ? " warn" : ""}`}
        title={running ? t("statusbar.swRunning") : t("statusbar.swSet")}
        onClick={onToggle}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Timer size={12} /> {fmtStopwatch(elapsed, prefs)}</span>
      </span>
      {open && (
        <>
          <div className="sb-veil" onClick={onClose} />
          <div className="sb-pop" onClick={(e) => e.stopPropagation()}>
            <div className="sb-pop-title" style={{ display: "flex", alignItems: "center", gap: 5 }}><Timer size={12} /> {t("statusbar.sw")}</div>
            <div className="sb-pop-time big">{fmtStopwatch(elapsed, prefs)}</div>
            <div className="sb-pop-row">
              {!running ? (
                <button className="primary" onClick={start}>{t("statusbar.start")}</button>
              ) : (
                <button onClick={pause}>{t("statusbar.pause")}</button>
              )}
              <button
                disabled={!running && elapsed === 0}
                onClick={() => setLaps((l) => [running ? base.current + (Date.now() - startAt.current) : elapsed, ...l].slice(0, 10))}
              >
                {t("statusbar.lap")}
              </button>
              <button onClick={reset}>{t("statusbar.reset")}</button>
            </div>
            {laps.length > 0 && (
              <div className="sb-laps">
                {laps.map((l, i) => (
                  <div key={`${l}-${i}`} className="sb-lap">
                    <span className="muted">L{laps.length - i}</span>
                    <span>{fmtStopwatch(l, prefs)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </span>
  );
}

function renderItems(items: StatusItem[]) {
  return items.map((it, i) => (
    <span
      key={i}
      className={`status-item${it.tone ? ` ${it.tone}` : ""}${it.onClick ? " clickable" : ""}`}
      title={it.onClick ? `${it.title ?? ""} — click`.replace(/^ — click/, "click") : it.title}
      onClick={it.onClick}
    >
      {it.label}
    </span>
  ));
}

export default function StatusBar({ left, center = [], right = [], status, prefs }: StatusBarProps) {
  const { t } = useT();
  const [now, setNow] = useState(() => new Date());
  const [pop, setPop] = useState<null | "timer" | "sw">(null);

  // Escape closes an open timer/stopwatch popup.
  useEffect(() => {
    if (!pop) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPop(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pop]);

  const tickMs = status.showTime && status.showSeconds ? 1000 : 5000;
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), tickMs);
    return () => clearInterval(id);
  }, [tickMs]);

  const showClock = status.showDate || status.showTime;

  function copyClock() {
    try {
      void navigator.clipboard.writeText(now.toString());
    } catch {
      /* clipboard optional */
    }
  }

  return (
    <div className="statusbar">
      <div className="sb-group sb-left">{renderItems(left)}</div>
      {center.length > 0 && <div className="sb-group sb-center">{renderItems(center)}</div>}
      <div className="sb-group sb-right">
        {renderItems(right)}
        {status.showTimer && (
          <TimerWidget open={pop === "timer"} onToggle={() => setPop((p) => (p === "timer" ? null : "timer"))} onClose={() => setPop(null)} prefs={prefs} />
        )}
        {status.showStopwatch && (
          <StopwatchWidget open={pop === "sw"} onToggle={() => setPop((p) => (p === "sw" ? null : "sw"))} onClose={() => setPop(null)} prefs={prefs} />
        )}
        {showClock && (
          <span className="status-item clock clickable" title={`${now.toString()} — ${t("statusbar.copyClock")}`} onClick={copyClock}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Clock3 size={12} /> {formatClock(now, prefs, status)}</span>
          </span>
        )}
      </div>
    </div>
  );
}
