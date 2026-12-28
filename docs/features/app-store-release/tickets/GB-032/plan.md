# Plan: GB-032

> Written by the software-architect in the plan phase, next to `tasks.md`.

## Approach

The locale travels with the sign-up request and is stored on `users.locale`. Mail templates become
functions of `(locale, …)`. Layer boundaries stay as they are:

- **Shared:** `SUPPORTED_LOCALES`, `AppLocale` and the optional `locale` of `SignUpRequest`. These are
  contract types and constants only. The default (`de`) is a rule of the API, not of the contract.
- **Controller / DTO:** `SignUpDto.locale` is optional. `null` must be rejected (`@IsOptional()` would
  accept it), so use `@ValidateIf((_, v) => v !== undefined)` plus `@IsIn(SUPPORTED_LOCALES, { message: "INVALID_VALUE" })`.
  There is no trimming or transform, so `" en"` and `"EN"` fail. The global pipe produces
  `400 VALIDATION_ERROR` with `{field: "locale", code: "INVALID_VALUE"}`.
- **AccountService** (rules): `signUp` resolves `request.locale ?? DEFAULT_LOCALE` once and passes it
  to `AuthService.registerUnverified`.
  - `created` and `replaced` outcomes: send the verification mail with the **request** locale (FR-3, FR-4).
  - `already-verified` outcome: carries the **stored** locale. The mail uses it and the request locale is dropped (FR-5).
  - `resendCode`: uses the **stored** locale from `findAccount` (FR-5).
- **AuthService / AuthRepository** (the only owners of `users`): store the locale on create and on
  `replaceUnverifiedUser`, and expose it on `UserCredentials`, `KnownAccount` and the `already-verified`
  outcome. The repository narrows the DB string to `AppLocale` with a guard. The CHECK constraint
  makes the guard's fallback unreachable.
- **VerificationService:** `issueAndSend(userId, email, locale)` and
  `sendAlreadyRegisteredNotice(email, locale)` hand the locale to the template functions. Logging
  stays `mail_send_failed template=<name>`; the locale is never logged (FR-9).
- **Templates:** `mail/templates.ts` holds a `Record<AppLocale, …>` of text builders per mail. The
  texts are exactly the table in the spec. A missing locale key is a compile error, so adding a
  locale cannot forget a mail.
- **Enumeration (FR-8):** nothing about the flow changes. The `already-verified` branch still sends
  in the background and the `202` body is identical. The only new input on that branch is dropped.
  The stored locale is read in the same `findUserByEmail` query that already runs, so no extra
  round trip appears on one branch only.
- **Config:** change the text of the `MAIL_FROM` default and the examples. There is no new variable.

## Reused

- `ValidationFailedError` and the `toValidationFailedError` mapping in `common/problem/validation-errors.ts`.
  An explicit upper-case message becomes the code, so no new error path is needed.
- The `CapturingMailer` pattern in `apps/api/test/prototype-flow.integration-spec.ts`
  (override of `Mailer`). It is copied into the new spec; extracting a shared helper is outside this ticket.
- Migration style of `20261215140000_deck_filter_multi_sport` (hand-written SQL with CHECK).
- `AuthRepository.findUserByEmail` is extended instead of adding a second query.

## Changes

**packages/shared**
- `src/contracts/account.ts` — add `SUPPORTED_LOCALES` and `type AppLocale` (constants, no logic; the default stays in the API). Add `readonly locale?: AppLocale` to `SignUpRequest`.

**apps/api**
- `src/database/schema.prisma` — `User.locale String @default("de")`.
- `src/database/migrations/<ts>_user_locale/migration.sql` — create with `npm run db:migrate:dev -w @gymbro/api -- --name user_locale --create-only`, then hand-write:
  `ALTER TABLE "users" ADD COLUMN "locale" TEXT NOT NULL DEFAULT 'de', ADD CONSTRAINT "users_locale_check" CHECK ("locale" IN ('de','en'));`
  The constant default means no table rewrite. The timestamp must sort after `20261215140000`.
- `src/modules/account/dto/account.dto.ts` — `locale` field as above.
- `src/modules/account/account.service.ts` — locale resolution and routing (see Approach).
- `src/modules/account/verification.service.ts` — locale parameters.
- `src/modules/account/mail/templates.ts` — DE and EN texts, "GymBro".
- `src/common/locale/app-locale.ts` — `DEFAULT_LOCALE = "de"` and `toAppLocale(value: string): AppLocale` guard.
  Neutral location, importable by `auth` and `account`. The API owns the default rule and `shared` stays logic-free.
- `src/modules/auth/auth.service.ts` — `RegistrationInput.locale`, `already-verified` outcome with
  `locale`, `KnownAccount.locale`.
- `src/modules/auth/auth.repository.ts` — `locale` in `NewUser`, `createUser`, `replaceUnverifiedUser`
  and the `findUserByEmail` select.
  `UserCredentials.locale` is typed `AppLocale` (via `toAppLocale`; the import comes from `auth` domain, see risk below).
- `src/database/seed/demo-seeder.ts` — pass `locale: DEFAULT_LOCALE` to `registerUnverified`.
- `src/config/environment.ts` — `MAIL_FROM` default `GymBro <no-reply@gymbros.local>`.
- `.env.example` — `MAIL_FROM="GymBro <no-reply@gymbros.local>"`.

**infra**
- `docker-compose.prod.yml` — `MAIL_FROM: ${MAIL_FROM:-GymBro <no-reply@${DOMAIN}>}`.
- `.env.example` — comment and example "GymBro".
- `scripts/bootstrap.sh` already uses "GymBro". Do not touch it.

**Docs**
- `docs/architecture.md` — update the "German only" mail rule in §1 and §6 only if it still says so
  (the ADR already announces the change). No structure change.

## Test strategy

Feature: each task ships its tests.

- **Unit (Jest, no DB)**
  - `mail/__tests__/templates.spec.ts`: all four templates, exact text with `\n`, "GymBro" and never "GymBros",
    code appears exactly once (AC-3).
  - `dto` validation test: `"th"`, `"EN"`, `"en-US"`, `""`, `null`, `1`, `" en"` → `locale` / `INVALID_VALUE`;
    `"de"`, `"en"` and absent are valid (AC-4).
  - `account.service` unit test with fakes: routing of request vs stored locale (AC-1, AC-5 to AC-8).
  - `config/__tests__/environment.spec.ts`: default `MAIL_FROM` (AC-11).
  - AC-11 grep: a unit test that reads the four listed files and asserts no `GymBros`. The spec names
    test files as excluded; files under `__tests__` are not in the list.
- **Integration (supertest, real PostgreSQL, `CapturingMailer`)** in `apps/api/test/user-locale.integration-spec.ts`:
  - AC-1, AC-2 (stored value read through `PrismaService`), AC-4 (no user, no mail), AC-5, AC-6, AC-7, AC-8,
    AC-9 (existing rows `de`; raw insert with `'th'` fails; insert without locale gets `'de'`).
  - AC-10: a new test that compares status, body and header set for a new, a replaced and an
    already-registered email, with `locale` values.
    There is no such test yet, so write it new (see risks).
  - AC-12: logger spy over AC-1 to AC-8 flows; no line contains email, code or locale.
- **Commands:** `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`,
  `npm run build` (AC-13). Existing sign-up tests must pass untouched with `locale` absent.

## Decisions

- None new. The ADR `docs/shared/decisions/2026-12-28-app-language-and-user-locale.md` covers storage
  and use of the locale.

## Risks / open questions

- **`@IsOptional()` accepts `null`** — would silently turn `null` into "absent". Mitigation: `@ValidateIf(value !== undefined)`, covered by the AC-4 unit test.
- **Where `toAppLocale` lives:** `auth.repository` and `account` both need it. Decision: `src/common/locale/app-locale.ts`.
  Run `npm run lint` to confirm the import boundaries (`eslint/team-rules.mjs`) accept it.
- **AC-10 "existing enumeration test":** a grep found no enumeration test in `apps/api/test`.
  Decision: write it new in the locale spec; do not extend a missing test.
- **Parallel sign-ups for one email:** `createUser` has no handling of a unique violation in the code I
  read (`auth.repository.ts`, `auth.service.ts`). The spec edge case demands "no 500". Decision: first
  write the integration test with two parallel requests. If it shows a `500` that exists without
  this ticket, add a minimal retry-as-replace in `AuthService.registerUnverified` (catch Prisma `P2002`,
  re-read, take the `replaced`/`already-verified` branch). Record it in the test report.
- **`replaced` with a concurrent verify:** the locale overwrite is part of the existing replace
  update (one statement), so no new race appears.
- **Prisma client generation:** after the schema change `npx prisma generate` runs through the existing
  build scripts. The Docker validation uses them.
- **Mail text review:** the spec fixes the German and English texts. Kübra reviews them in the MR; no change is needed here.
