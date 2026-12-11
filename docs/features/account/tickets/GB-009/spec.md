---
ticket_id: GB-009
feature: account
type: feature
area: backend
touched_services: [api]
depends_on: [GB-006]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-009 — `auth` module: users, sessions, password hashing

> Sources: `docs/features/account/story.md` (AC-14 to AC-18, AC-A-security), `design.md`
> ("Backend", "Data model", "API contract", "Rules behind the contract", "Security and GDPR"),
> `docs/architecture.md` §4 (authentication, password rules, hashing parameters, brute-force
> protection). Needs GB-004 (errors, throttler) and GB-003 (contract) through GB-006.

## Goal

A verified user can sign in with email and password, keep the session by refresh-token rotation,
and sign out. Passwords are stored only as Argon2id hashes. The module owns the `users` and
`refresh_tokens` tables and exports the service methods the `account` module (GB-010, GB-011,
GB-017) needs. Sign-in does not reveal whether an email exists, and is rate limited.

## Scope

- Prisma migration `users`, `refresh_tokens` (CHECKs and partial index as SQL).
- `modules/auth/`: `PasswordHasher` (Argon2id), `PasswordPolicy` with the common-password list,
  `TokenIssuer`, refresh-token repository, `AuthService`, `AuthController`
  (`POST /v1/auth/sessions`, `POST /v1/auth/sessions/refresh`,
  `DELETE /v1/auth/sessions/current`).
- A transaction helper in `database/` shared by modules (A3) with `afterCommit`, test helper for
  verified users with a session.
- The real `SessionStatusReader` (port of GB-006) and its binding for the application (FR-17).

## Assumptions

1. **A1** — Password length is counted in Unicode code points (`[...pw].length`), as for the
   display name; 8 to 128 inclusive. Passwords are compared exactly as entered (no trim, no case
   change) against the common-password list; list entries are matched exactly.
2. **A2** — The common-password list is a data file of exactly the 10,000 most common passwords
   checked into `apps/api` (`src/modules/auth/data/common-passwords.txt`, one per line), taken from
   a public MIT-licensed source (e.g. SecLists); the source and licence are named in a header
   comment of a README beside it. No package.
3. **A3** — A sign-up writes `users` (this module) and `one_time_codes` (module `account`) in
   one transaction (account design). To keep "only `auth` touches `users`", this ticket adds a
   `TransactionRunner.run(fn)` in `database/` and lets `AuthService` methods named in FR-9 accept
   an optional opaque `TransactionContext`. This is not in the design; it is the smallest way to
   satisfy it (confirmed by architect 2026-12-11). The runner also gets `afterCommit(ctx, fn)`
   (FR-18), which later tickets (GB-010, GB-011, GB-015) use to send mail or finish work only after
   a successful commit.
4. **A4** — The password hash cost is injectable. Production constants: Argon2id, m = 19456 KiB,
   t = 2, p = 1, 16-byte random salt, 32-byte output, PHC string. Tests bind cheap parameters
   (m = 64 KiB, t = 1) so test suites stay fast; one test asserts the production constants.
5. **A5** — At most 2 hash computations run at the same time (queue the rest), so a burst of
   sign-ins cannot starve the 2-vCPU server (architecture §9).
6. **A6** — All sign-in attempts count for the sign-in limits, successful or not (the throttler
   of GB-004 counts requests). The short and daily limits are keyed per email **and** IP (hashed
   together), so an attacker from one IP can lock the account only for that IP; the owner on
   another IP is not affected. A separate cap of 100 attempts per day per email across all IPs
   bounds distributed guessing. Residual risk, accepted for the MVP: a distributed attack with
   100 or more attempts per day against one email makes sign-in for that email answer `429` for
   the rest of the day (confirmed by architect 2026-12-11).
7. **A7** — Expired refresh-token rows are not purged in this ticket; they hold no personal data
   beyond the user id and go with the account (cascade).
8. **A8** (confirmed by architect 2026-12-11) — Body validation of sign-in: `email` and `password` required strings; `email` longer
   than 254 or `password` longer than 128 code points is `400 VALIDATION_ERROR` (`TOO_LONG`), so
   hashing work stays bounded. Not listed in the account design table; added here.

## Requirements

### Data

- **FR-1** — Migration creates `users` with columns of the design (`id uuid default uuidv7()`,
  `email`, `password_hash`, `email_verified_at` null, `age_confirmed_at`, `terms_version`,
  `terms_accepted_at` (all three not null), `created_at`, `updated_at`) and constraints:
  `UNIQUE (email)`; `CHECK (email = lower(btrim(email)))`; `CHECK (char_length(email) <= 254)`;
  `CHECK (password_hash LIKE '$argon2id$%')`; partial index `users_unverified_created_idx` on
  `(created_at) WHERE email_verified_at IS NULL`.
- **FR-2** — Migration creates `refresh_tokens` (`id`, `user_id` → `users` `ON DELETE CASCADE`,
  `family_id`, `token_hash` unique, `expires_at`, `used_at` null, `revoked_at` null, timestamps)
  with indexes on `(user_id)` and `(family_id)`.
- **FR-3** — Email is stored normalised: trimmed and lower-cased with the same function the
  throttler of GB-004 uses (one exported `normalizeEmail`).

### Hashing and policy

- **FR-4** — `PasswordHasher.hash(password)` returns a PHC string `$argon2id$v=19$m=…,t=…,p=…$…`
  using `node:crypto` `argon2()` (A4). `verify(password, phc)` compares in constant time
  (`timingSafeEqual`). `needsRehash(phc)` is true when the stored parameters differ from the
  configured ones. A malformed hash makes `verify` return `false`, not throw.
- **FR-5** — Hash computations are limited to 2 concurrent (A5).
- **FR-6** — `PasswordPolicy.check(password)` returns a list of field error codes: `TOO_SHORT`
  (< 8), `TOO_LONG` (> 128), `TOO_COMMON` (exact match in the list). Empty list = valid. It is
  exported for GB-010 and GB-011. No composition rules.

### Sessions

- **FR-7** — `POST /v1/auth/sessions` (public, `SignInRequest`): normalise the email; find the
  user; verify the password against the user's hash, or against a fixed dummy Argon2id hash when
  the email is unknown (same single `verify` call in both cases). Outcomes: wrong password or
  unknown email → `401 INVALID_CREDENTIALS`; correct password and `email_verified_at` null →
  `403 EMAIL_NOT_VERIFIED`; correct password and verified → `200 TokenPair` for a new family. A
  successful sign-in with an outdated hash rehashes and stores the new hash.
- **FR-8** — Tokens: access token per GB-006 (claims, 15 min, `sid` = family id); refresh token
  32 random bytes, base64url, 30 days, stored only as SHA-256 hex. `refreshTokenExpiresAt` and
  `accessTokenExpiresAt` are ISO 8601 UTC.
- **FR-9** — `AuthService` exports (optional trailing `TransactionContext` where marked *):
  `normalizeEmail`; `findByEmail(email)` → `{id, emailVerifiedAt, createdAt} | null` (never the
  hash); `userExists(userId)` → boolean (used by GB-018 to answer `401` for deleted users);
  `getEmail(userId)` → string | null (only to address notice mails, GB-011);
  `hashPassword(password)`; `createUnverifiedUser({email, passwordHash, ageConfirmedAt,
  termsVersion, termsAcceptedAt})*`; `replaceUnverifiedUser(userId, {passwordHash,
  ageConfirmedAt, termsVersion, termsAcceptedAt})*`; `markEmailVerified(userId, at)*`;
  `verifyPassword(userId, password)`; `issueSession(userId)` → `TokenPair`;
  `revokeAllSessions(userId, exceptFamilyId?)*`; `setPassword(userId, password)*`;
  `deleteUser(userId)*`; `deleteUnverifiedCreatedBefore(cutoff)` → count. No method returns the
  hash, and no other module reads `users` or `refresh_tokens`.
- **FR-10** — `POST /v1/auth/sessions/refresh` (public, `RefreshRequest`): look up the SHA-256 of
  the presented token. Valid (known, unused, not revoked, not expired) → mark it used, issue a new
  refresh token in the same family and a new access token with the same `sid`, in one atomic
  statement (two parallel requests with the same token cannot both succeed). Known but already
  used or revoked → revoke the whole family, log `refresh_token_reuse` (user id, correlation id),
  `401 REFRESH_TOKEN_INVALID`. Unknown or expired → `401 REFRESH_TOKEN_INVALID`.
- **FR-11** — `DELETE /v1/auth/sessions/current` (bearer): revokes all refresh tokens of the
  family `sid` of the access token, answers `204`; repeating it answers `204`.
- **FR-12** — Rate limits (GB-004 mechanism): per IP 30/min on all three endpoints; sign-in per
  email + IP combination 5 per 15 minutes and 20 per day; sign-in per email across all IPs 100 per
  day (three separate limits, `429 RATE_LIMITED` with `Retry-After` for whichever is exceeded);
  refresh per IP only. The email keys are counted for known and unknown emails alike.
- **FR-13** — Logging (events with correlation id, no email, password, hash, token): `sign_in_failed`
  (no user id), `rate_limited` (GB-004), `refresh_token_reuse` (user id).
- **FR-14** — Responses: no endpoint of this module returns the email, hash or any token other
  than inside `TokenPair`.
- **FR-15** — Test helper (test folder): `createVerifiedUser({email?, password?})` inserts a
  verified user through `AuthService`/repository and returns `{userId, email, password}`;
  `signInHelper` returns a `TokenPair`; `createVerifiedUserWithSession({email?, password?})`
  creates a real verified user with a real session (family and refresh-token row) and returns
  `{userId, sessionId, email, password, accessToken, refreshToken}`, so later integration tests
  can call protected endpoints with a real foreign-key-valid user. Documented in the README of the
  api app.
- **FR-16** — Dependencies: none new. If `crypto.argon2()` fails in the Docker validation
  container the developer stops and escalates (the npm package `argon2` is not approved).
- **FR-17** — Session check (ADR `docs/shared/decisions/2026-12-11-access-token-session-check.md`):
  the `auth` module implements the port `SessionStatusReader` of GB-006 and binds it for the
  application, replacing the fail-closed default. `isActive(userId, sessionId)` must return `true`
  only if a `refresh_tokens` row exists with `family_id = sessionId`, `user_id = userId`,
  `revoked_at IS NULL` and `expires_at > now()`; otherwise `false`. No cache. As a consequence an
  access token stops working at once after sign-out (FR-11), after family revocation by reuse
  detection (FR-10), after `revokeAllSessions`, and after user deletion (cascade, FR-2); access
  tokens of other families of the same user stay valid unless they are revoked.
- **FR-18** — `TransactionRunner.afterCommit(ctx, fn)` registers `fn` on the transaction of `ctx`.
  `fn` runs exactly once after the transaction committed and never when it rolled back. Without a
  transaction context, `fn` runs at once. An error thrown by `fn` is logged as
  `after_commit_failed` (correlation id, no values) and does not change the committed data or the
  response.

## Acceptance criteria

### Data (migration tests, real PostgreSQL)

- **AC-1** — Given the migration, When a raw insert uses an email with upper case, with
  surrounding spaces, or longer than 254 characters, Then the database rejects it; a duplicate
  email is rejected; a `password_hash` not starting with `$argon2id$` is rejected; a valid row
  is accepted.
- **AC-2** — Given a user with refresh tokens, When the user row is deleted, Then all its
  `refresh_tokens` rows are gone; a duplicate `token_hash` is rejected; the partial index
  `users_unverified_created_idx` exists (catalog query).

### Hashing and policy (unit)

- **AC-3** — Given production parameters, When a password is hashed, Then the result matches
  `^\$argon2id\$v=19\$m=19456,t=2,p=1\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$`, two hashes of the same
  password differ (random salt), `verify` is true for the right password and false for the wrong
  one, for `"abc "` versus `"abc"` and for `"Abc"` versus `"abc"` (no trimming, no case change).
- **AC-4** — Given a hash with other parameters, Then `needsRehash` is true and `verify` still
  works; given the configured parameters, `needsRehash` is false; given `"garbage"` or an empty
  string, `verify` returns false without throwing.
- **AC-5** — Given the hasher limited to 2 concurrent computations and a stubbed slow
  implementation, When 5 hashes start at once, Then never more than 2 run at the same time and
  all 5 finish.
- **AC-6** — Given the policy, Then `"1234567"` (7) → `TOO_SHORT`; an 8-character uncommon
  password → valid; exactly 128 code points → valid; 129 → `TOO_LONG`; 128 emoji (code points)
  → valid; `"password"` and the first and last entry of the list → `TOO_COMMON`;
  `"PASSWORD"` is `TOO_COMMON` only if that exact string is in the list; spaces inside and at
  both ends are kept and count as characters; the list file has exactly 10,000 non-empty lines.

### Sign-in (integration)

- **AC-7** — Given a verified user, When `POST /v1/auth/sessions` with the right email (in other
  case and with surrounding spaces) and password, Then `200` and a `TokenPair` whose access token
  passes the GB-006 verifier with `sub` = user id, `exp` = issue time + 15 min, and refresh
  expiry = + 30 days; the database holds the refresh token only as its SHA-256 hex (the plain
  value is not found in any column).
- **AC-8** — Given wrong password and given an unknown email, Then both answer `401`,
  `code: "INVALID_CREDENTIALS"`, with identical bodies apart from `instance` and
  `correlationId`; in both cases exactly one `PasswordHasher.verify` call happens (spy), and the
  unknown-email case uses the dummy hash.
- **AC-9** — Given a registered but unverified user and the correct password, Then `403`,
  `code: "EMAIL_NOT_VERIFIED"`, no token; with a wrong password the answer is `401
  INVALID_CREDENTIALS` (the status does not reveal verification state without the password).
- **AC-10** — Given a user whose stored hash has outdated parameters, When the user signs in
  successfully, Then the stored hash is replaced by one with the configured parameters and the
  next sign-in works.
- **AC-11** — Given a body with a missing `password`, a non-string email, a 255-character email, a
  129-code-point password, or an extra field, Then `400 VALIDATION_ERROR` with the field and code
  (`REQUIRED`, `INVALID_VALUE`, `TOO_LONG`, `TOO_LONG`, `UNKNOWN_FIELD`), without hashing.
- **AC-12** — Given sign-in attempts for one email from one IP, When the 6th attempt within 15
  minutes arrives (the clock is injected), Then `429 RATE_LIMITED` with `Retry-After` between 1
  and 900, also when the email belongs to no account; after 15 minutes attempts work again; the
  21st attempt of a day is `429` with `Retry-After` up to 86,400; attempts for another email from
  the same IP are unaffected; `RATE_LIMITED` does not depend on the password being right.
- **AC-12b** — Given the email-and-IP limit of one IP is exhausted (6th attempt answered `429`),
  When the same email signs in from another IP with the correct password, Then `200`, as long as
  fewer than 100 attempts for that email were made on that day.
- **AC-12c** — Given 100 sign-in attempts for one email on one day spread over several IPs (none
  above 5 per 15 minutes), When the 101st attempt arrives from a further IP, Then `429
  RATE_LIMITED` with `Retry-After` up to 86,400, also with the correct password; after the day
  window passes (injected clock) sign-in works again; another email is unaffected.
- **AC-13** — Given the 31st request in a minute from one IP to any of the three endpoints,
  Then `429`.

### Refresh and sign-out (integration)

- **AC-14** — Given a valid refresh token, When it is used, Then `200` with a new `TokenPair`
  whose access token has the same `sid` as before; the old token row has `used_at` set; the new
  refresh token differs from the old one.
- **AC-15** — Given the old (used) refresh token, When it is presented again, Then `401
  REFRESH_TOKEN_INVALID`, every refresh token of that family is revoked (the newest token no
  longer works), and a log line `refresh_token_reuse` with the user id and correlation id exists,
  containing no token value.
- **AC-16** — Given two parallel refresh requests with the same valid token, Then exactly one
  answers `200` and the other `401`, and the family ends revoked.
- **AC-17** — Given an unknown token, an expired token (clock +30 days + 1 s) and a revoked token,
  Then each answers `401 REFRESH_TOKEN_INVALID` with the same body shape.
- **AC-18** — Given a signed-in user, When `DELETE /v1/auth/sessions/current` with the access
  token, Then `204`, the family's refresh token no longer works (`401`), a second family of the
  same user (second sign-in) still works, and calling `DELETE` again with the same access token
  answers `204`; without a token `401 UNAUTHENTICATED`.

### Session check (integration, real reader bound as in the application)

- **AC-23** — Given a user with an active session and a valid access token for it, When a
  protected route is called, Then it is accepted (`200`/`204`, not `401`); given a valid access
  token whose `sid` has no `refresh_tokens` row, or whose `sub` differs from the `user_id` of the
  family, or whose family has only expired rows (clock moved), Then `401 UNAUTHENTICATED`.
- **AC-24** — Given a signed-in user, When `DELETE /v1/auth/sessions/current` succeeded, Then the
  same access token (still before its `exp`) answers `401 UNAUTHENTICATED` on a protected route.
- **AC-25** — Given a used refresh token is presented again (reuse detection, AC-15), Then an
  access token of that family answers `401 UNAUTHENTICATED` afterwards.
- **AC-26** — Given a user with a valid access token, When the user row is deleted, Then that
  access token answers `401 UNAUTHENTICATED`.
- **AC-27** — Given a user with two sessions (two families A and B), When family A is signed out or
  revoked by reuse detection, Then access tokens of family B still pass the guard.
- **AC-28** — Given the helper `createVerifiedUserWithSession`, Then its `accessToken` passes the
  guard of the real application and its `userId` exists in `users` (foreign keys of later
  tables can reference it).
- **AC-29** — Given the real application module, Then the `SessionStatusReader` bound in it is the
  `auth` implementation, not the fail-closed default (a request with a valid token and active
  session is not `401`).

### Service API and privacy

- **AC-19** — Given `AuthService` methods of FR-9, When called in a test inside
  `TransactionRunner.run` that throws afterwards, Then `createUnverifiedUser` and
  `markEmailVerified` changes are rolled back; `revokeAllSessions(userId, exceptFamilyId)` keeps
  the named family and revokes the others; `deleteUnverifiedCreatedBefore(cutoff)` deletes only
  unverified users created before the cutoff and returns the count; `deleteUser` removes the user
  and the refresh tokens.
- **AC-19b** — Given `TransactionRunner.afterCommit(ctx, fn)`, When the transaction commits, Then
  `fn` ran exactly once and after the commit (a row written in the transaction is visible to `fn`);
  When the transaction rolls back, Then `fn` did not run; When `fn` throws, Then the committed
  data stays, the caller gets no error, and one log line `after_commit_failed` with the
  correlation id exists and no value of the failing call; without a context `fn` runs at once.
- **AC-20** — Given all response bodies of this ticket's endpoints and the log output of a full
  sign-in / refresh / sign-out run, When scanned, Then no body contains the keys `email`,
  `password`, `passwordHash`, `hash` and no log line contains the test email, the password, a
  token or a hash.
- **AC-21** — Given the module structure, Then no file outside `modules/auth/` imports the users
  or refresh-tokens repository, and `AuthService` has no method whose return type includes the
  hash (lint boundary rule or file scan test).
- **AC-22** — Given `npm run lint -w @gymbro/api`, `npm test` and the integration tests,
  Then all exit 0; `apps/api/package.json` gains no dependency; every endpoint is protected or
  explicitly public (GB-006 route test still passes with the three routes in its allowlist:
  sign-in and refresh public, sign-out protected).

## Edge cases

| Case | Expected |
|---|---|
| Email with upper case or spaces at sign-in | Normalised, finds the account (AC-7) |
| Very long password at sign-in | `400 TOO_LONG` before hashing (AC-11) |
| Two sign-ins at once from two devices | Two families; both work (AC-18) |
| Refresh token used by two devices sharing it | Second use is reuse → family revoked (AC-15) |
| Token reuse after sign-out | `401` (family revoked) |
| User deleted while refresh token exists | Rows cascade; token unknown → `401` (AC-2, AC-17) |
| Access token used after sign-out, reuse detection or user deletion | `401 UNAUTHENTICATED` on the next request (AC-24 to AC-26) |
| Access token of another active family of the same user | Stays valid (AC-27) |
| Session query fails (database error) | `500 INTERNAL_ERROR` (GB-006 A7), no access |
| One IP exhausts the limits for an email | Same email from another IP can still sign in (AC-12b) |
| Process restart | Sessions persist (database); rate counters reset (accepted) |
| DST / time zone | All timestamps are UTC |
| Concurrent password change and sign-in | Last write wins; no partial hash |

Not applicable: UI states, offline, permissions beyond auth.

## Quality requirements

- **Security:** Argon2id with the stated parameters; constant-time comparison; no enumeration by
  status, body or hash work (AC-8, AC-9); refresh rotation with reuse detection (AC-14 to
  AC-16); revoked sessions end access at once (AC-23 to AC-27); brute-force limits (AC-12,
  AC-12b, AC-12c, AC-13); input bounds (AC-11); OWASP ASVS V2, V3, V6.
- **Privacy (GDPR):** only email, password hash, age confirmation time, terms version and time
  are stored (no birth date); deletion by cascade; nothing personal in logs (AC-20).
- **Performance:** a sign-in with production parameters takes 100 to 500 ms for the hash step on
  the validation container (measured once and recorded in the hand-back; not a failing gate
  because CI hardware varies); endpoint overhead excluding the hash is below 50 ms p95. The session
  check adds less than 5 ms p95 per authenticated request (200 sequential requests against real
  PostgreSQL, pass bound 20 ms for CI stability).
- **Reliability:** rotation is atomic (AC-16); a database error leaves no half-created session.
- **Accessibility:** not applicable (no UI); the error codes let the app show specific text.

## Out of scope

- Sign-up, verification codes, mails, password reset and change, deletion endpoint (GB-010,
  GB-011, GB-017); `GET /v1/me` (GB-018).
- Device and session management screens, email change, MFA, social login, breached-password
  check.
- Purge of expired refresh tokens (A7); JWT key rotation; a cache for the session check (ADR:
  none).
- npm package `argon2`.

## Test expectations

- Unit: hasher, policy, token generation and hashing (AC-3 to AC-6).
- Integration (supertest, real PostgreSQL, `FakeMailer` not needed): AC-1, AC-2, AC-7 to AC-20,
  AC-12b, AC-12c, AC-19b, AC-23 to AC-29, with an injected clock for rate limits and expiry. Each
  test name contains its AC id.
- Command and file checks: AC-21, AC-22.

## Changelog

- 2026-12-11: aligned with architect decisions (session check FR-17, `afterCommit` FR-18, test helper with session FR-15, sign-in limits per email+IP and per email in FR-12/A6, AC-12b/12c, AC-19b, AC-23 to AC-29).
