# Plan: GB-034

> Written by the software-architect in the plan phase, next to `tasks.md`.
> Basis: `spec.md`, `design.md` §3.1, §3.4, §6.2. All paths are below `apps/api/` unless noted.

## Approach

Move the erasure logic of `database/ops/user-deleter.ts` into the `account` module and give it two
callers: the new endpoint and the operator CLI. Password check and erasure stay separate, because
the CLI (and later moderation, GB-037) delete without a password.

```
MeController  POST /v1/me/deletion   (@UserRateLimit(5, 900), 204)
  └─ SelfDeletionService             password rule, 400 / 401
       ├─ AuthService.verifyUserPassword(userId, password)  → true | false | null
       └─ AccountDeletionService.deleteUser(userId, correlationId?)
ops/delete-user.ts → ops/run-delete-user.ts
  └─ AccountDeletionService          findUserIdByEmail, preview, deleteUser
       ├─ AccountDeletionRepository  one transaction (Prisma)
       └─ MediaService.removeAllOfUser(userId)     after commit, failure only logged
```

`AccountDeletionModule` (new, imports `MediaModule`, exports `AccountDeletionService`) is imported
by `AccountModule` and by the CLI module. The CLI therefore needs neither `AuthModule` nor the
rest of the app, and GB-037 can import the same module.

**Service contract**
- `findUserIdByEmail(email): Promise<string | undefined>`
- `preview(userId): Promise<DeletionSummary | undefined>` (`DeletionSummary` unchanged)
- `deleteUser(userId, correlationId?): Promise<DeletionSummary | undefined>`; `undefined` = no
  such user. `SelfDeletionService` maps it to `UnauthenticatedError`, the CLI to `UserNotFoundError`.

**Transaction** (interactive `prisma.$transaction`):
1. `SELECT id FROM users WHERE id = $1::uuid FOR UPDATE` (tagged `$queryRaw`). No row → return
   `undefined`. The lock makes the second of two parallel requests wait and then find nothing
   (FR-6: `204` + `401`, never a Prisma `P2025` → `500`). It also blocks a match being created for
   this user between steps 3 and 4, which would leave a match with one member.
2. Count photos, training posts, matches (summary).
3. `match.deleteMany({ members: { some: { userId } } })`.
4. `user.delete`; everything else goes by `ON DELETE CASCADE`.

**After the commit:** log `account_deleted userId=<id> correlationId=<id|->`, then remove
`<MEDIA_ROOT>/<userId>`. A removal error is caught and logged as
`media_cleanup_failed userId=<id>` without the error object (it contains paths).

**Validation** (`DeleteAccountDto implements DeleteAccountRequest`): one `ValidateBy` constraint
backed by one function that returns `REQUIRED` (missing, not a string, empty), `TOO_LONG`
(`[...value].length > 128`) or nothing. Stacked `@IsString() @IsNotEmpty() @MaxLength()` would
answer two or three errors for a missing or non-string value. No transform or trim.
`userId` in the body is refused by the global `forbidNonWhitelisted` pipe. The pipe runs before
the handler, so no hash is computed for invalid input.

**Correlation id:** new param decorator `@CorrelationId()` reads the `x-correlation-id` response
header set by `correlationIdMiddleware` and passes it down.

## Reused
- `UserDeleter` logic (summary counts, match delete, cascade, files last) and `delete-user-args.ts`.
- `verifyPassword` (`auth/domain/password-hasher.ts`), the same function as sign-in.
- `@UserRateLimit` (GB-051), see `docs/shared/knowledge/nestjs-throttler-rate-limits.md`.
- Access-token session check (ADR 2026-12-11): `401` for all sessions with no extra code (AC-16).
- `ValidationFailedError`, `UnauthenticatedError`, `ProblemDetailsFilter`.
- Test patterns: mutable `Clock` and capturing logger (`test/terms-acceptance.integration-spec.ts`),
  raw SQL with `pg` (`docs/shared/knowledge/database-constraint-and-migration-tests.md`).

## Changes
- `packages/shared/src/contracts/account.ts` — `DeleteAccountRequest { readonly password: string }`.
- `src/modules/media/media-storage.ts` — `removeOwner(ownerId)`: recursive, forced `rm` of the folder.
- `src/modules/media/media.service.ts` — `removeAllOfUser(ownerId)`; media keeps the disk layout.
- `src/modules/account/account-deletion.repository.ts` — new: lookup by email, counts, transaction.
- `src/modules/account/account-deletion.service.ts` — new: see contract; logging, file cleanup.
- `src/modules/account/account-deletion.module.ts` — new.
- `src/modules/account/self-deletion.service.ts` — new: password rule for the endpoint.
- `src/modules/account/dto/delete-account.dto.ts` — new.
- `src/modules/account/me.controller.ts` — `@Post("deletion") @HttpCode(204) @UserRateLimit(5, 900)`.
- `src/modules/account/account.module.ts` — import the deletion module, provide `SelfDeletionService`.
- `src/modules/auth/auth.service.ts`, `auth.repository.ts` — `verifyUserPassword`, `findPasswordHash`.
- `src/common/http/correlation-id.decorator.ts` — new.
- `src/database/ops/run-delete-user.ts` — new: `runDeleteUser(service, args)` returns the output
  line; holds `UserNotFoundError`. Testable, because `delete-user.ts` runs `main()` on import.
- `src/database/ops/delete-user.ts` — thin bootstrap; same arguments, output and exit codes.
- `src/database/ops/user-deleter.ts` — delete.
- No migration, package or environment variable (FR-10). `docs/architecture.md` unchanged.

## Test strategy
- Feature: tests with each task, AC id in every test name (see `tasks.md`).
- Unit (`src/**/__tests__`): DTO (AC-5), `SelfDeletionService` mapping, `AccountDeletionService`
  cleanup failure.
- `test/account-deletion.integration-spec.ts` (new): AC-1 to AC-11, AC-14, AC-16, AC-17 and the
  performance bound (one timed request, < 5 s; record the value in the test report). Temp
  `MEDIA_ROOT`, `app.listen(0)` for the parallel case, rows counted with raw SQL.
  - AC-5: every request counts against the limit; use a fresh user beyond five requests. "No hash"
    is proven by a spy on `AuthService.verifyUserPassword`.
  - AC-6: no route-enumeration test exists in this code base (GB-006 was never run). Add it here:
    take all operations from `SwaggerModule.createDocument`, call each without a token and assert
    that only the known `@Public()` routes answer something other than `401`.
  - AC-9: advance the injected clock by 15 minutes. The JWT expiry uses real time, so the access
    token stays valid.
  - AC-10: `jest.spyOn(MediaService.prototype or app.get(MediaService), "removeAllOfUser")` rejects.
  - AC-11: a temporary PostgreSQL trigger `BEFORE DELETE ON users` that raises for this user id,
    dropped in `finally`. The match delete has already run, so the test proves a real rollback.
- `test/user-foreign-keys.integration-spec.ts` (new) with pure helper
  `test/support/user-foreign-keys.ts`: AC-12 against `pg_constraint`; AC-13 with synthetic rows
  (`reports.*` does not exist before GB-035).
- `test/ops-user-deletion.integration-spec.ts`: rewritten against `runDeleteUser` (AC-15), with
  the output lines asserted literally. `delete-user-args.spec.ts` stays unchanged.
- AC-18: lint, unit and integration commands; no `package.json` dependency change.

## Decisions
- No new ADR: endpoint, shared service and cascade rule are fixed in `design.md` §3.4.
- `AccountDeletionRepository` deletes `users` and `matches`, which `auth` and `match-chat` own.
  Erasure must be one transaction; passing a transaction through two services would leak Prisma
  into the service layer. The old `UserDeleter` did the same. This is the only such exception.

## Risks / open questions
- **Upload during deletion:** a photo upload in flight can write a file after the folder was
  removed; its row insert then fails on the foreign key. The orphan file stays (no sweep, accepted
  with A2 and the "process dies" edge case).
- **Deadlock:** a message the user sends from a second device at the same moment can deadlock with
  the deletion; PostgreSQL aborts one of the two. If it is the deletion, the answer is `500`,
  nothing is deleted and a retry works. Rare, accepted.
- **CLI file failure:** today a failed file removal makes the CLI exit non-zero. With the shared
  method it prints the summary, logs `media_cleanup_failed` and exits 0; the operator removes the
  folder. Chosen to keep one behaviour (FR-7).
- **AC-12 count:** the schema has 13 tables (14 constraints) referencing `users` directly; the test
  asserts the named list of these, which satisfies "at least 12".
