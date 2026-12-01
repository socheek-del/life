# Progress and handoff

Paused 2026-12-01 at the owner's request. Resume from "Next up".

## Done

- **App built and pushed** (`main`, socheek-del/life):
  - Welcome form: birthday, country, life table and optional own lifespan.
  - Overview: big numbers, life grid in days, weeks, months or years, stat cards, chapters and moments.
  - Week panel: a note plus "mark a moment".
  - Journal, Countdowns (featured ring plus cards), Share (canvas poster, light and dark, PNG download, public link at `?p=<id>`).
  - Settings, including deleting the account and data.
  - Light and dark themes.
- **Data:** stays in the browser while signed out, and moves to Firestore on first sign-in.
- **Tests:** 27 pass (`tests/life.test.ts`, `tests/grid.test.ts`). `npm run build` is clean. A local Playwright flow passed: onboarding, unit switch, tooltip, note, moment, journal and reload persistence.
- **Firebase `beanroti-life`:**
  - Firestore rules deployed (`npm run deploy:firebase`).
  - Google and email/password providers enabled, plus email-link sign-in (`signIn.email.passwordRequired = false`).
  - Authorised domains: life.beanroti.com and localhost.
  - These last two were set through the Identity Toolkit admin API using the firebase-tools login. `firebase.json` cannot express them.
- **Life tables:** WHO GHO `LIFE_0000000035` (2019, pre-pandemic), 186 countries, interpolated by age. Built by `scripts/build-life-tables.py`.
- **Design references:** Mobbin (via the Mobbin MCP, run through a headless `claude -p` because the plugin's tools did not load in the interactive session). Borrowed from:
  - Open: big thin numbers with small capital labels.
  - Atoms: the explanatory sentence.
  - Numo and WHOOP: the grid with a ring on today.
  - one year: day dots.
  - Flodesk and MacroFactor: countdowns.
  - Descript and Cal AI: sign-in.
  - Meetup: light and dark posters.
- **GitHub Pages:** builds from the workflow, with custom domain life.beanroti.com.
- **Cloudflare:** CNAME `life` → `socheek-del.github.io`, DNS only.

## Not finished

1. **HTTPS: fixed.** GitHub approved the certificate after restarting custom-domain provisioning; HTTPS enforcement is enabled, HTTPS returns 200, and HTTP redirects to HTTPS.
2. **app.beanroti.com listing (not published):** add this entry to chaturanga `apps/beanroti/web/public/apps.json` after the FIRE entry, push it, then copy it into the Melon caddy-proxy container at `/data/sites/app/apps.json`. The prerequisite is now met: https://life.beanroti.com returns 200. Another session has unpushed Club work in `~/coding/chaturanga`, so use a worktree from `origin/main` rather than that checkout.
   ```json
   { "host": "life.beanroti.com", "url": "https://life.beanroti.com/", "name": "Life",
     "description": "A lifetime tracker: days lived, days left, your life in weeks with chapters, notes and countdowns.",
     "category": "Personal", "signIn": true, "icon": "https://life.beanroti.com/favicon.svg",
     "source": "github-pages", "service": "socheek-del/life", "up": true }
   ```
3. **Live sign-in not yet tested** against the deployed site (Google popup, email link, first-sign-in migration, poster publish and read).

## Continued work (2026-12-01)

- Replaced Instrument Serif with Inter and IBM Plex Mono, including the poster, and changed the hero sentence into a percentage readout.
- Added Grid, Decades, Timeline and Ahead views. Decades shows progress and overlapping chapters; Timeline maps chapters and milestones; Ahead offers approximate occasions at a chosen frequency, weeks/weekends, a birthday prompt and future ages. WHO remaining-life-expectancy data does not contain the survival probabilities needed for a survival curve.
- `npm test` (29 tests) and `npm run build` pass. Playwright checked view switching and the frequency input at 375px in light and dark modes, with no page errors or horizontal overflow.
- HTTPS is working and enforced after restarting GitHub Pages certificate provisioning. The app listing and live sign-in checks remain to be done. The UI changes are ready to deploy.

## Energy and new views (2026-12-01)

- **Energy overlay** (Settings → "Energy overlay", stored in localStorage `life:energy`, default on): tints the Grid (wash plus ahead-cell tint per year of age), Decades columns, Timeline axis/tracks and the One-day bar by typical energy, which is the mean of physical capacity and learning speed.
- **Model** in `src/lib/energy.ts` (tested in `tests/energy.test.ts`):
  - Capacity curves: physical, from Fleg 2005 (VO₂max) and Volpi 2004; learning, from Hartshorne & Germine 2015 and Salthouse 2009; knowledge, from Hartshorne & Germine 2015.
  - Healthy horizon = lifespan − (LE at 60 − HALE at 60), using WHO HALE data in `src/data/healthyYears.json` (`scripts/build-healthy-years.py`).
  - Time budget from ATUS 2023.
  - Age windows: language (Hartshorne/Tenenbaum/Pinker 2018), medicine (AAMC), physical peak (Fiatarone 1990), founding (Azoulay 2020), mentoring.
- **New views:**
  - **One day:** life compressed into 24 hours, plus the one-year equivalent and when the healthy evening ends.
  - **Energy:** capacity chart with "you", the healthy-years readout, and windows showing healthy years of use if you start now.
  - **Free time:** remaining years split into sleep, work, upkeep, travel and free time, including free years in good health and an adjustable retirement age.
- The view choice persists in `life:view`. On mobile, the view switch wraps.
- The hero ring (life %) was removed because it barely moved day to day. In its place there is an advanced **Life clock** view: concentric live rings for life, decade, year, month, week, day, hour, minute and second (`src/lib/rings.ts`, `src/components/LifeClock.tsx`). It is hidden until Settings → "Life clock" is on (localStorage `life:rings`, default off).
- 45 tests and the build pass. Playwright checked 1280 light and 375 dark: no page errors and no overflow.

## Compare tab and pinned views (2026-12-01, built, not yet deployed)

- **Compare** tab (top nav, not on the Overview): 17 historic lives in `src/data/people.ts`, mixing early peaks with late bloomers. Ages are checked against birth and death years in `tests/compare.test.ts`; the logic is in `src/lib/compare.ts`.
  - The chart lines rows up by age with a "your age" line through them; the owner's own milestones appear as diamonds.
  - "At {age}" cards show what each person had done by that age and what came next.
  - Picks are stored in localStorage `life:compare`, with filters for All, Early peaks and Late bloomers.
- **Pin a view:** the pin button next to "Life, in perspective" stores `life:pinned-view`. A pinned view always opens first; otherwise the last view used opens.
- 49 tests and the build pass. Playwright checked 1280 light and 375 dark, including pinning across a reload. The changes are uncommitted: auto mode blocked the push to `main`.

## Original next up (owner requests, 2026-12-01)

1. **Fonts: make it feel like a statistics app, not a newspaper.**
   - Drop Instrument Serif everywhere: the hero sentence, welcome h1, panel titles, goal dates, modal titles and the poster title in `src/lib/poster.ts`.
   - Use a data-oriented sans with tabular figures, for example Inter or Inter Tight for the UI, and a mono or grotesk for numbers (JetBrains Mono, IBM Plex Mono, or Inter with `tnum`).
   - Restyle the "You have lived 42% …" sentence as a stat readout: a label plus a big value, not editorial italics.
   - Check Mobbin for analytics and statistics apps first (Plausible, Mintlify, Oura and WHOOP patterns were already found).
2. **New visualisations, because thousands of blocks are hard to read.** Add view options grounded in research on how people perceive time and mortality. Each should land one message. Candidates to evaluate:
   - **Remaining time in things you value:** "≈ 40 more summers", "≈ 1,900 more weekends", "≈ 600 more visits with your parents if you see them N times a year". This is "The Tail End" idea (Tim Urban). Finite counts of meaningful units are more motivating than raw days.
   - **One proportion bar or donut:** lived, sleep, work, commute and free time ahead. Shows how little discretionary time is left; based on time-use surveys (e.g. ATUS).
   - **Life-stage timeline:** a horizontal axis with chapters as bands, today as a line and milestones as diamonds (Miro pattern). One line instead of 4,000 cells.
   - **"Where you are" curve:** survival probability by age from the same WHO tables, with the owner's position on it. Factual, not alarmist.
   - **Seasons or decades summary:** about 9 big tiles, each a decade with % complete and its chapters (chunking: 7±2 items).
   - **Next-milestone framing:** the fresh-start effect (Dai, Milkman and Riis, 2014). Days until next birthday, decade or year, with a prompt to set an intention.
   - **Future-self framing:** age in 5, 10 or 20 years, and what fits before then (Hershfield's future-self continuity research).
   - Keep tone humane: mortality-salience research (terror management theory) suggests framing on meaning and choices, not dread.
   - Add a "Views" switch next to the unit switch, and keep the grid as one option.

## Verify

```bash
npm test && npm run build
```
