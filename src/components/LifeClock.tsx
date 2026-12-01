import { useEffect, useState } from "react";
import { lifeRings, type Ring } from "../lib/rings";
import type { LifeStats } from "../lib/life";

const COLORS: Record<Ring["id"], string> = {
  life: "var(--ink)",
  decade: "var(--accent)",
  year: "var(--accent)",
  month: "var(--series-2)",
  week: "var(--series-2)",
  day: "var(--series-2)",
  hour: "var(--energy)",
  minute: "var(--energy)",
  second: "var(--energy)",
};

const fixed = (v: number, d: number) => (v * 100).toFixed(d);

/** Redraws every frame, or once a second when the viewer prefers reduced motion. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = setInterval(() => setNow(new Date()), 1000);
      return () => clearInterval(id);
    }
    let raf = 0;
    const tick = () => {
      setNow(new Date());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return now;
}

export function LifeClock({ stats }: { stats: LifeStats }) {
  const now = useNow();
  const rings = lifeRings(stats.birth, stats.end, now);
  const stroke = 9;
  const step = 13;
  const outer = 146;
  return (
    <>
      <p className="view-intro">Every unit of time at once. The small rings race; the outer ones barely move. Both are the same life.</p>
      <div className="clock">
        <svg viewBox="0 0 300 300" className="clock-rings" role="img" aria-label={rings.map((r) => `${r.label} ${fixed(r.value, 0)}%`).join(", ")}>
          {rings.map((r, i) => {
            const rad = outer - i * step;
            const c = 2 * Math.PI * rad;
            return (
              <g key={r.id}>
                <circle className="clock-track" cx="150" cy="150" r={rad} strokeWidth={stroke} />
                <circle
                  cx="150"
                  cy="150"
                  r={rad}
                  fill="none"
                  stroke={COLORS[r.id]}
                  strokeWidth={stroke}
                  strokeLinecap={r.value > 0.005 ? "round" : "butt"}
                  strokeDasharray={`${c * r.value} ${c}`}
                  transform="rotate(-90 150 150)"
                />
              </g>
            );
          })}
        </svg>
        <ol className="clock-list">
          {rings.map((r) => (
            <li key={r.id}>
              <i className="sw round" style={{ background: COLORS[r.id] }} />
              <span className="clock-label">{r.label}</span>
              <span className="clock-of">{r.of}</span>
              <span className="clock-num">{fixed(r.value, r.id === "life" || r.id === "decade" ? 6 : r.id === "year" || r.id === "month" ? 4 : 1)}%</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="grid-foot">
        Year, month and week count from your birthday; day, hour, minute and second follow this device's clock. Life uses your estimated lifespan, an average rather
        than a forecast.
      </p>
    </>
  );
}
