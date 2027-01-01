---
blocker: 0
note: 7
---

# Review: GB-041

> Written by the software-architect in the review phase. Second round, after the review fix (`ed6a93b`).

## Verdict
No blockers: the round 1 blocker (a full counter field dropped existing text on mid-text input) is fixed, and the
kit matches the spec and plan.

## Blockers
- None.

Resolved from round 1: `apps/mobile/src/shared/lib/code-points.ts` now has `limitInsertion`, which cuts the inserted
part and keeps the text around it; `TextField` calls it with the current value. Unit and component tests cover
typing and pasting in the middle, a replaced selection, repeated characters and emoji.

## Notes
- `apps/mobile/src/shared/ui/organisms/show-action-sheet.ts:48` — React Native's `Alert` shows at most three
  buttons on Android (documented behaviour; not checked in `node_modules`). With three or more items, some items
  or the cancel button are missing, although the AC-12 test sees all of them in the mock. Android is out of scope
  for the release. → Add a comment here and record it for the Android release, which needs chained alerts or an
  approved sheet component.
- `apps/mobile/src/shared/ui/molecules/ListRow.tsx:68` — `label` has `flex: 1` (basis 0), while `value` takes its
  content width. A long `value` (for example a full studio name) can squeeze the label to almost no width. The
  spec's edge case only covers a long label. → Add `maxWidth: "50%"` to `styles.value`.
- `apps/mobile/src/shared/ui/organisms/Toast.tsx:21` — `insets.bottom + 16` is measured from the screen edge, so
  on tab screens the toast covers the tab bar; styleguide §12.5 says "16 above the tab bar". The toast takes no
  touches. → The first screen ticket that shows a toast on a tab screen should add the tab bar height.
- `apps/mobile/src/shared/ui/organisms/ToastProvider.tsx:45` — The toast is a sibling of the app tree, so native
  modals sit above it (`presentation: "modal"` routes and `Modal`). A `show` called while one is open is not
  visible. → Screen tickets (GB-042 to GB-050) should close the modal before calling `show`.
- `docs/styleguide.md:531` — The styleguide says the toast disappears after 4 s; the spec (AC-15) and the code use
  3,000 ms. → The product owner should align §12.5 with the spec.
- `apps/mobile/src/shared/ui/molecules/ListRow.tsx:3` — Lines longer than 80 characters show that Prettier was not
  run (also `show-action-sheet.ts:31` and `:41`, `SearchField.tsx:73`). `npm run lint` does not check formatting,
  but `npm run format:check` would fail. → Run Prettier on the files of this ticket.
- `apps/mobile/src/features/swipe/__tests__/SwipeTutorial.test.tsx:28` — A 15 s per-test timeout was added to an
  unrelated feature test, apparently for a slow first render. Other heavy first renders can hit the same limit. →
  If it happens again, set `testTimeout` once in the mobile Jest config.

## Checked
- [x] Every acceptance criterion is implemented
- [x] Architecture and layer boundaries respected (`shared/ui` imports only `shared/theme` and `shared/lib`; no new
  dependency; no API or migration)
- [x] Error handling, input validation, no secrets in code
- [x] Tests cover the change (tests per component with AC ids)
- [x] Lint rules (function length, complexity) hold (by reading the code)

Lint, type check and tests were not run in this review. Accessibility was not assessed (project override
2026-12-14).
