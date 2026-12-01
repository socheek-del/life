// Grid geometry: which date range each cell covers, and where it sits on screen.
// Rows are years of age; a unit splits each year into columns (1, 12, 52 or 366).
// Dates here are day numbers (days since 1970-01-01, UTC) so drawing 30,000 cells stays cheap.

import { COLS, DAY, addDays, addMonths, addYears, parseDate, type Unit } from "./life";

export const dayNum = (iso: string) => Math.round(parseDate(iso).getTime() / DAY);

export interface GridModel {
  unit: Unit;
  rows: number;
  colsPerYear: number;
  /** Day number where each row (year of age) starts; length rows + 1. */
  yearStart: number[];
  /** Start day of (row, col); the cell ends where the next one starts. */
  start(row: number, col: number): number;
  end(row: number, col: number): number;
  /** Columns that exist in a row (a 365-day year has no 366th day). */
  colsIn(row: number): number;
}

export function gridModel(birth: string, unit: Unit, rows: number): GridModel {
  const yearStart = Array.from({ length: rows + 1 }, (_, r) => dayNum(addYears(birth, r)));
  const cols = COLS[unit];
  let monthStart: number[][] = [];
  if (unit === "months") {
    monthStart = Array.from({ length: rows }, (_, r) => {
      const ys = addYears(birth, r);
      return [...Array.from({ length: 12 }, (_, c) => dayNum(addMonths(ys, c))), yearStart[r + 1]];
    });
  }
  const start = (r: number, c: number) => {
    if (unit === "years") return yearStart[r];
    if (unit === "months") return monthStart[r][c];
    if (unit === "weeks") return yearStart[r] + c * 7;
    return yearStart[r] + c;
  };
  const end = (r: number, c: number) => {
    if (unit === "years") return yearStart[r + 1];
    if (unit === "months") return monthStart[r][c + 1];
    if (unit === "weeks") return c === 51 ? yearStart[r + 1] : yearStart[r] + c * 7 + 7;
    return yearStart[r] + c + 1;
  };
  const colsIn = (r: number) => (unit === "days" ? yearStart[r + 1] - yearStart[r] : cols);
  return { unit, rows, colsPerYear: cols, yearStart, start, end, colsIn };
}

export interface Layout {
  /** Years of age drawn side by side on one line. */
  yearsPerLine: number;
  /** Lines one year wraps onto. */
  linesPerYear: number;
  cols: number;
  lines: number;
  cell: number;
  gap: number;
  /** Extra space between year blocks on one line. */
  blockGap: number;
  labelW: number;
  width: number;
  height: number;
  dots: boolean;
}

export function layout(unit: Unit, rows: number, width: number): Layout {
  const wide = width >= 720;
  const yearsPerLine = unit === "years" ? 10 : unit === "months" ? (wide ? 3 : 2) : 1;
  const linesPerYear = unit === "days" && !wide ? 2 : 1;
  const perLine = Math.ceil(COLS[unit] / linesPerYear);
  const cols = perLine * yearsPerLine;
  const lines = Math.ceil(rows / yearsPerLine) * linesPerYear;
  const labelW = 30;
  const blockGap = yearsPerLine > 1 && unit === "months" ? 10 : 0;
  const avail = width - labelW - blockGap * (yearsPerLine - 1);
  const pitch = Math.min(unit === "years" ? 64 : 28, avail / cols);
  const dots = unit === "days";
  const gap = dots ? 0 : pitch >= 9 ? Math.max(2, pitch * 0.16) : pitch >= 5 ? 1.5 : 1;
  const cell = pitch - gap;
  // Day dots: a year per line gets squashed rows, so give each line a little air.
  const lineH = dots ? Math.max(pitch * 1.6, 3) : pitch;
  return {
    yearsPerLine,
    linesPerYear,
    cols,
    lines,
    cell,
    gap,
    blockGap,
    labelW,
    width,
    height: Math.ceil(lines * lineH),
    dots,
  };
}

export function lineHeight(l: Layout): number {
  return l.lines ? l.height / l.lines : 0;
}

/** Top-left corner of a cell, in CSS pixels. */
export function cellXY(l: Layout, perLineCols: number, row: number, col: number): [number, number] {
  const pitch = l.cell + l.gap;
  const lh = lineHeight(l);
  let line: number;
  let x: number;
  if (l.linesPerYear > 1) {
    line = row * l.linesPerYear + Math.floor(col / perLineCols);
    x = col % perLineCols;
    return [l.labelW + x * pitch, line * lh];
  }
  line = Math.floor(row / l.yearsPerLine);
  const block = row % l.yearsPerLine;
  x = block * perLineCols + col;
  return [l.labelW + x * pitch + block * l.blockGap, line * lh];
}

/** The (row, col) under a point, or null in a gap or margin. */
export function hitTest(l: Layout, perLineCols: number, px: number, py: number): [number, number] | null {
  const pitch = l.cell + l.gap;
  const lh = lineHeight(l);
  const line = Math.floor(py / lh);
  if (line < 0 || line >= l.lines || px < l.labelW) return null;
  let rx = px - l.labelW;
  if (l.linesPerYear > 1) {
    const x = Math.floor(rx / pitch);
    if (x >= perLineCols) return null;
    const row = Math.floor(line / l.linesPerYear);
    return [row, (line % l.linesPerYear) * perLineCols + x];
  }
  const blockW = perLineCols * pitch + l.blockGap;
  const block = Math.floor(rx / blockW);
  if (block >= l.yearsPerLine) return null;
  rx -= block * blockW;
  const col = Math.floor(rx / pitch);
  if (col >= perLineCols) return null;
  return [line * l.yearsPerLine + block, col];
}

export function perLine(unit: Unit, l: Layout): number {
  return Math.ceil(COLS[unit] / l.linesPerYear);
}

export function isoFromDayNum(n: number): string {
  return addDays("1970-01-01", n);
}
