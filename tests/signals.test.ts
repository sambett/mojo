import { describe, expect, it } from "vitest";
import { DEFAULT_SIGNS, excelSignCells, MAX_STAMPS, signsList, stamp } from "../src/domain/signals";
import { EXCEL_COLUMNS, rowCells } from "../src/domain/excel";
import { backupCSV, readBackup } from "../src/domain/backup";
import { DEFAULT_SETTINGS, emptyData } from "../src/domain/types";
import type { DayRecord } from "../src/domain/types";

describe("early signs, stress, walk and daylight", () => {
  it("fills Excel I..L, M and P with Y / N, and leaves O for Excel", () => {
    const r: DayRecord = { signs: { energy: true, racing: false, irritable: false, thirsty: true, withdrew: true }, stress: 2, walkLvl: 0, walk: "N", dayLvl: 2 };
    const c = rowCells("2026-12-03", r, DEFAULT_SETTINGS, ".");
    expect(c.length).toBe(32);
    expect([c[8], c[9], c[10], c[11], c[12], c[14], c[15]]).toEqual(["Y", "N", "N", "Y", "N", "", "Y"]);
    expect(EXCEL_COLUMNS[14]).toBe("Daylight outdoors");
  });
  it("leaves the columns empty when nothing was logged", () => {
    expect(excelSignCells({})).toEqual({ I: "", J: "", K: "", L: "", M: "", O: null, P: "" });
    expect(excelSignCells({ walk: "Y" }).M).toBe("Y");
  });
  it("keeps built-in signs (with their Excel columns) and adds yours after them", () => {
    const l = signsList([{ id: "racing", label: "x", pole: "up", on: false }, { id: "c1", label: "Talking fast", pole: "up", on: true, custom: true }]);
    expect(l.slice(0, DEFAULT_SIGNS.length).map((s) => s.id)).toEqual(DEFAULT_SIGNS.map((s) => s.id));
    expect(l.find((s) => s.id === "racing")!.on).toBe(false);
    expect(l.find((s) => s.id === "racing")!.label).toBe("Racing thoughts or impulsive");
    expect(l[l.length - 1].label).toBe("Talking fast");
  });
  it("stamps each change once per minute and keeps the last 40", () => {
    const r: DayRecord = {};
    stamp(r, new Date(2026, 11, 3, 21, 5, 10));
    stamp(r, new Date(2026, 11, 3, 21, 5, 50));
    stamp(r, new Date(2026, 11, 4, 0, 2));
    expect(r.at).toEqual(["2026-12-03T21:05", "2026-12-04T00:02"]);
    for (let i = 0; i < 60; i++) stamp(r, new Date(2026, 11, 5, 10, i));
    expect(r.at!.length).toBe(MAX_STAMPS);
  });
  it("round-trips the new fields, and the Excel-column fallback brings signs and stress back", () => {
    const data = emptyData();
    const r: DayRecord = { energy: -2, anx: 7, signs: { energy: false, racing: true, irritable: false, thirsty: false }, stress: 1, win: true, walkLvl: 3, walk: "Y", dayLvl: 1, dayAM: true, at: ["2026-12-03T21:05"] };
    data.days["2026-12-03"] = r;
    const csv = backupCSV(data, ".");
    expect(readBackup(csv).days["2026-12-03"]).toMatchObject(r);
    const broken = csv.replace(/"\{[^\n]*\}"\r\n#settings/, "broken\r\n#settings");
    const back = readBackup(broken).days["2026-12-03"];
    expect(back.signs).toEqual({ energy: false, racing: true, irritable: false, thirsty: false });
    expect(back.stress).toBe(1);
    expect(back.walk).toBe("Y");
  });
});

import { parseDuration, showDuration } from "../src/domain/signals";
describe("daylight typed as minutes or hours", () => {
  it("reads 30 min, 1.5 h, 1,5 h and rejects nonsense", () => {
    expect(parseDuration("30", "min")).toBe(30);
    expect(parseDuration("30", "h")).toBeNull(); // more than 16 hours
    expect(parseDuration("1.5", "h")).toBe(90);
    expect(parseDuration("1,5", "h")).toBe(90);
    expect(parseDuration("3", "h")).toBe(180);
    expect(parseDuration("abc", "min")).toBeNull();
    expect(parseDuration("-2", "min")).toBeNull();
    expect(parseDuration("", "min")).toBeNull();
  });
  it("shows it back the way it was typed, and gives Excel column O hours", () => {
    expect(showDuration(90, "h")).toBe("1.5");
    expect(showDuration(45, "min")).toBe("45");
    const c = rowCells("2026-12-03", { dayMin: 30, dayUnit: "min" }, DEFAULT_SETTINGS, ",");
    expect(c[14]).toBe("0,5");
    expect(rowCells("2026-12-03", { dayMin: 0 }, DEFAULT_SETTINGS, ".")[14]).toBe("0");
    expect(rowCells("2026-12-03", { dayLvl: 2 }, DEFAULT_SETTINGS, ".")[14]).toBe("");
  });
});
