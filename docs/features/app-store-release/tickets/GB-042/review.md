---
blocker: 0
note: 5
---

# Review: GB-042

> Written by the software-architect in the review phase. Basis: `git diff d065ee2..HEAD` (commit `0b09d95`).

## Verdict
No blockers: the change implements AC-1 to AC-21 as planned, with tests; AC-22 (lint and test exit
codes) was not run in this read-only review.

## Blockers
- none

## Notes
- `apps/mobile/app.json:40` (also `:14`, `:43`) — The icon, splash and logo images still show "GYMBROS"
  (known risk in `plan.md`; not fixable in this ticket). Store screenshots taken now would contradict the
  app name "GymBro" → Kübra supplies new logo files before the screenshots, as a small follow-up ticket.
- `packages/shared/src/contracts/account.ts:1` — Change outside the ticket's area (`touched_services:
  [mobile]`). On the base commit, `account.ts` and `constants/gym-catalog.ts` both exported
  `SUPPORTED_LOCALES` and `AppLocale` through `export *`, which makes the names ambiguous in the package
  entry. The fix (keep the constant in `gym-catalog.ts`, import the type) is correct → keep it and name it
  in the MR description.
- `apps/mobile/src/features/swipe/components/LikesGrid.tsx:22` and `CountLine.tsx:6` — The comments
  still name the "Geliked" tab → change to "Anfragen".
- `apps/mobile/src/features/swipe/components/LikesList.tsx:59` and `ReceivedLikesList.tsx:77` — The same
  footer button style and comment exist twice; a later padding change can easily miss one → define the
  style once next to `LikedTile` and use it in both lists.
- `docs/shared/knowledge/shared-ui-kit-pitfalls.md:14` — It still says the toast covers the tab bar and
  the first tab screen has to add the offset. The next screen ticket could add a second offset → in the
  knowledge phase, document `show(text, { aboveTabBar: true })`.

## Checked
- [x] Every acceptance criterion is implemented (AC-1 to AC-21 by reading code, texts and tests)
- [x] Architecture and layer boundaries respected (app only; cross-feature imports use public indexes;
  no new library, no API or data model change)
- [x] Error handling, input validation, no secrets in code (failed withdraw shows no success toast;
  names with braces render literally; the shared-sport line stays hidden while own data is missing)
- [x] Tests cover the change (feature ticket, tests named by AC)
- [ ] Lint rules (function length, complexity) hold — no violation seen while reading; lint and tests
  were not run here, so the tester has to provide that evidence (AC-22)

Not verified on a device: toast position above the tab bar, deck captions, stamp wrapping and the
requests grid footer on a narrow screen.
