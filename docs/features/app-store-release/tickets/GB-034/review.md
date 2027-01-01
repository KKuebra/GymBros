---
blocker: 0
note: 5
---

# Review: GB-034

> Written by the software-architect in the review phase.

## Verdict
Clean: no blockers. The change follows the plan, meets the requirements on reading, and every acceptance criterion with a runtime part has a test. The review was static; lint, unit and integration commands (AC-18) were not run here.

## Blockers
- None.

## Notes
- `apps/api/src/modules/account/account-deletion.repository.ts:45` — The interactive transaction runs with Prisma's default 5 s timeout, which includes the wait for the `FOR UPDATE` lock. An account with a very large chat history on a loaded server could hit it: `500`, nothing deleted, and every retry fails the same way. → Pass an explicit limit to `$transaction`, for example `{ timeout: 15_000 }`.
- `apps/api/src/modules/media/media.service.ts:35` — A photo upload running during the deletion can write its files after the folder was removed. The row insert then fails on the foreign key and the photo of a deleted member stays on disk without any log line. The plan accepts this. → If wanted later, wrap `repository.create` in `storePhoto` in a `try/catch` that calls `storage.remove(ownerId, id)` and rethrows.
- `apps/api/src/modules/account/account-deletion.service.ts:47` — For `ops:delete-user --confirm`, a failed file removal now prints "Deleted ..." and exits 0, where it exited non-zero before. The only signal is the `media_cleanup_failed` line. Documented in the plan. → The operator runbook (knowledge phase) should say to look for that line and remove `<MEDIA_ROOT>/<userId>` by hand.
- `apps/api/src/database/ops/delete-user.ts:23` — The CLI logger is `["error", "warn"]`, so operator deletions write no `account_deleted` event; only the stdout line records them. FR-5 is met for the endpoint. → If operator deletions need an audit trail, keep stdout in the ops log, or record it in the runbook.
- `packages/shared/src/constants/gym-catalog.ts:14` — The diff also contains fixes outside this ticket: the duplicate `SUPPORTED_LOCALES` / `AppLocale` export is removed, and `constants.spec.ts` (terms version) and `terms-acceptance.integration-spec.ts` (gym columns) are adapted to earlier merges. They are correct (`contracts/account.ts` keeps the export and all consumers import from `@gymbro/shared`), but `plan.md` does not list them. → Name them in the MR description.

## Checked
- [x] Every acceptance criterion is implemented
- [x] Architecture and layer boundaries respected (the one cross-module delete in `AccountDeletionRepository` is justified in the plan; no migration, package or environment variable added)
- [x] Error handling, input validation, no secrets in code
- [x] Tests cover the change (feature ticket, tests carry the AC ids)
- [x] Lint rules (function length, complexity) hold (by reading; `npm run lint` not run)
