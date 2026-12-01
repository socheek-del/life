// The life clock: how far through each unit of time you are right now, from the current second
// out to the whole estimated life. Units of a year or less follow the birthday (age-years,
// age-months, age-weeks); seconds to days follow the local clock, as the rest of the app does.

import { addMonths, addYears, cellAt, completedMonths, completedYears, daysBetween, todayIso } from "./life";

export interface Ring {
  id: "second" | "minute" | "hour" | "day" | "week" | "month" | "year" | "decade" | "life";
  label: string;
  /** What the ring is a share of, e.g. "of age 35". */
  of: string;
  /** 0..1 */
  value: number;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Rings from the outside in: life first, the current second last. */
export function lifeRings(birth: string, end: string, now: Date): Ring[] {
  const today = todayIso(now);
  const msOfDay = ((now.getHours() * 60 + now.getMinutes()) * 60 + now.getSeconds()) * 1000 + now.getMilliseconds();
  const dayFrac = msOfDay / 86_400_000;
  const since = (from: string) => daysBetween(from, today) + dayFrac;
  const share = (from: string, to: string) => clamp(since(from) / daysBetween(from, to));

  const age = Math.max(0, completedYears(birth, today));
  const yearStart = addYears(birth, age);
  const yearEnd = addYears(birth, age + 1);
  const months = Math.max(0, completedMonths(birth, today));
  const week = cellAt(birth, "weeks", today);
  const yearShare = share(yearStart, yearEnd);
  const decade = Math.floor(age / 10) * 10;

  return [
    { id: "life", label: "Life", of: "of your estimated life", value: share(birth, end) },
    { id: "decade", label: "Decade", of: decade === 0 ? "of your first decade" : `of your ${decade}s`, value: clamp((age - decade + yearShare) / 10) },
    { id: "year", label: "Year", of: `of age ${age}`, value: yearShare },
    { id: "month", label: "Month", of: `of month ${(months % 12) + 1} of age ${age}`, value: share(addMonths(birth, months), addMonths(birth, months + 1)) },
    { id: "week", label: "Week", of: `of week ${week.col + 1} of age ${age}`, value: share(week.start, week.end) },
    { id: "day", label: "Day", of: "of today", value: dayFrac },
    { id: "hour", label: "Hour", of: "of this hour", value: (msOfDay % 3_600_000) / 3_600_000 },
    { id: "minute", label: "Minute", of: "of this minute", value: (msOfDay % 60_000) / 60_000 },
    { id: "second", label: "Second", of: "of this second", value: (msOfDay % 1000) / 1000 },
  ];
}
