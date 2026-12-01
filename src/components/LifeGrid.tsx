import { useEffect, useMemo, useRef, useState } from "react";
import { cellXY, dayNum, gridModel, hitTest, isoFromDayNum, layout, lineHeight, perLine } from "../lib/grid";
import { energyAt } from "../lib/energy";
import { gridRows, type Unit } from "../lib/life";
import type { LifeEvent } from "../lib/store";

export interface HoverCell {
  row: number;
  col: number;
  key: string;
  start: string;
  /** Inclusive last day. */
  last: string;
  x: number;
  y: number;
}

interface Props {
  birth: string;
  end: string;
  today: string;
  unit: Unit;
  events: LifeEvent[];
  noteKeys?: Set<string>;
  selected?: string | null;
  theme: string;
  onSelect?: (c: HoverCell) => void;
  label: string;
  /** Tint each year of age by typical energy (see lib/energy). */
  energy?: boolean;
}

function css(el: Element, name: string) {
  return getComputedStyle(el).getPropertyValue(name).trim();
}

export function LifeGrid({ birth, end, today, unit, events, noteKeys, selected, theme, onSelect, label, energy }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<HoverCell | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rows = Math.max(gridRows(birth, end), gridRows(birth, today));
  const model = useMemo(() => gridModel(birth, unit, rows), [birth, unit, rows]);
  const lay = useMemo(() => (width ? layout(unit, rows, width) : null), [unit, rows, width]);
  const plc = lay ? perLine(unit, lay) : 0;

  const spans = useMemo(
    () =>
      events.map((e) => ({
        ...e,
        s: dayNum(e.start),
        e: e.kind === "milestone" ? dayNum(e.start) + 1 : e.end ? dayNum(e.end) : dayNum(today) + 1,
      })),
    [events, today],
  );

  useEffect(() => {
    const c = canvas.current;
    if (!c || !lay) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(lay.width * dpr);
    c.height = Math.round(lay.height * dpr);
    c.style.width = `${lay.width}px`;
    c.style.height = `${lay.height}px`;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, lay.width, lay.height);

    const lived = css(c, "--cell-lived");
    const ahead = css(c, "--cell-ahead");
    const now = css(c, "--accent");
    const bonus = css(c, "--cell-bonus");
    const muted = css(c, "--subtle");
    const surface = css(c, "--surface");
    const energyColor = css(c, "--energy");
    const t = dayNum(today);
    const endN = dayNum(end);
    const lh = lineHeight(lay);
    const size = lay.cell;
    const r = lay.dots ? 0 : Math.min(3, size * 0.22);
    const chapters = spans.filter((s) => s.kind === "chapter");
    const milestones = spans.filter((s) => s.kind === "milestone");

    // Age labels in the margin.
    ctx.fillStyle = muted;
    ctx.font = `500 ${Math.max(9, Math.min(11, lh * 0.9))}px Inter, system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    const every = unit === "years" ? 1 : unit === "months" ? 1 : 5;
    for (let row = 0; row < rows; row++) {
      const [, y] = cellXY(lay, plc, row, 0);
      const firstInLine = lay.linesPerYear > 1 || row % lay.yearsPerLine === 0;
      if (firstInLine && row % (every * lay.yearsPerLine) === 0) ctx.fillText(String(row), 0, y + lh / 2);
    }

    const pitch = lay.cell + lay.gap;
    for (let row = 0; row < rows; row++) {
      const n = model.colsIn(row);
      // A soft wash behind the year that shows through the gaps, strongest in the high-energy years.
      const vigour = energy ? energyAt(row + 0.5) : 0;
      for (let col = 0; col < n; col++) {
        const s = model.start(row, col);
        if (s >= endN && s > t) continue;
        const e = model.end(row, col);
        const [x, y] = cellXY(lay, plc, row, col);
        if (energy) {
          ctx.globalAlpha = 0.04 + 0.2 * vigour ** 2;
          ctx.fillStyle = energyColor;
          ctx.fillRect(x - lay.gap / 2, y, pitch, lh);
        }
        const isNow = s <= t && t < e;
        const isLived = e <= t;
        let fill = isLived ? (s >= endN ? bonus : lived) : ahead;
        let alpha = 1;
        const ch = chapters.find((c) => c.s < e && s < c.e);
        if (ch) {
          fill = ch.color;
          alpha = isLived || isNow ? 1 : 0.4;
        }
        if (isNow) fill = now;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fill;
        if (lay.dots) {
          ctx.beginPath();
          const rad = Math.max(0.7, Math.min(lay.cell, lh) * 0.42);
          ctx.arc(x + lay.cell / 2 + 0.5, y + lh / 2, isNow ? Math.max(3.5, rad * 3) : rad, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.roundRect(x, y + (lh - size) / 2, size, size, r);
          ctx.fill();
        }
        // Ahead of today, the energy colour mixes into the cell itself so the fade is easy to read.
        if (energy && !isLived && !isNow && !ch) {
          ctx.globalAlpha = 0.55 * vigour ** 2;
          ctx.fillStyle = energyColor;
          if (lay.dots) {
            ctx.beginPath();
            ctx.arc(x + lay.cell / 2 + 0.5, y + lh / 2, Math.max(0.7, Math.min(lay.cell, lh) * 0.42), 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.roundRect(x, y + (lh - size) / 2, size, size, r);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        if (!lay.dots && size >= 5) {
          const key = unit === "years" ? `${row}` : `${row}-${col}`;
          const cy = y + (lh - size) / 2;
          if (milestones.some((m) => m.s >= s && m.s < e)) {
            ctx.fillStyle = surface;
            ctx.beginPath();
            const d = Math.max(1.5, size * 0.2);
            ctx.moveTo(x + size / 2, cy + size / 2 - d);
            ctx.lineTo(x + size / 2 + d, cy + size / 2);
            ctx.lineTo(x + size / 2, cy + size / 2 + d);
            ctx.lineTo(x + size / 2 - d, cy + size / 2);
            ctx.fill();
          } else if (unit === "weeks" && noteKeys?.has(key)) {
            ctx.fillStyle = surface;
            ctx.beginPath();
            ctx.arc(x + size / 2, cy + size / 2, Math.max(1, size * 0.13), 0, Math.PI * 2);
            ctx.fill();
          }
          if (isNow || key === selected) {
            ctx.strokeStyle = now;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(x - 2, cy - 2, size + 4, size + 4, r + 2);
            ctx.stroke();
          }
        }
      }
    }
  }, [lay, model, plc, rows, spans, today, end, unit, noteKeys, selected, theme, energy]);

  const pick = (e: React.PointerEvent<HTMLCanvasElement>): HoverCell | null => {
    if (!lay) return null;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const hit = hitTest(lay, plc, px, py);
    if (!hit) return null;
    const [row, col] = hit;
    if (row >= rows || col >= model.colsIn(row)) return null;
    const s = model.start(row, col);
    if (s >= dayNum(end) && s > dayNum(today)) return null;
    return {
      row,
      col,
      key: unit === "years" ? `${row}` : `${row}-${col}`,
      start: isoFromDayNum(s),
      last: isoFromDayNum(model.end(row, col) - 1),
      x: px,
      y: py,
    };
  };

  return (
    <div className="grid-wrap" ref={wrap}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        className={onSelect ? "clickable" : undefined}
        onPointerMove={(e) => setHover(pick(e))}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => {
          const c = pick(e as unknown as React.PointerEvent<HTMLCanvasElement>);
          if (c && onSelect) onSelect(c);
        }}
      />
      {hover && lay && <GridTip cell={hover} unit={unit} events={events} hasNote={!!noteKeys?.has(hover.key)} width={lay.width} />}
    </div>
  );
}

const fmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const fmtDate = (iso: string) => fmt.format(new Date(`${iso}T00:00:00Z`));

function GridTip({ cell, unit, events, hasNote, width }: { cell: HoverCell; unit: Unit; events: LifeEvent[]; hasNote: boolean; width: number }) {
  const inCell = events.filter((e) =>
    e.kind === "milestone" ? e.start >= cell.start && e.start <= cell.last : e.start <= cell.last && (!e.end || e.end > cell.start),
  );
  const head =
    unit === "years"
      ? `Age ${cell.row}`
      : unit === "months"
        ? `Age ${cell.row} · month ${cell.col + 1}`
        : unit === "weeks"
          ? `Age ${cell.row} · week ${cell.col + 1}`
          : `Age ${cell.row} · day ${cell.col + 1}`;
  const right = cell.x > width * 0.6;
  return (
    <div className="tip" style={{ left: right ? undefined : cell.x + 14, right: right ? width - cell.x + 14 : undefined, top: cell.y + 14 }}>
      <div className="tip-head">{head}</div>
      <div className="tip-date">{cell.start === cell.last ? fmtDate(cell.start) : `${fmtDate(cell.start)} – ${fmtDate(cell.last)}`}</div>
      {inCell.map((e) => (
        <div key={e.id} className="tip-row">
          <span className={e.kind === "milestone" ? "dot diamond" : "dot"} style={{ background: e.color }} />
          {e.title}
        </div>
      ))}
      {hasNote && <div className="tip-row muted">Has a note</div>}
    </div>
  );
}
