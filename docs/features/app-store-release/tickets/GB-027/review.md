---
blocker: 0   # must be fixed before the tester sees it
note: 4      # worth knowing, does not block
---

# Review: GB-027

> Written by the software-architect in the review phase.

## Verdict
Clean: every AC (AC-1 to AC-16) has a matching implementation and test, layers and the ADR are respected, no blockers. I read the diff only; dependencies are not installed in this worktree (`eslint: command not found`), so lint, unit and integration tests were not run here. The tester or Docker validation must produce that evidence (AC-15).

## Blockers
none

## Notes
- `apps/api/src/database/migrations/20261228090000_gym_catalog_country_status/migration.sql:17-18` — The migration drops `gyms_name_check` and `gyms_location_label_check`, which also removes the trim rule. A whitespace-only name or city is now accepted by the DB. This is correct for AC-6 (101 to 120 characters must pass) and the plan records it. → GB-029 must trim and reject blank input (`GYM_NAME_MAX`/`GYM_CITY_MAX`). Optionally add `CHECK (btrim(name) <> '')` later; not needed for this ticket.
- `apps/api/src/database/migrations/20261228090000_gym_catalog_country_status/migration.sql:46-47, 59-66` — The partial indexes `gyms_created_by_user_id_idx` and `gyms_pending_dedupe_key` exist only in SQL. `prisma migrate diff` was not run (`docs/shared/knowledge/prisma-sql-only-constraints.md` marks it unverified), so a later `migrate dev` may propose dropping them. → In Docker validation, run `prisma migrate diff --from-migrations … --to-schema … --shadow-database-url …`. Confirm the result and update the knowledge file. If drift shows up, the next ticket that touches the schema must hand-edit the generated migration.
- `apps/api/src/modules/gym-list/gym-list.repository.ts:27-34` — `listAll` adds `WHERE status = 'active'`, which the spec does not ask for. Today it changes nothing, and it keeps pending and hidden gyms out of `GET /v1/gyms` until GB-029. The plan documents it as a decision. → Keep it. The tester should not treat it as a deviation.
- `apps/api/test/gym-catalog-migration.integration-spec.ts:187` — AC-2 compares the membership response through `GymMembershipService.get` against the scratch DB. Deck and feed are covered only by the unchanged specs (AC-13), because they read only `gyms.name`. That is reasonable, but it is indirect. → The test report should name this explicitly and tie AC-2 to the passing deck and feed specs.

## Checked
- [x] Every acceptance criterion is implemented
- [x] Architecture and layer boundaries respected (Prisma and SQL only in the repository, mapper in `domain/`, `createdByUserId` never selected, no new package or endpoint)
- [x] Error handling, input validation, no secrets in code (the mapper throws on an unknown country, CHECKs guard the DB, the creator id never leaves the API)
- [x] Tests cover the change (constraints AC-3 to AC-10 and AC-14, migration AC-1 and AC-2, contract AC-12 and AC-16, mapper unit tests, shared constants AC-11)
- [ ] Lint rules (function length, complexity) hold — not run here (no installed dependencies); the code read looks within limits
