---
ticket_id: GB-032
feature: app-store-release
type: feature
area: backend
touched_services: [api, shared]
depends_on: []
status: approved
---

# GB-032 — User locale (`users.locale`, sign-up `locale`) and DE/EN mail templates; name "GymBro" in mails and `MAIL_FROM`

> Sources: `design.md` §3.6, §4.2, §4.5 (migration `…_user_locale`), §6.2 (`POST /v1/accounts`), §8
> (templates); ADR `docs/shared/decisions/2026-12-28-app-language-and-user-locale.md`; story AC-34,
> AC-5 (mails). Code: `account/mail/templates.ts`, `verification.service.ts`, `account.service.ts`,
> `config/environment.ts`, `infra/docker-compose.prod.yml`.

## Context

Mails to users are German only and say "GymBros". Members in Thailand with an English phone must get
their verification mail in English. The app sends its language with the sign-up request; the API
stores it on the user and chooses the template. The product name is "GymBro".

## Scope

- Migration `user_locale`: `users.locale`.
- `locale` in the sign-up request and in the shared type `SignUpRequest`; validation.
- DE and EN templates for the two existing mails (verification code, already registered).
- `MAIL_FROM` default name "GymBro" in `environment.ts`, `infra/docker-compose.prod.yml`, `apps/api/.env.example`, `infra/.env.example`.

## Out of scope

- The app sending `locale` (GB-043); the moderation mail (GB-037, always English); other mail types; `PUT /v1/me/locale`.
- Changing the mail transport, the sender domain or the code rules (15 minutes, attempts).
- Mails in Thai.

## Requirements

- **FR-1** Column `users.locale text NOT NULL DEFAULT 'de'` with `CHECK (locale IN ('de','en'))`. Existing rows become `'de'`. The migration adds the column with a constant default (no table rewrite on PostgreSQL 11+).
- **FR-2** `POST /v1/accounts` accepts the optional field `locale` with the values `"de"` or `"en"`. Absent means `"de"`. Any other value (including `null`, `""`, `"EN"`, `"en-US"`, `"th"`, a number) → `400 VALIDATION_ERROR`, `field: "locale"`, code `INVALID_VALUE`.
- **FR-3** A new unverified account stores the request's locale. When an unverified account for the same email is replaced by a new sign-up (existing behaviour), the stored locale becomes the new request's locale.
- **FR-4** The verification code mail after sign-up uses the locale of the **request**.
- **FR-5** The "resend code" mail uses the **stored** locale of the account. The "already registered" mail (sign-up with the email of a verified account) uses the **stored** locale of that account; the request's `locale` does not change the stored value and does not influence the mail.
- **FR-6** Templates: exactly the texts of `design.md` §8 (below). Subjects and bodies are plain text; `{code}` is the 6-digit code as today.
- **FR-7** The sender display name is `GymBro`: default `MAIL_FROM` = `GymBro <no-reply@gymbros.local>` in `environment.ts`; `GymBro <no-reply@${DOMAIN}>` in `docker-compose.prod.yml`; the examples in both `.env.example` files and the comment in `infra/.env.example`. The sender domain is not changed.
- **FR-8** The API response, status codes and timing of sign-up and resend stay identical for new, replaced and already-registered emails (no enumeration); the locale is never part of any response.
- **FR-9** `locale` is never logged. No new package or environment variable.

### Template texts

| Mail | Locale | Subject | Body |
|---|---|---|---|
| Verification | de | `Dein GymBro-Bestätigungscode` | `Hallo,` / blank / `dein Bestätigungscode für GymBro lautet: {code}` / `Er ist 15 Minuten gültig.` / blank / `Wenn du dich nicht registriert hast, kannst du diese E-Mail ignorieren.` |
| Verification | en | `Your GymBro verification code` | `Hi,` / blank / `your GymBro verification code is: {code}` / `It is valid for 15 minutes.` / blank / `If you did not sign up, you can ignore this email.` |
| Already registered | de | `Du hast schon ein GymBro-Konto` | `Hallo,` / blank / `für diese E-Mail-Adresse gibt es bereits ein GymBro-Konto.` / `Bitte melde dich mit deinem Passwort an.` |
| Already registered | en | `You already have a GymBro account` | `Hi,` / blank / `there is already a GymBro account for this email address.` / `Please sign in with your password.` |

## Acceptance criteria

- **AC-1** (story AC-34, FR-4) Given a sign-up with `locale: "en"`, When the mail is sent, Then subject and body equal the English verification mail with the issued code, and the stored `users.locale` is `en`.
- **AC-2** (story AC-34, FR-2) Given a sign-up with `locale: "de"` and one without `locale`, Then both mails equal the German verification mail and `users.locale` is `de`.
- **AC-3** (story AC-5, FR-6) Given any of the four templates, Then subject and body equal the text of the table above character by character (line breaks `\n`), contain "GymBro" and never "GymBros", and the code appears exactly once in the verification mails.
- **AC-4** (FR-2) Given `locale` values `"th"`, `"EN"`, `"en-US"`, `""`, `null`, `1`, Then each answers `400` with `field: "locale"`, `INVALID_VALUE`, no user is created and no mail is sent.
- **AC-5** (FR-5, story AC-34) Given a verified account with stored locale `en`, When someone signs up again with that email and `locale: "de"`, Then the English "already registered" mail is sent, the stored locale stays `en`, and the HTTP response is the same `202` body as for a new account.
- **AC-6** (FR-5) Given a verified account with stored locale `de`, When a sign-up with the same email and `locale: "en"` happens, Then the German "already registered" mail is sent.
- **AC-7** (FR-5) Given an unverified account with stored locale `en`, When `resendCode` runs for it, Then the English verification mail with a new code is sent; for an unverified account with `de` the German one.
- **AC-8** (FR-3) Given an unverified account with locale `de`, When a new sign-up with the same email and `locale: "en"` replaces it, Then the stored locale is `en` and the new mail is English.
- **AC-9** (FR-1) Given the existing users in a migrated database, Then all have `locale = 'de'`; an insert with `locale = 'th'` fails with a CHECK violation; an insert without locale gets `'de'`.
- **AC-10** (FR-8) Given sign-up for a new, a replaced and an already-registered email, Then status codes, response bodies and header sets are equal (existing enumeration test extended with `locale` values).
- **AC-11** (FR-7, story AC-5) Given the default configuration, Then the effective `MAIL_FROM` is `GymBro <no-reply@gymbros.local>`; a grep over `apps/api/src`, `apps/api/.env.example`, `infra/docker-compose.prod.yml`, `infra/.env.example` finds no "GymBros" in mail or sender text (test files with their own sample sender are excluded).
- **AC-12** (FR-9, privacy) Given a logger spy during AC-1 to AC-8, Then no log line contains the email, the code, or the locale value.
- **AC-13** (quality) Given `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, Then all exit 0; the existing sign-up tests pass with `locale` absent.

## Edge cases

| Case | Expected |
|---|---|
| `locale` missing (old app builds) | `de` (AC-2) |
| `locale` with surrounding spaces `" en"` | `INVALID_VALUE` (no trimming) |
| Mail send fails | Existing behaviour: error logged as `mail_send_failed template=…`, no recipient, no content; response unchanged |
| Two parallel sign-ups for one email with different locales | Existing uniqueness rules decide; one account results with the locale of the winning request; no `500` |
| Account created before this release | `de` mails (old builds were German only) |
| User changes the phone language later | Mails stay in the sign-up language (ADR); out of scope |

Not applicable: authorisation (public endpoint, existing IP rate limit unchanged), pagination.

## Quality requirements

- **Privacy:** `locale` is low-sensitivity personal data; it is listed on the privacy page (GB-040), returned nowhere, deleted with the account (column on `users`).
- **Security:** the request's locale must not reveal or change anything about an existing account (AC-5, AC-10).
- **Reliability:** migration is non-blocking (constant default).
- **Compatibility:** old app builds without `locale` keep working (AC-2, AC-13).

## Test notes

- Unit: template functions per locale (AC-3); validation (AC-4).
- Integration (supertest, real PostgreSQL, file-outbox mailer or mailer spy): AC-1, AC-2, AC-4 to AC-10, AC-12.
- Command check: AC-11 (config test), AC-13.
