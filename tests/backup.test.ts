import { describe, expect, it } from "vitest";
import { backupCSV, readBackup } from "../src/domain/backup";
import { DEFAULT_SETTINGS, emptyData } from "../src/domain/types";

describe("CSV backup", () => {
  const data = emptyData();
  data.settings = { ...DEFAULT_SETTINGS, amTime: "07:30", mealPills: { b1: true, a1: false, b2: false, a2: false }, setupDone: true };
  data.days = {
    "2026-11-26": { glasses: 2, recalled: true, sent: true },
    "2026-11-28": { mood: -2, bed: "23:40", wake: "07:05", note: 'said "hi", then; left', mp: { b1: true }, noonOn: true, noon: "13:00", noonStatus: "Late", naps: [30], sent: false },
  };

  for (const sep of [".", ","] as const) {
    it(`round-trips every field (decimal "${sep}")`, () => {
      const csv = backupCSV(data, sep);
      expect(csv.startsWith("﻿")).toBe(true);
      const res = readBackup(csv);
      expect(res.count).toBe(2);
      expect(res.days["2026-11-28"]).toEqual(data.days["2026-11-28"]);
      expect(res.days["2026-11-26"]).toEqual(data.days["2026-11-26"]);
      expect(res.settings?.amTime).toBe("07:30");
    });
  }

  it("has one row per day plus header and settings", () => {
    const lines = backupCSV(data, ".").split("\r\n");
    expect(lines.length).toBe(4);
  });

  it("falls back to the Excel columns when the restore column is damaged", () => {
    const csv = backupCSV(data, ".").replace(/"\{[^\n]*\}"\r\n#settings/, "broken\r\n#settings");
    const res = readBackup(csv);
    expect(res.days["2026-11-28"].bed).toBe("23:40");
    expect(res.days["2026-11-28"].mood).toBe(-2);
  });

  it("ignores files that are not Mojo backups", () => {
    expect(readBackup("hello,world\n1,2").count).toBe(0);
  });
});
