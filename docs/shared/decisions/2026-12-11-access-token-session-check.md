# 2026-12-11 — Access tokens are checked against the session on every request

> Architecture Decision Record. Team decision under D15 (software-architect); Kübra reviews it in
> the PR. Affects every authenticated endpoint of every feature.

## Status
proposed (team, D15)

## Context
The account design issues a 15-minute HS256 JWT (`sub`, `sid` = refresh-token family) and an
opaque rotating refresh token. The global `AccessTokenGuard` (GB-006) verified only the JWT. So
after sign-out, password reset or change (sessions revoked), refresh-token reuse detection or
account deletion, an already issued access token kept working for up to 15 minutes. That is the
window in which a revoked attacker (stolen phone, taken-over account) can still read and write
data, and in which a deleted user's token reaches services (GB-017 A1, GB-018 A2 had to handle it
per endpoint). Load is small: ~200 users, one API process, PostgreSQL on the same host.

## Options
1. **JWT only, accept up to 15 min** — pro: no DB read per request / contra: "signed out" and
   "password changed" do not take effect at once; every endpoint must cope with a missing user.
2. **Shorter access tokens (e.g. 2 min)** — pro: no DB read / contra: window remains; six times
   more refresh traffic and more refresh races on mobile.
3. **Session check in the guard via a port** — pro: revocation and deletion take effect on the next
   request; one place; user existence guaranteed for every authenticated handler / contra: one
   indexed query per authenticated request.
4. **Denylist of revoked `sid`s in memory** — pro: no query on the hot path / contra: lost on
   restart (would need persistence anyway); second source of truth next to `refresh_tokens`.

## Decision
Option 3. After the JWT is verified, `AccessTokenGuard` calls the port
`SessionStatusReader.isActive(userId, sessionId): Promise<boolean>` (defined in `common/auth`,
GB-006). The implementation lives in the `auth` module (GB-009) and answers `true` only if a
`refresh_tokens` row exists with `family_id = sid`, `user_id = sub`, `revoked_at IS NULL` and
`expires_at > now()` (uses the existing `(family_id)` index; no join, the row disappears with the
user through `ON DELETE CASCADE`). `false` → `401 UNAUTHENTICATED`, same body as an invalid token.
No cache: a cache would bring the window back.

Wiring keeps the dependency rule (`common` never imports `modules`): GB-006 defines the port and
binds a **fail-closed** default (always `false`); GB-009 binds the real implementation for the
application. Tests bind an always-active fake (GB-006 test helper) or create a real session (GB-009
test helper).

## Consequences
- Sign-out, reset, change, reuse detection and deletion end access at once; handlers can rely on
  "the user exists".
- One extra indexed query per authenticated request; acceptable at the planned scale. Revisit (e.g.
  short in-process cache with a few seconds TTL) only on a measured problem.
- Realtime (M2): a socket is authenticated at connect with the same check; open sockets of a revoked
  session are closed when the session is revoked (decided in the M2 design).
- Feature tickets whose integration tests call protected endpoints need a session: either the fake
  reader (tickets without GB-009) or a real user and session (tickets after GB-009).
