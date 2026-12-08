import { describe, expect, it } from "vitest";
import { isOn, profilesOf, scalesFor } from "../src/domain/profile";
import { dueScales } from "../src/domain/scales";
import { DEFAULT_SETTINGS } from "../src/domain/types";

describe("profiles and trackers", () => {
  it("treats older data (no profile) as bipolar", () => {
    expect(profilesOf({})).toEqual(["bipolar"]);
    expect(isOn({}, "mood")).toBe(true);
    expect(isOn({}, "anxiety")).toBe(false);
    expect(isOn({}, "fluids")).toBe(true);
  });

  it("anxiety only: no mood, no water and peeing, anxiety module on", () => {
    const s = { profiles: ["anxiety" as const], trackers: {} };
    expect(isOn(s, "mood")).toBe(false);
    expect(isOn(s, "anxiety")).toBe(true);
    expect(isOn(s, "fluids")).toBe(false);
    expect(isOn(s, "coffee")).toBe(true);
  });

  it("both profiles turn on both modules", () => {
    const s = { profiles: ["bipolar" as const, "anxiety" as const], trackers: {} };
    expect(isOn(s, "mood") && isOn(s, "anxiety") && isOn(s, "fluids")).toBe(true);
  });

  it("hand-picked optional trackers win over the profile", () => {
    expect(isOn({ profiles: ["anxiety"], trackers: { fluids: true } }, "fluids")).toBe(true);
    expect(isOn({ profiles: ["bipolar"], trackers: { coffee: false } }, "coffee")).toBe(false);
  });

  it("picks questionnaires by profile", () => {
    expect(scalesFor({ profiles: ["bipolar"] })).toEqual(["ASRM", "PHQ-9"]);
    expect(scalesFor({ profiles: ["bipolar", "anxiety"] })).toEqual(["ASRM", "PHQ-9", "GAD-7"]);
    expect(scalesFor({ profiles: ["anxiety"] })).toEqual(["PHQ-9", "GAD-7"]);
    expect(dueScales([], { ...DEFAULT_SETTINGS, profiles: ["anxiety"] }, "2026-12-01").ids).toEqual(["PHQ-9", "GAD-7"]);
  });
});
