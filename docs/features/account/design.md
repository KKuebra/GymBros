# Design: Account (sign-up, sign-in, 18+ gate, terms, deletion)

> Refinement written by the software-architect on 2026-12-11 under D15 (no Kübra gate; she
> reviews in the PR). Builds on [story.md](story.md), [discovery.md](discovery.md), backlog D7,
> D16, D19–D21, D25, [architecture.md](../../architecture.md) §4–§7 and the
> [stack ADR](../../shared/decisions/2026-12-09-tech-stack.md). No HTML preview yet; the UI
> structure below follows the story and is adjusted when the preview arrives (it changes
> components, not the contract).
>
> This design also carries the **shared M1 foundations** (contract package, API foundation, mail
> port, auth guard, app foundation, UI form kit). Their tickets live in `docs/shared/tickets/`.

## Starting point

- API scaffold: `apps/api/src/main.ts`, `configure-app.ts` (helmet, URI versioning `/v1`,
  `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`), `config/environment.ts`
  (class-validator, fail fast), `database/prisma.service.ts`, `database/schema.prisma` (no models),
  baseline migration `database/migrations/20261209000000_init`, `modules/health/`.
- Not yet in the API: exception filter (RFC 9457), correlation id, JSON logging, rate limits,
  auth. Approved but not installed: `@nestjs/jwt`, `@nestjs/throttler`, `nodemailer`, `sharp`.
- API unit tests are broken until **GB-001** (Jest/ESM) is merged; every backend ticket depends
  on it (directly or through GB-004).
- App: does not exist until **GB-002** (Expo skeleton: `apps/mobile`, theme, i18n, `shared/config`
  with `EXPO_PUBLIC_API_BASE_URL`, `http` allowed only in `__DEV__`).
- `packages/shared/src/index.ts` exports nothing yet (GB-002 adds `API_VERSION_PREFIX`).
- Local stack: `compose.yaml` (postgres, api). No mail service; D25: no Brevo before M5.

## Solution

### Backend (NestJS, `apps/api/src`)

```
common/
  problem/        ProblemDetailsFilter, DomainError base, error → status map     (GB-004)
  logging/        JSON logger, correlation-id middleware (x-correlation-id)      (GB-004)
  rate-limit/     ThrottlerModule setup, EmailThrottlerGuard (hashed email key)  (GB-004)
  mail/           Mailer port + SmtpMailer, FileOutboxMailer; test FakeMailer    (GB-005)
  auth/           AccessTokenGuard (global, deny by default), @Public(),
                  @CurrentUser(), AccessTokenVerifier, SessionStatusReader port
                  (fail-closed default), test token helper                       (GB-006)
modules/
  auth/           sessions: sign-in, refresh, sign-out; PasswordHasher (Argon2id),
                  PasswordPolicy, TokenIssuer, refresh-token repository          (GB-009)
  account/        sign-up, email verification, resend, password reset/change,
                  deletion, GET /v1/me, unverified-account cleanup, mail texts   (GB-010, 011, 017, 018)
```

- `auth` owns credentials and sessions and exports `AuthService` (`verifyPassword(userId, pw)`,
  `issueSession(userId)`, `revokeAllSessions(userId, exceptFamilyId?)`, `setPassword(userId, pw)`).
  It owns the `users` table repository because sign-in reads it; `account` uses `AuthService`
  and its own `AccountRepository` only for the tables it owns (`one_time_codes`) and for
  user creation/deletion through `AuthService` methods (`createUnverifiedUser`, `deleteUser`).
  Rule: only `auth` touches `users` and `refresh_tokens`; only `account` touches `one_time_codes`.
- `account` imports `auth`, `media` (delete files), and for `GET /v1/me` the exported services of
  `gym-membership`, `level-form`, `profile` (`hasMembership(userId)`, `hasRatings(userId)`,
  `hasProfile(userId)`). None of those import `account` → no cycle.
- **Session check on every request** ([ADR 2026-12-11](../../shared/decisions/2026-12-11-access-token-session-check.md)):
  after the JWT is verified the guard asks `SessionStatusReader.isActive(sub, sid)`; `auth`
  implements it (live, unexpired, unrevoked row of family `sid`). Sign-out, reset, change, reuse
  detection and deletion therefore end access on the next request, and every authenticated
  handler can rely on the user existing.
- **Transactions across modules:** `database/TransactionRunner.run(fn)` passes an opaque
  `TransactionContext` to `AuthService` / `MediaService` methods that must join the caller's
  transaction (sign-up writes `users` and `one_time_codes` atomically; profile photo writes
  `media` and `profiles`). `afterCommit(ctx, fn)` registers work (mail dispatch, file deletion)
  that runs only after a successful commit. Added by GB-009. Modules still never touch each other's tables.
- Request order: global `AccessTokenGuard` (skipped by `@Public()`) → throttler guards →
  `ValidationPipe` → controller → service (rules) → repository (Prisma) → response DTO.
- **Mail after commit, not awaited:** services commit, then call `mailer.send(...)` without
  awaiting the response path (`.catch` logs `mail_send_failed` with template name and
  correlation id, never the address). Response time is then the same whether or not a mail is
  sent (no enumeration by timing).
- **Same work for unknown emails:** sign-in verifies a dummy Argon2id hash when the email is
  unknown; sign-up always hashes the password before looking at the email.

```mermaid
sequenceDiagram
  participant App
  participant API as API (account/auth)
  participant DB
  participant Mail as Mailer port
  App->>API: POST /v1/accounts {email,password,birthDate,acceptedTermsVersion}
  API->>API: validate, 18+ check, policy, hash
  API->>DB: upsert unverified user + code (tx)
  API-->>App: 202 (always same body)
  API-)Mail: verification code OR "already registered" notice
  App->>API: POST /v1/accounts/email-verification {email,code}
  API->>DB: check code hash, attempts, expiry; set email_verified_at; create session (tx)
  API-->>App: 200 TokenPair
  App->>API: GET /v1/me (Bearer)
  API-->>App: {userId, nextOnboardingStep:"gym"}
```

### Mail port and local sink (D25)

ADR: [2026-12-11 — Mail port and local file outbox until M5](../../shared/decisions/2026-12-11-mail-port-and-local-outbox.md).

- Port `Mailer.send({ to, template, locale: "de", variables })` in `common/mail`. Templates
  (German plain text + simple HTML) live in the owning module (`account/mail/templates.ts`).
- Adapters chosen by `MAIL_TRANSPORT`:
  - `file` (default in development): nodemailer `streamTransport` writes one `.eml` file per mail
    to `MAIL_OUTBOX_DIR` (default `apps/api/.mail-outbox/`, git-ignored). The developer opens
    the newest file to read the code. Refused at startup when `NODE_ENV=production`.
  - `smtp` (production from M5): nodemailer SMTP with `SMTP_URL`; Brevo, later Scaleway TEM.
  - Tests: `FakeMailer` (in-memory, test helper) bound in the testing module.
- Never log recipient, subject variables or codes. The outbox folder is local only.

### Frontend (Expo, `apps/mobile/src`)

```
providers/       QueryProvider, AuthSessionProvider (tokens in expo-secure-store)   (GB-007)
shared/api/      httpClient: base URL, Bearer, correlation id, single-flight refresh,
                 problem+json → ApiError {status, code, fieldErrors}                 (GB-007)
shared/ui/       form kit (atoms/molecules/templates), see UI structure            (GB-008)
app/             route groups + guards in layouts:
                 (auth)/sign-in, sign-up, verify-email, forgot-password, reset-password
                 (onboarding)/gym, levels, profile          (screens from other features)
                 (app)/index (home = own profile from GB-025), settings/…
features/account/
  api/ hooks/ model/ screens/ components/ __tests__/
```

- **Guards (GB-007):** root layout reads the session. No session → `(auth)`. Session →
  `GET /v1/me` (TanStack Query key `["me"]`); `nextOnboardingStep` ≠ `null` → redirect to that
  onboarding route; `null` → `(app)`. Each onboarding mutation invalidates `["me"]` (AC-13).
- **Session:** access token in memory, refresh token in `expo-secure-store` (key
  `gymbro.refreshToken`). On start: refresh → signed in, or signed out on `401`. The client
  refreshes once per expiry (single-flight promise); a `401` after refresh signs out and clears
  the store and the query cache (AC-16, AC-17, edge case "signed out on another device").
- **Forms:** local state; validation functions in `features/account/model/` using the limits
  from `@gymbro/shared` (no form library is approved). Validate on submit and blur; server
  `fieldErrors` are mapped back to fields; inputs are kept on error (AC-5).
- **Birth date:** three labelled numeric fields (day, month, year) — no date-picker library is
  approved, and separate fields are the most accessible pattern for a known date. Sent as
  `YYYY-MM-DD`; impossible dates are a field error (client and server).
- **Settings links (AC-28):** URLs from `EXPO_PUBLIC_PRIVACY_URL`, `EXPO_PUBLIC_TERMS_URL`,
  `EXPO_PUBLIC_IMPRINT_URL`, `EXPO_PUBLIC_CONTACT_URL` in `shared/config`, opened with React
  Native `Linking.openURL`. Placeholder URLs in `.env.example` until B-15/B-17 exist.

## Data model

All tables: `created_at timestamptz not null default now()`, `updated_at timestamptz not null`
(set by the app). IDs `uuid default uuidv7()`. Personal data marked **PD**.

| Table | Key fields | Relations | Indexes / constraints | Notes |
|---|---|---|---|---|
| `users` (owner: `auth`) | `id` uuid PK; `email` text **PD**; `password_hash` text **PD (secret)**; `email_verified_at` timestamptz null; `age_confirmed_at` timestamptz; `terms_version` text; `terms_accepted_at` timestamptz | 1:n `refresh_tokens`, `one_time_codes`; 1:1 rows of other features (all `ON DELETE CASCADE`) | `UNIQUE (email)`; `CHECK (email = lower(btrim(email)))`; `CHECK (char_length(email) <= 254)`; `CHECK (password_hash LIKE '$argon2id$%')`; partial index `users_unverified_created_idx ON (created_at) WHERE email_verified_at IS NULL` | No birth date (D20). Email stored normalised (trim + lower-case). Hard delete. |
| `refresh_tokens` (owner: `auth`) | `id` uuid PK; `user_id` uuid; `family_id` uuid; `token_hash` text (SHA-256 hex of 32 random bytes); `expires_at`; `used_at` null; `revoked_at` null | n:1 `users` `ON DELETE CASCADE` | `UNIQUE (token_hash)`; index `(user_id)`; index `(family_id)` | **Secret.** A family = one sign-in on one device; `family_id` is the `sid` claim of the access token. |
| `one_time_codes` (owner: `account`) | `id` uuid PK; `user_id` uuid; `purpose` text; `code_hash` text (HMAC-SHA256 with `CODE_HMAC_SECRET`); `expires_at`; `failed_attempts` int default 0 | n:1 `users` `ON DELETE CASCADE` | `UNIQUE (user_id, purpose)` (one live code per purpose, a new code replaces the old one); `CHECK (purpose IN ('email_verification','password_reset'))`; `CHECK (failed_attempts BETWEEN 0 AND 5)` | **Secret.** Row deleted on success. |

Migrations (`prisma migrate dev --create-only`, CHECKs and the partial index as SQL):
- GB-009: `users`, `refresh_tokens`.
- GB-010: `one_time_codes`.
- Forward-only; new tables only, safe on a running system. Rollback = drop the new tables (no data
  exists before M5).

## API contract

Base `/v1`, JSON camelCase, errors `application/problem+json` (shape below). All endpoints need
`Authorization: Bearer <accessToken>` unless marked **public**. Types live in `@gymbro/shared`
(GB-003) under the names given here.

| Method | Path | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| POST | `/v1/accounts` | public | `SignUpRequest {email, password, birthDate: "YYYY-MM-DD", acceptedTermsVersion}` | `202 AcceptedResponse {status:"accepted"}` — identical for new, existing verified and existing unverified email | `400 VALIDATION_ERROR` (fields: `email` `INVALID_EMAIL`/`TOO_LONG`; `password` `TOO_SHORT`/`TOO_LONG`/`TOO_COMMON`; `birthDate` `INVALID_DATE`/`UNDERAGE`; `acceptedTermsVersion` `TERMS_NOT_ACCEPTED`/`TERMS_VERSION_OUTDATED`), `429 RATE_LIMITED` |
| POST | `/v1/accounts/email-verification` | public | `VerifyEmailRequest {email, code}` | `200 TokenPair` | `400 CODE_INVALID` (wrong, expired or dead code, no code, unknown or already verified email — one code on purpose, see "Codes" rule), `429` |
| POST | `/v1/accounts/email-verification/code` | public | `ResendCodeRequest {email}` | `202 AcceptedResponse` always | `400 VALIDATION_ERROR`, `429` |
| POST | `/v1/auth/sessions` | public | `SignInRequest {email, password}` | `200 TokenPair` | `400 VALIDATION_ERROR` (`email` > 254 or `password` > 128 code points: `TOO_LONG`; bounds hashing work), `401 INVALID_CREDENTIALS` (unknown email or wrong password, same timing), `403 EMAIL_NOT_VERIFIED` (only after a correct password), `429` |
| POST | `/v1/auth/sessions/refresh` | public | `RefreshRequest {refreshToken}` | `200 TokenPair` (rotated) | `401 REFRESH_TOKEN_INVALID` (unknown, expired, revoked or reused → whole family revoked) |
| DELETE | `/v1/auth/sessions/current` | bearer | – | `204` (revokes the family `sid`) | `401` |
| POST | `/v1/auth/password-resets` | public | `PasswordResetRequest {email}` | `202 AcceptedResponse` always (code mail only for a verified account) | `400 VALIDATION_ERROR`, `429` |
| POST | `/v1/auth/password-resets/confirmation` | public | `PasswordResetConfirmation {email, code, newPassword}` | `204`; all refresh tokens revoked; notice mail | `400 CODE_INVALID` (same cases as verification), `400 VALIDATION_ERROR` (`newPassword`), `429` |
| PUT | `/v1/me/password` | bearer | `ChangePasswordRequest {currentPassword, newPassword}` | `204`; other families revoked; notice mail | `400 VALIDATION_ERROR` (`currentPassword` `WRONG_PASSWORD`; `newPassword` policy codes), `401`, `429` |
| POST | `/v1/me/deletion` | bearer | `DeleteAccountRequest {password}` | `204`; user and all owned rows and photo files deleted | `400 VALIDATION_ERROR` (`password` `WRONG_PASSWORD`), `401`, `429` |
| GET | `/v1/me` | bearer | – | `200 MeResponse {userId, nextOnboardingStep: "gym" \| "levels" \| "profile" \| null}` | `401` |

`TokenPair = {accessToken, accessTokenExpiresAt, refreshToken, refreshTokenExpiresAt}` (ISO 8601
UTC). The API never returns the email, hashes or codes. The `/v1/auth/password-resets` paths are
used by the `account` module (not by `auth`) because they mail codes; the path follows
architecture §4.

**Problem details (all features):**
`{ type: "https://gymbros.app/problems/<code-kebab>", title, status, detail?, instance, code, errors?: [{field, code}], correlationId }`.
`title` is English and generic; the app shows i18n text by `code`. `401` from an expired or
invalid access token has `code: "UNAUTHENTICATED"`; `404` has `NOT_FOUND`; `429` has
`RATE_LIMITED` plus `Retry-After` header; unexpected `500` has `INTERNAL_ERROR` with no detail.

**Rules behind the contract**

| Rule | Value | Source |
|---|---|---|
| Password | 8–128 chars, compared exactly as entered, not in the bundled 10,000 common-password list | arch §4 |
| Email | trimmed, lower-cased, ≤ 254 chars, syntax check only | – |
| 18+ | `birthDate` ≤ today (Europe/Berlin) minus 18 years; exactly 18 today passes; future/impossible → `INVALID_DATE` | D20, AC-2 |
| Terms | `acceptedTermsVersion` must equal `CURRENT_TERMS_VERSION` in `@gymbro/shared`; stored with `terms_accepted_at` | D16, AC-7 |
| Codes | 6 digits, 15 min, 5 failures kill the code, new code replaces old; resend cooldown 60 s per email (same `202`, no new mail inside the cooldown). **Every** failed confirmation answers `CODE_INVALID` (no `CODE_EXPIRED`): a separate "expired/locked" answer would tell an attacker that a sign-up or reset is pending for an email. The app text says "wrong or expired, request a new code" | arch §4, edge case "double tap", no enumeration |
| Access token | JWT HS256 (`JWT_SECRET` ≥ 32 bytes), 15 min, claims `sub`, `sid`, `iss`, `aud`, `iat`, `exp` | arch §4 |
| Refresh token | opaque 32 bytes base64url, 30 days, rotated on every use, reuse → family revoked | arch §4 |
| Unverified accounts | deleted after 7 days by an hourly in-process job (plain `setInterval`, injected clock; no scheduler library) and lazily at sign-up for the same email | AC-12 |
| Rate limits (in-memory `@nestjs/throttler`) | per IP: 30/min on every public auth/account endpoint; sign-in per email **and** IP: 5 per 15 min and 20 per day, plus per email across all IPs: 100 per day (a victim can only be locked out by a distributed attack, not by one person who knows the email); code mails per email: 3 per hour; verification/reset confirmation per email: 10 per 15 min; `PUT /v1/me/password` and `POST /v1/me/deletion` per user: 5 per 15 min | arch §4 |

Sign-up on an existing email: verified → "you already have an account" mail; unverified →
password, terms record and code are replaced (the unverified account holds no data, and only the
mailbox owner can verify it).

## UI structure

No preview yet; levels per `atomic-design`. Shared kit (GB-008) is reused by every M1 feature.

| Level | Component | New / reused | Location |
|---|---|---|---|
| atom | `Button` (primary / secondary / text / destructive, loading + disabled state; destructive = error fill, always with an explicit text label) | new (GB-008) | `shared/ui/atoms/Button.tsx` |
| atom | `Heading` (screen title, `accessibilityRole="header"`) | new (GB-008) | `shared/ui/atoms/Heading.tsx` |
| atom | `BodyText`, `TextLink` | new (GB-008) | `shared/ui/atoms/` |
| molecule | `TextField` (visible label, hint, error text announced, keeps value) | new (GB-008) | `shared/ui/molecules/TextField.tsx` |
| molecule | `PasswordField` (TextField + "Passwort anzeigen" toggle, `textContentType`/`autoComplete`) | new (GB-008) | `shared/ui/molecules/PasswordField.tsx` |
| molecule | `CheckboxField` (label, description, state announced) | new (GB-008) | `shared/ui/molecules/CheckboxField.tsx` |
| molecule | `ChoiceGroup` (labelled single-choice group, options with description, selected by icon + text) | new (GB-008) | `shared/ui/molecules/ChoiceGroup.tsx` |
| molecule | `FormError` (summary at top, receives focus) | new (GB-008) | `shared/ui/molecules/FormError.tsx` |
| organism | `StateView` (loading / error with retry / empty) | new (GB-008) | `shared/ui/organisms/StateView.tsx` |
| template | `FormScreen` (safe area, scroll, title, primary action at bottom, 200 % font) | new (GB-008) | `shared/ui/templates/FormScreen.tsx` |
| molecule | `BirthDateField` (day/month/year fields as one labelled group) | new | `features/account/components/` |
| molecule | `CodeField` (6 digits, `textContentType="oneTimeCode"`, paste) | new | `features/account/components/` |
| molecule | `TermsAcceptance` (CheckboxField + links) | new | `features/account/components/` |
| screen | `SignUpScreen`, `VerifyEmailScreen` | new (GB-019) | `features/account/screens/` |
| screen | `SignInScreen`, `ForgotPasswordScreen`, `ResetPasswordScreen` | new (GB-020) | `features/account/screens/` |
| screen | `SettingsScreen` (links, sign-out, change password, delete), `ChangePasswordScreen`, `DeleteAccountScreen` | new (GB-021) | `features/account/screens/` |

## Security and GDPR

- **Personal data:** `users.email` (purpose: sign-in, verification, reset, security notices),
  `password_hash`, `age_confirmed_at`, `terms_version` + `terms_accepted_at` (proof of contract).
  No birth date stored or logged (the DTO value is discarded after the check). Legal basis:
  contract (discovery assumption 2).
- **Deletion (AC-26):** one transaction deletes the `users` row; `ON DELETE CASCADE` removes
  `refresh_tokens`, `one_time_codes`, `gym_memberships`, `level_ratings`, `profiles`, `media`.
  After commit `MediaService.deleteFilesOfUser(userId)` removes the user's photo directory.
  The email is free for a new sign-up immediately. "Deleted user" display (AC-27) is M2.
- **Never log or return** email, password, hash, codes, tokens. Logged security events (JSON,
  with correlation id, without email): `sign_in_failed`, `rate_limited`, `refresh_token_reuse`,
  `password_changed`, `account_deleted` (user id only).
- Secrets via env only: `JWT_SECRET`, `CODE_HMAC_SECRET`, `SMTP_URL`; added to
  `src/config/environment.ts` and `.env.example`. `compose.yaml` carries obvious development-only
  placeholders for `JWT_SECRET` and `CODE_HMAC_SECRET` (and a `MEDIA_ROOT` on a named volume);
  the API refuses to start with a placeholder secret when `NODE_ENV=production`.
- App: refresh token only in `expo-secure-store`; access token in memory; store and query cache
  cleared on sign-out and deletion.
- Deletion and password change need the current password (deletion cannot be triggered from an
  unlocked phone alone); both are rate-limited per user so the password check is not a guessing
  oracle (discovery open question 1).

## Test strategy

- **API unit (Jest):** `PasswordPolicy` (limits, common list, no trimming), `AgeCheck` (exactly
  18 today, leap day, future), `PasswordHasher` (PHC round trip, rehash on changed params,
  constant-time compare), code service (expiry, 5th failure, replacement), token rotation and
  reuse logic, cleanup job with fake clock.
- **API integration (supertest + real PostgreSQL):** every AC with its id in the test name;
  same status and body for new/existing email (AC-6, AC-19); `429` + `Retry-After` (AC-18);
  reused refresh token revokes the family; reset revokes all sessions (AC-20); unverified cannot
  sign in (AC-11); deletion removes every row (count per table) and files (AC-26); no response
  body contains `email`, `passwordHash`, `code` or a token other than in `TokenPair`
  (JSON-key scan helper); mails asserted through `FakeMailer` (never Brevo).
- **Migration tests:** CHECK constraints rejected by the database (lower-case email, purpose,
  attempts range).
- **App (Jest + RNTL):** each screen queried by role and accessible name; field errors announced
  (`accessibilityLiveRegion`/`AccessibilityInfo.announceForAccessibility` mocked), focus to
  first error or title (AC-A4); `httpClient` maps problem details, single-flight refresh, sign-out
  on second `401`; secure-store mock. Every UI component gets an automated a11y test (GB-008).
- **Maestro (local regression, not a gate):** sign-up → read code from `.mail-outbox` is manual
  → therefore Maestro covers sign-in and sign-out only.

## Decisions

- Mail port with a **local file outbox** until M5 — rejected: Mailpit container (needs a new
  image, approval), logging the code (forbidden), real Brevo (D25). ADR
  [2026-12-11-mail-port-and-local-outbox](../../shared/decisions/2026-12-11-mail-port-and-local-outbox.md).
- `auth` owns `users`/`refresh_tokens`, `account` owns flows and codes — rejected: one big
  `account` module (sign-in and token refresh are needed by every request path and M2 gateway
  auth; a separate module keeps that small and reusable).
- Global deny-by-default guard in `common/auth` — rejected: per-controller guards (easy to
  forget, security skill "deny by default").
- HS256 JWT with a server secret — rejected: RS256/JWKS (one issuer and one verifier in the same
  process; asymmetric keys add key handling without a requirement).
- `GET /v1/me` returns `nextOnboardingStep` computed from the other features — rejected: an
  `onboarding_step` column (duplicated state that can drift from the real data).
- Server accepts onboarding steps in any order; the app enforces D19 order — rejected: server
  step machine (no security value; completeness is what M2 checks).
- Mails sent after commit, not awaited — rejected: awaiting inside the request (timing reveals
  whether an account exists; slow SMTP blocks the response); queue library (none approved, not
  needed at ~200 users).
- Birth date as three text fields — rejected: date-picker library (not approved; spinner pickers
  are hard with screen readers).
- Guard checks the session on every request — rejected: JWT only (up to 15 min of access after
  sign-out, reset or deletion), shorter tokens (window remains, more refresh races), in-memory
  denylist (second source of truth, lost on restart). ADR
  [2026-12-11-access-token-session-check](../../shared/decisions/2026-12-11-access-token-session-check.md).
- One `CODE_INVALID` for every failed code confirmation — rejected: separate `CODE_EXPIRED`
  (reveals pending sign-ups/resets; the user's next step is the same: request a new code).
- Sign-in limits keyed per email + IP with a high per-email ceiling — rejected: per email only
  (anyone knowing an email could block its sign-in for a day), no per-email limit (distributed
  guessing unbounded), account lockout (architecture §4).
- `TransactionRunner` with opaque context and `afterCommit` — rejected: one module writing
  another's tables (breaks ownership), separate transactions (sign-up could leave a user without
  a code).
- `400 VALIDATION_ERROR` for all field rules including `UNDERAGE` and `TOO_COMMON` — rejected:
  `422` for semantic rules (one status for "fix this field" keeps the client mapping simple).

## Risks

- `crypto.argon2()` behaves differently in Docker validation → GB-009 stops and escalates;
  npm `argon2` only after Kübra's approval (ADR).
- Sign-in lockout by a distributed attack (≥ 100 attempts per day from several IPs) remains
  possible → accepted for the MVP; `rate_limited` events are logged; re-evaluate after launch.
- One extra DB query per authenticated request (session check) → fine at ~200 users; measure
  before adding any cache.
- In-memory throttling resets on restart and is per process → accepted for one API process;
  documented; revisit when scaling out.
- Refresh race (two requests refresh at once → reuse detection signs the user out) → single-flight
  refresh in the app client (GB-007), test for it.
- Developers on a real device need the local API over LAN via `http` → allowed only in `__DEV__`
  (GB-002 FR-7); production builds reject `http`.
- Codes are visible as `.eml` files on the developer machine → local only, folder git-ignored,
  file transport refused in production (startup check, test).
- Orphaned photo files if the process dies between commit and file deletion → the cleanup job
  also removes media directories of non-existing users (GB-015).
- Large M1 auth scope → cut first: GB-011 change-password part (AC-22, Should).

## Assumptions (D15, changeable in the PR)

1. `CURRENT_TERMS_VERSION` is a string constant in `@gymbro/shared` (start value
   `"2026-12-draft"`); changing it is a code change; re-acceptance is out of scope.
2. Europe/Berlin decides the date for the 18+ check (German users, self-declared).
3. Email local parts are compared case-insensitively (lower-case storage); a user who signs up
   with `Max@x.de` signs in with `max@x.de`.
4. Mail texts are German, drafted in the ticket, reviewed by Kübra in the PR.
5. Sign-up of an existing **unverified** email replaces the password (only the mailbox owner can
   finish verification).
6. Password reset confirmation does not sign the user in; the app returns to sign-in.

## Spec assumptions confirmed by the architect (2026-12-11)

Bridged gaps from the requirements-engineer, now part of this design: `TransactionRunner` with
`afterCommit` (GB-009 A3, see "Solution"); `MAIL_FROM` (GB-005 A2); development placeholders for
`JWT_SECRET`, `CODE_HMAC_SECRET`, `MEDIA_ROOT` in compose, refused in production; field code
`UNKNOWN_FIELD` (GB-003 A4); sign-in `400 TOO_LONG` (GB-009 A8, contract above); `destructive`
button variant (GB-008); `links` config with `openLink`, `clearSession()`, `refreshAccessToken()`
in GB-007; check marks drawn without an icon package (GB-008 A2); radio rows use
`accessibilityState.checked` (GB-008 A3, the styleguide's "selected" means this for radios);
resend wait of 60 s client-side with a static reason text and no countdown (GB-019 A5, WCAG 2.2.2).

## Ticket cut

One `clan run` per ticket. FE tickets build against this contract with a mocked API client and
do not wait for BE tickets. Shared tickets live in `docs/shared/tickets/<ID>/`, feature tickets in
`docs/features/account/tickets/<ID>/`.

### Shared M1 foundations (`docs/shared/tickets/`)

| Ticket | Title | Area | Depends on | Covers |
|---|---|---|---|---|
| GB-003 | M1 contract in `packages/shared`: request/response types of all five M1 designs, error codes, field-error codes, categories/levels, limits (password, display name, photo), `CURRENT_TERMS_VERSION`, onboarding steps | backend (touches `shared`) | GB-002 | contract for all M1 tickets |
| GB-004 | API foundation: RFC 9457 `ProblemDetailsFilter` + `DomainError`, validation-error mapping, correlation id, JSON logger without PII, `@nestjs/throttler` setup with `429` + `Retry-After` | backend | GB-001, GB-003 | arch §6 |
| GB-005 | Mail port: `Mailer`, `FileOutboxMailer` (dev), `SmtpMailer` (prod), `FakeMailer` (tests), `dispatch` helper, config (`MAIL_TRANSPORT`, `MAIL_OUTBOX_DIR`, `SMTP_URL`, `MAIL_FROM`) + startup check; typing via approved `@types/nodemailer` | backend | GB-004 | D25, ADR 2026-12-11 |
| GB-006 | Auth guard: global `AccessTokenGuard` (JWT verify, `@nestjs/jwt`, then `SessionStatusReader` port with fail-closed default), `@Public()`, `@CurrentUser()`, test token helper (with always-active fake reader), `JWT_SECRET` config | backend | GB-004 | deny by default, ADR session check |
| GB-007 | App foundation: `shared/api` client (problem mapping, Bearer, correlation id, single-flight refresh), secure token store, `AuthSessionProvider`, `QueryProvider`, route groups `(auth)/(onboarding)/(app)` with guards and `nextOnboardingStep` redirect | frontend | GB-002, GB-003 | account AC-13, AC-16 |
| GB-008 | Shared UI form kit (table above) with RNTL a11y tests and theme contrast test | frontend | GB-002 | AC-A1–A4 (all M1 features) |

### Account (`docs/features/account/tickets/`)

| Ticket | Title | Area | Depends on | Covers |
|---|---|---|---|---|
| GB-009 | `auth` module: `users` + `refresh_tokens` migration, Argon2id `PasswordHasher`, `PasswordPolicy` with common-password list, sign-in, refresh rotation with reuse detection, sign-out, sign-in rate limits, `SessionStatusReader` implementation, `TransactionRunner` (+ `afterCommit`), test helper for a real user + session | backend | GB-006 | AC-14–18 |
| GB-010 | `account` module: sign-up with 18+ and terms record, `one_time_codes`, email verification → session, resend code, no-enumeration mails, unverified cleanup job | backend | GB-005, GB-009 | AC-1–12 |
| GB-011 | Password reset (request + confirmation, revoke all, notice) and change password (Should) | backend | GB-010 | AC-19–22 |
| GB-017 | Account deletion `POST /v1/me/deletion` (password check, cascade, photo files) | backend | GB-009, GB-013, GB-014, GB-016 | AC-23–26 (API part), AC-27 data part |
| GB-018 | `GET /v1/me` with `nextOnboardingStep` | backend | GB-013, GB-014, GB-016 (GB-009 through them) | AC-13 (API part) |
| GB-019 | Sign-up and verify-email screens (birth date, terms, code entry, resend, offline) | frontend | GB-007, GB-008 | AC-1–12, AC-A1–A4 |
| GB-020 | Sign-in, forgot-password and reset-password screens (reuses verify screen, pending-email state and `CodeField` of GB-019) | frontend | GB-007, GB-008, GB-019 |  AC-14–15, 18–21, AC-A1–A4 |
| GB-021 | Settings: legal/contact links, sign-out, change password, delete account | frontend | GB-007, GB-008 | AC-17, 22–26, 28, AC-A1–A4 |

Tickets of the other M1 features (GB-012 to GB-016, GB-022 to GB-025) are in their designs.
