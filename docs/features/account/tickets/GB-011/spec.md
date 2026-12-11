---
ticket_id: GB-011
feature: account
type: feature
area: backend
touched_services: [api]
depends_on: [GB-010]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-011 — Password reset and change password

> Sources: `docs/features/account/story.md` (AC-19 to AC-22, quality requirements),
> `design.md` ("API contract", "Rules behind the contract", assumption 6, risks: cut first =
> change-password part), `docs/architecture.md` §4 (flows 4 and 5). Builds on `AuthService`
> (GB-009) and the code mechanism of GB-010.

## Goal

A user who forgot the password can set a new one with a code sent by mail and is then signed out
everywhere. A signed-in user can change the password by entering the current one. Both actions
send a "password changed" notice mail. The API never reveals whether an email has an account.

## Scope

- Endpoints `POST /v1/auth/password-resets`, `POST /v1/auth/password-resets/confirmation`
  (priority Must) and `PUT /v1/me/password` (priority **Should**, first to cut, AC-17 to AC-21).
- Mail templates (German) registered by the `account` module; limits; logging.
- Lives in the `account` module (design: the paths are `/v1/auth/...` but the code is in
  `account`).

## Assumptions

1. **A1** — Reset confirmation does not sign the user in (design assumption 6): `204`, the app
   returns to sign-in.
2. **A2** — The same code rules as GB-010 apply to purpose `password_reset`: 6 digits, 15 minutes,
   5 failures kill the code (every wrong attempt, also the 5th, answers `CODE_INVALID`), a new code
   replaces the old one, resend cooldown 60 s.
3. **A3** — Reset only works for **verified** accounts. For an unknown or unverified email, the
   request answers `202` and nothing else happens.
4. **A4** — Every failed confirmation answers `400 CODE_INVALID` (as in GB-010 FR-7): unknown
   email, unverified account, verified account without a reset code, expired or dead reset code and
   wrong code. `CODE_EXPIRED` does not exist (architect decision 2026-12-11).
5. **A5** — The new password may equal the old one (the story has no rule against it).
6. **A6** — `newPassword` is validated before the code is checked, so a policy error does not
   consume an attempt. A request with a policy-invalid `newPassword` answers the same way for
   known and unknown emails.
7. **A7** — Mail texts are drafted here; Kübra reviews them in the PR. The notice mail contains no
   time, device or IP.

## Requirements

- **FR-1** — `POST /v1/auth/password-resets` (public, `PasswordResetRequest`): invalid email
  syntax → `400 VALIDATION_ERROR` (`INVALID_EMAIL`, `TOO_LONG`). Otherwise always `202
  {"status":"accepted"}`, identical body in all cases. For a verified account outside the 60 s
  cooldown: create or replace the `password_reset` code (15 minutes, attempts 0) and dispatch
  mail `account.password-reset-code` after commit, not awaited. Inside the cooldown, for an
  unknown email and for an unverified account: no change, no mail.
- **FR-2** — Limits (GB-004): per IP 30/min; per email 3 requests per hour (own limit, counted for
  every email known or not); `429 RATE_LIMITED` with `Retry-After`.
- **FR-3** — `POST /v1/auth/password-resets/confirmation` (public, `PasswordResetConfirmation`):
  validates `email`, `code` (exactly 6 digits, `INVALID_FORMAT`) and `newPassword` with
  `PasswordPolicy` (`TOO_SHORT`, `TOO_LONG`, `TOO_COMMON`) first (A6, `400 VALIDATION_ERROR`).
  Then, per A4: correct code → in one transaction set the new hash (`AuthService.setPassword`),
  delete the code row, revoke **all** refresh tokens of the user; after commit dispatch
  `account.password-changed` to the user's address (not awaited); answer `204`. Wrong, expired or
  dead code → `400 CODE_INVALID` (A2, A4); the failed-attempt counter is atomic.
- **FR-4** — Limits: per IP 30/min; per email 10 per 15 minutes (known or not).
- **FR-5** — `PUT /v1/me/password` (bearer, `ChangePasswordRequest`): verifies `currentPassword`
  against the stored hash; wrong → `400 VALIDATION_ERROR` field `currentPassword` code
  `WRONG_PASSWORD`; `newPassword` fails the policy → field `newPassword` with its code; both errors
  are reported together. On success: set the new hash, revoke all refresh-token families of the
  user **except the one in the access token's `sid`**, dispatch `account.password-changed`,
  answer `204`. An access token of a user that no longer exists → `401 UNAUTHENTICATED`.
- **FR-6** — Limit for `PUT /v1/me/password`: per user 5 per 15 minutes, counted for right and
  wrong current passwords; `429` with `Retry-After`; per IP 30/min.
- **FR-7** — Mails (German, text and html, code escaped), registered by the `account` module:
  - `account.password-reset-code`, subject "Dein GymBros-Code zum Zurücksetzen des Passworts",
    text: "Hallo,\n\ndein Code zum Zurücksetzen des Passworts lautet: {code}\n\nDer Code ist 15
    Minuten gültig. Gib ihn in der App zusammen mit deinem neuen Passwort ein.\n\nWenn du das nicht
    angefordert hast, kannst du diese Mail ignorieren. Dein Passwort bleibt dann unverändert.\n\nDein
    GymBros-Team";
  - `account.password-changed`, subject "Dein GymBros-Passwort wurde geändert", text: "Hallo,\n\ndein
    Passwort für GymBros wurde soeben geändert. Auf anderen Geräten wurdest du abgemeldet.\n\nWenn
    du das nicht warst, setze dein Passwort sofort über „Passwort vergessen“ in der App zurück und
    schreibe uns über die Kontaktseite.\n\nDein GymBros-Team".
- **FR-8** — Logging: event `password_changed` with the user id and the correlation id after a
  successful reset or change; `rate_limited` by GB-004. No email, code, password, hash or token in
  any log line or response body.
- **FR-9** — After the commit nothing else changes: other users' codes and the user's pending
  verification code (none for verified users). Access tokens follow the session check (ADR
  2026-12-11): a revoked family ends access at once (AC-25, AC-26).
- **FR-10** — No new dependency, no new table, no new environment variable.

## Acceptance criteria

### Request a reset (story AC-19)

- **AC-1** — Given a verified account, When `POST /v1/auth/password-resets` with its email (also
  `A@Example.com `), Then `202 {"status":"accepted"}`, a `password_reset` code row exists, and
  exactly one mail `account.password-reset-code` with a 6-digit code was dispatched to that
  address.
- **AC-2** — Given an unknown email, an unverified account and a verified account (outside
  cooldown), Then all three answer `202` with byte-identical bodies apart from `correlationId`;
  only the verified account got a mail; no code row exists for the other two.
- **AC-3** — Given a reset code issued 30 s ago, When requested again, Then `202`, the code is
  unchanged, no mail; issued 61 s ago → the code is replaced (old → `CODE_INVALID`), attempts 0,
  one new mail.
- **AC-4** — Given the 4th request for one email within an hour (for any account state), Then
  `429` with `Retry-After` 1 to 3600, identical for unknown and known emails; the 31st request
  per minute from one IP → `429`.
- **AC-5** — Given an invalid email `"x"` or 255 characters, Then `400 VALIDATION_ERROR`
  (`INVALID_EMAIL`, `TOO_LONG`), no code, no mail.
- **AC-6** — Given a slow or failing mailer, Then the response is still `202` in normal time and
  the failure is logged as `mail_send_failed` without the address.

### Confirm a reset (story AC-20, AC-21)

- **AC-7** — Given a verified user with two active sessions (two families) and a live reset code,
  When confirmation with email, correct code and a valid new password, Then `204`; signing in
  with the old password answers `401 INVALID_CREDENTIALS`, with the new password `200`; both old
  refresh tokens now answer `401 REFRESH_TOKEN_INVALID`; the code row is gone; the response
  contains no token (no sign-in, A1).
- **AC-8** — Given the success of AC-7, Then exactly one mail `account.password-changed` was
  dispatched to the user's address, its text equals FR-7, and one log line `password_changed`
  with the user id exists and no other line contains the email, password or code.
- **AC-9** — Given a wrong code, Then `400 CODE_INVALID` for attempts 1 to 5, and the correct code
  afterwards answers `400 CODE_INVALID`; given the code 15 min + 1 s old → `400 CODE_INVALID`;
  given the correct code at 15 min − 1 s → `204`; the password is unchanged after each failure.
- **AC-10** — Given an unknown email, an unverified account and a verified account without a reset
  code, Then each answers `400 CODE_INVALID` with identical bodies apart from `correlationId`
  and `instance`.
- **AC-11** — Given a valid code and `newPassword` of `"abc"` (7 or fewer), a 129-character
  string, and `"password"`, Then `400 VALIDATION_ERROR` with `newPassword` `TOO_SHORT`, `TOO_LONG`,
  `TOO_COMMON`; the failed-attempt counter is unchanged and the code still works afterwards; the
  response contains no submitted value.
- **AC-12** — Given a code of `"12345"` or `"12a456"`, Then `400 VALIDATION_ERROR` `INVALID_FORMAT`
  on `code`; an unknown extra field → `UNKNOWN_FIELD`.
- **AC-13** — Given the 11th confirmation attempt for one email in 15 minutes (known or not),
  Then `429`.
- **AC-14** — Given two parallel confirmations with the correct code and different new passwords,
  Then exactly one answers `204`, the other `400`, and only the winner's password works; one
  notice mail was dispatched.
- **AC-15** — Given a user who requested a reset twice and uses the first code, Then `CODE_INVALID`
  (replaced); the second code works.
- **AC-16** — Given the new password equals the old one, Then `204` (A5).

### Change password while signed in (Should; story AC-22)

- **AC-17** — (Should) Given a user signed in on two devices (families F1 current, F2), When
  `PUT /v1/me/password` with the right current password and a valid new one using F1's access
  token, Then `204`; F1's refresh token still works; F2's refresh token answers `401`; sign-in with
  the new password works, with the old one `401`; one `account.password-changed` mail was
  dispatched; one `password_changed` log line with the user id exists.
- **AC-18** — (Should) Given a wrong current password, Then `400` with `currentPassword`
  `WRONG_PASSWORD`; the password is unchanged, no mail, no session revoked; given a wrong current
  password and a too-short new one, both errors are in one response.
- **AC-19** — (Should) Given no token, an expired token, or a token of a deleted user, Then `401
  UNAUTHENTICATED`; the body keys are only `type`, `title`, `status`, `instance`, `code`,
  `correlationId`.
- **AC-20** — (Should) Given 6 requests within 15 minutes for one user (wrong or right current
  password), Then the 6th answers `429`; another user is unaffected.
- **AC-21** — (Should) Given the response and logs of AC-17 and AC-18, Then they contain neither
  password, hash, token nor email.

### Cross-cutting

- **AC-22** — Given the GB-006 route-enumeration test, Then the two `password-resets` routes are
  public and `PUT /v1/me/password` is protected.
- **AC-23** — Given the rendered mails of FR-7, Then each has a text and an html part, the
  subjects equal FR-7, the reset mail contains the code and "15 Minuten", neither mail contains a
  link, password, IP or device text.
- **AC-24** — Given `npm run lint -w @gymbro/api` and all tests, Then they exit 0 and no
  dependency, table or environment variable was added.
- **AC-25** — Given a verified user with access tokens from two sessions (F1, F2), When the
  password is reset through the confirmation endpoint, Then every previously issued access token
  of that user answers `401 UNAUTHENTICATED` on a protected route (before its `exp`).
- **AC-26** — (Should) Given a user with access tokens of F1 (current) and F2 and F3, When
  `PUT /v1/me/password` succeeds with F1's token, Then the access tokens of F2 and F3 answer `401
  UNAUTHENTICATED`, and F1's access token still passes the guard.

## Edge cases

| Case | Expected |
|---|---|
| Reset requested while signed in elsewhere | Allowed; all sessions are revoked on confirmation |
| Reset code used after the account was deleted | Unknown email → `CODE_INVALID` |
| Mail slow or in spam | The app offers a new code (cooldown 60 s) |
| Request and confirmation for an unverified account | `202` without mail; confirmation `CODE_INVALID` |
| Password manager new password with 128 characters | Accepted; 129 → `TOO_LONG` |
| Change password with the same value | Accepted (A5) |
| Access token of the changing session after change | Still valid (current family kept, AC-26); refresh works |
| Access tokens of other families after change or reset | `401 UNAUTHENTICATED` at once (AC-25, AC-26) |
| Offline, double submit | App handles; API is idempotent in effect (second confirmation fails with `CODE_INVALID`) |
| Concurrent change and reset | Last committed hash wins; every revoke runs; no partial state |

## Quality requirements

- **Security:** no enumeration through status or body for request (AC-2); residual channel in
  A4 documented; code protection as in GB-010 (HMAC, attempt cap, constant-time); all refresh
  tokens revoked on reset, others on change (AC-7, AC-17); per-email and per-user limits so the
  current-password check is not a guessing oracle (AC-4, AC-13, AC-20); notice mail after every
  password change (AC-8, AC-17).
- **Privacy (GDPR):** only existing personal data is used; mails carry no extra personal data;
  nothing personal in logs (AC-8, AC-21).
- **Reliability:** state change is one transaction; mail failures never change the result
  (AC-6, AC-14).
- **Performance:** confirmation and change p95 below 1 s including one Argon2id hash at production
  parameters (measured once, recorded in the hand-back).
- **Accessibility:** not applicable to the API (mails have a text part).

## Out of scope

- Screens (GB-020 reset flow, GB-021 change password).
- Signing in after reset, breached-password check, security questions, email change.
- Real mail delivery, mail links or deep links.
- The session check itself (GB-006, GB-009); here only its effect is tested.

## Test expectations

- Integration (supertest, real PostgreSQL, `FakeMailer`, injected clock): AC-1 to AC-23, AC-25,
  AC-26 with the AC id in the test names; cooldown, expiry and rate limits use the injected clock.
  Users and sessions come from the GB-009 helper `createVerifiedUserWithSession`.
- Unit: mail templates (AC-23), validation of DTOs (AC-5, AC-11, AC-12).
- Command check: AC-24.

## Changelog

- 2026-12-11: aligned with architect decisions (single `CODE_INVALID` in A2, A4, FR-3, AC-9; FR-9 session check; AC-25, AC-26 added).
