/**
 * Demo time helpers. The booking demo is a studio in India, so the calendar works in
 * India Standard Time (UTC+5:30). The database stores exact moments (timestamptz);
 * only display and "which day is it" use the studio's clock.
 *
 * IST has no daylight saving, so converting is a fixed offset: no time-zone library needed.
 */

export const DEMO_TIME_ZONE = "Asia/Kolkata";
const OFFSET_MS = (5 * 60 + 30) * 60_000;
const DAY_MS = 24 * 60 * 60_000;

/** Opening hours (studio time): 09:00 to 18:00, in 30-minute slots, Monday to Saturday. */
export const OPEN_HOUR = 9;
export const CLOSE_HOUR = 18;
export const SLOT_MINUTES = 30;

/** A calendar day on the studio's clock, as "YYYY-MM-DD". */
export type DayKey = string;

/** The studio's local date + time for a moment. */
export function studioParts(date: Date) {
  const shifted = new Date(date.getTime() + OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(), // 0-11
    day: shifted.getUTCDate(),
    weekday: shifted.getUTCDay(), // 0 = Sunday
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(), // since midnight
  };
}

export function dayKey(date: Date): DayKey {
  const p = studioParts(date);
  return `${p.year}-${String(p.month + 1).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** The exact moment for a studio-clock day and minutes since midnight. */
export function atStudioTime(day: DayKey, minutes: number): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + minutes * 60_000 - OFFSET_MS);
}

export function addDays(day: DayKey, n: number): DayKey {
  return dayKey(new Date(atStudioTime(day, 12 * 60).getTime() + n * DAY_MS));
}

/** Monday of the week containing `day`. */
export function weekStart(day: DayKey): DayKey {
  const weekday = studioParts(atStudioTime(day, 12 * 60)).weekday;
  return addDays(day, weekday === 0 ? -6 : 1 - weekday);
}

/** "2026-12-10" only if it's a real date; anything else → null. */
export function parseDayKey(value: unknown): DayKey | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return dayKey(atStudioTime(value, 12 * 60)) === value ? value : null;
}

export function weekdayOf(day: DayKey): number {
  return studioParts(atStudioTime(day, 12 * 60)).weekday;
}

/** "09:30" from minutes since midnight. */
export function minutesLabel(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Every bookable start time, as minutes since midnight: 540 (09:00) ... 1050 (17:30). */
export const SLOT_STARTS: number[] = Array.from(
  { length: ((CLOSE_HOUR - OPEN_HOUR) * 60) / SLOT_MINUTES },
  (_, i) => OPEN_HOUR * 60 + i * SLOT_MINUTES,
);

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: DEMO_TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
});
const timeFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: DEMO_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** "Thu, 10 Dec" */
export function formatDay(date: Date): string {
  return dateFormat.format(date);
}

/** "14:30" */
export function formatTime(date: Date): string {
  return timeFormat.format(date);
}
