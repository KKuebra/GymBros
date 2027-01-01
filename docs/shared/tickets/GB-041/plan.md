# Plan: GB-041

> Written by the software-architect in the plan phase, next to `tasks.md`. Mobile only, no API, no new dependency.

## Approach
Add the missing building blocks to `apps/mobile/src/shared/ui/` in the existing atoms / molecules /
organisms layout, and extend three existing components with optional props, so current callers and tests
stay unchanged. All values come from `shared/theme` tokens. User-visible texts are props. No screen is touched.

- **Atoms / molecules** are plain presentational components (`Pressable`, `Text`, `TextInput`, Ionicons).
- **ActionSheet and ConfirmDialog are imperative functions**, not components: `showActionSheet(opts)` and
  `confirmAction(opts): Promise<boolean>`. They wrap `ActionSheetIOS` / `Alert` (design decision: native, no
  custom sheet). They live in `organisms/` as `.ts` files (no JSX), exported from `organisms/index.ts`. The
  existing feature-local confirms are not migrated.
- **Toast**: `ToastProvider` holds one `{ text, id }` state and one timer ref. `useToast()` returns
  `{ show }` (stable callback). The toast view is rendered by the provider as an absolutely positioned
  sibling after `children` (so it sits above screen content, outside the caller). `show` clears the old
  timer, sets the new text, starts a 3,000 ms timer. The unmount cleanup clears the timer. A context with
  `undefined` default makes `useToast` throw a clear error outside the provider. Split into
  `Toast.tsx` (view), `ToastProvider.tsx` (state + context + hook) inside `organisms/`.
  `AppProviders` mounts `ToastProvider` inside `SessionProvider`, wrapping `children`.
- **Code points**: `TextField` counts and truncates by code points via a small pure helper
  `shared/lib/code-points.ts` (`countCodePoints`, `truncateCodePoints`) built on `Array.from` / spread
  (iterates by code point, never splits a surrogate pair). The native `maxLength` prop counts UTF-16 units,
  so when the field has a counter (`counterText`) `maxLength` is **not** passed to `TextInput`; truncation
  happens in `onChangeText`. Without `counterText`, `maxLength` is passed through as today (fields in use
  keep their behaviour). Emoji built from several code points (ZWJ sequences) count as several; accepted,
  the spec says code points.
- **Inline links in `CheckboxField`**: label template is split with a regex on `\{(\w+)\}`. The result is
  rendered as nested `<Text>`: plain segments, and for a key in `links` a nested `<Text onPress>` with
  underline. A key without an entry renders as the literal `{key}` text. Pure splitter in
  `molecules/checkbox-label.ts` (unit testable). A nested `Text` `onPress` handles its own press, so the
  outer `Pressable` toggle does not fire (AC-22); verify in the test.
- **RoundButton caption**: when `caption` is set, the `Pressable` wraps a column (circle + caption `Text`),
  so one pressable covers icon and caption; the circle keeps its size and styling. Without `caption` the
  tree is unchanged (AC-20). Caption width 140 per styleguide 12.5, text wraps.
- **Button**: `primary`, `secondary`, `destructive`, `text` and `loading` already exist (verified in
  `Button.tsx`: busy indicator, `disabled` when loading). Only add the missing test (AC-28); no code change
  expected.
- **IconButton**: `Pressable` with `minWidth/minHeight` `size.touch.min` (48, above 44), `hitSlop`-free,
  `accessibilityRole="button"`, `accessibilityLabel={label}`. Variant `plain` = transparent, `glass` =
  `color.onPhoto.button` fill. Icon type reuses `IconName` from `RoundButton`.
- **StatusPill**: `View` + Ionicon + `Text`, no press. Tone maps to border / text / icon tokens
  (`neutral` → `border.control` + `text.primary`; `warning` → `status.warning`; `success` → `accent` fill +
  `text.onAccent`, styleguide 12.5). Icon name is a prop with a default per tone. No fixed height (min 28),
  so long labels wrap.
- **SearchField**: own molecule (label above, input with leading search icon, trailing clear `Pressable`
  only when `value !== ""`). Clear calls `onChangeText("")` and `inputRef.current?.focus()`. `editable`,
  `maxLength`, `placeholder` pass through. `clearLabel` is a required prop (text from the caller). Not
  built on `TextField` (different chrome: icon, clear button).
- **ListRow**: `Pressable` row: `label`, optional `value` (right-aligned, before the chevron), chevron
  (`chevron-forward`) or, with `external`, `open-outline` marker. `variant="danger"` → `color.status.error`
  label and chevron, and a distinct container (`border` in `status.error`, spec: "distinct container
  style"). No `minHeight` cap, only `minHeight: size.touch.min`, so long labels grow the row.

## Reused
- `shared/theme` tokens (`color`, `space`, `radius`, `size`, `fontSize`, `fontWeight`); no new token.
- `IconName` type and Ionicons usage from `atoms/RoundButton.tsx`.
- Existing atoms (`Button`, `BodyText`) as is.
- Knowledge `docs/shared/knowledge/variant-a-in-react-native.md` (all colours live in `colors.ts`).
- Test conventions: RNTL (`render`, `screen`, `userEvent`/`fireEvent`) as in `features/profile/__tests__/PhotoPicker.test.tsx`, `jest-expo`.

## Changes
All paths under `apps/mobile/src/`.

- `shared/lib/code-points.ts` (+ `shared/lib/index.ts` export) — `countCodePoints`, `truncateCodePoints`.
- `shared/ui/atoms/IconButton.tsx`, `atoms/StatusPill.tsx` — new; `atoms/index.ts` exports.
- `shared/ui/atoms/RoundButton.tsx` — optional `caption`.
- `shared/ui/molecules/SearchField.tsx`, `molecules/ListRow.tsx` — new; `molecules/index.ts` exports.
- `shared/ui/molecules/CheckboxField.tsx` + `molecules/checkbox-label.ts` — `links`.
- `shared/ui/molecules/TextField.tsx` — props `counterText`, `optional`, `optionalLabel`; `multiline` gets
  `minHeight` of 4 lines (`fontSize.body` line height × 4 + padding), `textAlignVertical: "top"`.
  `optionalLabel` is required when `optional` is set (discriminated props).
- `shared/ui/organisms/show-action-sheet.ts`, `organisms/confirm-action.ts` — new functions.
- `shared/ui/organisms/Toast.tsx`, `organisms/ToastProvider.tsx` — new; `organisms/index.ts` exports
  `ToastProvider`, `useToast`, `showActionSheet`, `confirmAction` and their option types.
- `providers/AppProviders.tsx` — wrap in `ToastProvider`.
- Tests in `shared/ui/__tests__/` (one file per component, names contain the AC id), `shared/lib/__tests__/code-points.test.ts`.
- `docs/styleguide.md` — no change (rules already in 12.5). Note the toast duration, see Risks.

## Test strategy
- Feature: RNTL component tests per component; every test name contains its AC id (`AC-1 …`).
- `Alert`, `ActionSheetIOS`, `Platform` are mocked with `jest.spyOn` (`Platform.OS` via `jest.replaceProperty`
  or per-test `Platform.OS` override); a helper in `shared/ui/__tests__/` is not needed.
- Toast: `jest.useFakeTimers()`, `act(() => jest.advanceTimersByTime(3000))`; unmount test spies on
  `clearTimeout` / checks no console error "state update on an unmounted component".
- Pure helpers (`code-points`, `checkbox-label`) unit tested incl. emoji and paste of 500 chars (edge case).
- AC-29: a test (or lint) is not added; verified by `npm run lint -w @gymbro/mobile` and `npm test -w @gymbro/mobile`
  plus a grep in the validation step for colour literals and string literals in changed `.tsx`. Icon glyph
  names and the `"✓"` of the existing checkbox are not user-visible text from this ticket.
- No a11y tests (project override).

## Decisions
- none (no ADR): no new library, layer or contract. Design decisions (native `ActionSheetIOS` / `Alert`)
  come from `app-store-release/design.md`.

## Risks / open questions
- **Toast duration**: styleguide 12.5 says 4 s, spec AC-15 says 3,000 ms. The approved spec wins; 3,000 ms is
  a named constant in `ToastProvider`. Styleguide should be aligned by the product owner (not changed here).
- **`CheckboxField` toggle vs. link press**: relies on nested `Text onPress` swallowing the press before the
  outer `Pressable`. If the RNTL `press` on the nested text bubbles in the test renderer, the test must use
  the real responder behaviour (`fireEvent.press` on the nested `Text` stops at the first handler, which is
  the link's). If it still toggles, fall back to splitting the row into box `Pressable` + label `Text`
  with the label press toggling.
- **`maxLength` not passed with `counterText`**: IME composition on Android can briefly exceed 300 before
  truncation; the final value is always truncated. Accepted.
- **Toast placement**: spec says "above the screen content"; the 16 above the tab bar is a screen concern.
  The provider anchors at the bottom with `useSafeAreaInsets().bottom + space[4]`; GB-04x tab screens may
  pass `bottomOffset` to `ToastProvider`? Not added now (no requirement); decision: fixed safe-area offset,
  tab bar offset is a follow-up if the screen tickets show overlap.
- **Danger row "distinct container"**: spec leaves the look open; decided `border` 1.5 in `status.error`,
  `surface.default` fill. Text and chevron stay.
- `StatusPill` `success` tone uses the accent fill (styleguide "positive"), although the name suggests green;
  tokens only, no new colour.
