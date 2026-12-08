import { describe, expect, it } from "vitest";
import { backupCSV, readBackup } from "../src/domain/backup";
import { buildHistory, prescriptionRows } from "../src/domain/medications";
import { band, dueScales, urgentAnswer } from "../src/domain/scales";
import { bandsIn, beforeAfter, medChanges } from "../src/domain/timeline";
import { emptyData } from "../src/domain/types";
import type { Prescription } from "../src/domain/types";

const rx: Prescription[] = [
  { id: "1", date: "2021-03-01", items: [{ med: "Lamictal", dose: 100, times: ["Morning"] }, { med: "Quetiapine", dose: 50, times: ["Morning", "Evening"] }] },
  { id: "2", date: "2021-06-01", items: [{ med: "lamictal", dose: 100, times: ["Morning", "Evening"] }, { med: "Quetiapine", dose: 50, times: ["Morning"] }] },
  { id: "3", date: "2022-01-10", stopAll: true, items: [] },
  { id: "4", date: "2024-02-01", items: [{ med: "Lamictal", dose: 200, times: ["Morning", "Evening"] }] },
];

describe("prescription timeline", () => {
  it("lists starts, dose changes and stops in order", () => {
    const c = medChanges(rx).map((x) => `${x.date} ${x.kind} ${x.med}`);
    expect(c).toEqual([
      "2021-03-01 start Lamictal", "2021-03-01 start Quetiapine",
      "2021-06-01 up Lamictal", "2021-06-01 down Quetiapine",
      "2022-01-10 stopAll ", "2022-01-10 stop Lamictal", "2022-01-10 stop Quetiapine",
      "2024-02-01 start Lamictal",
    ]);
  });
  it("compares mood and weight before and after a change", () => {
    const days = { "2024-01-20": { mood: -4 }, "2024-01-25": { checks: [{ t: "09:00", down: 2, up: 0 }] }, "2024-02-10": { mood: 1 } };
    const weights = [{ id: "a", date: "2023-12-01", kg: 80 }, { id: "b", date: "2024-04-01", kg: 85 }, { id: "c", date: "2025-01-01", kg: 90 }];
    const ba = beforeAfter("2024-02-01", days, weights, 28, 120, "2024-06-01");
    expect(ba.before).toEqual({ down: 3, up: 0, days: 2 });
    expect(ba.after).toEqual({ down: 0, up: 1, days: 1 });
    expect(ba.weightBefore?.kg).toBe(80);
    expect(ba.weightAfter?.kg).toBe(85);
  });
  it("clips medication bars to the chart's dates", () => {
    const b = bandsIn(buildHistory(rx), "2021-05-01", "2021-07-01");
    const lam = b.find((x) => x.key === "lamictal")!;
    expect(lam.parts).toEqual([{ from: "2021-05-01", to: "2021-05-31", dailyMg: 100 }, { from: "2021-06-01", to: "2021-07-01", dailyMg: 200 }]);
  });
  it("sends side effects and why stopped to the Prescriptions sheet (columns G and I)", () => {
    const rows = prescriptionRows(buildHistory(rx), { quetiapine: { sideEffects: "weight gain", whyStopped: "too sleepy" } });
    const q = rows.filter((r) => r[0] === "Quetiapine");
    expect(q.length).toBe(2);
    expect(q[0][6]).toBe("");
    expect(q[1][6]).toBe("too sleepy");
    expect(q[1][8]).toBe("weight gain");
    expect(rows.every((r) => r.length === 10)).toBe(true);
  });
});

describe("questionnaires", () => {
  it("bands scores", () => {
    expect(band("PHQ-9", 12)).toBe("Moderate");
    expect(band("ASRM", 6)).toBe("Possible hypomania or mania");
    expect(band("GAD-7", 3)).toBe("Minimal");
  });
  it("is due weekly (ASRM) or every 2 weeks (PHQ-9, GAD-7), and before an appointment", () => {
    const res = [
      { id: "1", date: "2026-11-30", scale: "ASRM" as const, answers: [0, 0, 0, 0, 0], total: 0 },
      { id: "2", date: "2026-11-18", scale: "PHQ-9" as const, answers: new Array(9).fill(0), total: 0 },
      { id: "3", date: "2026-12-02", scale: "GAD-7" as const, answers: new Array(7).fill(0), total: 0 },
    ];
    expect(dueScales(res, { nextAppt: "" }, "2026-12-03").ids).toEqual(["PHQ-9"]);
    expect(dueScales(res, { nextAppt: "2026-12-05" }, "2026-12-07").ids).toEqual(["ASRM", "PHQ-9"]);
    const soon = dueScales(res, { nextAppt: "2026-12-08" }, "2026-12-06");
    expect(soon).toEqual({ ids: ["ASRM", "PHQ-9"], forAppt: true });
  });
  it("flags PHQ-9 question 9", () => {
    expect(urgentAnswer({ scale: "PHQ-9", answers: [0, 0, 0, 0, 0, 0, 0, 0, 1] })).toBe(true);
    expect(urgentAnswer({ scale: "PHQ-9", answers: new Array(9).fill(0) })).toBe(false);
  });
  it("round-trips questionnaires and side effects in the CSV backup", () => {
    const data = emptyData();
    data.scales = [{ id: "s1", date: "2026-12-01", scale: "ASRM", answers: [1, 2, 0, 1, 2], total: 6 }];
    data.medNotes = { lamictal: { sideEffects: "rash; itchy" } };
    const res = readBackup(backupCSV(data, ","));
    expect(res.scales).toEqual(data.scales);
    expect(res.medNotes).toEqual(data.medNotes);
  });
});
