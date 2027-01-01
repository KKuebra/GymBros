---
blocker: 0   # must be fixed before the tester sees it
note: 2      # worth knowing, does not block
---

# Review: GB-051

> Written by the software-architect in the review phase.

## Verdict
Clean: the design of the plan is implemented as written, every AC has a unit or integration test, and layer boundaries and the ADR hold. Two notes, neither blocks. Limit of this review: dependencies are not installed in this worktree, so I read the code and the tests but did not run them or the installed `@nestjs/throttler` sources. The tester runs the commands (AC-14).

## Blockers
None.

## Notes
- `apps/api/src/common/rate-limit/user-rate-limit.guard.ts:84-90` — `Retry-After` is not set by this code; it relies on `ThrottlerGuard.handleRequest` (throttler 6.x) setting the header from `timeToBlockExpire` before it calls `throwThrottlingException`. The code is correct under that assumption, and the integration tests (`user-rate-limit.integration-spec.ts:227,287,300`) would fail loudly if it does not hold. The tester should watch AC-1/AC-5/AC-6 first. → If a test fails here, set the header in the guard's `throwThrottlingException` override from the response; do not change the storage.
- `apps/api/src/common/rate-limit/user-rate-limit.storage.ts:85-91` — an expired entry for a key is replaced in `openEntry` without waiting for the sweep, which is right. A backwards clock jump can leave `expiresAt` far in the future relative to the new `now`; `secondsLeft` clamps the answer to `windowSeconds`, but the entry itself stays blocked until the real `expiresAt`. This is an edge case, not a regression: the spec only demands that the window is never longer than `windowSeconds` as reported, and production uses `SystemClock`. → No change needed. If it ever matters, start a new window when `expiresAt - now > ttl`.

## Checked
- [x] Every acceptance criterion is implemented. FR-1/AC-8 decorator validation, FR-2/FR-3 tracker plus throttler key (class, handler, tracker), FR-4 to FR-6 storage and guard order, FR-7/AC-9 tracker fallbacks, FR-9/AC-10 separate storage, FR-10/AC-11 one log line, FR-11/AC-13 injected `Clock`. AC-14 stays for the tester: no package, env variable or endpoint was added (diff touches no `package.json`, `environment.ts`, `.env.example`).
- [x] Architecture and layer boundaries respected. Code stays in `common/rate-limit`, no Prisma, no module imports; wiring through the global `RateLimitModule`; ADR written and linked from `docs/architecture.md` and `docs/index.md`; `docs/shared/prototype/api.md` updated.
- [x] Error handling, input validation, no secrets in code. Invalid arguments throw at decoration time; the tracker never throws; the log line holds route, user id and correlation id only; the counter key uses the verified user id, not the spoofable IP.
- [x] Tests cover the change. Unit tests for decorator, guard, storage and performance; integration test with its own test controllers (test folder only), `MutableClock`, logger spy, 20 parallel requests. Type `feature`, so no failing-test-first rule.
- [x] Lint rules (function length, complexity) hold, by reading: all functions are short and flat. `npm run lint` is not run here.
