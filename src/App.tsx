import { useEffect, useMemo, useState } from "react";
import { Compare } from "./components/Compare";
import { Countdowns } from "./components/Countdowns";
import { Settings, SignIn } from "./components/Dialogs";
import { Journal } from "./components/Journal";
import { LifeGrid } from "./components/LifeGrid";
import { Overview } from "./components/Overview";
import { PosterView } from "./components/PosterView";
import { ProfileForm } from "./components/ProfileForm";
import { Share } from "./components/Share";
import { TABLES } from "./lib/countries";
import { UNITS, expectedEnd, lifeStats, todayIso, type Unit } from "./lib/life";
import { needsEmailConfirmation, useAuth, useStore } from "./lib/store";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "journal", label: "Journal" },
  { id: "countdowns", label: "Countdowns" },
  { id: "compare", label: "Compare" },
  { id: "share", label: "Share" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const pref = (k: string, fallback: string) => {
  try {
    return localStorage.getItem(k) ?? fallback;
  } catch {
    return fallback;
  }
};
const remember = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    // ignore
  }
};

function tabFromHash(): Tab {
  const h = location.hash.slice(1);
  return TABS.some((t) => t.id === h) ? (h as Tab) : "overview";
}

export function App() {
  const posterId = new URLSearchParams(location.search).get("p");
  if (posterId) return <PosterView id={posterId} />;
  return <Main />;
}

function Main() {
  const auth = useAuth();
  const store = useStore(auth);
  const user = auth.status === "signedIn" ? auth.user : null;
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [unit, setUnitState] = useState<Unit>(() => {
    const u = pref("life:unit", "weeks");
    return (UNITS as string[]).includes(u) ? (u as Unit) : "weeks";
  });
  const [theme, setThemeState] = useState(() => pref("life:theme", "auto"));
  const [energy, setEnergyState] = useState(() => pref("life:energy", "on") === "on");
  const [rings, setRingsState] = useState(() => pref("life:rings", "off") === "on");
  const [dialog, setDialog] = useState<"signin" | "settings" | "confirm-email" | null>(() => (needsEmailConfirmation() ? "confirm-email" : null));
  const [today, setToday] = useState(todayIso);

  useEffect(() => {
    const on = () => setTab(tabFromHash());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);

  // Roll over at midnight without a reload.
  useEffect(() => {
    const id = setInterval(() => setToday(todayIso()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (theme === "auto") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Repaint the canvas when the system theme flips.
  const [systemDark, setSystemDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => setSystemDark(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const themeKey = `${theme}-${systemDark}`;

  const profile = store.data.profile;
  const stats = useMemo(() => (profile ? lifeStats(profile.birthDate, expectedEnd(TABLES, profile, today), today) : null), [profile, today]);

  const go = (t: Tab) => {
    history.replaceState(null, "", t === "overview" ? location.pathname + location.search : `#${t}`);
    setTab(t);
    scrollTo({ top: 0 });
  };
  const setUnit = (u: Unit) => {
    setUnitState(u);
    remember("life:unit", u);
  };
  const setEnergy = (on: boolean) => {
    setEnergyState(on);
    remember("life:energy", on ? "on" : "off");
  };
  const setRings = (on: boolean) => {
    setRingsState(on);
    remember("life:rings", on ? "on" : "off");
  };
  const cycleTheme = () => {
    const next = theme === "auto" ? (systemDark ? "light" : "dark") : "auto";
    setThemeState(next);
    remember("life:theme", next);
  };

  // Returning account holders wait for Firebase; first-time visitors see the welcome form at once.
  useEffect(() => {
    if (auth.status === "signedIn") remember("life:had-account", "1");
    if (auth.status === "signedOut") {
      try {
        localStorage.removeItem("life:had-account");
      } catch {
        // ignore
      }
    }
  }, [auth.status]);
  const loading = auth.status === "loading" ? !profile && pref("life:had-account", "") === "1" : !store.ready;

  return (
    <>
      <header className="top">
        <a className="brand" href="/" aria-label="Life, home">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="3" width="5" height="5" rx="1.2" fill="currentColor" />
            <rect x="9.5" y="3" width="5" height="5" rx="1.2" fill="currentColor" />
            <rect x="16" y="3" width="5" height="5" rx="1.2" fill="currentColor" opacity=".35" />
            <rect x="3" y="9.5" width="5" height="5" rx="1.2" fill="currentColor" opacity=".35" />
            <rect x="9.5" y="9.5" width="5" height="5" rx="1.2" fill="var(--accent)" />
            <rect x="16" y="9.5" width="5" height="5" rx="1.2" fill="currentColor" opacity=".35" />
            <rect x="3" y="16" width="5" height="5" rx="1.2" fill="currentColor" opacity=".35" />
            <rect x="9.5" y="16" width="5" height="5" rx="1.2" fill="currentColor" opacity=".35" />
            <rect x="16" y="16" width="5" height="5" rx="1.2" fill="currentColor" opacity=".35" />
          </svg>
          Life
        </a>
        {profile && (
          <nav className="tabs" aria-label="Sections">
            {TABS.map((t) => (
              <a
                key={t.id}
                href={`#${t.id}`}
                aria-current={tab === t.id ? "page" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  go(t.id);
                }}
              >
                {t.label}
              </a>
            ))}
          </nav>
        )}
        <div className="top-actions">
          <button className="icon-btn" onClick={cycleTheme} aria-label={`Theme: ${theme}. Switch theme`} title={`Theme: ${theme}`}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" />
            </svg>
          </button>
          {profile && (
            <button className="icon-btn" onClick={() => setDialog("settings")} aria-label="Settings">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                <circle cx="5.5" cy="4.5" r="1.6" fill="var(--bg)" stroke="currentColor" strokeWidth="1.3" />
                <circle cx="10.5" cy="8" r="1.6" fill="var(--bg)" stroke="currentColor" strokeWidth="1.3" />
                <circle cx="6.5" cy="11.5" r="1.6" fill="var(--bg)" stroke="currentColor" strokeWidth="1.3" />
              </svg>
            </button>
          )}
          {user ? (
            <button className="avatar" onClick={() => setDialog("settings")} aria-label="Account">
              {user.photo ? <img src={user.photo} alt="" referrerPolicy="no-referrer" /> : (user.email ?? "?")[0].toUpperCase()}
            </button>
          ) : (
            auth.status === "signedOut" && (
              <button className="btn small" onClick={() => setDialog("signin")}>
                Sign in
              </button>
            )
          )}
        </div>
      </header>

      <main className="page">
        {loading ? (
          <div className="loading" aria-live="polite">
            <span className="pulse" />
            Opening your life…
          </div>
        ) : !profile || !stats ? (
          <Welcome onStart={(p) => store.setProfile(p)} today={today} theme={themeKey} onSignIn={() => setDialog("signin")} signedIn={!!user} />
        ) : tab === "journal" ? (
          <Journal store={store} stats={stats} />
        ) : tab === "countdowns" ? (
          <Countdowns store={store} stats={stats} />
        ) : tab === "compare" ? (
          <Compare stats={stats} events={store.data.events} />
        ) : tab === "share" ? (
          <Share
            store={store}
            name={profile.name || user?.name || ""}
            data={{ birth: stats.birth, end: stats.end, today, events: store.data.events }}
            signedIn={!!user}
            onSignIn={() => setDialog("signin")}
          />
        ) : (
          <Overview
            profile={profile}
            stats={stats}
            store={store}
            unit={unit}
            setUnit={setUnit}
            theme={themeKey}
            energy={energy}
            rings={rings}
            signedIn={!!user}
            onEditProfile={() => setDialog("settings")}
            onSignIn={() => setDialog("signin")}
          />
        )}
      </main>

      <footer className="foot">
        <span>Life expectancy: {TABLES.source}. An average, not a forecast.</span>
        <a href="https://app.beanroti.com">More beanroti apps</a>
      </footer>

      {dialog === "signin" && <SignIn onClose={() => setDialog(null)} />}
      {dialog === "confirm-email" && <SignIn confirmEmail onClose={() => setDialog(null)} />}
      {dialog === "settings" && <Settings store={store} user={user} energy={energy} setEnergy={setEnergy} rings={rings} setRings={setRings} onClose={() => setDialog(null)} />}
    </>
  );
}

function Welcome({
  onStart,
  today,
  theme,
  onSignIn,
  signedIn,
}: {
  onStart: (p: import("./lib/life").Profile) => void;
  today: string;
  theme: string;
  onSignIn: () => void;
  signedIn: boolean;
}) {
  // A sample 35-year-old's grid sits behind the question as a preview.
  const birth = `${Number(today.slice(0, 4)) - 35}${today.slice(4)}`;
  const end = `${Number(today.slice(0, 4)) + 45}${today.slice(4)}`;
  return (
    <div className="welcome">
      <section className="welcome-copy">
        <div className="caps">A lifetime tracker</div>
        <h1>How much of your life have you lived?</h1>
        <p className="sentence muted">Every week of a life fits on one page. See yours: the weeks behind you, the weeks ahead, and what you fill them with.</p>
        <ProfileForm initial={null} submitLabel="Show my life" onSubmit={onStart} />
        {!signedIn && (
          <p className="muted small">
            Been here before?{" "}
            <button className="link" onClick={onSignIn}>
              Sign in
            </button>
          </p>
        )}
      </section>
      <section className="welcome-art" aria-hidden="true">
        <LifeGrid birth={birth} end={end} today={today} unit="weeks" events={[]} theme={theme} label="Sample life grid" />
      </section>
    </div>
  );
}
