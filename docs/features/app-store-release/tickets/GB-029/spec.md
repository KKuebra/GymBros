---
ticket_id: GB-029
feature: app-store-release
type: feature
area: backend
touched_services: [api, shared]
depends_on: [GB-027, GB-051]
status: approved
---

# GB-029 — Gym search (`POST /v1/gym-searches`) and create (`POST /v1/gyms`) with pending limit, dedupe, per-user rate limits (`@UserRateLimit`); membership accepts own pending gym; `GET /v1/gyms` reduced to curated gyms (deprecated)

> Sources: `design.md` §5.5, §6.2, §10 (spam gyms, search abuse), §19 (B2, B1); story AC-37, AC-38, AC-41, AC-42,
> AC-43, AC-46, AC-47 (API parts); `docs/shared/prototype/api.md` (conventions).

## Context

The gym picker cannot show 10,000 gyms. The API offers a text search over active gyms and lets a
member create a gym that only they can see until Kübra approves it (GB-030). The search text must
never reach logs. The old list endpoint stays for the TestFlight build in use, deprecated and
reduced to the curated clubs; GB-052 removes it after the store build is live.

## Scope

- `POST /v1/gym-searches`, `POST /v1/gyms`; `GET /v1/gyms` reduced to `active` + `curated` gyms (deprecated).
- `PUT /v1/me/gym-membership` accepts the caller's own pending gym.
- Uses the decorator `@UserRateLimit(limit, windowSeconds)` built in GB-051 (not built here).
- `packages/shared`: request/response types `GymSearchRequest`, `GymSearchResponse`, `CreateGymRequest`, `CreateGymResponse`, error code constants.

## Out of scope

- Approval, rejection, merge, Wellpass flag, export (GB-030). No mail or notification to the creator.
- Fuzzy, umlaut-insensitive or phonetic search (`unaccent`, `pg_trgm`); distance or location sorting.
- Deleting or editing a pending gym by its creator; creating gyms in countries other than DE and TH.
- App screens (GB-046, GB-047).
- Removal of `GET /v1/gyms` and `Gym.locationLabel` (GB-052). Building `@UserRateLimit` (GB-051).

## Rules

### Search (`POST /v1/gym-searches`, auth required)

- **FR-1** Body `{query: string}`; unknown fields → `UNKNOWN_FIELD`.
- **FR-2** The query is trimmed; length counted in Unicode characters must be 3 to 60 (`GYM_SEARCH_QUERY_MIN/MAX`). Missing, not a string or blank → `REQUIRED`; below 3 → `TOO_SHORT`; above 60 → `TOO_LONG`; containing a control character (Unicode category Cc, incl. newline and tab) → `INVALID_CHARACTERS`. All as `400 VALIDATION_ERROR` with `field: "query"`.
- **FR-3** The trimmed query is split on whitespace into tokens; only the first 5 tokens count, further tokens are ignored (not an error).
- **FR-4** A gym matches when **every** token occurs (case-insensitive substring) in `name` or in `city`. The characters `%`, `_` and `\` in a token are literal characters, not wildcards. Values reach the database only as bound parameters.
- **FR-5** Candidate rows: `status = 'active'`, plus rows with `status = 'pending'` whose `created_by_user_id` is the caller. Rows with `status = 'hidden'` and other users' pending gyms never appear.
- **FR-6** Order: gyms whose name starts with the first token (case-insensitive) first, then by name (`COLLATE "und-x-icu"`), then by city, then by id. At most 20 items (`GYM_SEARCH_LIMIT`).
- **FR-7** Response `200 {items: Gym[]}` (shape from GB-027, `status` is `active` or `pending`; no `createdByUserId`). An empty result is `200 {items: []}`.
- **FR-8** Rate limit 60 per minute per user (`429 RATE_LIMITED` with `Retry-After`, seconds).

### Create (`POST /v1/gyms`, auth required)

- **FR-9** Body `{name, city, countryCode}`; unknown fields → `UNKNOWN_FIELD`. Name and city are trimmed; they must be 1 to 80 characters (`GYM_NAME_MAX`, `GYM_CITY_MAX`) and contain no control character. Missing or blank → `REQUIRED`; too long → `TOO_LONG`; control character → `INVALID_CHARACTERS`. `countryCode`: missing → `REQUIRED`; not `DE` or `TH` (case-sensitive) → `INVALID_VALUE`. All as `400 VALIDATION_ERROR` with the field name; all invalid fields are reported together.
- **FR-10** A valid request creates a row with `status = 'pending'`, `source = 'user'`, `is_wellpass = false`, `created_by_user_id` = caller, no OSM ids, and answers `201 {gym: Gym}` with `status: "pending"`. It does not change the caller's membership.
- **FR-11** Duplicate: if the caller already has a pending gym with the same name, city and country (case-insensitive on name and city), the request creates nothing and answers `200 {gym}` with the existing gym. The duplicate check comes before the limit check.
- **FR-12** Limit: if the caller already has 3 pending gyms (`MAX_PENDING_GYMS_PER_USER`) and the request is not a duplicate, `409 CONFLICT` with `code: "PENDING_GYM_LIMIT"` and nothing is created.
- **FR-13** Two simultaneous identical requests create one row; both answer success (one `201`, one `200`), no `500`.
- **FR-14** Rate limit 5 per 24 hours per user, counting every request that passes authentication and validation of the JSON (duplicates included). `429 RATE_LIMITED` with `Retry-After`.

### Membership and deprecated list

- **FR-15** `PUT /v1/me/gym-membership` with a `gymId` accepts an `active` gym and a `pending` gym created by the caller. Any other gym (another user's pending gym, a `hidden` gym, unknown id) → `400 VALIDATION_ERROR`, `field: "gymId"`, code `UNKNOWN_GYM`, and the existing membership is unchanged. All other behaviour of this endpoint is unchanged.
- **FR-16** `GET /v1/gyms` (bearer required) answers `200` with a `Gym[]` that contains only gyms with `status = 'active'` and `source = 'curated'`, ordered by name, with the new `Gym` fields including the deprecated `locationLabel`. Rows with `source` `osm` or `user`, `pending` rows and `hidden` rows never appear. Without a valid token: `401`. The endpoint is marked deprecated in code and in `docs/shared/prototype/api.md`; GB-052 removes it.
- **FR-17** The search text, the create fields and the query tokens are never logged: not on success, validation error, `429` or `500`; request bodies are not logged. Gym names created by users are not logged either.
- **FR-18** The per-route limits (FR-8, FR-14) use `@UserRateLimit` from GB-051; this ticket adds no limiter code.

## Acceptance criteria

### Search

- **AC-1** (story AC-37) Given active gyms "Fitness First München Laim" (city München, DE), "Muay Thai Camp Chiang Mai" (city Chiang Mai, TH) and "ไทย ยิม" (city กรุงเทพมหานคร, TH), When searching "laim", "münchen laim", "chiang" and "ยิม", Then each returns exactly the expected gym with `name`, `city`, `countryCode`, `isWellpass`, `status: "active"`.
- **AC-2** (FR-4) Given the query "fitness muenchen", Then gyms matching only one token are not returned; given "FITNESS" and "fitness", Then results are equal.
- **AC-3** (FR-4, security) Given gyms "100% Gym", "A_B Studio", "AxB Studio" and a name containing a backslash, When searching "100%", "a_b", "%%%", "___" and a single backslash plus two letters, Then the first two return only the literal matches ("100% Gym" and "A_B Studio"); "%%%" and "___" return `[]`; no query returns all gyms; the backslash query does not error.
- **AC-4** (FR-4, security) Given the query `'; DROP TABLE gyms; --`, Then `200` with an empty list (or literal matches), no error and the table still exists.
- **AC-5** (FR-2) Given queries "" , "   ", missing field, `123` (number), "ab", " ab " (2 after trim), a 61-character query, a query with a newline, and an extra field `limit`, Then each answers `400` with `field: "query"` and respectively `REQUIRED`, `REQUIRED`, `REQUIRED`, `REQUIRED`, `TOO_SHORT`, `TOO_SHORT`, `TOO_LONG`, `INVALID_CHARACTERS`, `UNKNOWN_FIELD`. A 3-character query and a 60-character query succeed. A 3-character Thai query (3 characters, more bytes) succeeds.
- **AC-6** (FR-3) Given a query with 7 words where only the first 5 match one gym, Then that gym is returned.
- **AC-7** (FR-5, story AC-44) Given user A's pending gym "Iron Box" and a hidden gym "GymBro Review", When A searches "iron" and "review", and user B searches "iron", Then A gets "Iron Box" with `status: "pending"`; "review" returns `[]` for A; B gets `[]` for "iron".
- **AC-8** (FR-6) Given 30 active gyms containing "Fit", When searching "fit", Then exactly 20 items; the items whose name starts with "Fit" come before the others; within a group the order is name, city, id; a repeated request returns the same order.
- **AC-9** (FR-7) Given a search without result, Then `200` and `{"items": []}`.
- **AC-10** (FR-8) Given 60 searches by user A within one minute and a 61st, Then the 61st answers `429 RATE_LIMITED` with `Retry-After` between 1 and 60; user B on the same IP still gets `200`; after the injected clock advances 60 seconds, A gets `200`.
- **AC-11** (story AC-41, FR-17) Given a logger spy and the text "geheimtext4711", When searching successfully, with `400` (too short variant "ge"), with a `429`, and with a forced `500`, Then no log line, from the application logger or from a request-logging component, contains "geheimtext4711" or the body.
- **AC-12** (security) Given no token, an expired token and a malformed token, Then `401 UNAUTHENTICATED` for both new endpoints; the route-enumeration test lists both routes as protected.
- **AC-13** (performance) Given about 10,000 gyms in the test database (seed of GB-028 or generated), Then 50 sequential searches ("fitness", "muay thai", "münchen laim") have p95 below 300 ms and a worst case below 1 s.

### Create

- **AC-14** (story AC-43) Given "Iron Box", "Köln", "DE", When user A posts, Then `201`, body `{gym: {id, name: "Iron Box", city: "Köln", countryCode: "DE", isWellpass: false, status: "pending", locationLabel: "Köln"}}`; the database row has `source = 'user'`, `created_by_user_id` = A, `osm_*` NULL; A's membership is unchanged.
- **AC-15** (story AC-47, FR-9) Given name "", missing city, `countryCode` "FR", and extra field `status`, Then `400` with `name REQUIRED`, `city REQUIRED`, `countryCode INVALID_VALUE`, and `UNKNOWN_FIELD`; nothing is created. Given missing `countryCode`, Then `REQUIRED`; given "de" (lower case), Then `INVALID_VALUE`.
- **AC-16** (FR-9) Given a name with 81 characters, a city with 81 characters, a name with a newline, Then `TOO_LONG`, `TOO_LONG`, `INVALID_CHARACTERS`; names with 80 characters, with Thai script and with an emoji succeed; surrounding spaces are trimmed in the stored value.
- **AC-17** (story AC-47, FR-11) Given A created "Iron Box"/"Köln"/DE, When A posts "IRON BOX", "köln", "DE" (or the same body twice quickly), Then `200` with the same gym id; the table has one row; the dedupe also works when A already holds 3 pending gyms.
- **AC-18** (FR-11) Given the same name and city but `countryCode` "TH", or the same body from user B, Then `201` and a new row.
- **AC-19** (story AC-46, FR-12) Given A has 3 pending gyms, When A posts a new valid gym, Then `409` with `code: "PENDING_GYM_LIMIT"`, no row is created; given A has 2, the request succeeds (`201`); given one of A's gyms has been approved (status `active`), A can create again.
- **AC-20** (FR-13) Given two parallel identical valid requests, Then one `201` and one `200`, one row, no `500`.
- **AC-21** (FR-14) Given 5 creates (valid, distinct) within a day and a 6th, Then the 6th answers `429` with `Retry-After`; a duplicate counts as one of the 5; user B is unaffected; after the clock advances 24 hours A can create again (if below the pending limit).
- **AC-22** (FR-17, privacy) Given the logger spy and a gym named "Geheim Gym 4711", Then no log line of any create outcome contains the name or city.

### Membership and deprecated list

- **AC-23** (FR-15, story AC-44) Given A's pending gym, When A calls `PUT /v1/me/gym-membership` with its id, Then `200` and `GET` returns that gym with `status: "pending"`.
- **AC-24** (FR-15) Given user B's pending gym, a hidden gym and a random UUID, When A calls `PUT` with each, Then `400` with `gymId` `UNKNOWN_GYM` and A's previous membership is unchanged.
- **AC-25** (story AC-42, FR-15) Given A is a member of gym X, When A calls `PUT` with an active gym Y (found by search), Then the membership changes to Y; Wellpass behaviour of the existing tests is unchanged.
- **AC-26** (FR-16, design §19 B2) Given 9 active curated gyms, 2 active OSM gyms, 1 pending user gym of the caller and the hidden gym "GymBro Review", When the caller calls `GET /v1/gyms` with a token, Then `200` with exactly the 9 curated gyms ordered by name, each with `locationLabel` equal to its `city`, and none of the other rows; without a token `401`.
- **AC-27** (quality) Given `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, Then all exit 0.

## Edge cases

| Case | Expected |
|---|---|
| Query is only emoji or only punctuation of 3 characters | Valid; likely `[]` |
| Query with different Unicode normalisation (e.g. "ü" composed vs. decomposed) | Not normalised; may miss (accepted, "munchen" also misses "München", design §13) |
| Search while the gym table is empty | `200 {items: []}` |
| Creator's pending gym matches and an active gym with the same name exists | Both are returned (different ids), ordered by FR-6 |
| Two users create the same pending gym | Two rows (the dedupe is per creator); Kübra merges them (GB-030) |
| Create body is not JSON or too large | Existing global behaviour (`400`/`413`); no body is logged |
| Double submit from the app | One gym (AC-17, AC-20) |
| Offline, timeout | Client concern; the endpoint is safe to retry (AC-17) |
| User deleted while pending gym exists | Gym removed by cascade (GB-027 AC-9) |

## Quality requirements

- **Security:** authenticated; bound parameters; escaped wildcards (AC-3, AC-4); per-user limits (AC-10, AC-21); `created_by_user_id` never returned.
- **Privacy:** search text and gym fields never logged (AC-11, AC-22); the response of another user's gym never contains the creator.
- **Performance:** see AC-13.
- **Compatibility:** `Gym.locationLabel` and the curated `GET /v1/gyms` stay so the TestFlight build in use keeps working until GB-052.

## Test notes

- Unit: query normalisation (trim, tokens, escape).
- Integration (supertest, real PostgreSQL, injected clock, logger spy): AC-1 to AC-26. AC-13 uses generated rows.
- Command check: AC-27.
