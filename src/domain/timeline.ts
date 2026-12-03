/**
 * The prescription timeline as events, and what changed around each one.
 * Pure functions: used by the Timeline screen, the medication bands above the mood and weight charts, and tests.
 */
import { addDays, diffDays, today } from "./dates";
import { buildHistory, gaps, sortedRx } from "./medications";
import type { MedHistory } from "./medications";
import { dayDownUp } from "./mood";
import { mean } from "./stats";
import type { DayRecord, Helped, Prescription, WeightEntry } from "./types";

export type ChangeKind = "start" | "up" | "down" | "schedule" | "stop" | "stopAll";

export interface MedChange { date: string; kind: ChangeKind; med: string; text: string }

/** Every start, dose change and stop, oldest first. */
export function medChanges(rx: Prescription[], helped: Record<string, Helped> = {}): MedChange[] {
  const out: MedChange[] = [];
  for (const h of buildHistory(rx, helped)) {
    h.segments.forEach((s, j) => {
      const prev = h.segments[j - 1];
      if (!prev || prev.to !== s.from) out.push({ date: s.from, kind: "start", med: h.name, text: `${h.name} started, ${s.dailyMg} mg a day` });
      else if (s.dailyMg !== prev.dailyMg) out.push({ date: s.from, kind: s.dailyMg > prev.dailyMg ? "up" : "down", med: h.name, text: `${h.name} ${prev.dailyMg} → ${s.dailyMg} mg a day` });
      else out.push({ date: s.from, kind: "schedule", med: h.name, text: `${h.name} schedule changed: ${s.schedule}` });
      const next = h.segments[j + 1];
      if (s.to && (!next || next.from !== s.to)) out.push({ date: s.to, kind: "stop", med: h.name, text: `${h.name} stopped` });
    });
  }
  for (const g of gaps(rx)) out.push({ date: g.from, kind: "stopAll", med: "", text: "Stopped all medication" });
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.med < b.med ? -1 : 1));
}

/** Changes grouped by date (one marker per date on the charts). */
export function changesByDate(rx: Prescription[]): { date: string; changes: MedChange[] }[] {
  const m = new Map<string, MedChange[]>();
  for (const c of medChanges(rx)) m.set(c.date, [...(m.get(c.date) ?? []), c]);
  return Array.from(m, ([date, changes]) => ({ date, changes }));
}

export interface Window { down: number | null; up: number | null; days: number }

function moodWindow(days: Record<string, DayRecord>, from: string, to: string): Window {
  const du = [];
  for (let d = from; d <= to; d = addDays(d, 1)) { const x = dayDownUp(days[d]); if (x) du.push(x); }
  return { down: mean(du.map((x) => x.down)), up: mean(du.map((x) => x.up)), days: du.length };
}

export interface BeforeAfter {
  before: Window;
  after: Window;
  weightBefore: WeightEntry | null;
  weightAfter: WeightEntry | null;
}

/**
 * Mood in the `n` days before a change vs the `n` days after it (the change day counts as "after"),
 * and the last weight before the change vs the latest weight within `weightDays` after it.
 */
export function beforeAfter(date: string, days: Record<string, DayRecord>, weights: WeightEntry[], n = 28, weightDays = 120, end = today()): BeforeAfter {
  const afterEnd = addDays(date, n - 1) < end ? addDays(date, n - 1) : end;
  const ws = [...weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const before = ws.filter((w) => w.date < date && diffDays(w.date, date) <= 365).pop() ?? null;
  const after = ws.filter((w) => w.date >= date && diffDays(date, w.date) <= weightDays).pop() ?? null;
  return {
    before: moodWindow(days, addDays(date, -n), addDays(date, -1)),
    after: date > end ? { down: null, up: null, days: 0 } : moodWindow(days, date, afterEnd),
    weightBefore: before,
    weightAfter: after,
  };
}

/** Medication bars clipped to a date range, for the bands drawn above charts. */
export interface Band { key: string; name: string; parts: { from: string; to: string; dailyMg: number }[] }

export function bandsIn(history: MedHistory[], from: string, to: string): Band[] {
  return history.map((h) => ({
    key: h.key,
    name: h.name,
    parts: h.segments
      .map((s) => ({ from: s.from < from ? from : s.from, to: (s.to ?? addDays(today(), 1)) > to ? to : addDays(s.to ?? addDays(today(), 1), -1), dailyMg: s.dailyMg }))
      .filter((p) => p.from <= p.to),
  })).filter((b) => b.parts.length);
}

export const prescriptionDates = (rx: Prescription[]) => sortedRx(rx).map((p) => p.date);
