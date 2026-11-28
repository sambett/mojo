import { describe, expect, it } from "vitest";
import { EXCEL_COLUMNS, cleanText, rowCells, toTSV } from "../src/domain/excel";
import { DEFAULT_SETTINGS } from "../src/domain/types";
import type { DayRecord, Settings } from "../src/domain/types";

const S: Settings = { ...DEFAULT_SETTINGS, mealPills: { b1: true, a1: false, b2: false, a2: true }, setupDone: true };
const col = (letter: string) => {
  // A=0 ... Z=25, AA=26 ...
  let n = 0;
  for (const ch of letter) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

describe("Excel row (Daily sheet v11, A..AF)", () => {
  const r: DayRecord = {
    mood: 1, bed: "23:40", wake: "08:20", wakeups: 2, quality: 3, am: "08:20", amStatus: "Taken", pmStatus: "Missed",
    glasses: 3, pees: 7, nightPees: 2, coffee: 2, meal1: "13:05", walk: "Y", screen: 4, unusual: "Travel",
    note: "=slept ok", noonOn: true, noon: "13:10", noonStatus: "Taken", mp: { b1: true }, naps: [20, 45],
  };
  const cells = rowCells("2026-11-28", r, S, ".");

  it("has exactly 32 columns, matching the header list", () => {
    expect(EXCEL_COLUMNS.length).toBe(32);
    expect(cells.length).toBe(32);
  });

  it("puts every value in its Excel column", () => {
    const expected: Record<string, string> = {
      A: "2026-11-28", B: "1", C: "23:40", D: "08:20", E: "8.67", F: "2", G: "Taken", H: "Missed", M: "Y", N: "4",
      Q: "13:05", T: "3", U: "08:20", W: "0.75", X: "7", Y: "2", Z: "2", AA: "Travel", AB: "Taken", AC: "13:10", AD: "Some missed", AE: "2", AF: "65",
    };
    for (const [letter, value] of Object.entries(expected)) expect(cells[col(letter)], letter).toBe(value);
    for (const letter of ["I", "J", "K", "L", "O", "P"]) expect(cells[col(letter)], letter).toBe(""); // filled in Excel
  });

  it("protects notes from becoming Excel formulas", () => {
    expect(cells[col("S")]).toBe(" =slept ok");
    expect(cleanText("a\tb\nc")).toBe("a b c");
  });

  it("tags recalled days in Notes", () => {
    expect(rowCells("2026-11-20", { recalled: true, note: "rough" }, S, ".")[col("S")]).toBe("[recalled] rough");
  });

  it("uses a decimal comma when asked", () => {
    expect(rowCells("2026-11-28", r, S, ",")[col("E")]).toBe("8,67");
  });

  it("writes None due for noon when the noon dose is off", () => {
    const c = rowCells("2026-11-28", {}, S, ".");
    expect(c[col("AB")]).toBe("None due");
    expect(c[col("AC")]).toBe("");
  });

  it("makes one line per day, tab separated", () => {
    const tsv = toTSV(["2026-11-27", "2026-11-28"], { "2026-11-27": {}, "2026-11-28": r }, S, ".");
    const lines = tsv.split("\n");
    expect(lines.length).toBe(2);
    expect(lines[1].split("\t").length).toBe(32);
  });
});
