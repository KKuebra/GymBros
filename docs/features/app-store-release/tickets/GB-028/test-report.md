---
passed: 1049
failed: 0
---

# Test report: GB-028

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
All acceptance criteria and spec edge cases hold: 831 unit tests and 218 API integration tests pass,
lint passes, and the built seed loads the committed file idempotently (see [evidence.md](evidence.md)).

## Acceptance criteria

Unit specs are in `apps/api/src/database/seed/__tests__/`, integration specs in `apps/api/test/`.

| AC | Test | Result |
|---|---|---|
| AC-1 | `osm-transform.spec.ts::keeps only named elements without a lifecycle prefix` | pass |
| AC-2 | `osm-transform.spec.ts::buildOsmGymDataset: city (AC-2)` (all cases) | pass |
| AC-3 | `osm-transform.spec.ts::trims the name and changes nothing else`, `drops and counts a name with 121 characters, but keeps 120` | pass |
| AC-4 | `overpass-query.spec.ts::asks for the three gym selectors in DE/TH` | pass |
| AC-5 | `osm-transform.spec.ts::has one row per element, sorted by country, type and id`, `describes source, licence, time and counts of unique elements` | pass |
| AC-6 | `extract-osm-gyms.spec.ts::exits with 1 in production without any request`; command check on the built script | pass |
| AC-7 | `osm-gyms-file.spec.ts` (all cases; row shape is validated by the reader) | pass |
| AC-8 | `seed-gyms.integration-spec.ts::keeps one row per club with id, flag and members, and sets the OSM id`, `loads the committed file next to the migrated clubs in time` | pass |
| AC-9 | `seed-gyms.integration-spec.ts::adds no second row for a curated club's OSM element`, committed-file case | pass |
| AC-10 | `seed-gyms.integration-spec.ts::never resets a flag or status changed by hand` | pass |
| AC-11 | `seed-gyms.integration-spec.ts::writes nothing in a second run`, committed-file case; command check | pass |
| AC-12 | `seed-gyms.integration-spec.ts::stores OSM gyms active, by country, without flag or creator` | pass |
| AC-13 | `seed-gyms.integration-spec.ts::never resets a flag or status changed by hand` | pass |
| AC-14 | `seed-gyms.integration-spec.ts::makes no HTTP request`; `git grep` for Overpass, Nominatim and Google in API and shared sources finds only the extract tool | pass |
| AC-15 | `seed-gyms.integration-spec.ts::logs one line with the three counts and no gym name` | pass |
| AC-16 | Command check: files and identifiers gone from `apps`, `infra`, `packages`; lint, `npm test` and integration tests exit 0 | pass |
| AC-17 | `production-seed.spec.ts::have an OSM reference or null`, `do not share an OSM element` (shape only; see note 1) | pass |

## Coverage
- Function and edge cases: every row of the spec's edge-case table is covered. Added in this phase:
  - `fails instead of skipping a row that violates a CHECK`
  - `keeps a same-named OSM gym next to a club without OSM id`
  - the committed-file case now also asserts `osm_type`/`osm_id` of all nine clubs (AC-8)
  - command checks for a missing and an invalid data file (non-zero exit, no content in the output)
- Performance: full seed 4 s (limit 60 s), no-op run 3 s (limit 30 s).
- Regression: full `npm test` (api, mobile, shared) and all API integration tests pass.
- Integration / E2E: `migrate`-like run from `dist` on an empty migrated database, twice. No user
  flow or UI changes, so no Playwright or Maestro test.
- Accessibility (frontend): not applicable (backend only; project override).
- Basic security: production guard of the extract verified on the built script; file errors quote no
  content; the seed logs counts only; the data file has no e-mail addresses or phone numbers in
  names; no runtime HTTP call to map services. No endpoint was added, so no new authorisation case;
  `GET /v1/gyms` lists curated gyms only (`gym-membership-contract.integration-spec.ts`).

## Failures
None.

## Notes (not counted)
1. AC-17: the PR description does not exist yet. Copy the table "Curated match list" from `plan.md`
   into it. Seven clubs have an OSM id (each found in the data file as a Fitness First entry in
   München), two are `null`.
2. `infra/README.md` step 0 still says to create the snapshot before the first deploy. Following it
   overwrites the reviewed file with newer OSM data (review note 1).
3. References to the deleted `gyms.production.ts` remain in `docs/shared/prototype/README.md`,
   `go-live-steps.md`, `deploy-test-group.md` and `docs/shared/knowledge/wellpass-studio-data.md`.
4. "Glockenbach Female" is `osm: null`. If a later snapshot contains its OSM node, set the id before
   that file is loaded, otherwise a second row appears (review note 5).

## Not verified
- The production Docker image (`apps/api/Dockerfile`) was not built. The same build script ran in the
  validation container and copied the data file into `dist`.
- No live Overpass request: the extract is covered with a fake `fetch`, and the committed file is its
  result.
