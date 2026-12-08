/**
 * CSV backup: one complete file with every day, one row per day, in the Excel column order,
 * plus a last column with the full record so Restore brings back everything (meal pills, noon on/off...).
 * Uses ";" when the phone writes decimals with a comma, so Excel opens it in the right columns.
 */
import { EXCEL_COLUMNS, rowCells } from "./excel";
import { MIXED_TAG_RE } from "./mood";
import type { DayRecord, Helped, LabEntry, MedNote, MojoData, Prescription, ScaleResult, Settings, WeightEntry } from "./types";
import { DEFAULT_SETTINGS } from "./types";

const RESTORE_COL = "Mojo data (used by Restore)";
const SETTINGS_ROW = "#settings";
const RX_ROW = "#prescription";
const HELPED_ROW = "#helped";
const WEIGHT_ROW = "#weight";
const MEDNOTES_ROW = "#mednotes";
const SCALE_ROW = "#scale";
const LAB_ROW = "#lab";

export function csvCell(v: unknown): string {
  const s = String(v ?? "");
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function backupCSV(data: MojoData, sep: "." | ","): string {
  const delim = sep === "," ? ";" : ",";
  const line = (cells: unknown[]) => cells.map(csvCell).join(delim);
  const lines = [line([...EXCEL_COLUMNS, RESTORE_COL])];
  for (const d of Object.keys(data.days).sort()) {
    const r: DayRecord = { ...data.days[d] };
    delete r.updated;
    lines.push(line([...rowCells(d, r, data.settings, sep), JSON.stringify(r)]));
  }
  const extra = (tag: string, label: string, obj: unknown) => line([tag, label, ...new Array(EXCEL_COLUMNS.length - 2).fill(""), JSON.stringify(obj)]);
  for (const p of data.prescriptions) lines.push(extra(RX_ROW, `${p.date} ${p.stopAll ? "stopped all medication" : p.items.map((i) => `${i.med} ${i.dose} mg`).join(", ")}`, p));
  if (Object.keys(data.helped).length) lines.push(extra(HELPED_ROW, "did it help", data.helped));
  if (Object.keys(data.medNotes).length) lines.push(extra(MEDNOTES_ROW, "side effects and why stopped", data.medNotes));
  for (const w of data.weights) lines.push(extra(WEIGHT_ROW, `${w.date} ${w.kg} kg`, w));
  for (const l of data.labs ?? []) lines.push(extra(LAB_ROW, `${l.date} ${l.test} ${l.value}`, l));
  for (const sc of data.scales) lines.push(extra(SCALE_ROW, `${sc.date} ${sc.scale} ${sc.total}`, sc));
  lines.push(line([SETTINGS_ROW, ...new Array(EXCEL_COLUMNS.length - 1).fill(""), JSON.stringify(data.settings)]));
  return "﻿" + lines.join("\r\n");
}

export function parseCSV(text: string, delim: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const t = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < t.length; i++) {
    const c = t.charAt(i);
    if (quoted) {
      if (c === '"') {
        if (t.charAt(i + 1) === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export interface RestoreResult {
  days: Record<string, DayRecord>;
  settings: Settings | null;
  prescriptions: Prescription[];
  helped: Record<string, Helped>;
  medNotes: Record<string, MedNote>;
  weights: WeightEntry[];
  scales: ScaleResult[];
  labs: LabEntry[];
  count: number;
}

/** Reads a Mojo backup. Falls back to the Excel columns when the restore column is missing or damaged. */
export function readBackup(text: string): RestoreResult {
  const first = text.replace(/^﻿/, "").split(/\r?\n/)[0] ?? "";
  const delim = first.split(";").length > first.split(",").length ? ";" : ",";
  const rows = parseCSV(text, delim);
  const days: Record<string, DayRecord> = {};
  let settings: Settings | null = null;
  const prescriptions: Prescription[] = [];
  const weights: WeightEntry[] = [];
  let helped: Record<string, Helped> = {};
  let medNotes: Record<string, MedNote> = {};
  const scales: ScaleResult[] = [];
  const labs: LabEntry[] = [];
  rows.forEach((c, i) => {
    if (i === 0) return;
    const last = c[c.length - 1];
    const json = () => { try { return JSON.parse(last); } catch { return null; } };
    if (c[0] === RX_ROW) { const p = json(); if (p?.id && p?.date) prescriptions.push(p); return; }
    if (c[0] === WEIGHT_ROW) { const w = json(); if (w?.id && w?.date && typeof w.kg === "number") weights.push(w); return; }
    if (c[0] === HELPED_ROW) { helped = json() ?? {}; return; }
    if (c[0] === MEDNOTES_ROW) { medNotes = json() ?? {}; return; }
    if (c[0] === LAB_ROW) { const l = json(); if (l?.id && l?.date && l?.test) labs.push(l); return; }
    if (c[0] === SCALE_ROW) { const sc = json(); if (sc?.id && sc?.date && sc?.scale && Array.isArray(sc.answers)) scales.push(sc); return; }
    if (c[0] === SETTINGS_ROW) {
      try {
        const st = JSON.parse(last);
        settings = { ...DEFAULT_SETTINGS, ...st, mealPills: { ...DEFAULT_SETTINGS.mealPills, ...(st.mealPills ?? {}) } };
      } catch { /* keep current settings */ }
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c[0] ?? "")) return;
    let r: DayRecord | null = null;
    try { r = JSON.parse(last); } catch { r = null; }
    if (!r || typeof r !== "object") r = fromColumns(c);
    r.sent = r.sent !== false;
    days[c[0]] = r;
  });
  return { days, settings, prescriptions, helped, medNotes, weights, scales, labs, count: Object.keys(days).length + prescriptions.length + weights.length + scales.length + labs.length };
}

function fromColumns(c: string[]): DayRecord {
  const r: DayRecord = {};
  const n = (v: string | undefined) => (v === undefined || v === "" ? undefined : Number(v.replace(",", ".")));
  r.mood = n(c[1]);
  if (c[2]) r.bed = c[2];
  if (c[3]) r.wake = c[3];
  r.wakeups = n(c[5]);
  if (c[6]) r.amStatus = c[6] as DayRecord["amStatus"];
  if (c[7]) r.pmStatus = c[7] as DayRecord["pmStatus"];
  if (c[12] === "Y" || c[12] === "N") r.walk = c[12];
  const signIds = ["energy", "racing", "irritable", "thirsty"];
  signIds.forEach((id, i) => { const v = c[8 + i]; if (v === "Y" || v === "N") (r.signs ??= {})[id] = v === "Y"; });
  if (c[15] === "Y" || c[15] === "N") r.stress = c[15] === "Y" ? 1 : 0;
  r.screen = n(c[13]);
  if (c[16]) r.meal1 = c[16];
  if (c[17]) r.meal2 = c[17];
  if (c[18]) {
    if (/^\[recalled\]/.test(c[18])) r.recalled = true;
    const note = c[18].replace(/^\[recalled\]\s*/, "").replace(MIXED_TAG_RE, "").trim();
    if (note) r.note = note;
  }
  r.quality = n(c[19]);
  if (c[20]) r.am = c[20];
  if (c[21]) r.pm = c[21];
  r.pees = n(c[23]);
  r.nightPees = n(c[24]);
  r.coffee = n(c[25]);
  if (c[26]) r.unusual = c[26] as DayRecord["unusual"];
  const napCount = n(c[30]), napMin = n(c[31]);
  if (napCount) r.naps = Array.from({ length: napCount }, () => Math.round((napMin ?? 0) / napCount));
  (Object.keys(r) as (keyof DayRecord)[]).forEach((k) => r[k] === undefined && delete r[k]);
  return r;
}
