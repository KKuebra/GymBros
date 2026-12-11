---
passed: 100
failed: 4
---

# Test report: GB-002

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
Returned to development: the app skeleton works and every acceptance criterion that could be run
passes, but the start-up URL check accepts base URLs that cannot be parsed as URLs, which FR-7
forbids (4 failing tests, one root cause).

Counts are Jest tests of `@gymbro/mobile` (`npm test -w @gymbro/mobile`, 15 suites, 104 tests:
74 by the developer, 30 added by the tester). Run on 2026-12-11, macOS, **Node 25.8.2** (the repo
pins Node 26 in `.nvmrc`; Node 26 was not available in this run).

## Acceptance criteria
| AC | Test | Result |
|---|---|---|
| AC-1 | `test/dependencies.test.ts::AC-20 resolves expo to SDK 58 in package-lock.json`; `test/app-config.edge-cases.test.ts::AC-1 @gymbro/mobile is a private workspace matched by apps/*` | pass (command `npm ls -w @gymbro/mobile` **not run**: not permitted in this headless run) |
| AC-2 | command `npm run typecheck -w @gymbro/mobile` after `build:shared` → exit 0; `tsconfig.json` `strict: true` (read) | pass |
| AC-3 | `src/shared/config/__tests__/api-config.test.ts::AC-3 …` (3 tests) | pass |
| AC-4 | `api-config.test.ts::AC-4 rejects %p without __DEV__ …` (5 cases) | pass |
| AC-5 | `api-config.test.ts::AC-5 …` (2 tests) | pass |
| AC-6 | `test/docs.test.ts::AC-6 .env.example documents the variable …`; `.gitignore` has `.env` / `.env.*` / `!.env.example` (read) | pass (command `git check-ignore apps/mobile/.env` **not run**: not permitted) |
| AC-7 | `src/shared/theme/__tests__/theme.test.ts::AC-7 …` (4 tests) | pass |
| AC-8 | `test/lint-rules.test.ts::AC-8 …` (4 cases); `test/lint-rules.edge-cases.test.ts::FR-10a AC-8 …` (6 cases: `#fff`, `rgba(`, `hsl(`, template literal, JSX attribute, route file) | pass |
| AC-9 | `lint-rules.test.ts::AC-9 …` (3 cases); `lint-rules.edge-cases.test.ts::FR-10c AC-9 rejects maxFontSizeMultiplier={1}` | pass |
| AC-10 | `lint-rules.test.ts::AC-10 shared importing @/features fails with the boundary message` | pass |
| AC-11 | `src/features/placeholder/__tests__/PlaceholderScreen.test.tsx::AC-11 …` (2 tests) | pass |
| AC-12 | `PlaceholderScreen.test.tsx::AC-12 has no interactive element` | pass |
| AC-13 | `PlaceholderScreen.test.tsx::AC-13 …` (2 tests) | pass |
| AC-14 | `PlaceholderScreen.test.tsx::AC-14 …`; `test/contrast.test.ts` (4 tests) | pass |
| AC-15 | `test/route-source.test.ts::AC-15 …` (4 tests) | pass |
| AC-16 | `test/app-config.test.ts::AC-16 …` (5 tests) | pass |
| AC-17 | commands: `lint` for mobile, api, shared → exit 0; `build` for shared, api, mobile → exit 0; `test` mobile → **exit 1 (this report's 4 failures)**, shared → exit 0, api → exit 1 (known bug GB-001, unchanged, see Regression) | **fail** (mobile part via FR-7 failures; api part blocked by GB-001) |
| AC-18 | Docker validation (`node:26`, `.agentic/docker/compose.yml`) | **not run**: `docker` not permitted in this run |
| AC-19 | command `npm run build -w @gymbro/mobile` → exit 0, Hermes bundles for `ios` and `android` written to `apps/mobile/dist/`; `dist/` is in `.gitignore` | pass |
| AC-20 | `test/dependencies.test.ts::AC-20 …` (18 tests) | pass (command `npx expo install --check` **not run**: not permitted, needs network) |
| AC-21 | `test/docs.test.ts::AC-21 …` (2 tests); `test/app-config.edge-cases.test.ts::AC-21 FR-15 the Expo config resolves with the expected values` (evaluates the config with `@expo/config` `getConfig`, the library behind `expo config`) | pass (CLI `npx expo config --json` itself **not run**: not permitted) |

## Coverage
- **Function and edge cases** (tester tests in `api-config.edge-cases.test.ts`,
  `PlaceholderScreen.edge-cases.test.tsx`, `lint-rules.edge-cases.test.ts`,
  `app-config.edge-cases.test.ts`):
  - FR-6: surrounding whitespace, several trailing slashes, base path (`/gymbro/`), explicit port → pass.
  - FR-7: credentials, query and `http` in production rejected without leaking the value → pass.
    Unparseable URLs → **fail** (see Failures).
  - FR-7 fail-fast: loading `src/providers/AppProviders` with an invalid
    `EXPO_PUBLIC_API_BASE_URL` throws at module load with the variable name and without the value → pass.
  - FR-5: only `src/shared/config/api-config.ts` reads `process.env` → pass.
  - FR-10d: `react-hooks/rules-of-hooks` and `react-hooks/exhaustive-deps` report as errors → pass.
  - `@gymbro/shared` not built: `rm -rf packages/shared/dist`, then `npm run typecheck -w @gymbro/mobile`
    fails with TS2307 "Cannot find module '@gymbro/shared'" and Jest fails with
    "Cannot find module '@gymbro/shared'" → loud failure naming the package, as the spec requires.
    `dist/` rebuilt afterwards.
  - Not applicable (no input, no data): double submit, permissions, paging, offline beyond NFR-3.
- **Regression:** `@gymbro/shared` lint/test/build exit 0. `@gymbro/api` lint and build exit 0;
  `npm test -w @gymbro/api` fails (2 suites, 3 of 5 tests: "Must use import to load ES Module
  @nestjs/common", "Reflect.getMetadata is not a function"). This is the known bug **GB-001**, not
  a regression: the lockfile diff of this branch keeps `@nestjs/*`, `reflect-metadata`, `jest`,
  `ts-jest`, `jest-runtime`, `babel-jest` on the same versions (entries only moved). Not counted in
  `failed`. Caveat: run on Node 25.8.2, not 26.
- **Integration / E2E:** the route is rendered through the real Expo Router tree
  (`renderRouter`) in the RNTL tests. No Maestro flow: Maestro flows are out of scope (spec) and
  the ticket has no user flow. Not checked: the app starting in Expo Go or on a simulator.
- **Accessibility (frontend):** automated by role/name queries (AC-11), no interactive element
  (AC-12), font-scaling and fixed-size proxies (AC-13), computed contrast 21:1 (AC-14),
  orientation not locked and dark UI (AC-16), lint guards for font scaling (AC-9). axe does not
  apply (native app, no web). Keyboard/switch path: the screen has no focusable element. **Not
  checked (manual, per spec "Out of scope" and before the first release):** VoiceOver and TalkBack
  output and reading order, 200 % system font size, 320 dp width, landscape rendering, Xcode
  Accessibility Inspector / Android Accessibility Scanner, contrast on a real device, splash and
  status bar appearance.
- **Basic security:** error message of the config contains the variable name but never the
  value (also for credentials and query tokens); `http` only with `__DEV__`; no ATS / cleartext
  exception in `app.json` (`NFR-2` test); no `fetch` call on render (`NFR-3` test); `.env`
  ignored, `.env.example` holds a non-secret dev URL; no secrets found in the diff. No auth or
  user data in this ticket.

## Failures
- `src/shared/config/__tests__/api-config.edge-cases.test.ts::FR-7 rejects the unparseable URL %p at start`
  (4 cases, one root cause in `apps/mobile/src/shared/config/api-config.ts`, `BASE_URL_PATTERN`)
  - **What happened:** `buildApiUrl` accepts and returns an API URL for these base URLs:
    `https://:3000` (empty host), `https://api.example.com:abc` (non-numeric port),
    `https://api.example.com:99999` (port > 65535), `https://exa<mple.com` (forbidden host
    character). The pattern accepts any non-whitespace host-and-port text.
  - **Expected (FR-7):** "not parseable as a URL" is invalid → throw an `Error` naming
    `EXPO_PUBLIC_API_BASE_URL`, at start. The test data is proven unparseable by the WHATWG URL
    parser in the same file (`test data: %p is rejected by the WHATWG URL parser`, 4 passing
    cases). The review (note 1) flagged the same gap.
  - **Steps:** `npm run build:shared`, then
    `npx jest src/shared/config/__tests__/api-config.edge-cases.test.ts` in `apps/mobile`; or set
    `EXPO_PUBLIC_API_BASE_URL=https://:3000` and start the app: it starts instead of failing
    fast, and the error would only appear at the first API request (B-01).
  - **Hint (not a prescription):** React Native's `URL` does not validate
    (`docs/shared/knowledge/expo-app-setup.md`), so the explicit check must at least require a
    host (alphanumeric or `[` IPv6 start, only valid host characters) and an optional numeric
    port 1–65535.

## Observations (not counted, no AC)
- An unknown deep link (scheme `gymbro` is configured in `app.json`), for example route
  `/does-not-exist`, renders Expo Router's default "Unmatched Route" screen: English text ("Page
  could not be found.", "Go back", "Sitemap") and interactive link and button elements. The spec
  only defines route `/`, so this is not a failure. For B-01 it conflicts with FR-16 (German
  only, i18n keys) and WCAG 3.1.1. See open questions.
- Language for WCAG 3.1.1 in the app config is set for iOS only (`CFBundleDevelopmentRegion: de`);
  Android has no equivalent entry. The i18n language is `de`.
- `docs/accessibility.md` does not exist; the spec lists it as out of scope, so it was not
  created in this ticket.
