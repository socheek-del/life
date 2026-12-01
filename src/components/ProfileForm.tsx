import { useState } from "react";
import { COUNTRIES, TABLES, guessCountry } from "../lib/countries";
import { completedMonths, completedYears, expectedEnd, exactAge, isValidIso, todayIso, type Profile, type Sex } from "../lib/life";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

interface Props {
  initial: Profile | null;
  submitLabel: string;
  onSubmit: (p: Profile) => void;
  onCancel?: () => void;
  compact?: boolean;
}

export function ProfileForm({ initial, submitLabel, onSubmit, onCancel, compact }: Props) {
  const today = todayIso();
  const thisYear = Number(today.slice(0, 4));
  const [y0, m0, d0] = initial?.birthDate.split("-") ?? ["", "", ""];
  const [year, setYear] = useState(y0);
  const [month, setMonth] = useState(m0 ? String(Number(m0)) : "");
  const [day, setDay] = useState(d0 ? String(Number(d0)) : "");
  const [name, setName] = useState(initial?.name ?? "");
  const [country, setCountry] = useState(initial?.country ?? guessCountry());
  const [sex, setSex] = useState<Sex>(initial?.sex ?? "x");
  const [useTarget, setUseTarget] = useState(!!initial?.targetAge);
  const [target, setTarget] = useState(String(initial?.targetAge ?? 90));

  const iso = year && month && day ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}` : "";
  const valid = isValidIso(iso) && iso <= today && Number(year) > thisYear - 125;
  const targetN = Number(target);
  const targetOk = !useTarget || (Number.isFinite(targetN) && targetN >= 1 && targetN <= 125 && (!valid || targetN > exactAge(iso, today)));
  const profile: Profile | null = valid
    ? { name: name.trim().slice(0, 60), birthDate: iso, country, sex, targetAge: useTarget && targetOk ? Math.round(targetN) : null }
    : null;
  const estimate = valid ? exactAge(iso, expectedEnd(TABLES, { ...profile!, targetAge: null }, today)) : null;

  const ageText = valid
    ? (() => {
        const y = completedYears(iso, today);
        const m = completedMonths(iso, today) - y * 12;
        return `${y} year${y === 1 ? "" : "s"}${m ? `, ${m} month${m === 1 ? "" : "s"}` : ""} old`;
      })()
    : iso && !isValidIso(iso)
      ? "That date doesn't exist"
      : iso > today
        ? "That's in the future"
        : "";

  return (
    <form
      className={`profile-form${compact ? " compact" : ""}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (profile && targetOk) onSubmit(profile);
      }}
    >
      <fieldset>
        <legend>
          Birthday {ageText && <span className={valid ? "live" : "live warn"}>· {ageText}</span>}
        </legend>
        <div className="dob">
          <select aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)} required>
            <option value="">Month</option>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
          <select aria-label="Day" value={day} onChange={(e) => setDay(e.target.value)} required>
            <option value="">Day</option>
            {Array.from({ length: 31 }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
          <select aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)} required>
            <option value="">Year</option>
            {Array.from({ length: 121 }, (_, i) => thisYear - i).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </fieldset>

      <div className="form-row">
        <label className="field">
          <span>Country</span>
          <select value={country} onChange={(e) => setCountry(e.target.value)}>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <div className="field">
          <span id="sex-label">Life table</span>
          <div className="segmented" role="radiogroup" aria-labelledby="sex-label">
            {(
              [
                ["f", "Female"],
                ["m", "Male"],
                ["x", "Both"],
              ] as const
            ).map(([v, l]) => (
              <button key={v} type="button" role="radio" aria-checked={sex === v} className={sex === v ? "on" : ""} onClick={() => setSex(v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      <label className="check">
        <input type="checkbox" checked={useTarget} onChange={(e) => setUseTarget(e.target.checked)} />
        <span>
          Use my own lifespan instead
          {estimate !== null && !useTarget && <span className="muted"> · the tables expect about {Math.round(estimate)} years</span>}
        </span>
      </label>
      {useTarget && (
        <label className="field narrow">
          <span>Live to age</span>
          <input type="number" inputMode="numeric" min={1} max={125} value={target} onChange={(e) => setTarget(e.target.value)} aria-invalid={!targetOk} />
        </label>
      )}

      {compact && (
        <label className="field">
          <span>Name on your poster (optional)</span>
          <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
        </label>
      )}

      <p className="privacy">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 1.5 3 3.5v4c0 3.2 2.1 5.6 5 7 2.9-1.4 5-3.8 5-7v-4z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
        Your birthday stays private. It is only shown if you publish a poster.
      </p>

      <div className="actions">
        {onCancel && (
          <button type="button" className="btn ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="btn primary" disabled={!profile || !targetOk}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
