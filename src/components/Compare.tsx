import { useState } from "react";
import { DEFAULT_PEOPLE, PEOPLE, type Person } from "../data/people";
import { atAge, compareLine, shortName } from "../lib/compare";
import { completedYears, exactAge, type LifeStats } from "../lib/life";
import type { LifeEvent } from "../lib/store";

const KEY = "life:compare";

function savedPicks(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Array.isArray(v)) return v.filter((id) => PEOPLE.some((p) => p.id === id));
  } catch {
    // ignore
  }
  return DEFAULT_PEOPLE;
}

const FILTERS = [
  ["all", "All"],
  ["early", "Early peaks"],
  ["late", "Late bloomers"],
] as const;

interface Active {
  who: string;
  age: number;
  year: number | null;
  text: string;
}

export function Compare({ stats, events }: { stats: LifeStats; events: LifeEvent[] }) {
  const [picks, setPicksState] = useState<string[]>(savedPicks);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [active, setActive] = useState<Active | null>(null);
  const setPicks = (ids: string[]) => {
    setPicksState(ids);
    try {
      localStorage.setItem(KEY, JSON.stringify(ids));
    } catch {
      // ignore
    }
  };
  const toggle = (id: string) => setPicks(picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id]);

  const age = completedYears(stats.birth, stats.today);
  const exact = exactAge(stats.birth, stats.today);
  const people = PEOPLE.filter((p) => picks.includes(p.id));
  const max = Math.ceil(Math.max(80, stats.lifespan, exact, ...people.map((p) => p.lifespan)) / 10) * 10;
  const at = (a: number) => `${Math.min(100, (a / max) * 100)}%`;
  const mine = events
    .filter((e) => e.kind === "milestone" && e.start >= stats.birth && e.start <= stats.today)
    .map((e) => ({ ...e, age: completedYears(stats.birth, e.start) }));
  const listed = PEOPLE.filter((p) => filter === "all" || p.path === filter);

  return (
    <section className="panel compare" aria-label="Compare with other lives">
      <div className="caps">Compare</div>
      <h2>Other lives, lined up by age</h2>
      <p className="view-intro">
        Everyone runs on a different clock. Some did their best-known work before 30; many started after 40. The line marks your age, {age}.
      </p>

      <div className="cmp-picker">
        <div className="segmented" role="group" aria-label="Filter people">
          {FILTERS.map(([id, label]) => (
            <button key={id} aria-pressed={filter === id} className={filter === id ? "on" : ""} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="cmp-chips">
          {listed.map((p) => (
            <button key={p.id} className={`chip${picks.includes(p.id) ? " on" : ""}`} aria-pressed={picks.includes(p.id)} onClick={() => toggle(p.id)}>
              {shortName(p)}
            </button>
          ))}
        </div>
      </div>

      <div className="cmp-chart" style={{ ["--now-f" as string]: Math.min(1, exact / max) }}>
        <i className="cmp-now" aria-hidden="true">
          <span>You · {age}</span>
        </i>
        <div className="cmp-row you">
          <div className="cmp-label">
            <strong>You</strong>
            <small>estimate to {Math.round(stats.lifespan)}</small>
          </div>
          <div className="cmp-track">
            <span className="cmp-life ahead" style={{ width: at(stats.lifespan) }} />
            <span className="cmp-life lived" style={{ width: at(exact) }} />
            {mine.map((m) => (
              <button
                key={m.id}
                className="cmp-dot diamond"
                style={{ left: at(m.age + 0.5), background: m.color }}
                title={`${m.age}: ${m.title}`}
                aria-label={`You at ${m.age}: ${m.title}`}
                onClick={() => setActive({ who: "You", age: m.age, year: Number(m.start.slice(0, 4)), text: m.title })}
              />
            ))}
          </div>
        </div>
        {people.map((p) => (
          <PersonRow key={p.id} p={p} age={exact} at={at} onPick={setActive} />
        ))}
        <div className="cmp-axis" aria-hidden="true">
          {Array.from({ length: max / 10 + 1 }, (_, i) => (
            <span key={i} style={{ left: at(i * 10) }}>
              {i * 10}
            </span>
          ))}
        </div>
      </div>
      <p className="cmp-detail" aria-live="polite">
        {active ? (
          <>
            <strong>{active.who}</strong> at {active.age}
            {active.year ? ` (${active.year})` : ""}: {active.text}
          </>
        ) : (
          <span className="muted">Tap a dot to read the moment. Filled dots came before your age; open ones came later.</span>
        )}
      </p>

      {people.length > 0 && (
        <>
          <h3 className="sub-head">At {age}</h3>
          <div className="cmp-cards">
            {people.map((p) => {
              const a = atAge(p, age);
              return (
                <article key={p.id} className="cmp-card">
                  <div className="cmp-card-head">
                    <strong>{p.name}</strong>
                    <small>
                      {p.field} · {p.born}–{p.died}
                    </small>
                  </div>
                  <p>{a.outlived ? `Had died at ${p.lifespan}.` : a.last ? `${a.last.text} (at ${a.last.age}).` : "Nothing on this list yet."}</p>
                  <p className="muted small">{compareLine(p, age)}</p>
                </article>
              );
            })}
          </div>
        </>
      )}

      <p className="grid-foot">
        A handful of well-documented lives, picked to include both early peaks and late starts; the moments are the ones they are known for, not the whole story. Across
        Nobel laureates and great inventors, the average age of the breakthrough work is around 40 and has been rising (
        <a href="https://doi.org/10.1073/pnas.1102895108" target="_blank" rel="noreferrer">
          Jones &amp; Weinberg, PNAS 2011
        </a>
        ). Use it as perspective, not a scoreboard.
      </p>
    </section>
  );
}

function PersonRow({ p, age, at, onPick }: { p: Person; age: number; at: (a: number) => string; onPick: (a: Active) => void }) {
  return (
    <div className="cmp-row">
      <div className="cmp-label">
        <strong>{shortName(p)}</strong>
        <small>
          {p.field} · {p.lifespan}
        </small>
      </div>
      <div className="cmp-track">
        <span className="cmp-life" style={{ width: at(p.lifespan) }} />
        <span className="cmp-life reached" style={{ width: at(Math.min(age, p.lifespan)) }} />
        {p.milestones.map((m) => (
          <button
            key={m.year}
            className={`cmp-dot${m.age <= age ? " filled" : ""}`}
            style={{ left: at(m.age + 0.5) }}
            title={`${m.age}: ${m.text}`}
            aria-label={`${p.name} at ${m.age}: ${m.text}`}
            onClick={() => onPick({ who: p.name, age: m.age, year: m.year, text: m.text })}
          />
        ))}
      </div>
    </div>
  );
}
