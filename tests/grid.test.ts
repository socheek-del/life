import { describe, expect, it } from "vitest";
import { cellXY, dayNum, gridModel, hitTest, layout, perLine } from "../src/lib/grid";
import { cellByKey, type Unit } from "../src/lib/life";

describe("grid model", () => {
  const birth = "1990-06-01";

  it("matches cellByKey date ranges", () => {
    const m = gridModel(birth, "weeks", 90);
    const c = cellByKey(birth, "weeks", "3-51");
    expect(m.start(3, 51)).toBe(dayNum(c.start));
    expect(m.end(3, 51)).toBe(dayNum(c.end));
    const mm = gridModel(birth, "months", 90);
    expect(mm.end(10, 11)).toBe(mm.yearStart[11]);
  });

  it("days view knows leap years", () => {
    const m = gridModel("2000-01-01", "days", 2);
    expect(m.colsIn(0)).toBe(366);
    expect(m.colsIn(1)).toBe(365);
  });

  for (const unit of ["days", "weeks", "months", "years"] as Unit[]) {
    for (const width of [343, 1000]) {
      it(`hit-tests back to the same cell (${unit}, ${width}px)`, () => {
        const l = layout(unit, 85, width);
        const pl = perLine(unit, l);
        for (const [row, col] of [
          [0, 0],
          [41, Math.min(11, pl - 1)],
          [84, unit === "years" ? 0 : unit === "months" ? 11 : unit === "weeks" ? 51 : 300],
        ]) {
          const [x, y] = cellXY(l, pl, row, col);
          expect(hitTest(l, pl, x + l.cell / 2, y + l.height / l.lines / 2)).toEqual([row, col]);
        }
        expect(cellXY(l, pl, 84, 0)[1]).toBeLessThan(l.height);
      });
    }
  }
});
