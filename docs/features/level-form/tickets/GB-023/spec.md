---
ticket_id: GB-023
feature: level-form
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-007, GB-008]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-023 — Level form screen: onboarding and edit, `LevelSummary`

> Sources: `docs/features/level-form/story.md` (AC-1 to AC-11, AC-13, AC-14 display part,
> AC-A1 to AC-A5, edge cases), `design.md` ("Frontend", "UI structure", API contract of `GET` /
> `PUT /v1/me/level-ratings`), `discovery.md` assumption 1 (level texts), backlog D2, D19, D22.
> Builds on GB-007 and GB-008 (`FormScreen`, `ChoiceGroup`, `FormError`, `StateView`). Built
> against the contract with a **mocked API client**.

## Goal

A new user rates themselves in up to four sports (Bodybuilding, Boxen, Cardio, Kraft) on a scale
of three described levels, or leaves a sport "Nicht bewertet"; at least one sport must be rated.
A user can change the ratings later without limit and can leave without saving. The ratings can be
shown as a compact summary on the own profile. All of it is usable with a screen reader, an
external keyboard and 200 % font size.

## Scope

- `features/level-form/`: `screens/LevelFormScreen` (`mode: "onboarding" | "edit"`),
  `components/CategoryLevelGroup`, `components/LevelSummary` (exported through the feature's
  `index.ts`), `model/level-form.ts`, `api/level-ratings.api.ts`, hooks `useLevelRatings`,
  `useSaveLevelRatings`, i18n keys, tests.
- Routes `(onboarding)/levels` (mode `onboarding`, created by GB-007) and new `(app)/levels`
  (mode `edit`).

## Assumptions

1. **A1** — "Nicht bewertet" is the first option of every category and the starting state (story
   assumption 1). It has no description text.
2. **A2** — The screen blocks on loading the saved ratings (also in onboarding) so that a save can
   never overwrite ratings it has not shown; a failed load shows a retry state.
3. **A3** — The at-least-one error is shown only as the summary `FormError` (it concerns the whole
   form, not one category).
4. **A4** — Edit entry (the "Ändern" next to the levels on the own profile) is GB-025; this ticket
   delivers the route.
5. **A5** — After a successful save in edit mode the screen does not announce anything itself; it
   navigates to the own profile `(app)/index` with the route parameter `notice=saved` (no personal
   data), where GB-025 shows and announces "Gespeichert." once (FR-4a of GB-025). Leaving without
   saving goes back without the parameter. In onboarding mode `["me"]` is invalidated and the guard moves to the next step.
6. **A6** — Texts are drafts (German, i18n keys `levelForm.*`); level descriptions are those of the
   discovery (assumption 1). Kübra reviews all in the PR.
7. **A7** — The same description text is used for the same level in all categories (D22).

## Texts (German)

| Key | Text |
|---|---|
| title onboarding / edit | Lass uns dein Fitnesslevel herausfinden / Level ändern |
| intro | Sag uns, wo du in deinen Sportarten gerade stehst. Mindestens eine Sportart brauchst du. Die anderen lässt du auf „Nicht bewertet“. |
| category labels (group names) | Bodybuilding · Boxen · Cardio · Kraft |
| option labels | Nicht bewertet · Einsteiger · Fortgeschritten · Profi |
| Einsteiger | Du bist neu in diesem Sport oder trainierst unregelmäßig und lernst noch die Grundtechnik. |
| Fortgeschritten | Du trainierst regelmäßig, beherrschst die Grundtechnik und trainierst selbstständig. |
| Profi | Du trainierst seit Langem intensiv, beherrschst auch fortgeschrittene Technik und trittst vielleicht bei Wettkämpfen an. |
| primary onboarding / edit / cancel | Weiter / Speichern / Abbrechen |
| at least one | Wähle mindestens eine Sportart. |
| loading / load error | Deine Angaben werden geladen … / Deine Angaben konnten nicht geladen werden. Prüfe dein Netz und versuche es erneut. |
| not saved offline | Nicht gespeichert. Keine Verbindung. Deine Angaben bleiben erhalten. Bitte versuche es erneut. |
| not saved generic | Nicht gespeichert. Bitte versuche es später erneut. |
| saved (shown and announced by GB-025, not by this screen) | Gespeichert. |
| summary row | {{category}}: {{level}} (for example "Boxen: Fortgeschritten") |

## Requirements

- **FR-1** — `model/level-form.ts` (pure, no React): `LevelFormState = Record<SportCategory, Level |
  "notRated">`; `emptyState()` (all `"notRated"`); `fromRatings(ratings)`; `toRequest(state)` →
  `PutLevelRatingsRequest` with only rated categories in the order of `SPORT_CATEGORIES`;
  `hasAtLeastOne(state)`. Categories and levels come from `@gymbro/shared`.
- **FR-2** — `LevelFormScreen` loads `GET /me/level-ratings` (authenticated, key
  `["level-ratings"]`). Loading → `StateView` loading ("Deine Angaben werden geladen …"); failure →
  `StateView` error with the load-error text and retry (A2); no form is shown in these states.
- **FR-3** — With the data loaded: `FormScreen` titled by mode (in onboarding mode with
  `StepHeader` of GB-008: `step: 3`, `total: 4`, label "Level angeben"; edit mode has none), the
  intro text, then four
  `CategoryLevelGroup`s in the order Bodybuilding, Boxen, Cardio, Kraft; each is a `ChoiceGroup`
  named by the category label with four options in the order Nicht bewertet, Einsteiger,
  Fortgeschritten, Profi; each level option shows its description as visible text at all times
  (also before selection); then the primary action and, in edit mode, "Abbrechen". The screen is
  one vertical scroll, no nested scrolling.
- **FR-4** — Initial state: `fromRatings(loaded)`; with no ratings every category is "Nicht
  bewertet". The initial state is taken once; refetches do not overwrite the user's changes.
  Selecting an option in one category does not change the others; selecting "Nicht bewertet" resets
  that category.
- **FR-5** — Submit with no category rated (A3): no request; summary `FormError` "Wähle
  mindestens eine Sportart." takes the accessibility focus (announced); the form state is kept.
- **FR-6** — Submit with one to four categories rated: `PUT /me/level-ratings` once with
  `toRequest(state)` (authenticated); the primary button is `loading` while pending; further
  presses send nothing. Success: invalidate `["me"]` and `["level-ratings"]`; edit mode navigates to
  `(app)/index?notice=saved` and makes no announcement of its own (A5).
- **FR-7** — Errors on save: `NetworkError` → `FormError` "not saved offline" with focus, state
  kept; `400` with `ratings` `AT_LEAST_ONE_REQUIRED` → the "at least one" `FormError`; any other
  error → `FormError` "not saved generic". A retry is possible by pressing the button.
- **FR-8** — Edit mode, leaving without saving ("Abbrechen", system back, header back): no request,
  nothing stored, previous ratings stay, no confirmation dialog. Onboarding mode has no cancel.
- **FR-9** — `LevelSummary` (props `ratings: LevelRating[]`): renders one row per rating in the
  order of `SPORT_CATEGORIES`, text "{{category}}: {{level}}" as a single text element (one
  accessible name per row), inside a list container (`role="list"`, rows `role="listitem"`);
  categories without a rating do not appear; an empty array renders nothing. It uses only theme
  tokens and the same i18n labels as the form.
- **FR-10** — Accessibility structure as in GB-008: the title is a `header` with focus on mount;
  each `ChoiceGroup` is a `radiogroup` named by its category with `radio` options whose accessible
  names are "label, description"; "Nicht bewertet" is a real option (role `radio`); no
  ticket-specific accessibility props override the kit.
- **FR-11** — The ratings live in component state until saved; nothing is stored on the device or
  logged.

## Acceptance criteria

All tests use `renderWithProviders` and `createMockApiClient`.

### Model (unit)

- **AC-1** — Given `emptyState()`, Then all four categories are `"notRated"` and `hasAtLeastOne`
  is false; given `fromRatings([{boxing,pro}])`, Then boxing is `"pro"` and the others
  `"notRated"`; given any state, `toRequest` returns only rated categories in the order
  bodybuilding, boxing, cardio, strength, regardless of the order of changes; `toRequest(empty)` is
  `{ratings: []}`; `hasAtLeastOne` is true as soon as one category has a level.

### Onboarding (story AC-1 to AC-7)

- **AC-2** — (AC-1) Given mode `onboarding` and `GET` answering `{ratings:[]}`, Then
  `getByRole("header",{name:"Lass uns dein Fitnesslevel herausfinden"})`, the intro ("Sag uns, wo du in
  deinen Sportarten gerade stehst. Mindestens eine Sportart brauchst du. Die anderen lässt du auf
  „Nicht bewertet“."), and four `radiogroup`s named
  "Bodybuilding", "Boxen", "Cardio", "Kraft" exist in this order, then `getByRole("button",{name:
  "Weiter"})`; no "Abbrechen"; focus on the title on mount; the text "Schritt 3 von 4: Level
  angeben" is visible above the title (GB-008 `StepHeader`); in mode `edit` no "Schritt" text
  exists.
- **AC-3** — (AC-2, AC-A2) Given each group, Then it has four `radio`s in the order "Nicht
  bewertet", "Einsteiger, <description>", "Fortgeschritten, <description>", "Profi, <description>"
  (names as in the texts table); "Nicht bewertet" is checked in every group at the start
  (`accessibilityState.checked`); pressing "Profi" in Boxen checks it and unchecks "Nicht bewertet"
  in that group only; exactly one radio per group is checked at any time.
- **AC-4** — (AC-3, AC-A1) Given the screen, Then the three descriptions are rendered as visible
  text in every group before any selection; the description of "Nicht bewertet" is absent.
- **AC-5** — (AC-4, AC-A5) Given all groups on "Nicht bewertet", When "Weiter" is pressed, Then no
  request is sent, "Wähle mindestens eine Sportart." is shown in a `FormError` (role `alert`,
  announced once) which has the accessibility focus, and all groups are unchanged.
- **AC-6** — (AC-5) Given Boxen "Fortgeschritten" and Kraft "Profi", When "Weiter" is pressed and
  the mock answers `200`, Then exactly one `PUT /me/level-ratings` with body `{ratings:[
  {category:"boxing",level:"intermediate"},{category:"strength",level:"pro"}]}` is sent; `["me"]`
  and `["level-ratings"]` are invalidated; with `GET /me` then mocked as
  `nextOnboardingStep:"profile"` the route ends at `(onboarding)/profile`; with all four rated, the
  body has four entries in contract order.
- **AC-7** — (AC-6) Given Boxen "Profi" and Cardio "Einsteiger", When Cardio is set back to "Nicht
  bewertet" and "Weiter" is pressed, Then the body contains only boxing; given Boxen is then also
  set back and nothing else is rated, the at-least-one error appears (AC-5).
- **AC-8** — (AC-7) Given `GET` answers `{ratings:[{boxing,pro},{cardio,beginner}]}`, Then Boxen
  "Profi" and Cardio "Einsteiger" are checked and the other two groups "Nicht bewertet"; given the
  user changed Kraft before a refetch returns, the user's change is kept.
- **AC-9** — (edge) Given all four categories at the same level and at four different levels, Then
  both save without any plausibility error.

### Edit (story AC-8 to AC-11)

- **AC-10** — (AC-9) Given mode `edit` with saved ratings, Then the title is "Level ändern", the
  saved levels are checked, the button is "Speichern" and "Abbrechen" exists; when ratings are
  changed, added and removed and "Speichern" is pressed, one `PUT` with the full new set is sent, no
  `announceForAccessibility` call is made, and the route becomes `(app)/index` with the parameter
  `notice=saved` (no other parameter; the visible and announced text is tested in GB-025 AC-5a);
  removing the last rated category and
  saving shows the at-least-one error and sends nothing.
- **AC-11** — (AC-10) Given five saves in a row, Then each sends one request and succeeds; no limit
  text, delay or disabled state appears beyond the pending request.
- **AC-12** — (AC-11) Given changed ratings, When "Abbrechen" or the system back is used, Then no
  request is sent and the screen goes back without the `notice` parameter; reopening shows the saved ratings.

### Errors and states

- **AC-13** — (edge) Given the load is pending, Then `StateView` loading "Deine Angaben werden
  geladen …" with `busy`; given the load fails (`NetworkError`, `500`), Then the load-error text, a
  button "Erneut versuchen", no groups and no primary button; retry refetches once and shows the
  form when it succeeds.
- **AC-14** — (edge) Given save fails with `NetworkError`, Then "Nicht gespeichert. Keine
  Verbindung. Deine Angaben bleiben erhalten. Bitte versuche es erneut." with focus, all group states
  unchanged, the button enabled; a second press with a succeeding mock saves; given `500`, "Nicht
  gespeichert. Bitte versuche es später erneut."; given `400` `ratings` `AT_LEAST_ONE_REQUIRED`, the
  at-least-one text.
- **AC-15** — (edge, double tap) Given a pending save, When the button is pressed three times, Then
  one request is sent and the button is busy and disabled.

### LevelSummary (story AC-13, AC-14 display)

- **AC-16** — Given `ratings=[{strength,pro},{boxing,intermediate}]`, Then a list with two items
  appears, in the order Boxen, Kraft, named "Boxen: Fortgeschritten" and "Kraft: Profi" (single
  accessible name each); Bodybuilding and Cardio do not appear anywhere; given `[]`, nothing is
  rendered; given all four, four rows in contract order.
- **AC-17** — Given `LevelSummary` at font scale 2, Then no fixed height or width exists, long rows
  wrap, and the a11y helper reports no violation.

### Accessibility and cross-cutting

- **AC-18** — (AC-A1, AC-A2, AC-A3, AC-A4) Given the screen at font scale 2 in the states loading,
  load error, initial, rated, at-least-one error, save error and busy, in both modes, When the a11y
  helper of GB-008 runs, Then no violation: every `radio` and button has a role and a non-empty name
  that contains its visible label, `minHeight` and `minWidth` at least 48, no fixed `height`,
  `width` or `numberOfLines`, no `allowFontScaling={false}`; there is exactly one vertical scroll
  container.
- **AC-19** — (AC-A3) Given focus on a radio, Then the 3 px focus ring of GB-008 shows; the
  selected radio shows the check icon; the selected state is therefore visible by more than colour.
- **AC-20** — Given the routes `(onboarding)/levels` and `(app)/levels`, Then each contains only an
  import and a default export rendering `LevelFormScreen` with the right `mode`, no string
  literals; GB-007 AC-18 passes.
- **AC-21** — Given the source, Then no `.tsx` contains a hard-coded user-visible string, colour
  literal, `allowFontScaling={false}` or import from another feature; the feature exports
  `LevelFormScreen`, `LevelSummary` and the model only through `index.ts`; every text of the table
  exists in the i18n file; `npm run lint -w @gymbro/mobile` and `npm test -w @gymbro/mobile` exit 0;
  no new dependency.
- **AC-22** — Given a full run, Then no `console.*` call, storage mock write or thrown message
  contains a rating or a token.

## Edge cases

| Case | Expected |
|---|---|
| Nothing rated | Blocked with text, focus on the message (AC-5) |
| One to four rated, equal or different levels | Valid (AC-6, AC-9) |
| Level lowered or category removed | Allowed, no reason asked (AC-7, AC-10) |
| Saving fails offline | Message, entries kept (AC-14) |
| Double tap on save | One request (AC-15) |
| Small screen, 200 % font | One scroll, nothing cut off (AC-18) |
| Saved ratings fail to load | Retry state; no way to overwrite blindly (AC-13) |
| Leaving in onboarding and returning | Guard returns here; saved ratings shown (AC-8) |
| Fit of the generic texts for Cardio | Known risk (story assumption 3); texts are i18n keys |
| Screen reader, switch control, landscape | Per ACs; device rendering is part of the pre-release audit |
| Reduce motion | No animation |

## Quality requirements

- **Accessibility (WCAG 2.1 AA / BFSG):** 1.3.1 / 4.1.2 each category is a labelled single-choice
  group and each level an option with its description and checked state (AC-3, AC-4); "Nicht
  bewertet" is a real labelled option (AC-3); 1.4.1 selected state by check icon plus `checked`
  (AC-19); 1.4.3 token contrast (GB-008); 1.4.4 / 1.4.10 200 % font and no fixed sizes (AC-18);
  2.1.1 / 2.4.7 operable by keyboard and switch with visible focus (AC-18, AC-19); 2.4.3 order and
  focus (AC-2); 2.5.3 label in name; 2.5.5-equivalent 48 touch size (AC-18); 3.3.1 / 3.3.3 the
  at-least-one error is text, announced and focused (AC-5); 4.1.3 status "Gespeichert."
  announced once, by the profile (AC-10, GB-025 AC-5a). Automated a11y check on every state.
- **Security:** only authenticated calls; no user id sent; nothing stored on the device.
- **Privacy (GDPR):** ratings are profile data: component state only until saved, not logged
  (AC-22); the summary shows only rated categories (AC-16).
- **Performance:** the screen renders in under 300 ms in the Jest environment (pass bound 1 s);
  changing one category re-renders only that group (render-count test).
- **Compatibility:** iOS and Android, Expo SDK 58, German only.

## Out of scope

- The entry from the profile and the profile screen (GB-025); the swipe filter and viewing others'
  levels (M2); the API (GB-014).
- Computed levels, quizzes, more categories or levels, category-specific texts, history, free text.
- Real API calls, Maestro flows, HTML preview and visual polish.
- Pre-release manual accessibility audit.

## Test expectations

- Unit: `model/level-form` (AC-1).
- Component tests (RNTL, `renderWithProviders`, mocked API client, mocked `AccessibilityInfo`,
  router utilities for the guard redirect): AC-2 to AC-19, AC-22.
- File and command checks: AC-20, AC-21. Each test name contains its AC id.
- No manual tests.

## Changelog

- 2026-12-11: aligned with Kübra's wording / preview round 2 (onboarding title, intro and at-least-one error reworded: A5, texts table, FR-5, AC-2, AC-5; edit save navigates to `(app)/index?notice=saved` instead of announcing: A5, FR-6, AC-10, AC-12).
- 2026-12-11: aligned with preview findings (onboarding mode uses `StepHeader` "Schritt 3 von 4", FR-3, AC-2).
