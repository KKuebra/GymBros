# Preview notes: Gym membership (choose gym, Wellpass checkbox)

> Written by the ux-designer. Preview: `docs/features/gym-membership/preview/index.html` (one file,
> no external requests). Spec: GB-022 (German copy from its text table, 1:1). Backlog: D3, D19, D24,
> D25. Layout reference `docs/shared/reference/jim-bro.html` was used for the single-choice rows, step
> header and form screen only; no content, colours or fonts.

## Screens and flow

URLs per state, for example `#screen=gym-onboarding&state=gym-required`. The "Vorschau-Werkzeug"
panel (marked "Nicht Teil des Produkts") switches screen, state, 200 % text and simulated link
failures, and logs announcements.

1. Onboarding "Wo trainierst du?" (step 2 of 4) → choose a gym (one at a time), optional Wellpass → "Weiter" → saving → Onboarding step 3 (stub, GB-023).
2. "Weiter" without a gym → error summary (focus) and group error "Bitte wähle dein Studio." → choose → "Weiter".
3. Profile (stub, GB-025) → "Studio und Wellpass ändern" → Edit screen with saved values → "Speichern" → Profile with "Gespeichert." / "Abbrechen" or "Zurück" → Profile, nothing saved, no dialog (D24, A2).
4. Gym missing: hint "Dein Studio fehlt? Die Liste wird von Hand gepflegt." with link "Kontakt aufnehmen" (opens the contact page outside the app; no form).
5. The account preview links to this preview from its step-2 stub.

Gym names are placeholders (D25), invented here, not real brands.

## Components (Atomic Design, mapped to the GB-008 form kit)

| Level | Component | Status | Note |
|---|---|---|---|
| atom | Button (`primary`, `secondary`, loading) | GB-008 | "Weiter" / "Speichern" is the only yellow action |
| atom | TextLink with external icon | GB-008 (+ `external`, see mismatch 3) | "Kontakt aufnehmen" |
| molecule | ChoiceGroup | GB-008 | `radiogroup` named "Dein Studio"; row = name, location label (always visible), mark on the right; selected = yellow ring, yellow-filled mark with check icon |
| molecule | CheckboxField | GB-008 | "Ich nutze Wellpass", unticked at first; explanation visible text and linked with `aria-describedby` |
| molecule | FormError | GB-008 | summary, takes focus |
| molecule | StepHeader | **new** (not in GB-008, see mismatch 1) | "Schritt 2 von 4: Studio wählen" plus bar; shown in onboarding only |
| organism | StateView (loading skeleton, error with "Erneut versuchen", empty) | GB-008 | the form is not shown in these states |
| organism | MissingGymHint | feature (`features/gym-membership/components`) | text plus link, shown with the list and in the empty state |
| template | FormScreen | GB-008 | |
| screen | GymChoiceScreen (`mode` onboarding / edit) | feature | one screen for both routes |
| stub | Profile, Onboarding step 3 | placeholders | GB-025, GB-023 |

## States

- Default onboarding: nothing selected, Wellpass off. Selected (g2 plus Wellpass on).
- Edit: preloaded with the saved gym and Wellpass; the title differs; "Abbrechen" exists, no step header.
- Gym required (error), saving (busy, double press ignored), not saved offline, not saved generic, gym no longer in the list (selection cleared).
- List loading (skeleton, text "Studios werden geladen …"), list failed (error plus retry, no form), list empty (text, retry, missing-gym hint).
- Very long names (a 100-character name and a long location label) wrap completely; also test with "Große Schrift (200 %)".
- Link could not be opened (live-region text).
- Success: onboarding moves on; edit shows "Gespeichert." on the profile.
- Disabled: none. The primary button is never disabled for a missing choice; it explains in text instead (AC-3).

## Accessibility (BFSG / WCAG 2.1 AA)

- **Contrast:** styleguide pairs only: border 3.5:1 on `surface`, yellow ring on `surface` 14.8:1, check icon black on yellow 16.6:1, secondary text 8.9:1.
- **Selected is not colour alone:** check icon in the filled mark, thicker border, and native `checked` (announced "ausgewählt").
- **Targets:** rows at least 64 high; the checkbox row, buttons and link at least 48.
- **Keyboard:** native radios, so Tab enters the group and arrow keys move the selection; the checkbox toggles with Space; the focus ring (3 px, 2 px offset) surrounds the whole row (`:has(:focus-visible)`, needs a current browser) and the checkbox.
- **Focus order:** title, error summary (if any), gym group, missing-gym hint and link, Wellpass checkbox, primary, "Abbrechen". On screen change focus goes to the `h1`; after a failed submit or a save error to the summary.
- **Screen reader:** each radio reads "Platzhalter-Studio Nord, Innenstadt-Nord, Optionsfeld, nicht ausgewählt" (name, location, state; a hidden ", " separates them). The checkbox reads "Ich nutze Wellpass, Kontrollkästchen, nicht aktiviert" followed by the explanation as its description.
- **Errors:** text with icon; group marked `aria-invalid` and linked by `aria-describedby`; the group error is not a live region of its own, the summary announces it once.
- **Status:** "Gespeichert.", the link error and the loading and error state texts are announced through live regions.
- **Wellpass explanation** is body-size text (16, not the 14 caption size) because it is a consent-like decision.
- **Reduce motion:** spinner and press animation are removed.
- **Checks done:** keyboard order by DOM reading, headless Chrome render of all screens without script errors, visual check at normal and long-name states. **No automated axe run** (no approved axe package). Manual screen reader test is part of the pre-release audit.

## Styleguide changes

Component inventory (section 10) and changelog (v1.3, patterns only). No new token or colour.

## Assumptions

1. Step header "Schritt 2 von 4" follows D19 (verify, gym, levels, profile); not in GB-022.
2. "Studio und Wellpass ändern" is the profile entry text (GB-025 owns it).
3. The profile shows a visible "Gespeichert." status after an edit save, with an announcement.
4. Placeholder gyms, including one very long name, for layout only.

## Mismatches with the specs

1. **Step header is missing in GB-022 and GB-008** (same as account notes). Recommendation: add `StepHeader` to GB-008 and one line to GB-022 FR-2 (onboarding mode only).
2. **"Gespeichert." is only announced in GB-022 A4**, then the screen closes. The preview also shows it as visible text on the profile, because sighted users otherwise get no confirmation. Recommendation: GB-025 (profile) shows a status notice from a route parameter, no personal data; or accept announcement only.
3. **External link icon:** `TextLink` has no `external` option in GB-008 (same as account).
4. **Empty state:** GB-008 `StateView` empty takes a `title`; GB-022 gives none, so the preview shows the message only. Fine, title is optional.
5. **Retry in the empty state:** GB-022 FR-1 asks for the retry button there; kept.

## Open questions

1. Visible "Gespeichert." after edit (mismatch 2): recommendation show it, and let GB-025 own the notice.
2. Gym options as selectable rows with a mark on the right (taken from the draft's single-choice rows): no change needed unless Kübra wants a dropdown; recommendation keep rows, since 3 start gyms fit and rows are most accessible.

## Decision

No approval gate (D15). Kübra reviews this preview in the PR.
