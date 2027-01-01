# Tasks: GB-034

Ordered, each independently testable. Every task ships with its tests. Paths are below
`apps/api/` unless noted. Details: `plan.md`.

## T1 — Foreign-key guard test
- **Files**: `test/support/user-foreign-keys.ts`
- **Tests**: `test/user-foreign-keys.integration-spec.ts` proving AC-12 (catalog, prints the
  constraint names) and AC-13 (synthetic rows: `SET NULL` allowed only for `reports.reporter_id`
  and `reports.reported_user_id`; absent table passes)
- **Depends on**: none

## T2 — Account deletion service and module
- **Files**: `src/modules/media/media-storage.ts`, `src/modules/media/media.service.ts`,
  `src/modules/account/account-deletion.{repository,service,module}.ts`
- **Tests**: `src/modules/account/__tests__/account-deletion.service.spec.ts` proving unknown user
  → `undefined` without file removal, and AC-10 (removal error is swallowed, one
  `media_cleanup_failed` line without path)
- **Depends on**: none

## T3 — Operator CLI on the shared service
- **Files**: `src/database/ops/run-delete-user.ts` (new), `src/database/ops/delete-user.ts`,
  delete `src/database/ops/user-deleter.ts`
- **Tests**: `test/ops-user-deletion.integration-spec.ts` (rewritten) proving AC-15: dry run,
  confirm, unknown email, literal output lines; `delete-user-args.spec.ts` unchanged
- **Depends on**: T2

## T4 — Password verification by user id
- **Files**: `src/modules/auth/auth.service.ts`, `src/modules/auth/auth.repository.ts`
- **Tests**: `src/modules/auth/__tests__/auth.service.spec.ts`: right → `true`, wrong, other case
  and trailing space → `false`, unknown id → `null` (AC-4)
- **Depends on**: none

## T5 — Endpoint `POST /v1/me/deletion`
- **Files**: `packages/shared/src/contracts/account.ts`,
  `src/modules/account/dto/delete-account.dto.ts`, `src/modules/account/self-deletion.service.ts`,
  `src/modules/account/me.controller.ts`, `src/modules/account/account.module.ts`,
  `src/common/http/correlation-id.decorator.ts`
- **Tests**: `src/modules/account/__tests__/delete-account-dto.spec.ts` (AC-5, exactly one error
  per case), `src/modules/account/__tests__/self-deletion.service.spec.ts` (AC-4, unknown user
  → `401`, lost race → `401`)
- **Depends on**: T2, T4

## T6 — Integration: deletion, data and sessions
- **Files**: `test/account-deletion.integration-spec.ts` (fixtures: two users with every kind of data)
- **Tests**: AC-1, AC-2, AC-3, AC-7, AC-8, AC-16, AC-17
- **Depends on**: T5

## T7 — Integration: errors, limits, faults and logs
- **Files**: `test/account-deletion.integration-spec.ts` (split into a second spec file with shared
  fixtures in `test/support/` if it gets hard to read)
- **Tests**: AC-4, AC-5, AC-6 (route enumeration), AC-9, AC-10, AC-11 (trigger), AC-14,
  performance bound
- **Depends on**: T6

## T8 — Command check
- **Files**: none
- **Tests**: AC-18: `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`,
  `npm run build`; no new dependency, table or environment variable
- **Depends on**: T1 to T7
