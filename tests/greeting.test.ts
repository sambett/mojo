import { describe, expect, it } from "vitest";
import { greeting, periodOf, shouldWelcome, todayLine } from "../src/domain/greeting";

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
  it("shows on a new part of the day or after 3 hours, not on quick returns", () => {
    expect(shouldWelcome(null, at(15))).toBe(true);
    expect(shouldWelcome(at(13).getTime(), at(14))).toBe(false);
    expect(shouldWelcome(at(12).getTime(), at(15, 30))).toBe(true);
    expect(shouldWelcome(at(17, 50).getTime(), at(18, 5))).toBe(true);
    expect(shouldWelcome(at(16, 0, 27).getTime(), at(16))).toBe(true);
  });
  it("says one calm line about today", () => {
    expect(todayLine({ bed: "23:00", wake: "07:20", mood: 1, glasses: 4 }, false, at(15), 250).replace(/\u00a0/g, " ")).toBe("So far today: 8 h 20 of sleep · mood +1 · 1 L of water.");
    expect(todayLine(undefined, false, at(15), 250)).toBe("Nothing logged yet today.");
    expect(todayLine(undefined, true, at(2), 250)).toMatch(/Sleep mode/);
  });
});
