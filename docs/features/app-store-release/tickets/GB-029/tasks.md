# Tasks: GB-029

Ordered, each independently testable. Every task ships with its tests. Details: `plan.md`.

## T1 — Repair the two stale tests on the base
- **Files**: `apps/api/test/terms-acceptance.integration-spec.ts` (gym insert: `city`,
  `countryCode: "DE"`, `source: "curated"` instead of `locationLabel`),
  `packages/shared/src/constants/__tests__/constants.spec.ts` (expect `2027-01`, rename the test)
- **Tests**: both suites pass (precondition for AC-27)
- **Depends on**: none

## T2 — Shared contract types and error codes
- **Files**: `packages/shared/src/contracts/gym.ts`,
  `packages/shared/src/constants/gym-catalog.ts`
- **Tests**: `packages/shared/src/constants/__tests__/constants.spec.ts` for `GYM_ERROR_CODES`
- **Depends on**: T1

## T3 — Gym search endpoint
- **Files**: `apps/api/src/modules/gym-list/`: `domain/gym-input.ts`, `domain/gym-search-query.ts`,
  `dto/gym-field.decorators.ts`, `dto/search-gyms.dto.ts`, `without-query-data.ts`,
  `gym-searches.controller.ts`, `gym-list.service.ts`, `gym-list.repository.ts`,
  `gym-list.module.ts`; `apps/api/test/support/scratch-database.ts`
- **Tests**:
  - `gym-list/__tests__/gym-input.spec.ts` (query rules, AC-5), `gym-search-query.spec.ts`
    (5 tokens, escaping), `without-query-data.spec.ts` (message removed, `DomainError` kept)
  - `apps/api/test/gym-search.integration-spec.ts`: AC-1 to AC-11, AC-13, empty table, and `401`
    for no, expired and malformed token. AC-11 forces the 500 by mocking `$queryRaw` with an error
    whose message contains the search text.
- **Depends on**: T2

## T4 — Create gym endpoint
- **Files**: `apps/api/src/modules/gym-list/`: `domain/gym-input.ts` (name, city, country),
  `dto/create-gym.dto.ts`, `gym-submission.service.ts`, `gym-submission.repository.ts`,
  `gym-list.controller.ts`, `gym-list.module.ts`
- **Tests**:
  - `gym-list/__tests__/gym-input.spec.ts` (AC-15, AC-16 codes),
    `gym-submission.service.spec.ts` (duplicate before limit, limit of 3)
  - `apps/api/test/gym-create.integration-spec.ts`: AC-14 to AC-22 and `401` cases. AC-20 uses
    `app.listen(0)` and `Promise.all`; add parallel *different* creates with 2 pending gyms
    (exactly one `201`, one `409`). AC-22 includes a forced 500 and a malformed JSON body.
- **Depends on**: T3

## T5 — Membership accepts the own pending gym
- **Files**: `apps/api/src/modules/gym-list/gym-list.repository.ts`, `gym-list.service.ts`,
  `apps/api/src/modules/gym-membership/gym-membership.service.ts`,
  `apps/api/test/gym-membership-contract.integration-spec.ts` (hidden-gym case: membership through
  Prisma instead of `PUT`)
- **Tests**: `apps/api/test/gym-selection.integration-spec.ts`: AC-23 to AC-25
- **Depends on**: T4

## T6 — Deprecated curated list and API docs
- **Files**: `apps/api/src/modules/gym-list/gym-list.repository.ts` (`source = 'curated'`),
  `gym-list.controller.ts` (deprecation marks), `docs/shared/prototype/api.md`
- **Tests**: AC-26 in `apps/api/test/gym-selection.integration-spec.ts` (own scratch database for
  this block)
- **Depends on**: T5

## T7 — Route protection and full check
- **Files**: `apps/api/test/route-protection.integration-spec.ts`
- **Tests**: AC-12 route enumeration with the public allowlist; then `npm run lint`, `npm test`,
  `npm run test:integration -w @gymbro/api` all exit 0 (AC-27)
- **Depends on**: T6
