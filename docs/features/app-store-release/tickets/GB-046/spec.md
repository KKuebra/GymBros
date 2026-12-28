---
ticket_id: GB-046
feature: app-store-release
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-043, GB-029]
status: approved
---

# GB-046 — Gym search in onboarding and gym change

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `story.md` (US-8, US-10; AC-37,
> AC-38, AC-40 search part, AC-42, AC-48), `design.md` §3.2, §5.4, §5.5, §6.1, §6.2, `preview/notes.md`
> (flow 6, wording `gym.*`, UX question 7 = show the OSM city as is), `preview/index.html` (`gym`
> states: start, loading, results, none, error, wellpass, saved). Accessibility is not a requirement
> (project override 2026-12-14).

## Goal
A member finds the own gym among about 10,000 gyms in Germany and Thailand by typing a name or city,
picks it, or ticks Wellpass (Germany only), in onboarding and later when changing the gym.

## Context
- Today `GymChoiceScreen` loads `GET /v1/gyms` (deprecated; removed later by GB-052) and shows a choice list; the
  Wellpass checkbox hides the list; saving uses `PUT /v1/me/gym-membership`.
- New contract (design §6): `POST /v1/gym-searches {query}` → `200 { items: Gym[] }` (max 20);
  `Gym = { id, name, city: string | null, countryCode: "DE" | "TH", isWellpass, status: "active" |
  "pending" }` (the deprecated `locationLabel` is not used). The user's own pending gyms are included in results with `status:
  "pending"`.
- Routes: `onboarding/gym` and `edit/gym` use the same screen (mode `onboarding` | `edit`).
  "Studio anlegen" leads to the create screen of GB-047 (routes `onboarding/gym-create`,
  `edit/gym-create`); until GB-047 is merged the button is present and navigates to those routes.
- Limits: minimum 3 and maximum 60 characters after trimming (`GYM_SEARCH_QUERY_MIN/MAX`).
- The types `Gym`, `GymSearchRequest`, `GymSearchResponse`, `CountryCode` and the limits come from
  `@gymbro/shared` (added by GB-027 and GB-029, hence `depends_on`); the app defines no local copy.
  The app reads `city` and never the deprecated `locationLabel`; `GymChoiceScreen` is its only
  reader today and is replaced here, so GB-052 can remove the field.

## Scope
- `GymSearchScreen` (replaces the list in `GymChoiceScreen`), `GymRow`, search hook, state handling,
  Wellpass checkbox behaviour, saved state, OSM attribution line, removal of `fetchGyms`/`useGyms`.

## Out of scope
- Creating a gym (GB-047), pending badge on the profile (GB-047), distance/location search, maps,
  recent searches, pagination beyond 20 results, accent-insensitive matching (known limit, design §13).
- Changing the Wellpass rules (server side, GB-027).

## Acceptance criteria

### Search
- **AC-1** (AC-37) — Given the gym step, Then the screen shows the title (onboarding "Wo trainierst du?",
  edit "Studio oder Wellpass ändern"), the Wellpass checkbox, a search field labelled "Studio suchen"
  with the placeholder "Name oder Stadt, z. B. Fitness First München", and below it the start hint
  "Tippe den Namen deines Studios oder die Stadt ein." No request was sent.
- **AC-2** (AC-37) — Given I type fewer than 3 characters (after trimming), Then no request is sent
  and the start hint stays.
- **AC-3** (AC-37) — Given I type "fitness first" and stop typing for 300 ms, Then exactly one `POST
  /v1/gym-searches {"query":"fitness first"}` is sent (trimmed text, internal multiple spaces kept as
  typed); while typing no request is sent per keystroke.
- **AC-4** (AC-37) — Given the response has 3 gyms, Then the line "3 Treffer" and 3 rows are shown in
  the order received; each row shows the gym name and a second line "{city}, {country}" with the
  country in the app language ("Deutschland"/"Germany", "Thailand"); a gym with `city: null` shows only
  the country; the city string is shown as received (no translation, Thai script allowed).
- **AC-5** (AC-44 search part) — Given a result with `status: "pending"`, Then its row shows the pill
  "Wartet auf Freigabe".
- **AC-6** (AC-37) — Given a long name or a long city text, Then the row wraps to more lines and
  nothing is cut off by a fixed height.
- **AC-7** (AC-37) — Given I change the text while a request is pending, Then the answer to the older
  text is ignored and only the newest text's result is shown.
- **AC-8** — Given the field, Then it accepts at most 60 characters; leading and trailing spaces do not
  count toward the 3-character minimum.
- **AC-9** (AC-37) — Given I clear the field (clear button), Then the results disappear and the start
  hint is shown again.

### Loading, empty, error
- **AC-10** — Given a request is pending, Then a loading state (skeleton rows or a loading message
  "Wird geladen …") is shown instead of the previous results.
- **AC-11** (AC-38) — Given the response is empty, Then the title "Kein Studio gefunden", the text "Zu
  „{q}“ gibt es noch kein Studio. Lege es selbst an." ({q} = the trimmed search text) and the button
  "Studio anlegen" are shown; pressing it opens the create screen with the search text handed over.
- **AC-12** (AC-38) — Given the request fails (network error or `5xx`), Then the text "Die Suche hat
  nicht geklappt. Prüfe deine Verbindung." with the button "Erneut versuchen" is shown, the typed text
  is kept, and the button repeats the search.
- **AC-13** — Given `429`, Then the same error state is shown (generic search error).

### Pick and save
- **AC-14** (AC-37) — Given I press a result row, Then `PUT /v1/me/gym-membership {gymId, hasWellpass:
  false}` is sent once; on success the line "Studio gespeichert: {name}" and the button "Weiter" are
  shown; "Weiter" continues like today (onboarding: next onboarding step via the entry route; edit:
  back to the profile).
- **AC-15** (AC-42) — Given edit mode, Then the same search, rows and states are used; on success the
  profile shows the new gym after "Weiter".
- **AC-16** — Given the PUT fails, Then an error message (existing error mapping) is shown, the
  results stay and a press on a row retries; given `400 UNKNOWN_GYM`, Then the message "Dieses Studio
  ist nicht mehr verfügbar. Bitte suche erneut." is shown.
- **AC-17** — Given a PUT is pending, Then further row presses are ignored (one request).
- **AC-18** — Given the gym was picked, When I type a new search, Then the saved line disappears and
  results replace it; the stored gym stays the saved one until another is picked.

### Wellpass
- **AC-19** (AC-48) — Given I tick "Ich nutze Wellpass", Then the search field is disabled and the
  results/hints are hidden, and the texts "Nur in Deutschland. Du siehst Wellpass-Nutzer in Deutschland
  und wirst von ihnen gesehen." and "Mit Wellpass wählst du kein Studio." are shown; no country picker
  exists.
- **AC-20** (AC-48) — Given Wellpass is ticked, When I press "Weiter", Then `PUT /v1/me/gym-membership
  {hasWellpass: true}` (no `gymId`) is sent once and the flow continues as in AC-14.
- **AC-21** — Given I untick Wellpass, Then the search field is enabled again with its previous text.

### Attribution
- **AC-22** (AC-40) — Given the screen in every state (start, loading, results, none, error, Wellpass,
  saved), Then the line "Studiodaten: © OpenStreetMap-Mitwirkende" (EN "Gym data: © OpenStreetMap
  contributors") is visible and pressing the link calls `openLink(legalLinks(language).osmCopyright)`;
  when it cannot open, "Die Seite konnte nicht geöffnet werden." is shown.

## Edge cases
| Case | Expected |
|---|---|
| Query with `%`, `_`, quotes, emoji | Sent as typed in the JSON body (server escapes); no client crash |
| Query is only spaces | Treated as empty (AC-2) |
| Query of 60 characters | Allowed; the 61st character is not accepted |
| Same text typed again after an error | Search repeats (AC-12) |
| Offline when picking a gym | Error (AC-16); the previous membership stays |
| Thai script query/result | Shown as received |
| User has a pending gym and searches for it | It appears with the pill (AC-5) |
| Device language English | All texts from the EN column of the wording table |
| Two taps on "Weiter" | One navigation |

## API calls used
| Call | Request | Response | Errors handled |
|---|---|---|---|
| `POST /v1/gym-searches` | `{ query }` | `200 { items: Gym[] }` | `400` (not expected after client checks; shown as the search error), `401` (existing), `429`, network |
| `PUT /v1/me/gym-membership` | `{ gymId, hasWellpass: false }` or `{ hasWellpass: true }` | existing | `400 UNKNOWN_GYM`, existing errors |

## Texts reference (wording table, `preview/notes.md`)
`gym.search`, `gym.placeholder`, `gym.startHint`, `gym.results`, `gym.noneTitle`, `gym.noneText`,
`gym.create`, `gym.error`, `gym.saved`, `gym.country.DE`, `gym.country.TH`, `gym.osm`, `gym.osmLead`,
`gym.pending`, `gym.wellpassHint`, `gym.wellpassNote`, `common.retry`, `common.continue`,
`common.loading`. Not in the table, drafted for Kübra's review: `gym.unknown` DE "Dieses Studio ist
nicht mehr verfügbar. Bitte suche erneut." / EN "This gym is no longer available. Please search
again."; `common.linkError` (GB-044).

## Test notes
- RNTL with mocked API client and fake timers (debounce). Cover AC-1 to AC-22; test names contain the
  AC id. Hook test for latest-wins (AC-7).
- Remove the tests of the old list; delete `fetchGyms`, `useGyms` and the `/gyms` mock.
