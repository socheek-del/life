import { useState } from "react";
import { completedMonths, completedYears, daysBetween, exactAge, isValidIso, type LifeStats } from "../lib/life";
import { newId, type Goal, type Store } from "../lib/store";
import { fmtDate } from "./LifeGrid";

const nf = new Intl.NumberFormat();

export function Countdowns({ store, stats }: { store: Store; stats: LifeStats }) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const goals = store.data.goals;
  const upcoming = goals.filter((g) => g.date >= stats.today);
  const past = goals.filter((g) => g.date < stats.today).reverse();
  const featured = upcoming[0];
  const dateOk = isValidIso(date) && date > stats.birth;

  return (
    <>
      {featured ? <Featured goal={featured} stats={stats} /> : null}

      <section className="panel" aria-labelledby="goals-h">
        <header className="panel-head">
          <div>
            <h2 id="goals-h">Countdowns</h2>
            <p className="muted small">Days until the things you are waiting for, and where they fall in your life.</p>
          </div>
          {!adding && (
            <button className="btn" onClick={() => setAdding(true)}>
              Add
            </button>
          )}
        </header>

        {adding && (
          <form
            className="event-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!title.trim() || !dateOk) return;
              await store.saveGoal({ id: newId(), title: title.trim().slice(0, 80), date });
              setTitle("");
              setDate("");
              setAdding(false);
            }}
          >
            <div className="form-row">
              <label className="field">
                <span>What</span>
                <input autoFocus value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="Trip to Kyoto" />
              </label>
              <label className="field">
                <span>When</span>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={!!date && !dateOk} />
              </label>
            </div>
            <div className="actions">
              <span className="spacer" />
              <button type="button" className="btn ghost" onClick={() => setAdding(false)}>
                Cancel
              </button>
              <button className="btn primary" disabled={!title.trim() || !dateOk}>
                Add countdown
              </button>
            </div>
          </form>
        )}

        {goals.length === 0 && !adding ? (
          <p className="empty">Nothing to count down to yet. Add a trip, a launch, a retirement date.</p>
        ) : (
          <div className="goal-grid">
            {[...upcoming, ...past].map((g) => (
              <GoalCard key={g.id} goal={g} stats={stats} onDelete={() => store.deleteGoal(g.id)} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function Featured({ goal, stats }: { goal: Goal; stats: LifeStats }) {
  const days = daysBetween(stats.today, goal.date);
  const months = Math.max(0, completedMonths(stats.today, goal.date));
  // Ring shows how much of the wait since the goal was ~a year away is done.
  const window = Math.max(days, 365);
  const done = 1 - days / window;
  const R = 52;
  const C = 2 * Math.PI * R;
  return (
    <section className="panel featured" aria-label={`Next: ${goal.title}`}>
      <svg viewBox="0 0 120 120" className="ring" aria-hidden="true">
        <circle cx="60" cy="60" r={R} className="ring-track" />
        <circle cx="60" cy="60" r={R} className="ring-fill" strokeDasharray={`${C * done} ${C}`} transform="rotate(-90 60 60)" />
      </svg>
      <div className="ring-label">
        <div className="ring-num">{nf.format(days)}</div>
        <div className="caps">{days === 1 ? "day" : "days"}</div>
      </div>
      <div className="featured-text">
        <div className="caps">Next up</div>
        <h2>{goal.title}</h2>
        <div className="split">
          <div>
            <div className="split-num">{nf.format(Math.floor(days / 7))}</div>
            <div className="caps">weeks</div>
          </div>
          <div>
            <div className="split-num">{nf.format(months)}</div>
            <div className="caps">months</div>
          </div>
          <div>
            <div className="split-num">{completedYears(stats.birth, goal.date)}</div>
            <div className="caps">your age</div>
          </div>
        </div>
      </div>
    </section>
  );
}

function GoalCard({ goal, stats, onDelete }: { goal: Goal; stats: LifeStats; onDelete: () => void }) {
  const days = daysBetween(stats.today, goal.date);
  const pastEnd = goal.date > stats.end;
  const at = exactAge(stats.birth, goal.date);
  return (
    <article className={`goal${days < 0 ? " past" : ""}`}>
      <div className="goal-top">
        <span className="goal-title">{goal.title}</span>
        <button className="icon-btn small" onClick={onDelete} aria-label={`Delete ${goal.title}`}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div className="goal-date">{fmtDate(goal.date)}</div>
      <hr />
      <div className="goal-meta">
        {days === 0 ? "Today" : days > 0 ? `${nf.format(days)} days to go · ${nf.format(Math.floor(days / 7))} weeks` : `${nf.format(-days)} days ago`}
      </div>
      <div className="goal-meta muted">
        At age {Math.floor(at)}
        {pastEnd && " · past your expected lifespan"}
      </div>
    </article>
  );
}
