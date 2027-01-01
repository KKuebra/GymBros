# Tasks: GB-035

Ordered, each independently testable. Every task ships with its tests; AC ids go into test names.
Paths are relative to `apps/api/` unless they start with `packages/` or `docs/`.
Details: [plan.md](plan.md).

## T1 — Safety tables and migration
- **Files**: `src/database/schema.prisma`, `src/database/migrations/<ts>_safety/migration.sql`
- **Tests**: `test/safety-constraints.integration-spec.ts` (AC-1, AC-2),
  `test/safety-migration.integration-spec.ts` (AC-3, scratch database)
- **Depends on**: none

## T2 — `safety` module: exclusions and block records
- **Files**: `src/modules/safety/*`
- **Tests**: `src/modules/safety/__tests__/exclusions.service.spec.ts` (A1, A2),
  `test/exclusions.integration-spec.ts` (`forViewer` parts of AC-20, AC-21)
- **Depends on**: T1

## T3 — Visibility and match-chat apply exclusions
- **Files**: `src/modules/visibility/*`, `src/modules/match-chat/{match-chat.module,match.service,match.repository}.ts`
- **Tests**: `test/exclusions.integration-spec.ts` (AC-20 visibility and deck, AC-22, AC-29, deck p95)
- **Depends on**: T2

## T4 — `userId` on match partner and feed author
- **Files**: `packages/shared/src/contracts/{match-chat,training-posts}.ts`,
  `src/modules/match-chat/match.service.ts`, `src/modules/training-posts/feed.service.ts`
- **Tests**: `test/exclusions.integration-spec.ts` (AC-24: exact key sets, no email)
- **Depends on**: none

## T5 — Transaction handle and pair cleanup
- **Files**: `src/database/transaction.ts`, `src/database/database.module.ts`,
  `src/modules/match-chat/{match.service,match.repository}.ts`,
  `src/modules/swipe/{swipe.service,swipe.repository}.ts`
- **Tests**: `test/blocks.integration-spec.ts`: both exports delete only the pair's rows and roll
  back with the surrounding transaction; existing `likes.service.spec.ts` stays green
- **Depends on**: T3

## T6 — Blocks API
- **Files**: `packages/shared/src/contracts/blocks.ts`, `packages/shared/src/index.ts`,
  `src/modules/blocks/*`, `src/modules/profile/profile.service.ts`, `src/app.module.ts`
- **Tests**: `src/modules/blocks/__tests__/blocks.service.spec.ts`,
  `test/blocks.integration-spec.ts` (AC-4 to AC-19, AC-23, AC-26, parallel mutual block)
- **Depends on**: T2, T5

## T7 — Route enumeration
- **Files**: `test/route-protection.integration-spec.ts`
- **Tests**: the spec itself (AC-16: every non-public route answers 401, block routes listed)
- **Depends on**: T6

## T8 — Docs and regression
- **Files**: `docs/shared/prototype/api.md` (id rule: "ids of people the viewer may currently see
  are returned where an action needs them", blocks endpoints, `userId` in shapes, changelog);
  check `docs/architecture.md` against the code
- **Tests**: `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`
  (AC-25, AC-27, AC-28)
- **Depends on**: T1 to T7
