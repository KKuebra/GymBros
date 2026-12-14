---
blocker: 0   # must be fixed before the tester sees it
note: 8      # worth knowing, does not block
---

# Review: GB-002

> Written by the software-architect in the review phase (round 6, after the product-owner
> rejected round 5: missing command evidence for AC-1, AC-6, AC-17, AC-18, AC-20, AC-21 and an
> outdated root `README.md`). Diff reviewed: `8549828...HEAD`, focus on `e119b02` (root README,
> tester tests `AppProviders.fail-fast.test.ts`, `api-config.edge-cases.test.ts`,
> `docs.test.ts`). Re-run during review on Node 25.8.2: `npm test -w @gymbro/mobile`
> (16 suites, 206 tests, green), `npm run lint -w @gymbro/mobile` (ESLint + `tsc --noEmit`,
> exit 0). `git check-ignore` and `npm ls` were refused by this run's permission policy.

## Verdict
Clean for the code. Rejection reason 2 is fixed: the root `README.md` row for `apps/mobile` now
names Expo SDK 58 and the placeholder screen, links `apps/mobile/README.md`, adds a "Run the
app" section with `build:shared`, the `.env` copy and the start command, and a test guards the
row. No production code changed since round 5 (`api-config.ts`, `AppProviders.tsx` unchanged).
Rejection reason 1 (command evidence) is not a code defect and cannot be fixed by the developer:
it needs a run with permission for `git`, `npm`, `npx expo` and `docker` (see first note).

## Blockers
None.

## Notes
- `docs/shared/tickets/GB-002/test-report.md` ("Not run") — the command parts of AC-1, AC-6,
  AC-17, AC-18, AC-20 and AC-21 are still unevidenced, and this review run was refused the same
  commands (`git check-ignore`, `npm ls`). Another developer round changes nothing; the tester
  will be refused again unless the clan permissions change. → Kübra allows `git check-ignore`,
  `npm ls`, `npm ci`, `npx expo install --check`, `npx expo config --json` and `docker compose`
  for the tester phase (or runs them once and pastes exit codes into `test-report.md`); the
  tester then records each exit code. Node 26 must be available for AC-17.
- `apps/mobile/src/providers/__tests__/AppProviders.fail-fast.test.ts:24` — restores with
  `process.env.EXPO_PUBLIC_API_BASE_URL = original`; if `original` is `undefined`, Node stores
  the string `"undefined"`, which leaks into later tests in the same worker. Harmless today
  because `jest.config.js` always sets a default. → `if (original === undefined) delete
  process.env.EXPO_PUBLIC_API_BASE_URL; else process.env.EXPO_PUBLIC_API_BASE_URL = original;`
- `apps/mobile/src/shared/config/api-config.ts:94` — one trailing root dot is still accepted
  (`https://api.example.com.`, `https://192.0.2.1.`); FR-7 does not list it, and `192.0.2.1.` is
  strictly not "exactly four decimal parts". Spec decision still open. → Kübra adds "one
  trailing dot is allowed" to FR-7.2 (recommended, matches code, tests and knowledge file);
  otherwise drop `replace(/\.$/, "")` and turn the two accept cases
  (`api-config.test.ts:58`, `api-config.edge-cases.test.ts:94`) into reject cases.
- `docs/shared/knowledge/expo-app-setup.md:44` — still says host names allow `[a-z0-9._-]`;
  the code rejects `_` (`api-config.ts:17`), and the section omits the `xn--` and leading-zero
  rules. Raised in round 5, not fixed. → Change to `[a-z0-9.-]` and add: "labels starting with
  `xn--` and IPv4 parts with leading zeros are rejected (FR-7)". Knowledge phase may do it.
- `apps/mobile/src/providers/AppProviders.tsx:8` — `apiConfig` is exported from `providers/`
  (now also relied on by the fail-fast test). If B-01 imports it into `src/shared/api`,
  `shared/` depends on `providers/`, the wrong direction of architecture §3. → In B-01 move
  `export const apiConfig = readApiConfig()` into `src/shared/config/index.ts`; `AppProviders`
  imports it for the fail-fast side effect; point the fail-fast test at the config module.
- `docs/architecture.md:68` — lists "safe area" under providers, but `AppProviders` relies on
  Expo Router's root `SafeAreaProvider`. → Change to "(i18n init, config check, status bar;
  safe area comes from Expo Router's root; later query client, auth session)".
- `.agentic/docker/compose.yml:27,47,63` — `agentic_prisma_cache` volume, outside the plan but
  justified in its comment; takes effect only after merge (clan reads `.agentic` from the main
  checkout). → Mention it in the MR description.
- `apps/mobile/src/app/` (no `+not-found.tsx`) — an unknown deep link (scheme `gymbro`) renders
  Expo Router's English "Unmatched Route" screen with interactive elements; conflicts with
  FR-16 and WCAG 3.1.1 once deep links matter. Out of scope. → First ticket with navigation adds
  a German `src/app/+not-found.tsx` from i18n keys with an RNTL a11y test.

## Done in this review
- Stack ADR addendum (FR-17) in `docs/shared/decisions/2026-12-09-tech-stack.md` still matches
  `apps/mobile/package.json`, `setup.md` and the AC-20 allowlist; `e119b02` adds no dependency.

## Checked
- [x] Every acceptance criterion is implemented — AC-3 to AC-16 and the Jest parts of AC-1,
      AC-6, AC-20, AC-21 by named tests; AC-2, AC-19 by commands (green in round 5). Command
      parts of AC-1, AC-6, AC-17, AC-18, AC-20, AC-21 still need evidence (first note,
      environment, not code).
- [x] Architecture and layer boundaries respected — routes thin, `process.env` read only in
      `src/shared/config`, colour literals only in the theme, `appBoundaries` active
- [x] Error handling, input validation, no secrets in code — constant error message without the
      value; https only outside `__DEV__`; strict host subset per FR-7
- [x] Tests cover the change — 206 tests green; fail-fast at module load now proven; root README
      guarded by `test/docs.test.ts`
- [x] Lint rules (function length, complexity) hold — `npm run lint -w @gymbro/mobile` exit 0

Open follow-ups (not this ticket): logo path in `docs/styleguide.md` §0 and §8 (ux-designer);
API to import `API_VERSION_PREFIX` instead of hard-coding `v1` (chore).
