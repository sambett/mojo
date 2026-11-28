import { describe, expect, it } from "vitest";
import { greeting, periodOf, welcomeOnResume, todayLine } from "../src/domain/greeting";

const at = (h: number, m = 0, d = 28) => new Date(2026, 10, d, h, m);

describe("welcome greeting", () => {
  it("follows the time of day", () => {
    expect(greeting(at(8), "Sam")).toBe("Good morning, Sam");
    expect(greeting(at(15), "Sam")).toBe("Good afternoon, Sam");
    expect(greeting(at(19), "Sam")).toBe("Good evening, Sam");
    expect(greeting(at(23), "Sam")).toBe("Hey Sam");
    expect(greeting(at(3), "")).toBe("Hey there");
    expect(periodOf(at(4, 59))).toBe("night");
  });
  it("comes back after a minute away, not after a quick switch", () => {
    expect(welcomeOnResume(10_000)).toBe(false);
    expect(welcomeOnResume(60_000)).toBe(true);
    expect(welcomeOnResume(5 * 3_600_000)).toBe(true);
  });
  it("says one calm line about today", () => {
    expect(todayLine({ bed: "23:00", wake: "07:20", mood: 1, glasses: 4 }, false, at(15), 250).replace(/\u00a0/g, " ")).toBe("So far today: 8 h 20 of sleep · mood +1 · 1 L of water.");
    expect(todayLine(undefined, false, at(15), 250)).toBe("Nothing logged yet today.");
    expect(todayLine(undefined, true, at(2), 250)).toMatch(/Sleep mode/);
  });
});

import { kgTicks } from "../src/features/weight/WeightViewer";
describe("weight axis", () => {
  it("picks a readable kg step", () => {
    expect(kgTicks(80, 84)).toEqual([80, 81, 82, 83, 84]);
    expect(kgTicks(70, 95)).toEqual([70, 75, 80, 85, 90, 95]);
  });
});
