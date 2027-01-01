---
passed: 467
failed: 0
---

# Test report: GB-041

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
All acceptance criteria and listed edge cases pass in Jest (AC-3 under the reading in note 2, AC-12 at the level of
the `Alert.alert` call, see note 1); nothing was run on a device or simulator.

## Run evidence
Tested commit `ed6a93b` plus the three new test files below, local Node 25.8.2 (the project asks for Node 26; the
Docker validation was not run in this phase).

| Command | Result |
|---|---|
| `npm ci` | exit 0 (engine warnings for Node 25) |
| `npm run build:shared` | ok |
| `npm test -w @gymbro/mobile` before the new tests | 52 suites, 450 tests passed |
| `npm test -w @gymbro/mobile` with the new tests | 55 suites, 467 tests passed |
| `npm run lint -w @gymbro/mobile` (`eslint . && tsc --noEmit`) | no errors |
| `npm run format:check` | fails, 157 files repo-wide, including files of this ticket (note 5) |

Tests and lint were repeated on the final state of the test files, with the same result.

New test files (all in `apps/mobile/`):
- `src/shared/ui/__tests__/kit-acceptance.test.tsx` (AC-1, AC-4, AC-15, AC-19, AC-24, public exports)
- `src/providers/__tests__/AppProviders.toast.test.tsx` (toast through the real app providers and Expo Router)
- `test/ui-kit-source.test.ts` (AC-29: no text or colour literal in the changed `.tsx` files)

## Acceptance criteria
Test files are in `apps/mobile/src/shared/ui/__tests__/` unless a path is given. Test names start with the AC id.

| AC | Test | Result |
|---|---|---|
| AC-1 | `IconButton.test.tsx`; `kit-acceptance.test.tsx` (required prop, via `tsc`) | pass |
| AC-2 | `IconButton.test.tsx` | pass |
| AC-3 | `StatusPill.test.tsx` | pass (note 2) |
| AC-4 | `SearchField.test.tsx`; `kit-acceptance.test.tsx` (label above input) | pass |
| AC-5 | `SearchField.test.tsx` | pass (note 3) |
| AC-6 | `SearchField.test.tsx` | pass (`maxLength` is checked as a prop only) |
| AC-7 to AC-9 | `ListRow.test.tsx` | pass |
| AC-10, AC-11 | `show-action-sheet.test.ts` | pass |
| AC-12 | `show-action-sheet.test.ts` | pass (note 1) |
| AC-13, AC-14 | `confirm-action.test.ts` | pass |
| AC-15 | `Toast.test.tsx`; `kit-acceptance.test.tsx` (position, on top); `providers/__tests__/AppProviders.toast.test.tsx` | pass |
| AC-16 to AC-18 | `Toast.test.tsx` | pass |
| AC-19 | `RoundButton.test.tsx`; `kit-acceptance.test.tsx` (caption below icon) | pass |
| AC-20 | `RoundButton.test.tsx` and the existing suite | pass |
| AC-21 to AC-23 | `CheckboxField.test.tsx`, `checkbox-label.test.ts` | pass |
| AC-24 | `TextField.test.tsx`; `kit-acceptance.test.tsx` (height of four lines) | pass |
| AC-25, AC-26 | `TextField.test.tsx`, `shared/lib/__tests__/code-points.test.ts` | pass |
| AC-27 | `TextField.test.tsx` | pass |
| AC-28 | `Button.test.tsx` | pass |
| AC-29 | `test/ui-kit-source.test.ts`; lint and test runs; `apps/mobile/package.json` unchanged | pass |

## Coverage
- Function and edge cases: all five spec edge cases have tests (long label/caption, empty `items`, long toast
  text, double press, 500-character paste). Wrapping is proven only by the absence of `numberOfLines` and fixed
  heights; Jest computes no layout. Offline and permission cases do not apply (no API call).
- Regression: full mobile suite passes. API and `packages/shared` tests were not run; the ticket changes neither.
- Integration / E2E: `AppProviders.toast.test.tsx`. No Maestro flow, because no screen uses the kit yet.
- Accessibility (frontend): not tested and `docs/accessibility.md` not created (project override 2026-12-14).
- Basic security: no new input reaches an API, storage or log; no `console` or `fetch` call in the new code; link
  placeholders are looked up with `hasOwnProperty`. `npm ci` reports 32 vulnerabilities (21 moderate, 11 high) in
  the installed tree; this ticket adds no dependency. They were not analysed.

## Failures
None.

## Notes (not counted, no return to the developer)
1. **Android shows at most three `Alert` buttons** (`react-native/Libraries/Alert/Alert.js`, `buttons.slice(0, 3)`).
   `showActionSheet` with three items loses the cancel button (back and outside tap still cancel); with four or
   more items, the items from the fourth on cannot be selected. The AC-12 test mocks `Alert.alert` and cannot see
   this. Android is out of scope for the release. Must be solved before an Android release.
2. **AC-3:** without an `icon` prop, the tone also changes the default icon glyph (`time-outline`,
   `alert-circle-outline`, `checkmark-circle`), not only colour tokens. Layout and behaviour do not change.
3. **AC-5:** with `editable={false}` the clear button is hidden even if `value` is not empty. The spec does not
   cover this combination.
4. **Toast duration:** 3,000 ms as in AC-15; styleguide §12.5 says 4 s.
5. **Prettier:** `npm run format:check` lists, among others, `ListRow.tsx`, `SearchField.tsx`,
   `show-action-sheet.ts`, `checkbox-label.ts` and several tests of this ticket, including the tester's
   `kit-acceptance.test.tsx`. `npx prettier --write` is not permitted in this phase.
6. **From reading the code, not tested:** a long `ListRow` `value` can squeeze the label (`label` has `flex: 1`);
   `TextField` with `counterText` but without `value` (uncontrolled) always shows a count of 0; on tab screens the
   toast covers the tab bar.
7. `SwipeTutorial.test.tsx` got a 15 s timeout in this ticket although the feature is unrelated.

## Not checked (needs a device or simulator)
- Pressing an inline link in `CheckboxField` does not toggle the box (AC-22 is proven only in the test renderer).
- `SearchField` keeps the keyboard focus after clearing (AC-5; `focus()` is only observed as a call).
- Typing and pasting emoji at the 300 limit on the native input (AC-26).
- Native action sheet and alert, multiline height, toast position above the home indicator.
