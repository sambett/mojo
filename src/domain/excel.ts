/**
 * The Excel "Daily" sheet layout (tracker v11, columns A..AF).
 * Keep this order in sync with the workbook: a pasted row must land in the right columns.
 */
import { dayDownUp, isMixed, mixedTag } from "./mood";
import { excelSignCells } from "./signals";
import { mealPillsStatus, sleepMinutes } from "./rules";
import type { DayRecord, DecimalSep, Settings } from "./types";

export const EXCEL_COLUMNS = [
  "Date", "Mood", "Bedtime", "Woke up", "Sleep hours", "Night wake-ups", "Morning meds", "Evening / night meds",
  "Needed little sleep but felt full of energy?", "Racing thoughts or impulsive?", "Irritable?", "Very thirsty / peeing a lot?", "Walk?",
  "Screen time", "Daylight outdoors", "Stressful event today?", "First meal", "Second meal", "Notes", "Sleep quality",
  "Morning dose time", "Evening / night dose time", "Water (litres)", "Times peed", "Of which at night", "Coffee", "Unusual day?",
  "Noon meds", "Noon dose time", "Before / after meal pills", "Naps", "Nap time (minutes)",
] as const;

export function decimalSep(s: Settings, locale?: string): Exclude<DecimalSep, ""> {
  if (s.decimal) return s.decimal;
  try {
    return (1.1).toLocaleString(locale).charAt(1) === "," ? "," : ".";
  } catch {
    return ".";
  }
}

export function formatNumber(x: number, sep: "." | ","): string {
  const str = (Math.round(x * 100) / 100).toString();
  return sep === "," ? str.replace(".", ",") : str;
}

/** Free text made safe for one Excel cell: no tabs/newlines, never starts like a formula. */
export function cleanText(t: string | undefined): string {
  let v = String(t ?? "").replace(/[\t\r\n]+/g, " ").trim();
  if (/^[=+\-@]/.test(v)) v = " " + v;
  return v;
}

export const waterLitres = (glasses: number, glassMl: number) => (glasses * glassMl) / 1000;

/** One day as the 32 cells of the Daily sheet, A..AF. Yes/no columns (I..L, M, P) get Y / N and daylight (O) gets hours when logged in Mojo, and stay empty otherwise so you can fill them in Excel. */
export function rowCells(date: string, r: DayRecord, s: Settings, sep: "." | ","): string[] {
  const sm = sleepMinutes(r);
  let note = cleanText(r.note);
  const du = dayDownUp(r);
  if (isMixed(du)) note = note ? `${mixedTag(du!)} ${note}` : mixedTag(du!);
  if (r.recalled) note = note ? `[recalled] ${note}` : "[recalled]";
  const str = (v: number | undefined) => (v == null ? "" : String(v));
  const ex = excelSignCells(r);
  return [
    date,
    str(r.mood),
    r.bed ?? "",
    r.wake ?? "",
    sm == null ? "" : formatNumber(sm / 60, sep),
    str(r.wakeups),
    r.amStatus ?? "",
    r.pmStatus ?? "",
    ex.I, ex.J, ex.K, ex.L,
    ex.M,
    str(r.screen),
    ex.O == null ? "" : formatNumber(ex.O, sep), ex.P,
    r.meal1 ?? "",
    r.meal2 ?? "",
    note,
    str(r.quality),
    r.am ?? "",
    r.pm ?? "",
    r.glasses ? formatNumber(waterLitres(r.glasses, s.glassMl), sep) : "",
    str(r.pees),
    r.pees == null ? "" : String(r.nightPees ?? 0),
    str(r.coffee),
    r.unusual ?? "",
    r.noonOn ? r.noonStatus ?? "" : "None due",
    r.noonOn ? r.noon ?? "" : "",
    mealPillsStatus(r, s),
    r.naps ? String(r.naps.length) : "",
    r.naps?.length ? String(r.naps.reduce((a, b) => a + b, 0)) : "",
  ];
}

/** Tab-separated rows, ready to paste into column A of the Daily sheet. */
export function toTSV(dates: string[], days: Record<string, DayRecord>, s: Settings, sep: "." | ","): string {
  return dates.map((d) => rowCells(d, days[d] ?? {}, s, sep).join("\t")).join("\n");
}
