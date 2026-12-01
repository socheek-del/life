import { useEffect, useRef, useState } from "react";
import { drawPoster, type PosterData, type PosterTheme } from "../lib/poster";
import type { Store } from "../lib/store";

interface Props {
  store: Store;
  data: Omit<PosterData, "name">;
  name: string;
  signedIn: boolean;
  onSignIn: () => void;
}

export function Share({ store, data, name, signedIn, onSignIn }: Props) {
  const [theme, setTheme] = useState<PosterTheme>("light");
  const [showName, setShowName] = useState(!!name);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const shareId = store.data.shareId;
  const link = shareId ? `${location.origin}/?p=${shareId}` : "";
  const poster: PosterData = { ...data, name: showName && name ? name : null };

  useEffect(() => {
    if (canvas.current) drawPoster(canvas.current, poster, theme);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, showName, data.birth, data.end, data.today, data.events, name]);

  const download = () => {
    canvas.current?.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `life-in-weeks-${theme}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      setMsg("Poster downloaded.");
    }, "image/png");
  };

  const publish = async () => {
    setBusy(true);
    setMsg("");
    try {
      const id = await store.publishPoster({ name: poster.name, birth: data.birth, end: data.end, events: data.events });
      const url = `${location.origin}/?p=${id}`;
      await navigator.clipboard?.writeText(url).catch(() => {});
      setMsg(shareId ? "Link updated with your latest grid." : "Link created and copied.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel share" aria-labelledby="share-h">
      <div className="poster-preview">
        <canvas ref={canvas} role="img" aria-label="Poster preview: your life in weeks" />
      </div>
      <div className="share-side">
        <h2 id="share-h">Share your life in weeks</h2>
        <p className="muted">A portrait poster of every week, coloured by your chapters. Download it, or publish a link anyone can open.</p>

        <div className="field">
          <span>Version</span>
          <div className="segmented" role="radiogroup" aria-label="Poster version">
            {(["light", "dark"] as const).map((t) => (
              <button key={t} role="radio" aria-checked={theme === t} className={theme === t ? "on" : ""} onClick={() => setTheme(t)}>
                {t === "light" ? "Light" : "Dark"}
              </button>
            ))}
          </div>
        </div>
        <label className="check">
          <input type="checkbox" checked={showName} disabled={!name} onChange={(e) => setShowName(e.target.checked)} />
          <span>{name ? `Show my name (${name})` : "Add a name in Settings to show it"}</span>
        </label>

        <button className="btn primary wide" onClick={download}>
          Download PNG
        </button>

        <hr />
        <div className="caps">Public link</div>
        {!signedIn ? (
          <>
            <p className="muted small">Sign in to publish a link. The link shows the poster only, never your notes.</p>
            <button className="btn wide" onClick={onSignIn}>
              Sign in to share
            </button>
          </>
        ) : shareId ? (
          <>
            <div className="copy-row">
              <input readOnly value={link} aria-label="Share link" onFocus={(e) => e.target.select()} />
              <button
                className="btn"
                onClick={async () => {
                  await navigator.clipboard?.writeText(link).catch(() => {});
                  setMsg("Link copied.");
                }}
              >
                Copy
              </button>
            </div>
            <p className="muted small">Shows your birth month, expected end and chapter names as of the last update. Notes stay private.</p>
            <div className="actions">
              <button className="btn danger-ghost" disabled={busy} onClick={() => store.unpublishPoster().then(() => setMsg("Link removed."))}>
                Stop sharing
              </button>
              <span className="spacer" />
              <button className="btn" disabled={busy} onClick={publish}>
                Update link
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="muted small">Publishes this poster (birth month, expected end, chapter names). Notes and countdowns stay private.</p>
            <button className="btn wide" disabled={busy} onClick={publish}>
              {busy ? "Publishing…" : "Create link"}
            </button>
          </>
        )}
        <p className="muted small" aria-live="polite">
          {msg}
        </p>
      </div>
    </section>
  );
}
