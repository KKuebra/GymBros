# NestJS throttler: per-IP and per-user rate limits

> Knowledge entry. Learned in GB-051 (`@UserRateLimit`). Decision behind it:
> [ADR 2026-12-28](../decisions/2026-12-28-user-rate-limit-clock-storage.md).

## Question
How do the two limiters in `apps/api/src/common/rate-limit/` work, how does an endpoint ticket use
`@UserRateLimit`, and what in `@nestjs/throttler` (^6.8) catches you out?

## Answer

**Using it (GB-029, GB-034, GB-035, GB-036):**
- Put `@UserRateLimit(limit, windowSeconds)` on the controller method (or class). Nothing to
  import into the module: `RateLimitModule` is `@Global()` and exports the storage token.
- On a class, every handler gets its own counter (the key holds class + handler + user id).
- Invalid arguments (0, negative, non-integer) throw when the file is loaded, so a typo breaks
  app start-up and every test that imports the controller, not a request.
- Every request that reaches the guard counts (2xx, 400, 404, 409 alike). If an endpoint must
  count only some cases, that is endpoint logic, not this decorator.
- The guard runs **before** the `ValidationPipe`, so field errors use up the limit too. With a small
  limit this hurts: five invalid `POST /v1/gyms` block a member for 24 hours. Write into the spec
  whether rejected requests count, and let the app validate with the same shared constants first.
  Malformed JSON fails in the body parser, before the guard, and does not count.

**Behaviour you cannot see from the decorator:**
- **Order:** the global `APP_GUARD` `AccessTokenGuard` runs before method/class `@UseGuards`, so
  401 requests are never counted. Do not add the decorator to `@Public()` routes; it then falls
  back to `ip:<req.ip>` (and `unknown` without IP) instead of failing.
- **Retry-After** is not set by our code. `ThrottlerGuard.handleRequest` sets it from the storage
  record's `timeToBlockExpire` before it calls `throwThrottlingException`; `ProblemDetailsFilter`
  turns the `ThrottlerException` into `429 RATE_LIMITED` (`application/problem+json`). If a throttler
  upgrade drops the header, set it in the guard's `throwThrottlingException` override, not in
  the storage. The integration tests for AC-1/5/6 catch this.
- **Default storage pitfall:** the built-in `ThrottlerStorageService` starts a *block* of
  `blockDuration` (default = `ttl`) from the rejected request, which moves the window end, and it
  uses `Date.now()` and timers. That is why `@UserRateLimit` has its own `UserRateLimitStorage` on
  the injected `Clock`. `@AuthRateLimit` still uses the default storage; the two never share state.
- **Key collisions:** the throttler key is a hash of class name + handler name + tracker. Two
  controllers with the same class name and handler name would share a counter. Keep class names
  unique.
- **In memory, one process:** counters reset on restart and do not span replicas.

**Writing a `ThrottlerGuard` subclass:**
- To use another storage, inject all three constructor args yourself and pass them to `super`:
  `@Inject(getOptionsToken()) options`, `@Inject(<STORAGE_TOKEN>) storage`, `reflector`.
- `ThrottlerGuard` already has a member named `logger`; name your own logger differently
  (`rateLimitLogger`) or the compiler complains.
- `getTracker(req: Record<string, unknown>)`: cast to a `type` alias, not an `interface`; an
  interface is not assignable from `Record<string, unknown>` without an index signature.
- `@Throttle({ default: { limit, ttl } })` takes `ttl` in **milliseconds** and overrides the global
  `AUTH_RATE_LIMIT` options only for routes that carry it.

**Testing:**
- Time: `overrideProvider(Clock).useValue(mutableClock)` (pattern from
  `test/user-rate-limit.integration-spec.ts` and `test/training-posts.integration-spec.ts`); no
  fake timers, no sleeping. Advance the clock beyond the window to reset a counter.
- Use a fresh user per test, so counters do not leak between tests. Create precondition rows
  through Prisma; rows created over HTTP count towards the limit.
- Lower the per-IP limit in one suite without touching env vars:
  `overrideProvider(getOptionsToken()).useValue({ throttlers: [{ limit, ttl }] })`.
- `trust proxy` is set in `main.ts`, not in `configureApp`. A test that needs `req.ip` from
  `X-Forwarded-For` calls `app.set("trust proxy", 1)` itself before `configureApp(app)`.
- Parallel supertest calls (`Promise.all`) need `await app.listen(0)` rather than only
  `app.init()`, so all calls hit one server and one storage.
- The shared integration env lifts `AUTH_RATE_LIMIT`; do not rely on its value in a new suite.

## Where it applies
- `apps/api/src/common/rate-limit/` (`user-rate-limit.{decorator,guard,storage}.ts`,
  `auth-rate-limit.decorator.ts`, `rate-limit.module.ts`)
- Every endpoint with a per-user limit: gym search/create, account deletion, blocks, reports
- `apps/api/test/user-rate-limit.integration-spec.ts`, `apps/api/test/auth-rate-limit.integration-spec.ts`

## Source
- GB-051 spec, plan, review; `docs/architecture.md` (rate limits section)
- ADR `docs/shared/decisions/2026-12-28-user-rate-limit-clock-storage.md`
- `@nestjs/throttler` README: https://github.com/nestjs/throttler
- GB-029 plan (risks), review note 1, integration tests `gym-search` and `gym-create`

_Last confirmed: 2027-01-01 in GB-029 (the `Retry-After` header on `429` is asserted in its Docker
run; which throttler code sets it was only read in GB-051)._
