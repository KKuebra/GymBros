---
verdict: accepted   # accepted | rejected
---

# Acceptance: GB-027

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted: the review (no blockers) found every AC implemented and tested, and nothing outside the spec was built. The test report has no run evidence. Under the project override this is a note, not a rejection, provided Docker validation passes.

## Story fit
Evidence is static (review and test-report reading), not a run.

- AC-1 (existing data migrated): met in the migration and test. Not run.
- AC-2 (old fields unchanged): met at service level. Deck and feed are covered by the unchanged specs (AC-13). Not run.
- AC-3 to AC-10 (CHECKs, Wellpass only in DE, OSM identity, lengths, dedupe, cascade on user delete, no silent gym delete): each has an integration test mapped to it. Not run.
- AC-11 (shared constants): unit test, values equal the spec.
- AC-12 and AC-16 (`Gym` contract): `city`, `countryCode`, `status` and `locationLabel` are returned. `hidden` is sent as `active`. `createdByUserId` is never selected.
- AC-13 and AC-14 (existing tests, uuidv7): mapped to tests. Not run.
- AC-15 (lint, test, integration all exit 0): **no evidence yet**. Docker validation has to supply it.

Scope: no new package, endpoint or env variable. The extra `status = 'active'` filter in `listAll` is a documented decision, and the review says to keep it.

## Documentation checked
- [x] README / onboarding: no change needed for a schema and contract ticket (developer). The knowledge file `prisma-sql-only-constraints.md` exists.
- [x] architecture.md: references the new gym fields (architect). The ADR for country and time zone exists.
- [x] accessibility.md: not applicable (project override).
- [x] styleguide.md: not applicable (no UI change).

## Notes (do not block)
- Docker validation must run `npm run lint`, `npm test` and `npm run test:integration -w @gymbro/api`. If any of them fails, the ticket goes back.
- Run `prisma migrate diff` for the two SQL-only partial indexes, then update `docs/shared/knowledge/prisma-sql-only-constraints.md`.
- GB-029 must trim and reject blank names and cities, because the DB no longer does.

## Reasons for rejection
None.
