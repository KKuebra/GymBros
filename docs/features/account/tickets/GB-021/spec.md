---
ticket_id: GB-021
feature: account
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-007, GB-008]
status: superseded # superseded by GB-044 (docs/features/app-store-release/tickets/GB-044/spec.md), 2026-12-28
---

# GB-021 — Settings: links, sign-out, change password, delete account

> Sources: `docs/features/account/story.md` (AC-17, AC-22 to AC-26, AC-28, AC-A1 to AC-A4, edge
> cases "deletion interrupted", "signed out on another device"), `design.md` ("Frontend",
> "UI structure", API contract of `PUT /v1/me/password`, `POST /v1/me/deletion`,
> `DELETE /v1/auth/sessions/current`), backlog D21. Builds on GB-007 (session, `clearSession`,
> links, mock utilities) and GB-008 (form kit incl. `destructive` button). Built against the
> contract with a **mocked API client**.

## Goal

A signed-in user finds, in one settings screen, the legal and contact pages, can sign out, can
change the password (Should) and can delete the account after reading what will be lost and
entering the current password. Nothing is deleted without the right password; the outcome of an
interrupted deletion is explained.

## Scope

- `features/account/`: `screens/SettingsScreen`, `screens/ChangePasswordScreen` (Should),
  `screens/DeleteAccountScreen`, `api/settings.api.ts`, hooks, i18n keys, tests.
- Routes: `(app)/settings/index`, `(app)/settings/change-password`,
  `(app)/settings/delete-account`. The GB-007 file `(app)/settings.tsx` becomes
  `(app)/settings/index.tsx` (route path `/settings` unchanged).

## Assumptions

1. **A1** — The settings screen is reached from the own profile (GB-025 adds the entry "Einstellungen"
   there); this ticket only provides the route.
2. **A2** — Sign-out needs no confirmation (it is undone by signing in again). Deletion has its own
   screen with an explanation and the password; no extra dialog.
3. **A3** — After a successful deletion the app calls `clearSession()` (no sign-out request) and
   navigates to `(auth)/sign-in` with the route parameter `notice=account-deleted` (no personal
   data). The sign-in screen (GB-020 FR-1, AC-9a) shows "Dein Konto wurde gelöscht." as a visible
   status message and announces it once; this ticket makes no announcement of its own, so the text
   is not read twice. The target route is inside `(auth)`, so the guard does not redirect again.
4. **A4** — Change password (priority **Should**, first to cut) is AC-10 to AC-15; after success the
   screen stays open and shows the success text and a button back to the settings.
5. **A5** — Texts are drafts (German, i18n keys); Kübra reviews them in the PR.
6. **A6** — This ticket does not depend on GB-019 or GB-020 (until GB-020 is merged, the sign-in
   route shows the GB-007 placeholder; the parameter is simply ignored there). The password and form-error texts
   below are the same strings as in those tickets. If the i18n key group `account.formErrors.*`
   (and the password-length validators in `features/account/model/`) already exist when this
   ticket runs, the developer reuses them; otherwise creates them with exactly the texts above,
   so the later ticket finds them.

## Texts (German)

| Key | Text |
|---|---|
| settings title | Einstellungen |
| section headings | Rechtliches und Kontakt · Konto |
| link rows | Datenschutzerklärung · Nutzungsbedingungen · Impressum · Kontakt |
| link error | Die Seite konnte nicht geöffnet werden. |
| account rows | Passwort ändern · Abmelden · Konto löschen |
| change title / labels / hint | Passwort ändern / Aktuelles Passwort · Neues Passwort / Mindestens 8 Zeichen, besser 12 oder mehr. |
| change primary / success | Passwort ändern / Dein Passwort wurde geändert. Auf anderen Geräten wurdest du abgemeldet. |
| change back | Zurück zu den Einstellungen |
| change errors | current wrong: Das aktuelle Passwort ist falsch. · current empty: Bitte gib dein aktuelles Passwort ein. · new short: Das Passwort muss mindestens 8 Zeichen lang sein. · new long: Das Passwort darf höchstens 128 Zeichen lang sein. · new common: Dieses Passwort ist zu bekannt. Bitte wähle ein anderes. |
| delete title | Konto löschen |
| delete explanation | Wenn du dein Konto löschst, werden dein Konto, dein Profil, dein Foto, dein Studio und deine Level-Angaben sofort und endgültig gelöscht. Das kann nicht rückgängig gemacht werden. |
| delete instruction / label | Gib zur Bestätigung dein aktuelles Passwort ein. / Passwort |
| delete primary / cancel | Konto endgültig löschen / Abbrechen |
| delete errors | wrong: Das Passwort ist falsch. Es wurde nichts gelöscht. · empty: Bitte gib dein Passwort ein. · offline: Keine Verbindung. Wir wissen nicht, ob dein Konto gelöscht wurde. Prüfe dein Netz und versuche es erneut. Ist es schon gelöscht, kommst du danach zur Anmeldung. |
| delete notice (shown and announced by GB-020 on sign-in) | Dein Konto wurde gelöscht. |
| form errors | offline: Keine Verbindung. Deine Eingaben bleiben erhalten. Bitte versuche es erneut. · generic: Etwas ist schiefgelaufen. Bitte versuche es später erneut. · rate (≥ 60 s): Zu viele Versuche. Bitte versuche es in {{minutes}} Minuten erneut. · rate (< 60 s): Zu viele Versuche. Bitte versuche es in {{seconds}} Sekunden erneut. (minutes rounded up) |

## Requirements

### Settings screen

- **FR-1** — `(app)/settings/index` renders `SettingsScreen` (`FormScreen`-like scrolling screen
  titled "Einstellungen") with two section headings (role `header`, size `section`) and rows
  as `TextLink`/`Button` elements in this order: **Rechtliches und Kontakt**: "Datenschutzerklärung",
  "Nutzungsbedingungen", "Impressum", "Kontakt" (role `link`; each calls `openLink` with
  `links.privacyUrl`, `termsUrl`, `imprintUrl`, `contactUrl`); **Konto**: "Passwort ändern" (role
  `link`, navigates to `settings/change-password`), "Abmelden" (role `button`, variant
  `secondary`), "Konto löschen" (role `link`, navigates to `settings/delete-account`). The four
  link rows of the first section are `TextLink`s with `external` (GB-008 FR-4: indicator and
  hint "öffnet außerhalb der App"); "Passwort ändern" and "Konto löschen" are in-app and do not
  set it. "Konto löschen" is a link row, not a button: its label is shown in `color.status.error`
  with a chevron glyph (`›`, hidden from assistive technology) after the text; it is told apart
  by its text, the chevron and its position (separated from "Abmelden" by at least `space.4`),
  never by colour alone. When
  `openLink` resolves `false` the text "Die Seite konnte nicht geöffnet werden." appears as a live
  region and nothing else changes.
- **FR-2** — "Abmelden" calls `signOut()` of GB-007 once (button busy while pending, second press
  ignored). Afterwards the session is `signedOut`, the query cache is empty, and the guard shows
  `(auth)/sign-in`, whether the sign-out request succeeded or failed.

### Change password (Should)

- **FR-3** — `(app)/settings/change-password` renders `ChangePasswordScreen`: `PasswordField`
  "Aktuelles Passwort" (`current-password`), `PasswordField` "Neues Passwort" (`newPassword`, hint),
  primary "Passwort ändern". Client checks: current empty → text "current empty"; new password
  length 8 to 128 code points as typed (texts of the table); no request on a failure, summary
  `FormError` with focus.
- **FR-4** — On valid input `PUT /me/password {currentPassword, newPassword}` (authenticated);
  `204` → clear both fields, show the success text (live region, announced once) and a button
  "Zurück zu den Einstellungen"; `400` with `currentPassword` `WRONG_PASSWORD` → field error
  "Das aktuelle Passwort ist falsch." (both entries kept); `400` with `newPassword` codes → the
  texts of the table; `429` → rate `FormError`; `NetworkError` → offline `FormError`; other →
  generic; `FormError`s take focus. While pending the button is busy; double press → one request.

### Delete account

- **FR-5** — `(app)/settings/delete-account` renders `DeleteAccountScreen`: title "Konto löschen"
  (header), the explanation text and the instruction (both visible text, before the field),
  `PasswordField` "Passwort" (`current-password`), a `destructive` button "Konto endgültig
  löschen", a `secondary` button "Abbrechen" (returns to the settings without any request). Empty
  password → text "Bitte gib dein Passwort ein." next to the field, no request, summary focus.
- **FR-6** — With a password: `POST /me/deletion {password}` (authenticated); busy while pending
  and a second press sends nothing. `204` → `clearSession()` and navigate to
  `(auth)/sign-in?notice=account-deleted` (A3). `400` with `password` `WRONG_PASSWORD` → field error "Das Passwort ist falsch.
  Es wurde nichts gelöscht." (announced), password kept, nothing else changes. `429` → rate
  `FormError`. `NetworkError` → `FormError` "delete offline"; the entered password is kept; a
  retry that gets `401` (the account is already gone) ends in the sign-in screen through the
  normal forced sign-out of GB-007. Other → generic.
- **FR-7** — Titles are `header`; focus moves to the title on mount; the passwords are held in
  component state only and never written to storage, params or logs; every screen is reachable only
  when signed in (guard of GB-007).

## Acceptance criteria

### Settings and links (story AC-28, AC-23)

- **AC-1** — Given the settings screen, Then `getByRole("header",{name:"Einstellungen"})`, the two
  section headings, and in this order the elements: links "Datenschutzerklärung",
  "Nutzungsbedingungen", "Impressum", "Kontakt", then link "Passwort ändern", button "Abmelden",
  link "Konto löschen" exist; "Konto löschen" is reachable without opening any other screen;
  focus is on the title on mount.
- **AC-2** — (AC-28) Given the four link rows, When each is pressed, Then `openLink` is called with
  `links.privacyUrl`, `links.termsUrl`, `links.imprintUrl`, `links.contactUrl` respectively; when
  `openLink` resolves `false`, "Die Seite konnte nicht geöffnet werden." is shown in a live region,
  and the screen stays usable.
- **AC-2a** — (external links) Given the settings screen, Then the four link rows of "Rechtliches
  und Kontakt" each have the external-link indicator and the accessibility hint "öffnet außerhalb
  der App" while their names stay "Datenschutzerklärung", "Nutzungsbedingungen", "Impressum",
  "Kontakt"; "Passwort ändern" and "Konto löschen" have neither indicator nor hint.
- **AC-3a** — (not by colour alone) Given the row "Konto löschen", Then `getByRole("link",{name:
  "Konto löschen"})` exists (role `link`, not `button`); its text colour is the token
  `color.status.error` (contrast pair of GB-008 AC-1, at least 4.5); a chevron glyph follows the
  label and is hidden from assistive technology; the accessible name is exactly "Konto löschen";
  the vertical distance between "Abmelden" and "Konto löschen" is at least `space.4`; and when the
  colour is ignored (test with the colour style removed) the row is still identifiable by text and
  chevron.
- **AC-3** — (AC-23) When "Konto löschen" is pressed, Then the route is `settings/delete-account`;
  "Passwort ändern" → `settings/change-password`; the route `/settings` still resolves (the old
  file is gone).
- **AC-4** — (AC-A1 to A4) Given the settings screen at font scale 2, Then the a11y helper reports
  no violation, no element has a fixed height, width or `numberOfLines`, every row has
  `minHeight` and `minWidth` of at least 48, and all rows are in the accessibility order of AC-1.

### Sign-out (story AC-17)

- **AC-5** — Given a signed-in session (secure-store mock holds a refresh token), When "Abmelden"
  is pressed and the mock answers `204`, Then exactly one `DELETE /auth/sessions/current` is sent,
  the secure-store key is deleted, the query cache is empty, the status is `signedOut`, and the
  route is `(auth)/sign-in`; navigating back does not return to the app.
- **AC-6** — Given the `DELETE` fails with `NetworkError` or `500`, Then the same local result:
  `signedOut`, key deleted, cache empty, sign-in shown; no error screen.
- **AC-7** — Given two presses in a row, Then one request is sent.

### Delete account (story AC-24 to AC-26, edge)

- **AC-8** — (AC-24) Given the delete screen, Then the title, the explanation text and the
  instruction text of the table are rendered as visible text **before** the password field in the
  accessibility order; `getByLabelText("Passwort")` is hidden by default (toggle "Passwort
  anzeigen"); `getByRole("button",{name:"Konto endgültig löschen"})` has the `destructive` style
  (fill `color.status.error`, text `color.text.onAccent`) and `getByRole("button",{name:
  "Abbrechen"})` exists; focus on the title on mount.
- **AC-9** — (AC-24) Given an empty password, When the destructive button is pressed, Then no
  request is sent, "Bitte gib dein Passwort ein." is shown next to the field, the summary has focus.
- **AC-10** — (AC-25) Given `400` with `password` `WRONG_PASSWORD`, Then "Das Passwort ist falsch.
  Es wurde nichts gelöscht." appears (role `alert`, announced), the typed password is kept, the
  session is still `signedIn`, the cache and storage are untouched, the button is enabled again.
- **AC-11** — (AC-26) Given the right password and `204`, Then one `POST /me/deletion {password}` is
  sent, `clearSession()` ran (secure-store key deleted, cache empty, status `signedOut`, **no**
  `DELETE /auth/sessions/current` request), and the route is `(auth)/sign-in` with the parameter
  `notice=account-deleted` (no other parameter, no email or password in it); this screen makes no
  `announceForAccessibility` call (the visible and announced text is built and tested in GB-020
  AC-9a, so this ticket needs no dependency on GB-020).
- **AC-12** — (edge) Given `NetworkError` on deletion, Then the offline `FormError` of the table
  with focus is shown, the password is kept, the session is unchanged; given the retry then gets
  `401 UNAUTHENTICATED` and the refresh answers `401`, Then the user ends at `(auth)/sign-in` with
  an empty cache (no error screen).
- **AC-13** — (double submit) Given a pending deletion, When the button is pressed three times,
  Then one request is sent and the button is busy and disabled.
- **AC-14** — Given `429` with 900 s, Then "Zu viele Versuche. Bitte versuche es in 15 Minuten
  erneut." and the session stays; given `500`, the generic text.
- **AC-15** — Given "Abbrechen", Then the route is `settings` and no request was sent.
- **AC-16** — (privacy) Given the delete and change-password flows, Then no password appears in
  route params, provider values, storage mocks, `console.*` output or error messages.
- **AC-17** — (AC-A1 to A4) Given the delete screen at font scale 2 in the states default, field
  error, `FormError`, loading, Then the a11y helper reports no violation, no fixed sizes exist,
  the explanation text wraps completely, controls are at least 48×48.

### Change password (Should; story AC-22)

- **AC-18** — (Should) Given the screen, Then header "Passwort ändern", `getByLabelText(
  "Aktuelles Passwort")`, `getByLabelText("Neues Passwort")` (both with show/hide toggles), button
  "Passwort ändern"; focus on the title.
- **AC-19** — (Should) Given an empty current password, a 7-character and a 129-character new
  password, Then no request, the texts of the table next to the fields, summary focus,
  entries kept.
- **AC-20** — (Should) Given valid entries and `204`, Then one `PUT /me/password
  {currentPassword, newPassword}` is sent, both fields are cleared, "Dein Passwort wurde geändert.
  Auf anderen Geräten wurdest du abgemeldet." is shown and announced once, the button "Zurück zu den
  Einstellungen" is shown and returns to the settings, and the session stays `signedIn`.
- **AC-21** — (Should) Given `400` `currentPassword` `WRONG_PASSWORD`, Then "Das aktuelle Passwort
  ist falsch." next to that field (announced), both entries kept; given `newPassword` `TOO_COMMON`,
  the "new common" text; given both errors at once, both texts and the summary list both.
- **AC-22** — (Should) Given `429`, `NetworkError`, `500`, Then the rate, offline and generic
  `FormError`s with focus and entries kept; double press → one request.
- **AC-23** — (Should) Given the change-password screen at font scale 2 in all states, Then the a11y
  helper reports no violation and no fixed sizes exist.

### Cross-cutting

- **AC-24** — Given the three route files, Then each contains only an import and a default export
  rendering the screen and no string literals; `src/app/(app)/settings.tsx` no longer exists;
  GB-007 AC-18 still passes.
- **AC-25** — Given the source, Then no `.tsx` contains hard-coded user-visible text, colour
  literals or `allowFontScaling={false}`, no import from another feature; every text of the table
  exists in the i18n file; `npm run lint -w @gymbro/mobile` and `npm test -w @gymbro/mobile` exit
  0; no new dependency.

## Edge cases

| Case | Expected |
|---|---|
| Sign-out request fails | Local sign-out anyway (AC-6) |
| Wrong password on deletion | Nothing deleted, message (AC-10) |
| Deletion interrupted by network loss | Message says the result is unknown and how it resolves; retry works (AC-12) |
| Signed out on another device after password change | Next call fails `401`, sign-in screen (GB-007) |
| Many wrong passwords | Rate text (AC-14) |
| Contact or legal page cannot be opened | Text, screen stays usable (AC-2) |
| Placeholder URLs in developer builds | Open as given; real pages come with B-15 / B-17 |
| Double tap on any button | One request (AC-7, AC-13, AC-22) |
| 200 % font, landscape, screen reader, switch | No fixed sizes; names, roles and order per ACs; device rendering is part of the pre-release audit |
| Reduce motion | No animation used |

## Quality requirements

- **Accessibility (WCAG 2.1 AA / BFSG):** 1.3.1 and 4.1.2 headings, roles and names (AC-1, AC-8,
  AC-18); 1.3.2 / 2.4.3 order and focus (AC-1, AC-8); 1.4.1 destructive action told by text, not
  only colour (button label, explanation text; settings row "Konto löschen" by text, chevron and
  position, AC-3a); 1.4.3 contrast of `destructive` (7.56, GB-008);
  1.4.4 / 1.4.10 (AC-4, AC-17, AC-23); 2.1.1 keyboard / switch (roles and names); 2.4.6; 2.5.3;
  2.5.5-equivalent 48 touch size (AC-4); 3.3.1 / 3.3.3 errors with suggestion (AC-9, AC-10, AC-19,
  AC-21); **3.3.4 error prevention for legal and data deletion:** the consequence is stated in text
  and the current password is required before anything happens (AC-8, AC-10, AC-11); 4.1.3 status
  messages announced (AC-2, AC-20; the deletion notice is shown and announced on sign-in, AC-11,
  GB-020 AC-9a).
- **Security:** passwords only in component state (AC-16); deletion needs re-authentication; the
  app does not retry a deletion automatically; secrets never logged.
- **Privacy (GDPR):** the user can delete all data in the app (Art. 17); the text names what is
  deleted (AC-8); after success no personal data stays on the device (secure store and cache
  cleared, AC-11); legal pages reachable (AC-2).
- **Performance:** each screen renders in under 300 ms in the Jest environment (pass bound 1 s).
- **Compatibility:** iOS and Android, Expo SDK 58, German only.

## Out of scope

- The entry from the profile to the settings (GB-025); the legal pages themselves (B-15), the web
  deletion-request page (B-17). The visible notice on the sign-in screen is built in GB-020; this
  ticket only passes the route parameter.
- Email change, data export, session or device list, sign-out of all devices.
- Real API calls, Maestro flows, HTML preview and visual polish.
- Pre-release manual accessibility audit.

## Test expectations

- Component tests (RNTL, `renderWithProviders`, mocked API client, secure-store mock, mocked
  `openLink` and `AccessibilityInfo`): AC-1 to AC-23.
- File and command checks: AC-24, AC-25. Each test name contains its AC id.
- No manual tests.

## Changelog

- 2026-12-11: aligned with architect decisions (no content change; assumptions A1 to A6 confirmed by architect 2026-12-11).
- 2026-12-11: aligned with preview findings (deletion navigates to sign-in with `notice=account-deleted`, A3, FR-6, AC-11; legal and contact links use `external`, FR-1, AC-2a; "Konto löschen" row confirmed as link, not by colour alone, FR-1, AC-3a).
