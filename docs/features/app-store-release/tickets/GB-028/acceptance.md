---
verdict: accepted
---

# Acceptance: GB-028

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted: the DE and TH gym catalog is committed and loads without duplicating the nine clubs or overwriting operator changes, and the command evidence shows lint, unit and integration tests passing.

Basis: spec, story, plan, test report, run evidence, review and spot checks of files in this branch. No commands were run and no full git diff was read in this phase.

## Story fit

Story AC-39 (US-8) is met as far as this ticket covers it. Users do not see the imported gyms yet: `GET /v1/gyms` still lists the curated clubs only, until GB-029 delivers search. Story AC-40 (attribution, export) belongs to later tickets.

- AC-1: met — unnamed and disused, abandoned or former places are left out.
- AC-2: met — city fallback covered for all cases; the evidence shows no row without a city in the committed file.
- AC-3: met — names are only trimmed, Thai script is kept, too long names are dropped and counted.
- AC-4: met — query text for DE and TH is asserted.
- AC-5: met — one row per element, stable order, header counts match.
- AC-6: met — the extract refuses production without a request.
- AC-7: met — DE 8,826, TH 478, total 9,304, header and licence present. The TH minimum of 400 is Kübra's change of 2027-01-01.
- AC-8: met — the nine clubs stay once each, with unchanged id, flag and members; seven carry an OSM id.
- AC-9: met — no second row for a matched club.
- AC-10: met — hand-set Wellpass flag and status survive a re-seed.
- AC-11: met — the second run inserts and updates nothing.
- AC-12: met — OSM gyms are stored active, by country, without Wellpass flag or creator.
- AC-13: met — a curated club's Wellpass flag set by the operator stays.
- AC-14: met — no runtime call to a map service.
- AC-15: met — the log has counts only, no gym names.
- AC-16: met — old file and placeholder guard are gone; lint, `npm test` and integration tests exit 0.
- AC-17: met for the code (each club has an OSM id or `null`). The PR description does not exist yet, see open point 1.

Edge cases and quality targets: covered according to the test report; full seed 4 s (limit 60 s), no-op run 3 s (limit 30 s).

Scope: nothing out of scope that changes what users get. One addition: the `source = 'curated'` filter on the gym list, pulled forward from GB-029. It keeps today's picker unchanged after the import, so it is accepted; name it in the PR description.

## Documentation checked
- [x] README / onboarding updated (developer) — neither describes the gym seed, so no change needed. The seed and `osm:extract` are described in `infra/README.md`, with the gap in open point 2.
- [x] architecture.md updated if the structure changed (architect) — no structural change.
- [x] accessibility.md updated (tester) — not applicable, backend only (project override).
- [x] styleguide.md consistent with the change (ux-designer) — no UI change.

## Open points for the merge request (not grounds for rejection)

1. Copy the table "Curated match list" from `plan.md` into the PR description (AC-17).
2. Fix before the first deploy (developer): `infra/README.md`, step 0, still asks to create the snapshot and match the clubs, although both are committed. Following it overwrites the reviewed file with newer data.
3. Stale references to the deleted `gyms.production.ts` remain in `docs/shared/prototype/` (`README.md`, `go-live-steps.md`, `deploy-test-group.md`) and `docs/shared/knowledge/wellpass-studio-data.md`. The go-live step for the placeholder is obsolete.
4. Before any new OSM snapshot is loaded, set the id for "Glockenbach Female" if its OSM node is then included (review note 5).
5. Merge with GB-029: both add `apps/api/test/support/scratch-database.ts` (review note 3).
6. Not verified: the production Docker image was not built. The first deploy is the first check of that path.
