---
ticket_id: GB-020
feature: account
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-007, GB-008, GB-019]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-020 — Sign-in, forgot-password and reset-password screens

> Sources: `docs/features/account/story.md` (AC-11, AC-14, AC-15, AC-18 to AC-21, AC-A1 to AC-A4,
> edge cases), `design.md` ("Frontend", "UI structure", API contract of `POST /v1/auth/sessions`,
> `/v1/auth/password-resets`, `/v1/auth/password-resets/confirmation`, assumption 6). Builds on
> GB-007, GB-008 and the pending-verification state, `CodeField`, validators and error texts of
> GB-019. Built against the contract with a **mocked API client**.
>
> **Dependency note:** the cut lists GB-007 and GB-008. The "email not verified" path reuses the
> verify screen, the pending-email state and `CodeField` of GB-019, so GB-019 is added to
> `depends_on` here (confirmed by architect 2026-12-11).

## Goal

A verified user can sign in, a user who forgot the password can set a new one with a mailed code,
and an unverified user who tries to sign in is led back to the code entry. The screens never say
whether an email has an account. Everything is usable with a screen reader, an external keyboard
and 200 % font size.

## Scope

- `features/account/`: `screens/SignInScreen`, `screens/ForgotPasswordScreen`,
  `screens/ResetPasswordScreen`, `api/sign-in.api.ts`, `api/password-reset.api.ts`, hooks, model
  additions, i18n keys, tests.
- Changes to GB-019 files: the pending-verification state gets a `source` (`"sign-up"` |
  `"sign-in"`), the verify screen reads it (FR-6); the shared form-error texts move to the key group
  `account.formErrors.*` (GB-019's tests that assert the German strings stay green).
- Routes `(auth)/sign-in`, `(auth)/forgot-password`, `(auth)/reset-password` render the screens.

## Assumptions

1. **A1** — Sign-in does not validate email syntax on the client (only "not empty"), so a typo is
   answered like a wrong password; it sends the trimmed email.
2. **A2** — Every server answer that means "credentials not accepted" (`401 INVALID_CREDENTIALS`,
   `400` field errors on sign-in) shows the same single text; the app never tells which part was
   wrong (story AC-15).
3. **A3** — The email for the reset flow is held in memory only (as in GB-019 A2); the reset code
   and the new password are held in component state only.
4. **A4** — The success notice after a password reset is passed to the sign-in screen as the route
   parameter `notice=password-reset` (no personal data) and shown once as a status message. The
   same pattern serves the deletion notice of GB-021: `notice=account-deleted` (no personal data).
   Any other value of `notice` shows nothing.
5. **A5** — The resend wait of 60 s on the reset screen works like GB-019 A5 (client side, no
   countdown). On the verify screen opened **from sign-in** (nothing was just sent) the resend
   button is enabled at once.
6. **A6** — Forgot-password always continues to the reset screen after a `202`, for any email.
7. **A7** — Texts are drafts (German, i18n keys); Kübra reviews them in the PR.

## Texts (German)

| Key | Text |
|---|---|
| sign-in title / primary | Anmelden / Anmelden |
| sign-in links | Passwort vergessen? · Noch kein Konto? Konto erstellen |
| sign-in errors | required email: Bitte gib deine E-Mail-Adresse ein. · required password: Bitte gib dein Passwort ein. · credentials (also summary): E-Mail oder Passwort ist falsch. |
| password-reset notice | Dein Passwort wurde geändert. Du kannst dich jetzt anmelden. |
| account-deleted notice | Dein Konto wurde gelöscht. |
| verify (from sign-in) intro | Deine E-Mail-Adresse ist noch nicht bestätigt. Gib den Code aus der Mail an {{email}} ein oder fordere einen neuen Code an. |
| forgot title / intro / primary | Passwort vergessen / Gib deine E-Mail-Adresse ein. Wenn es ein Konto gibt, senden wir dir einen Code zum Zurücksetzen. / Code senden |
| forgot link / email error | Zurück zur Anmeldung / Bitte gib eine gültige E-Mail-Adresse ein. |
| reset title | Neues Passwort festlegen |
| reset intro | Wenn es zu {{email}} ein Konto gibt, haben wir einen Code gesendet. Schau auch im Spam-Ordner nach. |
| reset labels / hint | Code zum Zurücksetzen · Neues Passwort · Mindestens 8 Zeichen, besser 12 oder mehr. |
| reset primary / resend / reason | Passwort ändern / Neuen Code senden / Du kannst in etwa einer Minute einen neuen Code anfordern. |
| reset status (resent) | Wir haben einen neuen Code gesendet, falls es ein Konto gibt. |
| reset errors | invalid: Der Code ist falsch oder abgelaufen. Prüfe ihn oder fordere einen neuen Code an. · format: Der Code besteht aus 6 Ziffern. · password: texts of GB-019 (short, long, common) |
| shared form errors | texts of GB-019 for offline, generic and rate limit |

## Requirements

### Sign-in

- **FR-1** — Route `(auth)/sign-in` renders `SignInScreen` in a `FormScreen` ("Anmelden"): `TextField`
  E-Mail (`autoComplete="email"`, `textContentType="emailAddress"`, `keyboardType="email-address"`,
  `autoCapitalize="none"`), `PasswordField` Passwort (`autoComplete="current-password"` /
  `password`; `textContentType="password"`), primary "Anmelden", links "Passwort vergessen?"
  (→ `(auth)/forgot-password`) and "Noch kein Konto? Konto erstellen" (→ `(auth)/sign-up`). When
  the route parameter `notice=password-reset` is present, the status text of the table is shown
  at the top (role `status`, announced once). With `notice=account-deleted` the text "Dein Konto
  wurde gelöscht." is shown in the same place and the same way (visible, role `status`, announced
  once). At most one notice is shown.
- **FR-2** — Submit with an empty email or password: the "required" text next to that field, the
  summary `FormError` with focus, no request, entries kept. Otherwise `POST /auth/sessions {email
  (trimmed), password}` with `auth:false`, button `loading` while pending (one request only).
- **FR-3** — Result mapping: `200 TokenPair` → `signIn(tokenPair)` (the guard navigates);
  `401 INVALID_CREDENTIALS` or a `400` field-error answer → `FormError` "E-Mail oder Passwort ist
  falsch." with focus, the email kept, the password kept; `403 EMAIL_NOT_VERIFIED` → set the pending
  email with source `"sign-in"`, clear the password, navigate to `(auth)/verify-email`;
  `429` → rate `FormError`; `NetworkError` → offline `FormError`; other → generic.

### Forgot password

- **FR-4** — Route `(auth)/forgot-password` renders `ForgotPasswordScreen` ("Passwort vergessen"):
  intro text, `TextField` E-Mail, primary "Code senden", link "Zurück zur Anmeldung". Invalid syntax
  (as in GB-019 FR-4) → the email error text and no request. Otherwise `POST /auth/password-resets
  {email}` with `auth:false`; on `202` set the pending reset email (lower-cased, trimmed) and
  navigate to `(auth)/reset-password`. The `202` path is identical for every email (A6). `429` →
  rate `FormError`; `NetworkError` → offline `FormError`; other → generic.

### Reset password

- **FR-5** — Route `(auth)/reset-password` renders `ResetPasswordScreen` ("Neues Passwort
  festlegen"): intro with the email, `CodeField` (label "Code zum Zurücksetzen", same behaviour
  as GB-019), `PasswordField` "Neues Passwort" (`newPassword`), primary "Passwort ändern", secondary
  "Neuen Code senden" (A5), link "Zurück zur Anmeldung". Without a pending reset email the screen
  redirects to `(auth)/forgot-password` without a request.
- **FR-6** — Verify screen from sign-in: when the pending state has source `"sign-in"`, the verify
  screen (GB-019) shows the intro "Deine E-Mail-Adresse ist noch nicht bestätigt. …" instead of the
  sign-up intro and has the resend button enabled from the start (A5). Source `"sign-up"` is
  unchanged.
- **FR-7** — Reset submit: code must be 6 digits (else "format" text, no request), password length
  8 to 128 code points (texts of GB-019); then `POST /auth/password-resets/confirmation {email, code,
  newPassword}` with `auth:false`, button `loading`. `204` → clear the pending reset email and
  navigate to `(auth)/sign-in?notice=password-reset`; no sign-in happens. `CODE_INVALID` (the only
  code error: wrong, expired and dead codes look the same) → field error "invalid" on the code
  field, announced; code and password stay and the resend button follows A5;
  `400 VALIDATION_ERROR` on `newPassword` → the field text of `TOO_SHORT` / `TOO_LONG` /
  `TOO_COMMON`; `429`, offline, generic as in FR-3. Focus rules as in GB-019 (summary or
  `FormError` takes focus).
- **FR-8** — Reset resend: `POST /auth/password-resets {email}` with `auth:false`; `202` → status
  text of the table (live region, announced once), wait restarts; `429` / offline as in FR-3.
- **FR-9** — Nothing sensitive is stored: no password, code or token in params, context, storage or
  logs (as in GB-019 FR-13). Titles are `header`; focus moves to the title on mount.

## Acceptance criteria

### Sign-in (story AC-14, AC-15, AC-18, AC-11)

- **AC-1** — Given the sign-in screen, Then `getByRole("header",{name:"Anmelden"})`,
  `getByLabelText("E-Mail")`, `getByLabelText("Passwort")` (hidden by default; toggle name "Passwort
  anzeigen"), `getByRole("button",{name:"Anmelden"})`, `getByRole("link",{name:"Passwort
  vergessen?"})`, `getByRole("link",{name:"Noch kein Konto? Konto erstellen"})` exist in that order;
  `autoComplete`/`textContentType` are `email`/`emailAddress` and `current-password`/`password`;
  focus is set to the title on mount.
- **AC-2** — Given `anna@example.com` (typed as ` Anna@Example.com `) and a password, When
  "Anmelden" is pressed, Then one `POST /auth/sessions` is sent with `{email:"Anna@Example.com",
  password}` (email trimmed, case unchanged by the client) and `auth:false`; with the mock answering
  `200 TokenPair` the secure-store mock holds the refresh token and the session status is
  `signedIn`; with `GET /me` mocked as `nextOnboardingStep:null` the route ends at `/`.
- **AC-3** — Given both fields empty, When pressed, Then no request is sent, the two "required"
  texts appear next to their fields (announced), the summary has focus; given only the email empty,
  only that text appears; typed entries stay.
- **AC-4** — (AC-15) Given `401 INVALID_CREDENTIALS` and given a `400` with a field error, Then the
  same `FormError` text "E-Mail oder Passwort ist falsch." appears with focus, the email and
  password stay as typed, no field is marked as the wrong one, and the button is enabled again; the
  rendered text and tree for the two cases are identical.
- **AC-5** — (AC-11) Given `403 EMAIL_NOT_VERIFIED`, Then the pending email is set with source
  `"sign-in"`, the password is cleared from state, the route is `(auth)/verify-email`, no tokens
  exist, and the verify screen shows the sign-in intro with the email, the "Neuen Code senden"
  button enabled, and focus on the title.
- **AC-6** — (AC-18) Given `429` with `retryAfterSeconds` 900, Then "Zu viele Versuche. Bitte
  versuche es in 15 Minuten erneut." with focus; 30 → "… in 30 Sekunden erneut."; the form stays
  usable; no error screen.
- **AC-7** — Given `NetworkError` and given a `500`, Then the offline text "Keine Verbindung. Deine
  Eingaben bleiben erhalten. Bitte versuche es erneut." and the generic text respectively, entries
  kept, a retry after a successful mock signs in.
- **AC-8** — (double submit) Given a pending request, When the button is pressed three times, Then
  one request is sent and the button is busy and disabled.
- **AC-9** — Given `notice=password-reset` in the route, Then "Dein Passwort wurde geändert. Du
  kannst dich jetzt anmelden." is shown (role `status`, announced once); without the parameter it is
  not shown.
- **AC-9a** — (deletion notice, GB-021) Given `notice=account-deleted` in the route, Then the text
  "Dein Konto wurde gelöscht." is visible at the top of the sign-in screen (role `status`),
  `announceForAccessibility` / the live region announces it once, and the password-reset text is
  not shown; given an unknown value (`notice=foo`) or no parameter, Then no notice is rendered and
  nothing is announced; the notice contains no email or other personal data; the a11y helper reports
  no violation in this state at font scale 2.
- **AC-10** — (AC-A1 to A4) Given the sign-in screen at font scale 2, in states default, field
  errors, `FormError`, loading and notice, Then the a11y helper reports no violation, no fixed
  height or width exists, every interactive element is at least 48×48 by style.
- **AC-11** — The two links navigate to `(auth)/forgot-password` and `(auth)/sign-up`.

### Forgot password (story AC-19)

- **AC-12** — Given the screen, Then header "Passwort vergessen", the intro text, `getByLabelText(
  "E-Mail")`, button "Code senden", link "Zurück zur Anmeldung"; focus on the title.
- **AC-13** — Given `anna` or an empty email, Then no request, the email error text next to the
  field, summary focus; given a valid email, Then one `POST /auth/password-resets {email:
  "anna@example.com"}` with `auth:false` is sent.
- **AC-14** — (AC-19) Given the mock answers `202` for the email `known@example.com` and, in a
  second run, `202` for `unknown@example.com`, Then in both runs the route is `(auth)/reset-password`,
  the rendered trees (apart from the email text) are identical, and no text mentions that an account
  does or does not exist.
- **AC-15** — Given `429` (1,500 s), Then "… in 25 Minuten erneut."; `NetworkError` → the offline
  text; the entry is kept; double press → one request.

### Reset password (story AC-20, AC-21)

- **AC-16** — Given the screen with pending email `anna@example.com`, Then header "Neues Passwort
  festlegen", the intro with the email and "Spam-Ordner", `getByLabelText("Code zum
  Zurücksetzen")` (`oneTimeCode`), `getByLabelText("Neues Passwort")` with its show/hide toggle,
  buttons "Passwort ändern" and "Neuen Code senden" (disabled with the reason text), link "Zurück
  zur Anmeldung"; without a pending email the route changes to `(auth)/forgot-password` and no
  request is sent.
- **AC-17** — (AC-20) Given code `123456` (typed as `123 456`) and a new password of 12 characters,
  When "Passwort ändern" is pressed and the mock answers `204`, Then one `POST /auth/password-resets/
  confirmation {email:"anna@example.com", code:"123456", newPassword}` with `auth:false` is sent, the
  pending reset email is cleared, the route is `(auth)/sign-in?notice=password-reset`, and no tokens
  were stored (session still `signedOut`).
- **AC-18** — (AC-21) Given `CODE_INVALID`, Then "Der Code ist falsch oder abgelaufen. Prüfe ihn
  oder fordere einen neuen Code an." is shown on the code field (role `alert`, announced), code and
  password kept, the resend button state follows A5 (unchanged by the error); no `FormError`
  "expired" exists; the button "Neuen Code senden" is the way on (AC-20).
- **AC-19** — Given code `12345`, a 7-character password and a 129-character password, Then no
  request is sent for the first (format text), and the password texts of GB-019 appear for the others
  (short, long); `400` with `newPassword` `TOO_COMMON` shows "Dieses Passwort ist zu bekannt. Bitte
  wähle ein anderes." and keeps all entries.
- **AC-20** — (AC-21) Given the screen opened 59 s ago (fake timers), Then "Neuen Code senden" is
  disabled; at 60 s enabled without any text change; when pressed and the mock answers `202`, one
  `POST /auth/password-resets {email}` is sent, "Wir haben einen neuen Code gesendet, falls es ein
  Konto gibt." is shown and announced once, and the wait restarts; `429` → rate `FormError` and no
  restart; `NetworkError` → offline `FormError`.
- **AC-21** — Given `NetworkError` on confirm, Then the offline `FormError`, entries kept, retry
  works; given double press, one request; given `429`, the rate text.
- **AC-22** — Given any result of this screen, Then the new password and the code never appear in
  route params, provider values, storage mocks, `console.*` output or error messages.
- **AC-23** — (AC-A1 to A4) Given the forgot and reset screens at font scale 2 in all states, Then
  the a11y helper reports no violation, no fixed sizes exist, controls are at least 48×48, focus
  goes to the title on mount and to the `FormError` / summary on errors.

### Verify screen changes (FR-6)

- **AC-24** — Given source `"sign-up"`, Then the GB-019 verify tests (its AC-18 to AC-27) still pass
  unchanged; given source `"sign-in"`, Then the intro text is the one of the table, the resend
  button is enabled at once (no wait), and after one resend the wait of 60 s applies.

### Cross-cutting

- **AC-25** — Given the three route files, Then each contains only an import and a default export
  rendering the screen, no string literals; GB-007 AC-18 still passes.
- **AC-26** — Given the source, Then no `.tsx` contains hard-coded user-visible text, colour
  literals, `allowFontScaling={false}` or imports from another feature; the i18n file contains
  every text of the table; `npm run lint -w @gymbro/mobile` and `npm test -w @gymbro/mobile` exit
  0; no new dependency.

## Edge cases

| Case | Expected |
|---|---|
| Unknown email on sign-in | Same text as a wrong password (AC-4) |
| Unverified account, correct password | Verify screen with sign-in intro (AC-5) |
| Unverified account, wrong password | `401` → "E-Mail oder Passwort ist falsch." (no hint; API rule) |
| Forgot password for unknown or unverified email | Same flow and screens (AC-14) |
| Reset code wrong 5 times | `CODE_INVALID` field error with the "falsch oder abgelaufen" text; resend per A5 (AC-18) |
| Password reset while signed in elsewhere | Other devices land on sign-in through GB-007 |
| Offline | Offline text, entries kept, retry (AC-7, AC-15, AC-21) |
| Double tap | One request (AC-8, AC-15, AC-21) |
| App killed on reset screen | Signed-out start at sign-in; the user starts again at forgot-password |
| Password manager fill, paste | Props set; no paste blocking |
| 200 % font, landscape, screen reader, switch | No fixed sizes, names/roles/states per ACs; device rendering belongs to the pre-release audit |

## Quality requirements

- **Accessibility (WCAG 2.1 AA / BFSG):** as listed for GB-019: 1.3.1, 4.1.2 labels and roles
  (AC-1, AC-12, AC-16); 1.3.5 input purpose (AC-1, AC-16); 2.4.3 / 2.4.6 focus and headings (AC-1,
  AC-23); 1.4.1, 1.4.3 (tokens, GB-008); 1.4.4 and 1.4.10 (AC-10, AC-23); 2.1.1 keyboard / switch;
  2.5.3 label in name; 3.3.1, 3.3.3 errors with suggestion (AC-3, AC-18, AC-19); 3.3.2 labels and
  instructions; 4.1.3 status messages (AC-9, AC-20). Automated a11y helper on every screen state.
- **Security:** no enumeration through text, tree or navigation (AC-4, AC-14); secrets only in
  component state (AC-22); public calls use `auth:false`; failed sign-in does not clear typed
  email.
- **Privacy (GDPR):** email held in memory only; no analytics; no personal data in params
  (AC-17, AC-22).
- **Performance:** each screen renders in under 300 ms in the Jest environment (pass bound 1 s);
  keystrokes re-render only the edited field (render-count test).
- **Compatibility:** iOS and Android, Expo SDK 58, German only.

## Out of scope

- Change password while signed in and sign-out (GB-021); sign-up and verification (GB-019).
- Biometric sign-in, "remember me", social login, showing remaining attempts, email change.
- Real API calls, real mails, Maestro; the HTML preview and visual polish.
- Pre-release manual accessibility audit.

## Test expectations

- Component tests (RNTL, `renderWithProviders`, mocked API client, secure-store mock, fake timers,
  mocked `AccessibilityInfo`): AC-1 to AC-24; the model validators (GB-019) are reused and covered
  there.
- File and command checks: AC-25, AC-26. Each test name contains its AC id.
- No manual tests.

## Changelog

- 2026-12-11: aligned with architect decisions (`depends_on` GB-019 confirmed; `CODE_EXPIRED` removed from FR-7, AC-18, texts table, edge-case row).
- 2026-12-11: aligned with preview findings (sign-in shows the visible, announced notice "Dein Konto wurde gelöscht." for `notice=account-deleted`: A4, FR-1, texts table, AC-9a).
