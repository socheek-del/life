import { useMemo, useState } from "react";
import { countryName } from "../lib/countries";
import { UNITS, addYears, cellAt, completedYears, daysBetween, type LifeStats, type Profile, type Unit } from "../lib/life";
import type { Store } from "../lib/store";
import { CellPanel } from "./CellPanel";
import { Chapters } from "./Chapters";
import { LifeGrid, fmtDate, type HoverCell } from "./LifeGrid";

const nf = new Intl.NumberFormat();
const SINGULAR: Record<Unit, string> = { days: "day", weeks: "week", months: "month", years: "year" };

interface Props {
  profile: Profile;
  stats: LifeStats;
  store: Store;
  unit: Unit;
  setUnit: (u: Unit) => void;
  theme: string;
  signedIn: boolean;
  onEditProfile: () => void;
  onSignIn: () => void;
}

export function Overview({ profile, stats, store, unit, setUnit, theme, signedIn, onEditProfile, onSignIn }: Props) {
  const [selected, setSelected] = useState<HoverCell | null>(null);
  const noteKeys = useMemo(() => new Set(Object.keys(store.data.notes)), [store.data.notes]);
  const pct = stats.progress * 100;
  const age = completedYears(stats.birth, stats.today);
  const nextBirthday = addYears(stats.birth, age + 1);
  const toBirthday = daysBetween(stats.today, nextBirthday);
  const thisWeek = cellAt(stats.birth, "weeks", stats.today);

  const source = profile.targetAge
    ? `Your own estimate: age ${profile.targetAge}`
    : `${countryName(profile.country)} · ${profile.sex === "f" ? "female" : profile.sex === "m" ? "male" : "both sexes"} · WHO life tables`;

  const leftLabel = stats.overtime ? `${SINGULAR[unit]}s past the estimate` : `${unit} left`;
  const leftValue = stats.overtime
    ? unit === "days"
      ? daysBetween(stats.end, stats.today)
      : 0
    : stats.left[unit];

  return (
    <>
      <section className="hero" aria-label="Your life so far">
        <div className="hero-nums">
          <div>
            <div className="big">{nf.format(stats.lived[unit])}</div>
            <div className="caps">{unit} lived</div>
          </div>
          <div className="rule" aria-hidden="true" />
          <div>
            <div className="big">{nf.format(leftValue)}</div>
            <div className="caps">{leftLabel}</div>
          </div>
        </div>
        <p className="sentence">
          {stats.overtime ? (
            <>
              You have outlived the estimate of <em>{Math.round(stats.lifespan)} years</em>. Every week now is a bonus.
            </>
          ) : (
            <>
              You have lived <em>{pct < 10 ? pct.toFixed(1) : Math.round(pct)}%</em> of an expected <em>{Math.round(stats.lifespan)}-year</em> life.
            </>
          )}
        </p>
        <div className="progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Share of life lived">
          <span style={{ width: `${pct}%` }} />
        </div>
        <p className="source">
          {source} ·{" "}
          <button className="link" onClick={onEditProfile}>
            Change
          </button>
        </p>
      </section>

      <section className="panel grid-panel" aria-label="Life grid">
        <div className="grid-head">
          <div className="segmented" role="tablist" aria-label="Grid unit">
            {UNITS.map((u) => (
              <button key={u} role="tab" aria-selected={unit === u} className={unit === u ? "on" : ""} onClick={() => setUnit(u)}>
                {u[0].toUpperCase() + u.slice(1)}
              </button>
            ))}
          </div>
          <div className="legend">
            <span>
              <i className="sw lived" />
              Lived
            </span>
            <span>
              <i className="sw now" />
              Now
            </span>
            <span>
              <i className="sw ahead" />
              Ahead
            </span>
            {store.data.events.length > 0 && (
              <span className="chapter-dots" title="Chapters">
                {store.data.events
                  .filter((e) => e.kind === "chapter")
                  .slice(0, 8)
                  .map((e) => (
                    <i key={e.id} className="sw round" style={{ background: e.color }} />
                  ))}
                Chapters
              </span>
            )}
          </div>
        </div>
        <LifeGrid
          birth={stats.birth}
          end={stats.end}
          today={stats.today}
          unit={unit}
          events={store.data.events}
          noteKeys={noteKeys}
          selected={selected?.key}
          theme={theme}
          onSelect={unit === "weeks" ? setSelected : undefined}
          label={`Life grid in ${unit}: ${nf.format(stats.lived[unit])} lived, ${nf.format(stats.left[unit])} left`}
        />
        <p className="grid-foot">
          {unit === "weeks"
            ? "One row per year of age, one square per week. Click a week to write a note or mark a moment."
            : unit === "days"
              ? "One dot per day, one line per year of age."
              : unit === "months"
                ? "Each block is a year of age, one square per month."
                : "One square per year, ten to a row."}
        </p>
      </section>

      {selected && unit === "weeks" && (
        <CellPanel
          key={selected.key}
          cell={selected}
          isThisWeek={selected.key === thisWeek.key}
          note={store.data.notes[selected.key] ?? ""}
          store={store}
          onClose={() => setSelected(null)}
        />
      )}

      <section className="stats" aria-label="Key dates">
        <Stat label="Age" value={`${age}`} sub={`week ${thisWeek.col + 1} of year ${age + 1}`} />
        <Stat label="Next birthday" value={toBirthday === 0 ? "Today" : `${nf.format(toBirthday)} days`} sub={fmtDate(nextBirthday)} />
        <Stat label="Weeks this life" value={nf.format(stats.total.weeks)} sub={`${nf.format(stats.lived.weeks)} behind you`} />
        <Stat label="Expected until" value={fmtDate(stats.end)} sub={`age ${Math.round(stats.lifespan)}`} />
      </section>

      <Chapters store={store} birth={stats.birth} />

      {!signedIn && (
        <aside className="nudge">
          <div>
            <strong>Keep this safe.</strong> Right now your life lives only in this browser. Sign in to save it to your account and open it anywhere.
          </div>
          <button className="btn primary" onClick={onSignIn}>
            Sign in to save
          </button>
        </aside>
      )}
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="stat">
      <div className="caps">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-sub">{sub}</div>
    </div>
  );
}
