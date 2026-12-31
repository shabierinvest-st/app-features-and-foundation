import { APP } from "./app";

// Every time is shown and read in the app's own time zone (APP.timeZone), whatever zone the phone is in.

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP.timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function wall(ms: number) {
  const p: Record<string, number> = {};
  for (const part of parts.formatToParts(new Date(ms))) p[part.type] = Number(part.value);
  const at = (name: string) => p[name] ?? 0;
  return [at("year"), at("month"), at("day"), at("hour"), at("minute"), at("second")] as const;
}

/** A clock time in the app's zone as milliseconds. `month` is 1–12. */
export function toMs(year: number, month: number, day: number, hour = 0, minute = 0): number {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const offset = (t: number) => {
    const [y, mo, d, h, mi, s] = wall(t);
    return Date.UTC(y, mo - 1, d, h, mi, s) - t;
  };
  return guess - offset(guess - offset(guess));
}

const pad = (n: number) => String(n).padStart(2, "0");
const split = (date: string) => {
  const [y, mo, d] = date.split("-").map(Number);
  return [y ?? 1970, mo ?? 1, d ?? 1] as const;
};

/** YYYY-MM-DD */
export function fmtDate(ms: number): string {
  const [y, mo, d] = wall(ms);
  return `${y}-${pad(mo)}-${pad(d)}`;
}
/** HH:mm */
export function fmtTime(ms: number): string {
  const [, , , h, mi] = wall(ms);
  return `${pad(h)}:${pad(mi)}`;
}
/** Midnight at the start of a date. A day is 23 or 25 hours when the clocks change, so never add DAY to it. */
export const dayStart = (date: string): number => toMs(...split(date));
export function addDays(date: string, n: number): string {
  const [y, mo, d] = split(date);
  return new Date(Date.UTC(y, mo - 1, d + n)).toISOString().slice(0, 10);
}
/** "7 h 05 min" */
export function fmtDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / MINUTE));
  const m = total % 60;
  return m === 0 ? `${Math.floor(total / 60)} h` : `${Math.floor(total / 60)} h ${pad(m)} min`;
}

/** The value of `<input type="datetime-local">`, and back. */
export const toInput = (ms: number): string => `${fmtDate(ms)}T${fmtTime(ms)}`;
export function fromInput(value: string): number | null {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(value);
  return m ? toMs(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])) : null;
}

const WORDS = {
  sv: { today: "idag", yesterday: "igår", tomorrow: "imorgon", locale: "sv-SE" },
  en: { today: "today", yesterday: "yesterday", tomorrow: "tomorrow", locale: "en-GB" },
};

/** The day as people say it: "idag", "igår", "lör 19 dec". The year is written when it is more than half a year away. */
export function dayText(ms: number, now: number, language: "sv" | "en" = APP.language): string {
  const w = WORDS[language];
  const date = fmtDate(ms);
  const today = fmtDate(now);
  if (date === today) return w.today;
  if (date === addDays(today, -1)) return w.yesterday;
  if (date === addDays(today, 1)) return w.tomorrow;
  const far = Math.abs(ms - now) > 183 * DAY && date.slice(0, 4) !== today.slice(0, 4);
  const say = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(w.locale, { timeZone: APP.timeZone, ...options })
      .format(new Date(ms))
      .replace(".", "");
  return [
    say({ weekday: "short" }),
    split(date)[2],
    say({ month: "short" }),
    ...(far ? [date.slice(0, 4)] : []),
  ].join(" ");
}
/** "20:00" the same day, otherwise "imorgon 07:00". */
export const fmtWhen = (ms: number, now: number, language?: "sv" | "en"): string =>
  fmtDate(ms) === fmtDate(now) ? fmtTime(ms) : `${dayText(ms, now, language)} ${fmtTime(ms)}`;

/**
 * A time as people and spreadsheets write it: "2026-12-31 07:05", "31/12/2026 07.05", a Date from Excel or Excel's own
 * day number. Without a zone it is a clock time in the app's zone. Null when it is not a time.
 */
export function readTime(value: unknown): number | null {
  // A cell from Excel has a clock time and no zone, and comes as if it were UTC.
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : readTime(value.toISOString().slice(0, 16));
  if (typeof value === "number")
    return value > 20_000 && value < 80_000
      ? readTime(new Date(Math.round((value - 25_569) * 86_400) * 1_000))
      : null;
  const s = typeof value === "string" ? value.trim() : "";
  if (/^\d{4}-\d\d-\d\dT.*(Z|[+-]\d\d:?\d\d)$/i.test(s)) {
    const at = Date.parse(s);
    return Number.isNaN(at) ? null : at;
  }
  const m = /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,4})(?:[ T]+(\d{1,2})[:.](\d\d)(?:[:.]\d\d)?)?$/.exec(s);
  if (!m) return null;
  const [a, month, c, hour, minute] = m.slice(1).map((n) => Number(n ?? 0)) as [number, number, number, number, number];
  const [year, day] = m[1]?.length === 4 ? [a, c] : [c, a];
  if (year < 1900 || hour > 23 || minute > 59) return null;
  const at = toMs(year, month, day, hour, minute);
  // The 31st of June would quietly become the 1st of July.
  return fmtDate(at) === `${year}-${pad(month)}-${pad(day)}` ? at : null;
}
