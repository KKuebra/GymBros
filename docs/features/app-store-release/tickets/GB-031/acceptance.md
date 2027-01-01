---
verdict: accepted
---

# Acceptance: GB-031

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted: the post day and the feed's "today" now follow the country of the user's gym, and every
acceptance criterion is backed by a passing test or command in the test report.

Basis: spec, plan, tasks, review, test report (command evidence) and a text search of the current
code. The branch diff against its base could not be produced in this phase (no shell), so the scope
check relies on the plan's change list and implement notes and on the review.

## Story fit
Test names and results are those of the test report.

- AC-1: met. A Thai member's post at 01:30 Bangkok time counts for the new Thai day.
- AC-2: met. The same instant stays on the previous day for a German member.
- AC-3: met. Midnight boundaries in summer and winter time and in Thailand pass.
- AC-4: met. Lock, unlock and the end of the day follow Bangkok time.
- AC-5: met. For a German viewer the day ends at Berlin midnight, including the image.
- AC-6: met. Wellpass users and users without a membership get the Berlin day.
- AC-7: met. Feed and own posts carry the viewer's `timeZone`; the empty feed is shown at unit level.
- AC-8: met. Thai feeds never contain German or Wellpass posts, and the reverse.
- AC-9: met. The existing training-post integration spec is unchanged and passes, so German members
  see the same behaviour as before.
- AC-10: met. After a change to a Thai gym the request answers by Bangkok rules without an error.
- AC-11: met. The source guard passes; a search finds `Europe/Berlin` in no non-test training-post
  file.
- AC-12: met. `lint`, `npm test` and the API integration tests exit 0. The first `npm test` run
  failed on three mobile timeouts; run 3 exited 0.

Edge cases: covered as listed in the test report (local midnight, both Berlin DST nights of 2027,
existing day-lock rules, server clock only).

Out of scope: nothing found. The app still shows times in `Europe/Berlin` (GB-043), the 18+ check is
unchanged, and there is no migration, new endpoint or new variable. The plan records repairs of
merge fallout from the base branch (duplicate locale export, outdated terms version and test
fixtures, an unused import). They add no user-facing function.

## Documentation checked
- [x] README / onboarding: no update needed (no new command, variable or setup step)
- [x] architecture.md: no update needed (no structural change, plan "Decisions")
- [x] accessibility.md: not applicable (no UI change; project override)
- [x] styleguide.md: not affected (no UI change)

## Notes for the merge request (no reason for rejection)
- The test report covers commit `8ac570d` plus test additions that were uncommitted at that time in
  `apps/api/test/training-posts-time-zone.integration-spec.ts`. They must be part of the merge
  request.
- Until GB-043 is done, Thai users see post times in German time. GB-031 should not be released to
  Thai users without GB-043.
- Feed p95: the median of three rounds is about 1 % higher (limit 20 %); single rounds vary widely.
  The "at most one indexed query" requirement was not checked; the plan expects that Prisma may send
  a second primary-key select.
- The spec (FR-2) names `POST /v1/me/posts`; the existing route is `POST /v1/training-posts`.
- Three mobile tests timed out once (`TextField`, `SearchField`, `SwipeTutorial`). This is unrelated
  to this ticket; a bug ticket for the flaky tests is recommended.
