# Preview notes: Account (sign-up, sign-in, reset, settings, deletion)

> Written by the ux-designer. Preview: `docs/features/account/preview/index.html` (one file, no
> external requests, open it with a double-click). Specs: GB-019, GB-020, GB-021 (German copy is taken
> from their text tables 1:1). Backlog: D16, D19, D20, D21. Styleguide v1.2 (tokens, section 11).
> Layout reference `docs/shared/reference/jim-bro.html` was used for layout and interaction patterns
> only (form screen, password show/hide, status notice, step header, two-step destructive flow); no
> content, colours or fonts were taken.

## Screens and flow

Every state has a URL, for example `#screen=verify&state=code-invalid`. The "Vorschau-Werkzeug"
panel (outside the phone, marked "Nicht Teil des Produkts") switches screen, state, 200 % text and
simulated link failures, and lists the announcements a screen reader would make.

1. Sign-up (GB-019) → valid form → loading → Verify email → code `123456` → Onboarding step 2 (stub; links to the gym-membership preview).
2. Sign-up → under 18 (birth date less than 18 years ago) → "Nur für Erwachsene" → "Zurück" → empty sign-up form. Nothing typed is kept (D20).
3. Sign-up → "Schon ein Konto? Anmelden" → Sign-in.
4. Sign-in → valid → Profile (stub). Wrong password `falsch12345` → one credentials error. Email containing `unbestaetigt` → Verify email with the "noch nicht bestätigt" intro and resend enabled at once.
5. Sign-in → "Passwort vergessen?" → Forgot password → "Code senden" → Reset password → code `123456` + new password → Sign-in with the status "Dein Passwort wurde geändert."
6. Profile (stub, GB-025) → "Einstellungen" → Settings → "Abmelden" → Sign-in.
7. Settings → "Passwort ändern" (Should) → success state with "Zurück zu den Einstellungen".
8. Settings → "Konto löschen" → explanation + password → "Konto endgültig löschen" → Sign-in (announcement "Dein Konto wurde gelöscht."). "Abbrechen" → Settings, nothing sent.

Test values are listed in the tool panel (right code `123456`, wrong password words).

## Components (Atomic Design, mapped to the GB-008 form kit)

`data-component` attributes in the HTML carry the same names. `shared/ui` does not exist yet, so
"reused" means: planned by GB-008 and used here as specified.

| Level | Component | Status | Where / note |
|---|---|---|---|
| atom | Button (`primary`, `secondary`, `destructive`; loading, disabled) | GB-008 | `destructive` = `status.error` fill, black text (7.56:1); not counted as the yellow action |
| atom | TextLink (in-app and "opens in browser" with icon) | GB-008 | external links show an icon and open outside the app |
| atom | Heading, BodyText | GB-008 | one `h1` per screen, section `h2` in settings |
| molecule | TextField | GB-008 | label above, hint, error with icon and text, `aria-describedby`, `aria-invalid` |
| molecule | PasswordField | GB-008 | visible "Anzeigen"/"Verbergen", accessible name "Passwort anzeigen" (label in name) |
| molecule | CheckboxField | GB-008 | terms checkbox, never pre-ticked; box with check icon |
| molecule | FormError | GB-008 | `role="alert"`, takes focus, list of field messages |
| molecule | CodeField | feature (`features/account/components`) | `TextField` with `one-time-code`, numeric keyboard, spaces and hyphens stripped |
| molecule | BirthDateField | feature | `role="group"` with label, hint and **one** error for Tag/Monat/Jahr; three text fields, digits only, no auto-advance |
| molecule | TermsAcceptance | feature | `CheckboxField` plus two links "… lesen" |
| molecule | StepHeader ("Schritt x von y" + bar) | **new** (not in GB-008) | progress as text and bar (styleguide section 11); see mismatch 1 |
| molecule | ListRow (settings rows, chevron or external icon) | **new** | whole row is the target, 48 high; danger variant in `status.error` with text |
| molecule | Status notice (`role="status"`, icon + text) | covered by GB-008 text patterns | used for "Passwort geändert", "Neuer Code gesendet" |
| organism | UnderageNotice | feature | title, text, one button |
| template | FormScreen | GB-008 | brand header or "Zurück", title, `FormError` above fields, actions last |
| screen | SignUp, VerifyEmail, SignIn, ForgotPassword, ResetPassword, Settings, ChangePassword, DeleteAccount | feature | one per route |
| stub | Profile, Onboarding step 2 | placeholders | belong to GB-025 and GB-022; marked with a dashed box |

## States

- Sign-up: default (empty), validation errors (summary with the field messages, each field marked), loading, offline, server error, rate limit (14 minutes and 45 seconds), terms outdated, link could not be opened.
- Under 18: full-screen notice.
- Verify: default (resend waiting, with static reason text), resend possible, from sign-in, `CODE_INVALID` (the single code error), format error, checking code (loading), resend loading, resent (status text), offline, server error, rate limit.
- Sign-in: default, required fields missing, wrong credentials (one text, no hint which part), loading, offline, server error, rate limits, "password changed" notice.
- Forgot: default, invalid email, loading, offline, server error, rate limits. Reset: default, resend possible, `CODE_INVALID`, format error, password too common, loading, resend loading, resent, offline, server error, rate limit.
- Settings: default, link could not be opened, signing out (busy). Change password: default, validation errors, current password wrong, new password too common, loading, success, server states. Delete: default, empty password, wrong password ("Es wurde nichts gelöscht."), loading, offline (the special "Wir wissen nicht, ob dein Konto gelöscht wurde" text of GB-021), server error, rate limit.
- Empty (no data) does not apply to these screens. Offline is the simulated `NetworkError`.
- Large text: "Große Schrift (200 %)" in the tool panel.

## Accessibility (BFSG / WCAG 2.1 AA)

- **Contrast:** only styleguide section 3 pairs (text 6.75:1 and better on `surface`, borders 3.5:1 and better, yellow 13:1 and better). No new colours.
- **Targets:** every control has `min-height` and `min-width` 48 (the show/hide button is 96 wide, link rows 48 high). The visually hidden native checkbox is overlaid by the whole row.
- **Focus:** one 3 px `focus` ring with 2 px offset on every control (`:focus-visible`). On a screen change focus moves to the `h1` (`tabindex="-1"`, no ring needed because it is not operable); after a failed submit it moves to the `FormError` summary; after a single-field server error (wrong code, wrong password) the error text is announced as an alert and focus goes to the submit button so the user can retry (see the `data-autofocus` marks).
- **Focus order:** follows the visual order: brand or "Zurück", step header, title, status or error summary, fields top to bottom, primary action, secondary action, links.
- **Errors:** text with an error icon and a 2 px border, never colour alone. Linked through `aria-describedby` and `aria-invalid`. Summary at the top with `role="alert"` on submit; single-field errors announce on their own (`role="alert"`) only when there is no summary, so nothing is read twice.
- **Status messages:** resent, password changed, link error, deletion confirmed are announced through live regions without moving focus; the tool panel logs them.
- **Resend wait (A5):** no countdown. The disabled button has a static reason text ("Du kannst in etwa einer Minute …") that is linked with `aria-describedby`. The preview switches to "resend possible" by state only. Native `disabled` in the HTML drops the button from the tab order; in the app the element stays reachable by screen reader with `accessibilityState.disabled`.
- **Birth date:** group with a visible hint, one error for the group, `autocomplete="bday-*"`. Three text fields, numeric keyboard, not a date picker.
- **Terms:** not pre-ticked; both links reachable before accepting, with the external-link icon plus text.
- **Delete account:** the consequence is stated in text before the field, the destructive button is separated from "Abbrechen", its label names the result ("Konto endgültig löschen"), the sign-out button and the delete row are separated by space (styleguide section 11 conflict "log-out and deletion next to each other").
- **Screen reader texts:** password toggle "Passwort anzeigen" / "… verbergen"; step header "Schritt 1 von 4: E-Mail bestätigen"; external links "Nutzungsbedingungen lesen" (icon hidden, hint in the tool log only).
- **Reduce motion:** `prefers-reduced-motion` removes the spinner rotation and the press scale.
- **Checks done:** keyboard pass by reading the DOM order and tab stops of each screen; rendering checked in headless Chrome (all screens load, no script errors, `h1` per screen). **No automated axe run:** no axe package is approved or installed in the repo, so it was not run. Needs an axe run once `@axe-core/playwright` is approved (testing skill).

## Styleguide changes

Component inventory (section 10) and changelog updated (v1.3, patterns only). No new token, colour or
rule.

## Assumptions

1. Onboarding progress (D19) is shown as "Schritt x von 4" with a bar on the four onboarding screens: 1 E-Mail bestätigen, 2 Studio wählen, 3 Level angeben, 4 Profil. The specs do not list it.
2. Under 18 is decided by the preview "server" from the entered date; the real app leaves it to the API (GB-019 A1).
3. The "Einstellungen" entry on the profile is a stub for GB-025 (GB-021 A1).
4. Test values (code `123456`) exist only in the preview.

## Mismatches with the specs (for the architect and product-owner)

1. **Step header is not in GB-019, GB-022 or GB-008.** D19 asks for onboarding progress and styleguide section 11 lists the pattern, but no ticket builds a `StepHeader`. Recommendation: add `StepHeader` to GB-008 (new molecule, props `step`, `total`, `label`) and one line to FR-9 of GB-019 and FR-2 of GB-022.
2. **Deletion has no visible confirmation** (GB-021 A3: announcement only, the guard shows sign-in). Sighted users see only the sign-in screen. Recommendation: pass `notice=account-deleted` like the password reset notice (GB-020 A4) and show "Dein Konto wurde gelöscht." as a status; it carries no personal data. The preview announces only (as specified).
3. **Reason text only while waiting.** The preview shows the resend reason text only while the button is disabled (verify and reset), and hides it when the button is enabled (also on the verify screen opened from sign-in, GB-020 FR-6). GB-008 `disabledReason` already behaves like this; tests should assert the text is gone when enabled.
4. **Settings "Konto löschen" is a row, not a button** (GB-021 FR-1 role `link`). Kept as specified; it is red text plus chevron, so it is told apart by text and position, not colour alone.
5. **Terms and privacy links** show an "opens outside the app" icon. GB-008 `TextLink` has no such prop. Recommendation: add `external` to `TextLink` (icon plus accessible hint "öffnet im Browser").

## Open questions

1. Mismatch 2 (visible deletion notice): recommendation yes, as above, small change in GB-020/GB-021.
2. Mismatch 1 (StepHeader): recommendation add it to GB-008 now, since GB-022, GB-023 and GB-024 also need it.

## Decision

No approval gate (D15). Kübra reviews this preview in the PR.
