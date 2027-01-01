# Tasks: GB-028

Ordered, each independently testable. Every task ships with its tests. Paths below `apps/api/`.
Read `plan.md` first, especially the blocker: **no invented OSM data**.

## T1 — Dataset types, file reader, query builder

- **Files**: `src/database/seed/osm/osm-gym-dataset.ts`, `src/database/seed/osm/overpass-query.ts`
- **Tests**: `src/database/seed/__tests__/overpass-query.spec.ts` (AC-4), `osm-gym-dataset.spec.ts` (missing file, bad JSON, invalid row; message without content)
- **Depends on**: none

## T2 — Transform and serializer

- **Files**: `src/database/seed/osm/osm-transform.ts`
- **Tests**: `src/database/seed/__tests__/osm-transform.spec.ts` with invented fixtures (AC-1, AC-2 incl. city without level 8, AC-3, AC-5, marker/area association, serializer round-trip through the reader)
- **Depends on**: T1

## T3 — Extract script and npm scripts

- **Files**: `src/database/seed/osm/extract-osm-gyms.ts`, `package.json` (`osm:extract`, copy step in `build`), root `.prettierignore`
- **Tests**: `src/database/seed/__tests__/extract-osm-gyms.spec.ts` (AC-6: exit code 1, 0 fetch calls; `remark`, non-2xx, empty result → nothing written; one request per country)
- **Depends on**: T2

## T4 — Curated file replaces the production file

- **Files**: `src/database/seed/gyms.curated.ts` (all `osm: null` until T8), delete `gyms.production.ts`, remove `assertNoPlaceholder`/`PlaceholderGymError`, adapt `seed-gyms.ts`
- **Tests**: `__tests__/production-seed.spec.ts` (9 names, shape AC-17, unique ids; keeps the `refuseInProduction` cases), `test/gym-catalog-migration.integration-spec.ts` uses `CURATED_GYMS` (FR-12, FR-13)
- **Depends on**: none

## T5 — Seed loader

- **Files**: `src/database/seed/gym-seeder.ts`, `seed-gyms.ts`
- **Tests**: `test/support/scratch-database.ts` (extracted from the migration test), `test/seed-gyms.integration-spec.ts` with a 1,200-row fixture and fixture curated ids: AC-9, AC-10, AC-11 (`xmin` unchanged, counts 0), AC-12, AC-13, AC-14 (`fetch` spy), AC-15 (log spy), partial earlier run
- **Depends on**: T1, T4

## T6 — `GET /v1/gyms` lists curated gyms only

- **Files**: `src/modules/gym-list/gym-list.repository.ts`
- **Tests**: `test/gym-membership-contract.integration-spec.ts` (an active `osm` gym is not listed)
- **Depends on**: none

## T7 — Infra docs

- **Files**: `infra/docker-compose.prod.yml` (comment), `infra/README.md`
- **Tests**: none; `git grep -nE "gyms\.production|PLACEHOLDER_GYM|PlaceholderGym" apps infra` is empty (AC-16)
- **Depends on**: T4

## T8 — Extract, curated match, committed data (needs network and `npm ci`)

- **Files**: `src/database/seed/osm/gyms.osm.json` (generated only by `osm:extract`), `gyms.curated.ts` (matched ids), match table in `plan.md`
- **Tests**: `src/database/seed/__tests__/osm-gyms-file.spec.ts` (AC-7, curated ids exist in the file); integration with the committed file in a scratch database holding the 9 GB-027 gyms and memberships (AC-8, AC-11, under 60 s / 30 s)
- **Depends on**: T3, T5
- **If the extract cannot run**: write the tests, leave them failing, report it. Do not create the file by other means.

## T9 — Final check

- **Files**: none
- **Tests**: `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, `npm run build -w @gymbro/api` followed by `npm run db:seed:gyms -w @gymbro/api` from `dist` (AC-16)
- **Depends on**: T1 to T8
