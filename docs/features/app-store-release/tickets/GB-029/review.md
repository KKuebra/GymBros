---
blocker: 0
note: 5
---

# Review: GB-029

> Written by the software-architect in the review phase.

## Verdict
No blockers: the change follows the spec and the plan, stays inside the `gym-list` /
`gym-membership` layers and needs no migration; one reading of FR-14 should be confirmed at merge.

## Blockers
- none

## Notes
- `apps/api/src/modules/gym-list/gym-list.controller.ts:34` — FR-14 says "every request that passes
  authentication and validation of the JSON". The guard runs before the `ValidationPipe`, so a `400`
  with field errors also counts: five rejected attempts lock a user out of creating for 24 hours.
  The plan reads "validation of the JSON" as JSON parsing, and `api.md` documents the behaviour; the
  stricter reading (field errors do not count) is equally possible. → Confirm at MR review. If field
  errors must not count, this needs a follow-up in `common/rate-limit` (count after validation),
  because FR-18 forbids own limiter code here. In any case GB-047 must validate in the app first.
- `apps/api/src/modules/gym-list/without-query-data.ts:17` — the replacement error keeps only name
  and code. A production `500` on search or create is logged with the helper's stack, not the origin,
  and for raw queries the Prisma code does not say which database error occurred. → If this hampers
  debugging, also keep the original stack frames (frame lines only, never the message) or an
  allowlisted SQLSTATE.
- `apps/api/test/gym-search.integration-spec.ts:30` — `MutableClock`, `CapturingLogger` and
  `createUser` are copied between `gym-search`, `gym-create` (lines 25, 37, 81) and partly
  `gym-selection` (line 32); the first two also exist in older suites. → Move them to
  `apps/api/test/support/`, next to `scratch-database.ts`.
- `packages/shared/src/contracts/account.ts:2` — the diff also removes the second
  `SUPPORTED_LOCALES` / `AppLocale` definition from `constants/gym-catalog.ts` (and an unused import
  in `auth.service.spec.ts`). Neither is in the plan. Both definitions were exported through
  `index.ts` with `export *`, an ambiguous export, so the removal is a correct repair of the base.
  → No code change; mention it in the MR description.
- `docs/features/app-store-release/knowledge/gym-catalog-schema.md:34` — still tells GB-029 to map
  `23505` to a conflict. The implementation uses a per-creator advisory lock instead, so parallel
  requests both succeed (FR-13). → Update the entry in the knowledge phase.

## Checked
- [x] Every acceptance criterion is implemented (AC-1 to AC-26 by reading code and tests; AC-27 is a
  command check for the tester)
- [x] Architecture and layer boundaries respected (Prisma only in repositories, thin controllers,
  `gym-membership` uses the exported `GymListService`)
- [x] Error handling, input validation, no secrets in code (bound parameters, escaped wildcards,
  `created_by_user_id` never selected, no user text in the new error path)
- [x] Tests cover the change (feature ticket; unit and integration tests per AC)
- [ ] Lint rules (function length, complexity) hold — no issue seen by reading; `npm run lint` and
  the test suites were not run in this phase
