import { describe, expect, it } from "vitest";
import healthy from "../src/data/healthyYears.json";
import tables from "../src/data/lifeTables.json";
import {
  CAPACITIES,
  WINDOWS,
  curveAt,
  dayAt,
  energyAt,
  healthyEndAge,
  lifeDayMinutes,
  timeBudget,
  usefulYears,
  windowStatus,
  type HealthyYears,
} from "../src/lib/energy";
import type { LifeTables } from "../src/lib/life";

const T = tables as LifeTables;
const H = healthy as HealthyYears;

describe("capacity curves", () => {
  it("interpolates between anchors and clamps at the ends", () => {
    const pts: [number, number][] = [[0, 0], [10, 1], [20, 0.5]];
    expect(curveAt(pts, -5)).toBe(0);
    expect(curveAt(pts, 5)).toBe(0.5);
    expect(curveAt(pts, 15)).toBe(0.75);
    expect(curveAt(pts, 99)).toBe(0.5);
  });

  it("peaks where each curve says it does", () => {
    for (const c of CAPACITIES) {
      expect(curveAt(c.points, c.peak)).toBe(1);
      expect(curveAt(c.points, c.peak - 8)).toBeLessThan(1);
      expect(curveAt(c.points, c.peak + 8)).toBeLessThan(1);
    }
  });

  it("gives more energy at 25 than at 75", () => {
    expect(energyAt(25)).toBeGreaterThan(0.95);
    expect(energyAt(75)).toBeLessThan(0.6);
  });
});

describe("healthy years", () => {
  it("covers every life-table country", () => {
    for (const code of Object.keys(T.countries)) expect(H.countries[code], code).toBeDefined();
  });

  it("ends the healthy horizon some years before the lifespan", () => {
    const h = healthyEndAge(T, H, "JPN", "x", 84);
    expect(h).toBeGreaterThan(75);
    expect(h).toBeLessThan(84);
    // An own-estimate lifespan moves the horizon with it.
    expect(healthyEndAge(T, H, "JPN", "x", 94) - h).toBeCloseTo(10, 5);
  });

  it("falls back to the world figures for an unknown country", () => {
    expect(healthyEndAge(T, H, "ZZZ", "f", 80)).toBe(healthyEndAge(T, H, "WLD", "f", 80));
  });
});

describe("time budget", () => {
  it("fills every day with exactly 24 hours", () => {
    for (const age of [3, 12, 30, 70]) {
      const d = dayAt(age, 65);
      expect(d.sleep + d.work + d.upkeep + d.travel + d.free).toBeCloseTo(24, 6);
      expect(d.free).toBeGreaterThan(0);
    }
  });

  it("splits the remaining years and counts healthy free time", () => {
    const b = timeBudget(40, 80, 70);
    const sum = Object.values(b.years).reduce((a, v) => a + v, 0);
    expect(sum).toBeCloseTo(40, 6);
    expect(b.years.sleep).toBeCloseTo(15, 6);
    expect(b.freeHealthy).toBeLessThan(b.years.free);
    expect(b.freeHealthy).toBeGreaterThan(0);
  });

  it("is empty once the estimate has passed", () => {
    expect(timeBudget(90, 85, 75).total).toBe(0);
  });
});

describe("windows", () => {
  const language = WINDOWS.find((w) => w.id === "language")!;
  const mentor = WINDOWS.find((w) => w.id === "mentor")!;

  it("moves from open to narrowing to harder", () => {
    expect(windowStatus(language, 12)).toBe("open");
    expect(windowStatus(language, 25)).toBe("narrowing");
    expect(windowStatus(language, 40)).toBe("harder");
    expect(windowStatus(mentor, 30)).toBe("ahead");
    expect(windowStatus(mentor, 90)).toBe("open");
  });

  it("counts years of use before the healthy horizon", () => {
    expect(usefulYears(language, 30, 70)).toBe(38);
    expect(usefulYears(mentor, 30, 70)).toBe(25);
    expect(usefulYears(language, 75, 70)).toBe(0);
  });
});

describe("life as one day", () => {
  it("maps progress onto 24 hours", () => {
    expect(lifeDayMinutes(0)).toBe(0);
    expect(lifeDayMinutes(0.5)).toBe(720);
    expect(lifeDayMinutes(2)).toBe(1440);
  });
});
