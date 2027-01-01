# Plan: GB-033

> Written by the software-architect in the plan phase, next to `tasks.md`.

## Approach

Backend-only change inside the existing `account` module; no new table, column, package or env variable (FR-9).

- **Contract (`packages/shared`)**: `CURRENT_TERMS_VERSION = "2027-01"`; `MeResponse.termsAcceptanceRequired: boolean`; `AcceptTermsRequest { version: string }`.
- **Rules (pure, `account/domain/terms-rules.ts`)**: `LEGACY_TERMS_VERSION = "2026-12-draft"` (API-internal, GB-052 removes it); `isTermsAcceptanceRequired(stored)` (`stored !== CURRENT_TERMS_VERSION`); `checkAcceptedVersion(version)` for the PUT (blank → `REQUIRED`, anything but current → `TERMS_VERSION_OUTDATED`); `checkTermsVersion(version)` for sign-up (current or legacy accepted, blank → `TERMS_NOT_ACCEPTED`, else `TERMS_VERSION_OUTDATED`). `sign-up-rules.ts` imports `checkTermsVersion` from there (and re-exports it so the existing spec import stays valid).
- **Persistence**: `users` is owned by `AuthRepository`/`AuthService` ("the only service that touches users"). Add two small methods there; the account module reaches them through the exported `AuthService` (already used by `AccountService`). No Prisma in the account module.
  - `AuthRepository.findTermsVersion(userId)` → `string | null`.
  - `AuthRepository.recordTermsAcceptance(userId, version, now)`: one `updateMany({ where: { id: userId, termsVersion: { not: version } }, data: { termsVersion: version, termsAcceptedAt: now } })`, returns `count === 1`. One atomic statement: an already-current row matches nothing, so `terms_accepted_at` stays (FR-4), and parallel requests cannot fail (AC-11).
  - `AuthService.getTermsVersion(userId)` and `AuthService.recordTermsAcceptance(userId, version): Promise<boolean>` (uses `Clock`).
- **Service (`account/terms.service.ts`, new)**: `isAcceptanceRequired(userId)`; `accept(userId, version)`: `checkAcceptedVersion` → `ValidationFailedError([{ field: "version", code }])`, then `recordTermsAcceptance`; logs `Logger.log` event `terms_accepted` with the user id only when the row actually changed (FR-8).
- **Controller**: `MeController` gets `@Put("terms-acceptance") @HttpCode(204)` with `AcceptTermsDto`. `OnboardingService.getMe` adds `termsAcceptanceRequired` via `TermsService`. Auth comes from the global guard (default protected); no `@Public()`.
- **DTO**: `AcceptTermsDto { @IsString({ message: "REQUIRED" }) version }`. No `MaxLength`: on a missing field it would add a second error; an over-long string correctly ends as `TERMS_VERSION_OUTDATED` in the domain rule. Unknown fields → global whitelist → `UNKNOWN_FIELD`; blank/whitespace handled in the domain rule.
- **No server-side block** (FR-7): no guard or interceptor is touched.
- **Existing data**: no migration (AC-12). Users on `2026-12-draft` become `termsAcceptanceRequired: true`.

## Reused

- `Clock`, `ValidationFailedError`/`FieldError`, global `AccessTokenGuard`, global ValidationPipe (`UNKNOWN_FIELD`), `@CurrentUser()`.
- `AuthService`/`AuthRepository` as owner of `users`; helper pattern of `test/prototype-flow.integration-spec.ts` (sign-up + verify via HTTP, `CapturingMailer`).
- Demo seeder and the `demo-like-back`, `training-posts`, `wellpass-visibility` integration specs already use the constant, so they follow the bump (FR-1).

## Changes

- `packages/shared/src/contracts/common.ts` — constant `"2027-01"`, comment updated.
- `packages/shared/src/contracts/account.ts` — `MeResponse.termsAcceptanceRequired`, `AcceptTermsRequest`.
- `apps/api/src/modules/account/domain/terms-rules.ts` — new (see above).
- `apps/api/src/modules/account/domain/sign-up-rules.ts` — use/re-export `checkTermsVersion`; drop the `CURRENT_TERMS_VERSION` import.
- `apps/api/src/modules/auth/auth.repository.ts`, `auth.service.ts` — the methods above.
- `apps/api/src/modules/account/terms.service.ts` — new.
- `apps/api/src/modules/account/dto/accept-terms.dto.ts` — new.
- `apps/api/src/modules/account/me.controller.ts`, `onboarding.service.ts`, `account.module.ts` — wiring.
- Tests: `account/__tests__/terms-rules.spec.ts` (new), `sign-up-rules.spec.ts` (updated), `account/__tests__/terms.service.spec.ts` (new), `auth/__tests__/auth.service.spec.ts` (extended), `apps/api/test/terms-acceptance.integration-spec.ts` (new). The constant unit test lives in the API's `terms-rules.spec.ts` unless `packages/shared` already has a test setup (no new tooling there).
- Existing integration specs that sign up with the literal `"2026-12-draft"` stay valid (legacy accepted) and are not changed.
- `apps/mobile`: `model/terms.ts` re-exports the constant, so sign-up sends `2027-01` automatically. `MeResponse` gains a field; fix any mobile fixture typed as `MeResponse` only if type-check fails.
- Docs: no `architecture.md` change (no structure change).

## Test strategy

- **Unit (Jest)**: `terms-rules.spec.ts` (required, outdated, legacy, blank, equal/older/newer stored version), `sign-up-rules.spec.ts`, constant equals `"2027-01"`, AC-10 source scan (no `"2027-01"` literal in non-test `apps/api/src`), `terms.service.spec.ts` with a fake `AuthService` (errors write nothing; log only on change), `auth.service.spec.ts` (writes version and time when different, no write when equal).
- **Integration (supertest, real PostgreSQL, `Clock` override, logger spy)**: AC-1…AC-9, AC-11 (`Promise.all` of two PUTs), AC-12, AC-13. A legacy user is created by sign-up with `2026-12-draft` (also AC-8). AC-9: one GET per area (profile, gym membership, deck, feed, matches) with a legacy user; status equals that of an up-to-date user, never `403`. AC-12: the unchanged-row assertion plus a search of `src/database/migrations` for any statement touching `terms_version`.
- **Commands (AC-14)**: `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, `npm run build`.

## Decisions

none. Small change within existing layering; "re-accept gate in the app only" is already in `design.md` §9.

## Risks / open questions

- **No route-enumeration test exists in the repo**, although AC-7 mentions one. Decision: the new integration spec asserts `401 UNAUTHENTICATED` for the new route with no, expired and malformed token. The guard is global and default-protected, so a new route is protected without extra code. No new enumeration tooling.
- **Strict PUT**: a client with a stale version gets `400 TERMS_VERSION_OUTDATED`. The app (GB-045) sends its shipped constant, so this only hits mismatched builds. Accepted by the spec.
- **Sign-up with `2026-12-draft`** is stored as sent; the user gets `termsAcceptanceRequired: true` right after verification. Intended until GB-052.
- **Logging**: `terms_accepted` is logged only when the row changed, so an idempotent repeat leaves one event (clean audit trail). AC-13 still holds.
- **DTO error duplication**: keep the DTO to `@IsString`; adding more decorators on `version` can emit two errors for one field.
