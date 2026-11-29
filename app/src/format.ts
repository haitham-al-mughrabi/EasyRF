import type { CalendarKind, Lang, Numerals } from "./settings";

export type DatePrefs = {
  lang: Lang;
  numerals: Numerals;
  calendar: CalendarKind;
};

// Arabic-Indic digits ٠١٢٣٤٥٦٧٨٩. Display only — never parse these back.
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function localizeDigits(s: string, numerals: Numerals): string {
  if (numerals !== "arab") return s;
  return s.replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);
}

// Hijri uses the Umm al-Qura calendar (astronomical, Saudi official calendar).
// Verified against published anchors: 2025-01-01 = 1 Rajab 1446,
// 2026-02-18 = 1 Ramadan 1447, 2026-06-16 = 1 Muharram 1448.
function localeTag(p: DatePrefs): string {
  const cal = p.calendar === "hijri" ? "islamic-umalqura" : "gregory";
  const nu = p.numerals === "arab" ? "arab" : "latn";
  return `${p.lang}-u-ca-${cal}-nu-${nu}`;
}

function safeFormat(d: Date, opts: Intl.DateTimeFormatOptions, prefs: DatePrefs): string {
  try {
    return new Intl.DateTimeFormat(localeTag(prefs), opts).format(d);
  } catch {
    return d.toLocaleString();
  }
}

export type ClockParts = {
  showWeekday: boolean;
  showDate: boolean;
  showTime: boolean;
  showSeconds: boolean;
  use24Hour: boolean;
};

// Mirrors the old status-bar clock layout: "Sat · Nov 29, 2026 · 14:32:05",
// but honouring language, digit shaping and the Hijri calendar.
export function formatClock(d: Date, prefs: DatePrefs, parts: ClockParts): string {
  const out: string[] = [];
  if (parts.showWeekday) out.push(safeFormat(d, { weekday: "short" }, prefs));
  if (parts.showDate) out.push(safeFormat(d, { year: "numeric", month: "short", day: "numeric" }, prefs));
  if (parts.showTime) {
    out.push(
      safeFormat(
        d,
        {
          hour: "2-digit",
          minute: "2-digit",
          ...(parts.showSeconds ? { second: "2-digit" as const } : {}),
          hour12: !parts.use24Hour,
        },
        prefs
      )
    );
  }
  return out.join(" · ");
}

// Full date + time for notes, recents, run history, API history.
export function formatDateTime(d: Date, prefs: DatePrefs): string {
  return safeFormat(
    d,
    { weekday: "short", year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" },
    prefs
  );
}

export function formatNumber(n: number, prefs: Pick<DatePrefs, "lang" | "numerals">): string {
  try {
    return new Intl.NumberFormat(`${prefs.lang}-u-nu-${prefs.numerals === "arab" ? "arab" : "latn"}`).format(n);
  } catch {
    return String(n);
  }
}
