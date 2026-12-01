# Life

A lifetime tracker at **https://life.beanroti.com**: days lived and days left, your life as a grid of days, weeks, months or years, with chapters, moments, weekly notes, countdowns and a shareable poster.

- Frontend: React 19 + Vite, deployed to GitHub Pages by `.github/workflows/deploy.yml`.
- Backend: Firebase project `beanroti-life` (Auth with Google and email link; Firestore).
- Life expectancy: WHO Global Health Observatory life tables (remaining years by age, sex and country), built into `src/data/lifeTables.json` by `scripts/build-life-tables.py`.

```bash
npm install
npm run dev
npm test && npm run build
npm run deploy:firebase   # Firestore rules + auth providers
```

Signed out, data stays in the browser (localStorage). Signing in moves it to `users/{uid}` and `users/{uid}/notes/{age-week}`. Published posters live at `posters/{id}` and are readable by anyone with the link.
