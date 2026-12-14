---
ticket_id: GB-008
feature: shared
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-002]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-008 — Shared UI form kit

> Shared foundation ticket. Sources: `docs/features/account/design.md` ("UI structure" table,
> rows marked GB-008), stories `account`, `gym-membership`, `level-form`, `profile` (AC-A1 to
> AC-A5 of each), `docs/styleguide.md` §2 to §7, atomic-design and accessibility skills.

## Goal

The app has one set of accessible form components that every M1 screen reuses: atoms `Button`,
`Heading`, `BodyText`, `TextLink`; molecules `TextField`, `PasswordField`, `CheckboxField`,
`ChoiceGroup`, `FormError`, `StepHeader`; organism `StateView`; template `FormScreen`. Each component meets
WCAG 2.1 AA by construction and is proven by automated tests (queries by role and name, token
contrast). Feature tickets add no styling or accessibility props of their own for these controls.

## Scope

- `src/shared/ui/{atoms,molecules,organisms,templates}/` with one folder or file per component,
  an `index.ts` exporting them by name, and component tests next to them.
- `src/shared/testing/contrast.ts` (contrast helper, extracted from the GB-002 test so both use
  one function) and an accessibility test helper.
- i18n keys for the few default texts.
- A short `src/shared/ui/README.md` with props per component.

## Assumptions

1. **A1** — Components never contain feature texts. Labels, errors and messages are props
   (already translated). The only default texts are: "Anzeigen" / "Verbergen" (visible) and
   "Passwort anzeigen" / "Passwort verbergen" (accessible name) of `PasswordField`; "Erneut
   versuchen" (retry) and "Wird geladen …" (loading) of `StateView`; "Schritt {{step}} von
   {{total}}: {{label}}" of `StepHeader`; "öffnet außerhalb der App" (accessibility hint) of
   `TextLink` with `external`. They are i18n keys.
2. **A2** — No icon library is approved. Icons needed (check mark, error mark, external-link
   indicator) are drawn without a package: a `Text` glyph (`✓`, `!` in a ring, `↗`) or a small
   `View`-based shape, hidden from assistive technology, always next to text or inside a control
   with a text name (styleguide §7 "Icons").
3. **A3** — Single-choice options use the native radio semantics: role `radio`,
   `accessibilityState.checked`. The styleguide §5 names `selected`; for radio rows `checked` is
   the platform-correct state and is what tests assert. Checkboxes use role `checkbox` and
   `checked`.
4. **A4** — `FormScreen` places the primary action as the last element of the scrolled content,
   not in a pinned footer. Reason: a pinned footer can cover content at 200 % font size and in
   landscape (styleguide §6 "no fixed heights"). Designs say "primary action at bottom"; this
   keeps it at the bottom of the content.
5. **A5** — Layout is not measured in Jest. "At least 48" is proven by style: `minHeight` and
   `minWidth` (after `StyleSheet.flatten`) of every interactive element are at least
   `size.touch.min`; real rendering is part of the pre-release manual audit (architecture §7).
6. **A6** — Focus: `onFocus`/`onBlur` of the focusable element switch a focus style (3 px ring in
   `color.focus`, 2 px offset). The tests drive it with `fireEvent(el, "focus")`.
7. **A7** — Components use only theme tokens (lint rule of GB-002 enforces it). The yellow rule
   ("one yellow action per screen", styleguide §4) is a screen-level rule; the kit offers
   `Button` variant `primary` as the only yellow action and documents it, but cannot count
   across a screen.
8. **A8** — New dependencies: none. `react-native-safe-area-context` is already installed (GB-002).

## Requirements

### Atoms

- **FR-1 `Button`** — Props: `label`, `onPress`, `variant` (`primary` yellow fill with
  `color.text.onAccent`; `secondary` outline `color.border.strong`; `text` no fill; `destructive` fill
  `color.status.error` with `color.text.onAccent`, styleguide §3 pair 7.56, for deleting an
  account; it is not yellow, so it does not count as the yellow action of a screen),
  `loading`, `disabled`, `disabledReason?` (text shown below the button when disabled).
  Role `button`, accessible name = `label`. `minHeight` and `minWidth` = `size.touch.min`.
  Pressed: `color.accent.pressed` for `primary` and a scale of 0.98 (shape change, no
  animation). Focused: ring (A6). Disabled: `accessibilityState.disabled`, dashed 1.5 px
  `color.border.control`, text `color.text.disabled`, `onPress` is not called. Loading:
  `accessibilityState.busy` and disabled, `onPress` is not called, label unchanged. The label
  wraps (no truncation, no fixed height).
- **FR-2 `Heading`** — Props: `children` (string), `size` (`screen` 24/32 weight 800 italic,
  styleguide §6; `section` 20 semibold). Role `header`. Colour `color.text.primary`. Focusable
  programmatically (a `ref` or `focusOnMount` prop, used by `FormScreen`).
- **FR-3 `BodyText`** — Props: `children`, `tone` (`primary`, `secondary`, `error`),
  `size` (`body` 16, `caption` 14). No smaller size exists. Plain `Text`; `allowFontScaling`
  never `false`, `maxFontSizeMultiplier` unset.
- **FR-4 `TextLink`** — Props: `label`, `onPress`, `external?` (default `false`). Role `link`,
  name = `label`, accent colour on dark with an underline (not colour alone), `minHeight` 48,
  focus ring. With `external` the link shows an external-link indicator (a glyph `↗` drawn per A2,
  directly after the label, in the link colour, hidden from assistive technology) and its
  `accessibilityHint` is "öffnet außerhalb der App"; the accessible name stays `label`
  (WCAG 2.5.3). Without `external` there is no indicator and no hint. `external` marks links that
  leave the app (browser or other app); in-app navigation links never set it.

### Molecules

- **FR-5 `TextField`** — Props: `label`, `value`, `onChangeText`, `hint?`, `error?`,
  `counterText?` (text such as "12/30", shown as text), plus pass-through of `autoComplete`,
  `textContentType`, `keyboardType`, `autoCapitalize`, `returnKeyType`, `editable`. Behaviour:
  - the label is visible text above the input (never only a placeholder) and the input's
    accessible name equals the label;
  - the field is controlled; it never clears or changes `value` itself (inputs are kept on error);
  - `hint` is visible text below the input and the input's `accessibilityHint` when no `error`;
  - with `error`: visible error text with an error icon in `color.status.error`, the border
    becomes 2 px, the error `Text` has role `alert` and `accessibilityLiveRegion="polite"`, the
    input's `accessibilityHint` is the error text, and `announceForAccessibility(error)` is called
    once when the error appears or changes (not on every render);
  - no `maxLength` is applied (over-long input must produce a visible validation error, not be
    silently cut);
  - `minHeight` of the input is `size.touch.min`; it grows with the font scale; focus ring.
- **FR-6 `PasswordField`** — `TextField` plus a toggle button at the field's end. The password is
  hidden by default (`secureTextEntry`). The toggle has visible text "Anzeigen" / "Verbergen"
  and accessible name "Passwort anzeigen" / "Passwort verbergen" (visible label is contained in
  the name, WCAG 2.5.3), role `button`, `minHeight` and `minWidth` 48. Props `autoComplete` and
  `textContentType` pass through (`password`, `newPassword`). Toggling keeps `value` and the
  focus on the input; the toggle announces its new name (the name itself changes).
  Pasting and password managers work (no `onPaste` blocking, no `contextMenuHidden`).
- **FR-7 `CheckboxField`** — Props: `label`, `description?`, `checked`, `onChange`, `error?`.
  One focusable element with role `checkbox`, `accessibilityState.checked`, name = `label`,
  `accessibilityHint` = `description` (also visible as text). The mark is a bordered box
  (`color.border.control`) that shows a check icon when checked (state by shape, not colour
  alone). The whole row is the touch target (`minHeight` 48). Error as in FR-5. Never pre-checked
  by the component.
- **FR-8 `ChoiceGroup`** — Props: `groupLabel`, `options` (`{value, label, description?}[]`),
  `value` (`string | null`), `onChange`, `error?`. Container role `radiogroup` with name
  `groupLabel`; each option is one element with role `radio`, `accessibilityState.checked`
  (true only for the option equal to `value`), name = `label` followed by `, ` and
  `description` when given. Description is visible text under the label, always (before and
  after selection). Selected: yellow-filled mark with a check icon (`color.text.onAccent`) and
  `checked` (A3). Exactly one option is checked; selecting another unchecks the previous one.
  Rows wrap long text; `minHeight` 48; focus ring on the focused option.
- **FR-9 `FormError`** — Props: `message`, `details?` (list of field messages). Renders nothing
  when `message` is empty. Otherwise a block with an error icon, role `alert`, text in
  `color.status.error`; when it appears or `message` changes, the accessibility focus moves to
  it (`AccessibilityInfo.setAccessibilityFocus`).
- **FR-15 `StepHeader`** — Onboarding progress (backlog D19). Props: `step`, `total` (positive
  integers, `step` from 1 to `total`), `label` (already translated name of the step). Renders:
  - one visible text element "Schritt {{step}} von {{total}}: {{label}}" (for example "Schritt 2
    von 4: Studio wählen"); the progress is therefore available as text;
  - a thin progress bar under the text: a track (`color.border.control`) with a filled part
    (`color.accent`) sized by flex ratio `step : (total − step)`; the bar uses `minHeight` of a
    spacing token, never a fixed `height` or `width`; the bar is decoration: hidden from assistive
    technology and has no role `progressbar`;
  - no interaction: it is not focusable, not pressable, not a live region and not a `header`
    (the screen title stays the only heading). The text wraps; no `numberOfLines`.
  - for `step` or `total` outside the rules (not an integer, `step` < 1, `step` > `total`,
    `total` < 1) it renders nothing.

- **FR-10 `StateView`** — Props: `kind` (`loading` | `error` | `empty`), `title?`, `message`,
  `onRetry?`, `action?` (`{label, onPress}`, for `empty`). Loading: container with
  `accessibilityState.busy`, the message text (default "Wird geladen …"), a spinner hidden from
  assistive technology that is not rendered when reduce motion is on
  (`AccessibilityInfo.isReduceMotionEnabled`). Error: message text announced as a live region
  and a `Button` (variant `secondary`) "Erneut versuchen" calling `onRetry`; the button is not
  rendered without `onRetry`. Empty: title as `Heading`, message, at most one action button.
- **FR-11 `FormScreen`** — Props: `title`, `step?` (`{step, total, label}`, onboarding screens
  only), `error?` (message for `FormError`), `children`,
  `primaryAction` (`{label, onPress, loading?, disabled?, disabledReason?}`),
  `secondaryAction?`. Layout: safe-area insets on all sides (A8), vertical `ScrollView` with
  `keyboardShouldPersistTaps="handled"` and keyboard avoidance, screen padding `space.4`, when
  `step` is given a `StepHeader` (FR-15) above the title, title
  as `Heading` (size `screen`), `FormError` above the fields, children, then the actions as
  last content (A4). Focus: when the screen mounts, the accessibility focus moves to the title
  (not to the `StepHeader`);
  when `error` becomes non-empty, to the `FormError` (FR-9). No fixed heights or widths.

### Shared

- **FR-12** — Every component exports through `src/shared/ui/index.ts` with named exports and
  uses only `src/shared/theme` tokens. No component imports from `features/`.
- **FR-13** — Contrast helper `relativeLuminance`, `contrastRatio(fg, bg)` in
  `src/shared/testing/contrast.ts`; the GB-002 contrast test imports it (behaviour of that test
  unchanged).
- **FR-14** — `src/shared/ui/README.md` lists each component, its props and the accessibility
  contract in one line.

## Acceptance criteria

### Theme and contrast

- **AC-1** — Given the theme tokens, When the contrast test computes every pair used by the kit
  (text.primary on bg.default, surface.default and surface.raised; text.secondary on the same
  three; text.onAccent on accent and on accent.pressed; accent on the same three surfaces (link
  text, external indicator, `StepHeader` bar fill); status.error on the same three surfaces;
  focus on the same three; border.control on bg.default, surface.default and surface.raised),
  Then every text pair is at least 4.5 and every non-text pair at least 3.0, and the values match
  the styleguide §3 table to two decimals; the pairs `accent` on `#FFFFFF` and `#FFFFFF` on
  `accent` are below 3.0 (guard against a future light surface).
- **AC-2** — Given each component's source and rendered style, Then every colour it uses is a
  token (no literal; lint rule of GB-002 passes) and every foreground/background pair it renders
  is one of the pairs of AC-1 (test resolves styles of a rendered tree against a pair
  allowlist).

### Button, Heading, BodyText, TextLink

- **AC-3** — Given `<Button label="Weiter" onPress>` for each variant, Then
  `getByRole("button", {name: "Weiter"})` succeeds; pressing it calls `onPress` once; flattened
  `minHeight` and `minWidth` are at least 48; with a 40-character label at font scale 2 the
  element has no `height` or `numberOfLines` style.
- **AC-4** — Given `disabled`, Then `accessibilityState.disabled` is true, press does not call
  `onPress`, and with `disabledReason="Bitte wähle dein Studio."` that text is rendered; given
  `loading`, `accessibilityState.busy` and `disabled` are true, a second press is ignored
  (`onPress` called 0 times), and the name is still the label.
- **AC-5** — Given focus on the button (`fireEvent(el,"focus")`), Then the style has a 3 px ring
  with `color.focus` and a 2 px offset; after `blur` it is gone; given pressed
  (`fireEvent(el,"pressIn")`) the `primary` fill is `color.accent.pressed` and the scale is 0.98;
  the `destructive` variant has fill `color.status.error` and text `color.text.onAccent`, and
  its contrast pair (7.56) is part of AC-1's pair list.
- **AC-6** — Given `<Heading size="screen">Titel</Heading>`, Then `getByRole("header", {name:
  "Titel"})` succeeds, font size is at least 24, `allowFontScaling` is not `false`.
- **AC-7** — Given `BodyText` with any `size`/`tone`, Then the font size is 14 or 16, never
  smaller, `allowFontScaling` is not `false` and `maxFontSizeMultiplier` is undefined or at least
  2. Given `TextLink label="Datenschutz"`, Then `getByRole("link", {name: "Datenschutz"})`
  succeeds, it is underlined, `minHeight` is at least 48, and pressing calls `onPress`.

### TextField and PasswordField

- **AC-8** — Given `<TextField label="E-Mail" value="a@b.de">`, Then the label text is visible,
  `getByLabelText("E-Mail")` finds the input, the placeholder is not used as the label, and
  typing calls `onChangeText`; the value shown never changes without a prop change.
- **AC-9** — Given `error="Bitte gib eine gültige E-Mail an."`, Then the text is rendered with
  role `alert`, the input's `accessibilityHint` equals the text, the border width is 2, an error
  icon is rendered next to the text (hidden from assistive technology), and
  `announceForAccessibility` was called once with the text; re-rendering with the same error does
  not call it again; changing the error calls it once more; the typed `value` is unchanged.
- **AC-10** — Given `hint="1–30 Zeichen"` and `counterText="12/30"` without error, Then both are
  rendered as text and the hint is the input's `accessibilityHint`; given both `hint` and
  `error`, the error is the hint of the input and the hint text remains visible.
- **AC-11** — Given a value of 31 characters and no `maxLength` prop passed, Then the input shows
  all 31 characters (not cut).
- **AC-12** — Given `<PasswordField label="Passwort" value="geheim123">`, Then the input is
  hidden (`secureTextEntry` true), `getByRole("button", {name: "Passwort anzeigen"})` exists with
  visible text "Anzeigen", pressing it makes `secureTextEntry` false, the button's name becomes
  "Passwort verbergen" with visible text "Verbergen", the `value` is unchanged and the input
  keeps focus; the toggle has `minHeight` and `minWidth` of at least 48; the `autoComplete` and
  `textContentType` passed in reach the input; `contextMenuHidden` is not set.

### CheckboxField and ChoiceGroup

- **AC-13** — Given `<CheckboxField label="Wellpass" description="Wenn du das ankreuzt …"
  checked={false}>`, Then `getByRole("checkbox", {name: "Wellpass"})` has
  `accessibilityState.checked` false, `accessibilityHint` equals the description, the description
  text is visible, no check icon is rendered, `minHeight` is at least 48; pressing calls
  `onChange(true)` once; with `checked` true the state is true and the check icon is rendered.
- **AC-14** — Given a `CheckboxField` with `error`, Then the error is rendered as in AC-9 and the
  checkbox stays unchecked.
- **AC-15** — Given `<ChoiceGroup groupLabel="Boxen" options=[Einsteiger with description,
  Fortgeschritten with description, Profi with description] value="beginner">`, Then
  `getByRole("radiogroup", {name: "Boxen"})` exists, three `radio` elements exist, exactly one has
  `accessibilityState.checked` true (the first), each radio's name is "label, description", each
  description text is visible without any press, and the checked option renders a check icon that
  the unchecked ones do not.
- **AC-16** — Given the group, When the second option is pressed, Then `onChange` is called once
  with its value; after the parent passes the new `value`, the second radio is checked and the
  first is not; `value={null}` yields no checked radio.
- **AC-17** — Given the group with long labels at font scale 2, Then option rows have no `height`
  and no `numberOfLines`; `minHeight` is at least 48; focus on an option shows the ring of AC-5.
- **AC-18** — Given a `ChoiceGroup` with `error`, Then it renders as in AC-9 and the `radiogroup`
  has the error as `accessibilityHint`.

### FormError, StateView, FormScreen

- **AC-19** — Given `<FormError message="">`, Then nothing is rendered; given a non-empty
  message, Then `getByRole("alert")` shows it with an error icon and
  `AccessibilityInfo.setAccessibilityFocus` is called once with the node; re-rendering with the
  same message does not call it again; with a new message it is called again.
- **AC-20** — Given `StateView kind="loading"`, Then the container has
  `accessibilityState.busy` true and the text "Wird geladen …" is visible; with reduce motion
  mocked on, no spinner is rendered; with reduce motion off, a spinner is rendered and hidden
  from assistive technology.
- **AC-21** — Given `StateView kind="error" message="…" onRetry`, Then the message is a live
  region, `getByRole("button", {name: "Erneut versuchen"})` exists and calls `onRetry` once;
  without `onRetry` the button is absent. Given `kind="empty"` with `action`, Then the title is a
  `header`, and exactly one button with the action's label exists.
- **AC-22** — Given `FormScreen title="Konto erstellen" primaryAction={…}` with two fields as
  children, Then the title is a `header`; on mount `setAccessibilityFocus` is called with the
  title; the order of elements in the tree is title, (error), children, primary action; the
  primary action is a `button` and is inside the scroll content; the `ScrollView` has
  `keyboardShouldPersistTaps="handled"`; safe-area insets from a mocked provider are applied as
  padding; no fixed height or width exists in the tree.
- **AC-23** — Given `FormScreen` with `error` set after mount, Then `getByRole("alert")` shows it
  and the accessibility focus moves to it (not to the title); with `primaryAction.loading` the
  button is busy and disabled (AC-4).

### Cross-cutting

- **AC-24** — Given every component of this ticket, When the automated accessibility test
  (`testing/a11y` helper) runs on each rendered state (default, error, disabled, loading, checked
  where applicable), Then every interactive element is found by role and name, has a non-empty
  name, has `minHeight` and `minWidth` of at least 48, has no `accessible={false}` while
  interactive, and no element has `allowFontScaling={false}`; a component that cannot be found
  by role or name fails the test.
- **AC-25** — Given a mocked font scale of 2 (`PixelRatio.getFontScale`), Then each component
  renders without a fixed height, width or `numberOfLines` in its style (checked in the
  flattened tree).
- **AC-26** — Given the source, Then no `.tsx` of the kit contains a hard-coded user-visible
  string other than through i18n keys (A1), the kit's `index.ts` uses named exports only, and
  `src/shared/ui` imports nothing from `src/features` (lint rule of GB-002).
- **AC-27** — Given `npm run lint` and `npm test` for `@gymbro/mobile`, Then both exit 0 and the
  GB-002 contrast test still passes using the shared helper; `package.json` gains no dependency.

### TextLink external and StepHeader

- **AC-28** — Given `<TextLink label="Kontakt aufnehmen" onPress external />`, Then
  `getByRole("link", {name: "Kontakt aufnehmen"})` succeeds (the name does not contain the hint),
  its `accessibilityHint` is "öffnet außerhalb der App", an indicator glyph `↗` is rendered after
  the label, is hidden from assistive technology and uses the link colour; the link is underlined,
  `minHeight` is at least 48, and pressing calls `onPress` once. Given the same link without
  `external` (or `external={false}`), Then no indicator is rendered and `accessibilityHint` is
  undefined.
- **AC-29** — Given `<StepHeader step={2} total={4} label="Studio wählen" />`, Then
  `getByText("Schritt 2 von 4: Studio wählen")` finds exactly one visible text element; the filled
  part and the empty part of the bar have flex ratio 2 : 2; given step 1 of 4 the ratio is 1 : 3,
  given step 4 of 4 it is 4 : 0; the bar elements are hidden from assistive technology and no
  element has role `progressbar` or `header`; the component is not focusable and has no press
  handler.
- **AC-30** — (not by colour alone) Given `StepHeader` with the bar elements removed from the
  tree, Then the step number, the total and the label are still fully conveyed by the text of
  AC-29; given the contrast test, Then bar fill (`color.accent`) and bar track
  (`color.border.control`) against `surface.default` are at least 3.0 and the text is at least 4.5
  (pairs of AC-1).
- **AC-31** — Given `StepHeader` at font scale 2 with a 60-character `label`, Then the text wraps
  completely, no element has a fixed `height`, `width` or `numberOfLines` (the bar uses
  `minHeight`), and the automated accessibility helper (AC-24) reports no violation; given `step`
  0, 5 of 4, 1.5 or `total` 0, Then nothing is rendered and no error is thrown.
- **AC-32** — Given `<FormScreen title="Wo trainierst du?" step={{step:2,total:4,label:"Studio
  wählen"}} …>`, Then the order in the tree is `StepHeader` text, title, (error), children, primary
  action; on mount `setAccessibilityFocus` is called with the title and not with the step text;
  without the `step` prop AC-22 is unchanged (no step text rendered).

## Edge cases

| Case | Expected |
|---|---|
| Empty `label` | Type error (required prop); no runtime fallback |
| Very long label, description or error (200 characters) | Wraps; no truncation, no ellipsis |
| Emoji and special characters in value | Shown unchanged |
| `ChoiceGroup` with zero options | Renders the group label only, no crash |
| `ChoiceGroup` `value` not in options | No option checked, no crash |
| Two quick presses on `Button` | `onPress` called per press unless loading/disabled; double-submit protection is the screen's job via `loading` |
| Reduce motion on | No spinner (AC-20); no animation exists in the kit |
| Screen reader on | Names, roles, states, hints, live regions per ACs; focus management per AC-19, AC-22 |
| External keyboard / switch control | Every interactive element is focusable and shows the ring (AC-5, AC-17) |
| Landscape, 200 % font | No fixed sizes (AC-25); content scrolls (AC-22); real rendering is not verified in Jest (A5) |
| Dark OS vs light OS | App is dark only; no light variants |
| Error and hint together | Error wins for the accessibility hint (AC-10) |

Not applicable: network, auth, permissions, concurrent edit.

## Quality requirements

- **Accessibility (WCAG 2.1 AA / BFSG)** for this ticket, each proven above:
  1.1.1/4.1.2 names and roles (AC-3, AC-6, AC-8, AC-12, AC-13, AC-15, AC-24); 1.3.1 label and
  description programmatically associated (AC-8, AC-13, AC-15); 1.3.2/2.4.3 reading and focus
  order (AC-22); 1.4.1 state not by colour alone (AC-5, AC-9, AC-13, AC-15, check icon, 2 px
  border, underline); 1.4.3 and 1.4.11 contrast (AC-1, AC-2); 1.4.4 and 1.4.10 200 % text, no
  fixed sizes (AC-17, AC-25); 2.1.1/2.4.7 operable and visible focus (AC-5, AC-17); 2.5.3 visible
  label in name (AC-12); 2.5.5-equivalent target 48 (AC-3, AC-24); 3.3.1/3.3.3 errors in text with
  suggestion supplied by the screen (AC-9); 4.1.3 status messages (AC-9, AC-19, AC-21); 3.2.2 no
  context change on input (no component navigates); progress ("Schritt x von y") conveyed as text,
  not by the bar alone, 1.3.1 / 1.4.1 (AC-29, AC-30); links that leave the app are announced
  through the hint and marked by a visible indicator (AC-28), 3.2.5-style advance notice (AAA, kept
  as team practice).
- **Security:** `PasswordField` hides by default; no value is logged; no clipboard blocking.
- **Privacy (GDPR):** components store no data and log nothing.
- **Performance:** a screen with 20 fields renders in under 200 ms in the Jest environment
  (pass bound 1 s for CI stability); `ChoiceGroup` with 4 options re-renders only the changed
  option (render-count test).
- **Maintainability:** one component, one responsibility; each file within the lint limits of
  `eslint/team-rules.mjs`.

## Out of scope

- Feature components (`BirthDateField`, `CodeField`, `TermsAcceptance`, `PhotoPicker`, …) and
  the settings `ListRow` (feature level until a second feature needs it).
- A back button, a pinned button or any navigation inside `StepHeader`; which screens show it is
  decided by the feature tickets (GB-019, GB-022, GB-023, GB-024).
- Tab bar, dialogs, toasts, chips, skeleton loaders, avatar, card components.
- Light theme, custom fonts, an icon library, animations.
- Layout verification on devices, screen reader speech output, platform scanners (pre-release
  audit).
- Updating `docs/styleguide.md` §10 (follow-up for the ux-designer; the README of the kit is the
  interim list).
- Storybook or any component gallery.

## Test expectations

- Component tests with RNTL for every component and state (AC-3 to AC-23, AC-28 to AC-32), the
  accessibility helper test (AC-24, AC-25; includes `StepHeader` and `TextLink external`), the contrast test (AC-1, AC-2), source and command checks
  (AC-26, AC-27). Test names contain the AC id.
- `AccessibilityInfo` is mocked (`announceForAccessibility`, `setAccessibilityFocus`,
  `isReduceMotionEnabled`).
- No manual tests.

## Changelog

- 2026-12-11: aligned with Kübra's wording / preview round 2 (accessibility hint "öffnet außerhalb der App" of external `TextLink` confirmed by Kübra, no change: FR-4, AC-28).
- 2026-12-11: aligned with architect decisions (no content change; assumptions A1 to A8 confirmed by architect 2026-12-11).
- 2026-12-11: aligned with preview findings (new `StepHeader` FR-15 with AC-29 to AC-32, `FormScreen` prop `step` FR-11, `TextLink` prop `external` FR-4 with AC-28; A1, A2, AC-1 extended).
