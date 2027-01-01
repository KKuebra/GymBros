---
ticket_id: GB-028
feature: app-store-release
type: feature
area: backend
touched_services: [api]
depends_on: [GB-027]
status: approved
---

# GB-028 — OSM extract script (DE+TH) and committed data file; `db:seed:gyms` loads curated + OSM rows without duplicates; map the 9 Fitness First clubs

> Sources: `design.md` §5.1 to §5.3, §13 (risk "extract cannot run inside clan"); ADR
> `decisions/2026-12-28-osm-gym-catalog-import.md`; `gym-search-options.md`; story AC-39, AC-40
> (data source), US-8. Data © OpenStreetMap contributors, ODbL 1.0.
>
> Change 2027-01-01: TH minimum lowered 500→400 by Kübra; OSM has 478 named TH gyms (AC-7).

## Context

The gym list today is 9 hand-entered Fitness First clubs (`gyms.production.ts`). The catalog becomes a
one-off OpenStreetMap snapshot of fitness-related places in Germany and Thailand (about 9,000 to
10,000 rows), committed as JSON and loaded by `db:seed:gyms`, which already runs in the `migrate`
one-shot on every deploy. There is no runtime call to OSM or Google.

## Scope

- Extract script `apps/api/src/database/seed/osm/extract-osm-gyms.ts`, npm script `osm:extract` in `@gymbro/api`.
- Pure transform module (Overpass element to row), unit-tested with fixtures.
- Committed data file `apps/api/src/database/seed/osm/gyms.osm.json` with a licence header.
- New `gyms.curated.ts` (replaces `gyms.production.ts` and its placeholder guard) with the 9 clubs and their hand-matched OSM ids.
- Seed loader: curated upsert first, then batched OSM insert.

## Out of scope

- Search, create and admin of gyms (GB-029, GB-030); Wellpass flags for OSM gyms (set later by the operator, GB-030).
- Re-imports, updates or deletions of OSM data after the first load; any runtime OSM/Google/Nominatim call.
- Transliteration, translation or `unaccent` search; coordinates, opening hours, brand logos.
- Attribution texts in app and website (GB-040, GB-046 and others); the CSV export (GB-030).

## Assumptions

- **A1** If the clan container has no internet, a developer runs `npm run osm:extract -w @gymbro/api` once outside clan and commits the file; the ticket's tests never call the network (design §13).
- **A2** The OSM ids of the 9 clubs are matched by hand (name, Munich, distance) and listed in `gyms.curated.ts`; a club not found in OSM carries `osm: null`. The match list is reviewed in the PR.
- **A3** Curated upserts set `is_wellpass` only when the row is created. Reason: Kübra changes the flag later through `ops gyms wellpass` (GB-030); a deploy must not reset it. (Today's seeder overwrites the flag; this is a deliberate change, see Edge cases.)
- **A4** The file is a snapshot taken on the day of the extract; `extractedAt` is in the header.

## Requirements

### Extract and transform

- **FR-1** `osm:extract` refuses to run when `NODE_ENV=production` (exit code 1, message names the reason, no network call).
- **FR-2** Per country (ISO3166-1 `DE`, `TH`, admin level 2) it queries Overpass once with: `nwr[leisure=fitness_centre]`; `nwr[leisure=sports_centre]` whose `sport` tag matches `fitness|boxing|kickboxing|muay_thai|muaythai|martial_arts|mma`; `nwr[amenity=dojo]`; output `out center tags`. It uses Node's built-in `fetch`, a generic User-Agent without personal data, and adds no package.
- **FR-3** An element is kept only if it has a non-blank `name` and none of the tags `disused:*`, `abandoned:*`, `was:*` (any key starting with these prefixes, e.g. `disused:leisure`).
- **FR-4** The row `name` is the `name` tag trimmed, without translation; Thai script is kept. A name longer than 120 characters is dropped and counted in the header (`droppedTooLong`).
- **FR-5** The row `city` is the first non-blank of `addr:city`, `addr:town`, `addr:village`, the `name` of the enclosing administrative area (DE: `admin_level=8`; TH: `admin_level=4`), else `null`. A city longer than 120 characters becomes `null`.
- **FR-6** Rows are unique by `(osmType, osmId)`; an element returned twice yields one row. Order in the file: country, then `osmType`, then `osmId` ascending (stable diffs).
- **FR-7** The file has a header `{source: "OpenStreetMap", licence: "ODbL-1.0", attribution: "© OpenStreetMap contributors", extractedAt (ISO 8601), counts: {DE, TH, total, droppedNoName, droppedLifecycle, droppedTooLong}}` and rows `[osmType, osmId, name, city, countryCode]`.

### Load

- **FR-8** `db:seed:gyms` first upserts the 9 curated clubs by `(name, city, source = 'curated')` with `country_code = 'DE'`, `status = 'active'`, `is_wellpass = false` on create, and sets `osm_type`/`osm_id` from `gyms.curated.ts` where given.
- **FR-9** Then it inserts all OSM rows in batches of 500: `source = 'osm'`, `status = 'active'`, `is_wellpass = false`, `ON CONFLICT (osm_type, osm_id) DO NOTHING`. It never updates or deletes existing rows.
- **FR-10** The seed is idempotent: a second run changes no row and creates none.
- **FR-11** The seed writes one summary log line with counts only (curated upserted, OSM inserted, OSM already present); no gym names.
- **FR-12** The 9 curated clubs are the clubs of `gyms.production.ts` today (names unchanged, `city = 'München'`, ids unchanged on an existing database).
- **FR-13** The placeholder-gym guard and `PLACEHOLDER_GYM_NAME` are removed together with `gyms.production.ts`; no test or script references them.

## Acceptance criteria

- **AC-1** (story AC-39, FR-3) Given fixture elements with and without `name`, with a blank name, and with `disused:leisure`, `abandoned:leisure` and `was:amenity` tags, When the transform runs, Then only elements with a non-blank name and no lifecycle prefix become rows.
- **AC-2** (FR-5) Given fixtures with `addr:city`, only `addr:town`, only `addr:village`, only an enclosing municipality, only an enclosing province, and none of them, Then `city` is respectively the city, the town, the village, the municipality name, the province name, and `null`.
- **AC-3** (FR-4, story AC-39) Given the fixture name "P.Chai Muay Thai ค่ายมวยไทย" (Thai script) and "Gym  X " (surrounding spaces), Then the stored names are "P.Chai Muay Thai ค่ายมวยไทย" and "Gym  X" with no translation or other change; a 121-character name is dropped and `droppedTooLong` is 1.
- **AC-4** (FR-2) Given the query builder, Then the generated Overpass query for DE and for TH contains the three selectors of FR-2 and `out center tags`; a unit test asserts the text.
- **AC-5** (FR-6, FR-7) Given duplicated fixture elements, Then the output has one row per `(osmType, osmId)`, sorted as specified, and the header counts equal the real row counts.
- **AC-6** (FR-1) Given `NODE_ENV=production`, When `osm:extract` starts, Then it exits with code 1 and a fake `fetch` was called 0 times.
- **AC-7** (story AC-39, FR-7) Given the committed `gyms.osm.json`, Then its header has source "OpenStreetMap", licence "ODbL-1.0", attribution "© OpenStreetMap contributors", a valid `extractedAt`; the DE row count is at least 7,000, the TH row count at least 400, the total at most 15,000; every row has a valid `osmType`, a positive integer `osmId`, a name of 1 to 120 characters, a country in `DE`/`TH`, and no `(osmType, osmId)` appears twice.
- **AC-8** (story AC-39, FR-8, FR-12) Given a database with the 9 gyms as migrated by GB-027 and then the seed runs, Then the `gyms` table has exactly one row for each of the 9 club names (no duplicate), their `id`, `is_wellpass` and memberships are unchanged, and each club with an OSM id in `gyms.curated.ts` has that `(osm_type, osm_id)` set.
- **AC-9** (story AC-39, FR-9) Given the seed has run, When an OSM element equal to a curated club's OSM id is in the file, Then no second row exists for it, and the number of `source = 'osm'` rows equals the number of file rows minus the curated clubs that carry an OSM id.
- **AC-10** (FR-9) Given an OSM row whose `is_wellpass` was set to `true` (DE) and `status` to `hidden` by hand, When the seed runs again, Then both values are unchanged.
- **AC-11** (FR-10) Given the seed ran twice in a row, Then the second run inserts 0 rows, updates 0 rows (compare `xmin` or `updated` counts through the summary line) and the table count is the same.
- **AC-12** (FR-9) Given an empty `gyms` table plus the file rows, When the seed runs, Then DE rows have `country_code = 'DE'`, TH rows `'TH'`, all have `status = 'active'`, `source = 'osm'`, `is_wellpass = false`, `created_by_user_id` NULL.
- **AC-13** (A3) Given a curated club whose `is_wellpass` the operator set to `true`, When the seed runs, Then it stays `true`.
- **AC-14** (story AC-39) Given the seed and the API code, Then no HTTP client call to OSM, Overpass, Nominatim or Google is made at runtime; a test runs the seed with `fetch` replaced by a spy and expects 0 calls.
- **AC-15** (FR-11, privacy) Given the seed log output, Then it contains the three counts and no gym name.
- **AC-16** (FR-13) Given the repository, Then `gyms.production.ts`, `PLACEHOLDER_GYM_NAME` and `PlaceholderGymError` do not exist, and `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api` exit 0.
- **AC-17** (A2) Given `gyms.curated.ts`, Then each of the 9 entries has `osm: {type, id}` or `osm: null`, and the PR description lists, per club, the matched OSM element or "not in OSM" (review artefact; the test only checks the shape).

## Edge cases

| Case | Expected |
|---|---|
| Overpass returns an element with a name but no coordinates and no area | Kept if it has a name; the city then falls back to the enclosing area or `null` |
| OSM name equals a curated name in the same city | Two rows only if the OSM ids differ; the curated row carries its own OSM id, so the matching element does not create a duplicate (AC-9) |
| A club has no OSM match | `osm: null`; it stays curated; a same-named OSM element may exist as a second row (accepted, noted in the PR) |
| Seed runs against a database where an earlier partial run inserted some rows | The batches use `ON CONFLICT DO NOTHING`; the rest is inserted |
| An OSM row violates a CHECK (e.g. name over 120) | Cannot occur after FR-4; if it does, the seed fails and the deploy stops (no partial silent skip) |
| File missing or invalid JSON | The seed fails with a non-zero exit and a message without data; the deploy stops |
| Existing seed test `production-seed.spec.ts` | Adapted to the curated file; it still asserts the 9 names |

Not applicable: authorisation, pagination.

## Quality requirements

- **Performance:** the full seed (about 10,000 rows) on the validation database finishes in under 60 s; a second (no-op) run in under 30 s.
- **Reliability:** idempotent; never deletes or overwrites operator corrections (AC-10, AC-13).
- **Licensing:** header and attribution fields present (AC-7); the repo gains no other OSM-derived file.
- **Privacy:** no personal data in the file; the extract's User-Agent has no personal data (reviewed in the PR).

## Test notes

- Unit: transform and query builder with fixture JSON (AC-1 to AC-6); file-shape test on the committed JSON (AC-7).
- Integration (real PostgreSQL): AC-8 to AC-15 using the committed file or a reduced fixture of at least 1,200 rows (to cover 3 batches).
- Command check: AC-16.
