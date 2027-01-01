---
passed: 0
failed: 0
---

# Test report: GB-027

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
Nothing could be executed in this phase (no `node_modules`, `docker` and `psql` need approval that the headless test phase does not have), so `passed` and `failed` are both 0; the ACs were checked by reading only and count as **not verified by a run**. Docker validation must supply the run evidence (AC-15).

## Acceptance criteria
"Static" means: I derived the cases from the spec, then compared the migration SQL and the tests against them. It is not a pass.

| AC | Test (existing, not run) | Result |
|---|---|---|
| AC-1 | `gym-catalog-migration.integration-spec.ts::migrates the gyms as German, curated and active…`, `::keeps every membership…` | not run; static: migration backfills via temporary defaults, matches spec |
| AC-2 | `gym-catalog-migration.integration-spec.ts::returns the old gym fields unchanged…` (service level only; deck/feed indirect via unchanged specs, see note) | not run |
| AC-3 | `gym-catalog-constraints.integration-spec.ts` (country/status/source `it.each`, NOT NULL, default status) | not run; static: CHECK names match the migration |
| AC-4 | `…::Wellpass only in Germany` (insert TH, update to TH, DE ok) | not run |
| AC-5 | `…::OSM identity` (duplicate pair, NULL pairs, way/no id, id/no type, `area`) | not run |
| AC-6 | `…::name and city length` (empty, 121, 121 city, user without city; 120/120/osm without city; Thai/emoji) | not run |
| AC-7 | `…::allows two OSM gyms with the same name and city` | not run |
| AC-8 | `…::one pending gym per user, name, city and country` | not run |
| AC-9 | `…::deletes a user's pending gym and membership with the user` | not run |
| AC-10 | `…::refuses to delete a gym that still has members` | not run |
| AC-11 | `packages/shared/src/constants/__tests__/constants.spec.ts` | not run; static: constant values equal the spec |
| AC-12 | `gym-membership-contract.integration-spec.ts` (city/locationLabel, city null) | not run |
| AC-13 | existing gym-list, membership, deck and feed specs | not run |
| AC-14 | `…::gives a gym inserted without id a UUID version 7` | not run |
| AC-15 | `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api` | **not run** |
| AC-16 | `gym-membership-contract.integration-spec.ts::sends the hidden review gym as active…` | not run |

## Coverage
- Function and edge cases: the spec's edge cases (120 chars vs. bytes, Thai/emoji, migration applied once, 10 s limit) have a test each. "Old API container in the deploy gap" is out of scope by spec.
- Regression: **not run.** Whole suite (`npm test`, integration) unverified.
- Integration / E2E: not run (no database available here).
- Accessibility: not applicable (backend ticket; a11y is not a requirement in this project).
- Basic security: static only. `created_by_user_id` is not selected and not in the `Gym` type; the mapper throws on an unknown country; hidden maps to `active`. Not verified by a run: that no response contains `createdByUserId`/`hidden` (the contract spec is meant to cover it).

## Notes (do not count as failures)
- Static finding on the migration: constraint and index names it drops (`gyms_name_check`, `gyms_location_label_check`, `gyms_name_location_label_key`, `gym_memberships_gym_id_fkey`) exist in `20261214085619_prototype_schema`, so the `DROP` statements should succeed. This is a reading, not a run.
- Dropping `gyms_name_check` removes the trim rule: a whitespace-only name or city is now accepted by the database. GB-029 must trim and reject blank input. (Same as review note 1.)
- Prisma drift of the two SQL-only partial indexes is still unverified (review note 2): run `prisma migrate diff` in Docker validation and update `docs/shared/knowledge/prisma-sql-only-constraints.md`.
- AC-2 covers deck/feed only indirectly (see review note 4): those endpoints read only `gyms.name`, so equality rests on the unchanged deck and feed specs (AC-13) passing.
- No test was added or changed by me: the existing tests already map to every AC, and I could not run anything to check a new one.

## Failures
None observed. Because nothing was run, this is the absence of evidence, not evidence of absence. Product-owner acceptance may rely on Docker validation (project override).
