import { describe, expect, it } from "vitest";
import { addOrReplacePanic, removePanic, severityWord, syncAnxiety, worstPanic } from "../src/domain/anxiety";
import { backupCSV, readBackup } from "../src/domain/backup";
import { EXCEL_COLUMNS } from "../src/domain/excel";
import { DEFAULT_SETTINGS, emptyData } from "../src/domain/types";
import type { DayRecord } from "../src/domain/types";

describe("anxiety", () => {
  it("names severity", () => {
    expect([0, 2, 5, 8, 10].map(severityWord)).toEqual(["None", "Mild", "Moderate", "Severe", "Extreme"]);
  });

  it("keeps the day's anxiety at the highest check-in", () => {
    const r: DayRecord = { anxChecks: [{ t: "18:00", v: 3 }, { t: "09:00", v: 7 }] };
    syncAnxiety(r);
    expect(r.anx).toBe(7);
    expect(r.anxChecks![0].t).toBe("09:00");
    r.anxChecks = [];
    syncAnxiety(r);
    expect(r.anx).toBeUndefined();
  });

  it("adds, edits and removes panic attacks", () => {
    const r: DayRecord = {};
    addOrReplacePanic(r, { id: "p1", t: "15:00", peak: 6 });
    addOrReplacePanic(r, { id: "p2", t: "10:00", peak: 9, min: 20, unit: "min", symptoms: ["racing heart"], left: true });
    expect(r.panics!.map((p) => p.id)).toEqual(["p2", "p1"]);
    expect(worstPanic(r)).toBe(9);
    addOrReplacePanic(r, { id: "p2", t: "10:00", peak: 5 });
    expect(worstPanic(r)).toBe(6);
    removePanic(r, "p1"); removePanic(r, "p2");
    expect(r.panics).toBeUndefined();
  });

  it("goes in the backup without changing the Excel columns", () => {
    const data = emptyData();
    data.settings = { ...DEFAULT_SETTINGS, profiles: ["anxiety"], setupDone: true };
    data.days = { "2026-12-01": { anx: 6, anxChecks: [{ t: "09:00", v: 6 }], panics: [{ id: "p1", t: "11:00", peak: 8, min: 15, unit: "min" }], avoided: true, worryMin: 30, worryUnit: "min", doses: { dX: { t: "09:00", st: "Taken" } }, meals: { mx: "12:00" }, sent: true } };
    const csv = backupCSV(data, ".");
    const header = csv.replace(/^﻿/, "").split("\r\n")[0];
    expect(header.split(",").length).toBe(EXCEL_COLUMNS.length + 1);
    expect(EXCEL_COLUMNS.length).toBe(32);
    const back = readBackup(csv);
    expect(back.days["2026-12-01"]).toEqual(data.days["2026-12-01"]);
    expect(back.settings?.profiles).toEqual(["anxiety"]);
  });
});

import { panicStats } from "../src/domain/anxiety";
describe("panic stats", () => {
  it("sums attacks, symptoms, leaving, avoidance and worry over the days", () => {
    const days = {
      "2026-12-01": { panics: [{ id: "a", t: "09:00", peak: 8, min: 20, symptoms: ["heart", "breath"], left: true }], avoided: true, worryMin: 60 },
      "2026-12-02": { panics: [{ id: "b", t: "20:30", peak: 4, symptoms: ["heart"], left: false }, { id: "c", t: "03:10", peak: 6 }], worryMin: 30 },
    };
    const s = panicStats(days, ["2026-12-01", "2026-12-02", "2026-12-03"]);
    expect(s.count).toBe(3);
    expect(s.days).toBe(2);
    expect(s.avgPeak).toBe(6);
    expect(s.avgMin).toBe(20);
    expect(s.leftShare).toBe(0.5);
    expect(s.topSymptoms[0]).toEqual(["heart", 2]);
    expect(s.byPart).toEqual({ morning: 1, day: 0, evening: 1, night: 1 });
    expect(s.avoidedDays).toBe(1);
    expect(s.worryAvgMin).toBe(45);
  });
});
