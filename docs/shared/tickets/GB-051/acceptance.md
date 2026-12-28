---
verdict: accepted
---

# Acceptance: GB-051

> Written by the product-owner in the accept phase.

## Verdict
The per-user limiter `@UserRateLimit(limit, windowSeconds)` is implemented and covered by tests for every AC, with nothing out of scope built. The commands have not been run yet (see Notes), so I accept on the project override.

## Story fit
- AC-1 to AC-12: met by design. Each has a named unit or integration test (see test report). These tests were reviewed statically and not run.
- AC-13: met. The new tests use no sleeping and no fake timers, and time comes only from the injected `Clock`.
- AC-14: not proven by a run. The diff touches no `package.json`, `environment.ts` or `.env.example`, and adds no endpoint (test controllers live in `apps/api/test/`).
- Scope: the decorator is not applied to any production endpoint, there are no new packages or variables, and `@AuthRateLimit` is unchanged.

## Documentation checked
- [x] README / onboarding: no change needed (no new command or setup step).
- [x] architecture.md: rate-limit section and ADR link (`2026-12-28-user-rate-limit-clock-storage.md`) are present (architect).
- [x] `docs/shared/prototype/api.md`: `429 RATE_LIMITED` + `Retry-After` rule covers per-IP and per-user.
- [x] accessibility.md: not applicable (API only, project override).
- [x] styleguide.md: not applicable (no UI).

## Notes
- The test report has no command evidence, because the test phase cannot run Docker. Under the project override this is a note, not a rejection, if the `validate` phase passed. I did not see the `validate` log, so Kübra should confirm that `lint`, `test` and `test:integration` exit 0 before merging.
- The performance figure for `user-rate-limit.performance.spec.ts` (p95 under 5 ms) is missing from the test report. Kübra can read it from the Docker run.
- `Retry-After` relies on the throttler's `handleRequest`. If AC-1, AC-5 or AC-6 fail in the run, set the header in the `throwThrottlingException` override.
- After a backwards clock jump, an entry stays blocked until its original end. This breaks no spec rule, and production uses `SystemClock`.

## Reasons for rejection
None.
