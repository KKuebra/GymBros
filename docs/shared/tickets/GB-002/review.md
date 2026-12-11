---
blocker: 0   # must be fixed before the tester sees it
note: 6      # worth knowing, does not block
---

# Review: GB-002

> Written by the software-architect in the review phase (round 4, after test round 2 returned
> 5 failures for FR-7). Diff reviewed: `8549828...HEAD` (commits `8b5d36d`, `f88838b`,
> `9b4a32d`, `da110e3`, `2cdc453`; focus on `2cdc453`). Re-run locally during review:
> `npm run build:shared`, `npm test -w @gymbro/mobile` (15 suites, 134 tests, green, including
> the 5 `UNPARSEABLE_HOSTS` cases of the tester), `npm run lint -w @gymbro/mobile` (ESLint +
> `tsc --noEmit`, exit 0).

## Verdict
Clean. The FR-7 gap is closed at the root: `BASE_URL_PATTERN` now captures the host, and
`isValidHost` applies the WHATWG rules (a host ending in a numeric label must be a four-part
IPv4 with octets 0–255; a bracketed host must be a valid IPv6 with at most one `::` and an
optional IPv4 tail). The logic is split into short pure functions with named constants, the
error message stays constant without the value, tests cover both rejection and no false
rejection, and the knowledge file documents the rule including the intended strictness
(`https://1.2.3`, `https://0x7f.0.0.1` rejected). No new dependency.

## Blockers
None.

## Notes
- `apps/mobile/src/shared/config/api-config.ts:38-39` — `isValidIpv4Part` accepts leading
  zeros, so `https://09.1.1.1` or `https://08.0.0.1` pass, while the WHATWG parser reads a
  leading `0` as octal and rejects `08`/`09`. Fails only at the first request, not at start;
  unlikely typo, no AC case. → If tightened later: reject parts with a leading `0` and length
  > 1 (`/^(0|[1-9]\d{0,2})$/`), consistent with the documented "stricter than WHATWG" rule; add
  the two cases to `api-config.edge-cases.test.ts`.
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
  used Node 25.8.2 instead of 26. The Jest proxies pass. → Tester runs these commands in the
  next test round if the environment permits; otherwise Kübra runs them before merging the MR.
- `apps/mobile/src/app/` (no `+not-found.tsx`) — an unknown deep link (scheme `gymbro`) renders
  Expo Router's default English "Unmatched Route" screen with interactive elements. Out of this
  ticket's scope (only route `/`), but it conflicts with FR-16 and WCAG 3.1.1 once deep links
  matter. → B-01 (or the first ticket with navigation) adds a German `src/app/+not-found.tsx`
  from i18n keys with an RNTL a11y test.

## Done in this review
- Stack ADR addendum (FR-17) in `docs/shared/decisions/2026-12-09-tech-stack.md`, "Addendum
  2026-12-11 — installed app packages (GB-002)", still matches `apps/mobile/package.json` and the
  AC-20 allowlist; `2cdc453` adds no dependency.

## Checked
- [x] Every acceptance criterion is implemented — AC-3 to AC-16, Jest parts of AC-20 and AC-21
      by named tests; FR-7 now also rejects unparseable IPv4 and IPv6 hosts (tester round-2
      cases green); command-only parts open for the tester (see notes)
- [x] Architecture and layer boundaries respected — the fix stays inside
      `src/shared/config`; routes thin, `process.env` read only there (FR-5 test), colour
      literals only in the theme, `appBoundaries` active
- [x] Error handling, input validation, no secrets in code — message constant, never the value
      (asserted for every new invalid-host case); https only outside `__DEV__`
- [x] Tests cover the change — the 5 failing tester cases prove the fix; new FR-6 cases guard
      against false rejection of valid IPv4/IPv6/name hosts
- [x] Lint rules (function length, complexity) hold — `npm run lint -w @gymbro/mobile` exit 0

Open follow-ups (not this ticket): logo path in `docs/styleguide.md` §0 and §8 (ux-designer);
API to import `API_VERSION_PREFIX` instead of hard-coding `v1` (chore).
