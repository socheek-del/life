// Energy across a lifetime: how typical capacity changes with age, how many years are likely to be
// healthy, and where waking time goes. Population averages from published research, not a forecast
// for one person; components must say so wherever they show these numbers.

import { remainingYears, type LifeTables, type Sex } from "./life";

/** [age, share of peak] anchors; values between anchors are interpolated linearly. */
type Curve = [number, number][];

export interface Capacity {
  id: "physical" | "learning" | "knowledge";
  label: string;
  /** Short description of what the curve measures. */
  measure: string;
  peak: number;
  points: Curve;
  source: { label: string; url: string };
}

export const CAPACITIES: Capacity[] = [
  {
    id: "physical",
    label: "Physical capacity",
    measure: "aerobic fitness (VO₂max) and muscle mass",
    peak: 25,
    // VO₂max falls ~3–6% a decade in the 20s–30s and over 20% a decade after 70 (Fleg et al., 2005);
    // muscle mass falls ~3–8% a decade after 30, faster after 60 (Volpi et al., 2004).
    points: [[0, 0.3], [10, 0.65], [18, 0.93], [25, 1], [30, 0.97], [40, 0.9], [50, 0.82], [60, 0.72], [70, 0.58], [80, 0.42], [90, 0.28], [110, 0.15]],
    source: { label: "Fleg et al., Circulation 2005", url: "https://doi.org/10.1161/CIRCULATIONAHA.105.545459" },
  },
  {
    id: "learning",
    label: "Learning speed",
    measure: "processing speed, working memory and fluid reasoning",
    peak: 22,
    // Processing speed peaks around 18–20 and memory around 25–35 (Hartshorne & Germine, 2015);
    // fluid abilities decline steadily from the 20s (Salthouse, 2009).
    points: [[0, 0.35], [10, 0.75], [18, 0.97], [22, 1], [30, 0.95], [40, 0.88], [50, 0.8], [60, 0.7], [70, 0.58], [80, 0.45], [90, 0.35], [110, 0.25]],
    source: { label: "Hartshorne & Germine, Psychological Science 2015", url: "https://doi.org/10.1177/0956797614567339" },
  },
  {
    id: "knowledge",
    label: "Knowledge and judgement",
    measure: "vocabulary and accumulated knowledge",
    peak: 68,
    // Vocabulary and crystallised knowledge keep rising into the late 60s–early 70s (Hartshorne & Germine, 2015).
    points: [[0, 0.05], [10, 0.3], [20, 0.55], [30, 0.7], [40, 0.8], [50, 0.9], [60, 0.96], [68, 1], [75, 0.97], [85, 0.88], [110, 0.7]],
    source: { label: "Hartshorne & Germine, Psychological Science 2015", url: "https://doi.org/10.1177/0956797614567339" },
  },
];

export function curveAt(points: Curve, age: number): number {
  if (age <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [a1, v1] = points[i];
    if (age <= a1) {
      const [a0, v0] = points[i - 1];
      return v0 + ((age - a0) / (a1 - a0)) * (v1 - v0);
    }
  }
  return points[points.length - 1][1];
}

export function capacityAt(id: Capacity["id"], age: number): number {
  return curveAt(CAPACITIES.find((c) => c.id === id)!.points, age);
}

/** "Energy" for the background tint: the mean of physical capacity and learning speed, 0..1. */
export function energyAt(age: number): number {
  return (capacityAt("physical", age) + capacityAt("learning", age)) / 2;
}

export interface HealthyYears {
  source: string;
  /** Per country and sex: [HALE at birth, HALE at 60]. */
  countries: Record<string, Record<Sex, number[]>>;
}

/**
 * The age until which life is, on average, lived in good health. WHO reports healthy life expectancy
 * (HALE) at 60; the years lived after 60 in less than full health are life expectancy at 60 minus HALE
 * at 60. Those years come off the end of this person's lifespan, so an own-estimate lifespan shifts it too.
 */
export function healthyEndAge(tables: LifeTables, healthy: HealthyYears, country: string, sex: Sex, lifespan: number): number {
  const code = healthy.countries[country] ? country : "WLD";
  const hale60 = healthy.countries[code][sex][1];
  const le60 = remainingYears(tables, code, sex, 60);
  return Math.max(0, lifespan - Math.max(0, le60 - hale60));
}

/** Hours in an average day, by stage of life. */
export interface DayShape {
  sleep: number;
  work: number;
  upkeep: number;
  travel: number;
  free: number;
}

export const BUDGET_CATEGORIES: { id: keyof DayShape; label: string }[] = [
  { id: "sleep", label: "Sleep" },
  { id: "work", label: "Work and study" },
  { id: "upkeep", label: "Chores, care and meals" },
  { id: "travel", label: "Travel" },
  { id: "free", label: "Free time" },
];

/**
 * An average day at a given age, from the American Time Use Survey (2023): ~9 h sleep, ~4.9 h of
 * household work, care, meals and grooming, ~1.2 h travel. Work is 8 h × 5 days × 48 weeks while
 * working (≈ 5.3 h a day averaged over the year); school is 6.5 h × 180 days (≈ 3.2 h).
 */
export function dayAt(age: number, retireAge: number): DayShape {
  const sleep = age < 18 ? 9.5 : 9;
  const work = age < 5 ? 0 : age < 18 ? 3.2 : age < retireAge ? 5.3 : 0;
  const upkeep = age < 18 ? 3.5 : age < retireAge ? 4.9 : 5.6;
  const travel = age < retireAge ? 1.2 : 0.9;
  return { sleep, work, upkeep, travel, free: 24 - sleep - work - upkeep - travel };
}

export interface Budget {
  /** Years ahead in each category. */
  years: DayShape;
  total: number;
  /** Free-time years before the healthy horizon. */
  freeHealthy: number;
}

/** Remaining years split by how an average day is spent, integrated month by month from `age` to `endAge`. */
export function timeBudget(age: number, endAge: number, healthyEnd: number, retireAge = 65): Budget {
  const years: DayShape = { sleep: 0, work: 0, upkeep: 0, travel: 0, free: 0 };
  let freeHealthy = 0;
  const step = 1 / 12;
  for (let a = age; a < endAge; a += step) {
    const dt = Math.min(step, endAge - a);
    const d = dayAt(a, retireAge);
    for (const k of Object.keys(years) as (keyof DayShape)[]) years[k] += (d[k] / 24) * dt;
    if (a < healthyEnd) freeHealthy += (d.free / 24) * Math.min(dt, healthyEnd - a);
  }
  return { years, total: Math.max(0, endAge - age), freeHealthy };
}

export interface Window {
  id: string;
  title: string;
  /** Years of effort before the skill or goal starts paying off. */
  lead: number;
  /** Best ages to start; `to` null means there is no upper bound. */
  from: number;
  to: number | null;
  why: string;
  source: { label: string; url: string };
}

export const WINDOWS: Window[] = [
  {
    id: "language",
    title: "Learn a new language well",
    lead: 2,
    from: 0,
    to: 17,
    why: "Grammar learning stays strong until about 17, then slowly declines; native-like fluency is rare when starting after 10. Adults still reach high proficiency, it just takes more hours.",
    source: { label: "Hartshorne, Tenenbaum & Pinker, Cognition 2018", url: "https://doi.org/10.1016/j.cognition.2018.04.007" },
  },
  {
    id: "medicine",
    title: "Become a doctor",
    lead: 9,
    from: 18,
    to: 30,
    why: "The average medical student starts at 24; school plus residency takes 7–11 years before practising on your own.",
    source: { label: "AAMC matriculant data", url: "https://www.aamc.org/data-reports/students-residents/report/facts" },
  },
  {
    id: "endurance",
    title: "Reach your physical peak",
    lead: 1,
    from: 18,
    to: 35,
    why: "Endurance and strength peak in the mid-20s to early 30s. Training at any age still pays off: even people in their 90s gain strength.",
    source: { label: "Fiatarone et al., JAMA 1990", url: "https://doi.org/10.1001/jama.1990.03440220053029" },
  },
  {
    id: "company",
    title: "Start a company",
    lead: 3,
    from: 35,
    to: 55,
    why: "The average founder of the fastest-growing US start-ups is 45. Experience, networks and judgement outweigh youth here.",
    source: { label: "Azoulay et al., AER: Insights 2020", url: "https://doi.org/10.1257/aeri.20180582" },
  },
  {
    id: "mentor",
    title: "Teach, write or mentor",
    lead: 0,
    from: 45,
    to: null,
    why: "Vocabulary and accumulated knowledge keep growing into the late 60s. This window opens later and stays open.",
    source: { label: "Hartshorne & Germine, Psychological Science 2015", url: "https://doi.org/10.1177/0956797614567339" },
  },
];

export type WindowStatus = "ahead" | "open" | "narrowing" | "harder";

export function windowStatus(w: Window, age: number): WindowStatus {
  if (age < w.from) return "ahead";
  if (w.to === null || age <= w.to) return "open";
  return age <= w.to + 15 ? "narrowing" : "harder";
}

/** Years you could use a skill started today before the healthy horizon (never negative). */
export function usefulYears(w: Window, age: number, healthyEnd: number): number {
  return Math.max(0, healthyEnd - Math.max(age, w.from) - w.lead);
}

/** Today's place in a life compressed into one 24-hour day, as minutes since midnight. */
export function lifeDayMinutes(progress: number): number {
  return Math.round(Math.min(1, Math.max(0, progress)) * 24 * 60);
}
