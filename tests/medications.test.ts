import { describe, expect, it } from "vitest";
import { buildHistory, currentMeds, gaps, prescriptionRows } from "../src/domain/medications";
import type { Prescription } from "../src/domain/types";

const rx: Prescription[] = [
  { id: "1", date: "2021-03-01", doctor: "Dr A", items: [{ med: "Lamictal", dose: 100, times: ["Morning"] }, { med: "Quetiapine", dose: 50, times: ["Morning", "Evening"] }] },
  { id: "2", date: "2021-06-01", doctor: "Dr A", items: [{ med: "lamictal", dose: 100, times: ["Morning", "Evening"] }, { med: "Quetiapine", dose: 50, times: ["Morning"] }] },
  { id: "3", date: "2022-01-10", stopAll: true, items: [] },
  { id: "4", date: "2024-02-01", doctor: "Dr B", items: [{ med: "Lamictal", dose: 200, times: ["Morning", "Evening"] }] },
  { id: "5", date: "2025-05-01", doctor: "Dr B", items: [{ med: "Lamictal", dose: 200, times: ["Morning", "Evening"] }] },
];

describe("medication history from prescriptions", () => {
  const h = buildHistory(rx, { lamictal: "Yes" });
  const lam = h.find((x) => x.key === "lamictal")!;
  const que = h.find((x) => x.key === "quetiapine")!;

  it("follows a dose going up: 100 → 200 → 400 mg a day", () => {
    expect(lam.segments.map((s) => s.dailyMg)).toEqual([100, 200, 400]);
    expect(lam.segments[0]).toMatchObject({ from: "2021-03-01", to: "2021-06-01" });
  });
  it("merges prescriptions that keep the same dose", () => {
    expect(lam.segments[2]).toMatchObject({ from: "2024-02-01", to: null, schedule: "200 mg × 2 · Morning + Evening" });
    expect(lam.current).toBe(true);
    expect(lam.helped).toBe("Yes");
  });
  it("tracks a schedule change: morning and evening → morning only", () => {
    expect(que.segments.map((s) => [s.dailyMg, s.times.join("+")])).toEqual([[100, "Morning+Evening"], [50, "Morning"]]);
  });
  it("stops a medication at a 'stopped all' gap", () => {
    expect(que.segments[1].to).toBe("2022-01-10");
    expect(que.current).toBe(false);
    expect(gaps(rx)).toEqual([{ from: "2022-01-10", to: "2024-02-01" }]);
  });
  it("lists what you take now from the newest prescription", () => {
    expect(currentMeds(rx)).toEqual([{ name: "Lamictal", dailyMg: 400, schedule: "200 mg × 2 · Morning + Evening" }]);
  });
  it("adds up the same medication listed twice on one prescription", () => {
    const h2 = buildHistory([{ id: "x", date: "2026-01-01", items: [{ med: "Lamictal", dose: 100, times: ["Morning"] }, { med: "Lamictal", dose: 200, times: ["Evening"] }] }]);
    expect(h2[0].segments[0].dailyMg).toBe(300);
  });
  it("makes Excel Prescriptions rows (A..J), one per period", () => {
    const rows = prescriptionRows(h);
    expect(rows.every((r) => r.length === 10)).toBe(true);
    const last = rows.find((r) => r[0] === "Lamictal" && r[5] === "")!;
    expect(last).toEqual(["Lamictal", "400 mg a day (200 mg × 2 · Morning + Evening)", "Morning + evening", "", "2024-02-01", "", "", "Yes", "", "Doctor: Dr B"]);
  });
});
