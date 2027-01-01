# 2026-12-28 — Per-user rate limit uses its own Clock-based throttler storage

> Architecture Decision Record. Team decision (software-architect, GB-051). Affects every endpoint
> that uses `@UserRateLimit` (GB-029, GB-034, GB-035, GB-036).

## Status
proposed (team; Kübra reviews in the PR)

## Context
GB-051 needs a limit per authenticated user and route with a fixed window, an exact `Retry-After`,
and tests that move time without sleeping (FR-4, FR-5, FR-11). `@nestjs/throttler` is approved and
installed. Its default storage reads `Date.now()`, expires entries with timers, and after a limit
hit starts a **block** of `blockDuration` (default = `ttl`) from the rejected request. That block
would move the end of the window, which FR-4 and AC-6 forbid. The default storage is also shared
with `@AuthRateLimit`, which FR-9 wants independent.

## Options
1. **Default storage, fake timers in tests** — pro: no new code / contra: the block extends the
   window (AC-6 fails); tests do not use the injected `Clock` (FR-11); state shared with `@AuthRateLimit`.
2. **Default storage with `blockDuration: 0`** — pro: small / contra: still `Date.now()` and timers;
   still shared with `@AuthRateLimit`; the meaning of `0` is version-dependent.
3. **Own `ThrottlerStorage` on `Clock`, used only by a `ThrottlerGuard` subclass** — pro: exact fixed
   window, controllable time, isolated state, no timers, bounded memory / contra: ~60 lines of our
   own code, coupled to the throttler storage interface.
4. **Hand-written guard without throttler** — pro: no interface coupling / contra: the spec asks for
   a `ThrottlerGuard` subclass; the two limiters would diverge.

## Decision
Option 3. `UserRateLimitStorage` (in `common/rate-limit/`) implements `ThrottlerStorage` on the
injected `Clock`: a `Map` of key → `{ hits, expiresAt }`; the window starts at the first counted
request; `increment` is synchronous (exact under parallel requests); expired entries are swept
lazily (no timers). Rejected requests only raise `totalHits`, never `expiresAt`.
`UserRateLimitGuard extends ThrottlerGuard` with the user id as tracker and a `rate_limited` log event.

## Consequences
- Easier: dependent tickets only write `@UserRateLimit(n, s)`; tests use the existing `Clock` override.
- Harder: a throttler major upgrade must re-check the `ThrottlerStorage` and `ThrottlerGuard`
  signatures (the integration tests cover this).
- In-memory, one process: counters reset on restart and do not span replicas (documented in
  `docs/architecture.md`).
