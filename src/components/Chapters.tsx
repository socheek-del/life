import { useState } from "react";
import { isValidIso, todayIso } from "../lib/life";
import { newId, type LifeEvent, type Store } from "../lib/store";
import { fmtDate } from "./LifeGrid";

/** Muted hues that read on both the light and the dark grid. */
export const CHAPTER_COLORS = ["#5b7083", "#6b8f71", "#5f7fa6", "#8a6d8f", "#4f8686", "#9a6470", "#6a6fa3", "#7a7f86"];

export function Chapters({ store, birth }: { store: Store; birth: string }) {
  const [editing, setEditing] = useState<LifeEvent | null>(null);
  const events = store.data.events;

  return (
    <section className="panel" aria-labelledby="chapters-h">
      <header className="panel-head">
        <div>
          <h2 id="chapters-h">Chapters &amp; moments</h2>
          <p className="muted small">Chapters colour a stretch of the grid. Moments mark a single day with a diamond.</p>
        </div>
        {!editing && (
          <button
            className="btn"
            onClick={() =>
              setEditing({ id: newId(), title: "", kind: "chapter", start: birth, end: null, color: CHAPTER_COLORS[events.length % CHAPTER_COLORS.length] })
            }
          >
            Add
          </button>
        )}
      </header>

      {editing && (
        <EventForm
          key={editing.id}
          initial={editing}
          birth={birth}
          isNew={!events.some((e) => e.id === editing.id)}
          onSave={async (e) => {
            await store.saveEvent(e);
            setEditing(null);
          }}
          onDelete={async () => {
            await store.deleteEvent(editing.id);
            setEditing(null);
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      {events.length === 0 && !editing ? (
        <p className="empty">Add the chapters of your life (school, a city, a job, a relationship) and watch the grid fill with colour.</p>
      ) : (
        <ul className="event-list">
          {events.map((e) => (
            <li key={e.id}>
              <button className="event-row" onClick={() => setEditing(e)}>
                <i className={e.kind === "milestone" ? "sw diamond" : "sw round"} style={{ background: e.color }} />
                <span className="event-title">{e.title}</span>
                <span className="event-date">
                  {e.kind === "milestone" ? fmtDate(e.start) : `${fmtDate(e.start)} – ${e.end ? fmtDate(e.end) : "now"}`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface FormProps {
  initial: LifeEvent;
  birth: string;
  isNew: boolean;
  onSave: (e: LifeEvent) => void;
  onDelete: () => void;
  onCancel: () => void;
}

function EventForm({ initial, birth, isNew, onSave, onDelete, onCancel }: FormProps) {
  const [e, setE] = useState(initial);
  const [ongoing, setOngoing] = useState(initial.kind === "chapter" && !initial.end);
  const set = (patch: Partial<LifeEvent>) => setE((x) => ({ ...x, ...patch }));
  const startOk = isValidIso(e.start) && e.start >= birth;
  const endOk = e.kind === "milestone" || ongoing || (!!e.end && isValidIso(e.end) && e.end > e.start);
  const ok = e.title.trim() && startOk && endOk;

  return (
    <form
      className="event-form"
      onSubmit={(ev) => {
        ev.preventDefault();
        if (!ok) return;
        onSave({ ...e, title: e.title.trim().slice(0, 80), end: e.kind === "milestone" || ongoing ? null : e.end });
      }}
    >
      <div className="segmented" role="radiogroup" aria-label="Type">
        {(["chapter", "milestone"] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={e.kind === k} className={e.kind === k ? "on" : ""} onClick={() => set({ kind: k })}>
            {k === "chapter" ? "Chapter" : "Moment"}
          </button>
        ))}
      </div>
      <label className="field">
        <span>Title</span>
        <input autoFocus value={e.title} maxLength={80} onChange={(x) => set({ title: x.target.value })} placeholder={e.kind === "chapter" ? "University" : "First job"} />
      </label>
      <div className="form-row">
        <label className="field">
          <span>{e.kind === "chapter" ? "From" : "Date"}</span>
          <input type="date" value={e.start} min={birth} onChange={(x) => set({ start: x.target.value })} aria-invalid={!startOk} />
        </label>
        {e.kind === "chapter" && (
          <label className="field">
            <span>Until</span>
            <input
              type="date"
              value={ongoing ? "" : (e.end ?? "")}
              min={e.start}
              disabled={ongoing}
              onChange={(x) => set({ end: x.target.value })}
              aria-invalid={!endOk}
            />
          </label>
        )}
      </div>
      {e.kind === "chapter" && (
        <label className="check">
          <input type="checkbox" checked={ongoing} onChange={(x) => setOngoing(x.target.checked)} />
          <span>Still going (up to {fmtDate(todayIso())})</span>
        </label>
      )}
      <div className="field">
        <span>Colour</span>
        <div className="swatches" role="radiogroup" aria-label="Colour">
          {CHAPTER_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={e.color === c}
              aria-label={c}
              className={e.color === c ? "swatch-btn on" : "swatch-btn"}
              style={{ background: c }}
              onClick={() => set({ color: c })}
            />
          ))}
        </div>
      </div>
      <div className="actions">
        {!isNew && (
          <button type="button" className="btn danger-ghost" onClick={onDelete}>
            Delete
          </button>
        )}
        <span className="spacer" />
        <button type="button" className="btn ghost" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn primary" disabled={!ok}>
          {isNew ? "Add" : "Save"}
        </button>
      </div>
    </form>
  );
}
