---
ticket_id: GB-045
feature: app-store-release
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-044, GB-033]
status: approved
---

# GB-045 — Sign-up terms checkbox with links and one-time terms re-accept

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `story.md` (US-6; AC-27, AC-29,
> AC-31), `design.md` §3.7, §6.2 (`GET /v1/me`, `PUT /v1/me/terms-acceptance`, `POST /v1/accounts`),
> `preview/notes.md` (flow 5, wording `su.terms`, `ra.*`), `preview/index.html` (`signup`,
> `reaccept` states). Accessibility is not a requirement (project override 2026-12-14).

## Goal
New users accept the terms and privacy policy through links they can open before ticking; existing
users see the new terms once, must accept to continue, and can instead sign out or delete the account.

## Context
- Today: sign-up has a mandatory checkbox "Ich akzeptiere die Nutzungsbedingungen." without links; the
  request sends the accepted version; `EntryGate` routes by `nextOnboardingStep` from `GET /v1/me`.
- GB-033 (backend) bumps the version to `2027-01` and adds `termsAcceptanceRequired` to `GET /v1/me`
  and `PUT /v1/me/terms-acceptance`. The gate is enforced **in the app only** (design §3.7).
- Needs from earlier tickets: `CheckboxField` with links and `Toast` (GB-041), `legalLinks`
  (GB-043), `openLink`, settings and delete route (GB-044).

## Scope
- Sign-up screen: checkbox text with two links, error text, request with the current terms version.
- `TermsUpdateScreen` (re-accept) with accept, decline and the declined state; gate in `EntryGate`.
- Use of the contract types `MeResponse` (with `termsAcceptanceRequired`) and `AcceptTermsRequest` from `@gymbro/shared` (added by GB-033, hence `depends_on`); no local copies.

## Out of scope
- Server-side blocking of un-accepted users (not built by design); terms text (GB-040); a history of
  accepted versions; re-accept for changed privacy text only.
- Sign-in screen changes; the verify and onboarding screens.

## Acceptance criteria

### Sign-up
- **AC-1** (AC-27) — Given the sign-up screen, Then the checkbox label reads "Ich akzeptiere die
  Nutzungsbedingungen und habe die Datenschutzerklärung gelesen." with "Nutzungsbedingungen" and
  "Datenschutzerklärung" as links (English: "I accept the Terms of Use and have read the Privacy
  Policy.").
- **AC-2** (AC-27) — Given I press a link, Then `openLink` is called with `legalLinks(language).terms`
  or `.privacy`, the checkbox state does not change, and all form entries stay as typed after I return.
- **AC-3** (AC-31) — Given `openLink` resolves `false`, Then the text "Die Seite konnte nicht geöffnet
  werden." is shown, nothing crashes, and the checkbox state and the form entries are kept.
- **AC-4** (AC-27) — Given the box is not ticked, When I press the submit button, Then no request is
  sent and the error "Bitte akzeptiere die Nutzungsbedingungen." is shown next to the checkbox.
- **AC-5** (AC-27) — Given the box is ticked and all other fields are valid, When I submit, Then
  `POST /v1/accounts` contains `acceptedTermsVersion` equal to `CURRENT_TERMS_VERSION` of
  `@gymbro/shared` (`"2027-01"`) and `locale` as in GB-043.
- **AC-6** — Given the box was ticked and I untick it, Then the error appears again only after the next
  submit attempt (not while ticking).

### Re-accept gate
- **AC-7** (AC-29) — Given `GET /v1/me` returns `termsAcceptanceRequired: true`, Then the app shows
  `TermsUpdateScreen` before any other screen (before the deck and before onboarding steps), and no
  other screen can be reached by back navigation.
- **AC-8** (AC-29) — Given the screen, Then it shows the title "Neue Nutzungsbedingungen", the text
  "Wir haben die Nutzungsbedingungen aktualisiert. Neu sind Regeln für die Community und die
  Möglichkeit, Personen und Inhalte zu melden und zu blockieren.", the rule line "Wer andere belästigt
  oder anzügliche Inhalte teilt, wird ausgeschlossen. Wir dulden das nicht.", the line "Lies die
  Nutzungsbedingungen und die Datenschutzerklärung." with both links (same behaviour as AC-2/AC-3),
  the primary button "Akzeptieren und weiter" and the secondary button "Nicht akzeptieren".
- **AC-9** (AC-29) — Given I press "Akzeptieren und weiter", Then `PUT /v1/me/terms-acceptance {
  version: CURRENT_TERMS_VERSION }` is sent once, the button shows "Wird gespeichert …" and is not
  pressable while pending; on `204` the toast "Danke. Neue Bedingungen akzeptiert." is shown, `GET
  /v1/me` is refetched and the app continues to the route the entry gate chooses (deck or the next
  onboarding step).
- **AC-10** (AC-29) — Given the PUT fails (network error, `5xx`, or `400
  TERMS_VERSION_OUTDATED`), Then the screen stays, the error text "Das hat nicht geklappt. Prüfe deine
  Verbindung und versuche es noch einmal." is shown, and the same button retries.
- **AC-11** (AC-29) — Given I press "Nicht akzeptieren", Then the declined state is shown with the
  title "Ohne Zustimmung geht es nicht weiter", the text "Du kannst GymBro nur mit den neuen Bedingungen
  nutzen. Du kannst dich auch abmelden oder dein Konto löschen.", and three actions: "Doch akzeptieren"
  (back to the re-accept screen), "Abmelden" (signs out as in GB-044 AC-7) and "Konto löschen" (opens
  the delete screen of GB-044).
- **AC-12** (AC-29) — Given I am on the declined state, Then no other part of the app is reachable
  (no tab bar, no back to the deck).
- **AC-13** (AC-29) — Given I close the app on the re-accept or declined screen and reopen it, Then the
  re-accept screen is shown again (nothing is stored locally).
- **AC-14** (AC-29) — Given `GET /v1/me` returns `termsAcceptanceRequired: false` (also for users who
  just signed up), Then the re-accept screen is never shown.
- **AC-15** — Given the response of `GET /v1/me` has no `termsAcceptanceRequired` field (old API),
  Then it is treated as `false`.

## Edge cases
| Case | Expected |
|---|---|
| Re-accept screen while offline at start | Existing error view of `GET /v1/me` with retry; the gate decides after a successful response |
| Double press on accept | One PUT (AC-9) |
| User deletes the account from the declined state | Delete flow of GB-044; success returns to the start screen |
| Accept succeeds, then `GET /v1/me` refetch fails | Error view with retry; the PUT is not repeated |
| Link opens, user returns | Form entries and the re-accept screen are as left |
| Terms version bumped again later | The gate shows again once for everyone with an older stored version (server decides) |
| Sign-up with an older cached app version | Server rejects the version (GB-033); not handled in this ticket beyond the existing generic error |

## API calls used
| Call | Request | Response | Errors handled |
|---|---|---|---|
| `GET /v1/me` | – | `{ userId, nextOnboardingStep, termsAcceptanceRequired: boolean }` | `401` (existing) |
| `PUT /v1/me/terms-acceptance` | `{ version }` | `204` (idempotent) | `400` `version` `TERMS_VERSION_OUTDATED`; `401`; network |
| `POST /v1/accounts` | existing + `acceptedTermsVersion = "2027-01"`, `locale` | `202` | existing |

## Texts reference (wording table, `preview/notes.md`)
`su.terms`, `su.termsErr` (unchanged: "Bitte akzeptiere die Nutzungsbedingungen."), `st.terms`,
`st.privacy`, `ra.*` (all rows), toast "Danke. Neue Bedingungen akzeptiert." / "Thanks. New terms
accepted." (from the preview). Not in the table, drafted for Kübra's review: `ra.error` DE "Das hat
nicht geklappt. Prüfe deine Verbindung und versuche es noch einmal." / EN "That did not work. Check
your connection and try again."; `common.linkError` from GB-044.

## Test notes
- RNTL with mocked API client and mocked `openLink`; entry-gate unit tests extend the existing
  `entry-route` tests (terms gate before onboarding step, AC-7, AC-14, AC-15).
- Each AC gets a test whose name contains its id; no a11y tests.
