import { describe, expect, it } from "vitest";
import { doseLog, isDue, legacyFields, legacySchedule, mealDosesStatus, mealTime, pickDoseSlot, scheduleOf, sectionOf, setDoseLog, setDue, setMealTime, statusFor } from "../src/domain/schedule";
import type { Schedule } from "../src/domain/schedule";
import { DEFAULT_SETTINGS } from "../src/domain/types";
import type { DayRecord } from "../src/domain/types";
import { rowCells } from "../src/domain/excel";

const legacy = { ...DEFAULT_SETTINGS, amTime: "08:00", pmTime: "22:00", noonTime: "13:00", mealPills: { b1: true, a1: false, b2: false, a2: true } };

describe("schedule from older settings", () => {
  it("builds the same doses as before, with only the meal pills you picked", () => {
    const sc = legacySchedule(legacy);
    expect(sc.doses.map((d) => d.id)).toEqual(["am", "noon", "pm", "b1", "a2"]);
    expect(sc.meals.map((m) => m.id)).toEqual(["m1", "m2"]);
    expect(scheduleOf(legacy)).toEqual(sc);
  });

  it("keeps the old settings in step when saved", () => {
    const sc = legacySchedule(legacy);
    sc.doses[0].time = "07:15";
    expect(legacyFields(sc)).toEqual({ amTime: "07:15", pmTime: "22:00", noonTime: "13:00", mealPills: { b1: true, a1: false, b2: false, a2: true } });
  });

  it("writes built-in doses and meals to the old Excel fields", () => {
    const r: DayRecord = {};
    setDoseLog(r, "am", { t: "08:10", st: "Taken" });
    setDoseLog(r, "b1", { st: "Taken" });
    setMealTime(r, "m1", "12:30");
    expect(r).toEqual({ am: "08:10", amStatus: "Taken", mp: { b1: true }, meal1: "12:30" });
    expect(doseLog(r, "am")).toEqual({ t: "08:10", st: "Taken" });
    expect(mealTime(r, "m1")).toBe("12:30");
    const cells = rowCells("2026-12-01", r, legacy, ".");
    expect(cells[6]).toBe("Taken");
  });
});

describe("your own doses and meals", () => {
  const sc: Schedule = {
    meals: [{ id: "m1", name: "Breakfast", time: "08:00" }, { id: "mx", name: "Snack", time: "16:00" }],
    doses: [
      { id: "dA", name: "Propranolol", time: "09:00", days: "daily" },
      { id: "dB", name: "As needed", time: "20:00", days: "some" },
      { id: "dC", name: "With snack", meal: { id: "mx", rel: "after" }, days: "daily" },
    ],
  };

  it("stores them apart from the Excel fields", () => {
    const r: DayRecord = {};
    setDoseLog(r, "dA", { t: "09:05", st: "Taken" });
    setMealTime(r, "mx", "16:20");
    setDue(r, sc.doses[1], true);
    expect(r).toEqual({ doses: { dA: { t: "09:05", st: "Taken" } }, meals: { mx: "16:20" }, dueOn: { dB: true } });
    setDoseLog(r, "dA", null);
    expect(r.doses).toBeUndefined();
  });

  it("only asks for 'some days' doses when they are due", () => {
    const r: DayRecord = {};
    expect(isDue(r, sc.doses[1])).toBe(false);
    setDue(r, sc.doses[1], true);
    expect(isDue(r, sc.doses[1])).toBe(true);
  });

  it("places doses in the right part of the day", () => {
    expect(sc.doses.map(sectionOf)).toEqual(["morning", "evening", "day"]);
  });

  it("uses the meal's time for meal-tied doses", () => {
    expect(pickDoseSlot({}, sc, "16:30")?.id).toBe("dC");
    expect(pickDoseSlot({}, sc, "09:10")?.id).toBe("dA");
    expect(statusFor("09:00", "10:30", 60)).toBe("Late");
  });

  it("gives one Excel status for meal-tied doses", () => {
    const r: DayRecord = {};
    expect(mealDosesStatus(r, sc)).toBe("");
    setDoseLog(r, "dC", { t: "16:40", st: "Taken" });
    expect(mealDosesStatus(r, sc)).toBe("All taken");
    expect(mealDosesStatus(r, { ...sc, doses: sc.doses.filter((d) => !d.meal) })).toBe("None due");
  });
});
