# OSM gym import: extract, data file and seed

> Knowledge entry for GB-029, GB-030 and anyone who takes a new OSM snapshot.
> Decision and options: ADR [2026-12-28-osm-gym-catalog-import](../decisions/2026-12-28-osm-gym-catalog-import.md).

## Question
How does the gym catalog get from OpenStreetMap into the database, what does Overpass do that the
code does not explain, and what breaks when somebody takes a new snapshot or edits a curated club?

## Answer

### State
- Snapshot of 2027-01-01: DE 8,826, TH 478, total 9,304. Dropped: 502 without name, 29 lifecycle
  tags, 0 too long. Every row has a city.
- After the seed: 9 curated and 9,297 OSM rows (7 clubs claim their OSM element). First run 4 s,
  no-op run 3 s in the validation container.
- **The snapshot and the club ids are committed. A deploy needs no extract.** Run
  `npm run osm:extract -w @gymbro/api` only to take a new snapshot on purpose; it overwrites the
  reviewed file.

### Overpass behaviour
- **Errors come with status 200.** On timeout or exceeded memory the answer has a `remark` field and
  partial data. The script treats `remark` and an empty result as failures and writes nothing.
- **Areas can come back as `way`.** The server answers areas derived from closed ways with the type
  `way` instead of `area`. They then look like gyms. `osm-transform.ts` therefore also recognises
  them by `boundary=administrative`. Found only on the first live run, not with fixtures.
- **`out center tags` has no enclosing area.** The query does a second pass over elements without
  `addr:city|town|village`. The order of the answer is a contract: an element without `tags` is a
  marker, and the areas after it belong to it. Change query and transform together.
- **German cities without a district** (München, Berlin) have no `admin_level=8` area. They are
  recognised by an 8-digit `de:amtlicher_gemeindeschluessel` on the level 4 or 6 area.
- **Thai fallback cities are in Thai script** (`name` of the province), so a search for the Latin
  spelling does not find them.
- One request per country took about 40 s in total. If a request ever gets slow: Node's `fetch` gives
  up after 300 s without response headers by default, earlier than the query's own 900 s (not seen
  so far).

### New snapshot: pitfalls
- **The seed only inserts.** A gym that was renamed or removed in OSM keeps its old row. An element
  that was re-mapped with a new type or id (for example node to way) becomes a second row.
- **Set a curated OSM id before its OSM row is loaded.** Afterwards the id is taken, the update
  violates `gyms_osm_type_osm_id_key`, the seed fails and the deploy stops.
- **"Glockenbach Female" is the open case.** It is `osm: null`, although OSM node 1517319975
  ("My Sportlady") is the same club. The node has no `sport` tag, so the query does not return it.
  If a new snapshot contains it, set the id in `gyms.curated.ts` in the same change. Do not set it
  earlier: `osm-gyms-file.spec.ts` expects every curated id to be in the file.
- "Schwabing" is `osm: null` because it was not in OSM on 2027-01-01. Check it again as well.
- The script prints the Fitness First candidates in München for the manual match.
- The minimum row counts in `osm-gyms-file.spec.ts` (DE 7,000, TH 400) only detect a broken download.
  OSM had 718 matching Thai elements, but only 478 with a name. Report a lower count, do not just
  lower the bound.

### Seed and build
- `OSM already present` in the first summary line is 7, not 0: these are the matched clubs.
- **`tsc` does not copy JSON.** `npm run build` copies `gyms.osm.json` into `dist`; `build:watch` does
  not. If `db:seed:gyms` reports "The OSM gym file is missing or unreadable", run
  `npm run build -w @gymbro/api` once. Unit tests do not notice a missing copy, because they read
  the source folder.
- `osm:extract` calls `tsc` directly instead of `npm run build`, because the copy step fails while
  the file does not exist.
- The file is in `.prettierignore`: one row per line keeps the diff of a new snapshot readable.
- The seed never changes `is_wellpass` or `status` of an existing row, so corrections by the operator
  (GB-030) survive every deploy.
- `GET /v1/gyms` lists curated gyms only (GB-029 FR-16, pulled forward). Otherwise the picker of the
  current app build would show the first 500 OSM names.

## Where it applies
- `apps/api/src/database/seed/osm/`, `gym-seeder.ts`, `gyms.curated.ts`, `seed-gyms.ts`
- `build` and `osm:extract` in `apps/api/package.json`
- `migrate` in `infra/docker-compose.prod.yml` (runs the seed on every deploy)

## Source
- GB-028 `plan.md` (curated match list, extract run), `review.md`, `evidence.md`
- Licence and usage rules: [google-places-pricing-and-terms.md](../../../shared/knowledge/google-places-pricing-and-terms.md)

_Last confirmed: 2027-01-01 in GB-028_
