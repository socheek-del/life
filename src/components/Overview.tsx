import { useMemo, useState } from "react";
import { HEALTHY, TABLES, countryName } from "../lib/countries";
import { healthyEndAge } from "../lib/energy";
import { UNITS, addYears, cellAt, completedYears, daysBetween, estimatedOccasions, spanPercent, type LifeStats, type Profile, type Unit } from "../lib/life";
import type { Store } from "../lib/store";
import { CellPanel } from "./CellPanel";
import { Chapters } from "./Chapters";
import { LifeClock } from "./LifeClock";
import { Budget, EnergyView, LifeDay, energyGradient, energyTint } from "./EnergyViews";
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
  energy: boolean;
  /** Advanced: show the life-clock view. */
  rings: boolean;
  signedIn: boolean;
  onEditProfile: () => void;
  onSignIn: () => void;
}

const VIEWS = [
  ["decades", "Decades"],
  ["day", "One day"],
  ["energy", "Energy"],
  ["budget", "Free time"],
  ["timeline", "Timeline"],
  ["ahead", "Ahead"],
  ["grid", "Grid"],
  ["clock", "Life clock"],
] as const;
type View = (typeof VIEWS)[number][0];

function stored(key: string): View | null {
  try {
    const v = localStorage.getItem(key);
    return VIEWS.some(([id]) => id === v) ? (v as View) : null;
  } catch {
    return null;
  }
}

function store_(key: string, v: View | null) {
  try {
    if (v) localStorage.setItem(key, v);
    else localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

const PinIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="pin-icon">
    <path d="M10.2 1.8 14.2 5.8 12.6 6.6 9.9 9.3 10.1 12.4 8.9 13.6 6.1 10.8 2.6 14.3 1.7 13.4 5.2 9.9 2.4 7.1 3.6 5.9 6.7 6.1 9.4 3.4z" fill="currentColor" />
  </svg>
);

export function Overview({ profile, stats, store, unit, setUnit, theme, energy, rings, signedIn, onEditProfile, onSignIn }: Props) {
  // A pinned view always opens first; otherwise the last one used.
  const [pinned, setPinnedState] = useState<View | null>(() => stored("life:pinned-view"));
  const [chosen, setViewState] = useState<View>(() => pinned ?? stored("life:view") ?? "decades");
  const view: View = chosen === "clock" && !rings ? "decades" : chosen;
  const setView = (v: View) => {
    setViewState(v);
    store_("life:view", v);
  };
  const togglePin = () => {
    const next = pinned === view ? null : view;
    setPinnedState(next);
    store_("life:pinned-view", next);
  };
  const healthyEnd = healthyEndAge(TABLES, HEALTHY, profile.country, profile.sex, stats.lifespan);
  const [selected, setSelected] = useState<HoverCell | null>(null);
  const noteKeys = useMemo(() => new Set(Object.keys(store.data.notes)), [store.data.notes]);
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
        <div className="hero-visual">
          <div className="hero-data">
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
        <p className="source">
          {source} ·{" "}
          <button className="link" onClick={onEditProfile}>
            Change
          </button>
        </p>
          </div>
        </div>
      </section>

      <section className="panel grid-panel" aria-label="Life views">
        <div className="view-heading"><div><div className="caps">Explore your time</div><h2 className="view-title">Life, in perspective
          <button className={`pin-btn${pinned === view ? " on" : ""}`} aria-pressed={pinned === view} onClick={togglePin} title={pinned === view ? "This view opens first. Click to unpin." : "Open this view first every time"}>
            <PinIcon />{pinned === view ? "Pinned" : "Pin view"}
          </button></h2></div>
          <div className="segmented view-switch" role="group" aria-label="View">
            {VIEWS.filter(([id]) => id !== "clock" || rings).map(([id, label]) => <button key={id} aria-pressed={view === id} className={view === id ? "on" : ""} onClick={() => setView(id)}>{label}{pinned === id && <span className="pinned-mark" aria-label="pinned"><PinIcon /></span>}</button>)}
          </div>
        </div>
        {view === "grid" && <>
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
            {energy && (
              <span title="Typical energy by age; turn off in Settings">
                <i className="sw energy-ramp" />
                Energy
              </span>
            )}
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
          energy={energy}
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
        </>}
        {view === "decades" && <Decades stats={stats} events={store.data.events} energy={energy} />}
        {view === "day" && <LifeDay stats={stats} healthyEnd={healthyEnd} energy={energy} />}
        {view === "energy" && <EnergyView stats={stats} healthyEnd={healthyEnd} />}
        {view === "budget" && <Budget stats={stats} healthyEnd={healthyEnd} />}
        {view === "timeline" && <Timeline stats={stats} events={store.data.events} energy={energy} />}
        {view === "clock" && <LifeClock stats={stats} />}
        {view === "ahead" && <Ahead stats={stats} age={age} toBirthday={toBirthday} />}
      </section>

      {view === "grid" && selected && unit === "weeks" && (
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

function Decades({ stats, events, energy }: { stats: LifeStats; events: Store["data"]["events"]; energy: boolean }) {
  const count = Math.max(1, Math.ceil(Math.max(stats.lifespan, completedYears(stats.birth, stats.today) + 1) / 10));
  return <><p className="view-intro">A wider view of the years behind and ahead of you.</p><div className="decades">
    {Array.from({ length: count }, (_, i) => {
      const startAge = i * 10;
      const start = addYears(stats.birth, startAge);
      const end = addYears(stats.birth, startAge + 10);
      const percent = Math.max(0, Math.min(100, daysBetween(start, stats.today) / daysBetween(start, end) * 100));
      const chapters = events.filter(e => e.kind === "chapter" && e.start < end && (!e.end || e.end > start));
      return <article className="decade" key={i}>
        <div className="decade-top"><span className="caps">Ages {startAge}–{startAge + 9}</span><span>{Math.round(percent)}%</span></div>
        <div className="decade-years" aria-label={`${Math.round(percent)} percent of this decade lived`}>
          {Array.from({length: 10}, (_, year) => {
            const yearStart = addYears(stats.birth, startAge + year);
            const yearEnd = addYears(stats.birth, startAge + year + 1);
            const fill = spanPercent(yearStart, yearEnd, stats.today);
            return <span className="decade-year" key={year} style={energy ? { background: energyTint(startAge + year + 0.5) } : undefined}><i style={{height: `${fill}%`}} /></span>;
          })}
        </div>
        <div className="decade-chapters">{chapters.length ? chapters.map(e => <span key={e.id}><i className="dot" style={{background: e.color}} />{e.title}</span>) : <span className="muted">{percent === 100 ? "A decade lived" : percent > 0 ? "Your current decade" : "Ahead"}</span>}</div>
      </article>;
    })}
  </div><p className="grid-foot">Each column is one year of age; the estimate may end partway through a decade. Chapters appear where their dates overlap.{energy && " The green tint ahead shows typical energy at each age (Settings → Energy overlay)."}</p></>;
}

function Timeline({ stats, events, energy }: { stats: LifeStats; events: Store["data"]["events"]; energy: boolean }) {
  const end = stats.end > stats.today ? stats.end : addYears(stats.birth, completedYears(stats.birth, stats.today) + 1);
  const visible = events.filter(e => e.start <= end && (e.kind === "milestone" ? e.start >= stats.birth : !e.end || e.end > stats.birth));
  const now = spanPercent(stats.birth, end, stats.today);
  return <><p className="view-intro">Your chapters and moments on one line, from birth to the {stats.overtime ? "end of your current year" : "estimated horizon"}.</p>
    <div className="timeline-scale"><span>Birth · {fmtDate(stats.birth)}</span><span>{stats.overtime ? "Current year" : "Estimate"} · {fmtDate(end)}</span></div>
    <div className="timeline-axis" style={energy ? { background: energyGradient(0, completedYears(stats.birth, end) + 1, 60) } : undefined}><span style={{width: `${now}%`}} /><i style={{left: `${now}%`}} /></div>
    <div className="timeline-now" style={{marginLeft: `${now}%`}}>Today</div>
    {visible.length ? <div className="timeline-rows">{visible.map(e => {
      const start = spanPercent(stats.birth, end, e.start);
      const finish = spanPercent(stats.birth, end, e.end || end);
      return <div className="timeline-row" key={e.id}>
        <div className="timeline-label"><span><i className="dot" style={{background: e.color}} />{e.title}</span><small>{fmtDate(e.start)}{e.kind === "chapter" && e.end ? ` – ${fmtDate(e.end)}` : ""}</small></div>
        <div className="timeline-track" style={energy ? { background: energyGradient(0, completedYears(stats.birth, end) + 1, 30, "var(--surface-2)") } : undefined}><i className="timeline-today" style={{left: `${now}%`}} />{e.kind === "chapter" ? <span className="timeline-band" style={{left: `${start}%`, width: `${Math.max(0.5, finish - start)}%`, background: e.color}} /> : <span className="timeline-moment" style={{left: `${start}%`, background: e.color}} />}</div>
      </div>;
    })}</div> : <p className="timeline-empty">Add chapters or moments below to see them on your timeline.</p>}
    <p className="grid-foot">The horizon is an estimate, not a prediction. Open chapters extend to the horizon; dates outside the visible range are clipped.</p></>;
}

function Ahead({ stats, age, toBirthday }: { stats: LifeStats; age: number; toBirthday: number }) {
  const [frequency, setFrequency] = useState("12");
  const rate = Math.min(365, Math.max(0, Number(frequency) || 0));
  return <><p className="view-intro">Small ways to picture the time ahead and what you might do with it.</p>
    <div className="ahead-grid">
      <article className="ahead-card"><span className="caps">A different unit</span><strong>≈ {nf.format(Math.floor(stats.left.days / 7))}</strong><h3>weeks ahead</h3><p>About {nf.format(Math.floor(stats.left.days / 7))} weekends, too. What would you like to make time for?</p></article>
      <article className="ahead-card"><span className="caps">A fresh start</span><strong>{nf.format(toBirthday)}</strong><h3>days until your next birthday</h3><p>Is there an intention you would like to carry into your next year?</p></article>
      <article className="ahead-card"><span className="caps">Your future self</span><strong>{age + 5} <small> / {age + 10} / {age + 20}</small></strong><h3>your age in 5, 10 and 20 years</h3><p>What could you begin now that your future self might appreciate?</p></article>
      <article className="ahead-card occasion-card"><span className="caps">Make space for what matters</span><strong>≈ {nf.format(estimatedOccasions(stats.left.days, rate))}</strong><h3>possible occasions ahead</h3><label className="occasion-input">If it happens <input type="number" min="0" max="365" step="1" value={frequency} onChange={e => setFrequency(e.target.value)} onBlur={() => setFrequency(String(rate))} aria-label="Occasions per year" /> times a year</label><p>Think of a visit, a tradition, or anything you value. What would you like to make room for?</p></article>
    </div><p className="grid-foot">Occasions assume the same frequency throughout your estimated remaining time; other people's circumstances are not included. Weeks and weekends are approximate, based on your current life estimate, not a prediction. Future ages are shown regardless of that estimate. Prompts draw on research into <a href="https://doi.org/10.1287/mnsc.2014.1901" target="_blank" rel="noreferrer">temporal landmarks</a> and <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3764505/" target="_blank" rel="noreferrer">future-self continuity</a>; they are invitations to reflect, not guarantees of behavior change.</p></>;
}
