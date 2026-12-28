---
ticket_id: GB-017
feature: account
type: feature
area: backend
touched_services: [api]
depends_on: [GB-009, GB-013, GB-014, GB-016]
status: superseded # superseded by GB-034 (docs/features/app-store-release/tickets/GB-034/spec.md), 2026-12-28
---

# GB-017 — Account deletion `POST /v1/me/deletion`

> Sources: `docs/features/account/story.md` (AC-24 to AC-27 API part, edge case "deletion
> interrupted"), `design.md` ("API contract", "Security and GDPR — Deletion", "Test strategy"),
> backlog D21, `docs/architecture.md` §4, §6. Uses `AuthService.verifyPassword` and `deleteUser`
> (GB-009), `MediaService.deleteFilesOfUser` (GB-015), cascade foreign keys of GB-009, GB-010,
> GB-013, GB-014, GB-016. The front-end part is GB-021.

## Goal

A signed-in user can delete their account and all their data with the current password. The
deletion is immediate and final. Afterwards the credentials do not work, the photo files are gone,
the email can be used for a new sign-up, and nothing of the user remains in the database.

## Scope

- Endpoint `POST /v1/me/deletion` in the `account` module; rate limit; log event.
- A guard test that every foreign key to `users` cascades, so future tables cannot leak data.

## Assumptions

1. **A1** — Success is `204` without body. A repeated request with the same access token (the
   user no longer exists) answers `401 UNAUTHENTICATED`; this is guaranteed by the guard's session
   check (ADR `2026-12-11-access-token-session-check`, GB-006, GB-009 FR-17): the cascade removes
   the refresh-token rows, so every access token of the user is refused at once. The app treats the
   `401` as "deletion happened" because a failed refresh signs it out anyway (GB-007).
2. **A2** — Files are removed **after** the database commit (design). If file removal fails, the
   response is still `204`; the failure is logged (`media_cleanup_failed`, user id only) and the
   orphan sweep of GB-015 removes the files later.
3. **A3** — The user's data is complete when every table that references `users(id)` uses `ON
   DELETE CASCADE`; there is no soft delete and no tombstone row (the "deleted user" display in M2
   works from the absence of the row; story AC-27 data part).
4. **A4** — No notice mail is sent after deletion (the user was just in the app; the design lists
   none).

## Requirements

- **FR-1** — `POST /v1/me/deletion` (bearer, `DeleteAccountRequest {password}`). Validation:
  `password` missing → `REQUIRED`; empty → `REQUIRED`; longer than 128 code points → `TOO_LONG`;
  other fields → `UNKNOWN_FIELD` (`400 VALIDATION_ERROR`).
- **FR-2** — The password is checked with `AuthService.verifyPassword(userId, password)`. Wrong →
  `400 VALIDATION_ERROR` with `password` `WRONG_PASSWORD`; nothing is deleted. A user id that no
  longer exists → `401 UNAUTHENTICATED` (not `400`).
- **FR-3** — With the right password: in one transaction `AuthService.deleteUser(userId, tx)`
  deletes the `users` row; the cascade removes `refresh_tokens`, `one_time_codes`,
  `gym_memberships`, `level_ratings`, `profiles` and `media`. After the commit
  `MediaService.deleteFilesOfUser(userId)` removes the photo directory (A2). Then `204`.
- **FR-4** — Limits: per user 5 per 15 minutes (wrong and right passwords both count; `429
  RATE_LIMITED` with `Retry-After`); per IP 30/min.
- **FR-5** — Logging: event `account_deleted` with the user id and correlation id; no email,
  password or other data.
- **FR-6** — A test helper or test (not production code) lists all foreign keys that reference
  `users(id)` from the database catalog and fails if any has a delete rule other than `CASCADE`.
- **FR-7** — Two parallel valid requests: exactly one deletes (`204`), the other answers `401
  UNAUTHENTICATED`; no `500`.
- **FR-8** — No new dependency, table or environment variable.

## Acceptance criteria

- **AC-1** — (story AC-26) Given a verified user with a refresh token, a pending code row, a gym
  membership, level ratings, a profile with photo (files on disk) and a second user with the same
  kinds of data, When the first user sends `POST /v1/me/deletion` with the right password, Then
  `204` and no body; all tables hold zero rows for the first user (counted per table:
  `users`, `refresh_tokens`, `one_time_codes`, `gym_memberships`, `level_ratings`, `profiles`,
  `media`); `<MEDIA_ROOT>/<userId>` does not exist; the second user's rows and files are
  unchanged.
- **AC-2** — (story AC-26) Given the deleted account, Then sign-in with the old email and password
  answers `401 INVALID_CREDENTIALS`; the old refresh token answers `401 REFRESH_TOKEN_INVALID`;
  `GET /v1/me/profile`, `/gym-membership`, `/level-ratings` with the old access token (still
  unexpired) answer `401 UNAUTHENTICATED` (guard, A1), and **no** response contains any of the
  deleted data.
- **AC-3** — (story AC-26) Given the deletion succeeded, When the same email signs up again (and
  verifies), Then it works and the new user has a different id and no data of the old account.
- **AC-4** — (story AC-25) Given a wrong password (including right password with different case and
  with surrounding spaces), Then `400 VALIDATION_ERROR` with `password` `WRONG_PASSWORD`; zero rows
  and files are deleted; the session still works.
- **AC-5** — (story AC-24) Given missing password, `""`, a 129-code-point password, and an extra
  field `userId`, Then `400` with `REQUIRED`, `REQUIRED`, `TOO_LONG`, `UNKNOWN_FIELD`; nothing is
  deleted; no password hash is computed for the first three (spy).
- **AC-6** — Given no token, an expired token and a malformed token, Then `401 UNAUTHENTICATED`;
  the GB-006 route-enumeration test lists the route as protected; a valid token of user A can
  never delete user B (the route has no user parameter; body `userId` is refused, AC-5).
- **AC-7** — (A1) Given the successful deletion, When the same request is sent again with the same
  access token, Then `401 UNAUTHENTICATED` and no `500`.
- **AC-8** — (FR-7) Given two parallel valid requests, Then one `204` and one `401`; afterwards
  zero rows exist for the user.
- **AC-9** — (FR-4) Given 6 requests within 15 minutes for one user (wrong passwords), Then the
  6th answers `429` with `Retry-After` between 1 and 900, even if its password were right; another
  user is unaffected; after the injected clock moves 15 minutes it works.
- **AC-10** — (A2) Given `MediaService.deleteFilesOfUser` throws after the commit (injected), Then
  the response is `204`, the database rows are gone, one log line `media_cleanup_failed` with the
  user id exists, and the files are removed by the next sweep run.
- **AC-11** — (reliability) Given a database error during the transaction (injected), Then the
  response is `500 INTERNAL_ERROR` without detail, zero rows and zero files were deleted, and the
  password is still valid.
- **AC-12** — (FR-6) Given the database catalog, Then every foreign key that references
  `users(id)` has delete rule `CASCADE`; the test lists the constraint names it checked (at
  least the six tables above).
- **AC-13** — (privacy) Given the responses and logs of AC-1 to AC-11, Then they contain no email,
  password, hash, token or display name; the log has one `account_deleted` line with the user id.
- **AC-14** — (story AC-27 data part) Given the deleted user's id, Then `ProfileService.
  getPublicProfile`, `GymMembershipService.getVisibilityInputs`, `LevelFormService.getRatings` and
  `AuthService.findByEmail` return `null`/empty for it, and no table keeps its id.
- **AC-15** — Given `npm run lint -w @gymbro/api` and all tests, Then they exit 0 and no
  dependency, table or environment variable was added.
- **AC-16** — (A1, session check) Given a user with two sessions (access tokens T1 of family F1
  and T2 of family F2, both unexpired), When the user deletes the account with T1, Then a protected
  route called with T2 answers `401 UNAUTHENTICATED`, and so does a repeat of the same route with T1.

## Edge cases

| Case | Expected |
|---|---|
| Wrong password | `400 WRONG_PASSWORD`, nothing deleted (AC-4) |
| Many wrong passwords | `429` (AC-9); the endpoint is no guessing oracle |
| Deletion interrupted by network loss | Server result is all-or-nothing (AC-11); retry after success answers `401` (AC-7) |
| Process dies between commit and file removal | Orphan sweep removes the files (GB-015) |
| Account with unverified state | Cannot call (no token); removed by the cleanup job |
| Other devices of the same user | Refresh tokens gone (AC-2); their access tokens answer `401` at once (AC-16) |
| Double submit | One deletion (AC-8) |
| Concurrent profile upload during deletion | Upload fails on foreign key or its files are removed by the sweep; no data remains in the database |

Not applicable: sizes, pagination.

## Quality requirements

- **Security:** authentication required; re-authentication with the current password; per-user
  rate limit so the check is no oracle (AC-9); authorisation by token only (AC-6); no data in
  errors.
- **Privacy (GDPR, Art. 17):** deletion is immediate, complete and final: database rows by
  cascade, files by directory removal (AC-1, AC-14); no soft delete; catalog guard so new tables
  cannot be forgotten (AC-12); email free for re-use (AC-3).
- **Performance:** p95 below 1.5 s on the validation container including one Argon2id verify at
  production parameters (measured once; pass bound 5 s for CI stability).
- **Reliability:** one transaction (AC-11); file cleanup failure does not fail the request
  (AC-10).
- **Accessibility:** not applicable (no UI).

## Out of scope

- The settings screen and confirmation text (GB-021); the web deletion-request page (B-17).
- Grace period or undo, data export, deletion by an admin, anonymisation instead of deletion.
- Mails after deletion; tombstones; "deleted user" rendering in chat (M2).

## Test expectations

- Integration (supertest, real PostgreSQL, temp `MEDIA_ROOT`, injected clock and fault
  injection): AC-1 to AC-14, AC-16, each test name with its AC id; rows are counted per table with
  raw SQL. Users and sessions come from the GB-009 helper `createVerifiedUserWithSession`.
- Command check: AC-15.

## Changelog

- 2026-12-11: aligned with architect decisions (A1: 401 guaranteed by the session check; AC-2 reworded; AC-16 added).
