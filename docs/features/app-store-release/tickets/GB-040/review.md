---
blocker: 0
note: 3
---

# Review: GB-040

> Written by the software-architect in the review phase. Second round, after the review fix.

## Verdict
Clean for the tester: the retention blocker of round 1 is fixed in both languages and asserted by a
test, and `npm run test:site` passes (108/108). Three notes remain open.

## Blockers
- none

## Notes
- `infra/site/datenschutz.html:60` and `infra/site/en/privacy.html:58` — The access log is described
  as IP address, time and path. The Caddy access log holds the full URI including the query string
  (design §2) and, by Caddy's default format (not verified here), request headers such as the user
  agent. A reader is told less is logged than actually is. → Write "IP address, time, requested
  address including parameters, and browser or app identifier (user agent)" in both languages, or
  add it to the open items in `legal-review.md`.
- `docs/index.md:34` — The new `features/app-store-release/legal-review.md` is not listed in the
  index. → Add one line next to the app-store-release design entry.
- `packages/shared/src/constants/__tests__/constants.spec.ts:69` — Predates this ticket (plan risk
  7): the spec still expects `"2026-12-draft"`, but the constant is `"2027-01"`, so the shared test
  should fail (read, not run). → Fix the expected value in a separate small ticket.

## Checked
- [x] Every acceptance criterion is implemented (AC-1 to AC-17; legal correctness is Kübra's review)
- [x] Architecture and layer boundaries respected (static files only; checks moved out of the
  published `infra/site/`; no new package; no API, app or contract change)
- [x] Error handling, input validation, no secrets in code (no scripts or external resources)
- [x] Tests cover the change (`npm run test:site`: 108 passed, 0 failed)
- [x] Lint rules (function length, complexity) hold (by reading; ESLint was not run)
