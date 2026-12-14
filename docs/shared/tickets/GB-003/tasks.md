# Tasks: GB-003

Ordered, each independently testable. Every task ships with its tests. Paths and choices:
[plan.md](plan.md). Every export gets a one-line doc comment naming its source.

## T1 — Test setup, fixed lists and limits (FR-1, FR-2)
- **Files**: `packages/shared/package.json` (`test` script, `jest` block),
  `packages/shared/src/{index,problem,account,level-form,profile}.ts`
- **Tests**: `packages/shared/test/constants.test.js` proving AC-1 (exact values, list order,
  `API_VERSION_PREFIX` still `"/v1"`)
- **Depends on**: none
- If Jest cannot import `../dist/index.js`, escalate (spec A6). Do not change the module format.

## T2 — Error codes and problem details (FR-3, FR-4, FR-5)
- **Files**: `packages/shared/src/problem.ts`, `index.ts`
- **Tests**: `constants.test.js` proving AC-2 (equal sets, no duplicates, no `CODE_EXPIRED`);
  `packages/shared/src/__tests__/contract.typecheck.ts` proving AC-3 for error code `"BAD"`
- **Depends on**: T1

## T3 — Account and auth types (FR-6)
- **Files**: `packages/shared/src/account.ts`, `index.ts`
- **Tests**: `contract.typecheck.ts` proving AC-3 (`nextOnboardingStep: "photo"`, `TokenPair`
  without `refreshToken`), AC-4 (account request types), AC-5 (`MeResponse`, `TokenPair`,
  `AcceptedResponse`)
- **Depends on**: T1

## T4 — Feature types (FR-7)
- **Files**: `packages/shared/src/{gym-list,gym-membership,level-form,profile}.ts`, `index.ts`
- **Tests**: `contract.typecheck.ts` proving AC-3 (category `"swimming"`, level `"expert"`),
  AC-4 (`PutGymMembershipRequest`, `PutLevelRatingsRequest`, `UpdateDisplayNameRequest`), AC-5
  (`ProfileResponse`, `GymListResponse`, `LevelRatingsResponse`, `GymMembershipResponse`)
- **Depends on**: T2, T3

## T5 — Purity, dependencies and README (FR-8, FR-9)
- **Files**: `packages/shared/README.md` (heading "M1 contract", file layout, rule: every M1
  contract change goes through this package first)
- **Tests**: `packages/shared/test/purity.test.js` proving AC-7, AC-8 (`shared` declares no
  dependencies) and AC-9
- **Depends on**: T4

## T6 — Consumer imports and root check (AC-6)
- **Files**: `apps/api/src/common/__tests__/shared-contract.spec.ts`,
  `apps/mobile/test/shared-contract.test.ts` (each one import line with a type and a constant)
- **Tests**: from the root `npm run build:shared`, `npm run lint`, `npm test` exit 0 (AC-6);
  `git diff main -- '*package.json'` shows only the `test`/`jest` change in `shared` (AC-8).
  Record the output as evidence; the automatic validation runs only `shared`.
- **Depends on**: T4, T5
