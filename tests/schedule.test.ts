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

import { excelColumnOf, excelScheduleCells } from "../src/domain/schedule";
describe("Excel follows the time of day", () => {
  const sc: Schedule = {
    meals: [{ id: "mA", name: "Breakfast" }, { id: "mB", name: "Lunch" }, { id: "mC", name: "Dinner" }],
    doses: [
      { id: "d1", name: "Lithium", time: "08:30", days: "daily" },
      { id: "d2", name: "Vitamin D", time: "09:00", days: "daily" },
      { id: "d3", name: "Quetiapine", time: "22:00", days: "daily" },
      { id: "d4", name: "Afternoon pill", time: "14:00", days: "some" },
      { id: "d5", name: "With lunch", meal: { id: "mB", rel: "after" }, days: "daily" },
    ],
  };
  it("names the column for each dose", () => {
    expect(sc.doses.map(excelColumnOf)).toEqual(["Morning meds", "Morning meds", "Evening / night meds", "Noon meds", "Before / after meal pills"]);
  });
  it("combines several doses in one part of the day: the worst status, the first time", () => {
    const r: DayRecord = { doses: { d1: { t: "08:35", st: "Taken" }, d2: { t: "10:30", st: "Late" }, d3: { st: "Missed" } }, meals: { mA: "08:00", mB: "13:00" } };
    expect(excelScheduleCells(r, sc)).toEqual({ G: "Late", U: "08:35", H: "Missed", V: "", AB: "None due", AC: "", AD: "", Q: "08:00", R: "13:00" });
  });
  it("matches the old row for the old schedule", () => {
    const r: DayRecord = { am: "08:20", amStatus: "Taken", pmStatus: "Missed", noonOn: true, noon: "13:10", noonStatus: "Late", meal1: "12:00", mp: { b1: true } };
    expect(excelScheduleCells(r, legacySchedule(legacy))).toEqual({ G: "Taken", U: "08:20", H: "Missed", V: "", AB: "Late", AC: "13:10", AD: "Some missed", Q: "12:00", R: "" });
  });
});
