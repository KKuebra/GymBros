# Preview notes: Level form (onboarding step 3 and "Level ändern")

> Written by the ux-designer. Preview: `docs/features/level-form/preview/index.html` (one file, no
> external requests, open with a double-click). Spec: GB-023. Backlog: D2, D19, D22. Styleguide v1.4
> (tokens, sections 10-11). `docs/shared/reference/jim-bro.html` was used for layout and interaction
> patterns only (option cards, step header); no content, colours or fonts were taken.

## Screens and flow

Every state has a URL, for example `#screen=levels-onboarding&state=none-error`. The "Vorschau-Werkzeug"
panel (outside the phone, marked "Nicht Teil des Produkts") switches screen, state and 200 % text and
lists the announcements a screen reader would make.

1. Onboarding step 3 "Lass uns dein Fitnesslevel herausfinden" (everything "Nicht bewertet") → rate at least one sport → "Weiter" → saving → Onboarding step 4 (stub, "Dein Profil", links to the profile preview).
2. Same screen, nothing rated → "Weiter" → `FormError` "Bewerte mindestens eine Sportart." with focus, selections kept.
3. Same screen, save fails (offline / server) → `FormError` with focus, selections kept, button enabled again.
4. Own profile (stub of GB-025) → "Level ändern" → edit screen "Level ändern" with the saved levels checked → "Speichern" → back on the profile with the visible notice "Gespeichert." (state `profile` / `saved`).
5. Edit screen → "Abbrechen" → profile, nothing sent, no notice.
6. Edit screen → remove all ratings → "Speichern" → same "at least one" error (D2).
7. Loading and load-error states of both modes (retry button).

## Components (Atomic Design)

`shared/ui` does not exist yet; "reused" means planned by GB-008 and used here as specified.

| Level | Component | Status | Note |
|---|---|---|---|
| atom | Button (`primary`, `secondary`; loading) | reused (GB-008) | "Weiter" / "Speichern" / "Abbrechen" |
| atom | Logo (with the two swoosh arcs) | reused (account preview) | styleguide section 8 |
| atom | TextLink | reused | "Zurück" |
| molecule | StepHeader "Schritt 3 von 4: Level angeben" | reused (GB-008) | onboarding only, none in edit mode |
| molecule | FormError | reused (GB-008) | `role="alert"`, takes focus |
| molecule | ChoiceGroup (radiogroup, four options) | **new** | option card: radio + name + always-visible description + check mark on the selected one |
| molecule | LevelSummary | **new** (used by GB-025) | `role="list"`, one text per row "Boxen: Fortgeschritten" |
| organism | CategoryLevelGroup | **new** (feature-local) | `h2` category name + ChoiceGroup |
| organism | StateView (loading skeleton / error + retry) | reused (GB-008) | |
| template | FormScreen | reused (GB-008) | |

## States

- Option: unselected, selected (filled radio, border, check mark), focus (ring), pressed.
- Screen: default (nothing rated), partially rated, all rated, nothing rated error, saving (button `loading`, `aria-busy`, further presses ignored), offline error, generic error, loading, load error.
- Profile stub: default, "Gespeichert." notice (icon plus text, `role="status"`).

## Accessibility (BFSG / WCAG 2.1 AA)

- Radio semantics: each category is a `radiogroup` named by its `h2`; native `<input type="radio">`, so arrow keys move inside a group and Tab moves between groups.
- Selection is shown by radio fill, thicker border **and** a check mark, never by colour alone.
- Level descriptions are always visible text (also before selecting). Accessible name of an option: "Einsteiger, Du bist neu ...". "Nicht bewertet" has no description.
- Option cards are at least 44 px high; the whole card is the click target.
- Focus on the `h1` on screen change; on a failed save the `FormError` takes focus.
- Focus order: (logo / back), step text, title, intro, Bodybuilding, Boxen, Cardio, Kraft, primary button, "Abbrechen" (edit).
- "Gespeichert." is a `role="status"` live region plus visible icon and text.
- Contrast uses the styleguide pairs (white on black 21:1, yellow on black 15.4:1, text-secondary pairs as listed in section 4).
- Check performed: manual reading of the markup and JS syntax check. **No axe run** (the tool is not approved in this project yet; open point below).

## Copy deviations from GB-023 (Kübra's wording rule, 2026-12-11)

| Key | Spec text | Preview text | Reason |
|---|---|---|---|
| title onboarding | "Wie gut bist du?" | "Lass uns dein Fitnesslevel herausfinden" | never open the level question with "how good are you" |
| intro | "Bewerte dich in den Sportarten, die du machst. Mindestens eine Sportart brauchst du. Die anderen lässt du auf „Nicht bewertet“." | "Sag uns, wo du in deinen Sportarten gerade stehst. Mindestens eine Sportart brauchst du. Die anderen lässt du auf „Nicht bewertet“." | "Bewerte dich" sounded like a self-judgement; same intent |

All other texts (levels, descriptions, buttons, errors, loading) are 1:1 from the spec. The gym-membership preview stub of step 3 was changed to the same title.

## Spec mismatches to resolve

- GB-023 (texts table, FR-2, AC-2: `getByRole("header",{name:"Wie gut bist du?"})`) still carries the old title and intro. The spec must be updated to the new copy; I did not edit the spec.
- The error "Bewerte mindestens eine Sportart." keeps "Bewerte"; it is an instruction, not a judgement. Say if it should read "Wähle mindestens eine Sportart."

## Assumptions

- The profile page in this preview is a stub (GB-025 is in the profile preview); only the "Gespeichert." notice is shown here.
- Descriptions are shown for every category in every case (D22: same text everywhere), which makes the screen long (about four screens of scrolling at 390 px). Acceptable for four categories; if too long, the descriptions could collapse for unselected levels, but that would break "visible before selection" (A-criteria), so I did not.

## Styleguide changes

None new in this ticket (logo rule of 2026-12-11 is already recorded in sections 0 and 8, v1.4).

## Open questions

1. Should the error read "Wähle mindestens eine Sportart." instead of "Bewerte ..."? Recommendation: yes, same wording family as the new intro, but it is cosmetic.
2. Axe check: may `@axe-core/cli` be used for the previews? Recommendation: yes, dev-only, no runtime impact.

## Decision

Preview approved by Kübra on <YYYY-MM-DD>.
