import { afterEach, describe, expect, it } from "vitest";
import { setLang, t } from "../src/i18n";
import { FR } from "../src/i18n/fr";
import { TN } from "../src/i18n/tn";
import { rowCells } from "../src/domain/excel";
import { DEFAULT_SETTINGS } from "../src/domain/types";

const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");

describe("screen translations", () => {
  afterEach(() => setLang("en"));
  it("falls back to English and fills in values", () => {
    setLang("fr");
    expect(t("Today")).toBe("Aujourd'hui");
    expect(t("Not a real key")).toBe("Not a real key");
    expect(t("{n} cups", { n: 3 })).toBe("3 tasses");
    setLang("tn");
    expect(t("Yes")).toBe("إيه");
  });
  it("keeps every {placeholder} in French and Tunisian", () => {
    for (const d of [FR, TN]) for (const [k, v] of Object.entries(d)) expect([k, holes(v)]).toEqual([k, holes(k)]);
  });
  it("never translates the Excel row", () => {
    setLang("tn");
    const cells = rowCells("2026-12-01", { amStatus: "Taken", unusual: "Travel", walk: "Y" }, DEFAULT_SETTINGS, ".");
    expect(cells[6]).toBe("Taken");
    expect(cells[26]).toBe("Travel");
    expect(cells[12]).toBe("Y");
  });
});
