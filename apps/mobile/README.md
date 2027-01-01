# @gymbro/mobile

The GymBros app for iOS and Android: Expo SDK 58, Expo Router, TypeScript (strict). Right now it
shows one placeholder screen with the logo; features come in their own tickets (B-01 first).
Rules for the whole repo: [`CLAUDE.md`](../../CLAUDE.md), [`docs/architecture.md`](../../docs/architecture.md) §3.

## Prerequisites

- Node 26 (`nvm use` in the repo root), dependencies installed with `npm install` at the root.
- Expo Go on a phone, or an iOS simulator / Android emulator.
- `@gymbro/shared` built once: `npm run build:shared` (the app imports its `dist/`).

## Environment

```sh
cp apps/mobile/.env.example apps/mobile/.env
```

| Variable | Meaning |
|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | Base URL of the API without `/v1` (the app appends it). Must be `https`; `http` only in development. Public, bundled into the app: never put a secret into an `EXPO_PUBLIC_*` variable. |

The app throws at start if the variable is missing or invalid (`src/shared/config`).

## Start

```sh
cd apps/mobile
npx expo start        # or, from the root: npm run start -w @gymbro/mobile
```

## Scripts

| Script | What it does |
|---|---|
| `lint` | ESLint (team rules + app rules) and `tsc --noEmit` |
| `typecheck` | `tsc --noEmit` |
| `test` | Jest with `jest-expo` and React Native Testing Library |
| `build` | `expo export` of JavaScript bundles for `ios` and `android` into `dist/` (gitignored) |

Run them with `npm run <script> -w @gymbro/mobile` from the root.

## Folder structure

```
app.json                 Expo config (name, splash, dark UI, platforms)
app.config.ts            adds the store app identifier (placeholder, one constant)
eas.json                 EAS build profiles (production API URL placeholder)
assets/                  logo.jpeg (logo, splash), icon.png, adaptive-icon.png
src/app/                 routes only (_layout.tsx: providers + Slot; index.tsx: placeholder)
src/features/<slug>/     screens, components, hooks, api, model, __tests__
src/shared/config/       the only reader of process.env (API URL)
src/shared/i18n/         i18next setup, German texts in locales/de.json
src/shared/theme/        colour, spacing, radius and size tokens (styleguide §2, §7)
src/shared/{ui,api,lib}/ shared UI (atomic design), API client, helpers
src/providers/           app-wide providers (i18n, config check, status bar)
test/                    repo-level tests: config files, lint rules, dependencies, docs
```

Path aliases: `@/*` → `src/*`, `@assets/*` → `assets/*`, `@test/*` → `test/*` (tests only).

## Tokens, texts and the logo

- Tokens live in `src/shared/theme`; it is the only place with colour values. `docs/styleguide.md`
  is the contract, and a test compares the theme with its tables.
- Lint fails on colour literals outside `src/shared/theme`, on `allowFontScaling={false}` and on
  `maxFontSizeMultiplier` below 2.
- Every visible or spoken text is an i18n key in `src/shared/i18n/locales/de.json`.
- The logo is `assets/logo.jpeg` (moved unchanged from `apps/Logo.jpeg`).
