import { describe, expect, it } from "vitest";
import { activeReminders, buildIcs, reminderList } from "../src/domain/reminders";
import { kindLine } from "../src/domain/greeting";
import { loggedThisMonth, visitFacts } from "../src/domain/visit";
import { DEFAULT_SETTINGS, emptyData } from "../src/domain/types";

describe("calendar reminders", () => {
  it("lists a reminder per timed dose, plus evening log and bedtime", () => {
    const ids = reminderList(DEFAULT_SETTINGS).map((r) => r.id);
    expect(ids).toEqual(["dose-am", "dose-noon", "dose-pm", "log", "bed"]);
  });
  it("leaves out the ones switched off", () => {
    const s = { ...DEFAULT_SETTINGS, reminders: { off: ["dose-noon", "bed"], logTime: "21:00", bedTime: "22:30" } };
    expect(activeReminders(s).map((r) => r.id)).toEqual(["dose-am", "dose-pm", "log"]);
  });
  it("writes a daily repeating calendar file with CRLF lines of at most 75 bytes", () => {
    const ics = buildIcs([{ id: "x", title: "A long reminder title, with a comma; and a semicolon " + "x".repeat(80), time: "23:58" }], "2026-12-11", new Date("2026-12-11T10:00:00Z"));
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("RRULE:FREQ=DAILY");
    expect(ics).toContain("DTSTART:20261211T235800");
    expect(ics).toContain("DTEND:20261212T000300"); // a reminder at 23:58 ends after midnight, on the next day
    expect(ics).toContain("\\,");
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});

describe("appointment facts", () => {
  it("counts days, sleep, doses and mood as logged", () => {
    const d = emptyData();
    d.days = {
      "2026-12-01": { bed: "23:00", wake: "07:00", amStatus: "Taken", lcUp: 2, lcDown: 1 },
      "2026-12-02": { bed: "01:00", wake: "07:00", amStatus: "Late", lcDown: 2, panics: [{ id: "p", t: "10:00" } as never] },
      "2026-12-03": { lcUp: 0, lcDown: 0 },
    };
    const f = visitFacts(d, ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]);
    expect(f.logged).toBe(3);
    expect(f.sleepAvg).toBe(7);
    expect(f.doses.taken).toBe(1);
    expect(f.doses.late).toBe(1);
    expect(f.mood).toEqual({ rated: 3, up: 0, down: 1, mixed: 1, steady: 1 });
    expect(f.panics).toBe(1);
  });
  it("counts days logged in the month so far", () => {
    expect(loggedThisMonth({ "2026-12-01": {}, "2026-12-09": {}, "2026-11-30": {} }, "2026-12-11")).toEqual({ n: 2, of: 11 });
  });
});

describe("kind welcome line", () => {
  const ds = (xs: string[]) => Object.fromEntries(xs.map((d) => [d, {}]));
  it("notices a steady week", () => {
    expect(kindLine(ds(["2026-12-11", "2026-12-10", "2026-12-09", "2026-12-08", "2026-12-07"]), "2026-12-11")).toContain("5 of the last 7");
  });
  it("welcomes you back after quiet days without counting them", () => {
    const line = kindLine(ds(["2026-11-20"]), "2026-12-11");
    expect(line).toContain("Welcome back");
    expect(line).not.toMatch(/\d/);
  });
  it("says nothing otherwise", () => {
    expect(kindLine(ds(["2026-12-10", "2026-12-09"]), "2026-12-11")).toBeNull();
  });
});
