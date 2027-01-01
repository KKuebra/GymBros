# Account deletion

> Knowledge entry for the `app-store-release` feature.

## Question
How does account deletion work across the endpoint and the operator CLI, what must a new table or
caller do to stay compatible with it, and which gaps are known?

## Answer

**Calling it (GB-037 and later):**
- Import `AccountDeletionModule`, not `AccountModule`, and call
  `AccountDeletionService.deleteUser(userId, correlationId?)`. It needs only config, database and
  media, so an operator CLI does not load the whole app.
- The service does **not** authorise. The password check is in `SelfDeletionService` (endpoint only).
- `undefined` means "no such user", also when a parallel request deleted the account first. The
  endpoint maps it to `401`, the CLI to `UserNotFoundError`.

**Adding a table that references `users(id)` (GB-035 and later):**
- Use `ON DELETE CASCADE`. Otherwise `test/user-foreign-keys.integration-spec.ts` fails.
- Only `reports.reporter_id` and `reports.reported_user_id` may be `SET NULL`. The list is
  `SET_NULL_ALLOWED` in `test/support/user-foreign-keys.ts`; extending it is a privacy decision.
- The guard sees foreign keys only. A user id stored without one is not found.
- Add the table to `OWNED_ROWS` and the fixtures in `test/support/deletion-test-app.ts`, so its rows
  are really counted.

**Why the transaction looks like this:**
- Matches are deleted explicitly. The cascade from `users` removes only the user's own
  `match_members` row and would leave a match with one member.
- `SELECT … FOR UPDATE` on the user row makes a second parallel deletion wait and then find nothing
  (`204` + `401`). Without it, Prisma's `delete` could throw `P2025`, which becomes a `500`.
- Files go after the commit. A failure there does not undo or fail the deletion.

**Operating it:**
- `media_cleanup_failed userId=<id>` in the log means the account is gone but its photos are not.
  Remove `<MEDIA_ROOT>/<id>` by hand; no sweep exists. `ops:delete-user --confirm` still prints
  "Deleted …" and exits 0 in this case.
- If the process dies between commit and file removal, the folder stays **without** a log line.
- The CLI logs only errors and warnings, so it writes no `account_deleted` event. Its output line is
  the only record.

**Known gaps (not fixed in GB-034):**

| Situation | Effect |
|---|---|
| Photo upload in flight during the deletion (from review, not reproduced) | its file can stay on disk, without a log line |
| Another member swipes on the account while it is being deleted | that swipe can answer `500` (1 of 6 test rounds); the deletion itself succeeded |
| Another member's membership points at the deleted user's pending gym | deletion answers `500`; no API creates pending gyms yet, GB-029 FR-15 must keep them creator-only |
| Transaction longer than Prisma's default 5 s, lock wait included | `500`, nothing deleted; not seen in tests (200,000 messages took 248 ms locally) |

## Where it applies
- `apps/api/src/modules/account/` (`account-deletion.*`, `self-deletion.service.ts`)
- `apps/api/src/database/ops/delete-user.ts`, `run-delete-user.ts`
- GB-029 (pending gyms), GB-035 (safety tables), GB-037 (moderation), GB-044 (delete screen)

## Source
- GB-034 plan, review, test report and evidence; `design.md` §3.4
- Operator commands: [deploy-test-group.md](../../../shared/prototype/deploy-test-group.md#operator-scripts-t2-t10)

_Last confirmed: 2027-01-01 in GB-034_
