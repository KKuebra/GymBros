# Integration tests that move the clock

> Knowledge entry. Example: `apps/api/test/training-posts-time-zone.integration-spec.ts` (GB-031).

## Question
How do we test "tomorrow", "after midnight" or "after N days" over HTTP, and why does a signed-in
test user suddenly get `401`?

## Answer
**Setup:** a `MutableClock extends Clock` passed with `overrideProvider(Clock).useValue(clock)`.
No fake timers. Reset it in `beforeEach`, because all tests of a file share one instance.

**Signing in uses two time sources:**

| What | Lifetime | Time source |
|---|---|---|
| Access token (JWT `exp`) | 15 minutes | real system time (`JwtService`), **not** `Clock` |
| Session (`refresh_tokens.expires_at`, checked by the guard on every request) | 30 days | injected `Clock` |

- Moving the clock by hours or days does not expire the access token. One sign-in is enough as long
  as all instants lie within 30 days after it.
- Moving it 30 days or more past the sign-in gives `401`, because the session counts as expired.
  Set the clock near the scenario instant **before** signing in, or sign in again after the jump.
- Moving the clock cannot test access-token expiry.
- `accessTokenExpiresAt` in the response is computed from `Clock`, so under a moved clock it does not
  match the JWT's real `exp`.

**Shared database:** other suites leave users and gyms behind, and a Wellpass viewer sees all
Wellpass people.
- Assert `toContain` / `not.toContain` on ids, never the exact feed.
- Create own gyms with random names. In `afterAll`, delete the users first, then the gyms
  (`gym_memberships.gym_id` is `NO ACTION`).

## Where it applies
- `apps/api/test/*.integration-spec.ts` with time-dependent rules (day lock, rate limits, retention)
- `apps/api/src/modules/auth/token.service.ts`, `apps/api/src/common/auth/access-token.verifier.ts`

## Source
- GB-031 `plan.md` (risks; its note that token expiry follows `Clock` holds only for the session),
  checked against the code above
- ADR [2026-12-11 access-token-session-check](../decisions/2026-12-11-access-token-session-check.md)

_Last confirmed: 2027-01-01 in GB-031_
