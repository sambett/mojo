import { describe, expect, it } from "vitest";
import { checkToEdit, dayDownUp, excelMood, isMixed, syncMood } from "../src/domain/mood";
import { EXCEL_COLUMNS, rowCells } from "../src/domain/excel";
import { readBackup, backupCSV } from "../src/domain/backup";
import { DEFAULT_SETTINGS, emptyData } from "../src/domain/types";
import type { DayRecord } from "../src/domain/types";

describe("mood as separate down / up ratings", () => {
  it("takes the strongest down and the strongest up of the day's check-ins", () => {
    const r: DayRecord = { checks: [{ t: "09:00", down: 3, up: 0 }, { t: "18:00", down: 1, up: 2 }] };
    expect(dayDownUp(r)).toEqual({ down: 3, up: 2 });
  });
  it("reads older days that only have a −5..+5 mood", () => {
    expect(dayDownUp({ mood: -3 })).toEqual({ down: 3, up: 0 });
    expect(dayDownUp({ mood: 2 })).toEqual({ down: 0, up: 2 });
    expect(dayDownUp({})).toBeNull();
  });
  it("fills the Excel mood with the stronger side, signed", () => {
    expect(excelMood({ down: 3, up: 1 })).toBe(-3);
    expect(excelMood({ down: 0, up: 4 })).toBe(4);
    expect(excelMood({ down: 2, up: 2 })).toBe(0);
  });
  it("flags a mixed day when both sides are 2 or more", () => {
    expect(isMixed({ down: 2, up: 3 })).toBe(true);
    expect(isMixed({ down: 1, up: 4 })).toBe(false);
  });
  it("keeps the Excel mood in step and clears it when the last check-in goes", () => {
    const r: DayRecord = { checks: [{ t: "20:00", down: 0, up: 3 }, { t: "08:00", down: 4, up: 0 }] };
    syncMood(r);
    expect(r.mood).toBe(-4);
    expect(r.checks!.map((c) => c.t)).toEqual(["08:00", "20:00"]);
    r.checks = [];
    syncMood(r);
    expect(r.mood).toBeUndefined();
    expect(r.checks).toBeUndefined();
  });
  it("edits the recent check-in for 2 hours, then starts a new one", () => {
    const checks = [{ t: "09:00", down: 1, up: 0 }];
    expect(checkToEdit(checks, "10:30")).toBe(0);
    expect(checkToEdit(checks, "11:00")).toBe(-1);
    expect(checkToEdit(undefined, "11:00")).toBe(-1);
  });
});

describe("Excel row and CSV stay in the same columns", () => {
  it("still has exactly the 32 Daily columns A..AF", () => {
    expect(EXCEL_COLUMNS.length).toBe(32);
    expect(EXCEL_COLUMNS[1]).toBe("Mood");
    expect(EXCEL_COLUMNS[18]).toBe("Notes");
  });
  it("puts the mixed tag in Notes and the signed mood in column B", () => {
    const r: DayRecord = { checks: [{ t: "09:00", down: 3, up: 2 }], note: "long day" };
    syncMood(r);
    const cells = rowCells("2026-12-01", r, DEFAULT_SETTINGS, ".");
    expect(cells.length).toBe(32);
    expect(cells[1]).toBe("-3");
    expect(cells[18]).toBe("[mixed: down 3, up 2] long day");
  });
  it("writes the same header line as earlier backups", () => {
    const header = backupCSV(emptyData(), ".").replace(/^﻿/, "").split("\r\n")[0];
    expect(header).toBe(
      "Date,Mood,Bedtime,Woke up,Sleep hours,Night wake-ups,Morning meds,Evening / night meds,Needed little sleep but felt full of energy?," +
      "Racing thoughts or impulsive?,Irritable?,Very thirsty / peeing a lot?,Walk?,Screen time,Daylight outdoors,Stressful event today?," +
      "First meal,Second meal,Notes,Sleep quality,Morning dose time,Evening / night dose time,Water (litres),Times peed,Of which at night," +
      "Coffee,Unusual day?,Noon meds,Noon dose time,Before / after meal pills,Naps,Nap time (minutes),Mojo data (used by Restore)",
    );
  });
  it("round-trips check-ins, and the Excel-column fallback drops the mixed tag from the note", () => {
    const data = emptyData();
    const r: DayRecord = { checks: [{ t: "09:00", down: 3, up: 2 }, { t: "21:00", down: 1, up: 0 }], note: "ok" };
    syncMood(r);
    data.days["2026-12-01"] = r;
    const csv = backupCSV(data, ".");
    expect(readBackup(csv).days["2026-12-01"].checks).toEqual(r.checks);
    const broken = csv.replace(/"\{[^\n]*\}"\r\n#settings/, "broken\r\n#settings");
    const back = readBackup(broken).days["2026-12-01"];
    expect(back.mood).toBe(-3);
    expect(back.note).toBe("ok");
  });
  it("reads a backup made before this update", () => {
    const old = "﻿Date,Mood,Bedtime\r\n2026-11-01,2,23:00,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,{\"mood\":2,\"bed\":\"23:00\"}\r\n";
    const res = readBackup(old);
    expect(res.days["2026-11-01"].mood).toBe(2);
    expect(res.scales).toEqual([]);
    expect(res.medNotes).toEqual({});
  });
});
