---
ticket_id: GB-019
feature: account
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-007, GB-008]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-019 — Sign-up and verify-email screens

> Sources: `docs/features/account/story.md` (AC-1 to AC-11, AC-A1 to AC-A4, edge cases),
> `design.md` ("Frontend", "UI structure", API contract of `POST /v1/accounts`,
> `/v1/accounts/email-verification`, `/v1/accounts/email-verification/code`), backlog D16, D19, D20.
> No HTML preview exists yet; this spec fixes behaviour, texts and structure; the preview, when it
> arrives, changes layout, not the ACs. Builds on GB-007 (client, session, guards, mock utilities,
> links config) and GB-008 (form kit). The screens are built against the contract with a **mocked
> API client** (`createMockApiClient`); no backend ticket must be merged.

## Goal

A new user can create an account (email, password, birth date, acceptance of the terms), is told
neutrally when under 18, enters the 6-digit code from the mail, and is signed in; the guard then
leads on to the first onboarding step. Mistakes are explained in text next to the field, entries
are kept, and nothing changes silently. Everything works with a screen reader, external keyboard
and 200 % font size.

## Scope

- `features/account/` files for sign-up and verification: `screens/SignUpScreen`,
  `screens/VerifyEmailScreen`, `components/BirthDateField`, `components/CodeField`,
  `components/TermsAcceptance`, `components/UnderageNotice`, `model/` validators and the
  in-memory pending-verification state, `api/sign-up.api.ts`, `api/verification.api.ts`, hooks,
  German texts as i18n keys, tests.
- Routes `(auth)/sign-up` and `(auth)/verify-email` render the screens (route files stay
  import-and-render only).

## Assumptions

1. **A1** — Age is decided only by the API (`UNDERAGE`). The app checks only that the date is a real
   calendar date; it does not compute age (one rule, one place; Berlin-time handling stays on the
   server).
2. **A2** — The email entered at sign-up is kept for the verify step **in memory only**
   (`PendingVerificationProvider` in `features/account/model/`, provided by the root layout via
   the account feature's provider export); never in route parameters, storage, logs or the query
   cache. It is cleared after a successful verification and when the user leaves for another email.
   If the verify screen opens with no pending email, it redirects to `(auth)/sign-in`.
3. **A3** — The password is held in component state only until the request is sent; it is not put
   into any context, store, parameter or log, and is cleared when the screen unmounts.
4. **A4** — The "neutral message" for under 18 (story AC-2) is a full-screen notice that replaces
   the form; all typed data is discarded and the form comes back empty on "Zurück". No lockout (D20).
5. **A5** — The resend button has a **client-side wait of 60 s** after the screen opens and after
   each resend (the API answers `202` silently inside its own 60 s cooldown and cannot tell the
   app). No countdown text is shown, so nothing updates every second (WCAG 2.2.2); the disabled
   reason text is static.
6. **A6** — The code field strips spaces, hyphens and non-breaking spaces on input and paste; if
   other non-digits remain, the value is kept as typed and the field error appears on submit.
7. **A7** — All texts below are drafts in German i18n keys (namespace `account`); Kübra reviews them
   in the PR. Where this spec quotes a text, the test asserts that exact string.
8. **A8** — Routes created by GB-007 render the placeholder until this ticket replaces the two
   routes named here.
9. **A9** — Terms and privacy URLs come from `links` of GB-007 (`termsUrl`, `privacyUrl`).

## Texts (German, i18n keys under `account.signUp.*`, `account.verify.*`)

| Key | Text |
|---|---|
| title | Konto erstellen |
| email label / password label | E-Mail / Passwort |
| password hint | Mindestens 8 Zeichen, besser 12 oder mehr. |
| birth date group label / hint | Geburtsdatum / GymBros ist nur für Menschen ab 18 Jahren. |
| day / month / year | Tag / Monat / Jahr |
| terms label | Ich akzeptiere die Nutzungsbedingungen (inkl. Community-Regeln) und habe die Datenschutzerklärung zur Kenntnis genommen. |
| terms link / privacy link | Nutzungsbedingungen lesen / Datenschutzerklärung lesen |
| primary / sign-in link | Konto erstellen / Schon ein Konto? Anmelden |
| summary | Bitte korrigiere die markierten Angaben. |
| errors | email: Bitte gib eine gültige E-Mail-Adresse ein. · email long: Die E-Mail-Adresse ist zu lang (höchstens 254 Zeichen). · password short: Das Passwort muss mindestens 8 Zeichen lang sein. · password long: Das Passwort darf höchstens 128 Zeichen lang sein. · password common: Dieses Passwort ist zu bekannt. Bitte wähle ein anderes. · date: Bitte gib ein gültiges Geburtsdatum ein. · terms: Bitte bestätige die Nutzungsbedingungen und die Datenschutzerklärung. |
| form errors | offline: Keine Verbindung. Deine Eingaben bleiben erhalten. Bitte versuche es erneut. · generic: Etwas ist schiefgelaufen. Bitte versuche es später erneut. · rate (≥ 60 s): Zu viele Versuche. Bitte versuche es in {{minutes}} Minuten erneut. · rate (< 60 s): Zu viele Versuche. Bitte versuche es in {{seconds}} Sekunden erneut. · terms outdated: Die Nutzungsbedingungen haben sich geändert. Bitte aktualisiere die App. · link: Die Seite konnte nicht geöffnet werden. |
| underage title / text / button | Nur für Erwachsene / GymBros ist nur für Menschen ab 18 Jahren. Mit diesen Angaben kann kein Konto erstellt werden. / Zurück |
| verify title | E-Mail bestätigen |
| verify intro | Wir haben einen Code an {{email}} gesendet. Gib ihn hier ein. Schau auch im Spam-Ordner nach. |
| code label / hint | Bestätigungscode / 6 Ziffern, 15 Minuten gültig. |
| verify primary / resend / reason | Bestätigen / Neuen Code senden / Du kannst in etwa einer Minute einen neuen Code anfordern. |
| resent status | Wir haben einen neuen Code gesendet. |
| code errors | invalid: Der Code ist falsch oder abgelaufen. Prüfe ihn oder fordere einen neuen Code an. · format: Der Code besteht aus 6 Ziffern. |
| other email link | Andere E-Mail-Adresse verwenden |

## Requirements

### Sign-up screen

- **FR-1** — Route `(auth)/sign-up` renders `SignUpScreen` in a `FormScreen` titled "Konto
  erstellen" with, in this order: `TextField` E-Mail (`autoComplete="email"`,
  `textContentType="emailAddress"`, `keyboardType="email-address"`, `autoCapitalize="none"`),
  `PasswordField` Passwort (`autoComplete="new-password"`, `textContentType="newPassword"`, hint
  from the table), `BirthDateField`, `TermsAcceptance`, then the primary button and the text link
  "Schon ein Konto? Anmelden" (navigates to `(auth)/sign-in`).
- **FR-2** — `BirthDateField` is a group (role `group`, name "Geburtsdatum", the hint visible as
  text) of three `TextField`s Tag, Monat, Jahr (numeric keyboard; digits only; day and month at
  most 2 digits, year at most 4 digits entered; no auto-advance). One error message for the group
  (error text with icon below the group; group `accessibilityHint` = the error; the three
  fields show the 2 px error border). The three values combine to `YYYY-MM-DD` with zero padding.
- **FR-3** — `TermsAcceptance` is a `CheckboxField`, never pre-checked, with the label of the
  table, and two `TextLink`s with `external` ("Nutzungsbedingungen lesen", "Datenschutzerklärung
  lesen") that open `links.termsUrl` and `links.privacyUrl` through `openLink`; when it returns `false`, the error
  text "Die Seite konnte nicht geöffnet werden." appears (live region) and the form is untouched.
- **FR-4** — Client validation on submit (and on blur of a field after it was edited): email
  trimmed, matches `^[^\s@]+@[^\s@]+\.[^\s@]+$`, at most `EMAIL_MAX_LENGTH`; password length in
  code points between `PASSWORD_MIN_LENGTH` and `PASSWORD_MAX_LENGTH`, compared as typed (no
  trimming); birth date real calendar date, year 1900 or later (A1); terms checked. Limits come
  from `@gymbro/shared`. Failing fields show their text of the table; a summary `FormError` with
  the summary text and `details` listing the same field messages is shown at the top and receives
  accessibility focus; **no request is sent**. All entries stay.
- **FR-5** — On a valid form, `POST /accounts` is sent once with `{email (trimmed), password,
  birthDate, acceptedTermsVersion: CURRENT_TERMS_VERSION}` and `auth: false`. While pending the
  primary button is `loading` (disabled, busy); a second press sends nothing.
- **FR-6** — On `202` the app navigates to `(auth)/verify-email` with the trimmed, lower-cased
  email held as in A2 and clears the password and birth date from state.
- **FR-7** — Error mapping: `400 VALIDATION_ERROR` → each `fieldErrors` entry to its field text
  (`email` `INVALID_EMAIL` / `TOO_LONG`; `password` `TOO_SHORT` / `TOO_LONG` / `TOO_COMMON`;
  `birthDate` `INVALID_DATE`; `acceptedTermsVersion` `TERMS_NOT_ACCEPTED` → terms error), plus
  summary and focus as in FR-4; entries are kept. `birthDate` `UNDERAGE` → the `UnderageNotice`
  (A4) instead of field errors. `acceptedTermsVersion` `TERMS_VERSION_OUTDATED` → `FormError`
  "terms outdated". `429` → `FormError` "rate" with the minutes (rounded up) or seconds from
  `retryAfterSeconds`. `NetworkError` → `FormError` "offline", entries kept, retry possible by
  pressing the button again. Any other error → `FormError` "generic". Every `FormError` receives
  accessibility focus.
- **FR-8** — `UnderageNotice`: title "Nur für Erwachsene" (header), the text of the table, one
  button "Zurück" that returns to an empty sign-up form (all fields empty, terms unchecked). The
  notice receives accessibility focus on its title.

### Verify-email screen

- **FR-9** — Route `(auth)/verify-email` renders `VerifyEmailScreen` (`FormScreen` titled "E-Mail
  bestätigen"): the intro text with the pending email, `CodeField` (`TextField` label
  "Bestätigungscode", hint, `keyboardType="number-pad"`, `textContentType="oneTimeCode"`,
  `autoComplete="sms-otp"`, paste allowed, A6), primary "Bestätigen", secondary "Neuen Code
  senden" (A5, disabled with its reason text during the wait), text link "Andere E-Mail-Adresse
  verwenden" (clears the pending email and goes to `(auth)/sign-up`). The verify screen is
  onboarding step 1 and uses `StepHeader` of GB-008 through `FormScreen` (`step: 1`, `total: 4`,
  label "E-Mail bestätigen"); the sign-up screen does not.
- **FR-10** — Submit: the code must be exactly 6 digits (else field error "format", no request);
  `POST /accounts/email-verification {email, code}` with `auth: false`; while pending the button
  is `loading`. On `200 TokenPair` call `signIn(tokenPair)` of GB-007 and clear the pending email;
  navigation then follows from the guard (no direct navigation).
- **FR-11** — Errors: `CODE_INVALID` (the only code error of the API: wrong, expired and dead
  codes look the same) → field error "invalid" on the code field ("Der Code ist falsch oder
  abgelaufen. Prüfe ihn oder fordere einen neuen Code an."), announced; the entered code stays and
  the resend button remains subject to A5; `429` → rate `FormError`; `NetworkError` → offline `FormError`; others → generic. `FormError`s
  take focus.
- **FR-12** — Resend: `POST /accounts/email-verification/code {email}` with `auth: false`; on `202`
  a status text "Wir haben einen neuen Code gesendet." is shown (live region, announced once) and
  the wait of A5 restarts; `429` and `NetworkError` as in FR-11 (the wait does not restart on
  failure); while pending the button is `loading`.
- **FR-13** — No screen keeps the password, the code or the birth date anywhere outside component
  state; nothing is written to storage; no console or log output of any value.
- **FR-14** — Each screen has the title as `header`, and on mount the accessibility focus moves to
  it (via `FormScreen`).

## Acceptance criteria

All tests use `renderWithProviders` and `createMockApiClient`; strings are those of the table.

### Sign-up: structure and accessibility (story AC-A1 to AC-A4)

- **AC-1** — Given the sign-up screen, Then `getByRole("header", {name: "Konto erstellen"})`
  exists; the fields are found by `getByLabelText` "E-Mail", "Passwort", "Tag", "Monat", "Jahr";
  `getByRole("group", {name: "Geburtsdatum"})` exists with the hint text visible; no field uses a
  placeholder as its only label; `getByRole("checkbox", {name: <terms label>})` is unchecked;
  `getByRole("button", {name: "Konto erstellen"})` and `getByRole("link", {name: "Schon ein Konto?
  Anmelden"})` exist; the order in the tree is title, email, password, birth date, terms, links,
  button.
- **AC-2** — (AC-A3) Given the password field, Then `getByRole("button", {name: "Passwort
  anzeigen"})` exists, the field is hidden by default and shown after pressing it; `autoComplete`
  and `textContentType` props are `new-password` / `newPassword`; the email field has
  `emailAddress`; the code field (AC-20) has `oneTimeCode`.
- **AC-3** — (AC-A4) Given mount, Then the accessibility focus is set to the title (spy on
  `AccessibilityInfo.setAccessibilityFocus`); given a submit with errors, Then it is set to the
  summary `FormError`, not to the title.
- **AC-4** — (AC-A1, AC-A2) Given the screen at font scale 2, Then no element on the screen has a
  fixed `height`, `width` or `numberOfLines`; every interactive element has `minHeight` and
  `minWidth` of at least 48; the automated a11y helper of GB-008 reports no violation on the
  states default, field errors, `FormError` shown, loading, and underage notice (each interactive
  element has role and name; no `allowFontScaling={false}`).

### Sign-up: validation and submit (story AC-1 to AC-7)

- **AC-5** — (AC-1) Given email `anna@example.com`, password `geheim-12345`, birth date 11 / 12 /
  2008, terms checked, When "Konto erstellen" is pressed, Then exactly one `POST /accounts` is sent
  with body exactly `{email:"anna@example.com", password:"geheim-12345", birthDate:"2008-12-11",
  acceptedTermsVersion:"2026-12-draft"}` and `auth:false`; on `202` the route is
  `(auth)/verify-email`; the signed-in state is unchanged (no tokens, no access).
- **AC-6** — (AC-1) Given day `5`, month `3`, year `1990`, Then `birthDate` is `"1990-03-05"`.
- **AC-7** — (AC-3) Given terms not checked and all else valid, When pressing the button, Then no
  request is sent, the terms error "Bitte bestätige die Nutzungsbedingungen und die
  Datenschutzerklärung." is shown next to the checkbox (role `alert`, announced), the summary
  `FormError` has focus, the checkbox is still unchecked; given the screen is freshly opened, the
  checkbox is unchecked (never pre-ticked).
- **AC-8** — (AC-4) Given the two links, When pressed, Then `openLink` is called with
  `links.termsUrl` and `links.privacyUrl` respectively; when `openLink` resolves `false`, the text
  "Die Seite konnte nicht geöffnet werden." is shown in a live region and no other state changes;
  both links show the external-link indicator and have the accessibility hint "öffnet außerhalb der
  App" (`external`, GB-008 AC-28), while "Schon ein Konto? Anmelden" and "Andere E-Mail-Adresse
  verwenden" have neither.
- **AC-9** — (AC-5) Given email `anna`, password `abcdefg` (7), date `31 / 2 / 2000`, terms checked,
  When submitting, Then no request is sent, the three field errors of the table are shown next to
  their fields (email, password short, date), the summary lists the same three messages, the typed
  values of all fields are unchanged; given 8 characters and a valid email and date, those errors
  disappear on the next submit.
- **AC-10** — (AC-5) Given a 129-character password and a 255-character email, Then the "password
  long" and "email long" errors appear; given exactly 8 and exactly 128 characters (also 128
  emoji), no password error; given leading and trailing spaces in the password, the password is
  sent unchanged; given spaces around the email, the sent email is trimmed.
- **AC-11** — (edge) Given dates `29 / 2 / 2024` (valid), `29 / 2 / 2023`, `0 / 1 / 2000`,
  `1 / 13 / 2000`, `1 / 1 / 1899`, `a / b / c`, empty fields, a 5-digit year, Then the first is
  accepted and each other shows the date error; non-digit characters cannot be typed into the three
  fields (they are removed).
- **AC-12** — (AC-5, server) Given the mocked API answers `400 VALIDATION_ERROR` with
  `fieldErrors` `[{email,INVALID_EMAIL},{password,TOO_COMMON},{birthDate,INVALID_DATE}]`, Then each
  field shows the mapped text ("Bitte gib eine gültige E-Mail-Adresse ein.", "Dieses Passwort ist
  zu bekannt. Bitte wähle ein anderes.", "Bitte gib ein gültiges Geburtsdatum ein."), all entries
  are kept, the summary has focus; with `TOO_SHORT`, `TOO_LONG` and email `TOO_LONG` the texts of
  the table appear; with `acceptedTermsVersion` `TERMS_NOT_ACCEPTED` the terms error; with
  `TERMS_VERSION_OUTDATED` the `FormError` "Die Nutzungsbedingungen haben sich geändert. Bitte
  aktualisiere die App.".
- **AC-13** — (AC-2) Given the API answers `400` with `birthDate` `UNDERAGE`, Then the screen shows
  the `UnderageNotice`: header "Nur für Erwachsene", the text of the table, one button "Zurück", the
  accessibility focus on the title; no field error text is shown; the form is not rendered; no
  value typed earlier is present anywhere in the rendered tree; when "Zurück" is pressed, the form
  is shown with all fields empty and the terms unchecked.
- **AC-14** — (double submit, story edge) Given the mocked request is pending, When the button is
  pressed three times, Then exactly one request is sent, the button has `busy` and `disabled`
  state; after the answer the button is enabled again on an error answer.
- **AC-15** — (offline, story edge) Given the mocked client rejects with `NetworkError`, Then
  `FormError` "Keine Verbindung. Deine Eingaben bleiben erhalten. Bitte versuche es erneut." is
  shown with focus, all entries are still there, nothing was navigated; a second press after the
  mock succeeds navigates to verify-email.
- **AC-16** — (rate limit) Given `429` with `retryAfterSeconds` 840, Then "Zu viele Versuche. Bitte
  versuche es in 14 Minuten erneut."; with 45 → "… in 45 Sekunden erneut."; with 61 → "… in 2 Minuten
  erneut." (rounded up); given a `500`, `FormError` "generic".
- **AC-17** — (A2, A3, FR-13) Given a completed sign-up, Then on the verify screen the pending email
  is available from the provider, the router params contain no email, no password or birth date is
  in any provider or context value, nothing was written to the secure-store or AsyncStorage mocks,
  and no `console.*` call and no thrown message contains the typed email, password or date.

### Verify-email

- **AC-18** — (AC-A4) Given the verify screen with pending email `anna@example.com`, Then header
  "E-Mail bestätigen", the intro text containing the email and "Spam-Ordner", `getByLabelText(
  "Bestätigungscode")`, buttons "Bestätigen" and "Neuen Code senden" (disabled, with the reason
  text "Du kannst in etwa einer Minute einen neuen Code anfordern."), link "Andere E-Mail-Adresse
  verwenden"; focus on the title on mount; the a11y helper reports no violation in default, error,
  loading and resent states; no element has a fixed height or width at font scale 2.
- **AC-18a** — (D19) Given the verify screen, Then the text "Schritt 1 von 4: E-Mail bestätigen" is
  visible above the title and is the first element in the tree (GB-008 `StepHeader`); the focus on
  mount is on the title, not on the step text; given the sign-up screen, no "Schritt" text exists.
- **AC-19** — Given no pending email, When the screen opens, Then the route changes to
  `(auth)/sign-in` and no request is sent.
- **AC-20** — (AC-A3, story edge) Given the code field, Then `textContentType` is `oneTimeCode`,
  `autoComplete` is `sms-otp`, `keyboardType` is `number-pad`; typing or pasting `123 456`,
  `123-456` and `123456` all result in the value `123456`; pasting `12a456` keeps `12a456`; no
  `maxLength` cuts a 7-digit paste (the submit error appears instead).
- **AC-21** — (AC-8) Given `123456` and the mock answers `200 TokenPair`, When "Bestätigen" is
  pressed, Then exactly one `POST /accounts/email-verification` with `{email:"anna@example.com",
  code:"123456"}` and `auth:false` is sent; `signIn` was called with the token pair (the secure-store
  mock holds the refresh token under `gymbro.refreshToken`); the pending email is cleared; with `GET
  /me` mocked as `nextOnboardingStep:"gym"` the route ends at `(onboarding)/gym`.
- **AC-22** — (AC-9) Given `CODE_INVALID`, Then the field error "Der Code ist falsch oder
  abgelaufen. Prüfe ihn oder fordere einen neuen Code an." is shown on the code field (role
  `alert`, announced), the typed code is kept, the resend button state follows A5 (unchanged by the
  error), the user can edit and submit again; no `FormError` "expired" exists and the contract has
  no `CODE_EXPIRED`; given fewer or more than 6 digits, the "format" error and no request.
- **AC-23** — (AC-10) Given the screen opened 59 s ago (fake timers), Then "Neuen Code senden" is
  disabled (state and reason text); at 60 s it is enabled without any text change or
  announcement; no element's text changes in between (no countdown).
- **AC-24** — (AC-10) Given the enabled resend button and the mock answers `202`, When pressed,
  Then exactly one `POST /accounts/email-verification/code {email}` with `auth:false` is sent; the
  status "Wir haben einen neuen Code gesendet." is shown and announced once; the button is disabled
  again for 60 s; given `429` with 1,500 s, the rate `FormError` "… in 25 Minuten erneut." and the
  button stays enabled for a retry decision (wait not restarted); given `NetworkError`, the offline
  `FormError`.
- **AC-25** — (double submit) Given a pending verification request, When "Bestätigen" is pressed
  repeatedly, Then one request is sent.
- **AC-26** — Given "Andere E-Mail-Adresse verwenden", When pressed, Then the pending email is
  cleared and the route is `(auth)/sign-up`.
- **AC-27** — (AC-16, offline) Given `NetworkError` on verify, Then the offline `FormError` is shown
  with focus, the code is kept and a retry works.

### Cross-cutting

- **AC-28** — Given both routes, Then `src/app/(auth)/sign-up.tsx` and `verify-email.tsx` contain
  only an import and a default export rendering the screen, no string literals (GB-007 AC-18 still
  passes).
- **AC-29** — Given the source of the ticket's files, Then no `.tsx` contains a hard-coded
  user-visible string (all via i18n keys), no hex or `rgb(` colour literal, no `allowFontScaling={
  false}`, no import from another feature, and `npm run lint -w @gymbro/mobile` and
  `npm test -w @gymbro/mobile` exit 0 with no new dependency.
- **AC-30** — Given the i18n resource file, Then every key of the texts table exists with exactly
  the German text above.

## Edge cases

| Case | Expected |
|---|---|
| Very long email or password | Client errors (AC-10); server `TOO_LONG` mapped (AC-12) |
| Date in the future, under 18 | The server decides; future → date error, under 18 → notice (AC-12, AC-13) |
| Exactly 18 today | Server accepts; the app does not compute age (A1) |
| Same email as an existing account | Same screens as a new user; the app never says "taken" (API returns the same `202`) |
| Double tap | One request (AC-14, AC-25) |
| Offline during any step | `FormError` offline, entries kept, retry (AC-15, AC-27) |
| App killed on the verify screen | Restart → signed out; sign-in gives `EMAIL_NOT_VERIFIED` (GB-020) which opens verification again |
| Code mail slow or in spam | Intro mentions spam; resend after the wait (AC-18, AC-24) |
| Password manager / paste | Allowed, props set (AC-2); no paste blocking |
| 200 % font, landscape, screen reader, switch control | No fixed sizes; focus order per AC-1; names, roles and states per ACs; rendering itself is part of the pre-release audit |
| Reduce motion | No animation used |
| Back navigation from verify | Back to sign-up shows an empty form (password was cleared) |

## Quality requirements

- **Accessibility (WCAG 2.1 AA / BFSG), proven by the ACs above:** 1.3.1 and 4.1.2 labels, roles,
  states (AC-1, AC-2); 1.3.2 / 2.4.3 order and focus (AC-1, AC-3); 1.3.5 input purpose
  (`autoComplete` / `textContentType`, AC-2, AC-20); 1.4.1 not by colour alone (error icon + text +
  border, from GB-008); 1.4.3 contrast via tokens (GB-008); 1.4.4 200 % font (AC-4, AC-18); 2.1.1
  keyboard / switch (all controls are roles with names); 2.4.6 headings and labels; 2.5.3 label in
  name; 2.5.5-equivalent 48 touch size (AC-4); 3.3.1 / 3.3.3 errors in text with suggestion
  (AC-9, AC-12); 3.3.2 labels and instructions (hints); 3.3.4 not applicable to sign-up (no legal
  or financial transaction); 4.1.3 status messages announced (AC-7, AC-24).
- **Security:** no password, code or birth date outside component state (AC-17); public requests use
  `auth:false`; terms version sent is `CURRENT_TERMS_VERSION`; no client-side secret.
- **Privacy (GDPR):** only the data the contract needs is sent; the birth date is sent once and not
  kept (AC-13, AC-17); no analytics or logging; the terms and privacy links are reachable before
  accepting (AC-8).
- **Performance:** typing in any field does not re-render other fields' components more than once
  per keystroke (render-count test on a field with 20 keystrokes); the screen renders in under
  300 ms in the Jest environment (pass bound 1 s).
- **Compatibility:** iOS and Android on Expo SDK 58; German only.

## Out of scope

- Sign-in, reset (GB-020), settings and deletion (GB-021), onboarding screens (GB-022 to GB-024).
- A date picker, auto-advance between date fields, a password strength meter, showing the age.
- Real API calls, real mail, Maestro flows; the HTML preview and layout polish.
- Pre-release manual screen-reader, 200 % font, landscape and scanner checks (architecture §7).

## Test expectations

- Component tests (RNTL, `renderWithProviders`, mocked API client, mocked `AccessibilityInfo`,
  mocked `openLink`, fake timers): AC-1 to AC-27; unit tests for `model/` validators (AC-9 to
  AC-11, AC-20) and the date combination (AC-6).
- File and command checks: AC-28 to AC-30. Each test name contains its AC id.
- No manual tests.

## Changelog

- 2026-12-11: aligned with architect decisions (`CODE_EXPIRED` removed: FR-11, AC-22, texts table; single `CODE_INVALID` field error "falsch oder abgelaufen"; A5 confirmed).
- 2026-12-11: aligned with preview findings (verify screen uses `StepHeader` "Schritt 1 von 4", FR-9, AC-18a; terms and privacy links use `TextLink external`, FR-3, AC-8).
