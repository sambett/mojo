import { describe, expect, it } from "vitest";
import { buckets, nightHours, valueOf, weekStart } from "../src/domain/series";
import type { DayRecord } from "../src/domain/types";

const days: Record<string, DayRecord> = {
  "2026-09-01": { mood: 2, bed: "23:00", wake: "07:00", amStatus: "Taken", pmStatus: "Late" },
  "2026-09-02": { mood: -1, bed: "01:00", wake: "07:00", pees: 6, nightPees: 1, amStatus: "Taken", pmStatus: "Taken" },
};

describe("full-screen chart buckets", () => {
  it("covers every day from the first logged day to today in Week/Month zoom", () => {
    const b = buckets(days, "2026-11-28", "month");
    expect(b[0].start).toBe("2026-09-01");
    expect(b[b.length - 1].start).toBe("2026-11-28");
    expect(b.length).toBe(89);
  });
  it("shows at least 30 days even with little data", () => {
    expect(buckets({}, "2026-11-28", "week").length).toBe(30);
  });
  it("groups Monday-to-Sunday weeks in Year zoom", () => {
    expect(weekStart("2026-11-28")).toBe("2026-11-23"); // Saturday → Monday
    const b = buckets(days, "2026-11-28", "year");
    expect(b[0].start).toBe("2026-08-31");
    expect(b[b.length - 1].days.length).toBe(6); // this week runs Monday..Saturday (today)
  });
  it("averages a week", () => {
    const wk = buckets(days, "2026-09-06", "year").find((b) => b.start === "2026-08-31")!;
    expect(valueOf("mood", wk, days, 250).v).toBe(0.5);
    expect(valueOf("sleep", wk, days, 250).v).toBe(7); // 8 h and 6 h
    expect(valueOf("doses", wk, days, 250).v).toBe(0.75); // 3 of 4 on time
  });
  it("places a night as hours after 20:00", () => {
    expect(nightHours("23:00")).toBe(3);
    expect(nightHours("07:30")).toBe(11.5);
  });
});

describe("mood on the life chart scale", () => {
  it("averages down and up on 0..4, so a mixed day keeps both sides", () => {
    const days = { "2026-09-07": { lcDown: 3, lcUp: 2, mood: -3 }, "2026-09-08": { lcDown: 1, lcUp: 0, mood: -2 } };
    const wk = buckets(days, "2026-09-08", "year", 2)[0];
    const v = valueOf("mood", wk, days, 250);
    expect(v.down).toBe(2);
    expect(v.up).toBe(1);
  });
});

describe("naps history", () => {
  it("averages total nap minutes a day, counting a day without naps as 0", () => {
    const nd = { "2026-09-07": { naps: [20, 40] }, "2026-09-08": {} };
    const wk = buckets(nd, "2026-09-08", "year", 2)[0];
    expect(valueOf("naps", wk, nd, 250).v).toBe(30);
  });
});
