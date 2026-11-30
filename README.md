# Ritual — Offline-First Habit Tracker

Ritual is a private, installable habit tracker built as an offline-first Progressive Web App. It uses IndexedDB as the local source of truth, so checking a habit never waits for a network request and still works after a reload in airplane mode.

The interface follows the **Ritual** visual direction from the supplied Stitch design: Forest Sage, warm surfaces, rounded cards, touch-friendly controls, and a focused mobile bottom navigation. All fonts, icons, and application assets are bundled locally.

> **Repository setup:** the recommended repository name is `ritual-habit-tracker`. After creating it on GitHub, replace `YOUR_USERNAME` in the demo and CI links below.

[**Live demo**](https://YOUR_USERNAME.github.io/ritual-habit-tracker/) · [Design notes](docs/design.md) · [Architecture decisions](docs/decisions.md)

![CI](https://github.com/YOUR_USERNAME/ritual-habit-tracker/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

## Screenshots

| Desktop                                                       | Mobile                                                    |
| ------------------------------------------------------------- | --------------------------------------------------------- |
| ![Ritual desktop dashboard](docs/assets/ritual-dashboard.png) | ![Ritual mobile dashboard](docs/assets/ritual-mobile.png) |

## Features

- Create, edit, archive, and restore habits with undo.
- Daily, specific-weekday, and `N` times per week schedules.
- Large completion controls with current-week and past-day check-ins.
- Current streak, longest streak, and 7/30-day completion rates.
- A dependency-free SVG heatmap and weekday activity breakdown.
- JSON export plus validated merge or overwrite import.
- Dark mode, friendly empty states, keyboard focus, and accessible dialogs.
- Installable PWA with an app manifest, local icons, and service-worker precaching.
- Offline reload support and an in-app “Versi baru tersedia” update prompt.
- Persistent-storage request and clear backup guidance for browser storage limits.

Accounts, cloud synchronization, and push notifications are intentionally outside the MVP. Reminders appear only inside the app.

## Architecture

```text
React UI
   │  reads and writes
   ▼
Repositories ───────────────┐
   │                        │
   ▼                        ▼
Dexie / IndexedDB      Zod backup validation

Pure domain functions
   ├─ local YYYY-MM-DD calendar arithmetic
   ├─ due-date and weekly-target rules
   ├─ current and longest streaks
   └─ completion-rate calculations
```

The database is the source of truth. Components use `useLiveQuery` through a small snapshot hook and never import Dexie directly. All database access is isolated in `src/repositories/`.

### Data model

| Entity       | Important fields                                                        |
| ------------ | ----------------------------------------------------------------------- |
| `Habit`      | UUID, name, color, frequency, target, start date, timestamps, archive   |
| `Completion` | UUID, habit ID, local `YYYY-MM-DD` date, timestamps, soft-delete marker |
| `Settings`   | Key/value pairs stored locally                                          |

Dates are calendar strings rather than UTC timestamps, so changing the device timezone does not move a check-in to another day. Streaks are derived from completions instead of stored as counters, which keeps edits, undo, and imports consistent.

## Why offline-first?

- **Instant interaction:** reads and writes go straight to IndexedDB.
- **Resilience:** the app shell and lazy-loaded screens are precached by Workbox.
- **Privacy:** habit data stays in the browser; there is no account or analytics backend.
- **Portability:** JSON export provides a human-readable backup that can be validated before import.
- **Future sync readiness:** UUIDs, timestamps, soft deletes, and the repository boundary make a later outbox/sync layer possible without rewriting the UI.

Browser storage is not permanent storage. Private browsing, site-data clearing, storage pressure, or long periods without opening an iOS PWA can remove local data. Use **Data & Pengaturan → Export** regularly and use **Add to Home Screen** on iOS.

## Tech stack

| Area           | Choice                                  |
| -------------- | --------------------------------------- |
| UI             | React 19, Vite 7, TypeScript strict     |
| Styling        | Tailwind CSS 4 with local design tokens |
| Local database | Dexie 4 / IndexedDB                     |
| Validation     | Zod 4                                   |
| Offline        | `vite-plugin-pwa` and Workbox           |
| Unit tests     | Vitest and `fake-indexeddb`             |
| E2E tests      | Playwright / Chromium                   |
| Deployment     | GitHub Actions and GitHub Pages         |

## Run locally

```bash
npm ci
npm run dev
npm test
```

Run the test command in a second terminal while the dev server is running. Vite prints the local URL, normally `http://localhost:5173`.

### Verify the production PWA

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts the built app, exercises the main flows, goes offline, reloads the page, and confirms that the habit data remains available.

## Main user flows

1. **Add:** open **Kebiasaan**, choose **Kebiasaan baru**, enter a name of 1–50 characters, select a color and frequency, then save.
2. **Complete:** open **Hari Ini** and press the large check control. The repository creates or soft-deletes the completion atomically.
3. **Review history:** choose a past day in the current week. Future days are disabled.
4. **Edit or archive:** use the habit card actions. Archiving asks for confirmation and offers undo.
5. **Inspect progress:** open **Statistik** to see domain-derived streaks, rates, a 90-day heatmap, and weekday activity.
6. **Back up:** export JSON from **Pengaturan**.
7. **Restore:** select a JSON file, inspect its summary, then choose merge or overwrite. Overwrite requires a second confirmation.

### Frequency semantics

- **Daily:** one completion is expected on each day from the habit’s start date.
- **Specific days:** only the selected weekdays are due.
- **Weekly:** any `N` days in the Monday–Sunday week count toward the target. Partial first/last weeks are prorated to available days.
- An unfinished current daily due date or current week does not erase the previous streak; a missed completed period does.

## PWA and offline checks

- The service worker is disabled in development and generated only for production builds.
- The manifest includes 192px, 512px, and maskable icons.
- `navigator.storage.persist()` is requested on first use when the browser supports it.
- The E2E suite waits for an active service worker, checks a habit, enables offline mode, reloads, and verifies the saved state.
- Lazy-loaded routes are precached, so navigation remains available offline.

## Deploy to GitHub Pages

1. Create a GitHub repository named `ritual-habit-tracker` and push the `main` branch.
2. In **Settings → Pages**, choose **GitHub Actions** as the source.
3. Replace `YOUR_USERNAME` in this README with your GitHub username.
4. Open the **Actions** tab and wait for the CI/CD workflow to finish.

The workflow runs lint, type checking, unit tests, a production build, Playwright E2E tests, then rebuilds with:

```bash
VITE_BASE_PATH=/<repository-name>/
```

HashRouter is used for client routes, so direct GitHub Pages URLs do not require a custom `404.html`. The workflow deploys the resulting `dist/` directory with the official Pages actions.

## Verification

Verified on the production preview build:

| Check                        | Result                                         |
| ---------------------------- | ---------------------------------------------- |
| ESLint                       | Pass                                           |
| TypeScript strict type check | Pass                                           |
| Unit tests                   | 35 passed across 6 files                       |
| Playwright E2E               | 4 passed, including offline reload             |
| Production build             | Pass; service worker and manifest built        |
| GitHub Pages subpath build   | Pass; assets and service-worker scope verified |
| Production dependency audit  | 0 vulnerabilities                              |
| Lighthouse performance       | 98                                             |
| Lighthouse accessibility     | 100                                            |
| Lighthouse best practices    | 100                                            |
| Lighthouse SEO               | 100                                            |

Lighthouse 13 no longer exposes a standalone PWA category. Installability is therefore covered by the manifest/service-worker build, local icons, and the Playwright offline test rather than a PWA category score. Lighthouse results can vary by machine and network conditions.

## Project structure

```text
src/
├── components/       # shared UI, dialogs, navigation, PWA and toast providers
├── db/               # versioned Dexie schema and migration
├── domain/           # pure date, schedule, streak, and rate functions
├── hooks/            # live data, theme, storage, online, and PWA state
├── pages/            # Today, Habits, Statistics, and Settings screens
├── repositories/     # the only database access boundary
├── validation.ts     # Zod schemas for forms and backup files
└── ...
e2e/                  # Playwright interaction and offline tests
docs/                 # design tokens, screenshots, and architecture decisions
public/               # local icons, manifest assets, and robots.txt
```

## Design and accessibility

The Stitch design direction and screen mapping are documented in [docs/design.md](docs/design.md). Remote Stitch/CDN assets were intentionally replaced with bundled SVG icons, compiled CSS, and system-font fallbacks.

Interactive targets are at least 44px, dialogs trap focus and close with Escape, completion controls expose `aria-pressed`, status messages use polite live regions, and color is never the only completion signal. The responsive layout provides desktop sidebar navigation and a mobile bottom navigation.

## Technical decisions

The full rationale is recorded in [docs/decisions.md](docs/decisions.md). Key choices include:

- IndexedDB/Dexie as the local source of truth.
- A repository-only data-access boundary.
- UUIDs for future-safe merges and synchronization.
- Local `YYYY-MM-DD` calendar strings instead of timezone-sensitive date parsing.
- Derived streaks and completion rates.
- Soft deletes for completions and reversible archive state for habits.
- Zod validation and transactional backup imports.
- HashRouter and an environment-driven Vite base path for GitHub Pages.

## Roadmap boundaries

The MVP deliberately excludes user accounts, cross-device synchronization, and push notifications. A future sync phase could add a transactional outbox and last-write-wins conflict handling based on `updatedAt`, while keeping the UI and repository contract stable.

## License

[MIT](LICENSE) — use, modify, and distribute with attribution.
