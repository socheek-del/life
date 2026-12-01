import { useState } from "react";
import { addDays, cellAt, cellByKey, type LifeStats } from "../lib/life";
import type { Store } from "../lib/store";
import { fmtDate } from "./LifeGrid";

export function Journal({ store, stats }: { store: Store; stats: LifeStats }) {
  const week = cellAt(stats.birth, "weeks", stats.today);
  const saved = store.data.notes[week.key] ?? "";
  const [text, setText] = useState(saved);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");

  const entries = Object.entries(store.data.notes)
    .map(([key, body]) => ({ key, body, cell: cellByKey(stats.birth, "weeks", key) }))
    .sort((a, b) => b.cell.start.localeCompare(a.cell.start))
    .filter((e) => !query || e.body.toLowerCase().includes(query.toLowerCase()));

  const save = async () => {
    setStatus("Saving…");
    await store.setNote(week.key, text);
    setStatus("Saved");
  };

  return (
    <>
      <section className="panel compose" aria-labelledby="week-h">
        <div className="caps">
          This week · age {week.row}, week {week.col + 1}
        </div>
        <h2 id="week-h">
          {fmtDate(week.start)} – {fmtDate(addDays(week.end, -1))}
        </h2>
        <textarea
          className="note big"
          value={text}
          maxLength={4000}
          placeholder="What mattered this week?"
          onChange={(e) => {
            setText(e.target.value);
            setStatus("");
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") save();
          }}
        />
        <div className="save-row">
          <span className="muted small" aria-live="polite">
            {status || (text !== saved ? "Unsaved" : `Week ${new Intl.NumberFormat().format(stats.lived.weeks + 1)} of your life`)}
          </span>
          <button className="btn primary" onClick={save} disabled={text === saved}>
            Save
          </button>
        </div>
      </section>

      <section className="panel" aria-labelledby="past-h">
        <header className="panel-head">
          <h2 id="past-h">Past weeks</h2>
          {Object.keys(store.data.notes).length > 3 && (
            <input className="search" type="search" placeholder="Search notes" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search notes" />
          )}
        </header>
        {entries.length === 0 ? (
          <p className="empty">{query ? "No notes match." : "Notes you write show up here, and as dots on the weeks grid. Click any past week on the Overview to fill it in."}</p>
        ) : (
          <ol className="entries">
            {entries.map((e) => {
              const [first, ...rest] = e.body.trim().split("\n");
              return (
                <li key={e.key}>
                  <div className="entry-date">
                    {fmtDate(e.cell.start)} · age {e.cell.row}, week {e.cell.col + 1}
                  </div>
                  <div className="entry-title">{first}</div>
                  {rest.length > 0 && <div className="entry-body">{rest.join("\n").trim()}</div>}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </>
  );
}
