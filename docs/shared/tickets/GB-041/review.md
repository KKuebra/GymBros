---
blocker: 1
note: 5
---

# Review: GB-041

> Written by the software-architect in the review phase.

## Verdict
The kit matches the spec and plan and keeps the layer boundaries, but a full counter field drops existing
text when the user types in the middle of it.

## Blockers
- `apps/mobile/src/shared/ui/molecules/TextField.tsx:121` — `truncateCodePoints(text, maxLength)` always cuts
  the **end** of the new value (AC-26: "the extra characters are not accepted"). Scenario: a report text has
  300 code points; the user puts the cursor in the middle and types "x". The "x" is accepted and the last
  character of the text is silently deleted. Pasting a sentence in the middle deletes a whole sentence at the
  end. The tests only append at the end, so they do not catch it. → Limit the inserted part, not the tail. Add
  a pure helper to `shared/lib/code-points.ts`, for example `limitInsertion(previous, next, max)`: return
  `next` if it fits; otherwise, on code point arrays, find the common prefix and the common suffix (not
  overlapping the prefix), keep only `max - prefix - suffix` (at least 0) of the inserted code points, and
  rejoin; if `previous` itself is longer than `max`, fall back to `truncateCodePoints`. Call it with
  `inputProps.value ?? ""` as `previous`. Write the failing tests first: insert in the middle at 300 leaves
  the value unchanged; a paste in the middle at 290 keeps the old tail and takes only 10 code points.

## Notes
- `apps/mobile/src/shared/ui/organisms/show-action-sheet.ts:48` — React Native's `Alert` shows at most three
  buttons on Android (documented behaviour; not checked in `node_modules` here). With three or more items,
  some items and the cancel button are missing, although the AC-12 test sees all of them in the mock. Android
  is out of scope for the release, so this does not block. → Record it for the Android release; a fix needs
  either a "more" step (chained alerts) or an approved sheet component. A comment at this line is enough now.
- `apps/mobile/src/shared/ui/organisms/Toast.tsx:21` — `insets.bottom + 16` is measured from the screen edge,
  so on tab screens the toast covers the tab bar; styleguide §12.5 says "16 above the tab bar". The toast does
  not take touches, so tabs stay usable. → The first screen ticket that shows a toast on a tab screen should
  add the tab bar height (for example an offset set by the tabs layout).
- `apps/mobile/src/shared/ui/organisms/ToastProvider.tsx:45` — The toast is a sibling of the app tree, so
  native modals sit above it (`deck-filter` with `presentation: "modal"`, `ProfileDetail` and `SelectField`
  with `Modal`). A `show` called while one is open is not visible. → Screen tickets (GB-042 to GB-050) should
  close the modal before calling `show`.
- `docs/styleguide.md:531` — The styleguide says the toast disappears after 4 s; the spec (AC-15) and the code
  use 3,000 ms. → The product owner should align §12.5 with the spec.
- `apps/mobile/src/features/swipe/__tests__/SwipeTutorial.test.tsx:28` — A per-test timeout of 15 s was added
  to an unrelated feature test to hide slowness under the parallel Docker run. Only the first test of the
  file has it, and other heavy first renders can hit the same limit. → If it happens again, set `testTimeout`
  once in the mobile Jest config instead of adding per-test values.

## Checked
- [ ] Every acceptance criterion is implemented (all but AC-26 for input in the middle of a full field)
- [x] Architecture and layer boundaries respected (`shared/ui` imports only `shared/theme` and `shared/lib`;
  no new dependency; no API or migration)
- [ ] Error handling, input validation, no secrets in code (no secrets; input limit see blocker)
- [ ] Tests cover the change (tests per component with AC ids; mid-text input is not covered)
- [x] Lint rules (function length, complexity) hold (by reading the code; lint and tests were not run in this
  review)

Accessibility was not assessed (project override 2026-12-14).
