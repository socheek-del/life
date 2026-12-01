import { useEffect, useRef, useState } from "react";
import { todayIso } from "../lib/life";
import { drawPoster, type PosterTheme } from "../lib/poster";
import { loadPoster, type Poster } from "../lib/store";

export function PosterView({ id }: { id: string }) {
  const [poster, setPoster] = useState<Poster | null | "missing">(null);
  const [theme, setTheme] = useState<PosterTheme>(() => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    loadPoster(id)
      .then((p) => setPoster(p ?? "missing"))
      .catch(() => setPoster("missing"));
  }, [id]);

  useEffect(() => {
    if (canvas.current && poster && poster !== "missing") {
      drawPoster(canvas.current, { ...poster, today: todayIso() }, theme);
      document.title = `${poster.name ? `${poster.name}'s` : "A"} life in weeks`;
    }
  }, [poster, theme]);

  return (
    <main className="poster-page">
      {poster === null && <p className="muted">Loading…</p>}
      {poster === "missing" && (
        <div className="empty-state">
          <h1>This poster isn't shared any more.</h1>
          <p className="muted">Its owner may have stopped sharing it.</p>
        </div>
      )}
      {poster && poster !== "missing" && (
        <>
          <div className="poster-preview standalone">
            <canvas ref={canvas} role="img" aria-label={`${poster.name ?? "Someone"}'s life in weeks`} />
          </div>
          <div className="segmented" role="radiogroup" aria-label="Poster version">
            {(["light", "dark"] as const).map((t) => (
              <button key={t} role="radio" aria-checked={theme === t} className={theme === t ? "on" : ""} onClick={() => setTheme(t)}>
                {t === "light" ? "Light" : "Dark"}
              </button>
            ))}
          </div>
        </>
      )}
      <a className="btn primary" href="/">
        See your own life in weeks
      </a>
    </main>
  );
}
