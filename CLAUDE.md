# CLAUDE.md

Life: a lifetime tracker at life.beanroti.com. React 19 + Vite on GitHub Pages; Firebase project `beanroti-life` (account southcheekaungkhant@gmail.com) for Auth (Google + email link) and Firestore.

## Rules

- Date and lifespan maths live in `src/lib/life.ts`; grid geometry in `src/lib/grid.ts`. Both are tested in `tests/`. Components only format and draw.
- Dates are calendar dates ("YYYY-MM-DD") in UTC. Week cells restart on each birthday; note keys are "age-week" (0-based).
- Colours are CSS tokens in `src/styles.css` (light and dark). The poster has its own two themes in `src/lib/poster.ts`. No cream, orange or yellow.
- A new stored field needs `firestore.rules` updated (`hasOnly` lists) and `npm run deploy:firebase`.
- Check 375px width and dark mode. Use the GitHub account `socheek-del`.
- For design-related tasks, check Mobbin unless the owner says otherwise. Explore references across domains and combine useful ideas when appropriate.

## Verify

```bash
npm test && npm run build
```

## Delivery

Push to `main` deploys via GitHub Actions. Confirm https://life.beanroti.com serves the new build, and that the app is listed on app.beanroti.com.
