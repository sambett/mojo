import { describe, expect, it } from "vitest";
import { monotonePath, runs } from "../src/domain/curve";

describe("summary curves", () => {
  it("breaks the line at missing days instead of filling them in", () => {
    const r = runs([0, 1, 2, 3, 4], [1, 2, null, 3, null], (v) => v);
    expect(r.map((x) => x.length)).toEqual([2, 1]);
  });
  it("never overshoots between two logged days", () => {
    const d = monotonePath([{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 10 }, { x: 30, y: 0 }]);
    const ys = [...d.matchAll(/-?\d+(?:\.\d+)?,(-?\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
    expect(Math.max(...ys)).toBeLessThanOrEqual(10);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
  });
});
