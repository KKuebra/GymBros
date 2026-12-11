# Preview notes: Profile (setup, own profile, edit, how others see you)

> Written by the ux-designer. Preview: `docs/features/profile/preview/index.html` (one file, no
> external requests, open with a double-click). Specs: GB-024 (setup), GB-025 (own profile and edit).
> Backlog: D15-D25, especially D23 (name 1-30 characters, exactly one mandatory photo, replace only,
> no bio). Styleguide v1.4 (sections 10-11). `docs/shared/reference/jim-bro.html` was used for layout
> and interaction patterns only (profile card, photo frame, edit form); no content, colours or fonts.

## Screens and flow

Every state has a URL, for example `#screen=setup&state=photo-required`. The "Vorschau-Werkzeug" panel
(outside the phone, marked "Nicht Teil des Produkts") switches screen, state and 200 % text and lists
the announcements a screen reader would make.

1. Onboarding step 4 "Dein Profil" (GB-024): enter display name → choose photo ("Foto aufnehmen" or "Aus Galerie wählen", simulated) → "Speichern" → uploading → Own profile.
2. Setup, name or photo missing → "Speichern" → `FormError` summary with focus, field errors, entries kept ("Bitte gib einen Anzeigenamen ein.", "Bitte wähle ein Foto.").
3. Setup, permission denied (camera / gallery / both) → `PermissionHint`, the other source stays usable; both denied → alert plus "Einstellungen öffnen".
4. Own profile "Mein Profil" (GB-025) → "Name und Foto ändern" → edit screen → "Speichern" → Own profile with the visible notice "Gespeichert." (state `home` / `saved`).
5. Edit → "Abbrechen" → Own profile, nothing sent, no notice.
6. Own profile → "Studio ändern" (gym-membership preview), "Level ändern" (level-form preview), "Einstellungen" (account preview). Those previews return here.
7. Own profile → "So sehen andere dich" screen (reference for M2, not in GB-024/025): photo, display name, gym name and location, levels. **Not shown:** Wellpass, age, birth date, email.
8. Own profile loading and load error (retry); photo not loadable (text instead of image after one automatic retry).

## Components (Atomic Design)

`shared/ui` does not exist yet; "reused" means planned by GB-008 and used here as specified.

| Level | Component | Status | Note |
|---|---|---|---|
| atom | Button (`primary`, `secondary`; loading, disabled) | reused (GB-008) | |
| atom | Logo (with the two swoosh arcs), TextLink | reused | |
| atom | Avatar / photo frame (4:5, neutral grey silhouette placeholder) | **new** | placeholders only, no real people; `role="img"`, name "Profilfoto von {name}" |
| molecule | StepHeader "Schritt 4 von 4: Profil" | reused (GB-008) | |
| molecule | TextField (hint, counter "n/30") | reused, counter is **new** | counter text linked via `aria-describedby` |
| molecule | PhotoPicker (frame, status text, two buttons) | **new** | status "Kein Foto gewählt." / "Foto gewählt." as live region |
| molecule | PermissionHint | **new** | text plus "Einstellungen öffnen" |
| molecule | PrivacyNote | **new** | visible text on setup |
| molecule | FormError, ListRow, LevelSummary | reused (GB-008, level-form) | |
| organism | ProfileSummary (photo, name, gym row, levels, actions) | **new** (feature-local) | |
| organism | StateView | reused | |
| template | FormScreen | reused | |

## States

- Setup: empty, field errors (name, photo, both), name too long (31), name with control characters, photo chosen (portrait, landscape, square), permission denied (3 variants), settings could not be opened, server errors (format, size, not processable), uploading, offline, generic error, rate limit (20 minutes, 45 seconds).
- Edit: default (saved values), name errors, new photo chosen, permission, uploading, partial (photo saved, name not), offline, generic, rate limit.
- Own profile: default, "Gespeichert." notice, Wellpass Ja / Nein, very long names and gym name (wrapping), loading, load error, photo error.
- Controls: default, focus, pressed, disabled, loading.

## Accessibility (BFSG / WCAG 2.1 AA)

- Name field: visible label, hint "1–30 Zeichen", counter text "6/30" (not only a bar), errors with icon and text via `aria-describedby`, `aria-invalid`.
- Photo is mandatory but there is no remove control; replacing is the only change (D23).
- The photo has an accessible name ("Profilfoto von {name}", or "Profilfoto" with an empty name); the user is never asked for alt text. The empty frame is decorative (`aria-hidden`), the status text carries the meaning.
- "Gespeichert." is a `role="status"` notice with check icon and text; "Foto gewählt." is announced once.
- Errors take focus (`FormError`, `role="alert"`); entries are kept on every error.
- Focus order setup: step text, title, privacy text, name, "Dein Foto" heading, status, camera button, gallery button, "Speichern". Own profile: notice, photo, name, "Name und Foto ändern", "Studio ändern", "Level ändern", "Einstellungen".
- Touch targets at least 44 px; focus ring 3:1; text pairs from styleguide section 4. Long names wrap, nothing is cut off at 200 % text.
- Check performed: manual reading of markup and JS syntax check. **No axe run** (not approved yet; see open questions).

## Copy deviations from GB-024 / GB-025

None. All texts are 1:1 from the specs. Only addition: the reference screen "So sehen andere dich" uses the display name as `h1` and the section headings "Studio" and "Level"; its copy is not in a spec (belongs to M2).

## Spec mismatches to resolve

- The "So sehen andere dich" screen is not covered by GB-024 or GB-025. It is shown as reference for M2; the privacy rule (no Wellpass, no age) is a proposal for that feature.
- The link "Einstellungen" is a row with chevron in the preview; GB-025 says `link`. Same behaviour, only the look differs (a row is easier to hit than a plain text link).

## Assumptions

- Camera and gallery are simulated by buttons that "choose" a placeholder photo; the system pickers are not drawn.
- The gym row shows "Platzhalter-Studio Nord, Innenstadt-Nord" (neutral placeholder, no real brand).
- Photo shapes: the frame is fixed at 4:5; other aspect ratios are shown fully inside the frame (`contain`), per GB-024.

## Styleguide changes

None new in this ticket (avatar placeholder and counter use existing tokens).

## Open questions

1. Public view: may it show the gym name only (no location)? Recommendation: keep name plus location, it helps recognise the right studio.
2. Axe check: may `@axe-core/cli` be used for the previews? Recommendation: yes, dev-only.

## Decision

Preview approved by Kübra on <YYYY-MM-DD>.
