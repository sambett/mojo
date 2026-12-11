/** What each history chart (the scrolling full-screen strip) is called, how its axis reads, and how a tapped bar is described. */
import { LC_LEVELS, LC_MAX } from "../../../domain/bipolar";
import { fromMinutes } from "../../../domain/dates";
import { formatNumber } from "../../../domain/excel";
import type { BucketValue, ChartKind, Zoom } from "../../../domain/series";
import { t } from "../../../i18n";

export const TITLES: Record<ChartKind, string> = {
  mood: "Mood", sleep: "Sleep per night", window: "Bed and wake times", water: "Water", pees: "Times peed",
  doses: "Doses", coffee: "Coffee", screen: "Screen time", naps: "Naps",
};

export interface Axis { min: number; max: number; ticks: number[]; fmt: (v: number) => string }
export const AXIS: Record<ChartKind, Axis> = {
  mood: { min: -LC_MAX, max: LC_MAX, ticks: [LC_MAX, 3, 2, 1, 0, -1, -2, -3, -LC_MAX], fmt: (v) => (v === 0 ? t("none") : `${v > 0 ? "↑" : "↓"} ${t(LC_LEVELS[Math.abs(v)].word).toLowerCase()}`) },
  sleep: { min: 0, max: 12, ticks: [12, 8, 4, 0], fmt: (v) => `${v} h` },
  window: { min: 0, max: 16, ticks: [0, 4, 8, 12, 16], fmt: (v) => `${String((20 + v) % 24).padStart(2, "0")}:00` },
  water: { min: 0, max: 3, ticks: [3, 2, 1, 0], fmt: (v) => `${v} L` },
  pees: { min: 0, max: 14, ticks: [14, 10, 5, 0], fmt: (v) => `${v}` },
  doses: { min: 0, max: 1, ticks: [1, 0.5, 0], fmt: (v) => `${v * 100}%` },
  coffee: { min: 0, max: 6, ticks: [6, 3, 0], fmt: (v) => `${v}` },
  screen: { min: 0, max: 10, ticks: [10, 5, 0], fmt: (v) => `${v} h` },
  naps: { min: 0, max: 120, ticks: [120, 60, 0], fmt: (v) => `${v} min` },
};

/** Hours after 20:00 back to a clock time. */
export const clock = (h: number) => fromMinutes(Math.round((h + 20) * 60));

/** The sentence shown when a bar is tapped. */
export function describeBucket(kind: ChartKind, v: BucketValue, zoom: Zoom, sep: "," | "."): string {
  const year = zoom === "year", avg = year ? t("average") + " " : "", dp = year ? 1 : 0;
  if (v.v == null) return t("Nothing logged");
  switch (kind) {
    case "mood": {
      const dn = v.down ?? 0, up = v.up ?? 0, word = (x: number) => t(LC_LEVELS[Math.round(x)].word).toLowerCase();
      return year ? `${avg}${t("down")} ${dn.toFixed(1)} · ${t("up")} ${up.toFixed(1)}` : `${t("down")} ${dn} (${word(dn)}) · ${t("up")} ${up} (${word(up)})${dn >= 1 && up >= 1 ? ` · ${t("mixed")}` : ""}`;
    }
    case "sleep": return avg + t("{n} h of sleep", { n: v.v.toFixed(1) });
    case "window": return avg + t("bed {a} → up {b}", { a: clock(v.v), b: clock(v.v2!) });
    case "water": return avg + t("{l} L of water", { l: formatNumber(v.v, sep) });
    case "pees": return avg + t("peed {n} times, {m} at night", { n: v.v.toFixed(dp), m: v.v2!.toFixed(dp) });
    case "doses": return v.statuses ? `${t("Morning")}: ${v.statuses.am ? t(v.statuses.am) : "–"} · ${t("Evening")}: ${v.statuses.pm ? t(v.statuses.pm) : "–"}` : t("{p}% of doses on time", { p: Math.round(v.v * 100) });
    case "coffee": return avg + t("{n} cups of coffee", { n: v.v.toFixed(dp) });
    case "screen": return avg + t("{n} h of screen time", { n: v.v.toFixed(1) });
    case "naps": return avg + t("{n} min of naps", { n: Math.round(v.v) });
  }
}
