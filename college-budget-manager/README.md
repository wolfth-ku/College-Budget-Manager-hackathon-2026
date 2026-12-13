# College Budget Manager

A mobile-first (and web) budget calculator for college students. Enter your
monthly budget and recurring expenses, and instantly see what's left over —
across all twelve months of the year.

Built with Expo / React Native + TypeScript for the Fall 2026 Mobile
Application Development hackathon.

## Features

- **Monthly budget** — enter a budget and get a live summary: total expenses,
  money left over, and an over-budget warning.
- **Recurring expenses** — add, edit, and delete expenses as
  `name × cost × times per month`, with per-month subtotals.
- **12-month calendar** — a year overview showing each month's leftover;
  tap a month to edit it.
- **Common expenses** — chips derived from your own history (your most
  frequently used expenses across months) that prefill the add form in one
  tap. Suggestion values come from the most recent month each expense
  appeared in; chips disappear once you've added that expense to the month.
- **Persistence** — everything is stored locally with AsyncStorage
  (no account, no network). A legacy single-budget payload is migrated
  automatically on first launch.
- **Polish** — light/dark theme, animated splash screen, keyboard-aware
  scrolling, accessibility labels, and an error boundary so a render crash
  shows a message instead of a white screen.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Expo SDK 58, React Native 0.88, React 19.3 |
| Routing | [Expo Router](https://docs.expo.dev/router/introduction) (file-based, typed routes) |
| Language | TypeScript (strict) |
| Storage | `@react-native-async-storage/async-storage` |
| Animation | `react-native-reanimated` 4 + worklets |
| Web | `react-native-web` (`app.json` output: `server`) |
| Lint | ESLint with `eslint-config-expo` |
| Extras | React Compiler enabled, expo-splash-screen, expo-image |

## Getting started

**Prerequisites:** Node.js (current LTS) and npm.

```bash
cd college-budget-manager
npm install
npx expo start
```

Then:

- press **w** to open the web app in your browser,
- scan the QR code with **Expo Go** (iOS/Android), or
- press **i** / **a** for a simulator/emulator.

> ⚠️ **Always run Expo from this directory** (`college-budget-manager/`),
> never from the repository root. The root folder is a separate project;
> starting Expo there serves an HTML shell whose bundle fails to build and
> shows a blank white screen.

## Commands

| Command | What it does |
|---|---|
| `npx expo start` | Start the Metro dev server |
| `npx expo start --web` | Start and open the web app |
| `npx expo start -c` | Start with a cleared bundler cache (fixes stale-bundle weirdness) |
| `npx expo lint` | Run ESLint |
| `npx tsc --noEmit` | Type-check |
| `npm run ios` / `npm run android` | Start directly on a simulator |

Run `npx expo lint` and `npx tsc --noEmit` before declaring any change done.

## Project structure

```
college-budget-manager/
├── src/
│   ├── app/                  # Expo Router screens (file-based routes)
│   │   ├── _layout.tsx       # Root stack + YearProvider + error boundary
│   │   ├── index.tsx         # Budget calculator screen
│   │   └── calendar.tsx      # 12-month overview
│   ├── components/           # UI (expense form/list, common-expenses chips,
│   │                         #   results card, month card, themed text/views…)
│   ├── hooks/
│   │   ├── use-year.tsx      # YearProvider: loads/saves all 12 months
│   │   └── use-theme.ts      # Light/dark colors
│   ├── lib/
│   │   ├── budget.ts         # Expense model + pure money helpers
│   │   └── year.ts           # Month keys, year aggregation,
│   │                         #   mostCommonExpenses()
│   └── constants/theme.ts    # Colors, spacing, fonts
└── app.json                  # Expo config (splash, icons, typed routes)
```

## How data is stored

- One AsyncStorage key holds the whole year:
  `@college-budget-manager/year-v1` — a map of `"YYYY-MM"` →
  `{ budget, expenses[] }`.
- A legacy key (`@college-budget-manager/budget-v1`) from before the
  calendar feature is migrated into the current month on first launch.
- Everything is sanitized on load: malformed JSON, bad values, and
  duplicate ids never crash the app.

### Common-expense suggestions

`mostCommonExpenses(year, limit)` in `src/lib/year.ts` walks the stored
months most-recent-first, groups expense names case/whitespace-insensitively
(counting each name once per month), keeps the newest month's
cost/frequency, and returns the top matches. The budget screen filters out
names already present in the viewed month before showing the chips.

## Troubleshooting

**Blank/white screen**

1. Make sure Metro is running from `college-budget-manager/`.
2. Check for a stale server squatting port 8081 (Windows):
   ```bat
   netstat.exe -ano | findstr :8081
   taskkill.exe /F /T /PID <pid>
   ```
3. Restart with a clean cache: `npx expo start -c`.

**Using WSL?** The dev server binds on the Windows host — from WSL, reach it
at `http://172.31.224.1:8081/` rather than `localhost`.

**Known lint warning:** `src/hooks/use-color-scheme.web.ts` has a
pre-existing `react-hooks/set-state-in-effect` error from the template;
it's unrelated to app code.

## Building for release

Use [EAS](https://docs.expo.dev/eas/index.md) for cloud builds and OTA
updates — no local Xcode/Android Studio needed:

```bash
npx eas-cli build
npx eas-cli submit
```
