/**
 * Medication history worked out from prescriptions.
 * You only enter prescriptions as written; this file decides when each medication started,
 * changed dose or schedule, and stopped. A medication stops when a later prescription no
 * longer lists it, or when a "stopped all medication" entry starts a gap.
 */
import type { Helped, MedNote, Prescription, RxItem, RxTime } from "./types";

export const medKey = (name: string) => name.trim().toLowerCase();
const CLOCK: RxTime[] = ["Morning", "Noon", "Evening", "Night"];

/** One continuous stretch of a medication with the same daily dose and schedule. */
export interface MedSegment {
  from: string;
  to: string | null; // null = still taking
  dailyMg: number;
  schedule: string; // e.g. "200 mg × 2 · Morning + Evening"
  times: RxTime[];
  doctors: string[];
}

export interface MedHistory {
  key: string;
  name: string; // as typed the first time
  segments: MedSegment[];
  current: boolean;
  helped?: Helped;
}

/** Same medication listed twice on one prescription (e.g. 100 mg morning + 200 mg evening) is added up. */
export function combine(items: RxItem[]): Map<string, { name: string; dailyMg: number; parts: RxItem[] }> {
  const out = new Map<string, { name: string; dailyMg: number; parts: RxItem[] }>();
  for (const it of items) {
    if (!it.med.trim()) continue;
    const k = medKey(it.med);
    const clock = it.times.filter((t) => CLOCK.includes(t)).length || 1;
    const cur = out.get(k) ?? { name: it.med.trim(), dailyMg: 0, parts: [] };
    cur.dailyMg += (it.dose || 0) * clock;
    cur.parts.push(it);
    out.set(k, cur);
  }
  return out;
}

export function scheduleLabel(parts: RxItem[]): string {
  return parts.map((p) => {
    const clock = p.times.filter((t) => CLOCK.includes(t)).length;
    const dose = p.dose ? `${p.dose} mg${clock > 1 ? ` × ${clock}` : ""}` : "dose ?";
    return p.times.length ? `${dose} · ${p.times.join(" + ")}` : dose;
  }).join(" and ");
}

export function sortedRx(rx: Prescription[]): Prescription[] {
  return [...rx].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** The full history, one entry per medication, ordered by when it was first prescribed. */
export function buildHistory(rx: Prescription[], helped: Record<string, Helped> = {}): MedHistory[] {
  const list = sortedRx(rx);
  const hist = new Map<string, MedHistory>();
  list.forEach((p, i) => {
    const next = list[i + 1];
    const to = next ? next.date : null;
    if (p.stopAll) return;
    combine(p.items).forEach((v, k) => {
      const h = hist.get(k) ?? { key: k, name: v.name, segments: [], current: false };
      const times = Array.from(new Set(v.parts.flatMap((x) => x.times)));
      const schedule = scheduleLabel(v.parts);
      const last = h.segments[h.segments.length - 1];
      if (last && last.to === p.date && last.dailyMg === v.dailyMg && last.schedule === schedule) {
        last.to = to; // same dose and schedule continues
        if (p.doctor && !last.doctors.includes(p.doctor)) last.doctors.push(p.doctor);
      } else {
        h.segments.push({ from: p.date, to, dailyMg: v.dailyMg, schedule, times, doctors: p.doctor ? [p.doctor] : [] });
      }
      hist.set(k, h);
    });
  });
  const out = Array.from(hist.values());
  out.forEach((h) => {
    h.current = h.segments[h.segments.length - 1].to === null;
    h.helped = helped[h.key];
  });
  return out.sort((a, b) => (a.segments[0].from < b.segments[0].from ? -1 : 1));
}

/** What the newest prescription says you take now (empty if it was "stopped all"). */
export function currentMeds(rx: Prescription[]): { name: string; dailyMg: number; schedule: string }[] {
  const list = sortedRx(rx);
  const last = list[list.length - 1];
  if (!last || last.stopAll) return [];
  return Array.from(combine(last.items).values()).map((v) => ({ name: v.name, dailyMg: v.dailyMg, schedule: scheduleLabel(v.parts) }));
}

/** Gaps with no medication: from a "stopped all" entry to the next prescription (or today). */
export function gaps(rx: Prescription[]): { from: string; to: string | null }[] {
  const list = sortedRx(rx);
  return list.flatMap((p, i) => (p.stopAll ? [{ from: p.date, to: list[i + 1]?.date ?? null }] : []));
}

const EXCEL_WHEN: Record<string, string> = {
  "Morning": "Morning", "Noon": "Noon", "Evening": "Evening", "Night": "Night",
  "Morning + Evening": "Morning + evening", "Morning + Night": "Morning + night", "Evening + Night": "Evening + night",
  "Morning + Noon + Evening": "3 times a day",
};

/**
 * Rows for the Excel "Prescriptions" sheet, columns A..J:
 * Medication, Dose, When taken, Food, Started, Stopped, Why stopped, Did it help?, Main side effect, Notes.
 * One row per period with the same dose and schedule, as the sheet asks.
 */
export function prescriptionRows(history: MedHistory[], notes: Record<string, MedNote> = {}): string[][] {
  const rows: string[][] = [];
  const cell = (t?: string) => (t ?? "").replace(/[\t\r\n]+/g, " ").trim();
  for (const h of history) {
    const n = notes[h.key] ?? {};
    h.segments.forEach((s, j) => {
      const last = j === h.segments.length - 1;
      const clock = s.times.filter((t) => CLOCK.includes(t));
      const when = EXCEL_WHEN[clock.join(" + ")] ?? clock.join(" + ");
      const food = s.times.includes("Before meals") ? "Before meals" : s.times.includes("After meals") ? "After meals" : "";
      const help = h.helped && h.helped !== "Too early" ? h.helped : "";
      rows.push([h.name, `${s.dailyMg} mg a day (${s.schedule})`, when, food, s.from, s.to ?? "", last && s.to ? cell(n.whyStopped) : "", help, cell(n.sideEffects), s.doctors.length ? `Doctor: ${s.doctors.join(", ")}` : ""]);
    });
  }
  return rows;
}
