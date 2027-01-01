# Tasks: GB-027

Ordered, each independently testable. Feature ticket: every task ships with its tests.
Each task leaves `npm run lint`, `npm test` and the integration suite green.

## T1 — Shared constants and Jest setup
- **Files**: `packages/shared/src/constants/gym-catalog.ts`, `packages/shared/src/constants/reports.ts`,
  `packages/shared/src/index.ts`, `packages/shared/jest.config.cjs` (+ `package.json` test script if
  `--experimental-vm-modules` is needed)
- **Tests**: `packages/shared/src/constants/__tests__/constants.spec.ts` proving AC-11 (every value,
  and `COUNTRY_TIME_ZONES` keys = `SUPPORTED_COUNTRIES`). `CURRENT_TERMS_VERSION` unchanged.
- **Depends on**: none

## T2 — Migration, Prisma schema, seeds and fixtures
- **Files**: `apps/api/src/database/migrations/<ts>_gym_catalog_country_status/migration.sql`
  (create with `npm run db:migrate:dev -w @gymbro/api -- --name gym_catalog_country_status --create-only`),
  `apps/api/src/database/schema.prisma`, `gym-list.repository.ts` (selects `city AS "locationLabel"`
  so the contract is still unchanged in this task), `seed/gyms.production.ts`, `seed/gym-seeder.ts`,
  `seed/demo-data.ts`, `seed/seed.ts`, the seven integration specs and `production-seed.spec.ts`
  listed in plan "Changes" (rename to `city`, add `countryCode`/`source`).
  Run `prisma migrate diff` and handle the partial-index finding (plan, risks).
- **Tests**: `apps/api/test/gym-catalog-constraints.integration-spec.ts` proving AC-3 to AC-10 and
  AC-14; `apps/api/test/gym-catalog-migration.integration-spec.ts` proving AC-1 and AC-2; existing
  `seed-gyms.integration-spec.ts` still idempotent (AC-13 part).
- **Depends on**: none (T1 is independent)

## T3 — `Gym` contract, mapper, repository and service
- **Files**: `packages/shared/src/contracts/gym.ts`, `apps/api/src/modules/gym-list/domain/gym-mapper.ts`,
  `gym-list.repository.ts` (`GymRow` with `city`, `countryCode`, `status`; `listAll` filtered to
  `status = 'active'`), `gym-list.service.ts`
- **Tests**: `apps/api/src/modules/gym-list/__tests__/gym-mapper.spec.ts` (unit, AC-12/AC-16 mapping,
  no `createdByUserId`); `apps/api/test/gym-membership-contract.integration-spec.ts` proving AC-12,
  AC-16 and the extended `GET /v1/gyms`; existing gym-list/membership specs updated with the new
  fields only (AC-13).
- **Depends on**: T1, T2

## T4 — Final gate
- **Files**: none (only fixes found by the commands)
- **Tests**: `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, `npm run build`
  and `npm run typecheck` (mobile unaffected) exit 0, proving AC-15. Record any Prisma finding in
  `docs/shared/knowledge/` and update `docs/features/app-store-release/tickets/GB-027/` notes.
- **Depends on**: T3
