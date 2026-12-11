/**
 * Data behind the full-screen charts: the whole history split into buckets
 * (one day each in Week/Month zoom, one Monday-to-Sunday week each in Year zoom),
 * and one value per bucket for each kind of chart. Pure functions, tested.
 */
import { doseLog, excelScheduleCells, isDue } from "./schedule";
import type { Schedule } from "./schedule";
import { addDays, parseDate, toMinutes, ymd } from "./dates";
import { dayLC } from "./mood";
import { sleepMinutes } from "./rules";
import { mean } from "./stats";
import type { DayRecord, DoseStatus } from "./types";
import { waterLitres } from "./excel";

export type Zoom = "week" | "month" | "year";
export type ChartKind = "mood" | "sleep" | "window" | "water" | "pees" | "doses" | "coffee" | "screen" | "naps";

export interface Bucket { start: string; end: string; days: string[] }

/** Monday of the week containing d. */
export function weekStart(d: string): string {
  const x = parseDate(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return ymd(x);
}

/** All buckets from the first logged day (at least `minDays` back) up to `end`, oldest first. */
export function buckets(days: Record<string, DayRecord>, end: string, zoom: Zoom, minDays = 30): Bucket[] {
  const keys = Object.keys(days).filter((d) => d <= end).sort();
  let first = addDays(end, -(minDays - 1));
  if (keys.length && keys[0] < first) first = keys[0];
  const out: Bucket[] = [];
  if (zoom === "year") {
    for (let s = weekStart(first); s <= end; s = addDays(s, 7)) {
      const ds = Array.from({ length: 7 }, (_, i) => addDays(s, i)).filter((d) => d <= end);
      out.push({ start: s, end: ds[ds.length - 1], days: ds });
    }
  } else {
    for (let d = first; d <= end; d = addDays(d, 1)) out.push({ start: d, end: d, days: [d] });
  }
  return out;
}

const nums = (xs: (number | null | undefined)[]) => xs.filter((v): v is number => v != null);

/** Bed and wake as hours after 20:00 (so a night reads as one bar from top to bottom). */
export function nightHours(t: string): number {
  const h = toMinutes(t) / 60;
  return (h < 12 ? h + 24 : h) - 20;
}

export interface BucketValue {
  v: number | null; // main value
  v2?: number | null; // second value (night pees, wake time, on-time share)
  statuses?: { am?: DoseStatus; pm?: DoseStatus }; // daily doses
  down?: number | null; // mood: average "down" rating (0..4, life chart scale)
  up?: number | null; // mood: average "up" rating (0..4, life chart scale)
}

/** `sc` is your dose schedule; without it (older callers) only the morning and evening doses count. */
export function valueOf(kind: ChartKind, b: Bucket, days: Record<string, DayRecord>, glassMl: number, sc?: Schedule): BucketValue {
  const rs = b.days.map((d) => days[d]).filter(Boolean) as DayRecord[];
  switch (kind) {
    case "mood": {
      const du = rs.map(dayLC).filter((x): x is NonNullable<typeof x> => x != null);
      return { v: mean(nums(rs.map((r) => r.mood))), down: mean(du.map((x) => x.down)), up: mean(du.map((x) => x.up)) };
    }
    case "sleep": return { v: mean(nums(rs.map((r) => sleepMinutes(r))).map((m) => m / 60)) };
    case "water": return { v: mean(nums(rs.map((r) => (r.glasses ? waterLitres(r.glasses, glassMl) : null)))) };
    case "pees": {
      const withPee = rs.filter((r) => r.pees != null);
      return { v: mean(withPee.map((r) => r.pees!)), v2: mean(withPee.map((r) => r.nightPees ?? 0)) };
    }
    case "coffee": return { v: mean(nums(rs.map((r) => r.coffee))) };
    case "screen": return { v: mean(nums(rs.map((r) => r.screen))) };
    case "naps": return { v: mean(rs.map((r) => (r.naps ?? []).reduce((a, b) => a + b, 0))) }; // a day with no naps logged counts as 0 min
    case "window": {
      const full = rs.filter((r) => r.bed && r.wake);
      return { v: mean(full.map((r) => nightHours(r.bed!))), v2: mean(full.map((r) => nightHours(r.wake!))) };
    }
    case "doses": {
      const st = sc
        ? rs.flatMap((r) => sc.doses.filter((d) => isDue(r, d)).map((d) => doseLog(r, d.id).st))
        : rs.flatMap((r) => [r.amStatus, r.pmStatus]);
      const logged = st.filter((x) => x && x !== "None due");
      const share = logged.length ? logged.filter((x) => x === "Taken").length / logged.length : null;
      if (b.days.length !== 1) return { v: share };
      const r = days[b.days[0]] ?? {};
      const cells = sc ? excelScheduleCells(r, sc) : null;
      return { v: share, statuses: { am: (cells ? cells.G || undefined : r.amStatus) as DoseStatus | undefined, pm: (cells ? cells.H || undefined : r.pmStatus) as DoseStatus | undefined } };
    }
  }
}
