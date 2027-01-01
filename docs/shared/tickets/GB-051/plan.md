# Plan: GB-051

> Written by the software-architect in the plan phase, next to `tasks.md`. Type: feature, area: backend, service: api.

## Approach
Add `@UserRateLimit(limit, windowSeconds)` next to `@AuthRateLimit` in `common/rate-limit/`, built on
the approved `@nestjs/throttler` (no new package, variable or endpoint).

- **Decorator** (`applyDecorators`): validates both arguments when evaluated (positive integers, else
  `throw new Error` naming the argument; FR-1), then applies `@Throttle({ default: { limit, ttl:
  windowSeconds * 1000 } })` and `@UseGuards(UserRateLimitGuard)`. Works on methods and classes.
- **Guard** `UserRateLimitGuard extends ThrottlerGuard`:
  - `getTracker(req)` returns `user:<userId>` from `req.user` (set by `AccessTokenGuard`), else
    `ip:<req.ip>`, else `unknown` (FR-2, FR-7, AC-9). Never throws.
  - Route isolation (FR-3) comes from throttler's `generateKey` (controller class + handler + tracker);
    a unit test pins it so a throttler change cannot silently break it.
  - `throwThrottlingException` logs one `rate_limited route=<Class.handler> userId=<id>
    correlationId=<id>` line (Nest `Logger`, nothing else; FR-10), then throws the standard
    `ThrottlerException`. `ProblemDetailsFilter` already maps it to `429 RATE_LIMITED` as
    `application/problem+json`; throttler sets `Retry-After` from the storage record.
  - The constructor gets its own storage via `@Inject(USER_RATE_LIMIT_STORAGE)` instead of the shared one (FR-9).
- **Storage** `UserRateLimitStorage implements ThrottlerStorage` on the injected `Clock` (ADR
  [2026-12-28](../../decisions/2026-12-28-user-rate-limit-clock-storage.md)): `Map<key, {hits, expiresAt}>`;
  the first hit starts the window; hits above the limit only raise `totalHits`; `timeToExpire =
  clamp(ceil((expiresAt - now) / 1000), 1, windowSeconds)`, so a clock jump backwards cannot lengthen the
  window; `isBlocked = hits > limit` with `timeToBlockExpire = timeToExpire`, so a rejected request never
  extends the window. `increment` does its work synchronously, so counts are exact under parallel
  requests (AC-12). Expired entries are swept lazily (at most once per clock second) on `increment`,
  no timers; `size()` serves the clean-up test.
- **Order (FR-6):** the global `APP_GUARD` `AccessTokenGuard` (AuthModule) runs before method-level
  `@UseGuards`, so unauthenticated calls answer 401 before the limiter and are never counted (AC-7).
- **Wiring:** the global `RateLimitModule` also provides and exports `USER_RATE_LIMIT_STORAGE`
  (`useClass: UserRateLimitStorage`). The guard is instantiated in the host module's injector and resolves
  throttler options, `Reflector`, `Clock` and the storage token from global modules, so there is no
  per-module wiring. No `AppModule` change.
- `@Throttle` metadata overrides the global `AUTH_RATE_LIMIT` options for this guard only;
  `@AuthRateLimit` routes keep the plain `ThrottlerGuard` and the default storage (FR-9, AC-10).

## Reused
- `@nestjs/throttler` (`ThrottlerGuard`, `Throttle`, `ThrottlerException`) and `RateLimitModule`.
- `ProblemDetailsFilter` (429 → `RATE_LIMITED`) and `correlationIdMiddleware` (`x-correlation-id`).
- `Clock` (`common/time/clock.ts`) and the `MutableClock` + `overrideProvider(Clock)` pattern of
  `apps/api/test/training-posts.integration-spec.ts` (including its way to register and sign in users).
- `RequestWithUser` / `AuthenticatedUser` (`common/auth/`), `HttpRequest` (`common/http/http-types.ts`).

## Changes
- `apps/api/src/common/rate-limit/user-rate-limit.decorator.ts` — new; validation, metadata, guard.
- `apps/api/src/common/rate-limit/user-rate-limit.guard.ts` — new; tracker, log event.
- `apps/api/src/common/rate-limit/user-rate-limit.storage.ts` — new; Clock-based fixed-window storage and the `USER_RATE_LIMIT_STORAGE` token.
- `apps/api/src/common/rate-limit/rate-limit.module.ts` — provide and export the storage token; doc comment.
- `apps/api/src/common/rate-limit/__tests__/user-rate-limit.{decorator,guard,storage,performance}.spec.ts` — unit tests.
- `apps/api/test/user-rate-limit.integration-spec.ts` — new; the test controller (two routes, plus a class-decorated controller with two handlers) lives in this file only.
- `docs/architecture.md` — short "Rate limits" paragraph: per-IP `@AuthRateLimit`, per-user `@UserRateLimit`, in-memory, one process, restart resets.
- `docs/shared/prototype/api.md` — state that `429 RATE_LIMITED` with `Retry-After` applies to both limiters.
- `docs/shared/decisions/2026-12-28-user-rate-limit-clock-storage.md` — ADR (written).
- `docs/index.md` — add the ADR link only if the file lists ADRs.

No changes to `packages/shared` (the code `RATE_LIMITED` exists), `environment.ts`, `.env.example`, `package.json`.

## Test strategy
- **Unit** (Jest, stub `Clock`, no sleeping over 100 ms, AC-13):
  - decorator: AC-8 (five invalid combinations throw naming the argument; `(1, 1)` valid; method and class).
  - guard tracker: AC-9 (user, IP only, neither); keys differ per handler (FR-3).
  - storage: window start, pass/limit, `timeToExpire` at t = 0/20/59/60 s (AC-5, AC-6), a rejected request keeps `expiresAt`, clock backwards, entries dropped after the window (`size()`), limit 1 / window 1 s.
  - performance: 10,000 users × 5 routes through tracker + storage with `performance.now()`; assert p95 < 5 ms and print the measured p95 for the test report. No extra library.
- **Integration** (`test/user-rate-limit.integration-spec.ts`, supertest, real PostgreSQL, `AppModule` + test controller, `overrideProvider(Clock)` with a `MutableClock`, Logger spy): AC-1, 2, 3, 4, 5, 6, 7, 10 (the unchanged `auth-rate-limit.integration-spec.ts` plus a cross-check that exhausting one limiter leaves the other alone), 11, 12 (`Promise.all` of 20).
  - AC-3: `trust proxy` is set in `main.ts`, not in `configureApp`, so the test sets it the same way (`app.set("trust proxy", …)`) before `init()` and sends two `X-Forwarded-For` values.
- **Commands (AC-14):** `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`. The shared integration env lifts `AUTH_RATE_LIMIT`; the new suite must not depend on it.
- No a11y tests (project override).

## Decisions
- ADR `docs/shared/decisions/2026-12-28-user-rate-limit-clock-storage.md`: own Clock-based storage instead of the default throttler storage.

## Risks / open questions
- **Throttler API assumed, not read from the installed package.** Dependencies are not installed in this worktree, so signatures (`ThrottlerStorage.increment(key, ttl, limit, blockDuration, throttlerName)` returning `totalHits`, `timeToExpire`, `isBlocked`, `timeToBlockExpire`; `ThrottlerGuard.getTracker`, `generateKey`, `throwThrottlingException`) come from `@nestjs/throttler` 6.x knowledge. T1 starts by reading the installed `.d.ts` and `throttler.guard.js` and adjusts the code, not the design. If `Retry-After` is not set from the storage record for blocked requests, the guard overrides the smallest possible hook to set it.
- **Route key collisions:** the throttler key hashes class name + handler name + tracker; two controller classes with identical class and handler names would share a counter. Accepted (Nest class names are unique in this app); a unit test pins that two handlers of one class differ.
- **Decision:** the `rate_limited` event is logged at `warn` via Nest `Logger` with route, user id and correlation id only.
- **Decision:** no second `APP_GUARD`; each endpoint ticket opts in with the decorator (explicit, like `@AuthRateLimit`).
- **Decision:** `trust proxy` stays unchanged. The per-user key does not depend on it; only the FR-7 fallback uses `req.ip`.
- **Decision:** the lazy sweep runs at most once per clock second. Memory is bounded by active users × routes plus at most one second of expired entries; unauthenticated requests never reach the limiter (FR-6).
- Two replicas and restarts: out of scope, documented in `docs/architecture.md`.
