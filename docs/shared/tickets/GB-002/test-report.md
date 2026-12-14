---
passed: 224
failed: 0
---

# Test report: GB-002

> Written by the tester in the test phase (round 6, after review round 6 / `e119b02`; no
> production code changed since round 5). `failed > 0` sends the ticket back to the developer.

## Result
Passes: every Jest-checkable acceptance criterion and all edge cases pass (224/224). The
command-only checks are still refused by this run's permission policy; they are listed under
"Not run" and are not verified.

Counts are Jest tests of `@gymbro/mobile` (`npm test -w @gymbro/mobile`, 16 suites, 224 tests:
206 existing + 18 added by the tester in round 6). Run on 2026-12-11, macOS, **Node 25.8.2**
(repo pins Node 26; Node 26 is not installed here).

## Acceptance criteria
| AC | Test | Result |
|---|---|---|
| AC-1 | `test/dependencies.test.ts::AC-20 resolves expo to SDK 58 in package-lock.json`; `test/app-config.edge-cases.test.ts::AC-1 @gymbro/mobile is a private workspace matched by apps/*` | pass (command `npm ls -w @gymbro/mobile` **not run**: refused) |
| AC-2 | `tsc --noEmit` in root `npm run lint` after `npm run build:shared` → exit 0; `strict: true` | pass |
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
| AC-17 | root `npm run lint` → exit 0 (api, mobile, shared); root `npm run build` → exit 0 (mobile `expo export` ios + android, shared `tsc`); `npm test` mobile 224/224, shared exit 0; api 3 of 5 fail = known GB-001 bug (`git diff 8549828 HEAD -- apps/api` empty). Clean `npm ci` on Node 26 **not run** | pass for mobile and shared; api unchanged |
| AC-18 | Docker validation | **not run**: `docker` not permitted |
| AC-19 | root `npm run build` → bundles in `apps/mobile/dist/`, exit 0; `git status` shows nothing under `dist/` | pass |
| AC-20 | `test/dependencies.test.ts::AC-20 …` (18 tests); `git diff 8549828 HEAD -- package.json packages/shared/package.json` empty | pass (command `npx expo install --check` **not run**: refused) |
| AC-21 | `test/docs.test.ts::AC-21 …` (2 tests); `test/app-config.edge-cases.test.ts::AC-21 FR-15 …` | pass (CLI `npx expo config --json` **not run**: refused) |

## Coverage
- **Function and edge cases**
  - Round 6, added by the tester:
    - `src/shared/config/__tests__/api-config.edge-cases.test.ts`
      - 8 reject cases with `__DEV__ = false`, each asserting that the message names the
        variable and does not contain the value: `https:/host`, `https:///host`, `//host`,
        no scheme, port `+443`, Arabic-Indic digits as port, zero-width space and soft hyphen
        in the host.
      - 5 accept cases: upper-case `::FFFF:` IPv4 tail, IPv6 group with leading zeros
        (`[0001::]`), full zero IPv6, Android emulator host `http://10.0.2.2:3000` with
        `__DEV__`, and surrounding NBSP trimmed.
      - A 200 000-character invalid value is rejected immediately, so the pattern has no
        catastrophic backtracking.
    - `PlaceholderScreen.edge-cases.test.tsx`
      - FR-11: content centred horizontally and vertically with `space.4` padding.
      - FR-11: the screen fills with `color.bg.default` (`flex: 1`).
      - FR-15: light status bar content (`barStyle="light-content"`). This is a structure check
        only; the status bar on a device is not checked.
    - `AppProviders.fail-fast.test.ts`
      - NFR-3: a failing start-up check writes nothing about the value to `console.*`.
  - Test hygiene: both env-restoring tests now delete the variable instead of assigning
    `undefined`. This was a review note; only test files changed.
  - Not applicable because the app has no input and no data: double submit, permissions,
    paging. Offline: the app makes no request (`NFR-3 makes no network request …`).
- **Regression:** root lint and build exit 0 for all workspaces; all 206 earlier mobile tests
  still pass. `@gymbro/api` fails 2 suites / 3 of 5 tests, the same as rounds 1–5 (GB-001).
  These failures are not counted because the branch does not touch `apps/api`.
- **Integration / E2E:** route `/` is rendered through the real Expo Router tree
  (`renderRouter`). There is no Maestro flow: out of scope, and there is no user flow. App start
  in Expo Go or on a simulator was not checked.
- **Accessibility (frontend):** the UI is unchanged since round 2.
  - Automated checks:
    - RNTL role/name queries find the logo (`image` / "GymBros") and the status text (AC-11).
    - Nothing else is readable (AC-11) and there is no interactive element (AC-12).
    - Font-scaling and fixed-size proxies pass (AC-13).
    - Computed contrast is 21:1 (AC-14).
    - Orientation is not locked (AC-16).
    - Lint guards are active (AC-9).
  - axe does not apply (native app). Keyboard/switch: nothing is focusable, so there is no
    focus order to check.
  - **Still to check manually (before the first release, architecture §7):**
    - VoiceOver and TalkBack: spoken output, reading order, and the language used for German
      (Android has no app-level language entry in `app.json`; iOS uses
      `CFBundleDevelopmentRegion: de`).
    - 200 % font size, 320 dp width, landscape.
    - Xcode Accessibility Inspector, Android Accessibility Scanner.
    - Contrast on a device; splash and status bar.
  - `docs/accessibility.md` not created: the spec lists it under "Out of scope" (see open
    question 2).
- **Basic security:**
  - Error message:
    - It is a constant and never contains the value; this is asserted for every reject case in
      rounds 4–6, including credentials, query tokens and invisible code points.
    - Nothing about the value is logged on failure.
  - `http` is accepted only with `__DEV__`; no ATS or cleartext exception exists.
  - `.env` is ignored by a `.gitignore` pattern (the `git check-ignore` command itself was not
    run). `.env.example` holds a non-secret development URL.
  - `process.env` is read only in `src/shared/config`.
  - No auth and no user data in this ticket.

## Failures
None.

## Not run (therefore not verified)
- Refused by this run's permission policy (requested again in round 6, refused again):
  - `npm ls -w @gymbro/mobile` (AC-1)
  - `git check-ignore apps/mobile/.env` (AC-6)
  - `npx expo install --check` (AC-20)
  - `npx expo config --json` (AC-21)
- Not attempted because the same permissions are missing:
  - Docker validation (AC-18)
  - Clean `npm ci` on Node 26 (AC-17)
- Node 26: only Node 25.8.2 is available.

## Observations (not counted, no AC)
- **Path content is not checked.** The pattern accepts any non-whitespace characters except
  `?` and `#` in the path, so the value is passed on unchanged. For example,
  `https://api.example.com/\u0000`, `/ä`, `/<script>` and `/a\b` are accepted.
  - FR-7 says only "optional path", so this is not a failure.
  - The value comes from the build environment, not from users.
  - Recommendation: when B-01 adds the API client, limit the path to RFC 3986 `pchar`.
- **Trailing root dot accepted:** `https://api.example.com.` and `https://192.0.2.1.` are
  accepted. The spec decision is still open (open question 1).
- **Labels and port format:**
  - A label may end with `-` (`a-.example.com`) or be longer than 63 characters; FR-7 forbids
    neither.
  - A leading `-` is rejected only on the first label.
  - A port with leading zeros (`:080`) is accepted and kept as written.
- **`/v1` duplicated:** a base URL that already ends in `/v1` yields `/v1/v1`.
- **Unknown deep link:** it renders Expo Router's English "Unmatched Route" screen (review
  note, B-01).
- **Outdated knowledge note:** `docs/shared/knowledge/expo-app-setup.md:44` still says host
  names allow `_` (review note, knowledge phase).

## Open questions
1. **Trailing root dot.** Recommendation: Kübra adds "one trailing dot is allowed" to FR-7.2
   (this matches the code, the tests and DNS practice). Otherwise the developer removes
   `replace(/\.$/, "")` in `api-config.ts:94`.
2. **`docs/accessibility.md`.** The tester role requires updating it for UI tickets; the spec
   excludes it. Recommendation: create it in the pre-release audit ticket, as the spec says.
   Not done here.
3. **Command-only checks.** Recommendation: Kübra runs these once before merging and pastes the
   exit codes, or allows them for the next clan run:
   - `npm ls -w @gymbro/mobile`
   - `git check-ignore apps/mobile/.env`
   - `npx expo install --check` and `npx expo config --json` in `apps/mobile`, with `.env`
     copied from `.env.example`
   - the Docker validation on Node 26

   Another clan round cannot verify them without these permissions.
