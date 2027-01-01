# Shared UI kit: pitfalls when using it in screens

## Question
What do screen tickets need to know about the kit in `apps/mobile/src/shared/ui/` that the props do
not show?

## Answer

### Toast (`useToast().show(text)`)
- `ToastProvider` is mounted in `AppProviders`, so every route can call `useToast()`. A component test
  that renders a caller alone needs `ToastProvider` inside a `SafeAreaProvider` with `initialMetrics`.
- The toast is a sibling of the app tree. Native modals (`Modal`, routes with `presentation: "modal"`)
  are drawn above it: close the modal first, then call `show`.
- It sits 16 above the safe area, not above the tab bar, so it covers the tab bar on tab screens.
  The first tab screen that shows a toast has to add the offset.
- It stays for 3,000 ms (spec GB-041, AC-15). Styleguide §12.5 still says 4 s.

### `showActionSheet` and `confirmAction`
- Both are functions, not components. `confirmAction` resolves `true` only for the confirm button.
- **Android shows at most three `Alert` buttons**: React Native cuts the list with `buttons.slice(0, 3)`.
  The cancel button is added last, so with three items it is missing (back and outside tap still cancel),
  and from the fourth item on the items are missing too. Tests that mock `Alert.alert` do not show this.
  Solve it before an Android release; iOS uses `ActionSheetIOS` and is not affected.

### `TextField` with a counter
- The native `maxLength` counts UTF-16 units (most emoji count as 2 or more). With `counterText`, the
  field therefore does not pass `maxLength` on and limits by code points in `onChangeText`.
- Do not simply truncate the end of the new text: typing in the middle of a full field would then delete
  existing text at the end. `limitInsertion` (`shared/lib/code-points.ts`) cuts the inserted part instead.
- If the cut text equals the old value, the parent state does not change and nothing re-renders, so the
  native input could keep the extra characters. The field forces a re-render in that case.
- Use it controlled: without `value` the counter always shows 0.
- Emoji joined from several code points (for example family emoji) count as more than 1.

### `ListRow`
- A long `value` can squeeze the label, because only the label is flexible. Check long values such as
  studio names in the screen.

### `CheckboxField` with `links`
- Links are nested `Text` elements with their own `onPress` inside the `Pressable`. A link press does not
  toggle the box in the test renderer.

### Not yet checked on a device (as of GB-041)
Link press in `CheckboxField`, keyboard focus after clearing `SearchField`, emoji input at the counter
limit, native sheet and alert, toast position. The first screen that uses a component should check it.

## Where it applies
- `apps/mobile/src/shared/ui/`, `apps/mobile/src/shared/lib/code-points.ts`
- Screen tickets GB-042 to GB-050

## Source
- GB-041: `review.md`, `test-report.md`, `acceptance.md`
- `node_modules/react-native/Libraries/Alert/Alert.js` (Android button limit)

_Last confirmed: 2027-01-01 in GB-041_
