---
verdict: accepted   # accepted | rejected
---

# Acceptance: GB-035

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted: the API parts of blocking (story AC-18 to AC-21) behave as agreed, and the test report
shows command evidence with 1113 passed and 0 failed.

Basis: spec, story, plan, review, test report and the current files. The branch diff itself could
not be produced in this phase (no shell); the scope check relies on the review and on the module
and test files present.

## Story fit
- AC-1 to AC-3 (schema, cascades, migration on existing data): met.
- AC-4 to AC-6 (block ends the match and chat, both hidden from each other, no notification): met.
- AC-7 to AC-10 (repeat, invalid ids, unblock, mutual block): met.
- AC-11 to AC-15 (block list: order, paging, empty, limits, privacy, missing profile): met. For
  AC-13 the specified cases pass; see follow-up 1 for a crafted cursor outside them.
- AC-16 to AC-19 (authentication, rate limit, rollback, block plus earlier or later hide): met.
  AC-19 uses a hide row inserted by SQL; the real report flow comes with GB-036.
- AC-20 to AC-24, AC-29 (exclusions, hidden matches, unread count, swipe, `userId`): met.
- AC-25, AC-28 (regression, lint, tests): met by the command evidence in the test report. This
  also closes the open point of the static review.
- AC-26 (no personal data in logs): met.
- AC-27 (documentation): met.
- Listed edge cases: covered according to the test report.
- Out of scope: respected. No reports module or endpoint and no app screens were found. The
  changes outside the ticket named in the review (auth tests, terms fixtures, `SUPPORTED_LOCALES`)
  add no user-facing scope according to the review.

Users cannot block in the app yet: the dialog, confirmation and block list screen of story AC-18
to AC-20 belong to GB-049 and GB-050.

## Documentation checked
- [x] README / onboarding: no change needed (no new command, variable or setup step; onboarding
      already covers applying migrations)
- [x] architecture.md updated (modules, blocking, report and moderation rules, visibility, user ids)
- [x] accessibility.md: not applicable (backend only; project override)
- [x] styleguide.md: not applicable (no UI change)
- [x] shared/prototype/api.md updated (id rule, blocks endpoints, `userId`, changelog)

## Reasons for rejection
- None.

## Notes for the merge request (not blocking)
- Make sure `apps/api/test/blocks-acceptance.integration-spec.ts` is committed; it was untracked
  when the tester ran it and is part of the evidence.
- Name the out-of-scope changes in the MR description (review note 2, test note N6).
- Prettier reports files of this ticket (test note N5).

## Follow-ups (proposals)
1. Bug ticket: a crafted `cursor` answers `500` instead of `400 INVALID_VALUE` (test note N1).
   No data leaks and the app never sends such a value. The shared decoder is also used by chat
   paging (not probed).
2. GB-036: check that repeating an earlier like does not return the match card of a person who is
   now hidden by a report (test note N2, from code reading, not run).
