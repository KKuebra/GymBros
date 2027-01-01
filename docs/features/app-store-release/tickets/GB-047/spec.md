---
ticket_id: GB-047
feature: app-store-release
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-046]
status: approved
---

# GB-047 — Create a gym, pending confirmation and "Wartet auf Freigabe" badge

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `story.md` (US-9; AC-43,
> AC-44 badge, AC-45, AC-46, AC-47), `design.md` §5.5, §6.1, §6.2 (`POST /v1/gyms`), §3.5,
> `preview/notes.md` (flow 6.2, 6.3, 6.5; decision "country: no default"), `preview/index.html`
> (`gym-create`, `gym-pending` states). Accessibility is not a requirement (project override).

## Goal
A member whose gym is missing creates it with name, city and country, can use the app at once, sees
the badge "Wartet auf Freigabe" next to the gym until Kübra approves it, and is told when the limit of
open gyms is reached.

## Context
- `POST /v1/gyms {name, city, countryCode}` → `201 { gym }` with `status: "pending"`; `200` with the
  same body for a duplicate pending gym of the caller (same name, city, country). Errors: `400` fields
  `name`/`city` (`REQUIRED`, `TOO_LONG`, `INVALID_CHARACTERS`), `countryCode` (`REQUIRED`,
  `INVALID_VALUE`); `409 PENDING_GYM_LIMIT`; `429` (5 per day).
- Limits: name ≤ 80 characters, city ≤ 80, at most 3 pending gyms per user (`GYM_NAME_MAX`,
  `GYM_CITY_MAX`, `MAX_PENDING_GYMS_PER_USER`). The text uses the constant, never a hard-coded "3".
- After creating, the app saves the gym as the user's own: `PUT /v1/me/gym-membership {gymId,
  hasWellpass: false}`. A rejected gym removes the membership server-side; `GET /v1/me` then returns
  `nextOnboardingStep: "gym"` and the existing entry gate sends the user to the gym search (AC-45).
- Routes `onboarding/gym-create` and `edit/gym-create`; reached from the "no result" state of GB-046.

## Scope
- `GymCreateScreen` (form, errors, limit, network error), the pending confirmation screen, the badge on
  the own profile, the rule that the entry gate returns to the gym step.

## Out of scope
- Approval, rejection, merge (operator CLI, GB-030); mail to the creator (none by design).
- Editing or deleting an own pending gym in the app; showing the pending gyms list.
- Address, map position, opening hours, photos of the gym.
- The pending state of the empty deck (GB-048).

## Acceptance criteria

### Form
- **AC-1** (AC-43) — Given the create screen, Then it shows the title "Studio anlegen", the intro "Dein
  Studio fehlt? Trag es ein. Du kannst es sofort nutzen. Andere sehen es erst, wenn wir es freigegeben
  haben.", the fields "Name des Studios" and "Stadt", the country choice "Land" with two options
  "Deutschland" and "Thailand" of which none is selected, and the button "Studio anlegen".
- **AC-2** (AC-43) — Given I came from the empty search result, Then the name field is prefilled with
  the trimmed search text, cut to 80 characters.
- **AC-3** (AC-47) — Given empty name, empty city (spaces only count as empty) and no country, When I
  press "Studio anlegen", Then no request is sent and the field errors "Bitte gib den Namen des Studios
  ein.", "Bitte gib die Stadt ein.", "Bitte wähle ein Land." are shown next to their fields together
  with the summary "Bitte korrigiere die markierten Angaben."
- **AC-4** — Given the fields, Then name and city accept at most 80 characters (further input is not
  accepted) and are sent trimmed and on a single line (line breaks are not possible).
- **AC-5** (AC-43) — Given valid entries ("P.Chai Muay Thai", "Chalong, Phuket", Thailand), When I press
  the button, Then the button shows "Wird angelegt …" and is not pressable, and one `POST /v1/gyms
  {"name":"P.Chai Muay Thai","city":"Chalong, Phuket","countryCode":"TH"}` is sent.

### Result
- **AC-6** (AC-43, AC-44) — Given `201` (or `200` for a duplicate), Then the app sends `PUT
  /v1/me/gym-membership {gymId: <gym.id>, hasWellpass: false}` once, and on success shows the
  confirmation: title "Studio angelegt", text "„P.Chai Muay Thai“ ist nur für dich sichtbar, bis es
  freigegeben ist.", the pill "Wartet auf Freigabe", the text "Du kannst GymBro schon nutzen. Andere
  Mitglieder finden dich erst, wenn das Studio freigegeben ist." and the button "Weiter" (continues
  like GB-046 AC-14).
- **AC-7** (AC-47) — Given I press the button twice quickly, or retry after a failed membership PUT,
  Then at most one gym results (the second call is not sent while pending; a retry after the POST
  succeeded and the PUT failed repeats the full sequence, which the server answers idempotently with
  `200` and the same gym).
- **AC-8** (AC-46) — Given `409 PENDING_GYM_LIMIT`, Then the banner "Du hast schon 3 Studios
  eingereicht, die noch geprüft werden. Sobald eines freigegeben ist, kannst du ein weiteres anlegen."
  is shown (the number from `MAX_PENDING_GYMS_PER_USER`), the entries are kept, nothing is saved.
- **AC-9** (AC-47) — Given `400` with field `name` or `city` and code `REQUIRED`, `TOO_LONG` or
  `INVALID_CHARACTERS`, Then the matching field error is shown (texts below) and the entries are kept;
  given `countryCode` `REQUIRED`/`INVALID_VALUE`, Then "Bitte wähle ein Land."
- **AC-10** — Given a network error or `5xx`, Then "Keine Verbindung zum Server. Prüfe deine
  Verbindung und versuche es erneut." (existing text) is shown, entries are kept and the same button
  retries; given `429`, Then "Du hast heute schon viele Studios angelegt. Bitte versuche es morgen
  noch einmal." is shown.

### Badge and lifecycle
- **AC-11** (AC-44) — Given my membership gym has `status: "pending"`, Then the own profile shows the
  pill "Wartet auf Freigabe" next to the gym line; given the gym is `active`, Then no pill is shown.
- **AC-12** (AC-45) — Given Kübra approved the gym, When the profile is opened or refreshed, Then the
  pill is gone (no manual action; data comes from `GET /v1/me/gym-membership`).
- **AC-13** (AC-45) — Given Kübra rejected the gym without a merge, so `GET /v1/me` returns
  `nextOnboardingStep: "gym"`, When the app loads `GET /v1/me`, Then the gym search screen (onboarding
  mode) is shown before any other screen; the user picks another gym or creates one.
- **AC-14** (AC-45) — Given Kübra merged the gym into an existing gym, Then the profile shows the
  existing gym's name without the pill; no extra screen appears.
- **AC-15** — Given edit mode (gym change from the profile), Then the same create flow works and "Weiter"
  returns to the profile.

## Edge cases
| Case | Expected |
|---|---|
| Name already exists as an active OSM gym | Allowed (server decides; the search step already showed no match) |
| Name only emoji or Thai script | Accepted as typed; server validates characters (AC-9) |
| Two devices create the same gym | Server dedupes (`200`, same gym) (AC-7) |
| Offline after `201` but before the PUT | Retry repeats the sequence (AC-7) |
| Very long city in the pill/summary text | Wraps, no fixed heights |
| Pending gym and Wellpass ticked later | Wellpass flow of GB-046; the pending gym stays pending without members |
| Gym status changes while the app is open | Reflected the next time the profile data is fetched (AC-12) |

## API calls used
| Call | Request | Response | Errors handled |
|---|---|---|---|
| `POST /v1/gyms` | `{ name, city, countryCode: "DE" \| "TH" }` | `201 { gym }` / `200 { gym }` | `400` field codes above; `409 PENDING_GYM_LIMIT`; `429`; network |
| `PUT /v1/me/gym-membership` | `{ gymId, hasWellpass: false }` | existing | existing |
| `GET /v1/me/gym-membership` | – | `gym` has `status` | existing |
| `GET /v1/me` | – | `nextOnboardingStep` | existing |

## Texts reference (wording table, `preview/notes.md`)
`gc.*` (all rows; `gc.limit` with the limit as parameter), `gp.*` (all rows), `gym.pending`,
`gym.country.DE`, `gym.country.TH`, `common.continue`, `common.network`. Not in the table, drafted for
Kübra's review:

| Key | DE | EN |
|---|---|---|
| `gc.errNameChars` | Der Name enthält ungültige Zeichen. | The name contains invalid characters. |
| `gc.errCityChars` | Die Stadt enthält ungültige Zeichen. | The city contains invalid characters. |
| `gc.rate` | Du hast heute schon viele Studios angelegt. Bitte versuche es morgen noch einmal. | You have already added many gyms today. Please try again tomorrow. |

## Test notes
- RNTL with mocked API client (`201`, `200`, `400` per field, `409`, `429`, network). Cover AC-1 to
  AC-15; test names contain the AC id. The entry-gate behaviour of AC-13 is an extension of the
  existing `entry-route` test.
- `GymCreateScreen` test for the prefill (AC-2) with a route param holding the search text.
