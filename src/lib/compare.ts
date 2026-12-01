// Lining up other lives by age: what someone had done by a given age, and what was still to come.

import type { Person, PersonMilestone } from "../data/people";

export interface AtAge {
  /** Their most recent milestone at or before `age`, if any. */
  last: PersonMilestone | null;
  /** Their next milestone after `age`, if any. */
  next: PersonMilestone | null;
  /** Milestones reached by `age`. */
  done: number;
  /** True if they had died before reaching `age`. */
  outlived: boolean;
}

export function atAge(p: Person, age: number): AtAge {
  const ms = [...p.milestones].sort((a, b) => a.age - b.age);
  const reached = ms.filter((m) => m.age <= age);
  return {
    last: reached[reached.length - 1] ?? null,
    next: ms.find((m) => m.age > age) ?? null,
    done: reached.length,
    outlived: age > p.lifespan,
  };
}

export function shortName(p: Person): string {
  return p.short ?? p.name.split(" ").slice(-1)[0];
}

/** What came after `age`, e.g. "Next, 15 years later at 50: Publishes On the Origin of Species." */
export function compareLine(p: Person, age: number): string {
  const a = atAge(p, age);
  if (a.outlived) return `${shortName(p)}'s whole life fit in ${p.lifespan} years.`;
  if (!a.next) return `Nothing else on this list. ${shortName(p)} lived to ${p.lifespan}.`;
  const wait = a.next.age - age;
  return `${a.done === 0 ? "First" : "Next"}, ${wait} year${wait === 1 ? "" : "s"} later at ${a.next.age}: ${a.next.text}.`;
}
