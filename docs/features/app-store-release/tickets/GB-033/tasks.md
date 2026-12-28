# Tasks: GB-033

Ordered, each independently testable. Feature ticket: every task ships with its tests.

## T1 — Shared contract and constant
- **Files**: `packages/shared/src/contracts/common.ts`, `packages/shared/src/contracts/account.ts`; mobile fixtures typed as `MeResponse` only if type-check fails.
- **Tests**: unit test that `CURRENT_TERMS_VERSION === "2027-01"` (AC-10, FR-1); `npm run build` green.
- **Depends on**: none

## T2 — Terms rules (pure domain)
- **Files**: `apps/api/src/modules/account/domain/terms-rules.ts` (new), `domain/sign-up-rules.ts`.
- **Tests**: `__tests__/terms-rules.spec.ts` and updated `__tests__/sign-up-rules.spec.ts`: current and legacy accepted at sign-up; `abc`/`2027-02` → `TERMS_VERSION_OUTDATED`; blank → `TERMS_NOT_ACCEPTED`; PUT rule: blank → `REQUIRED`, legacy/newer/other → `TERMS_VERSION_OUTDATED`; `isTermsAcceptanceRequired` for older, newer, equal (AC-5, AC-6, AC-8, edge cases). AC-10 source scan: no `"2027-01"` literal in non-test `apps/api/src`.
- **Depends on**: T1

## T3 — Persistence in the auth module
- **Files**: `apps/api/src/modules/auth/auth.repository.ts`, `auth.service.ts` (`getTermsVersion`, `recordTermsAcceptance` via conditional `updateMany`, returns whether it changed).
- **Tests**: extend `auth/__tests__/auth.service.spec.ts` (fake repository, fixed clock): writes version and time when different; no write when equal (AC-4).
- **Depends on**: T1

## T4 — TermsService, DTO, endpoint, `GET /v1/me`
- **Files**: `account/terms.service.ts` (new), `account/dto/accept-terms.dto.ts` (new), `account/me.controller.ts` (`PUT terms-acceptance`, `204`), `account/onboarding.service.ts` (`termsAcceptanceRequired`), `account/account.module.ts`.
- **Tests**: `account/__tests__/terms.service.spec.ts`: validation errors write nothing; success writes once and logs `terms_accepted` with the user id only; a repeat does not log (AC-3 to AC-6, AC-13).
- **Depends on**: T2, T3

## T5 — Integration tests
- **Files**: `apps/api/test/terms-acceptance.integration-spec.ts` (new).
- **Tests**: AC-1, AC-2, AC-3, AC-4 (clock override), AC-5, AC-6, AC-7 (401 for no, expired, malformed token; user A never changes user B), AC-8 (sign-up with `2027-01`, `2026-12-draft`, `abc`, `2027-02`, `""`), AC-9 (legacy user, no `403` on profile, membership, deck, feed, matches), AC-11 (two parallel PUTs → `204`, no `500`), AC-12 (row unchanged; no migration touches `users.terms_version`), AC-13 (logger spy: no body or email in logs, one `terms_accepted`).
- **Depends on**: T4

## T6 — Final checks
- **Files**: none (fix findings only).
- **Tests**: `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, `npm run build` all exit 0 (AC-14); existing integration specs that sign up with `2026-12-draft` pass unchanged.
- **Depends on**: T5
