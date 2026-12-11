# Tasks: GB-002

Ordered, each independently testable. Feature ticket: every task ships with its tests.
Details per file: [plan.md](plan.md). Run `npm run lint -w @gymbro/mobile` and
`npm test -w @gymbro/mobile` after every task from T2 on.

## T1 — Contract constant in `@gymbro/shared`
- **Files**: `packages/shared/src/index.ts` (`export const API_VERSION_PREFIX = "/v1";`)
- **Tests**: `npm run build:shared && npm run lint -w @gymbro/shared` exit 0; value proven
  through the app in T4 (AC-3)
- **Depends on**: none

## T2 — Workspace scaffold, dependencies, TypeScript, Jest
- **Files**: `apps/mobile/package.json` (name, private, `main`, scripts `start`, `lint`,
  `typecheck`, `test`, `build`), `app.json` (minimal: name, slug, scheme, platforms,
  `plugins: ["expo-router"]`), `tsconfig.json` (extends `expo/tsconfig.base`, `strict`,
  `paths` `@/*`, `@assets/*`), `src/expo-types.d.ts`, `jest.config.js` (preset `jest-expo`,
  roots, `moduleNameMapper`, `EXPO_PUBLIC_API_BASE_URL` default), `.gitignore` (`.expo/`,
  `expo-env.d.ts`), `package-lock.json`. Install with `npx expo install expo expo-router
  react-native-safe-area-context i18next react-i18next` and
  `npx expo install -- --save-dev jest-expo @testing-library/react-native @types/react`
  plus `eslint-plugin-react-hooks` as devDependency (approved team setup, plan risks).
  Anything else that is not a mandatory peer → stop and escalate (FR-17).
- **Tests**: `test/dependencies.test.ts` — "AC-20 …" allowlist (name, installed version,
  requiring approved package / "explicit approval, 2026-12-10" for `@types/react` / "approved
  team setup" for `eslint-plugin-react-hooks`); root and `packages/shared` names vs. the
  `488676c` constant. Commands: AC-1 (`npm ls -w @gymbro/mobile`, `expo` 58.x in the lockfile),
  AC-2 (`npm run typecheck -w @gymbro/mobile` after `build:shared`), `npx expo install --check`
- **Depends on**: T1

## T3 — ESLint config with team rules and app rules
- **Files**: `apps/mobile/eslint.config.mjs`; `eslint/team-rules.mjs` (comment on
  `appBoundaries` only)
- **Tests**: `test/lint-rules.test.ts` — "AC-8 colour literal fails in features, passes in
  theme", "AC-9 allowFontScaling false and maxFontSizeMultiplier 1.5 fail, 2 passes",
  "AC-10 shared importing @/features fails with the boundary message" (ESLint via `--stdin`)
- **Depends on**: T2

## T4 — Config module (`src/shared/config`)
- **Files**: `apps/mobile/src/shared/config/api-config.ts`, `index.ts`;
  `apps/mobile/.env.example`
- **Tests**: `src/shared/config/__tests__/api-config.test.ts` — AC-3 (with and without
  trailing slash), AC-4 (missing, empty, `"   "`, `"not a url"`, `ftp://…`; message contains
  the variable name and not the value), AC-5 (`http://localhost:3000` with `isDev` false /
  true), one `readApiConfig` test; command AC-6 `git check-ignore apps/mobile/.env`
- **Depends on**: T1, T3

## T5 — Theme tokens (`src/shared/theme`)
- **Files**: `apps/mobile/src/shared/theme/colors.ts`, `metrics.ts`, `index.ts`
- **Tests**: `src/shared/theme/__tests__/theme.test.ts` — "AC-7 …" (every §2 row of
  `docs/styleguide.md` matches, no extra colour leaf, `space.1..8`, radii, `size.touch.min` 48);
  `test/contrast.ts` + `test/contrast.test.ts` (helper: white/black 21, yellow/black ≈ 16.57)
- **Depends on**: T3

## T6 — i18n (`src/shared/i18n`)
- **Files**: `apps/mobile/src/shared/i18n/index.ts`, `locales/de.json`
  (`common.appName`, `placeholder.status`)
- **Tests**: `src/shared/i18n/__tests__/i18n.test.ts` — language is `de`, both keys resolve
  to the exact German strings (supports AC-11)
- **Depends on**: T3

## T7 — Placeholder screen, providers, routes, logo, app config
- **Files**: `git mv apps/Logo.jpeg apps/mobile/assets/logo.jpeg`;
  `src/features/placeholder/screens/PlaceholderScreen.tsx`, `src/features/placeholder/index.ts`;
  `src/providers/AppProviders.tsx`; `src/app/_layout.tsx`, `src/app/index.tsx`;
  `.gitkeep` in `src/shared/{ui,api,lib}/`; `app.json` completed (orientation `default`,
  `userInterfaceStyle` dark, splash, `ios.infoPlist.CFBundleDevelopmentRegion` "de")
- **Tests**: `src/features/placeholder/__tests__/PlaceholderScreen.test.tsx` — AC-11, AC-12,
  AC-13, AC-14 (render via `renderRouter` on `src/app`); `test/route-source.test.ts` — AC-15;
  `test/app-config.test.ts` — AC-16 (logo SHA-256 constant computed from
  `git show 488676c:apps/Logo.jpeg | shasum -a 256`)
- **Depends on**: T4, T5, T6

## T8 — Build script and full-repo verification
- **Files**: none expected; `.agentic/workflow.yaml` / `.agentic/docker/compose.yml` only if
  the container run fails (FR-12, keep `api` and `shared` working)
- **Tests**: commands AC-17 (`npm ci && npm run build:shared && npm run lint && npm test &&
  npm run build` from root), AC-18 (clan `mobile`, `api`, `shared` test + lint in the
  container), AC-19 (`npm run build -w @gymbro/mobile` writes ignored `dist/` for ios and
  android); results with exit codes in the hand-back
- **Depends on**: T7

## T9 — Docs and dependency record
- **Files**: `apps/mobile/README.md` (FR-14), `docs/onboarding.md` §2 (copy `.env`, start
  command), `docs/shared/knowledge/` entries for the SDK 58 findings (splash config,
  `EXPO_PUBLIC_*` in Jest, `expo export` flags) if they differ from the plan; hand-back lists
  every installed peer (name, version, requiring package) for the stack ADR addendum
- **Tests**: `test/docs.test.ts` — "AC-21 …" (onboarding commands, README contents) and the
  `.env.example` part of AC-6; command `npx expo config --json` in `apps/mobile` with `.env`
  copied
- **Depends on**: T2, T4
