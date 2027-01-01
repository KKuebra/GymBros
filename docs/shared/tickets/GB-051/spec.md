---
ticket_id: GB-051
feature: shared
type: feature
area: backend
touched_services: [api]
depends_on: []
status: approved
---

# GB-051 — Per-user rate limit `@UserRateLimit(limit, windowSeconds)` in `common/rate-limit`

> Gate 3. Sources: `docs/features/app-store-release/design.md` §3.1 (`common/rate-limit`), §15, §19 (B1,
> spec change for GB-051); code `apps/api/src/common/rate-limit/` (`rate-limit.module.ts`,
> `auth-rate-limit.decorator.ts`), `common/problem/problem-details.filter.ts`,
> `apps/api/test/auth-rate-limit.integration-spec.ts`. Used by GB-029, GB-034, GB-035 and GB-036 (via
> GB-035). Moves the limiter work out of GB-029 (former FR-18). Stories: enables the per-user limits
> behind story AC-14, AC-24, AC-41, AC-46.

## Context

The API has one limiter today: `@AuthRateLimit()`, a `ThrottlerGuard` that counts per client IP with
one global limit (`AUTH_RATE_LIMIT` per `AUTH_RATE_WINDOW_SECONDS`) on public auth endpoints. The
release adds authenticated endpoints that need their own limit per signed-in user and per route
(gym search 60/min, gym create 5/day, account deletion 5/15 min, blocks 30/h, reports 20/h). Counting
by IP would punish users behind one shared address (mobile carrier NAT, gym Wi-Fi). One shared
decorator avoids four copies and keeps the module boundaries clean.

## Scope

- Decorator `@UserRateLimit(limit, windowSeconds)` in `apps/api/src/common/rate-limit/`, usable on a controller method (and on a controller class).
- A `ThrottlerGuard` subclass whose tracker is the authenticated user id.
- Registration so the decorator works in any module without per-module wiring (`RateLimitModule`, already global).
- Documentation: a short section in `docs/architecture.md` (rate limits: per-IP `@AuthRateLimit`, per-user `@UserRateLimit`) and in `docs/shared/prototype/api.md` (the `429 RATE_LIMITED` rule applies to both).

## Out of scope

- Applying the decorator to any endpoint (GB-029, GB-034, GB-035, GB-036 do that).
- Persistent or shared counters (Redis, database); the API runs as one process with in-memory counters, as today.
- New packages (`@nestjs/throttler` is already approved and installed), new environment variables, changes to `@AuthRateLimit` or its limits.
- Sliding windows or burst allowances; the algorithm is the fixed window of `@nestjs/throttler`.

## Requirements

- **FR-1** `@UserRateLimit(limit, windowSeconds)` takes a positive integer `limit` and a positive integer `windowSeconds`. Any other value (0, negative, non-integer) makes the application fail at start-up (when the decorator is applied), not at request time.
- **FR-2** The counter key is the **authenticated user id** (the id of the verified access token's subject, the same id the controller receives). It is not the client IP: two users with the same IP have separate counters; one user with two IPs has one counter.
- **FR-3** The counter is **isolated per route**: the key also contains the route (controller class and handler). Requests of a user to route A never change the counter of route B, also when both use the same limit and window.
- **FR-4** The first `limit` requests inside a window pass; request `limit + 1` and every later one inside the same window answer `429` with the problem body of the API (`code: "RATE_LIMITED"`, RFC 9457, `application/problem+json`) and the header `Retry-After` with an integer number of seconds from 1 up to `windowSeconds`, equal to the time until the window ends (rounded up). A rejected request does not extend the window.
- **FR-5** The window is a fixed window that starts with the first counted request of that user on that route. After `windowSeconds` the counter is zero again and the next request passes.
- **FR-6** Order of guards: authentication runs **before** the limiter. A request without a valid token answers `401 UNAUTHENTICATED` and is **not counted** (an unauthenticated caller cannot use up a user's budget, and cannot exhaust memory with fake ids).
- **FR-7** If the decorator is placed on a route that has no authenticated user (a developer mistake), the limiter keys by client IP, never throws and never answers `500`.
- **FR-8** Every request that reaches the limiter counts, whatever the later result (success, validation error, `404`, `409`). Whether a specific endpoint counts only some requests is not decided here; the endpoint tickets state "counted" cases themselves.
- **FR-9** `@UserRateLimit` and `@AuthRateLimit` are independent: a route may use one of them; their counters share no state; `@AuthRateLimit` behaves exactly as before.
- **FR-10** Logging: a `429` produced by the limiter writes no log line that contains a request body, token, email or other user data. At most one event `rate_limited` with the route name, the user id and the correlation id.
- **FR-11** The time source of the limiter can be controlled in tests (the limiter reads time from the injected `Clock`; tests provide a controllable one); the unit and integration tests of this ticket use it, and the dependent tickets use the same injected `Clock` for "after the clock advances".

## Acceptance criteria

- **AC-1** (FR-4) Given a route with `@UserRateLimit(3, 60)` and user A with a valid token, When A calls it 3 times within 60 seconds, Then all 3 answer success; the 4th answers `429` with `Content-Type: application/problem+json`, `code: "RATE_LIMITED"`, `status: 429`, and a `Retry-After` header that is an integer between 1 and 60.
- **AC-2** (FR-2) Given the route of AC-1, user A has used up the limit, and user B calls from the same IP (same test client address) with B's token, Then B's 3 requests pass and B's 4th answers `429`; A's counter is not changed by B's requests.
- **AC-3** (FR-2) Given user A calls from two different client addresses (header `X-Forwarded-For` with the API's trust-proxy setting as in production, or two test sockets), Then both addresses share one counter: the 4th request answers `429` regardless of the address.
- **AC-4** (FR-3) Given two routes R1 and R2, each with `@UserRateLimit(2, 60)`, and user A calls R1 twice, Then A's request to R2 still passes, and A's 3rd request to R1 answers `429`; given the same handler is reached by two users, counters stay separate (AC-2).
- **AC-5** (FR-5) Given `@UserRateLimit(3, 60)` and the limit used up at t = 0 s, When the clock advances by 59 s, Then the next request still answers `429` with `Retry-After` of 1; When the clock advances to 60 s, Then the next request passes and counts as the first of a new window.
- **AC-6** (FR-4) Given the limit is used up at t = 0 s and a request at t = 20 s, Then `Retry-After` is 40; the rejected request at t = 20 s does not move the end of the window (a request at t = 60 s passes).
- **AC-7** (FR-6) Given no token, an expired token and a malformed token, When each calls the route 10 times, Then every call answers `401 UNAUTHENTICATED` (never `429`), and a valid user's counter is unchanged afterwards.
- **AC-8** (FR-1) Given `@UserRateLimit(0, 60)`, `@UserRateLimit(-1, 60)`, `@UserRateLimit(3, 0)`, `@UserRateLimit(2.5, 60)` and `@UserRateLimit(3, 1.5)`, Then applying each throws an error naming the invalid argument when the decorator is evaluated (unit test); `@UserRateLimit(1, 1)` is valid.
- **AC-9** (FR-7) Given the tracker function receives a request without an authenticated user, Then it returns a key based on the client IP and does not throw; given a request without user and without an IP, Then it returns a fixed fallback key and does not throw.
- **AC-10** (FR-9) Given a route with `@AuthRateLimit()` and a route with `@UserRateLimit(2, 60)`, Then the existing tests of `auth-rate-limit.integration-spec.ts` pass unchanged, and exhausting one limiter does not change the other.
- **AC-11** (FR-10, privacy) Given a logger spy and a `429` for a request with a body containing the text "geheim4711" and an `Authorization` header, Then no log line contains "geheim4711", the token or an email; at most one line `rate_limited` with route name, user id and correlation id exists.
- **AC-12** (FR-4, FR-5) Given 20 parallel requests of one user against `@UserRateLimit(5, 60)`, Then exactly 5 pass and 15 answer `429`; no `500`.
- **AC-13** (FR-11) Given the unit tests, Then they advance time with the same mechanism the integration tests use, and no test uses real sleeping for longer than 100 ms.
- **AC-14** (quality) Given `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, Then all exit 0; no dependency, environment variable or endpoint was added; the import boundaries of `eslint/team-rules.mjs` accept `common/rate-limit` use from modules.

## Edge cases

| Case | Expected |
|---|---|
| Limit 1, window 1 second | Valid; the 2nd request in the same second answers `429` with `Retry-After: 1` |
| Decorator on a controller class with several handlers | Each handler has its own counter (FR-3) |
| User deleted and a new account created | The new user id has a fresh counter (key is the id) |
| API restart | Counters reset (in-memory by design; documented in `docs/architecture.md`) |
| Clock jumps backwards | No counter becomes negative; the window ends at the original end time or earlier, never later than `windowSeconds` after its start |
| Two replicas of the API | Out of scope (one process); noted in the architecture doc as a limit |
| Very many different users | One in-memory entry per user and route; entries are dropped when their window ends (no unbounded growth, checked by a unit test that counts entries after the window) |
| `X-Forwarded-For` spoofing | Irrelevant for the per-user key (AC-3); only the fallback of FR-7 uses the IP |

## Quality requirements

- **Security:** the limit is keyed by a verified identity, so it cannot be bypassed by changing IP and cannot be used to lock out another user (AC-2, AC-7); authentication before limiting (FR-6); no data in the `429` response beyond the standard problem fields.
- **Reliability:** `Retry-After` is correct to the second (AC-5, AC-6); parallel requests are counted exactly (AC-12); the limiter never answers `500` (AC-9).
- **Performance:** the limiter adds less than 1 ms p95 per request (unit benchmark with 10,000 users and 5 routes, noted in the test report; pass bound 5 ms for CI stability); memory is bounded by active users times routes (edge-case row).
- **Privacy (GDPR):** the in-memory counters hold the user id and counts only, no personal data beyond that, and are never written to disk or logs (FR-10).

## Test notes

- Unit: argument validation (AC-8), tracker function (AC-9), entry clean-up, time source (AC-13).
- Integration (supertest, real PostgreSQL for the auth part, a test controller with two routes under `@UserRateLimit`, injected `Clock`, logger spy): AC-1 to AC-7, AC-10 to AC-12.
- Command check: AC-14.
- The test controller lives in the test folder only and is not part of the production module.
