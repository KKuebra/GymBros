---
ticket_id: GB-041
feature: shared
type: feature
area: frontend
touched_services: [mobile]
depends_on: []
status: approved
---

# GB-041 — Shared UI kit for the release

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `design.md` §7 (UI structure)
> and §15, `preview/notes.md` ("Components", "Styleguide changes"), `docs/styleguide.md` v1.12
> (§12.2, §12.5), `preview/index.html` (`data-component` markers). Used by GB-042 to GB-050
> (`app-store-release`). Accessibility is not a requirement (project override 2026-12-14): no a11y
> tests; visible text labels stay.

## Goal
The app has the building blocks the release screens need, in `apps/mobile/src/shared/ui/`, tested in
isolation, so the screen tickets do not invent their own. No screen changes in this ticket.

## Context
Existing in `shared/ui/`: atoms Button, RoundButton, Heading, BodyText, OptionChip, PhotoScrim,
LevelBars, Logo, PhotoPreview; molecules TextField, CheckboxField, ChoiceGroup, SelectField, FormError;
organisms StateView, ErrorView; template Screen. Tokens come from `shared/theme`; no new colours or
tokens (styleguide v1.12). Confirmations that exist as feature-local code (withdraw, end match, delete
post) are **not** migrated here.

## Scope
New: `IconButton`, `StatusPill`, `SearchField`, `ListRow`, `ActionSheet`, `ConfirmDialog`, `Toast` with
`ToastProvider` (mounted in `providers/AppProviders.tsx`). Extended: `RoundButton` (caption),
`CheckboxField` (inline links), `TextField` (multiline, counter, optional marker). Verified (add only
if missing): `Button` variants `primary`, `secondary`, `destructive`, and a busy state.
Exported from the `shared/ui` index files. Where the components live: atoms (`IconButton`,
`StatusPill`), molecules (`SearchField`, `ListRow`), organisms (`ActionSheet`, `ConfirmDialog`,
`Toast`).

## Out of scope
- Any screen, route, i18n key of a feature, API call. Components receive texts as props (no hard-coded
  user-visible text; the existing rule).
- A custom bottom sheet or dialog (design decision: native `ActionSheetIOS` and `Alert`).
- Android visuals (Android is out of scope for the release); the Android fallback only has to work.
- `GymRow`, `RequestRow`, `InviteEmptyState`, `ReportForm`, `ReportConfirmation` (feature components in
  their feature tickets).
- Migrating existing feature-local confirm dialogs.

## Acceptance criteria

### IconButton
- **AC-1** — Given `IconButton` with `icon`, `label` and `onPress`, When it is pressed, Then `onPress`
  is called once; `label` is a required prop (TypeScript) and is set as the accessibility label.
- **AC-2** — Given `variant="plain"` and `variant="glass"`, Then both render the icon; the pressable
  area is at least 44 x 44 points; `disabled` suppresses `onPress`.

### StatusPill
- **AC-3** — Given `StatusPill` with `label` "Wartet auf Freigabe" and `tone` `warning`, Then the label
  text is rendered together with an icon, and the tone changes colour tokens only
  (`neutral`, `warning`, `success`); the pill has no press handler.

### SearchField
- **AC-4** — Given `SearchField` with `label`, `value`, `placeholder`, `onChangeText`, Then the label is
  rendered as visible text above the input; typing calls `onChangeText` with the new text.
- **AC-5** — Given `value` is empty, Then no clear button is shown; given `value` is non-empty, Then a
  clear button is shown, and pressing it calls `onChangeText("")` and keeps the input focused.
- **AC-6** — Given `editable={false}`, Then typing is not possible and the field is visibly disabled;
  `maxLength` limits the input (used with 60 by GB-046).

### ListRow
- **AC-7** — Given `ListRow` with `label` and `onPress`, Then the label is rendered, a chevron is
  shown, and pressing calls `onPress` once.
- **AC-8** — Given `external`, Then a marker icon for "opens outside the app" is shown instead of the
  chevron; given `variant="danger"`, Then the label uses `color.status.error` and the row has a
  distinct container style; text and chevron remain.
- **AC-9** — Given an optional `value` text, Then it is rendered right-aligned before the chevron.

### ActionSheet
- **AC-10** — Given `showActionSheet({ title, items, cancelLabel })` on iOS, Then
  `ActionSheetIOS.showActionSheetWithOptions` is called with the item labels followed by `cancelLabel`
  as last option, `cancelButtonIndex` = last index, `destructiveButtonIndex` = index of the first item
  with `destructive: true`, and `title`.
- **AC-11** — Given the user selects item *n*, Then exactly the `onPress` of item *n* is called; given
  the user cancels (cancel index), Then no `onPress` is called.
- **AC-12** — Given Android (or any platform without `ActionSheetIOS`), Then `Alert.alert` is called
  with the same title, a button per item and a cancel button, and selecting works the same; the
  function does not throw.

### ConfirmDialog
- **AC-13** — Given `confirmAction({ title, message, confirmLabel, cancelLabel, destructive })`, Then
  `Alert.alert` is called with title, message, a cancel button (`style: "cancel"`) and a confirm button
  (`style: "destructive"` when `destructive` is true, else default); the returned promise resolves
  `true` when the confirm button is pressed.
- **AC-14** — Given the cancel button, a dismissal outside the dialog, or the Android back button,
  Then the promise resolves `false` and nothing else is called.

### Toast
- **AC-15** — Given `ToastProvider` and a component calling `useToast().show("Jonas blockiert.")`,
  Then the text is shown above the screen content, outside the component that called it, and
  disappears after 3,000 ms (fake timers).
- **AC-16** — Given a toast is visible and `show` is called again, Then the first text is replaced by
  the second and the 3,000 ms timer restarts; only one toast is visible at any time.
- **AC-17** — Given the provider unmounts while a toast is visible, Then the timer is cleared (no
  state update after unmount).
- **AC-18** — Given `useToast` is used outside a `ToastProvider`, Then it throws a clear error
  (developer mistake caught in tests, not at runtime for users).

### RoundButton caption
- **AC-19** — Given `RoundButton` with the new optional prop `caption` "Lass uns trainieren", Then the
  caption is rendered visibly below the icon, and pressing the caption area calls `onPress` once
  (caption and icon are one pressable).
- **AC-20** — Given `RoundButton` without `caption`, Then rendering and behaviour are unchanged
  (existing tests still pass).

### CheckboxField with inline links
- **AC-21** — Given `CheckboxField` with `label` "Ich akzeptiere die {terms} und habe die {privacy}
  gelesen." and `links = { terms: { text: "Nutzungsbedingungen", onPress: a }, privacy: { text:
  "Datenschutzerklärung", onPress: b } }`, Then the label renders as continuous text in which "{terms}"
  and "{privacy}" are replaced by pressable link texts (link styling: underline).
- **AC-22** — Given a link text is pressed, Then only that link's `onPress` is called and the checkbox
  value does not change; given the rest of the label or the box is pressed, Then `onChange` is called
  with the toggled value.
- **AC-23** — Given a label without `links`, Then behaviour is as before; given a placeholder that has
  no entry in `links`, Then it is rendered as the literal text (no crash).

### TextField multiline, counter, optional
- **AC-24** — Given `TextField` with `multiline`, Then the input grows to at least 4 lines and accepts
  line breaks.
- **AC-25** — Given `maxLength={300}` and `counterText` (a function of the count, e.g. `n => "{n} von
  300 Zeichen"`), Then the counter text is shown under the input and updates on each change; the count
  is the number of Unicode code points (an emoji counts as 1).
- **AC-26** — Given the text has 300 code points, When more is typed or pasted, Then the extra
  characters are not accepted (value stays 300 code points; no split of an emoji).
- **AC-27** — Given `optional` with `optionalLabel` "(optional)", Then the label is followed by that
  text; without `optional` nothing is appended.

### Button
- **AC-28** — Given `Button` with `variant="destructive"`, Then it renders with the destructive fill
  and text tokens of the styleguide; given `loading`, Then it shows a busy indicator, is not pressable
  and `onPress` is not called on press; existing variants render as before.

### Cross-cutting
- **AC-29** — Given the source of the changed and new files, Then no `.tsx` contains hard-coded
  user-visible text or colour literals, and `npm run lint -w @gymbro/mobile` and `npm test -w
  @gymbro/mobile` exit 0. No new dependency is added.

## Edge cases
| Case | Expected |
|---|---|
| Very long label in `ListRow`, `StatusPill`, `RoundButton` caption | Wraps to more lines, the row grows, nothing is cut by a fixed height |
| Empty `items` in `ActionSheet` | Only cancel is offered (no crash) |
| Toast text very long (> 2 lines) | Wraps; still disappears after 3,000 ms |
| Rapid double press on `IconButton`/`ListRow` | Each press calls `onPress` (callers guard double submit with busy state); no internal debounce |
| Paste of 500 characters into a counter field | First 300 code points are kept |

## API calls used
None.

## Texts reference
None; the components carry no text of their own. Examples in the criteria use wording-table texts
`st.terms`, `su.terms`, `report.counter`, `common.optional`, `gym.pending`, `block.done`.

## Test notes
- React Native Testing Library component tests, `Alert`, `ActionSheetIOS` and `Platform` mocked; fake
  timers for the toast. Test names contain the AC id. No a11y tests (project override).
- Existing atoms'/molecules' tests stay green (AC-20, AC-23).
