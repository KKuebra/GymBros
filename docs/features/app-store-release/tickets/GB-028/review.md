---
blocker: 0
note: 5
---

# Review: GB-028

> Written by the software-architect in the review phase.

## Verdict
Clean: no blockers. The extract, transform and load follow the plan and the OSM import ADR.
Reviewed by reading `d065ee2..f257ea0`; lint and tests were not run in this phase. The committed
data file was checked with `jq`: DE 8,826, TH 478, total 9,304, no duplicate `(osmType, osmId)`,
and the eight matched or candidate Fitness First nodes are present.

## Blockers
None.

## Notes
- `infra/README.md:72` — Step 0 still says to create the snapshot and match the clubs, but both are
  committed. Following it before the first deploy overwrites the reviewed file with newer OSM data →
  reword to "`gyms.osm.json` and the club ids are committed; run `osm:extract` only to take a new
  snapshot on purpose".
- `docs/shared/prototype/README.md:181`, `docs/shared/prototype/go-live-steps.md:69` — Both still
  point to the deleted `gyms.production.ts`, and the go-live step still asks for the placeholder to be
  replaced → point to `gyms.curated.ts` and `osm/gyms.osm.json`, and remove the placeholder step.
- `apps/api/test/support/scratch-database.ts:1` — The GB-029 branch adds a file at the same path
  (and also touches `gym-list.repository.ts`, `gym-catalog-migration.integration-spec.ts`,
  `constants.spec.ts` and `auth.service.spec.ts`). The second branch to merge gets an add/add
  conflict, and keeping only one version can break the other suite's imports → when merging, keep
  one module that exports the helpers of both, then run the integration tests again.
- `apps/api/src/modules/gym-list/gym-list.repository.ts:34` — `source = 'curated'` is outside the
  GB-028 scope text (pulled forward from GB-029 FR-16, reason in `plan.md`, "Decisions"). It is
  covered by a test and needed so that `GET /v1/gyms` does not return the first 500 OSM names →
  keep it, and name it in the PR description.
- `apps/api/src/database/seed/gyms.curated.ts:42` — "Fitness First München Glockenbach Female" is
  `osm: null`, but `plan.md` records that OSM node 1517319975 is the same club. The node is not in
  the extract today. If a later snapshot includes it, it becomes a second row, and adding the id
  after that load makes the seed fail on the unique key → set the id on the curated entry before any
  new snapshot is loaded. This would also need the "every matched club is in the file" test
  (`osm-gyms-file.spec.ts:46`) to allow it, so do not change it in this ticket.

## For the PR description (AC-17)
Copy the table "Curated match list" from `plan.md`.

## Checked
- [x] Every acceptance criterion is implemented
- [x] Architecture and layer boundaries respected
- [x] Error handling, input validation, no secrets in code
- [x] Tests cover the change (bug: a failing test came first)
- [ ] Lint rules (function length, complexity) hold — not run in this phase (Docker validation)
