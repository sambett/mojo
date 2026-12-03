/** Date and time helpers. Dates are local "YYYY-MM-DD" strings, times are "HH:MM". */

export const p2 = (n: number) => (n < 10 ? "0" : "") + n;

export function ymd(d: Date): string {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86400000);
}

export function today(now: Date = new Date()): string {
  return ymd(now);
}

export function nowHM(now: Date = new Date()): string {
  return `${p2(now.getHours())}:${p2(now.getMinutes())}`;
}

export function toMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function fromMinutes(m: number): string {
  const x = ((m % 1440) + 1440) % 1440;
  return `${p2(Math.floor(x / 60))}:${p2(x % 60)}`;
}

/** Language for dates on screen; set by the app from Settings (tests and Excel stay English). */
let dateLocale = "en-GB";
export const setDateLocale = (l: string) => { dateLocale = l; };

export function fmtDate(s: string, opt: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }): string {
  return parseDate(s).toLocaleDateString(dateLocale, { numberingSystem: "latn", ...opt } as Intl.DateTimeFormatOptions);
}

const LETTERS: Record<string, string[]> = {
  en: "SMTWTFS".split(""),
  fr: "DLMMJVS".split(""),
  ar: ["ح", "ن", "ث", "ر", "خ", "ج", "س"],
};
export const weekdayLetter = (s: string) => (LETTERS[dateLocale.slice(0, 2)] ?? LETTERS.en)[parseDate(s).getDay()];

/** Hours and minutes like "7 h 35". */
export const hm = (min: number) => `${Math.floor(min / 60)} h ${p2(min % 60)}`;
