import { describe, expect, it } from "vitest";
import tables from "../src/data/lifeTables.json";
import {
  addMonths,
  addYears,
  cellAt,
  cellByKey,
  completedMonths,
  completedYears,
  daysBetween,
  exactAge,
  expectedEnd,
  estimatedOccasions,
  spanPercent,
  isValidIso,
  lifeStats,
  remainingYears,
  type LifeTables,
} from "../src/lib/life";

const T = tables as LifeTables;

describe("calendar", () => {
  it("validates ISO dates", () => {
    expect(isValidIso("1990-02-28")).toBe(true);
    expect(isValidIso("1990-02-30")).toBe(false);
    expect(isValidIso("1990-2-3")).toBe(false);
  });

  it("counts days across leap years", () => {
    expect(daysBetween("2020-01-01", "2021-01-01")).toBe(366);
    expect(daysBetween("2021-01-01", "2022-01-01")).toBe(365);
  });

  it("moves 29 February birthdays to 28 February in common years", () => {
    expect(addYears("2000-02-29", 1)).toBe("2001-02-28");
    expect(addYears("2000-02-29", 4)).toBe("2004-02-29");
    expect(completedYears("2000-02-29", "2001-02-27")).toBe(0);
    expect(completedYears("2000-02-29", "2001-02-28")).toBe(1);
  });

  it("clamps month ends", () => {
    expect(addMonths("2023-01-31", 1)).toBe("2023-02-28");
    expect(completedMonths("2023-01-31", "2023-02-27")).toBe(0);
    expect(completedMonths("2023-01-31", "2023-02-28")).toBe(1);
  });

  it("measures exact age within the birthday year", () => {
    expect(exactAge("1990-06-01", "2020-06-01")).toBe(30);
    expect(exactAge("1990-06-01", "2020-12-01")).toBeCloseTo(30.5, 1);
  });
});

describe("life tables", () => {
  it("has the world average and the countries", () => {
    expect(T.countries.WLD).toBeDefined();
    expect(Object.keys(T.countries).length).toBeGreaterThan(150);
    expect(T.ages).toHaveLength(T.countries.WLD.f.length);
  });

  it("interpolates remaining years between age points", () => {
    const sgp = T.countries.SGP.m;
    expect(remainingYears(T, "SGP", "m", 30)).toBeCloseTo(sgp[T.ages.indexOf(30)], 5);
    const mid = remainingYears(T, "SGP", "m", 32.5);
    expect(mid).toBeLessThan(sgp[T.ages.indexOf(30)]);
    expect(mid).toBeGreaterThan(sgp[T.ages.indexOf(35)]);
  });

  it("keeps shrinking past 85 but never below a year", () => {
    expect(remainingYears(T, "JPN", "f", 95)).toBeLessThan(remainingYears(T, "JPN", "f", 85));
    expect(remainingYears(T, "JPN", "f", 130)).toBe(1);
  });

  it("falls back to the world average for unknown countries", () => {
    expect(remainingYears(T, "ZZZ", "x", 40)).toBe(remainingYears(T, "WLD", "x", 40));
  });

  it("women outlive men on average", () => {
    expect(remainingYears(T, "WLD", "f", 0)).toBeGreaterThan(remainingYears(T, "WLD", "m", 0));
  });
});

describe("expected end and stats", () => {
  const p = { name: "", birthDate: "1990-06-01", country: "SGP", sex: "m" as const, targetAge: null };

  it("uses the target age when the owner sets one", () => {
    expect(expectedEnd(T, { ...p, targetAge: 90 }, "2026-12-01")).toBe("2080-06-01");
  });

  it("estimates an end after today from the life table", () => {
    const end = expectedEnd(T, p, "2026-12-01");
    const age = exactAge(p.birthDate, end);
    expect(age).toBeGreaterThan(75);
    expect(age).toBeLessThan(95);
  });

  it("splits a life into lived and left", () => {
    const s = lifeStats("2000-01-01", "2080-01-01", "2040-01-01");
    expect(s.lived.years).toBe(40);
    expect(s.left.years).toBe(40);
    expect(s.lived.months).toBe(480);
    expect(s.lived.days + s.left.days).toBe(s.total.days);
    expect(s.progress).toBeCloseTo(0.5, 2);
    expect(s.overtime).toBe(false);
  });

  it("flags overtime past the expected end", () => {
    const s = lifeStats("1930-01-01", "2010-01-01", "2026-12-01");
    expect(s.overtime).toBe(true);
    expect(s.left.days).toBe(0);
    expect(s.progress).toBe(1);
  });
});

describe("grid cells", () => {
  const b = "1990-06-01";

  it("rows are years of age, weeks restart on each birthday", () => {
    expect(cellAt(b, "weeks", "1990-06-01").key).toBe("0-0");
    expect(cellAt(b, "weeks", "1990-06-08").key).toBe("0-1");
    expect(cellAt(b, "weeks", "1991-05-31").key).toBe("0-51");
    expect(cellAt(b, "weeks", "1991-06-01").key).toBe("1-0");
  });

  it("months and years", () => {
    expect(cellAt(b, "months", "2000-07-15").key).toBe("10-1");
    expect(cellAt(b, "years", "2000-07-15").key).toBe("10");
  });

  it("round-trips keys to date ranges", () => {
    const c = cellByKey(b, "weeks", "3-51");
    expect(c.start).toBe("1994-05-24");
    expect(c.end).toBe("1994-06-01");
    expect(cellAt(b, "weeks", c.start).key).toBe("3-51");
    expect(cellByKey(b, "days", "0-0").end).toBe("1990-06-02");
  });
});

describe("alternative views", () => {
  it("clamps timeline positions at both ends and handles empty spans", () => {
    expect(spanPercent("2000-01-01", "2020-01-01", "1990-01-01")).toBe(0);
    expect(spanPercent("2000-01-01", "2020-01-01", "2030-01-01")).toBe(100);
    expect(spanPercent("2000-01-01", "2000-01-01", "2000-01-01")).toBe(0);
    expect(spanPercent("2000-01-01", "2020-01-01", "2010-01-01")).toBeCloseTo(50, 0);
  });
  it("estimates recurring occasions and avoids negative results", () => {
    expect(estimatedOccasions(365.2425 * 10, 12)).toBe(120);
    expect(estimatedOccasions(-1, 12)).toBe(0);
    expect(estimatedOccasions(365, -2)).toBe(0);
  });
});
