// Every lifespan calculation lives here. Dates are calendar dates ("YYYY-MM-DD") handled in UTC,
// so a day is always 86,400,000 ms and nothing shifts with the viewer's time zone.

export type Sex = "f" | "m" | "x";
export type Unit = "days" | "weeks" | "months" | "years";

export interface LifeTables {
  source: string;
  year: number;
  ages: number[];
  countries: Record<string, { name: string } & Record<Sex, number[]>>;
}

export interface Profile {
  name: string;
  birthDate: string;
  country: string;
  sex: Sex;
  /** Overrides the life-table estimate when set. */
  targetAge: number | null;
}

export const DAY = 86_400_000;
export const UNITS: Unit[] = ["days", "weeks", "months", "years"];

export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function todayIso(now = new Date()): string {
  return isoDate(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

export function isValidIso(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return isoDate(parseDate(s)) === s;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / DAY);
}

export function addDays(s: string, n: number): string {
  return isoDate(new Date(parseDate(s).getTime() + n * DAY));
}

/** Same month and day `years` later; 29 February falls back to 28 February in common years. */
export function addYears(s: string, years: number): string {
  const d = parseDate(s);
  const y = d.getUTCFullYear() + years;
  const m = d.getUTCMonth();
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return isoDate(new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), lastDay))));
}

export function addMonths(s: string, months: number): string {
  const d = parseDate(s);
  const total = d.getUTCMonth() + months;
  const y = d.getUTCFullYear() + Math.floor(total / 12);
  const m = ((total % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return isoDate(new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), lastDay))));
}

/** Completed whole years between birth and date. */
export function completedYears(birth: string, date: string): number {
  const b = parseDate(birth);
  const d = parseDate(date);
  let y = d.getUTCFullYear() - b.getUTCFullYear();
  if (addYears(birth, y) > date) y -= 1;
  return y;
}

/** Completed whole months between birth and date. */
export function completedMonths(birth: string, date: string): number {
  const b = parseDate(birth);
  const d = parseDate(date);
  let m = (d.getUTCFullYear() - b.getUTCFullYear()) * 12 + d.getUTCMonth() - b.getUTCMonth();
  if (addMonths(birth, m) > date) m -= 1;
  return m;
}

/** Exact age in years, with the fraction measured inside the current birthday year. */
export function exactAge(birth: string, date: string): number {
  const y = completedYears(birth, date);
  const from = addYears(birth, y);
  const to = addYears(birth, y + 1);
  return y + daysBetween(from, date) / daysBetween(from, to);
}

/**
 * Remaining life expectancy at `age`, interpolated linearly between the life table's age points.
 * Past the last point (85+) the table has one value; it shrinks by a third of a year per year, never below one year.
 */
export function remainingYears(tables: LifeTables, country: string, sex: Sex, age: number): number {
  const row = (tables.countries[country] ?? tables.countries.WLD)[sex];
  const ages = tables.ages;
  const last = ages.length - 1;
  if (age >= ages[last]) return Math.max(1, row[last] - (age - ages[last]) / 3);
  let i = 0;
  while (ages[i + 1] <= age) i++;
  const t = (age - ages[i]) / (ages[i + 1] - ages[i]);
  return row[i] + t * (row[i + 1] - row[i]);
}

/** The expected last day: the owner's target age if set, otherwise today plus the life-table remaining years. */
export function expectedEnd(tables: LifeTables, p: Profile, today: string): string {
  if (p.targetAge) return addYears(p.birthDate, p.targetAge);
  const age = Math.max(0, exactAge(p.birthDate, today));
  return addDays(today, Math.round(remainingYears(tables, p.country, p.sex, age) * 365.2425));
}

export interface LifeStats {
  birth: string;
  end: string;
  today: string;
  /** Expected age at death, in years (fractional). */
  lifespan: number;
  lived: Record<Unit, number>;
  left: Record<Unit, number>;
  total: Record<Unit, number>;
  /** Share of the expected life already lived, 0..1. */
  progress: number;
  /** True once today is past the expected end ("bonus time"). */
  overtime: boolean;
}

function counts(birth: string, date: string): Record<Unit, number> {
  const days = Math.max(0, daysBetween(birth, date));
  return {
    days,
    weeks: Math.floor(days / 7),
    months: Math.max(0, completedMonths(birth, date)),
    years: Math.max(0, completedYears(birth, date)),
  };
}

export function lifeStats(birth: string, end: string, today: string): LifeStats {
  const clampedToday = today < birth ? birth : today;
  const lived = counts(birth, clampedToday);
  const total = counts(birth, end);
  const left = {
    days: Math.max(0, daysBetween(clampedToday, end)),
    weeks: Math.max(0, total.weeks - lived.weeks),
    months: Math.max(0, total.months - lived.months),
    years: Math.max(0, total.years - lived.years),
  };
  const span = daysBetween(birth, end);
  return {
    birth,
    end,
    today: clampedToday,
    lifespan: exactAge(birth, end),
    lived,
    left,
    total,
    progress: span > 0 ? Math.min(1, lived.days / span) : 1,
    overtime: clampedToday > end,
  };
}

/** A cell of the life grid: rows are years of age, columns split each year into the unit. */
export interface Cell {
  /** Stable key, also the id for weekly notes: "y" (years), "y-m" (months), "y-w" (weeks), "y-d" (days). */
  key: string;
  row: number;
  col: number;
  start: string;
  /** Exclusive. */
  end: string;
}

export const COLS: Record<Unit, number> = { years: 1, months: 12, weeks: 52, days: 366 };

/** The cell of `unit` that contains `date`. Week 52 of a year absorbs its last one or two days. */
export function cellAt(birth: string, unit: Unit, date: string): Cell {
  const row = Math.max(0, completedYears(birth, date));
  const yStart = addYears(birth, row);
  const yEnd = addYears(birth, row + 1);
  return cellIn(birth, unit, row, colIn(unit, yStart, date, yEnd), yStart, yEnd);
}

function colIn(unit: Unit, yStart: string, date: string, yEnd: string): number {
  const d = daysBetween(yStart, date);
  if (unit === "years") return 0;
  if (unit === "days") return Math.min(d, daysBetween(yStart, yEnd) - 1);
  if (unit === "weeks") return Math.min(51, Math.floor(d / 7));
  return Math.min(11, completedMonths(yStart, date));
}

function cellIn(birth: string, unit: Unit, row: number, col: number, yStart = addYears(birth, row), yEnd = addYears(birth, row + 1)): Cell {
  let start = yStart;
  let end = yEnd;
  if (unit === "days") {
    start = addDays(yStart, col);
    end = addDays(start, 1);
  } else if (unit === "weeks") {
    start = addDays(yStart, col * 7);
    end = col === 51 ? yEnd : addDays(start, 7);
  } else if (unit === "months") {
    start = addMonths(yStart, col);
    end = col === 11 ? yEnd : addMonths(yStart, col + 1);
  }
  const key = unit === "years" ? `${row}` : `${row}-${col}`;
  return { key, row, col, start, end };
}

export function cellByKey(birth: string, unit: Unit, key: string): Cell {
  const [row, col = 0] = key.split("-").map(Number);
  return cellIn(birth, unit, row, col);
}

/** Number of grid rows needed to reach `end` (always at least one past the current year). */
export function gridRows(birth: string, end: string): number {
  return completedYears(birth, end) + 1;
}

export function daysUntil(today: string, date: string): number {
  return daysBetween(today, date);
}

/** Moments in a life that are worth a label in the grid's margin. */
export function decadeLabels(rows: number): number[] {
  return Array.from({ length: Math.floor((rows - 1) / 10) + 1 }, (_, i) => i * 10);
}

/** Position of a calendar date on a bounded span, expressed as a percentage. */
export function spanPercent(start: string, end: string, date: string): number {
  const span = daysBetween(start, end);
  return span > 0 ? Math.max(0, Math.min(100, daysBetween(start, date) / span * 100)) : 0;
}

/** Approximate occasions over an estimated number of remaining days at a constant annual rate. */
export function estimatedOccasions(days: number, perYear: number): number {
  return Math.round(Math.max(0, days) / 365.2425 * Math.max(0, perYear));
}
