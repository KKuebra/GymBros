# Tasks: GB-032

Ordered, each independently testable. Feature ticket: every task ships with its tests.

## T1 — Shared locale type and constants
- **Files**: `packages/shared/src/contracts/account.ts`
- **Tests**: type check through `npm run build`; used by the tests of T3 and T5. Proves the contract of AC-2.
- **Depends on**: none

## T2 — Migration and Prisma schema
- **Files**: `apps/api/src/database/schema.prisma`, `apps/api/src/database/migrations/<ts>_user_locale/migration.sql`
  (`--create-only`, then SQL: `ADD COLUMN locale TEXT NOT NULL DEFAULT 'de'` and `CHECK (locale IN ('de','en'))`)
- **Tests**: `apps/api/test/user-locale.integration-spec.ts` (migration part) proving AC-9: existing rows `de`, insert with `'th'` fails with a CHECK violation, insert without locale gives `'de'`.
- **Depends on**: none

## T3 — Locale in the sign-up DTO
- **Files**: `apps/api/src/modules/account/dto/account.dto.ts`
- **Tests**: `apps/api/src/modules/account/__tests__/sign-up-dto.spec.ts` proving AC-4 and the edge case `" en"` (including `null`, `1`, `""`); `"de"`, `"en"` and absent are valid.
- **Depends on**: T1

## T4 — DE/EN templates with the name "GymBro"
- **Files**: `apps/api/src/common/locale/app-locale.ts` (`DEFAULT_LOCALE`, `toAppLocale`), `apps/api/src/modules/account/mail/templates.ts`
- **Tests**: `apps/api/src/modules/account/__tests__/templates.spec.ts` proving AC-3 (exact text, no "GymBros", code exactly once); a unit test of `toAppLocale`.
- **Depends on**: T1

## T5 — Store and read the locale (auth layer)
- **Files**: `apps/api/src/modules/auth/auth.repository.ts`, `apps/api/src/modules/auth/auth.service.ts`, `apps/api/src/database/seed/demo-seeder.ts`
- **Tests**: extend `apps/api/src/modules/auth/__tests__/auth.service.spec.ts` proving that a new account stores the locale (AC-1/AC-2), a replaced account takes the new locale (AC-8/FR-3) and an already-verified outcome carries the stored locale (AC-5). `KnownAccount.locale` is checked for AC-7.
- **Depends on**: T2, T4

## T6 — Route the locale through sign-up, resend and mails
- **Files**: `apps/api/src/modules/account/account.service.ts`, `apps/api/src/modules/account/verification.service.ts`
- **Tests**: `apps/api/src/modules/account/__tests__/account.service.spec.ts` (fakes) proving FR-4 and FR-5: request locale for the code mail, stored locale for resend and for the "already registered" mail, the request locale is ignored for existing accounts (AC-1, AC-5, AC-6, AC-7, AC-8).
- **Depends on**: T3, T5

## T7 — Integration: locale end to end, enumeration, logs
- **Files**: `apps/api/test/user-locale.integration-spec.ts` (with `CapturingMailer`)
- **Tests**: proves AC-1, AC-2, AC-4 (no user, no mail), AC-5 to AC-8 (stored value read from the DB), AC-10 (status, body and header set equal for new, replaced and already-registered email), AC-12 (logger spy: no email, code or locale), and the parallel sign-up edge case (no `500`). If the parallel case fails, fix `AuthService.registerUnverified` as described in plan.md.
- **Depends on**: T6

## T8 — Sender name "GymBro" in config and infra
- **Files**: `apps/api/src/config/environment.ts`, `apps/api/.env.example`, `infra/docker-compose.prod.yml`, `infra/.env.example`, `docs/architecture.md` (only if it still says "German only" for mails)
- **Tests**: `apps/api/src/config/__tests__/environment.spec.ts` proving the default `MAIL_FROM` (AC-11); a test `apps/api/src/config/__tests__/brand-name.spec.ts` that reads the four listed files and finds no "GymBros".
- **Depends on**: none

## T9 — Quality gate
- **Files**: none (commands only)
- **Tests**: `npm run lint`, `npm test`, `npm run build`, `npm run test:integration -w @gymbro/api` all exit 0; existing sign-up tests pass with `locale` absent (AC-13).
- **Depends on**: T7, T8
