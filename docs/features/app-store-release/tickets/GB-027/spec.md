---
ticket_id: GB-027
feature: app-store-release
type: feature
area: backend
touched_services: [api, shared]
depends_on: []
status: approved
---

# GB-027 — Gym schema: country, city, status, source, OSM ids, creator; Wellpass-DE CHECK; shared constants (countries, time zones, limits); `Gym` contract fields

> Sources: `design.md` §3.5, §4.1, §4.5 (migration `…_gym_catalog_country_status`), §6.1;
> story AC-49, AC-50; ADR `docs/shared/decisions/2026-12-28-gym-country-and-time-zone.md`.

## Context

Gyms today have `{id, name, locationLabel, isWellpass}`, a unique `(name, location_label)` and no
default id. The release needs gyms in Germany and Thailand, a user-created gym that only its creator
sees until approval, OSM identity and a hidden review gym. This ticket changes schema, shared
constants and the `Gym` contract; search, import, creation and admin follow in GB-028 to GB-030.

## Scope

- Prisma migration `gym_catalog_country_status` (hand-written SQL for CHECKs and partial indexes).
- `packages/shared`: new constants and the extended `Gym` type (design §6.1).
- Existing gym code (list, membership) keeps working on the renamed column and returns the new fields.

## Out of scope

- OSM data and seed changes (GB-028); search, create, reduction of `GET /v1/gyms` (GB-029), its removal and that of `locationLabel` (GB-052); operator
  scripts (GB-030); time-zone use in posts (GB-031); app changes.
- Visibility code changes: none. Country is derived from the gym (ADR).

## Requirements (data and contract)

- **FR-1** `gyms.id` gets `DEFAULT uuidv7()`.
- **FR-2** `gyms.location_label` is renamed to `city` (nullable). `CHECK (city IS NULL OR char_length(city) <= 120)`.
- **FR-3** `gyms.name`: `CHECK (char_length(name) BETWEEN 1 AND 120)`.
- **FR-4** `country_code text NOT NULL`, `CHECK (country_code IN ('DE','TH'))`; existing rows become `'DE'` and the migration leaves no column default.
- **FR-5** `status text NOT NULL DEFAULT 'active'`, `CHECK (status IN ('active','pending','hidden'))`.
- **FR-6** `source text NOT NULL`, `CHECK (source IN ('curated','osm','user'))`; existing rows become `'curated'`; no column default.
- **FR-7** `osm_type text NULL`, `osm_id bigint NULL`; `CHECK (osm_type IN ('node','way','relation'))`; `CHECK ((osm_type IS NULL) = (osm_id IS NULL))`; `UNIQUE (osm_type, osm_id)`.
- **FR-8** `CHECK (NOT is_wellpass OR country_code = 'DE')`.
- **FR-9** `created_by_user_id uuid NULL`, FK `users(id) ON DELETE CASCADE`; partial index `gyms_created_by_user_id_idx ... WHERE created_by_user_id IS NOT NULL`; `CHECK (source <> 'user' OR city IS NOT NULL)`.
- **FR-10** The unique index `gyms_name_location_label_key` is dropped.
- **FR-11** Unique partial index `gyms_pending_dedupe_key` on `(created_by_user_id, lower(name), lower(city), country_code) WHERE status = 'pending'`.
- **FR-12** `gym_memberships.gym_id` FK changes from `ON DELETE RESTRICT` to `NO ACTION`.
- **FR-13** `packages/shared` exports, with the values of design §6.1: `SUPPORTED_COUNTRIES`, `CountryCode`, `COUNTRY_TIME_ZONES`, `SUPPORTED_LOCALES`, `AppLocale`, `GYM_SEARCH_QUERY_MIN/MAX/LIMIT`, `GYM_NAME_MAX`, `GYM_CITY_MAX`, `MAX_PENDING_GYMS_PER_USER`, `REPORT_TYPES`, `REPORT_REASONS`, `REPORT_COMMENT_MAX` and the types derived from them. `CURRENT_TERMS_VERSION` stays unchanged here (GB-033). No runtime logic and no framework import in the package.
- **FR-14** `Gym` is `{id, name, city: string | null, countryCode, isWellpass, status: "active" | "pending", locationLabel}` with `locationLabel = city ?? ""` (deprecated, kept for the TestFlight build in use until GB-052 removes it; new app code reads `city`).
- **FR-14b** A gym with `status = 'hidden'` (the App Review gym, GB-038) is represented with `status: "active"` in every `Gym` response, because the contract has no `hidden` value; `hidden` never leaves the API.
- **FR-15** The membership responses (`GET`/`PUT /v1/me/gym-membership`) return the extended `Gym`. `GET /v1/gyms` returns the extended `Gym` too (GB-029 reduces it to curated gyms, GB-052 removes it).
- **FR-16** No new package, environment variable or endpoint.

## Acceptance criteria

- **AC-1** (story AC-50) Given a database with the 9 current gyms, 5 users with memberships and 2 Wellpass users, When all migrations run, Then the 9 gyms have `country_code = 'DE'`, `source = 'curated'`, `status = 'active'`, `osm_type`/`osm_id` NULL and unchanged `id`, `name`, `is_wellpass`; `city` equals the old `location_label`; the membership count and each user's gym are unchanged.
- **AC-2** (story AC-50) Given the migrated database, When each of the 5 users calls `GET /v1/me/gym-membership` and the deck/feed endpoints before and after the migration, Then the responses are equal except for the added `Gym` fields (test fixture compares the old fields).
- **AC-3** (FR-4, FR-5, FR-6) Given the migrated schema, When inserting a gym with `country_code = 'FR'`, `status = 'open'` or `source = 'x'`, Then each insert fails with a CHECK violation; inserting without `country_code` or `source` fails with NOT NULL; inserting without `status` yields `'active'`.
- **AC-4** (story AC-49, FR-8) Given the migrated schema, When inserting or updating a gym to `is_wellpass = true` with `country_code = 'TH'`, Then it fails with a CHECK violation; with `country_code = 'DE'` it succeeds.
- **AC-5** (FR-7) Given a gym with `osm_type = 'node'`, `osm_id = 1`, When inserting a second row with the same pair, Then it fails with a unique violation; two rows with both NULL succeed; `osm_type = 'way'` with `osm_id` NULL, `osm_type = 'area'`, and the reverse (`osm_id` set, type NULL) each fail.
- **AC-6** (FR-2, FR-3, FR-9) Given the migrated schema, When inserting a gym with an empty name, a 121-character name, a 121-character city, or `source = 'user'` with `city` NULL, Then each fails; a 120-character name, a 120-character city and an `osm` gym with `city` NULL succeed.
- **AC-7** (FR-10) Given two gyms with the same name and the same city, `source = 'osm'` and different OSM ids, Then both inserts succeed.
- **AC-8** (FR-11) Given user U has a pending gym ("Iron Box", "Köln", DE), When U inserts a pending gym with name "IRON BOX" and city "köln" in DE, Then it fails with a unique violation; the same values for user V, for U with `country_code = 'TH'`, and for U with `status = 'active'` succeed.
- **AC-9** (FR-9, privacy) Given user U with one pending gym (created by U) and one membership pointing at it, When `DELETE FROM users WHERE id = U` runs as one statement, Then it succeeds and both the membership and the pending gym are gone; active gyms with `created_by_user_id` NULL are untouched.
- **AC-10** (FR-12) Given an active gym with at least one membership, When a statement deletes that gym without deleting the membership first, Then the statement fails at commit with a foreign-key violation (the gym is not deleted silently).
- **AC-11** (FR-13) Given `packages/shared`, Then `COUNTRY_TIME_ZONES` equals `{ DE: "Europe/Berlin", TH: "Asia/Bangkok" }`, `SUPPORTED_COUNTRIES` equals `["DE","TH"]`, `SUPPORTED_LOCALES` equals `["de","en"]`, and the numbers equal: query min 3, max 60, limit 20, name max 80, city max 80, pending limit 3, comment max 300; a unit test asserts each value.
- **AC-12** (FR-14, FR-15) Given a gym "Fitness First München Laim", city "München", When `GET /v1/me/gym-membership` is called, Then `gym` contains `countryCode: "DE"`, `status: "active"`, `city: "München"`, `locationLabel: "München"`; for a gym with `city` NULL `city` is `null` and `locationLabel` is `""`.
- **AC-16** (FR-14b) Given a user whose membership points at a gym with `status = 'hidden'` (inserted by SQL), When `GET /v1/me/gym-membership` is called, Then `gym.status` is `"active"` and the response has no other trace of `hidden`.
- **AC-13** (FR-15) Given the existing gym-list and membership tests, When they run after the change, Then they pass with only the new fields added to the expected objects.
- **AC-14** (FR-1) Given a gym inserted without an `id`, Then it gets a UUID version 7.
- **AC-15** (FR-16, quality) Given `npm run lint`, `npm test` and `npm run test:integration -w @gymbro/api`, Then all exit 0.

## Edge cases

| Case | Expected |
|---|---|
| Existing gym name longer than 120 characters | None exist (9 curated names ≤ 50); the migration fails loudly otherwise rather than truncating |
| Gym name contains Thai script or emoji | Stored and returned unchanged; the 120 limit counts characters, not bytes |
| `GYM_NAME_MAX` 80 versus table limit 120 | The table accepts OSM names up to 120; the 80 limit applies only to user input (GB-029) |
| Migration runs twice | Prisma applies it once; no error on the second `migrate deploy` |
| Old API container during the deploy gap | Accepted (design §4.5); not tested |

## Quality requirements

- **Privacy:** `created_by_user_id` is personal data; it is never part of any response, log or export (checked by AC-12: the `Gym` JSON has no such key).
- **Reliability:** the migration runs in one transaction; existing data keeps its values (AC-1).
- **Performance:** the migration on a database with 9 gyms and the test data finishes in under 10 s.

## Test notes

- Unit: constants (AC-11).
- Integration (real PostgreSQL, raw SQL for constraint cases): AC-1 to AC-10, AC-12 to AC-14, AC-16. AC-1 and AC-2 seed the "old" state by migrating to the previous migration first, or by a SQL fixture that mirrors it.
- Command check: AC-15.
