---
ticket_id: GB-034
feature: app-store-release
type: feature
area: backend
touched_services: [api, shared]
depends_on: [GB-051]
status: approved
---

# GB-034 — In-app account deletion `POST /v1/me/deletion`; `AccountDeletionService` shared with `ops:delete-user`

> Sources: `design.md` §3.4, §4.3 (FKs of new tables), §4.4, §6.2; story AC-24, AC-25 (API parts),
> AC-26 (anonymisation, tested in GB-035/GB-037); Apple 5.1.1(v). Supersedes `GB-017`
> (`docs/features/account/tickets/GB-017/spec.md`), whose rules this spec adapts to the current code.
> Code: `apps/api/src/database/ops/user-deleter.ts`, `delete-user.ts`, `modules/auth`.

## Context

Today only the operator script `ops:delete-user` (by email) deletes an account. Apple requires
deletion inside the app. A signed-in member deletes the account with the current password; deletion
is immediate and final. The logic moves into one exported service used by the API, the operator
script and (later) moderation (GB-037).

## Scope

- `AccountDeletionService` in the `account` module (moved from `database/ops/user-deleter.ts`): preview, delete by user id.
- `POST /v1/me/deletion {password}`.
- `ops:delete-user` stays a CLI with the same arguments and output, calling the service.
- A guard test over the foreign keys that reference `users(id)`.
- Type `DeleteAccountRequest` in `packages/shared`.

## Out of scope

- Settings and delete screens (GB-044); confirmation mails; undo, grace period, data export.
- Creating the safety tables (GB-035) and their retention (GB-037); this ticket only guarantees the guard test accepts their later `SET NULL` rule (see FR-8).
- A background sweep of orphaned files (none exists today).

## Assumptions

- **A1** Success is `204` without body. A repeated request with the same access token answers `401 UNAUTHENTICATED`: the cascade removes refresh tokens and the session check (ADR 2026-12-11) refuses every access token of the user.
- **A2** Photo files are removed after the database commit. If file removal fails, the response is still `204`; one log event `media_cleanup_failed` with the user id is written and the folder stays for manual removal (no sweep exists).
- **A3** `@UserRateLimit` (created in GB-051) is used for the per-user limit.
- **A4** Reports of other tables referencing the user are handled by their own tickets: `reports.reporter_id` and `reports.reported_user_id` become `SET NULL` (GB-035); `blocks`, `personal_hides` cascade (GB-035); pending gyms cascade (GB-027).

## Requirements

- **FR-1** `POST /v1/me/deletion` (bearer), body `{password: string}`. Missing, not a string or empty → `400 VALIDATION_ERROR`, `field: "password"`, `REQUIRED`; longer than 128 code points → `TOO_LONG`; any other field → `UNKNOWN_FIELD`. These checks run before any password hash is computed.
- **FR-2** The password is checked with the same verification as sign-in. Wrong (including different case or surrounding spaces) → `400 VALIDATION_ERROR`, `field: "password"`, `WRONG_PASSWORD`; nothing is deleted; the session keeps working. A user id that no longer exists → `401 UNAUTHENTICATED`.
- **FR-3** With the right password, in one database transaction: delete all matches the user belongs to (which removes their messages and the partner's view of the chat), then the `users` row; all other owned rows go by `ON DELETE CASCADE`. After the commit the user's media folder is removed. Then `204`.
- **FR-4** Rate limit: 5 requests per 15 minutes per authenticated user, wrong and right passwords both counted; the 6th answers `429 RATE_LIMITED` with `Retry-After` (1 to 900 seconds), even if its password would be right. Other users are unaffected.
- **FR-5** Logging: one event `account_deleted` with the user id and correlation id. No email, password, hash, token, display name, message text or gym name.
- **FR-6** Two parallel valid requests: exactly one `204`, the other `401`; no `500`.
- **FR-7** `ops:delete-user <email>` keeps its arguments, dry-run default, `--confirm` behaviour and output (summary of photos, training posts, matches); it calls the same service method, so there is one implementation. `UserNotFoundError` behaviour is unchanged.
- **FR-8** A test lists, from the database catalog, every foreign key that references `users(id)` and fails if its delete rule is not `CASCADE`, with one exception list: `reports.reporter_id` and `reports.reported_user_id` may be `SET NULL` (they exist only after GB-035; the test must not fail when the table is absent).
- **FR-9** The service deletes nothing for other users: the partner of a deleted match keeps their profile, photos, posts and decisions.
- **FR-10** No new table, package or environment variable.

## Acceptance criteria

- **AC-1** (story AC-24, FR-3) Given a verified user A with a refresh token, a pending code row, a gym membership, a profile with photo (files on disk), level assessment, training goals, deck filter, two swipe decisions (made and received), a match with 3 messages, one training post with photo, and a pending gym created by A; and a second user B with the same kinds of data, including B in A's match, When A sends `POST /v1/me/deletion` with the right password, Then `204` without body; every table holds zero rows for A (counted per table with raw SQL: `users`, `refresh_tokens`, `one_time_codes`, `gym_memberships`, `level_assessments`, `profiles`, `profile_seeking_focus`, `media`, `swipe_decisions` (both directions), `match_members`, `matches` of A, `messages`, `training_posts`, `training_goals`, `deck_filters`, A's pending `gyms`); `<MEDIA_ROOT>/<A>` does not exist; B's rows and files are unchanged, except the shared match and its messages, which are gone.
- **AC-2** (story AC-24, FR-3) Given the deleted account, Then sign-in with the old email and password answers `401 INVALID_CREDENTIALS`; the old refresh token answers `401 REFRESH_TOKEN_INVALID`; protected routes with the old (unexpired) access token answer `401 UNAUTHENTICATED`; B's matches list no longer contains the partnership, B's deck does not contain A, and B's feed has no post of A.
- **AC-3** (story AC-24) Given the deletion succeeded, When the same email signs up again and verifies, Then it works; the new user has a different id and no data of the old account.
- **AC-4** (story AC-25, FR-2) Given a wrong password, a password with different case and the right password with a trailing space, Then each answers `400` with `password` `WRONG_PASSWORD`; zero rows and files are deleted; the session still works.
- **AC-5** (story AC-25, FR-1) Given missing password, `""`, a non-string value, a 129-code-point password, and an extra field `userId`, Then `400` with `REQUIRED`, `REQUIRED`, `REQUIRED`, `TOO_LONG`, `UNKNOWN_FIELD`; nothing is deleted; a spy shows no password hash was computed for the first four.
- **AC-6** (security) Given no token, an expired token and a malformed token, Then `401 UNAUTHENTICATED`; the route-enumeration test lists the route as protected; a valid token of A never deletes B (no user parameter; `userId` in the body is refused, AC-5).
- **AC-7** (A1) Given the successful deletion, When the same request is sent again with the same access token, Then `401 UNAUTHENTICATED`, no `500`.
- **AC-8** (FR-6) Given two parallel valid requests, Then one `204` and one `401`; afterwards zero rows exist for A.
- **AC-9** (FR-4) Given 5 requests with wrong passwords within 15 minutes for user A and a 6th with the right password, Then the 6th answers `429` with `Retry-After` between 1 and 900 and nothing is deleted; user B is unaffected; after the injected clock moves 15 minutes, A's right password deletes the account.
- **AC-10** (A2) Given the media removal throws after the commit (injected), Then the response is `204`, the database rows are gone, one log line `media_cleanup_failed` with the user id exists and contains no path of other users.
- **AC-11** (reliability) Given a database error during the transaction (injected), Then the response is `500 INTERNAL_ERROR` without detail, zero rows and zero files were deleted, and the password is still valid.
- **AC-12** (FR-8) Given the database catalog, Then every foreign key that references `users(id)` has delete rule `CASCADE` (the exception list of FR-8 aside); the test prints the constraint names it checked and checks at least the 12 tables of AC-1 that reference users directly.
- **AC-13** (story AC-26, A4, FR-8) Given GB-035 is merged, Then `reports.reporter_id` and `reports.reported_user_id` are accepted as `SET NULL` by the guard and nothing else is; given GB-035 is not merged, the guard test still passes.
- **AC-14** (FR-5, privacy) Given the responses and logs of AC-1 to AC-11, Then they contain no email, password, hash, token, display name or message text; the log has one `account_deleted` line with the user id for AC-1.
- **AC-15** (FR-7) Given `ops:delete-user` arguments of the existing tests (`delete-user-args.spec.ts`), Then they pass unchanged; a dry run changes nothing and prints the summary; with `--confirm` the result equals AC-1 for the account found by email; an unknown email exits as before.
- **AC-16** (A1) Given a user with two sessions (access tokens T1, T2 of different refresh families), When the user deletes the account with T1, Then a protected route with T2 answers `401 UNAUTHENTICATED`, as does a repeat with T1.
- **AC-17** (story AC-24, FR-9) Given A's deletion, Then B's profile, photo files, training posts, swipe decisions toward others and gym membership are unchanged.
- **AC-18** (quality) Given `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, Then all exit 0 and no dependency, table or environment variable was added.

## Edge cases

| Case | Expected |
|---|---|
| Wrong password | `400 WRONG_PASSWORD`, nothing deleted (AC-4) |
| Many wrong passwords | `429` (AC-9); the endpoint is no guessing oracle |
| Deletion interrupted by network loss | Server is all-or-nothing (AC-11); the retry after success answers `401` (AC-7); the app handles both (GB-044) |
| Process dies between commit and file removal | Folder remains; no sweep exists; one-off manual cleanup (accepted, noted in the test report) |
| Other devices of the same user | Their access tokens answer `401` at once (AC-16) |
| Double submit | One deletion (AC-8) |
| Account with a pending open report against it | Handled in GB-035/GB-037 (reports stay, `reported_user_id` NULL) |
| User is in a Wellpass state (no gym) | Same deletion, no special case |

Not applicable: sizes, pagination.

## Quality requirements

- **Security:** authentication required; re-authentication with the current password; per-user rate limit so the check is no oracle (AC-9); authorisation by token only (AC-6); no data in errors.
- **Privacy (GDPR Art. 17):** immediate, complete, final deletion of database rows and files (AC-1, AC-12); no soft delete; the guard test makes forgotten tables fail the build; email free for re-use (AC-3).
- **Performance:** p95 below 1.5 s on the validation container including one password verification at production parameters (measured once; pass bound 5 s for CI stability).
- **Reliability:** one transaction (AC-11); file cleanup failure does not fail the request (AC-10).

## Test notes

- Unit: argument and DTO validation (AC-5); catalog guard helper (AC-12).
- Integration (supertest, real PostgreSQL, temp `MEDIA_ROOT`, injected clock and fault injection): AC-1 to AC-11, AC-14 to AC-17, each test name with its AC id. Rows are counted per table with raw SQL.
- Command check: AC-18.
