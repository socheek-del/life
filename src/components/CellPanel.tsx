import { useEffect, useRef, useState } from "react";
import { newId, type Store } from "../lib/store";
import { CHAPTER_COLORS } from "./Chapters";
import { fmtDate, type HoverCell } from "./LifeGrid";

interface Props {
  cell: HoverCell;
  isThisWeek: boolean;
  note: string;
  store: Store;
  onClose: () => void;
}

export function CellPanel({ cell, isThisWeek, note, store, onClose }: Props) {
  const [text, setText] = useState(note);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [moment, setMoment] = useState("");
  const ref = useRef<HTMLElement>(null);
  const future = cell.start > new Date().toISOString().slice(0, 10);

  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  const dirty = text !== note;
  const save = async () => {
    setSaved("saving");
    await store.setNote(cell.key, text);
    setSaved("saved");
  };

  return (
    <section className="panel cell-panel" ref={ref} aria-label="Selected week">
      <header>
        <div>
          <div className="caps">
            Age {cell.row} · week {cell.col + 1}
            {isThisWeek && " · this week"}
          </div>
          <h2>
            {fmtDate(cell.start)} – {fmtDate(cell.last)}
          </h2>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      <textarea
        className="note"
        value={text}
        maxLength={4000}
        placeholder={future ? "A plan, a hope, a reminder for this week…" : "What mattered this week?"}
        onChange={(e) => {
          setText(e.target.value);
          setSaved("idle");
        }}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && dirty) save();
        }}
      />
      <div className="cell-actions">
        <form
          className="inline-add"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!moment.trim()) return;
            await store.saveEvent({
              id: newId(),
              title: moment.trim().slice(0, 80),
              kind: "milestone",
              start: cell.start,
              end: null,
              color: CHAPTER_COLORS[store.data.events.length % CHAPTER_COLORS.length],
            });
            setMoment("");
          }}
        >
          <input value={moment} onChange={(e) => setMoment(e.target.value)} placeholder="Mark a moment, e.g. Moved to Berlin" maxLength={80} aria-label="Moment title" />
          <button className="btn" disabled={!moment.trim()}>
            Add
          </button>
        </form>
        <div className="save-row">
          <span className="muted small" aria-live="polite">
            {saved === "saving" ? "Saving…" : saved === "saved" ? "Saved" : dirty ? "Unsaved" : ""}
          </span>
          <button className="btn primary" onClick={save} disabled={!dirty || saved === "saving"}>
            Save note
          </button>
        </div>
      </div>
    </section>
  );
}
