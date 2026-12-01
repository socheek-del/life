import { describe, expect, it } from "vitest";
import { lifeRings } from "../src/lib/rings";

const at = (iso: string, h = 0, m = 0, s = 0, ms = 0) => {
  const [y, mo, d] = iso.split("-").map(Number);
  return new Date(y, mo - 1, d, h, m, s, ms);
};
const byId = (rings: ReturnType<typeof lifeRings>) => Object.fromEntries(rings.map((r) => [r.id, r]));

describe("life clock rings", () => {
  it("orders rings from life to second", () => {
    expect(lifeRings("1990-06-01", "2070-06-01", at("2020-06-01")).map((r) => r.id)).toEqual([
      "life", "decade", "year", "month", "week", "day", "hour", "minute", "second",
    ]);
  });

  it("splits the clock below a day", () => {
    const r = byId(lifeRings("1990-06-01", "2070-06-01", at("2020-06-01", 18, 30, 15, 500)));
    expect(r.day.value).toBeCloseTo((18.5 * 3600 + 15.5) / 86400, 6);
    expect(r.hour.value).toBeCloseTo((30 * 60 + 15.5) / 3600, 6);
    expect(r.minute.value).toBeCloseTo(15.5 / 60, 6);
    expect(r.second.value).toBeCloseTo(0.5, 6);
  });

  it("follows the birthday for year, month, week and decade", () => {
    const r = byId(lifeRings("1990-06-01", "2070-06-01", at("2020-06-01")));
    expect(r.year.value).toBe(0);
    expect(r.year.of).toBe("of age 30");
    expect(r.month.value).toBe(0);
    expect(r.week.value).toBe(0);
    expect(r.decade.value).toBe(0);
    expect(r.decade.of).toBe("of your 30s");
    expect(r.life.value).toBeCloseTo(0.375, 3);
  });

  it("stays within 0..1 past the estimate", () => {
    const r = byId(lifeRings("1940-01-01", "2010-01-01", at("2020-03-01", 12)));
    expect(r.life.value).toBe(1);
    for (const ring of Object.values(r)) {
      expect(ring.value).toBeGreaterThanOrEqual(0);
      expect(ring.value).toBeLessThanOrEqual(1);
    }
  });
});
