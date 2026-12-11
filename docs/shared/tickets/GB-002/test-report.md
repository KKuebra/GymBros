---
passed: 193
failed: 2
---

# Test report: GB-002

> Written by the tester in the test phase (round 4, after commit `9ca2d91` "restrict API base
> URL host to a strict subset" and the FR-7 narrowing of 2026-12-11). `failed > 0` sends the
> ticket back to the developer.

## Result
Returned to development: all round-3 cases now pass and every other criterion that could be run
passes, but the start-up URL check still deviates from the narrowed FR-7 in two places: it
rejects the valid port `0` and accepts a host with an empty label (`https://a..b`).

Counts are Jest tests of `@gymbro/mobile` (`npm test -w @gymbro/mobile`, 15 suites, 195 tests:
152 from earlier rounds incl. the developer's round-4 cases, 43 added or changed by the tester in
round 4). Run on 2026-12-11, macOS, **Node 25.8.2** (repo pins Node 26; Node 26 is not
installed here).

## Acceptance criteria
| AC | Test | Result |
|---|---|---|
| AC-1 | `test/dependencies.test.ts::AC-20 resolves expo to SDK 58 in package-lock.json`; `test/app-config.edge-cases.test.ts::AC-1 @gymbro/mobile is a private workspace matched by apps/*` | pass (command `npm ls -w @gymbro/mobile` **not run**: refused by the permission policy) |
| AC-2 | `tsc --noEmit` in `npm run lint -w @gymbro/mobile` after `build:shared` → exit 0; `strict: true` | pass |
| AC-3 | `src/shared/config/__tests__/api-config.test.ts::AC-3 …` (3 tests) | pass |
| AC-4 | `api-config.test.ts::AC-4 rejects %p without __DEV__ …` (5 cases) | pass |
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
| AC-17 | root `npm run lint` → exit 0 (api, mobile, shared); root `npm run build` → exit 0; `npm test`: shared exit 0, mobile **exit 1 (2 failures below)**, api exit 1 (known bug GB-001; branch does not touch `apps/api`, `git diff 8549828 -- apps/api` empty). Clean `npm ci` not run | **fail** (mobile part via FR-7) |
| AC-18 | Docker validation | **not run**: `docker` refused by the permission policy |
| AC-19 | `npm run build` → `expo export` ios + android into `apps/mobile/dist/`, exit 0; `git status` shows nothing under `dist/` | pass |
| AC-20 | `test/dependencies.test.ts::AC-20 …` (18 tests); `git diff 8549828 -- package.json packages/shared/package.json` empty | pass (command `npx expo install --check` **not run**) |
| AC-21 | `test/docs.test.ts::AC-21 …` (2 tests); `test/app-config.edge-cases.test.ts::AC-21 FR-15 …` | pass (CLI `npx expo config --json` **not run**) |

## Coverage
- **Function and edge cases** — round 4 derives cases from the narrowed FR-7 in
  `src/shared/config/__tests__/api-config.edge-cases.test.ts`:
  - 31 rejection cases, each asserting the message names the variable and does **not** contain
    the value: non-ASCII host, `xn--` in any case (`XN--`, `Xn--`), `_`, empty labels
    (`a..b`, `.a.com`), numeric last labels (`a.0x`, `a.0X1F`, `a.123`, `1.2.3`, `0x7f.0.0.1`,
    `1.2.3.0x1`), leading zeros (`01.2.3.4`, `1.2.3.04`, `00.0.0.0`), malformed IPv6 (double
    `::`, 5-digit group, non-hex, leading single `:`, 9 groups, IPv4 tail too long / out of
    range / 3 parts / leading zero / with port, IPv4 in brackets, zone id, unbracketed), fragment,
    space in host → 30 pass, `https://a..b` **fails**.
  - 13 no-false-rejection cases: port `0`, `0.0.0.0`, `255.255.255.255`, IPv4 with path, `[::]`,
    upper-case IPv6, `[::1.2.3.4]`, full 8-group IPv6 with port, `::` leading,
    hyphenated / numeric-first labels, `a.0xg` (not a number), `localhost` → 12 pass, port `0`
    **fails**.
  - Changed the earlier tester test "FR-7 rejects the port boundary" to `65536` only: it asserted
    port `0` is rejected, which contradicts FR-7.3 (0–65535) since the 2026-12-11 narrowing.
  - Earlier rounds (round 1–3 cases, trailing slashes, base path, credentials/query without
    leaking, `http` only with `__DEV__`, `process.env` only in config) → still pass.
  - Not applicable (no input, no data): double submit, permissions, paging, offline beyond NFR-3.
- **Regression:** root lint and build exit 0 for all workspaces. `@gymbro/api` tests fail
  2 suites / 3 of 5 tests, identical to rounds 1–3 (GB-001), not counted.
- **Integration / E2E:** route `/` rendered through the real Expo Router tree (`renderRouter`).
  No Maestro flow (out of scope, no user flow). App start in Expo Go / simulator not checked.
- **Accessibility (frontend):** UI unchanged since round 2 (`9ca2d91` touches only the config).
  Automated by RNTL role/name queries (AC-11), no interactive element (AC-12), font-scaling and
  fixed-size proxies (AC-13), computed contrast 21:1 (AC-14), orientation not locked (AC-16),
  lint guards (AC-9). axe does not apply (native). Keyboard/switch: nothing focusable.
  **Not checked (manual, before first release per architecture §7):** VoiceOver/TalkBack output
  and reading order, 200 % font size, 320 dp width, landscape, Xcode Accessibility Inspector /
  Android Accessibility Scanner, contrast on device, splash and status bar.
  `docs/accessibility.md` not created: out of scope per spec, scheduled for the pre-release audit.
- **Basic security:** error message constant, never the value (asserted for all 31 new rejection
  cases); `http` only with `__DEV__`; no ATS / cleartext exception; `.env` ignored by pattern;
  `.env.example` holds a non-secret dev URL. No auth or user data in this ticket.

## Failures
- `api-config.edge-cases.test.ts::FR-7 accepts the valid base URL "https://api.example.com:0" (round 4)`
  - **What happened:** `buildApiUrl("https://api.example.com:0", false)` throws.
  - **Expected (FR-7.3):** port is "decimal, 0–65535" → returns `https://api.example.com:0/v1`.
  - **Cause:** `apps/mobile/src/shared/config/api-config.ts:40` checks `value >= 1`.
  - **Steps:** `npm run build:shared`, then
    `npm test -w @gymbro/mobile -- src/shared/config/__tests__/api-config.edge-cases.test.ts`.
- `api-config.edge-cases.test.ts::FR-7 rejects "https://a..b" at start without leaking the value (round 4)`
  - **What happened:** `buildApiUrl("https://a..b", true)` returns `https://a..b/v1`.
  - **Expected (FR-7.2):** a DNS host consists of dot-separated labels of letters, digits and
    hyphens; an empty label is not a label → invalid → throw naming `EXPO_PUBLIC_API_BASE_URL`.
    (`https://.a.com` is already rejected by `BASE_URL_PATTERN`; only interior empty labels slip.)
  - **Cause:** `isValidHost` (`api-config.ts:91-98`) splits labels but never rejects an empty one;
    the host pattern `[a-z0-9][a-z0-9.-]*` allows `..`.
  - **Steps:** as above, or start the app with `EXPO_PUBLIC_API_BASE_URL=https://a..b`: it starts
    instead of failing fast.

## Not run (therefore not verified)
- `npm ls -w @gymbro/mobile` (AC-1), `git check-ignore apps/mobile/.env` (AC-6), Docker
  validation (AC-18), `npx expo install --check` (AC-20), `npx expo config --json` (AC-21),
  `npm ci` on a clean checkout (AC-17): refused by the permission policy of this run.
- Node 26: only Node 25.8.2 available.

## Observations (not counted, no AC)
- `https://api.example.com.` (trailing dot) is accepted (developer test). FR-7 does not say
  whether a trailing root dot is a "dot-separated label"; it resolves correctly, so no finding.
- Labels starting or ending with `-` (`https://-a.com`) are accepted; FR-7 does not forbid it.
- Unknown deep link renders Expo Router's English "Unmatched Route" screen (review note, B-01).
- A base URL ending in `/v1` yields `/v1/v1`; the spec does not define this case.

## Open questions
1. **Port 0.** FR-7.3 allows 0, the code rejects it, and port 0 is useless for a client.
   Recommendation: Kübra changes FR-7.3 to "1–65535" (matches the knowledge file); then the
   tester replaces the round-4 accept case with a reject case. Otherwise the developer changes
   line 40 to `>= 0`.
2. **Empty labels.** Recommendation: developer rejects empty interior labels (one check in
   `isValidHost`) and keeps the trailing-dot case; cheap and in line with the strict subset.
