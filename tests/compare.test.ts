import { describe, expect, it } from "vitest";
import { DEFAULT_PEOPLE, PEOPLE } from "../src/data/people";
import { atAge, compareLine } from "../src/lib/compare";

const person = (id: string) => PEOPLE.find((p) => p.id === id)!;

describe("people data", () => {
  it("keeps ages consistent with birth and death years", () => {
    for (const p of PEOPLE) {
      expect(Math.abs(p.died - p.born - p.lifespan), p.id).toBeLessThanOrEqual(1);
      for (const m of p.milestones) {
        expect(Math.abs(m.year - p.born - m.age), `${p.id} ${m.year}`).toBeLessThanOrEqual(1);
        expect(m.age, `${p.id} ${m.year}`).toBeLessThanOrEqual(p.lifespan);
      }
    }
  });

  it("has unique ids and valid defaults", () => {
    expect(new Set(PEOPLE.map((p) => p.id)).size).toBe(PEOPLE.length);
    for (const id of DEFAULT_PEOPLE) expect(person(id), id).toBeDefined();
  });
});

describe("comparing at an age", () => {
  it("finds the last and next milestones", () => {
    const a = atAge(person("darwin"), 35);
    expect(a.last?.year).toBe(1836);
    expect(a.next?.year).toBe(1859);
    expect(a.done).toBe(2);
    expect(compareLine(person("darwin"), 35)).toBe("Next, 15 years later at 50: Publishes On the Origin of Species.");
  });

  it("handles nothing yet, all done and outlived", () => {
    expect(atAge(person("moses"), 35).last).toBeNull();
    expect(compareLine(person("moses"), 35)).toMatch(/^First, 43 years later at 78/);
    expect(compareLine(person("einstein"), 60)).toBe("Nothing else on this list. Einstein lived to 76.");
    expect(atAge(person("mozart"), 40).outlived).toBe(true);
    expect(compareLine(person("mozart"), 40)).toBe("Mozart's whole life fit in 35 years.");
  });
});
