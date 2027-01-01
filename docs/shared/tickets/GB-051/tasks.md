# Tasks: GB-051

Ordered, each independently testable. Feature ticket: every task ships with its tests.

## T1 — Clock-based fixed-window storage
- **Files**: `apps/api/src/common/rate-limit/user-rate-limit.storage.ts` (also exports the `USER_RATE_LIMIT_STORAGE` token). First read the installed `@nestjs/throttler` `.d.ts` to confirm the `ThrottlerStorage` signature.
- **Tests**: `apps/api/src/common/rate-limit/__tests__/user-rate-limit.storage.spec.ts` proving AC-5, AC-6 (window start, `timeToExpire` 60 / 40 / 1, a rejected request does not extend the window), AC-12 core (synchronous counting), AC-13 (stub `Clock`, no sleeping), edge cases (limit 1 / window 1 s, clock backwards, entries dropped after the window).
- **Depends on**: none

## T2 — `UserRateLimitGuard` (tracker, own storage, log event)
- **Files**: `apps/api/src/common/rate-limit/user-rate-limit.guard.ts`.
- **Tests**: `apps/api/src/common/rate-limit/__tests__/user-rate-limit.guard.spec.ts` proving AC-9 (user, IP fallback, fixed fallback key, never throws), FR-3 (key differs per handler), AC-11 unit part (the log line holds only route, user id, correlation id).
- **Depends on**: T1

## T3 — `@UserRateLimit` decorator with start-up validation
- **Files**: `apps/api/src/common/rate-limit/user-rate-limit.decorator.ts` (`applyDecorators(Throttle, UseGuards(UserRateLimitGuard))`).
- **Tests**: `apps/api/src/common/rate-limit/__tests__/user-rate-limit.decorator.spec.ts` proving AC-8 (0, -1, window 0, 2.5, window 1.5 throw naming the argument; `(1, 1)` valid; usable on method and class).
- **Depends on**: T2

## T4 — Wire the storage into `RateLimitModule`
- **Files**: `apps/api/src/common/rate-limit/rate-limit.module.ts` (provide and export `USER_RATE_LIMIT_STORAGE`; update the doc comment).
- **Tests**: covered by T5 (the decorator works in a module without per-module wiring) and `npm run lint` import boundaries (AC-14).
- **Depends on**: T1, T2

## T5 — Integration suite with test controller
- **Files**: `apps/api/test/user-rate-limit.integration-spec.ts` (test controller inside the file; `MutableClock` via `overrideProvider(Clock)`; Logger spy; users registered and signed in as in `training-posts.integration-spec.ts`).
- **Tests**: this file proves AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-10 (with the unchanged `auth-rate-limit.integration-spec.ts` plus an exhaust-one-check-the-other test), AC-11, AC-12, the class-level decorator edge case and the fresh-counter-for-new-user edge case.
- **Depends on**: T3, T4

## T6 — Performance check
- **Files**: `apps/api/src/common/rate-limit/__tests__/user-rate-limit.performance.spec.ts`.
- **Tests**: 10,000 users × 5 routes through tracker + storage; assert p95 < 5 ms; print the measured p95 for the test report.
- **Depends on**: T2

## T7 — Documentation
- **Files**: `docs/architecture.md` (rate-limit paragraph: per-IP `@AuthRateLimit`, per-user `@UserRateLimit`, in-memory, one process, restart resets), `docs/shared/prototype/api.md` (the `429 RATE_LIMITED` rule applies to both), `docs/index.md` (ADR link only if ADRs are listed there).
- **Tests**: none (docs); existing repo-level docs tests must still pass in `npm test`.
- **Depends on**: T5

## T8 — Command check
- **Files**: none.
- **Tests**: `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api` all exit 0; the diff shows no change in `package.json`, `environment.ts`, `.env.example` (AC-14).
- **Depends on**: T1–T7
