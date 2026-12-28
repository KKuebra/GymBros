---
ticket_id: GB-044
feature: app-store-release
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-043, GB-034]
status: approved
---

# GB-044 — Settings screen and in-app account deletion

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `story.md` (US-5, US-6; AC-22 to
> AC-25, AC-30, AC-31, AC-40 settings part), `design.md` §3.2, §3.4, §6.2 (`POST /v1/me/deletion`),
> `preview/notes.md` (flow 4, flow 5.3, wording `st.*`, `del.*`, decision "Settings screen"),
> `preview/index.html` (`settings`, `delete` states). Supersedes the never-run GB-021 and GB-017.
> Accessibility is not a requirement (project override 2026-12-14).

## Goal
A signed-in user reaches a settings screen from the profile, opens terms, privacy, support and the
OpenStreetMap source in the browser in the app language, signs out, and deletes the account after
entering the password; the account and its data are gone and the app shows the start screen.

## Context
- Today the profile (`OwnProfileScreen`) has the sign-out button and no settings. No `openLink` helper
  exists. `legalLinks(language)` comes from GB-043; `ListRow`, `Toast`, `ConfirmDialog` from GB-041.
- `POST /v1/me/deletion {password}` answers `204` and ends the session; a retry afterwards answers
  `401` (design §3.4). The request type `DeleteAccountRequest` comes from `@gymbro/shared` (added by
  GB-034, hence `depends_on`); the app defines no local copy.
- The route for the blocked-people list is `settings/blocked`; its screen is built in GB-049. This
  ticket adds the row and a placeholder route (title only) so the row works.

## Scope
- Profile: new row "Einstellungen" (opens `/settings`); the sign-out button moves to the settings.
- Routes: `settings` (screen), `settings/blocked` (placeholder: screen with the title "Blockierte
  Personen" only, replaced by GB-049), `settings/delete-account`.
- `features/account/`: `SettingsScreen`, `DeleteAccountScreen`, `api` call, hook.
- `shared/lib/open-link` (`openLink(url): Promise<boolean>`, wraps React Native `Linking`, never
  throws) and the text `common.linkError` (also used by GB-045).
- Two outcome texts for deletion: success view and "deleted?" notice on the start screen after a `401`
  retry.

## Out of scope
- Blocked-people list content (GB-049), terms re-accept (GB-045), change password, change email, data
  export, language setting, notifications settings.
- A confirmation dialog after the password (design: the destructive button names the result).
- Deleting through the website (the privacy page offers email as an alternative; GB-040).

## Acceptance criteria

### Entry and layout
- **AC-1** (AC-22) — Given the own profile, Then a row "Einstellungen" is shown; pressing it opens the
  settings screen. The sign-out button is no longer on the profile screen.
- **AC-2** (AC-22, AC-30) — Given the settings screen, Then it shows in this order: title
  "Einstellungen"; section "Konto" with the row "Blockierte Personen"; section "Rechtliches und Hilfe"
  with the rows "Nutzungsbedingungen", "Datenschutzerklärung", "Hilfe und Kontakt" (each with the
  external-link marker); the line "Studiodaten: © OpenStreetMap-Mitwirkende"; the secondary button
  "Abmelden"; the danger row "Konto löschen"; the line "GymBro Version {version}" with the app version
  from the existing app configuration (no new package).
- **AC-3** (AC-22) — Given the settings screen, Then "Konto löschen" is the last pressable element,
  is rendered with the danger variant (red text), and at least 16 points of space separate it from
  "Abmelden".
- **AC-4** (AC-30) — Given app language `de` (or `en`), When I press "Nutzungsbedingungen",
  "Datenschutzerklärung", "Hilfe und Kontakt" or the OSM line, Then `openLink` is called with
  `legalLinks(language).terms`, `.privacy`, `.support` or `.osmCopyright`.
- **AC-5** (AC-31) — Given `openLink` resolves `false` (or the system cannot open the URL), Then the
  text "Die Seite konnte nicht geöffnet werden." (EN: "The page could not be opened.") is shown on
  the screen, the app does not crash and the screen stays usable.
- **AC-6** (AC-19 route) — Given the row "Blockierte Personen", When pressed, Then the route
  `settings/blocked` opens and shows the title "Blockierte Personen".

### Sign-out
- **AC-7** — Given "Abmelden", When pressed, Then the existing sign-out runs once (a second press
  while pending does nothing), the local session and query cache are cleared and the start screen of
  signed-out users is shown, also when the sign-out request fails.

### Delete account
- **AC-8** (AC-23) — Given the delete screen (`settings/delete-account`), Then it shows the title
  "Konto löschen", the lead "Du löschst dein GymBro-Konto endgültig. Das kann nicht rückgängig gemacht
  werden.", the heading "Das wird sofort gelöscht" with the five lines ("Dein Profil mit Foto, Level
  und Trainingszielen", "Deine Anfragen und Trainingspartner", "Alle Chats und Nachrichten", "Deine
  Beiträge in der Community", "Deine Anmeldedaten (E-Mail und Passwort)"), the note "Meldungen, die du
  geschickt hast, bleiben ohne deinen Namen gespeichert, damit wir andere schützen können.", a masked
  password field labelled "Passwort zur Bestätigung", the destructive button "Konto endgültig löschen"
  and a "Abbrechen" action that goes back without any request.
- **AC-9** (AC-24) — Given an empty password, When I press the destructive button, Then no request is
  sent and a field error "Bitte gib dein Passwort ein." is shown.
- **AC-10** (AC-24) — Given a password and the API answers `204`, Then exactly one `POST /v1/me/
  deletion {password}` was sent; the stored tokens and the query cache are cleared on the device; no
  sign-out request is sent; and the success view is shown with the title "Dein Konto ist gelöscht", the
  text "Deine Daten wurden entfernt. Danke, dass du dabei warst." and the button "Zur Startseite". The
  success view stays until the button is pressed (no automatic redirect); the button opens the start
  screen of signed-out users.
- **AC-11** (AC-24) — Given the account was deleted, When I sign up again with the same email on the
  start screen, Then the normal sign-up form works (no local state remains that blocks it; the
  server-side acceptance is GB-034).
- **AC-12** (AC-25) — Given the API answers `400` with field `password` and code `WRONG_PASSWORD`,
  Then the field error "Das Passwort stimmt nicht. Es wurde nichts gelöscht." is shown, the typed
  password is kept, the session is unchanged and the button is enabled again.
- **AC-13** (AC-25) — Given a network error (no response), Then the message "Keine Verbindung. Wir
  wissen nicht, ob dein Konto gelöscht wurde. Prüfe dein Netz und versuche es erneut." is shown, the
  password is kept, the session is unchanged and the same button retries.
- **AC-14** (AC-25) — Given the retry from AC-13 gets `401` (the account was deleted, the session is
  gone), Then the local session is cleared and the start screen of signed-out users is shown with the
  notice "Wenn dein Konto gelöscht wurde, kannst du dich neu registrieren." (no claim that it was
  deleted).
- **AC-15** — Given the request is pending, When the button is pressed again, Then no second request is
  sent and the button shows its busy state with the text "Wird gelöscht …".
- **AC-16** — Given `429`, Then the message "Zu viele Versuche. Bitte versuche es in ein paar Minuten
  erneut." is shown and the session is unchanged; given any other error, Then the generic error text
  of the app is shown.
- **AC-17** — Given the delete flow, Then the password appears nowhere except the field's own state:
  not in route parameters, storage, `console` output or error texts.

## Edge cases
| Case | Expected |
|---|---|
| Sign-out while offline | Local sign-out anyway (AC-7) |
| Deletion while another device is signed in | That device's next request returns `401` → start screen (existing behaviour) |
| App killed during the deletion request | On next start the stored token may be invalid → `401` → start screen; no data is shown |
| Wrong password five times in 15 minutes | `429` text (AC-16); nothing deleted |
| System cannot open the web link | AC-5; settings stays usable |
| App version not readable | The version line is omitted; no crash |
| User reaches `settings/delete-account` while signed out (deep link) | The existing route guard sends them to the start screen |
| Deleting while a gym is pending | Nothing special in the app; the server removes pending gyms (GB-034) |

## API calls used
| Call | Request | Response | Errors handled |
|---|---|---|---|
| `POST /v1/me/deletion` | `{ password }` | `204` | `400` `password` `WRONG_PASSWORD`/`REQUIRED`; `401`; `429`; network error |
| existing sign-out call | – | – | any failure → local sign-out |

## Texts reference (wording table, `preview/notes.md`)
`pr.settings`, `st.title`, `st.account`, `st.blocked`, `st.legal`, `st.terms`, `st.privacy`,
`st.support`, `st.sources`, `st.signOut` ("Abmelden"/"Sign out"), `st.delete`, `st.version`, `del.*`
(all rows). Not in the table, drafted here for Kübra's review:

| Key | DE | EN |
|---|---|---|
| `common.linkError` | Die Seite konnte nicht geöffnet werden. | The page could not be opened. |
| `del.empty` | Bitte gib dein Passwort ein. | Please enter your password. |
| `del.gone` | Wenn dein Konto gelöscht wurde, kannst du dich neu registrieren. | If your account was deleted, you can sign up again. |
| `del.rate` | Zu viele Versuche. Bitte versuche es in ein paar Minuten erneut. | Too many attempts. Please try again in a few minutes. |

`del.wrong` is taken from the table as "Das Passwort stimmt nicht. Es wurde nichts gelöscht." The
preview row `st.optional` (optional-feature note) is a preview artefact and is not built.

## Test notes
- RNTL with mocked API client, secure-store mock, mocked `Linking`/`openLink`, mocked router.
- Cover AC-1 to AC-17; test names contain the AC id. Retry sequence AC-13 → AC-14 as one test.
- `openLink` unit test: resolves `true` when `Linking.openURL` succeeds, `false` when it rejects or
  `canOpenURL` is false.
