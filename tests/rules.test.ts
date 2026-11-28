import { describe, expect, it } from "vitest";
import { doseStatus, mealPillsStatus, nightRowFor, sleepMinutes } from "../src/domain/rules";
import { isShortNight, usualSleep } from "../src/domain/stats";
import { addDays } from "../src/domain/dates";
import { DEFAULT_SETTINGS } from "../src/domain/types";

describe("night belongs to the day you wake up", () => {
  it("bed at or after 18:00 goes to tomorrow's row", () => {
    expect(nightRowFor("23:40", "2026-11-27")).toBe("2026-11-28");
    expect(nightRowFor("18:00", "2026-11-30")).toBe("2026-12-01");
  });
  it("bed after midnight stays on today's row", () => {
    expect(nightRowFor("00:30", "2026-11-28")).toBe("2026-11-28");
  });
  it("sleep length crosses midnight", () => {
    expect(sleepMinutes({ bed: "23:40", wake: "07:15" })).toBe(455);
    expect(sleepMinutes({ bed: "23:40" })).toBeNull();
  });
});

describe("dose timing", () => {
  it("is on time within the late limit, late after it", () => {
    expect(doseStatus("08:00", "08:59", 60)).toBe("Taken");
    expect(doseStatus("08:00", "09:01", 60)).toBe("Late");
    expect(doseStatus("08:00", "07:30", 60)).toBe("Taken");
  });
  it("handles a late-night dose after midnight", () => {
    expect(doseStatus("23:30", "00:20", 60)).toBe("Taken");
    expect(doseStatus("23:30", "01:00", 60)).toBe("Late");
  });
});

describe("meal pills", () => {
  const s = { ...DEFAULT_SETTINGS, mealPills: { b1: true, a1: false, b2: false, a2: true } };
  it("summarises into one Excel status", () => {
    expect(mealPillsStatus({}, s)).toBe("");
    expect(mealPillsStatus({ mp: { b1: true, a2: true } }, s)).toBe("All taken");
    expect(mealPillsStatus({ mp: { b1: true } }, s)).toBe("Some missed");
    expect(mealPillsStatus({ mp: { b1: false, a2: false } }, s)).toBe("All missed");
    expect(mealPillsStatus({}, DEFAULT_SETTINGS)).toBe("None due");
  });
});

describe("short nights (2 h+ under your usual)", () => {
  const end = "2026-11-28";
  const days: Record<string, { bed: string; wake: string }> = {};
  for (let i = 0; i < 10; i++) days[addDays(end, -i)] = { bed: "23:00", wake: "07:00" }; // 8 h
  it("needs a week of nights before flagging", () => {
    const usual = usualSleep(days, end);
    expect(usual.hours).toBe(8);
    expect(isShortNight(5.9, usual)).toBe(true);
    expect(isShortNight(6.5, usual)).toBe(false);
    expect(isShortNight(4, usualSleep({ [end]: { bed: "23:00", wake: "07:00" } }, end))).toBe(false);
  });
});
