# Terms versioning and re-acceptance

> Knowledge entry for the `app-store-release` feature.

## Question

How do the terms version, the re-accept flag and the legacy sign-up version work, and what must be
done when the terms change again?

## Answer

- **Single source:** `CURRENT_TERMS_VERSION` in `packages/shared/src/contracts/common.ts` (now
  `"2027-01"`). API source must not contain the literal; a unit test in
  `account/__tests__/terms-rules.spec.ts` scans `apps/api/src` for it and fails on a hit.
- **Bumping the terms:** change these together:
  1. `CURRENT_TERMS_VERSION`;
  2. the version line and date in `infra/site/nutzungsbedingungen.html` and `infra/site/en/terms.html`;
  3. the literal in `infra/site-tests/legal.test.mjs` (AC-1), which also compares page and constant;
  4. the literal in `packages/shared/src/constants/__tests__/constants.spec.ts`. It was missed in the
     bump to `"2027-01"` and still expects `"2026-12-draft"` (seen in GB-040, not fixed there).
- **Effect of a bump:** every user whose `users.terms_version` is not
  exactly equal (older *or* newer, e.g. after a rollback) gets `termsAcceptanceRequired: true` from
  `GET /v1/me`. No migration: existing rows are never rewritten (AC-12).
- **No server-side block:** no guard or interceptor checks the version. The app shows the re-accept
  screen (GB-045). Old TestFlight builds without that screen keep working.
- **Legacy sign-up version:** `LEGACY_TERMS_VERSION = "2026-12-draft"` in
  `apps/api/src/modules/account/domain/terms-rules.ts` (API-internal, not in `packages/shared`).
  Sign-up accepts it and stores it as sent, so that user needs to re-accept right after verification.
  GB-052 removes it. When you remove it, also update the integration specs that still sign up with
  the literal `"2026-12-draft"`: `prototype-flow`, `swipe-filter-likes`, `profile-discipline`,
  `likes-received`, `level-assessments` (and the legacy cases in `terms-acceptance`).
- **Two different checks:**
  - `checkTermsVersion` (sign-up): current or legacy → ok; blank → `TERMS_NOT_ACCEPTED`; anything
    else → `TERMS_VERSION_OUTDATED`.
  - `checkAcceptedVersion` (`PUT /v1/me/terms-acceptance`): blank → `REQUIRED`; anything but the
    current version, including the legacy one → `TERMS_VERSION_OUTDATED`.
- **Idempotency without a transaction:** `AuthRepository.recordTermsAcceptance` runs one
  `updateMany` with `where: { id, termsVersion: { not: version } }`. If the row already holds the
  version, nothing matches: `terms_accepted_at` stays the first acceptance time, and parallel
  requests can't fail. `count === 1` tells the service whether to log `terms_accepted` (one event per
  real change, user id only).
- **Ownership:** `users` belongs to the `auth` module. The `account` module reads and writes the
  terms fields only through the exported `AuthService` (`getTermsVersion`,
  `recordTermsAcceptance`), so there is no Prisma code in `account`.
- **DTO:** `AcceptTermsDto` has only `@IsString({ message: "REQUIRED" })`. Blank and wrong values
  are domain rules. Extra decorators on the same field (e.g. `@MaxLength`) could report two errors
  for one missing field. An over-long string ends up as `TERMS_VERSION_OUTDATED` anyway.
- **Route protection:** the global `AccessTokenGuard` protects routes by default; only `@Public()`
  opts out. Since GB-034 a route-enumeration test checks this for every route in the OpenAPI
  document (AC-6 in `test/account-deletion-errors.integration-spec.ts`). A new `@Public()` route
  must be added to its `PUBLIC_ROUTES` list.

## Where it applies

- `packages/shared/src/contracts/common.ts`, `contracts/account.ts` (`MeResponse`,
  `AcceptTermsRequest`)
- `apps/api/src/modules/account/` (`domain/terms-rules.ts`, `terms.service.ts`, `me.controller.ts`,
  `dto/accept-terms.dto.ts`)
- `apps/api/src/modules/auth/` (`auth.repository.ts`, `auth.service.ts`)
- `infra/site/` terms pages and `infra/site-tests/legal.test.mjs` (GB-040)
- GB-045 (app screens), GB-052 (remove legacy version)

## Source

- GB-033 spec, plan, review and test report; `design.md` §3.7, §6.1, §6.2, §9, §19 B2

_Last confirmed: 2026-12-28 in GB-033 (from code and review; the tests weren't run in the test phase, so the Docker validate run is the evidence); bump steps 2027-01-01 in GB-040_
