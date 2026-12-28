# 2026-12-28 — OSM gym catalog: one-off extract, committed file, loaded by the gym seed

> Architecture Decision Record, feature `app-store-release` ([design.md](../design.md) §5). Kübra
> chose option B of [gym-search-options.md](../gym-search-options.md) (own catalog from OSM, DE + TH,
> no Google). This ADR records how it is built.

## Status
proposed (2026-12-28), part of the app-store-release batch for Kübra's approval

## Context
About 9,000-10,000 gyms in DE and TH must be searchable by name and city, with no runtime call to OSM
or Google and 0 EUR running cost. The 9 seeded Fitness First clubs must stay without duplicates.
Kübra corrects data by hand (Wellpass flag, approvals). No re-imports are planned. ODbL applies
(attribution, share-alike for the derivative database). Production runs `prisma migrate deploy` and
`db:seed:gyms` in a one-shot container on every deploy.

## Options
1. **Overpass extract once → committed JSON → `db:seed:gyms` inserts with `ON CONFLICT DO NOTHING`**
   — pro: no new tool, idempotent on every deploy, never overwrites Kübra's corrections, file reviewed
   in a PR / contra: ~1-1.5 MB data file in the repo and image.
2. **Geofabrik PBF + `osmium` filter** — pro: no load on a public API / contra: new CLI tool,
   multi-GB downloads for one-off use.
3. **SQL migration with the rows** — pro: runs once / contra: a 10k-row migration is hard to review;
   data mixed with schema history.
4. **Live Nominatim / Overpass search** — contra: Nominatim policy forbids autocomplete; runtime
   dependency; search text leaves our server.

## Decision
Option 1. `npm run osm:extract -w @gymbro/api` (developer machine, refuses production) queries
Overpass per country (`leisure=fitness_centre`; `leisure=sports_centre` with a fitness/combat-sport
`sport` tag; `amenity=dojo`), keeps named, non-disused elements, takes the city from `addr:*` or the
enclosing admin area, and writes `gyms.osm.json` with a licence header. The seed upserts the curated
clubs (with their hand-matched OSM ids) first, then inserts OSM rows with
`ON CONFLICT (osm_type, osm_id) DO NOTHING`. Search is `ILIKE` per token over name and city, no
extension.

## Consequences
- Data is a snapshot; stale or missing gyms are handled by user-created gyms and Kübra's approval.
- Attribution in app and website; CSV export of the gym table on request (ODbL); user tables stay
  separate.
- If clan has no internet, the extract is run once outside clan and committed.
- Umlaut/transliteration-tolerant search is a later decision (`unaccent`), triggered by complaints.
