# Plan: GB-028

> Written by the software-architect in the plan phase, next to `tasks.md`.

## Blocker to know before implementing: the data file needs network and dependencies

`gyms.osm.json` is real data from the Overpass API. The worktree has no `node_modules` and headless
phases cannot install packages (`docs/shared/knowledge/clan-run-evidence.md`), so the extract will
very likely not run inside clan (spec A1).

- **Never hand-write, sample or generate rows or OSM ids.** If `npm run osm:extract` cannot run,
  finish all code and unit tests (T1 to T7), then stop and report it. Tests that need the file (T8)
  fail until it exists. That is intended: do not skip or weaken them.
- A person then runs, once, in the ticket worktree: `npm ci && npm run osm:extract -w @gymbro/api`,
  fills the curated OSM ids (below), and commits both.

## Approach

Two parts that share only the row type and the file.

**Extract (developer tool, never at runtime)** in `apps/api/src/database/seed/osm/`:
`overpass-query.ts` (pure, builds the query text) → `extract-osm-gyms.ts` (guard, `fetch`, write
file) → `osm-transform.ts` (pure: elements → dataset). No NestJS, no Prisma, no new package. Node
cannot run the TypeScript sources of this CommonJS workspace directly, so the script runs from
`dist` like every other script: `"osm:extract": "npm run build && node dist/database/seed/osm/extract-osm-gyms.js"`.
It writes to the **source** folder (`src/database/seed/osm/gyms.osm.json`).

**Load (every deploy)**: the existing `seed-gyms.ts` → `GymSeeder`. Order: read and validate the
whole file, then curated upsert, then OSM insert in batches of 500 with
`createMany({ skipDuplicates: true })`. Its `ON CONFLICT DO NOTHING` has no target; the only unique
key an OSM row can hit is `(osm_type, osm_id)` (the id is freshly generated, the pending dedupe
index is partial), so it equals FR-9 and needs no raw SQL. The returned count is "inserted";
"already present" = rows minus inserted.

Curated upsert: find by `(name, city, source = 'curated')`; create with `isWellpass: false`, or
update **only** `osmType`/`osmId` and **only** when they differ. An unchanged row is not written
(FR-10, AC-11), `isWellpass` is never updated (A3), and `osm: null` never clears stored ids.
"Curated upserted" counts created plus changed rows, so the second run reports 0.

### Overpass query (one request per country, FR-2)

The city fallback needs the enclosing area, which `out center tags` does not return. The same
request therefore does a second pass over the elements without `addr:city|town|village`:

```
[out:json][timeout:900][maxsize:1073741824];
area["ISO3166-1"="DE"]["admin_level"="2"]->.country;
(
  nwr["leisure"="fitness_centre"](area.country);
  nwr["leisure"="sports_centre"]["sport"~"fitness|boxing|kickboxing|muay_thai|muaythai|martial_arts|mma"](area.country);
  nwr["amenity"="dojo"](area.country);
)->.gyms;
.gyms out center tags;
nwr.gyms[!"addr:city"][!"addr:town"][!"addr:village"]->.missing;
foreach.missing->.element(
  .element out ids;
  way(r.element)->.memberWays;
  (node.element; node(w.element); node(r.element); node(w.memberWays);)->.points;
  .points is_in->.areas;
  area.areas["boundary"="administrative"]["admin_level"~"^(4|6|8)$"];
  out tags;
);
```

Response order is the contract the transform relies on: tagged elements are gyms; an element
without `tags` is a marker; the `area` elements after it belong to that marker.

- DE municipality: the area with `admin_level=8`; if none, the level 6 or 4 area whose
  `de:amtlicher_gemeindeschluessel` has 8 digits (München, Berlin and other cities without a
  district have no level 8 boundary).
- TH province: `admin_level=4`.
- Several candidates (element on a border): the lowest area id, so the output is stable.
- Overpass answers `200` with a `remark` field when it times out or runs out of memory. A `remark`,
  a non-2xx status or an empty result aborts the script **without writing** the file.

### File format

`{ source, licence, attribution, extractedAt, counts, rows }`, rows
`[osmType, osmId, name, city|null, countryCode]`, **one row per line** (own small serializer, stable
diffs). Transform order: dedupe by `(osmType, osmId)`, drop no name, drop lifecycle prefix, drop
name over 120 code points (`[...name].length`, like PostgreSQL `char_length`), resolve city, sort by
country, `osmType`, `osmId`. Counts refer to unique elements.

## Reused

- `GymSeeder`, `seed-gyms.ts`, the `migrate` one-shot (unchanged command).
- `refuseInProduction` (`production-guard.ts`) for FR-1.
- GB-027 schema, CHECKs and `gyms_osm_type_osm_id_key`; knowledge `gym-catalog-schema.md`. **No migration.**
- Scratch-database helpers of `gym-catalog-migration.integration-spec.ts` (moved to `test/support/`).

## Changes

All paths below `apps/api/` unless stated.

- `src/database/seed/osm/osm-gym-dataset.ts`: new. Types (`OsmGymRow`, `OsmGymDataset`), `readOsmGymDataset(path)` validates shape, types, name 1-120, country; throws `OsmGymFileError` with a fixed message (a `JSON.parse` error quotes file content, so it is not passed on).
- `src/database/seed/osm/overpass-query.ts`: new, `buildOverpassQuery(country)`.
- `src/database/seed/osm/osm-transform.ts`: new, response → rows, counts, serializer. Split further if the lint limits require it.
- `src/database/seed/osm/extract-osm-gyms.ts`: new. `runExtract(deps)` with injected `fetch` and `write`; `refuseInProduction("osm:extract")` first; runs only under `require.main === module`. `POST https://overpass-api.de/api/interpreter`, User-Agent `GymBro-osm-extract/1.0`. Logs with Nest `Logger` (`no-console`). Also logs the Fitness First candidates in München (type, id, street, coordinates) for the manual match.
- `src/database/seed/osm/gyms.osm.json`: new, generated.
- `src/database/seed/gyms.curated.ts`: new. `CURATED_GYMS: { name, city, osm: { type, id } | null }[]`, names unchanged, keeps the source comment.
- `src/database/seed/gyms.production.ts`: delete.
- `src/database/seed/gym-seeder.ts`: curated upsert plus OSM batches, one summary line; remove placeholder guard and error.
- `src/database/seed/seed-gyms.ts`: load `join(__dirname, "osm/gyms.osm.json")`, call the seeder.
- `package.json`: `osm:extract`; `build` also copies the JSON into `dist` (`tsc` does not):
  `tsc -p tsconfig.build.json && node -e "require('node:fs').cpSync('src/database/seed/osm/gyms.osm.json','dist/database/seed/osm/gyms.osm.json')"`.
  The Dockerfile then needs no change. Without this, tests pass and the **deploy fails**.
- `src/modules/gym-list/gym-list.repository.ts`: `listAll` adds `AND source = 'curated'` (see Decisions).
- Root `.prettierignore`: add the JSON file (`npm run format` would rewrite it).
- `test/support/scratch-database.ts`: new; `test/gym-catalog-migration.integration-spec.ts`, `test/seed-gyms.integration-spec.ts`, `src/database/seed/__tests__/production-seed.spec.ts`: adapted.
- `infra/docker-compose.prod.yml` (comment), `infra/README.md`: drop the placeholder-guard wording, point to `gyms.curated.ts`, document `osm:extract`.

## Curated match list (fill during implement, copy into the PR description, AC-17)

| Club (`Fitness First München …`) | OSM element or "not in OSM"                                                                                                                                                                  |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Am Marienplatz                   | node 344966243 (Kaufingerstraße 17; website of the club)                                                                                                                                     |
| Der Bogen                        | node 12449540880 (Prinzregentenstraße 159; website of the club)                                                                                                                              |
| Glockenbach Female               | not in the extract. OSM node 1517319975 "My Sportlady" (Klenzestraße 57b, same phone and hours as the club page) is a `sports_centre` without a `sport` tag, so the query does not return it |
| Haidhausen                       | node 1768136091 (Einsteinstraße 130; website of the club)                                                                                                                                    |
| Hofstatt                         | node 9254773458 (Sendlinger Straße 10; website of the club)                                                                                                                                  |
| Laim                             | node 1572583841 (Landsberger Straße 374; website of the club)                                                                                                                                |
| Moosach                          | node 9672088551 (Pelkovenstraße 143-147; website of the club)                                                                                                                                |
| Schwabing                        | not in OSM (no gym at Feilitzschstraße 6, the address on the club page)                                                                                                                      |
| Sendling                         | node 1135836173 (Lindwurmstraße 114; website of the club)                                                                                                                                    |

Match by name, address and coordinates against the club pages. Checked on 2027-01-01. Node 1828415600 "Fitness First" (Bodenseestraße 29, website of
skyfit women) is not one of the nine clubs and stays a normal OSM row.

`null` means "checked, not in OSM",
not "not checked". Finish the match **before the first deploy**: adding an id after the OSM row was
inserted violates the unique key and stops the deploy.

## Test strategy

- Unit (`src/database/seed/__tests__/`): query text (AC-4); transform with invented fixtures
  (AC-1, 2, 3, 5); extract guard with fake `fetch` (AC-6) and `remark` → nothing written; dataset
  reader (missing file, bad JSON, bad row); curated shape and unique ids (AC-17); committed file
  (AC-7, plus every curated OSM id is in the file).
- Integration (real PostgreSQL): seed tests run in a **scratch database**. The ticket database is
  shared by all suites and kept between validation runs; 10,000 leftover rows would break others.
  Fixture of 1,200 rows for AC-9 to AC-15; the committed file once for AC-8, AC-11 and the time
  limits (under 60 s, second run under 30 s).
- Command check: `npm run build -w @gymbro/api`, then `npm run db:seed:gyms -w @gymbro/api` from
  `dist` (proves the copy step), `npm run lint`, `npm test`, integration tests (AC-16).

## Decisions

- No new ADR; `decisions/2026-12-28-osm-gym-catalog-import.md` covers the import. No structural
  change, `docs/architecture.md` stays.
- **One line pulled forward from GB-029 (FR-16):** `GET /v1/gyms` lists only `curated` gyms. Without
  it, loading about 10,000 rows makes the endpoint return the first 500 names alphabetically, and the
  app build in use gets an unusable picker (possibly without the nine clubs) if `main` is deployed
  before GB-029. Design §19 B2 already decided the filter; GB-029 keeps its tests and deprecation.

## Implement notes (2027-01-01)

- **T1 to T7 are written, T8 is open.** `npm run osm:extract` stopped with `tsc: command not found`
  (no `node_modules`); requests to Overpass are not permitted in the phase either. `gyms.osm.json` does
  not exist, all curated ids are `null` in the sense of "not checked". Until the file is committed,
  `osm-gyms-file.spec.ts`, the committed-file case in `seed-gyms.integration-spec.ts` and
  `npm run build` fail on purpose.
- **Changed from the plan:** `osm:extract` calls `tsc` directly instead of `npm run build`. The build
  copies `gyms.osm.json`, so it cannot run before the first extract has created the file.
- **Fix outside the planned files:** GB-027 and GB-032 both added `SUPPORTED_LOCALES`/`AppLocale` to
  `packages/shared`, so its build failed (TS2308) after both were merged to `main`. The definition in
  `constants/gym-catalog.ts` stays (GB-027 FR-13); `contracts/account.ts` imports the type.
- **Not run:** lint, type check and tests (left to the Docker validation).
- **Possible limit on the first real run:** Node's built-in `fetch` gives up when no response headers
  arrive within 300 s by default, below the query's 900 s. If the German request ends with
  `HeadersTimeoutError`, the query has to get faster or be split (architect decision, FR-2 asks for one
  request per country).

- **After the first Docker validation:** two lint errors fixed: an untyped query result in
  `seed-gyms.integration-spec.ts`, and an unused type import in `auth.service.spec.ts` (already on
  `main`, outside the planned files, but it blocks the API lint). The 5 failing unit tests in
  `osm-gyms-file.spec.ts` all report the missing `gyms.osm.json`. A second `osm:extract` attempt
  stopped again with `tsc: command not found`, so another clan round cannot turn them green.

## Extract run (2027-01-01, outside clan)

- The extract ran in one request per country (about 40 s in total): DE 8,826, TH 478 rows.
- **Fix:** the server answers areas derived from closed ways with the type `way`. The transform
  treated them as gyms (two Thai rows) and did not use them for the city. It now also recognises
  areas by `boundary=administrative`.
- **AC-7 TH bound lowered from 500 to 400** (Kübra, 2027-01-01). On that day OSM has 718 matching
  TH elements, of which 478 have a name. The bound only detects a broken download; DE is unchanged.
- **Out-of-plan fix:** `constants.spec.ts` in `packages/shared` still expected terms version
  `2026-12-draft`, which GB-033 changed to `2027-01` (failing on `main`). The test now asserts
  `2027-01`.

## Risks / open questions

- The filter above is outside the GB-028 scope text. Drop it only if GB-028 and GB-029 are
  guaranteed to be deployed together.
- The Overpass query and the German municipality rule are **not verified against the live API or
  docs** (no web access in this phase). Check on the first real run: the request finishes, and an
  element in München without `addr:city` gets `München`. Adjust the query test with any fix.
- The 900 s / 1 GiB limits may be rejected by the public server; run again off-peak or lower them.
- Thai province `name` is in Thai script (FR-5), so a search for a Latin spelling will not match
  these fallback cities. Accepted as specified (design §13).
- AC-7 lower bounds (DE 7,000, TH 400) depend on live OSM data. If the extract is below them, report
  it instead of changing the bounds.
