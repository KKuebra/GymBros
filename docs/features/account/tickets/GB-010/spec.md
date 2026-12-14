---
ticket_id: GB-010
feature: account
type: feature
area: backend
touched_services: [api]
depends_on: [GB-005, GB-009]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-010 — `account` module: sign-up, email verification, resend, cleanup

> Sources: `docs/features/account/story.md` (AC-1 to AC-12, AC-A security, edge cases),
> `design.md` ("Solution", "Data model", "API contract", "Rules behind the contract",
> "Security and GDPR", assumptions 1 to 5), backlog D16, D20, ADR mail port. Uses `AuthService`
> (GB-009), `Mailer` (GB-005), problem details and throttler (GB-004), contract (GB-003).

## Goal

A person who is 18 or older and accepts the terms can create an account with email and password.
The API mails a 6-digit code, the person verifies the email with the code and gets a session.
The API never reveals whether an email already has an account. Unverified accounts disappear after
7 days. Birth date is checked and then forgotten.

## Scope

- Migration `one_time_codes`.
- `modules/account/`: controller for the three endpoints below, `AccountService`, code service,
  repository for `one_time_codes`, `AgeCheck`, mail templates (German), cleanup job.
- Config `CODE_HMAC_SECRET`.

## Assumptions

1. **A1** — Birth date plausibility: a year before 1900 is `INVALID_DATE` (the design gives no
   lower bound; "impossible date" needs one). Format is exactly `YYYY-MM-DD`; any other format is
   `INVALID_DATE`.
2. **A2** — "Today" for the 18+ check is the calendar date in Europe/Berlin at request time (design
   assumption 2). A person born on 29 February counts as 18 on 1 March in non-leap years
   (German civil-law rule for a missing day); in leap years on 29 February.
3. **A3** — Verification has one failure answer, `400 CODE_INVALID`, for every case that is not a
   success: wrong code, 5th failed attempt, expired code, dead code, missing code row, unknown email
   and verified account. `CODE_EXPIRED` does not exist in the contract (architect decision
   2026-12-11), so the response cannot reveal whether an email has an account (FR-9).
4. **A4** — Code counts of the design (15 min, 5 failures, resend cooldown 60 s) are used as
   given. A failed-attempt count never changes the time the code was issued. The row keeps the
   issue time (use `updated_at` as the issue time, or an extra column; the developer chooses and
   documents it; behaviour is fixed by the ACs).
5. **A5** — Within the 60 s cooldown, a repeated **sign-up** for an unverified email replaces the
   password and the terms record of that account but keeps the existing code and sends no mail.
   Reason: a user who mistyped the password and signs up again at once still has a code that
   matches the account with the latest password.
6. **A6** — The cleanup job is not started when `NODE_ENV=test`; tests call its `runOnce(now)`.
   In other environments it runs once an hour with a plain `setInterval` (not keeping the process
   alive, stopped on shutdown).
7. **A7** — Code mail rate limit: sign-up and resend **share** one limit of 3 requests per hour per
   email (key counted for every email, known or not). Password-reset has its own (GB-011).
8. **A8** — Mail texts are drafted here (design assumption 4); Kübra reviews them in the PR.
   Mail text contains no personal data besides the code.

## Requirements

### Data

- **FR-1** — Migration `one_time_codes`: `id uuid default uuidv7()`, `user_id` → `users` `ON
  DELETE CASCADE`, `purpose text`, `code_hash text`, `expires_at timestamptz`,
  `failed_attempts int default 0`, issue time (A4), `created_at`, `updated_at`;
  `UNIQUE (user_id, purpose)`; `CHECK (purpose IN ('email_verification','password_reset'))`;
  `CHECK (failed_attempts BETWEEN 0 AND 5)`. Only module `account` reads or writes the table.
- **FR-2** — A code is 6 decimal digits (leading zeros allowed) from a cryptographically secure
  generator, stored only as an HMAC-SHA256 hex of the code (with purpose and user id) keyed by
  `CODE_HMAC_SECRET` (new variable, at least 32 bytes, validated at startup like `JWT_SECRET`,
  added to `.env.example` and, as a development-only placeholder, to the `api` service of the
  local `compose.yaml`; never logged or returned). With `NODE_ENV=production` the startup must
  refuse the placeholder values of `.env.example` and of `compose.yaml`, as GB-006 A6 does for
  `JWT_SECRET`. Comparison is constant-time.

### Sign-up

- **FR-3** — `POST /v1/accounts` (public, `SignUpRequest`) validates, collecting **all** field
  errors of one request (`400 VALIDATION_ERROR`):
  - `email`: trimmed and lower-cased; `INVALID_EMAIL` unless it has exactly one `@`, a non-empty
    local part, a domain with a dot and no whitespace or control characters; `TOO_LONG` above
    254 characters.
  - `password`: `PasswordPolicy` (GB-009): `TOO_SHORT`, `TOO_LONG`, `TOO_COMMON` (at most one
    code, in that order).
  - `birthDate`: `INVALID_DATE` (format, impossible date such as 31 February, in the future,
    before 1900, A1); `UNDERAGE` (valid date, younger than 18, A2).
  - `acceptedTermsVersion`: `TERMS_NOT_ACCEPTED` when missing or empty; `TERMS_VERSION_OUTDATED`
    when non-empty and different from `CURRENT_TERMS_VERSION`.
  No account, code or mail is created on a validation error; no password is hashed.
- **FR-4** — On valid input the API always hashes the password first (also when the email
  exists), then, in one transaction:
  - email unknown (or an unverified account older than 7 days, which is deleted first): create an
    unverified user with `age_confirmed_at` = now, `terms_version`, `terms_accepted_at` = now, and
    a new code (15 minutes);
  - email belongs to an unverified account: replace its password hash and terms record; outside
    the 60 s cooldown also replace the code (reset attempts to 0, new 15 minutes) — inside the
    cooldown keep the code (A5);
  - email belongs to a verified account: change nothing.
  After the commit, **not awaited**: unknown or unverified (code replaced) → verification mail;
  verified → "already registered" mail; inside the cooldown → no mail. The response is always
  `202 {"status":"accepted"}`, identical in all cases.
- **FR-5** — The birth date is never stored, logged, mailed or kept in any object beyond the
  request; only `age_confirmed_at` is stored (D20).
- **FR-6** — Limits (GB-004 mechanism): per IP 30/min; per email 3 per hour shared with resend
  (A7); `429 RATE_LIMITED` with `Retry-After` when exceeded.

### Verification and resend

- **FR-7** — `POST /v1/accounts/email-verification` (public, `VerifyEmailRequest`; `code` must be
  exactly 6 digits, else `400 VALIDATION_ERROR` `INVALID_FORMAT`) on the normalised email:
  - correct code, not expired, fewer than 5 failures → in one transaction set
    `email_verified_at`, delete the code row, then `AuthService.issueSession` → `200 TokenPair`;
  - wrong code with a live code row and fewer than 5 failures → increase `failed_attempts`
    atomically; the 1st to 5th wrong attempt answer `400 CODE_INVALID`; after the 5th the code is
    dead (the correct code afterwards also answers `400 CODE_INVALID`);
  - code row expired (older than 15 min), failures already 5, or unverified account without a
    code row → `400 CODE_INVALID`;
  - unknown email, or an already verified account → `400 CODE_INVALID` (A3).
- **FR-8** — Limits: per IP 30/min; verification per email 10 per 15 minutes (counted for every
  email, known or not).
- **FR-9** — Enumeration rule: every failed verification answers `400 CODE_INVALID` with the same
  status and body (apart from `correlationId` and `instance`) for unknown email, verified account,
  unverified account with an expired code, unverified account with a dead code, unverified account
  without a code row and a wrong code; the work done (one hash-free lookup, one `CODE_INVALID`)
  does not differ observably (test by response equality, not wall-clock).
- **FR-10** — `POST /v1/accounts/email-verification/code` (public, `ResendCodeRequest`) answers
  `202 {"status":"accepted"}` for every valid email. For an unverified account outside the
  cooldown: new code replaces the old one, attempts reset to 0, verification mail. Inside the
  60 s cooldown: no change, no mail. For an unknown or verified email: no change, no mail.
  Invalid email format → `400 VALIDATION_ERROR` (`INVALID_EMAIL`). Limits: FR-6.
- **FR-11** — Cleanup (A6): deletes unverified accounts created more than 7 days ago through
  `AuthService.deleteUnverifiedCreatedBefore`; logs event `unverified_accounts_deleted` with
  the count only. The clock is injectable.
- **FR-12** — Mails (via `Mailer`, `locale: "de"`, text and html part, code HTML-escaped):
  - `account.verification-code`, subject "Dein GymBros-Bestätigungscode", text: "Hallo,\n\ndein
    Bestätigungscode für GymBros lautet: {code}\n\nDer Code ist 15 Minuten gültig. Gib ihn in der
    App ein, um deine E-Mail-Adresse zu bestätigen.\n\nWenn du dich nicht bei GymBros registriert
    hast, kannst du diese Mail ignorieren.\n\nDein GymBros-Team";
  - `account.already-registered`, subject "Du hast schon ein GymBros-Konto", text: "Hallo,\n\nfür
    diese E-Mail-Adresse gibt es bereits ein GymBros-Konto. Du kannst dich in der App anmelden.
    Falls du dein Passwort vergessen hast, tippe in der App auf „Passwort vergessen“.\n\nWenn du
    das nicht warst, musst du nichts tun.\n\nDein GymBros-Team".
  Templates are registered by this module. No other personal data in the mails.
- **FR-13** — Mail sending uses the dispatch helper of GB-005 (after commit, not awaited, failure
  logged without address). A failing or slow mailer never changes the response.
- **FR-14** — No response body contains `email`, `passwordHash`, `code` or a token other than in
  `TokenPair`. Logs contain none of email, password, birth date, code, hash or token.

## Acceptance criteria

### Data

- **AC-1** — Given the migration, When raw inserts violate `purpose` values, a second row with the
  same `(user_id, purpose)`, or `failed_attempts` of 6 or -1, Then the database rejects them; when
  a user is deleted, its `one_time_codes` rows are deleted too (cascade).

### Sign-up (integration, `FakeMailer`, injected clock)

- **AC-2** — (story AC-1) Given a new email, a valid password, a birth date of exactly 18 today
  and `acceptedTermsVersion` = `CURRENT_TERMS_VERSION`, When `POST /v1/accounts`, Then `202
  {"status":"accepted"}`; exactly one unverified user exists; exactly one mail to that address
  with template `account.verification-code` and a 6-digit code was dispatched; sign-in with the
  password answers `403 EMAIL_NOT_VERIFIED`; no token was returned.
- **AC-3** — (story AC-2, edge cases) Given today is 2026-12-11 (Berlin), When birth dates are
  `2008-12-11` → accepted; `2008-12-12` → `400` with `birthDate` `UNDERAGE`; `2026-12-12`,
  `2008-02-31`, `2008-13-01`, `08-12-11`, `""`, `1899-12-31` → `INVALID_DATE`; with the clock at
  `2026-12-10T23:30:00Z` (already 2026-12-11 in Berlin) `2008-12-11` is accepted. For the
  leap-day rule: born `2004-02-29` is `UNDERAGE` when today is `2022-02-28` and accepted on
  `2022-03-01`; born `2010-02-29` → `INVALID_DATE`. In every refused case no user, no code and
  no mail exist.
- **AC-4** — (story AC-3) Given `acceptedTermsVersion` missing or `""`, Then `400`,
  `acceptedTermsVersion` `TERMS_NOT_ACCEPTED`; given `"2020-01-old"`, `TERMS_VERSION_OUTDATED`;
  no user is created.
- **AC-5** — (story AC-5) Given the invalid email `"abc"`, the 7-character password `"abcdefg"` and
  the date `2008-02-31` in one request, Then `400 VALIDATION_ERROR` lists `email`
  `INVALID_EMAIL`, `password` `TOO_SHORT`, `birthDate` `INVALID_DATE` — all in one response; a
  request with only one invalid field lists only that field; a 255-character email gives
  `TOO_LONG`; a 129-character password `TOO_LONG`; the password `"password"` (valid length, in
  the common list) gives `TOO_COMMON`; the response body contains none of the submitted values.
- **AC-6** — (story AC-6, enumeration) Given a verified account for `a@example.com`, When
  `POST /v1/accounts` with that email (also as `A@Example.com `), Then the status and body are
  byte-identical to AC-2's apart from `correlationId`; no user is created or changed (password
  hash unchanged); one mail with template `account.already-registered` is dispatched and none with
  a code; the password hasher was called once (spy) as in the new-email case.
- **AC-7** — (story AC-7) Given a successful sign-up, Then the user row has `age_confirmed_at`
  = the injected now, `terms_version` = `CURRENT_TERMS_VERSION`, `terms_accepted_at` = now; a text
  dump of every table and all log lines of the run do not contain the birth date string
  (`2008-12-11`) or its parts in date form; the request object is not retained.
- **AC-8** — (story edge case "twice") Given two identical sign-up requests 5 s apart, Then one
  user exists, one code row exists, one verification mail was dispatched, both answered `202`
  with the same body; with a different password in the second request (inside the cooldown) the
  stored hash is the second password's and the code is unchanged.
- **AC-9** — Given an unverified account and a second sign-up 61 s later, Then the code is
  replaced (old code now answers `CODE_INVALID`, new code works), attempts are 0, one new
  verification mail is dispatched, the password and terms record are replaced.
- **AC-10** — Given an unverified account created 7 days + 1 s ago, When the same email signs up,
  Then the old account is gone and a new unverified user with a new id exists; at exactly 7 days
  − 1 s the account is replaced (A5) and keeps its id.
- **AC-11** — Given `FakeMailer.failNext` and a mailer that never resolves, When sign-up runs,
  Then the response is still `202` within the normal time, and the failure is logged as
  `mail_send_failed` with the template name and correlation id and without the address.
- **AC-12** — Given the 4th sign-up or resend request for one email within an hour (any mix,
  also for an email without account and for a verified one), Then `429 RATE_LIMITED` with
  `Retry-After` between 1 and 3600; the 31st request per minute from one IP is `429`; after the
  window the next request works.

### Verification

- **AC-13** — (story AC-8) Given an unverified user with a live code, When
  `POST /v1/accounts/email-verification` with the correct code (email in other case), Then `200
  TokenPair`; `email_verified_at` is set; the code row is gone; the access token's `sub` is the
  user id; `GET`-protected stub route accepts the token; the same request again answers `400
  CODE_INVALID` (account verified now).
- **AC-14** — (story AC-9) Given a live code, When four wrong codes are sent, Then each answers
  `400 CODE_INVALID`; When the correct code follows, Then `200`. Given five wrong codes, Then
  attempts 1 to 5 each answer `400 CODE_INVALID`, and the correct code afterwards answers `400
  CODE_INVALID`; `failed_attempts` never exceeds 5.
- **AC-15** — (story AC-9, AC-10) Given a code issued at T, When the correct code arrives at
  T + 15 min − 1 s → `200`; at T + 15 min + 1 s → `400 CODE_INVALID`; an unverified account whose
  code row was removed → `400 CODE_INVALID`.
- **AC-16** — (enumeration) Given an unknown email, a verified account, an unverified account with
  an expired code (T + 15 min + 1 s), an unverified account with a dead code (5 failures) and an
  unverified account without a code row, When any 6-digit code is verified for each, Then all five
  answer `400 CODE_INVALID` with identical bodies apart from `correlationId` and `instance`.
- **AC-17** — Given code `"12345"`, `"1234567"`, `"12a456"`, `""`, Then `400 VALIDATION_ERROR`
  `INVALID_FORMAT` on `code`, and no attempt is counted.
- **AC-18** — Given two parallel requests with the correct code, Then exactly one answers `200`
  and the other `400`; one session family exists.
- **AC-19** — Given 11 verification attempts for one email within 15 minutes (also for an unknown
  email), Then the 11th answers `429`.
- **AC-20** — Given codes generated 1,000 times in a test with the real generator, Then all are
  6 digits, at least one has a leading zero, and the stored `code_hash` is not the code and does
  not equal the same code's hash of another user.

### Resend

- **AC-21** — (story AC-10) Given an unverified account with a code issued 61 s ago, When
  `POST /v1/accounts/email-verification/code`, Then `202`, a new code replaces the old (old →
  `CODE_INVALID`), attempts 0, one mail dispatched; given a code issued 30 s ago, `202`, no new
  code, no mail; given an unknown email or a verified account, `202`, no mail, no change; given
  `"x"`, `400 INVALID_EMAIL`. The three `202` bodies are identical.
- **AC-22** — Given an account whose code is dead after 5 failures, When a new code is requested
  outside the cooldown, Then the new code works.

### Cleanup, mails, privacy

- **AC-23** — (story AC-12) Given unverified users aged 6 days 23 h, 7 days + 1 s and a verified
  user aged 30 days, When `runOnce(now)` runs, Then only the 7-days-old unverified user is
  deleted (with its code rows) and the log has `unverified_accounts_deleted` with `count: 1`
  and no email; afterwards the same email can sign up.
- **AC-24** — Given the cleanup scheduler in a non-test environment, Then it registers one
  interval of one hour that does not keep the process alive and is cleared on module destroy; in
  `NODE_ENV=test` no interval is registered.
- **AC-25** — Given the rendered mails, Then each has a text part and an html part, the
  verification mail contains the code and the words "15 Minuten", the subjects equal FR-12, an
  address of the form `<b>x</b>@example.com` or a code is HTML-escaped in the html part, and
  neither mail contains the password, the birth date or a link.
- **AC-26** — Given all responses and logs of the run, When scanned, Then no body has the keys
  `email`, `passwordHash`, `code`, `birthDate` (except `accessToken`/`refreshToken` inside
  `TokenPair`) and no log line contains an email, password, birth date, code, hash or token.
- **AC-27** — Given `CODE_HMAC_SECRET` unset, empty or 31 bytes, Then startup fails with
  `InvalidEnvironmentError` naming `CODE_HMAC_SECRET`, not its value; `.env.example` lists it with a
  placeholder; with `NODE_ENV=production` the placeholder of `.env.example` and the placeholder of
  `compose.yaml` are each refused the same way, and a 32-byte non-placeholder value is accepted.
- **AC-28** — Given the repository, Then no file outside `modules/account/` touches
  `one_time_codes`; `apps/api/package.json` gains no dependency; `npm run lint -w @gymbro/api`
  and the tests exit 0; the GB-006 route-enumeration test lists the three routes as public.

## Edge cases

| Case | Expected |
|---|---|
| Email with upper case, spaces, Unicode | Normalised (trim, lower-case); Unicode accepted by the syntax rule |
| Password of exactly 8 and 128 characters | Accepted (GB-009 policy) |
| Password with spaces at the ends | Kept as typed |
| Birth date today or in the future | `INVALID_DATE` |
| Double submit | One account, one mail (AC-8) |
| Slow or failing SMTP | Response unchanged (AC-11) |
| Sign-up for an email whose account is verified and the 4th request in an hour | `429` for everyone, no hint (AC-12) |
| Code typed with spaces or as `123 456` | Client strips; API accepts only 6 digits (AC-17) |
| Sign-up on day 6, cleanup on day 7 | Account deleted although the code is new (A5 side effect; user signs up again) |
| Server restart between sign-up and verification | State is in the database; works |
| Timezone / DST | Berlin date from the instant (AC-3) |
| Concurrent sign-ups for the same new email | One user (unique email); the loser is handled as "existing unverified" and answers `202` |

Not applicable: UI, offline, permissions.

## Quality requirements

- **Security:** no enumeration through status, body, mail count visible to the requester or
  limits (AC-6, AC-12, AC-16, AC-19); codes only as HMAC; constant-time compare; attempt cap;
  mails not awaited (no timing channel); input validation at the boundary (AC-3 to AC-5, AC-17);
  OWASP ASVS V2.3 (codes), V6.
- **Privacy (GDPR):** data minimisation: birth date discarded after the check (AC-7);
  stored: email, hash, age confirmation time, terms version and time; unverified accounts
  deleted after 7 days (AC-23); mail text without extra personal data (AC-25); no personal data
  in logs (AC-26).
- **Reliability:** mail failure never fails the request (AC-11); verification is atomic (AC-18).
- **Performance:** sign-up p95 below 1 s on the validation container including one Argon2id
  hash at production parameters (guideline measured once, recorded in the hand-back); verification
  p95 below 200 ms.
- **Accessibility:** not applicable to the API. The mails have a plain-text part.
- **Compatibility:** mails are readable as plain text; html is simple and has no images.

## Out of scope

- Password reset and change (GB-011), deletion (GB-017), `GET /v1/me` (GB-018), the screens
  (GB-019).
- Real SMTP delivery, SPF/DKIM/DMARC (M5).
- Re-acceptance of changed terms; real terms texts (B-15); `CURRENT_TERMS_VERSION` stays
  `"2026-12-draft"` (GB-003 A3).
- A cooldown signal to the client (the app keeps its own timer, GB-019).
- CAPTCHA, SMS, breached-password check.

## Test expectations

- Unit: `AgeCheck` (all dates of AC-3 with injected clock), code generation and hashing (AC-20),
  email syntax rule, mail templates (AC-25), validation of the DTO (AC-4, AC-5, AC-17).
- Integration (supertest, real PostgreSQL, `FakeMailer`, injected clock): AC-1, AC-2, AC-6 to
  AC-16, AC-18, AC-19, AC-21 to AC-23, AC-26, AC-27.
- Command and file checks: AC-24, AC-28. Each test name contains its AC id.

## Changelog

- 2026-12-11: aligned with architect decisions (single `CODE_INVALID`, `CODE_EXPIRED` removed from FR-7, FR-9, A3, AC-14 to AC-16; production check for `CODE_HMAC_SECRET` in FR-2 and AC-27).
