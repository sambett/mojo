import { describe, expect, it } from "vitest";
import { dayAnxiety, setAnxietyDay } from "../src/domain/anxiety";
import { dayLC, setLC } from "../src/domain/mood";
import { rowCells } from "../src/domain/excel";
import { anxOn, isOn } from "../src/domain/profile";
import { backupCSV, readBackup } from "../src/domain/backup";
import { DEFAULT_SETTINGS, emptyData } from "../src/domain/types";
import type { DayRecord } from "../src/domain/types";

describe("life chart mood", () => {
  it("maps 0..4 to the Excel −5..+5 column and keeps older check-ins readable", () => {
    const r: DayRecord = {};
    setLC(r, "up", 1);
    expect(r.mood).toBe(2); // mild up
    setLC(r, "down", 3);
    expect(r.mood).toBe(-4); // high-moderate down wins
    expect(dayLC(r)).toEqual({ down: 3, up: 1 });
    setLC(r, "down", null); setLC(r, "up", null);
    expect(r.mood).toBeUndefined();
    expect(dayLC({ checks: [{ t: "10:00", down: 5, up: 2 }] })).toEqual({ down: 4, up: 1 });
  });
  it("marks a mixed day in the Excel notes", () => {
    const r: DayRecord = { lcDown: 1, lcUp: 1 };
    setLC(r, "up", 1);
    expect(rowCells("2026-12-08", r, DEFAULT_SETTINGS, ".")[18]).toContain("[mixed");
  });
});

describe("evening anxiety", () => {
  it("keeps the peak at or above the average", () => {
    const r: DayRecord = {};
    setAnxietyDay(r, 6, undefined);
    setAnxietyDay(r, undefined, 4);
    expect(r).toMatchObject({ anx: 4, anxAvg: 4 });
    setAnxietyDay(r, 7, undefined);
    expect(r).toMatchObject({ anx: 7, anxAvg: 7 });
    expect(dayAnxiety({ anxChecks: [{ t: "09:00", v: 2 }, { t: "18:00", v: 6 }], anx: 6 })).toEqual({ avg: 4, peak: 6 });
  });
});

describe("profiles differ beyond water", () => {
  it("switches on different trackers per profile", () => {
    const bp = { profiles: ["bipolar" as const] }, ax = { profiles: ["anxiety" as const] };
    expect(isOn(bp, "rhythm") && isOn(bp, "labs") && isOn(bp, "fluids")).toBe(true);
    expect(isOn(ax, "rhythm") || isOn(ax, "labs") || isOn(ax, "fluids")).toBe(false);
    expect(isOn(ax, "prn")).toBe(true);
    expect(isOn(bp, "prn") || isOn(bp, "anxiety")).toBe(false); // bipolar only: no anxiety items unless both are picked
    expect(isOn(ax, "mood")).toBe(false);
    expect(anxOn(ax, "panic")).toBe(true);
    expect(anxOn(ax, "social")).toBe(false);
    expect(anxOn({ ...ax, anxTypes: ["social"] }, "panic")).toBe(false);
    expect(anxOn(bp, "panic")).toBe(false);
  });
  it("fills Excel J, K, L from the finer questions", () => {
    const c = rowCells("2026-12-08", { act: { racing: 0, risk: 2 }, irrit: 0, fx: { thirst: 1 } }, DEFAULT_SETTINGS, ".");
    expect([c[9], c[10], c[11]]).toEqual(["Y", "N", "Y"]);
    expect(c.length).toBe(32);
  });
  it("round-trips blood tests and new day fields in the CSV backup", () => {
    const d = emptyData();
    d.labs = [{ id: "l1", date: "2026-12-01", test: "Lithium level", value: "0.7 mmol/L", hoursPostDose: 12 }];
    d.days["2026-12-01"] = { prn: [{ id: "m1", t: "14:00", med: "Hydroxyzine", before: 7, after: 3 }], lcUp: 2, mood: 3 };
    const res = readBackup(backupCSV(d, "."));
    expect(res.labs).toEqual(d.labs);
    expect(res.days["2026-12-01"].prn?.[0].after).toBe(3);
  });
});
