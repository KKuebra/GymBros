---
passed: 0
failed: 0
---

# Test report: GB-051

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
No test could be executed in this phase (no installed dependencies, Docker commands not permitted), so nothing counts as passed; a static review of the code and tests against the spec found no AC/edge-case failure.

## Commands

| Command | Result |
|---|---|
| `npm test` (worktree, Node v24.16.0) | not run: `jest: command not found` (workspace `@gymbro/shared`), no `node_modules` in the worktree |
| `npm run lint`, `npm run test:integration -w @gymbro/api`, `npm run build` | not run: same reason; needs `DATABASE_URL` and Node 26 |
| `docker compose -f .agentic/docker/compose.yml -p agentic-shared up/run …` | refused by the permission list |
| `docker run --rm node:26 …` | refused by the permission list |

Per `docs/shared/knowledge/clan-run-evidence.md` this is the known limit of the headless test phase. Under the project override, missing command evidence is a note, not a failure, if the `validate` phase (Docker) passed. I did not see the `validate` log. Tested commit: `7f93bf3`.

## Acceptance criteria
Static review only: "covered" means a test exists that, as written, proves the AC. None of them was run, so none is counted as `passed`.

| AC | Test | Result |
|---|---|---|
| AC-1 | `user-rate-limit.integration-spec.ts::answers 429 as a problem with Retry-After after the limit (AC-1)` | not run (test covers AC) |
| AC-2 | `…::keeps separate counters for two users behind one IP (AC-2)`, `…::does not change a user's counter by another user's requests (AC-2)` | not run (covered) |
| AC-3 | `…::shares one counter for one user across client addresses (AC-3)` (`X-Forwarded-For`, `trust proxy` 1 as in `main.ts`) | not run (covered) |
| AC-4 | `…::isolates the counters per route (AC-4)`, `…::gives each handler of a class-decorated controller its own counter` | not run (covered) |
| AC-5 | `…::ends the window exactly after windowSeconds (AC-5)`; `user-rate-limit.storage.spec.ts::reports the seconds until the window ends, rounded up (AC-5, AC-6)` | not run (covered) |
| AC-6 | `…::does not move the end of the window by a rejected request (AC-6)` (Retry-After 40, passes at 60 s) | not run (covered) |
| AC-7 | `…::answers 401 to invalid tokens without counting them (AC-7)` (none, expired, malformed, 10 calls each, then the counter is checked) | not run (covered) |
| AC-8 | `user-rate-limit.decorator.spec.ts` (0, −1, non-integer, `(1, 1)` valid, class definition throws) | not run (covered) |
| AC-9 | `user-rate-limit.guard.spec.ts::userRateLimitTracker (AC-9)` (user, IP, fixed fallback) | not run (covered) |
| AC-10 | `…::keeps @AuthRateLimit and @UserRateLimit independent (AC-10)`; `auth-rate-limit.integration-spec.ts` unchanged by the diff (`git show --stat HEAD`) | not run (covered) |
| AC-11 | `…::logs a 429 without body, token or email (AC-11)`; `user-rate-limit.guard.spec.ts::logs one rate_limited line …` | not run (covered) |
| AC-12 | `…::counts parallel requests exactly (AC-12)`; `user-rate-limit.storage.spec.ts::counts calls that were started together exactly` | not run (covered) |
| AC-13 | No `setTimeout`, sleep or fake timers in the new tests (grep); time only through `MutableClock` / injected `Clock` | static check ok |
| AC-14 | `lint`, `test`, `test:integration` | **not run**. Static: the diff touches no `package.json`, `environment.ts` or `.env.example` and adds no endpoint (test controllers live in `apps/api/test/`) |

## Coverage
- Function and edge cases (static): limit 1 / window 1 s, clock jump backwards, entry clean-up after the window (`storage.spec.ts`) and the class-level decorator are tested. "User deleted, new account" is tested in the integration spec. "Restart" and "two replicas" are documented only (`docs/architecture.md`).
- Performance bound (p95 < 5 ms, 10,000 users × 5 routes): `user-rate-limit.performance.spec.ts` exists, **not measured**. The figure for the report is missing.
- Regression: not run.
- Integration / E2E: not run. The integration spec needs real PostgreSQL and `DATABASE_URL`.
- Accessibility: not applicable (API only; project override: no a11y tests).
- Basic security (static): the key is the verified `request.user.userId`, not the IP; the guard is method/class-level and the global `AccessTokenGuard` runs first, so 401 requests are never counted (FR-6); the tracker never throws; the log line holds only route, user id and correlation id; the key includes class and handler through the throttler's `generateKey`; counters live in memory only.

## Notes (not failures)
- `Retry-After` is not set by this ticket's code. It relies on `ThrottlerGuard.handleRequest` (`@nestjs/throttler` ^6.8.0) setting it from `timeToBlockExpire`. AC-1, AC-5 and AC-6 prove this once they run; if they fail, set the header in the `throwThrottlingException` override. Not verified here because the package is not installed.
- After a backwards clock jump the entry stays blocked until its original `expiresAt`, while `Retry-After` is clamped to `windowSeconds` (review note 2). No spec rule is violated. A client that follows the header may be rejected once more. Production uses `SystemClock`.
- The integration spec shares one `MutableClock` across its tests. The tests use separate users and routes, so they stay independent. The clock advances 120 s in total; the access token lives longer (`ACCESS_TOKEN_TTL_SECONDS`), but I did not check the value.
- I added no tests: the existing ones cover every AC and an unrun test would be unverified.

## Failures
None found. Nothing was executed, so this is not a proof. A developer or the Docker `validate` run must show exit 0 for `npm run lint`, `npm test` and `npm run test:integration -w @gymbro/api`, and a performance figure for `user-rate-limit.performance.spec.ts`, as in `docs/shared/knowledge/clan-run-evidence.md`.
