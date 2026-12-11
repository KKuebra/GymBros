---
blocker: 0   # must be fixed before the tester sees it
note: 7      # worth knowing, does not block
---

# Review: GB-002

> Written by the software-architect in the review phase (round 5, after test round 4 returned
> 2 failures for FR-7: port `0`, empty label `https://a..b`). Diff reviewed: `8549828...HEAD`,
> focus on `9ca2d91` (strict host subset) and `cf20f72` (port 1–65535, empty labels, tests
> independent of Node's `URL`). Re-run during review on Node 25.8.2: `npm run build:shared`,
> `npm test -w @gymbro/mobile` (15 suites, 184 tests, green), `npm run lint -w @gymbro/mobile`
> (ESLint + `tsc --noEmit`, exit 0).

## Verdict
Clean. Both round-4 failures are fixed at the root and match the narrowed FR-7 (changelog
2026-12-11): `isValidPort` enforces 1–65535 (FR-7.3, spec changed by Kübra, the tester's
port-0 accept case was turned into a reject case), and `isValidHost` rejects any empty interior
label. The strict subset (no `_`, no `xn--` label, no hex/decimal last label unless strict
IPv4, no leading zeros in IPv4 parts or IPv6 IPv4 tails) is implemented in short pure functions
with named constants; the error message stays constant and never contains the value (asserted
for every round-4 rejection case). Removing the Node `URL` oracle from the tests is right: the
spec, not the runtime, defines the subset. No new dependency, no change outside
`src/shared/config`, tests and docs.

## Blockers
None.

## Notes
- `apps/mobile/src/shared/config/api-config.ts:94` with
  `apps/mobile/src/shared/config/__tests__/api-config.test.ts:58` and
  `api-config.edge-cases.test.ts:94` — one trailing root dot is accepted (`https://192.0.2.1.`,
  `https://api.example.com.`). FR-7 says "everything else is invalid" and does not list a
  trailing dot; strictly, `192.0.2.1.` is neither a four-part IPv4 nor a DNS name (its last
  label is a number). Harmless (WHATWG and DNS resolve it to the same host), but the tester may
  read it as a deviation. → Kübra adds "one trailing dot is allowed" to FR-7.2 (recommended,
  matches code, tests and knowledge file); otherwise drop line 94 `replace(/\.$/, "")` and turn
  the two accept cases into reject cases.
- `docs/shared/knowledge/expo-app-setup.md:44` — still says host names allow `[a-z0-9._-]`;
  since `9ca2d91` `_` is rejected (`BASE_URL_PATTERN`, `api-config.ts:17`). The section also
  omits the `xn--` and leading-zero rules. → Change to `[a-z0-9.-]` and add one sentence:
  "labels starting with `xn--` and IPv4 parts with leading zeros are rejected (FR-7)".
- `docs/shared/tickets/GB-002/test-report.md` — still reports round 4 (2 failures) although
  `cf20f72` fixes both. → Tester rewrites it in round 5; no action for the developer.
- `apps/mobile/src/providers/AppProviders.tsx:8` — `apiConfig` is exported from `providers/`. If
  B-01 imports it into `src/shared/api`, `shared/` depends on `providers/`, the wrong direction of
  architecture §3. → In B-01 move `export const apiConfig = readApiConfig()` into
  `src/shared/config/index.ts`; `AppProviders` imports it only for the fail-fast side effect.
- `docs/architecture.md:68` — lists "safe area" under providers, but `AppProviders` relies on
  Expo Router's root `SafeAreaProvider`. A B-01 developer may add a second provider. → Change to
  "(i18n init, config check, status bar; safe area comes from Expo Router's root; later query
  client, auth session)".
- `.agentic/docker/compose.yml:10-12` — new `agentic_prisma_cache` volume, outside the plan but
  justified in its comment; takes effect only after merge because clan reads `.agentic` from the
  main checkout. → Mention it in the MR description.
- `apps/mobile/src/app/` (no `+not-found.tsx`) — an unknown deep link (scheme `gymbro`) renders
  Expo Router's English "Unmatched Route" screen with interactive elements; conflicts with FR-16
  and WCAG 3.1.1 once deep links matter. Out of this ticket's scope. → First ticket with
  navigation adds a German `src/app/+not-found.tsx` from i18n keys with an RNTL a11y test.

## Done in this review
- Stack ADR addendum (FR-17) in `docs/shared/decisions/2026-12-09-tech-stack.md` still matches
  `apps/mobile/package.json`, `setup.md` and the AC-20 allowlist; `9ca2d91` and `cf20f72` add no
  dependency.

## Checked
- [x] Every acceptance criterion is implemented — AC-3 to AC-16 and the Jest parts of AC-20 and
      AC-21 by named tests; FR-7 (narrowed) covered by 31 reject and 12 accept cases of round 4
      plus the developer cases. Command-only parts (AC-1 `npm ls`, AC-6 `git check-ignore`,
      AC-17 clean `npm ci` on Node 26, AC-18 Docker, AC-20 `npx expo install --check`, AC-21
      `npx expo config --json`) remain for the tester; if the environment refuses them, Kübra
      runs them before merging.
- [x] Architecture and layer boundaries respected — change confined to `src/shared/config`;
      routes thin, `process.env` read only there, colour literals only in the theme,
      `appBoundaries` active
- [x] Error handling, input validation, no secrets in code — constant message without the value;
      https only outside `__DEV__`; strict host subset per FR-7
- [x] Tests cover the change — the two round-4 failures are now green; tests no longer depend on
      the Node version
- [x] Lint rules (function length, complexity) hold — `npm run lint -w @gymbro/mobile` exit 0

Open follow-ups (not this ticket): logo path in `docs/styleguide.md` §0 and §8 (ux-designer);
API to import `API_VERSION_PREFIX` instead of hard-coding `v1` (chore).
