---
ticket_id: GB-022
feature: gym-membership
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-007, GB-008]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-022 — Gym choice screen: onboarding and edit

> Sources: `docs/features/gym-membership/story.md` (AC-1 to AC-13, AC-A1 to AC-A5, edge cases),
> `design.md` ("Frontend", "UI structure", API contract of `GET /v1/gyms`, `GET` / `PUT
> /v1/me/gym-membership`), backlog D3, D19, D24. Builds on GB-007 (client, guards, links, mock
> utilities) and GB-008 (`FormScreen`, `ChoiceGroup`, `CheckboxField`, `FormError`, `StateView`).
> Built against the contract with a **mocked API client**; no backend ticket must be merged.

## Goal

A new user chooses exactly one gym from the list and decides about Wellpass, with the effect of
Wellpass explained in text, and continues to the next onboarding step. A user who finished
onboarding can open the same screen to change gym or Wellpass at any time without limit, and can
leave without saving. Everything works with a screen reader, an external keyboard and 200 % font
size.

## Scope

- `features/gym-membership/`: `screens/GymChoiceScreen` (props `mode: "onboarding" | "edit"`),
  `components/WellpassExplanation`, `components/MissingGymHint`, `api/gym-membership.api.ts`,
  `hooks/useGyms`, `useGymMembership`, `useSaveGymMembership`, i18n keys, tests.
- Routes: `(onboarding)/gym` (mode `onboarding`, created by GB-007) and new `(app)/gym` (mode
  `edit`); route files stay import-and-render only. A feature `index.ts` exports the screen.

## Assumptions

1. **A1** — The entry to the edit screen ("Ändern" next to the gym on the own profile) is built in
   GB-025; this ticket delivers the route `(app)/gym` only (story AC-8 is covered there).
2. **A2** — No confirmation dialog on change (story assumption 2); the visible explanation text is
   the safeguard.
3. **A3** — Initial screen state (selected gym, Wellpass) is taken once from the first loaded
   membership; later refetches never overwrite what the user changed on screen.
4. **A4** — After a successful save in edit mode the screen makes no announcement of its own and
   closes by navigating to the own profile `(app)/index` with the route parameter `notice=saved` (no
   personal data); the visible status text "Gespeichert." is owned, shown and announced once by GB-025. Leaving
   without saving goes back without the parameter. In onboarding mode no own navigation happens: `["me"]` is
   invalidated and the guard of GB-007 moves to the next step.
5. **A5** — Texts are drafts (German, i18n keys `gymMembership.*`); Kübra reviews them in the PR.
6. **A6** — The word "Wellpass" is text only; no logo.
7. **A7** — The gym list stays a set of selectable rows (`ChoiceGroup`, role `radio`), not a
   dropdown (preview review, 2026-12-11).

## Texts (German)

| Key | Text |
|---|---|
| title onboarding / edit | Wo trainierst du? / Studio und Wellpass ändern |
| group label | Dein Studio |
| Wellpass label | Ich nutze Wellpass |
| Wellpass explanation (visible, also the hint) | Wenn du das ankreuzt, siehst du Personen und Beiträge aus allen Studios und wirst in allen Studios angezeigt. Das lässt sich nicht einschränken. |
| missing-gym hint / link | Dein Studio fehlt? Die Liste wird von Hand gepflegt. / Kontakt aufnehmen |
| primary onboarding / edit / cancel | Weiter / Speichern / Abbrechen |
| loading | Studios werden geladen … |
| load error | Die Studios konnten nicht geladen werden. Prüfe dein Netz und versuche es erneut. |
| empty | Zurzeit sind keine Studios verfügbar. Bitte versuche es später erneut. |
| gym required | Bitte wähle dein Studio. |
| not saved offline | Nicht gespeichert. Keine Verbindung. Deine Auswahl bleibt erhalten. Bitte versuche es erneut. |
| not saved generic | Nicht gespeichert. Bitte versuche es später erneut. |
| unknown gym | Dieses Studio gibt es nicht mehr in der Liste. Bitte wähle ein anderes. |
| saved (shown and announced by GB-025, not by this screen) | Gespeichert. |
| link error | Die Seite konnte nicht geöffnet werden. |

## Requirements

- **FR-1** — `GymChoiceScreen` loads `GET /gyms` and `GET /me/gym-membership` (authenticated,
  TanStack Query keys `["gyms"]`, `["gym-membership"]`). While the list loads: `StateView`
  loading with the text "Studios werden geladen …". On failure of the list: `StateView` error with
  the load-error text and a retry button that refetches; no other control is shown (the user
  cannot continue without a gym). An empty list: `StateView` empty with the empty text and retry;
  `MissingGymHint` is shown in this state too.
- **FR-2** — With a loaded list the screen is a `FormScreen` titled by mode (in onboarding mode
  with `StepHeader` of GB-008: `step: 2`, `total: 4`, label "Studio wählen"; edit mode has none),
  containing, in order:
  `ChoiceGroup` ("Dein Studio"; option label = gym `name`, description = `locationLabel`; value =
  the selected gym id or none), `MissingGymHint`, `CheckboxField` "Ich nutze Wellpass" with the
  explanation as description (both modes, always visible, A6), then the primary action and, in
  edit mode, a `secondary` "Abbrechen" button.
- **FR-3** — Initial state (A3): no membership → no gym selected, Wellpass **unticked**;
  membership → that gym selected and its Wellpass value. Selecting a gym leaves exactly one
  selected (ChoiceGroup behaviour); the checkbox toggles independently.
- **FR-4** — Submit without a gym → no request; error text "Bitte wähle dein Studio." as the
  `ChoiceGroup` error (announced) and as summary `FormError`, which takes the accessibility focus;
  the checkbox state is kept.
- **FR-5** — Submit with a gym → `PUT /me/gym-membership {gymId, hasWellpass}` once (authenticated);
  the primary button is `loading` while pending; further presses send nothing. Success →
  invalidate `["me"]` and `["gym-membership"]`; in edit mode navigate to
  `(app)/index?notice=saved` without an announcement of its own (A4).
- **FR-6** — Errors on save: `NetworkError` → `FormError` "not saved offline"; `400` with `gymId`
  `UNKNOWN_GYM` → `FormError` "unknown gym", the selection is cleared, `["gyms"]` is refetched;
  any other error → `FormError` "not saved generic". `FormError` takes focus; the screen state
  (selection, checkbox) is otherwise kept; a retry is possible by pressing the button again.
- **FR-7** — `MissingGymHint` shows the hint text and a `TextLink` with `external` (GB-008 FR-4:
  indicator and hint "öffnet außerhalb der App") "Kontakt aufnehmen" that calls
  `openLink(links.contactUrl)`; when it resolves `false`, the text "Die Seite konnte nicht geöffnet
  werden." appears in a live region. There is no form to request a gym.
- **FR-8** — Edit mode, leaving without saving (the "Abbrechen" button, the system back gesture or
  button, the header back): nothing is sent, nothing is stored, the previous values stay; no
  confirmation dialog (A2).
- **FR-9** — Onboarding mode has no cancel and no back to earlier steps. Edit mode when the loaded
  membership is `null` behaves like the onboarding state (no preselection) with the edit title.
- **FR-10** — Accessibility structure: title is a `header` and receives focus on mount (GB-008
  `FormScreen`); the gym options and the checkbox come from the GB-008 components (names, states,
  hints as defined there); no ticket-specific accessibility props override them.
- **FR-11** — Nothing personal is logged or stored on the device; the screen keeps the choice in
  component state only until saved.

## Acceptance criteria

All tests use `renderWithProviders` and `createMockApiClient` with two gyms: `{id:"g1", name:"Fit
Studio", locationLabel:"Nord"}` and `{id:"g2", name:"Fit Studio", locationLabel:"Süd"}` plus one
with a 100-character name, unless stated.

### Onboarding (story AC-1 to AC-7)

- **AC-1** — (AC-1) Given mode `onboarding` and the list loaded, Then `getByRole("header",{name:
  "Wo trainierst du?"})`, `getByRole("radiogroup",{name:"Dein Studio"})`, one `radio` per gym with
  the name `"Fit Studio, Nord"` / `"Fit Studio, Süd"` (name, location label), the location label
  visible as text, `getByRole("checkbox",{name:"Ich nutze Wellpass"})`, the explanation text
  visible, the hint with link "Kontakt aufnehmen", and `getByRole("button",{name:"Weiter"})` exist,
  in this order; no "Abbrechen" button exists; focus is set to the title on mount; the text
  "Schritt 2 von 4: Studio wählen" is visible above the title (GB-008 `StepHeader`); the link
  "Kontakt aufnehmen" has the external-link indicator and the hint "öffnet außerhalb der App".
- **AC-2** — (AC-2, AC-A1, AC-A4) Given the list, When the second gym is pressed, Then exactly one
  radio has `accessibilityState.checked` true (the second) and it shows the check icon; pressing
  the first checks it and unchecks the second; with no gym pressed none is checked.
- **AC-3** — (AC-3, AC-A5) Given no gym selected, When "Weiter" is pressed, Then no request is
  sent, "Bitte wähle dein Studio." appears as group error (role `alert`, announced once) and in the
  summary `FormError` that has the accessibility focus; the button stays enabled.
- **AC-4** — (AC-4, AC-A2) Given the checkbox, Then it is unchecked at first
  (`accessibilityState.checked` false), its `accessibilityHint` equals the explanation text, and the
  explanation text is rendered visibly next to it.
- **AC-5** — (AC-5) Given gym g2 selected and Wellpass ticked, When "Weiter" is pressed and the
  mock answers `200`, Then exactly one `PUT /me/gym-membership` with body exactly
  `{gymId:"g2", hasWellpass:true}` is sent; `["me"]` and `["gym-membership"]` are invalidated; with
  `GET /me` then mocked as `nextOnboardingStep:"levels"`, the route ends at `(onboarding)/levels`;
  with Wellpass unticked the body has `hasWellpass:false`.
- **AC-6** — (AC-6) Given the missing-gym hint, When "Kontakt aufnehmen" is pressed, Then
  `openLink` is called with `links.contactUrl`; when it resolves `false` the text "Die Seite konnte
  nicht geöffnet werden." is shown in a live region; no input field or request form exists.
- **AC-7** — (AC-7) Given the mock `GET /me/gym-membership` returns `{membership:{gym:g2,
  hasWellpass:true}}`, When the screen opens, Then g2 is checked and the checkbox is checked;
  given `{membership:null}`, nothing is selected and the box is unchecked; given the membership
  answer arrives after the list, the preselection still applies; given the user selected g1 before a
  refetch returns g2, the user's choice is kept (A3).

### Edit mode (story AC-9 to AC-13)

- **AC-8** — (AC-9, AC-11) Given mode `edit` and a membership with g1 and Wellpass false, Then the
  title is "Studio und Wellpass ändern", g1 is checked, the explanation is visible (same text as
  AC-4), the primary button is "Speichern" and "Abbrechen" exists; no "Schritt" text exists.
- **AC-9** — (AC-9) Given g2 selected, When "Speichern" is pressed and the mock answers `200`, Then
  one `PUT {gymId:"g2",hasWellpass:false}` is sent, no `announceForAccessibility` call is made, and the
  route becomes `(app)/index` with the parameter `notice=saved` (no other parameter; the visible
  text is tested in GB-025 AC-5a); given only Wellpass changed, one `PUT {gymId:"g1",
  hasWellpass:true}` and the same navigation.
- **AC-10** — (AC-10) Given Wellpass unticked and saved, Then the body has `hasWellpass:false`; the
  screen applies no extra rule or dialog.
- **AC-11** — (AC-12) Given five saves in a row with alternating values, Then each sends one request
  and succeeds; the screen never shows a limit, waiting time or disabled state beyond the pending
  request.
- **AC-12** — (AC-13) Given a changed selection, When "Abbrechen" is pressed, or the system back is
  triggered, Then no request is sent, the screen goes back, and after reopening the screen shows the
  saved values again.
- **AC-13** — (edge) Given mode `edit` with `membership:null`, Then nothing is preselected and the
  title is the edit title.

### Errors and states (story edge cases)

- **AC-14** — (edge) Given the list request fails with `NetworkError`, Then `StateView` error with
  "Die Studios konnten nicht geladen werden. Prüfe dein Netz und versuche es erneut.", a button
  "Erneut versuchen", and no radio group, checkbox or primary button; pressing the retry refetches
  once and, when the mock then succeeds, shows the form; given a `500` the same state.
- **AC-15** — (edge) Given an empty list `{items:[]}`, Then the empty text is shown, the hint with
  link is shown, no primary button, a retry button exists.
- **AC-16** — (edge) Given the list loading (pending), Then `StateView` loading with the text and
  `accessibilityState.busy`.
- **AC-17** — (edge, AC-A5) Given save fails with `NetworkError`, Then `FormError` "Nicht
  gespeichert. Keine Verbindung. Deine Auswahl bleibt erhalten. Bitte versuche es erneut." with
  focus, the selection and checkbox are unchanged, the button is enabled; a second press with a
  succeeding mock saves; given `500`, "Nicht gespeichert. Bitte versuche es später erneut."
- **AC-18** — (edge) Given `400` with `gymId` `UNKNOWN_GYM`, Then "Dieses Studio gibt es nicht mehr in
  der Liste. Bitte wähle ein anderes." is shown with focus, the selection is cleared, `GET /gyms` is
  requested again.
- **AC-19** — (double tap, story edge) Given a pending save, When the button is pressed three times,
  Then one request is sent and the button has `busy` and `disabled`.
- **AC-20** — (edge) Given one gym only and a gym with a 100-character name at font scale 2, Then
  both render completely (the full name appears in the radio's name and visible text), no element
  has a fixed `height`, `width` or `numberOfLines`.

### Accessibility and cross-cutting (story AC-A1 to AC-A5)

- **AC-21** — (AC-A1, AC-A3) Given the screen in the states loading, error, list, selection, group
  error, save error and busy, in both modes, When the a11y helper of GB-008 runs, Then no
  violation: every interactive element has a role and non-empty name, `minHeight` and `minWidth`
  of at least 48, no `allowFontScaling={false}`; each radio's name contains its visible label;
  keyboard and switch access are given by roles (each element is `accessible`).
- **AC-22** — (AC-A3) Given focus events on a radio and on the checkbox, Then the 3 px focus ring
  of GB-008 is shown; given font scale 2, no fixed sizes exist anywhere in the tree.
- **AC-23** — Given the routes, Then `(onboarding)/gym` and `(app)/gym` contain only an import and a
  default export rendering `GymChoiceScreen` with the right `mode` (no string literals); GB-007
  AC-18 still passes.
- **AC-24** — Given the source, Then no `.tsx` of this ticket contains a hard-coded user-visible
  string, colour literal, `allowFontScaling={false}` or an import from another feature; every text
  of the table exists in the i18n file; the feature exports only through its `index.ts`;
  `npm run lint -w @gymbro/mobile` and `npm test -w @gymbro/mobile` exit 0; no new dependency.
- **AC-25** — Given the whole screen run, Then no `console.*` call, storage mock write or thrown
  message contains a gym id, a Wellpass value or a token.

## Edge cases

| Case | Expected |
|---|---|
| Gym list cannot be loaded | Error state with retry; no way to continue (AC-14) |
| Empty list | Message, hint, retry (AC-15) |
| Only one gym or very long names | Renders fully, wraps (AC-20) |
| Save fails offline | Message; selection kept (AC-17) |
| Double tap on save | One request (AC-19) |
| Gym renamed meanwhile | Next load shows the new name; membership stays (server) |
| Chosen gym vanished from the list | `UNKNOWN_GYM` handling (AC-18) |
| User leaves in onboarding and returns | Guard brings them back; saved choice is preselected (AC-7) |
| Changing gym while a match exists | Not a screen concern (M2 decides) |
| Screen reader, switch control, 200 % font, landscape | Names, states, order and no fixed sizes per ACs; device rendering belongs to the pre-release audit |
| Reduce motion | No animation used |

## Quality requirements

- **Accessibility (WCAG 2.1 AA / BFSG):** 1.3.1 and 4.1.2: the list is a single-choice group with
  name, location and checked state per option (AC-1, AC-2); the checkbox announces state and its
  explanation (AC-4); 1.4.1 selected state by check icon plus `checked`, never colour alone (AC-2);
  1.4.3 contrast via tokens (GB-008); 1.4.4 and 1.4.10 (AC-20, AC-22); 2.1.1 and 2.4.7 keyboard,
  switch and visible focus (AC-21, AC-22); 2.4.3 focus order and title focus (AC-1); 2.4.6; 2.5.3
  label in name (AC-21); 2.5.5-equivalent 48 touch size (AC-21); 3.3.1 / 3.3.3 errors in text
  announced and focused (AC-3, AC-17, AC-18); 4.1.3 status messages (link error, AC-6; "Gespeichert." is announced once by the profile, AC-9,
  GB-025 AC-5a). An automated a11y check covers every screen state.
- **Security:** only authenticated calls; the user id is never sent (the server takes it from the
  token); nothing stored on the device.
- **Privacy (GDPR):** gym and Wellpass are personal data: kept in component state until saved, not
  logged (AC-25); the explanation tells the user the effect before they decide (AC-4).
- **Performance:** the screen renders in under 300 ms in the Jest environment with 3 gyms (pass
  bound 1 s); selecting a gym re-renders only the group (render-count test).
- **Compatibility:** iOS and Android, Expo SDK 58, German only.

## Out of scope

- The entry from the profile (GB-025), the levels and profile steps (GB-023, GB-024), the visibility
  rule and its effects on deck and feed (M2).
- A request form for missing gyms, search or filter of gyms, maps, logos, proof of membership,
  several gyms, hiding from other gyms.
- Real API calls, Maestro flows, HTML preview and visual polish.
- Pre-release manual accessibility audit.

## Test expectations

- Component tests (RNTL, `renderWithProviders`, mocked API client, mocked `openLink` and
  `AccessibilityInfo`, Expo Router test utilities for the guard redirect): AC-1 to AC-22, AC-25.
- File and command checks: AC-23, AC-24. Each test name contains its AC id.
- No manual tests.

## Changelog

- 2026-12-11: aligned with Kübra's wording / preview round 2 (no `announceForAccessibility("Gespeichert.")` in edit mode; the profile notice announces once: A4, FR-5, AC-9).
- 2026-12-11: aligned with preview findings (onboarding mode uses `StepHeader` "Schritt 2 von 4", FR-2, AC-1, AC-8; "Kontakt aufnehmen" uses `TextLink external`, FR-7, AC-1; edit save navigates to the profile with `notice=saved`, A4, FR-5, AC-9; gym list stays selectable radio rows, FR-2, AC-1, AC-2: confirmed, no change).
