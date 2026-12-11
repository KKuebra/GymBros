---
passed: 116
failed: 5
---

# Test report: GB-002

> Written by the tester in the test phase (round 2, after review round 3). `failed > 0` sends
> the ticket back to the developer.

## Result
Returned to development: the round-1 FR-7 failures are fixed and every other acceptance criterion
that could be run passes, but the start-up URL check still accepts five base URLs whose host
cannot be parsed (IPv4 octet > 255, five IPv4 parts, malformed IPv6), which FR-7 forbids
(5 failing tests, one root cause).

Counts are Jest tests of `@gymbro/mobile` (`npm test -w @gymbro/mobile`, 15 suites, 121 tests:
74 by the developer, 30 by the tester in round 1, 17 by the tester in round 2). Run on
2026-12-11, macOS, **Node 25.8.2** (the repo pins Node 26 in `.nvmrc`; Node 26 is not installed
in this environment).

## Acceptance criteria
| AC | Test | Result |
|---|---|---|
| AC-1 | `test/dependencies.test.ts::AC-20 resolves expo to SDK 58 in package-lock.json`; `test/app-config.edge-cases.test.ts::AC-1 @gymbro/mobile is a private workspace matched by apps/*` | pass (command `npm ls -w @gymbro/mobile` **not run**: refused by the permission policy of this headless run) |
| AC-2 | command `npm run typecheck -w @gymbro/mobile` after `build:shared` → exit 0; `tsconfig.json` `strict: true` | pass |
| AC-3 | `src/shared/config/__tests__/api-config.test.ts::AC-3 …` (3 tests) | pass |
| AC-4 | `api-config.test.ts::AC-4 rejects %p without __DEV__ …` (5 cases) | pass |
| AC-5 | `api-config.test.ts::AC-5 …` (2 tests) | pass |
| AC-6 | `test/docs.test.ts::AC-6 .env.example documents the variable …`; `.gitignore` covers `.env` | pass (command `git check-ignore apps/mobile/.env` **not run**: refused by the permission policy) |
| AC-7 | `src/shared/theme/__tests__/theme.test.ts::AC-7 …` (4 tests) | pass |
| AC-8 | `test/lint-rules.test.ts::AC-8 …` (4 cases); `test/lint-rules.edge-cases.test.ts::FR-10a AC-8 …` (6 cases) | pass |
| AC-9 | `lint-rules.test.ts::AC-9 …` (3 cases); `lint-rules.edge-cases.test.ts::FR-10c AC-9 rejects maxFontSizeMultiplier={1}` | pass |
| AC-10 | `lint-rules.test.ts::AC-10 shared importing @/features fails with the boundary message` | pass |
| AC-11 | `src/features/placeholder/__tests__/PlaceholderScreen.test.tsx::AC-11 …` (2 tests) | pass |
| AC-12 | `PlaceholderScreen.test.tsx::AC-12 has no interactive element` | pass |
| AC-13 | `PlaceholderScreen.test.tsx::AC-13 …` (2 tests) | pass |
| AC-14 | `PlaceholderScreen.test.tsx::AC-14 …`; `test/contrast.test.ts` (4 tests) | pass |
| AC-15 | `test/route-source.test.ts::AC-15 …` (4 tests) | pass |
| AC-16 | `test/app-config.test.ts::AC-16 …` (5 tests) | pass |
| AC-17 | commands: `lint` mobile, shared, api → exit 0; `build` mobile, shared, api → exit 0; `test` shared → exit 0, mobile → **exit 1 (this report's 5 failures)**, api → exit 1 (known bug GB-001, unchanged, see Regression). Clean checkout (`npm ci`) not run | **fail** (mobile part via FR-7; api part blocked by GB-001) |
| AC-18 | Docker validation (`node:26`, `.agentic/docker/compose.yml`) | **not run**: `docker` refused by the permission policy |
| AC-19 | command `npm run build -w @gymbro/mobile` → exit 0; Hermes bundles in `apps/mobile/dist/_expo/static/js/{ios,android}/`; `git status` shows nothing under `dist/` (ignored) | pass |
| AC-20 | `test/dependencies.test.ts::AC-20 …` (18 tests) | pass (command `npx expo install --check` **not run**: needs network, not permitted) |
| AC-21 | `test/docs.test.ts::AC-21 …` (2 tests); `test/app-config.edge-cases.test.ts::AC-21 FR-15 the Expo config resolves …` (`@expo/config` `getConfig`) | pass (CLI `npx expo config --json` **not run**: not permitted) |

## Coverage
- **Function and edge cases** (round 2 adds 17 tests to
  `src/shared/config/__tests__/api-config.edge-cases.test.ts`):
  - FR-7 round-1 cases (`https://:3000`, port `abc`, port `99999`, `exa<mple.com`) → now pass.
  - FR-7 port boundaries `:0` and `:65536` rejected → pass. `http://192.168.0.1:3000` with
    `__DEV__ = false` rejected → pass.
  - FR-6 no false rejection of valid URLs by the stricter pattern: `https://[::1]:3000`,
    `https://192.168.0.1:3000`, upper-case `HTTPS://API.EXAMPLE.COM`, `:65535/` → pass.
  - FR-7 unparseable hosts `https://256.1.1.1`, `https://999.1.1.1`, `https://1.2.3.4.5`,
    `https://[:]`, `https://[1:2:3]` → **fail** (see Failures). Test data proven unparseable by
    the WHATWG parser in the same file (5 passing cases).
  - Round-1 edge cases (whitespace, trailing slashes, base path, credentials and query without
    leaking, fail-fast at module load, `process.env` only in config, react-hooks rules) → still pass.
  - Not applicable (no input, no data): double submit, permissions, paging, offline beyond NFR-3.
- **Regression:** `@gymbro/shared` lint/test/build exit 0. `@gymbro/api` lint and build exit 0;
  `npm test -w @gymbro/api` fails 2 suites, 3 of 5 tests ("Must use import to load ES Module
  @nestjs/common", "Reflect.getMetadata is not a function") — identical to round 1 and to the
  known bug **GB-001**; not counted in `failed`.
- **Integration / E2E:** route `/` rendered through the real Expo Router tree (`renderRouter`).
  No Maestro flow (out of scope per spec, no user flow). Not checked: app start in Expo Go or on
  a simulator.
- **Accessibility (frontend):** automated by RNTL role/name queries (AC-11), no interactive
  element (AC-12), font-scaling and fixed-size proxies (AC-13), computed contrast 21:1 (AC-14),
  orientation not locked and dark UI (AC-16), lint guards (AC-9). axe does not apply (native, no
  web). Keyboard/switch: no focusable element on the screen. **Not checked (manual, before the
  first release per architecture §7):** VoiceOver/TalkBack output and reading order, 200 %
  system font size, 320 dp width, landscape rendering, Xcode Accessibility Inspector / Android
  Accessibility Scanner, contrast on a device, splash and status bar appearance.
  `docs/accessibility.md` not created: spec "Out of scope" and `docs/index.md` ("Not created yet")
  schedule it for the pre-release audit.
- **Basic security:** config error message names the variable, never the value (credentials,
  query, http-in-production cases); `http` only with `__DEV__`; no ATS / cleartext exception in
  `app.json`; no network request on render; `.env` ignored, `.env.example` holds a non-secret
  dev URL; no secrets in the diff. No auth or user data in this ticket.

## Failures
- `src/shared/config/__tests__/api-config.edge-cases.test.ts::FR-7 rejects the unparseable host %p at start`
  (5 cases, one root cause: host part of `BASE_URL_PATTERN` in
  `apps/mobile/src/shared/config/api-config.ts:16`)
  - **What happened:** `buildApiUrl` returns an API URL instead of throwing for
    `https://256.1.1.1`, `https://999.1.1.1`, `https://1.2.3.4.5` (all-numeric dotted host that
    is no valid IPv4), `https://[:]` and `https://[1:2:3]` (bracketed host that is no valid IPv6).
  - **Expected (FR-7):** "not parseable as a URL" is invalid → throw an `Error` naming
    `EXPO_PUBLIC_API_BASE_URL` (without the value), at start.
  - **Steps:** `npm run build:shared`, then
    `npm test -w @gymbro/mobile -- src/shared/config/__tests__/api-config.edge-cases.test.ts`;
    or set `EXPO_PUBLIC_API_BASE_URL=https://999.1.1.1` and start the app: it starts instead of
    failing fast.
  - **Note:** the review (note 1) flagged this gap and chose not to fix it. FR-7 does not
    distinguish likely from unlikely typos, so it is counted. If Kübra accepts the deviation
    instead, delete the five `UNPARSEABLE_HOSTS` cases and record the decision in the spec.

## Observations (not counted, no AC)
- An unknown deep link (scheme `gymbro`) renders Expo Router's English "Unmatched Route" screen
  with interactive elements (round 1; review note assigns a German `+not-found.tsx` to B-01).
- WCAG 3.1.1 language in the app config is set for iOS only (`CFBundleDevelopmentRegion: de`);
  Android has no equivalent entry. The i18n language is `de`.
- Valid internationalised host names (e.g. `https://exämple.com`) are rejected by the pattern;
  FR-7 only defines what must be rejected, so this is no failure.
- A base URL that already ends in `/v1` yields `/v1/v1`; the spec does not define this case.
