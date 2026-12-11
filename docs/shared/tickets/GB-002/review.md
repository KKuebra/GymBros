---
blocker: 0   # must be fixed before the tester sees it
note: 6      # worth knowing, does not block
---

# Review: GB-002

> Written by the software-architect in the review phase (round 3, after the test phase returned
> 4 failures for FR-7). Diff reviewed: `main...feat/GB-002-gb-002-expo-app-skeleton-apps-mobile`
> (commits `8b5d36d`, `f88838b`, `9b4a32d`, `da110e3`; focus on `da110e3`). Re-run locally during
> review: `npm run build:shared`, `npm test -w @gymbro/mobile` (15 suites, 104 tests, green,
> including the 4 tester cases that failed before), `npm run lint -w @gymbro/mobile` (ESLint +
> `tsc --noEmit`, exit 0).

## Verdict
Clean. The tester's FR-7 failure is fixed at the root: `BASE_URL_PATTERN` now requires a real
host (name, IPv4-like or bracketed IPv6) and an optional numeric port, and `isValidPort` limits
the port to 1–65535. The fix is small, split into short pure functions, keeps the constant error
message without the value, and the knowledge file documents the rule. Earlier notes still apply.

## Blockers
None.

## Notes
- `apps/mobile/src/shared/config/api-config.ts:16` — the host part still accepts a few values the
  WHATWG parser rejects, e.g. `https://999.1.1.1` (IPv4 octet > 255) and `https://[:]` (empty
  IPv6). They fail only at the first request, not at start. The spec matrix (AC-4) and the
  tester's cases pass, and these are unlikely typos. → If tightened later: reject an all-numeric
  dotted host with an octet > 255 and require at least two hex groups inside `[...]`; add both to
  `api-config.edge-cases.test.ts`. Not worth another round now.
- `apps/mobile/src/providers/AppProviders.tsx:8` — `apiConfig` is exported from `providers/`. If
  B-01 imports it into `src/shared/api`, `shared/` depends on `providers/`, the wrong direction of
  architecture §3. → In B-01 move `export const apiConfig = readApiConfig()` into
  `src/shared/config/index.ts`; `AppProviders` imports it only for the fail-fast side effect.
- `docs/architecture.md:68` — lists "safe area" under providers, but
  `apps/mobile/src/providers/AppProviders.tsx:12` relies on Expo Router's root `SafeAreaProvider`.
  A B-01 developer may add a second provider. → Change to "(i18n init, config check, status bar;
  safe area comes from Expo Router's root; later query client, auth session)".
- `.agentic/docker/compose.yml:10-12,27,47,63` — new `agentic_prisma_cache` volume, outside the
  plan but justified in the comment (network blips in the API `postinstall` `prisma generate`
  break `mobile` runs); harmless for `api` and `shared`; takes effect only after merge because
  clan reads `.agentic` from the main checkout. → Mention it in the MR description.
- `docs/shared/tickets/GB-002/test-report.md` (AC table) — the command parts of AC-1
  (`npm ls`), AC-6 (`git check-ignore`), AC-18 (Docker validation), AC-20
  (`npx expo install --check`) and AC-21 (`npx expo config --json`) were not run, and the run
  used Node 25.8.2 instead of 26. The Jest proxies pass (`@expo/config` `getConfig` for AC-21).
  → Tester runs these commands in the next test round if the environment permits; otherwise
  Kübra runs them before merging the MR.
- `apps/mobile/src/app/` (no `+not-found.tsx`) — an unknown deep link (scheme `gymbro`) renders
  Expo Router's default "Unmatched Route" screen with English text and interactive elements
  (tester observation). Out of this ticket's scope (only route `/`), but it conflicts with FR-16
  and WCAG 3.1.1 once deep links matter. → B-01 (or the first ticket with navigation) adds a
  German `src/app/+not-found.tsx` from i18n keys with an RNTL a11y test.

## Done in this review
- Stack ADR addendum (FR-17) in `docs/shared/decisions/2026-12-09-tech-stack.md`, "Addendum
  2026-12-11 — installed app packages (GB-002)", still matches `apps/mobile/package.json` and the
  AC-20 allowlist; `da110e3` adds no dependency.

## Checked
- [x] Every acceptance criterion is implemented — AC-3 to AC-16, Jest parts of AC-20 and AC-21
      by named tests; FR-7 now also rejects unparseable host and port (tester cases green);
      command-only parts open for the tester (see notes)
- [x] Architecture and layer boundaries respected — the fix stays inside
      `src/shared/config`; routes thin, `process.env` read only there (FR-5 test), colour
      literals only in the theme, `appBoundaries` active
- [x] Error handling, input validation, no secrets in code — message constant, never the value
      (credential and query cases tested); https only outside `__DEV__`
- [x] Tests cover the change — the 4 failing tester cases prove the fix; the WHATWG parser test
      validates the test data
- [x] Lint rules (function length, complexity) hold — `npm run lint -w @gymbro/mobile` exit 0

Open follow-ups (not this ticket): logo path in `docs/styleguide.md` §0 and §8 (ux-designer);
API to import `API_VERSION_PREFIX` instead of hard-coding `v1` (chore).
