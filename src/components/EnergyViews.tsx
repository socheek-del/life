import { useEffect, useRef, useState } from "react";
import {
  BUDGET_CATEGORIES,
  CAPACITIES,
  WINDOWS,
  capacityAt,
  energyAt,
  lifeDayMinutes,
  timeBudget,
  usefulYears,
  windowStatus,
  type WindowStatus,
} from "../lib/energy";
import { exactAge, type LifeStats } from "../lib/life";

const nf = new Intl.NumberFormat();
const one = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** A CSS background that fades the energy colour across ages `from`..`to`, left to right. */
export function energyGradient(from: number, to: number, strength = 45, base = "var(--cell-ahead)"): string {
  const stops = Array.from({ length: 11 }, (_, i) => {
    const age = from + ((to - from) * i) / 10;
    return `color-mix(in srgb, var(--energy) ${Math.round(energyAt(age) ** 2 * strength)}%, ${base}) ${i * 10}%`;
  });
  return `linear-gradient(to right, ${stops.join(", ")})`;
}

export function energyTint(age: number, strength = 45, base = "var(--cell-ahead)"): string {
  return `color-mix(in srgb, var(--energy) ${Math.round(energyAt(age) ** 2 * strength)}%, ${base})`;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

const SERIES: Record<string, string> = { physical: "var(--energy)", learning: "var(--series-2)", knowledge: "var(--series-3)" };

const STATUS: Record<WindowStatus, string> = { ahead: "Opens later", open: "Open now", narrowing: "Narrowing", harder: "Harder, still possible" };

interface EnergyProps {
  stats: LifeStats;
  healthyEnd: number;
}

export function EnergyView({ stats, healthyEnd }: EnergyProps) {
  const age = exactAge(stats.birth, stats.today);
  const maxAge = Math.min(110, Math.ceil(Math.max(stats.lifespan, age + 1, 80) / 10) * 10);
  const healthyLeft = Math.max(0, healthyEnd - age);
  return (
    <>
      <p className="view-intro">Time is not the only budget. Energy for learning and physical effort changes with age, so some plans fit better now than later.</p>
      <div className="energy-readout">
        {CAPACITIES.map((c) => {
          const now = capacityAt(c.id, age);
          return (
            <div key={c.id}>
              <span className="caps">
                <i className="sw round" style={{ background: SERIES[c.id] }} />
                {c.label}
              </span>
              <strong>{pct(now)}</strong>
              <small>{age < c.peak - 1 ? `of peak · still rising to about ${c.peak}` : `of peak · typically peaks about ${c.peak}`}</small>
            </div>
          );
        })}
        <div>
          <span className="caps">
            <i className="sw round healthy" />
            Healthy years ahead
          </span>
          <strong>≈ {nf.format(Math.round(healthyLeft))}</strong>
          <small>{healthyLeft > 0 ? `in good health until about ${Math.round(healthyEnd)}, on average` : "past the average healthy span"}</small>
        </div>
      </div>
      <CapacityChart age={age} maxAge={maxAge} healthyEnd={healthyEnd} lifespan={stats.lifespan} />
      <h3 className="sub-head">Windows: what fits better sooner, and what can wait</h3>
      <div className="windows">
        {WINDOWS.map((w) => {
          const status = windowStatus(w, age);
          const useful = usefulYears(w, age, healthyEnd);
          const start = Math.max(age, w.from);
          const toEnd = w.to ?? maxAge;
          return (
            <article key={w.id} className={`window ${status}`}>
              <div className="window-top">
                <h4>{w.title}</h4>
                <span className="pill">{STATUS[status]}</span>
              </div>
              <div className="window-track" aria-hidden="true">
                <span className="window-band" style={{ left: `${(w.from / maxAge) * 100}%`, width: `${((Math.min(toEnd, maxAge) - w.from) / maxAge) * 100}%` }} />
                <i className="window-healthy" style={{ left: `${Math.min(100, (healthyEnd / maxAge) * 100)}%` }} />
                <i className="window-you" style={{ left: `${Math.min(100, (age / maxAge) * 100)}%` }} />
              </div>
              <div className="window-scale" aria-hidden="true">
                <span>0</span>
                <span>Best start {w.to === null ? `${w.from}+` : `${w.from}–${w.to}`}</span>
                <span>{maxAge}</span>
              </div>
              <p className="window-math">
                {status === "ahead" ? `From ${w.from}, ` : "Starting now, "}
                {w.lead > 0 ? `you'd be there by about ${Math.round(start + w.lead)}, ` : ""}
                leaving <strong>≈ {nf.format(Math.round(useful))} healthy years</strong> to use it.
              </p>
              <p className="muted small">
                {w.why}{" "}
                <a href={w.source.url} target="_blank" rel="noreferrer">
                  {w.source.label}
                </a>
              </p>
            </article>
          );
        })}
      </div>
      <p className="grid-foot">
        Curves are population averages relative to each curve's own peak, built from{" "}
        {CAPACITIES.map((c, i) => (
          <span key={c.id}>
            {i ? ", " : ""}
            <a href={c.source.url} target="_blank" rel="noreferrer">
              {c.source.label}
            </a>
          </span>
        ))}
        . Healthy years use WHO healthy life expectancy (HALE) at 60 for your country. People vary widely: exercise, sleep and health move your own curve far more than
        the average suggests.
      </p>
    </>
  );
}

function CapacityChart({ age, maxAge, healthyEnd, lifespan }: { age: number; maxAge: number; healthyEnd: number; lifespan: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const H = 230;
  const pad = { l: 34, r: 10, t: 14, b: 26 };
  const w = Math.max(0, width - pad.l - pad.r);
  const h = H - pad.t - pad.b;
  const x = (a: number) => pad.l + (Math.min(a, maxAge) / maxAge) * w;
  const y = (v: number) => pad.t + (1 - v) * h;
  const path = (id: (typeof CAPACITIES)[number]["id"], from: number, to: number) => {
    const ages = [from];
    for (let a = Math.floor(from) + 1; a < to; a++) ages.push(a);
    ages.push(to);
    return `M${ages.map((a) => `${x(a).toFixed(1)},${y(capacityAt(id, a)).toFixed(1)}`).join("L")}`;
  };
  const end = Math.min(maxAge, lifespan);
  const now = Math.min(age, end);
  const ticks = Array.from({ length: maxAge / 10 + 1 }, (_, i) => i * 10);
  const youRight = x(now) > pad.l + w * 0.75;
  return (
    <div className="capacity-chart" ref={ref}>
      {width > 0 && (
        <svg width={width} height={H} role="img" aria-label={`Typical capacity by age with you at ${Math.floor(age)}`}>
          <defs>
            <linearGradient id="phys-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--energy)" stopOpacity="0.28" />
              <stop offset="1" stopColor="var(--energy)" stopOpacity="0" />
            </linearGradient>
            <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="var(--line)" strokeWidth="2" />
            </pattern>
          </defs>
          {[0.25, 0.5, 0.75, 1].map((v) => (
            <g key={v}>
              <line className="chart-grid" x1={pad.l} x2={pad.l + w} y1={y(v)} y2={y(v)} />
              <text className="chart-tick" x={pad.l - 6} y={y(v) + 3} textAnchor="end">
                {v * 100}%
              </text>
            </g>
          ))}
          {healthyEnd < end && (
            <g>
              <rect x={x(healthyEnd)} y={pad.t} width={x(end) - x(healthyEnd)} height={h} fill="url(#hatch)" />
              <text className="chart-tick" x={x(healthyEnd) + 4} y={pad.t + 10}>
                {x(end) - x(healthyEnd) > 70 ? "less healthy years" : ""}
              </text>
            </g>
          )}
          {end < maxAge && <rect x={x(end)} y={pad.t} width={x(maxAge) - x(end)} height={h} className="chart-beyond" />}
          <path d={`${path("physical", 0, end)}L${x(end)},${y(0)}L${x(0)},${y(0)}Z`} fill="url(#phys-fill)" />
          {CAPACITIES.map((c) => (
            <g key={c.id} stroke={SERIES[c.id]} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d={path(c.id, 0, now)} />
              {now < end && <path d={path(c.id, now, end)} strokeDasharray="3 4" />}
            </g>
          ))}
          <line className="chart-now" x1={x(now)} x2={x(now)} y1={pad.t - 4} y2={pad.t + h} />
          {CAPACITIES.map((c) => (
            <circle key={c.id} cx={x(now)} cy={y(capacityAt(c.id, now))} r="4" fill={SERIES[c.id]} stroke="var(--surface)" strokeWidth="2" />
          ))}
          <text className="chart-you" x={x(now) + (youRight ? -6 : 6)} y={pad.t + h - 6} textAnchor={youRight ? "end" : "start"}>
            You · {Math.floor(age)}
          </text>
          {ticks.map((t) => (
            <text key={t} className="chart-tick" x={x(t)} y={H - 8} textAnchor="middle">
              {t}
            </text>
          ))}
        </svg>
      )}
      <div className="legend chart-legend">
        {CAPACITIES.map((c) => (
          <span key={c.id}>
            <i className="sw round" style={{ background: SERIES[c.id] }} />
            {c.label}
          </span>
        ))}
        <span>
          <i className="sw hatch" />
          After the healthy horizon
        </span>
        <span>
          <i className="sw dash" />
          Ahead (average)
        </span>
      </div>
    </div>
  );
}

const clock = (minutes: number) => {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

const monthDay = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", timeZone: "UTC" });

export function LifeDay({ stats, healthyEnd, energy }: EnergyProps & { energy: boolean }) {
  const mins = lifeDayMinutes(stats.progress);
  const healthyMins = lifeDayMinutes(healthyEnd / stats.lifespan);
  const yearDate = monthDay.format(new Date(Date.UTC(2025, 0, 1) + Math.min(364, Math.floor(stats.progress * 365)) * 86_400_000));
  const daysPerMinute = (stats.lifespan * 365.2425) / 1440;
  const marks = [
    [0, "midnight"],
    [6, "6 am"],
    [12, "noon"],
    [18, "6 pm"],
    [24, "midnight"],
  ] as const;
  return (
    <>
      <p className="view-intro">Your whole estimated life, squeezed into a single day. Big spans of time are easier to feel at a scale we live every day.</p>
      <div className="lifeday-hero">
        <div>
          <span className="caps">If your life were one day, it is now</span>
          <strong>{stats.overtime ? "past midnight" : clock(mins)}</strong>
        </div>
        <div>
          <span className="caps">If it were one year, today is</span>
          <strong className="lifeday-alt">{stats.overtime ? "a new year" : yearDate}</strong>
        </div>
      </div>
      <div className="lifeday-bar" style={energy ? { background: energyGradient(0, stats.lifespan, 55) } : undefined}>
        <span className="lifeday-lived" style={{ width: `${(mins / 1440) * 100}%` }} />
        {healthyMins < 1440 && <i className="lifeday-healthy" style={{ left: `${(healthyMins / 1440) * 100}%` }} title="Healthy horizon" />}
        <i className="lifeday-now" style={{ left: `${(mins / 1440) * 100}%` }} />
      </div>
      <div className="lifeday-scale" aria-hidden="true">
        {marks.map(([h, label], i) => (
          <span key={i} style={{ left: `${(h / 24) * 100}%` }}>
            {label}
            <small>age {Math.round((stats.lifespan * h) / 24)}</small>
          </span>
        ))}
      </div>
      <div className="ahead-grid lifeday-facts">
        <article className="ahead-card">
          <span className="caps">Each hour</span>
          <strong>≈ {one.format(stats.lifespan / 24)}</strong>
          <h3>years of your life</h3>
        </article>
        <article className="ahead-card">
          <span className="caps">Each minute</span>
          <strong>≈ {nf.format(Math.round(daysPerMinute))}</strong>
          <h3>days, about {Math.round(daysPerMinute / 7)} weeks</h3>
        </article>
        <article className="ahead-card">
          <span className="caps">Healthy evening ends</span>
          <strong>{healthyMins < 1440 ? clock(healthyMins) : "—"}</strong>
          <h3>the average healthy horizon, age {Math.round(healthyEnd)}</h3>
        </article>
      </div>
      <p className="grid-foot">
        Midnight to midnight is birth to your estimated lifespan of {Math.round(stats.lifespan)}. The compression trick comes from Carl Sagan's Cosmic Calendar. The lifespan is
        an average, not a forecast.
      </p>
    </>
  );
}

const BUDGET_COLORS: Record<string, string> = {
  sleep: "var(--series-2)",
  work: "var(--cell-lived)",
  upkeep: "var(--subtle)",
  travel: "var(--series-3)",
  free: "var(--energy)",
};

export function Budget({ stats, healthyEnd }: EnergyProps) {
  const [retire, setRetire] = useState("65");
  const retireAge = Math.min(100, Math.max(18, Number(retire) || 65));
  const age = exactAge(stats.birth, stats.today);
  const b = timeBudget(age, stats.lifespan, healthyEnd, retireAge);
  if (b.total <= 0)
    return <p className="view-intro">You have passed the estimate, so there is no remaining time to split. Every day from here is extra.</p>;
  return (
    <>
      <p className="view-intro">Years ahead are not all yours. Here is where an average day goes, applied to the time you have left.</p>
      <div className="budget-hero">
        <div>
          <span className="caps">Free, waking time ahead</span>
          <strong>≈ {one.format(b.years.free)} years</strong>
          <small>of {one.format(b.total)} years left</small>
        </div>
        <div>
          <span className="caps">Of that, in good health</span>
          <strong>≈ {one.format(b.freeHealthy)} years</strong>
          <small>{nf.format(Math.round(b.freeHealthy * 365.2425 * 24))} hours to choose how to spend</small>
        </div>
      </div>
      <div className="budget-bar" role="img" aria-label={BUDGET_CATEGORIES.map((c) => `${c.label} ${one.format(b.years[c.id])} years`).join(", ")}>
        {BUDGET_CATEGORIES.map((c) => (
          <span key={c.id} style={{ width: `${(b.years[c.id] / b.total) * 100}%`, background: BUDGET_COLORS[c.id] }} />
        ))}
      </div>
      <ul className="budget-list">
        {BUDGET_CATEGORIES.map((c) => (
          <li key={c.id}>
            <span>
              <i className="sw round" style={{ background: BUDGET_COLORS[c.id] }} />
              {c.label}
            </span>
            <span className="num">{one.format(b.years[c.id])} y</span>
            <span className="num muted">{pct(b.years[c.id] / b.total)}</span>
          </li>
        ))}
      </ul>
      <label className="occasion-input">
        Assuming you stop paid work at
        <input type="number" min="18" max="100" step="1" value={retire} onChange={(e) => setRetire(e.target.value)} onBlur={() => setRetire(String(retireAge))} aria-label="Retirement age" />
      </label>
      <p className="grid-foot">
        An average day from the{" "}
        <a href="https://www.bls.gov/tus/" target="_blank" rel="noreferrer">
          American Time Use Survey
        </a>{" "}
        (2023): about 9 hours of sleep, 5 of chores, care, meals and grooming, and 1 of travel; full-time work averages 5.3 hours a day across the year. Good health uses
        WHO healthy life expectancy. Your own days may differ a lot, and that is the point: the free share is the part you can grow.
      </p>
    </>
  );
}
