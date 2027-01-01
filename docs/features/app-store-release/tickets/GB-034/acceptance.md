---
verdict: accepted   # accepted | rejected
---

# Acceptance: GB-034

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted: the API part of in-app account deletion does what was agreed, and the test report backs every acceptance criterion with command evidence (1054 tests passed, 0 failed, lint and integration exit 0).

Basis: spec, story AC-24 to AC-26, plan, review, test report and `evidence.md`. No command was run in this phase and the branch diff was not read (no shell access); the scope check relies on the plan, the review and the current file list.

## Story fit
Ticket criteria:

- AC-1: met. Rows and photo files of the member are gone, the partner keeps their data except the shared chat.
- AC-2: met. Old password and tokens no longer work; the member leaves matches, deck and feed (tester added a deck check that can actually fail).
- AC-3: met. The same email can sign up again and starts empty.
- AC-4: met. A wrong password deletes nothing and the session keeps working.
- AC-5: met. Invalid input is refused before any password check.
- AC-6: met. The route requires a valid token and cannot target another user.
- AC-7: met. A repeated request answers `401`.
- AC-8: met. A double submit deletes once (`204` and `401`).
- AC-9: met. Sixth attempt is limited; other members are unaffected.
- AC-10: met. A failed file removal is logged and the member still gets `204`.
- AC-11: met. A database error deletes nothing.
- AC-12: met. Every foreign key to `users(id)` is checked.
- AC-13: met. The planned exceptions for reports are accepted, nothing else.
- AC-14: met. No personal data in responses or logs.
- AC-15: met. The operator command keeps arguments and output; also run as a built CLI.
- AC-16: met. Sessions on other devices end at once.
- AC-17: met. The partner's data is unchanged.
- AC-18: met. Lint, unit and integration commands exit 0; no new dependency, migration or environment variable.

Story criteria:

- AC-24, AC-25: API part met. Screens, success message and network-error wording are GB-044.
- AC-26: not part of this ticket (GB-035, GB-037).

Scope: nothing out of scope was built (no screens, mails, undo, export, safety tables or sweep). The review names small fixes to earlier merges (duplicate locale export in `packages/shared`, two adapted tests). They change nothing for the user; name them in the MR description.

## Documentation checked
- [x] README / onboarding: no change needed (no new setup, variable or command; `ops:delete-user` keeps its usage)
- [x] architecture.md: no change needed (it already states hard deletion and that deletion ends all sessions)
- [x] accessibility.md: not applicable (no UI change, project override)
- [x] styleguide.md: not applicable (no UI change)

## Notes (not reasons for rejection)
Open for the knowledge phase:

- Operator runbook (`docs/shared/prototype/deploy-test-group.md`): after `ops:delete-user --confirm`, look for `media_cleanup_failed` and remove `<MEDIA_ROOT>/<userId>` by hand. The command now exits 0 in that case. Operator deletions also write no `account_deleted` log event.

Proposed follow-ups (not added to the backlog yet):

1. A photo upload running during the deletion can leave a photo of the deleted member on disk without any log line (review note, not tested). The plan accepts it, the spec does not. Recommendation: fix in a small bug ticket before the public launch, because deletion is promised to be complete.
2. Deletion fails with `500` if another member's membership points at the deleted member's pending gym (test note 2). Not reachable through the API today. Recommendation: keep GB-029 FR-15 (pending gyms only for their creator) as the guard and cover this case there.
3. Swiping on an account while it is being deleted can answer `500` to the other member (test note 1). No data is left over. Recommendation: low priority, bug ticket after launch.
4. The 5 s transaction timeout was not a problem with 200,000 messages (248 ms, local). No action.

Performance: 52 to 65 ms per deletion in four runs, well below the bound; not a p95 measurement.

## Reasons for rejection
- None.
