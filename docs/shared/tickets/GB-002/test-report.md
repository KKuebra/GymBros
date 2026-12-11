---
passed: 205
failed: 0
---

# Test report: GB-002

> Written by the tester in the test phase (round 5, after `9ca2d91` "strict host subset",
> `cf20f72` "port 1–65535, empty labels" and the FR-7 changelog of 2026-12-11). `failed > 0`
> sends the ticket back to the developer.

## Result
Passes: both round-4 failures are fixed, every Jest-checkable acceptance criterion and all
round-5 edge cases pass; the command-only checks refused by this run's permission policy are
listed under "Not run" and must be run by Kübra before merging.

Counts are Jest tests of `@gymbro/mobile` (`npm test -w @gymbro/mobile`, 16 suites, 205 tests:
184 existing + 21 added by the tester in round 5). Lint of the app (ESLint + `tsc --noEmit`)
exits 0 with the new tests. Run on 2026-12-11, macOS, **Node 25.8.2** (repo pins Node 26; Node
26 is not installed here).

## Acceptance criteria
| AC | Test | Result |
|---|---|---|
| AC-1 | `test/dependencies.test.ts::AC-20 resolves expo to SDK 58 in package-lock.json`; `test/app-config.edge-cases.test.ts::AC-1 @gymbro/mobile is a private workspace matched by apps/*` | pass (command `npm ls -w @gymbro/mobile` **not run**: refused) |
| AC-2 | `tsc --noEmit` in `npm run lint -w @gymbro/mobile` after `build:shared` → exit 0; `strict: true` | pass |
| AC-3 | `src/shared/config/__tests__/api-config.test.ts::AC-3 …` (3 tests) | pass |
| AC-4 | `api-config.test.ts::AC-4 rejects %p without __DEV__ …` (5 cases); `src/providers/__tests__/AppProviders.fail-fast.test.ts::FR-7 fails at module load …` (5 cases) | pass |
| AC-5 | `api-config.test.ts::AC-5 …` (2 tests) | pass |
| AC-6 | `test/docs.test.ts::AC-6 .env.example documents the variable …` | pass (command `git check-ignore apps/mobile/.env` **not run**: refused) |
| AC-7 | `src/shared/theme/__tests__/theme.test.ts::AC-7 …` (4 tests) | pass |
| AC-8 | `test/lint-rules.test.ts::AC-8 …`; `test/lint-rules.edge-cases.test.ts::FR-10a AC-8 …` | pass |
| AC-9 | `lint-rules.test.ts::AC-9 …`; `lint-rules.edge-cases.test.ts::FR-10c AC-9 …` | pass |
| AC-10 | `lint-rules.test.ts::AC-10 shared importing @/features fails with the boundary message` | pass |
| AC-11 | `src/features/placeholder/__tests__/PlaceholderScreen.test.tsx::AC-11 …` (2 tests) | pass |
| AC-12 | `PlaceholderScreen.test.tsx::AC-12 has no interactive element` | pass |
| AC-13 | `PlaceholderScreen.test.tsx::AC-13 …` (2 tests) | pass |
| AC-14 | `PlaceholderScreen.test.tsx::AC-14 …`; `test/contrast.test.ts` | pass |
| AC-15 | `test/route-source.test.ts::AC-15 …` (4 tests) | pass |
| AC-16 | `test/app-config.test.ts::AC-16 …` (5 tests) | pass |
| AC-17 | root `npm run lint` → exit 0 (api, mobile, shared); root `npm run build` → exit 0 (mobile `expo export` ios + android, shared `tsc`); root `npm test`: mobile 205/205, shared exit 0, api 3 of 5 fail = known bug GB-001 (`git diff 8549828 HEAD -- apps/api` empty). Clean `npm ci` on Node 26 **not run** | pass for mobile and shared; api unchanged |
| AC-18 | Docker validation | **not run**: `docker` refused |
| AC-19 | `npm run build` → bundles in `apps/mobile/dist/`, exit 0; `git status` shows nothing under `dist/` | pass |
| AC-20 | `test/dependencies.test.ts::AC-20 …` (18 tests); `git diff 8549828 HEAD -- package.json packages/shared/package.json` empty | pass (command `npx expo install --check` **not run**: refused) |
| AC-21 | `test/docs.test.ts::AC-21 …` (2 tests); `test/app-config.edge-cases.test.ts::AC-21 FR-15 …` | pass (CLI `npx expo config --json` **not run**) |

## Coverage
- **Function and edge cases**
  - Round-4 failures re-checked: `https://a..b` is rejected, port `0` is rejected (FR-7.3 now
    1–65535; test already turned into a reject case).
  - Round 5, `src/shared/config/__tests__/api-config.edge-cases.test.ts`: 11 reject cases with
    `__DEV__ = false`, each asserting the message names the variable and does not contain the
    value — empty port `:`, `:00000`, IPv4 with port 65536, IPv6 with port 0, `::` standing for no
    group (`[1::2:3:4:5:6:7:8]`), empty brackets, double port, query without path, space in
    path, percent-encoded host, upper-case `HTTP` in production → all pass. 4 accept cases —
    port `1`, upper-case `HTTP` with `__DEV__`, IPv6 with IPv4 tail + max port + path,
    surrounding tab/newline trimmed → all pass.
  - Round 5, `src/providers/__tests__/AppProviders.fail-fast.test.ts` (new): proves the
    fail-fast happens **at module load** of `AppProviders` (FR-7 "at start") for missing, empty,
    malformed, `ftp` and empty-label values, and that a valid value is read at run time
    (`https://staging.example.com/` → `…/v1`), so the variable is not frozen by babel inlining.
  - All 184 existing tests (developer and tester rounds 1–4) still pass.
  - Not applicable (no input, no data): double submit, permissions, paging; offline: the app
    makes no request (NFR-3), nothing to test.
- **Regression:** root lint and build exit 0 for all workspaces. `@gymbro/api` tests fail
  2 suites / 3 of 5 tests, identical to rounds 1–4 (GB-001); not counted, branch does not touch
  `apps/api`.
- **Integration / E2E:** route `/` rendered through the real Expo Router tree (`renderRouter`).
  No Maestro flow (out of scope, no user flow). App start in Expo Go / simulator not checked.
- **Accessibility (frontend):** UI unchanged since round 2 (round-5 commits touch only
  `src/shared/config`, tests and docs). Automated by RNTL role/name queries (AC-11), no
  interactive element (AC-12), font-scaling and fixed-size proxies (AC-13), computed contrast
  21:1 (AC-14), orientation not locked (AC-16), lint guards (AC-9). axe does not apply (native).
  Keyboard/switch: nothing focusable.
  **Not checked (manual, before first release per architecture §7):** VoiceOver/TalkBack output
  and reading order, 200 % font size, 320 dp width, landscape, Xcode Accessibility Inspector /
  Android Accessibility Scanner, contrast on device, splash and status bar.
  `docs/accessibility.md` not created: out of scope per spec, scheduled for the pre-release audit.
- **Basic security:** error message constant, never the value (asserted for every reject case
  of rounds 4 and 5, incl. credentials and query tokens); `http` only with `__DEV__` (also
  upper-case scheme); no ATS / cleartext exception; `.env` ignored by pattern; `.env.example`
  holds a non-secret dev URL; `process.env` read only in `src/shared/config`. No auth or user
  data in this ticket.

## Failures
None.

## Not run (therefore not verified)
- `npm ls -w @gymbro/mobile` (AC-1), `git check-ignore apps/mobile/.env` (AC-6), Docker
  validation (AC-18), `npx expo install --check` (AC-20), `npx expo config --json` (AC-21),
  `npm ci` on a clean checkout on Node 26 (AC-17): refused by the permission policy of this run.
- Node 26: only Node 25.8.2 available.

## Observations (not counted, no AC)
- **Trailing dot accepted:** `https://api.example.com.` and `https://192.0.2.1.` are accepted
  (developer tests `api-config.test.ts:58`, `api-config.edge-cases.test.ts:94`). FR-7 says
  "everything else is invalid" and does not list a trailing dot; `192.0.2.1.` is strictly not
  "exactly four decimal parts". Not counted as a failure because the review routes it to Kübra
  as a spec decision (see open question 1).
- Labels starting or ending with `-` (`https://-a.com`) are accepted (round 4), and so are labels
  longer than 63 characters (by code reading, `BASE_URL_PATTERN` has no length limit; no test);
  FR-7 does not forbid either.
- A base URL ending in `/v1` yields `/v1/v1`; the spec does not define this case.
- Unknown deep link renders Expo Router's English "Unmatched Route" screen (review note, B-01).
- `docs/shared/knowledge/expo-app-setup.md:44` still says host names allow `_`; the code rejects
  it (review note, owner: developer/knowledge phase).

## Open questions
1. **Trailing root dot.** Recommendation: Kübra adds "one trailing dot is allowed" to FR-7.2
   (matches code, tests and DNS practice). Otherwise the developer removes
   `replace(/\.$/, "")` in `api-config.ts:94` and the two accept cases become reject cases.
2. **Command-only checks.** Recommendation: Kübra runs `npm ls -w @gymbro/mobile`,
   `git check-ignore apps/mobile/.env`, `npx expo install --check` and `npx expo config --json`
   (in `apps/mobile`, with `.env` copied) plus the Docker validation on Node 26 before merging,
   or allows them for the next clan run.
