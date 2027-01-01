# Run evidence: GB-028

- Date: 2027-01-01
- Commit: `f257ea0` plus the uncommitted test additions in `apps/api/test/seed-gyms.integration-spec.ts`
- Environment: validation compose, service `mobile` (`node:26`, v26.15.1), `postgres:18`, own
  throwaway databases (dropped at the end)
- Script: [`evidence.sh`](evidence.sh). `validation.env` holds `WORKTREE_PATH=<worktree>` and
  `TEST_DB_NAME=agentic`.

```sh
docker compose -f .agentic/docker/compose.yml --env-file <validation.env> -p agentic-shared \
  run --rm mobile sh docs/features/app-store-release/tickets/GB-028/evidence.sh
```

## Results

| Step | Exit | Output |
|---|---|---|
| `npm ci`, `build:shared`, migrate | 0 | |
| `npm run lint` (api, mobile, shared) | 0 | |
| `prettier --check` on the seed folder and seed tests | 0 | All matched files use Prettier code style |
| `npm test` | 0 | api 44 suites / 351 tests, mobile 55 / 467, shared 1 / 13 |
| `npm run test:integration -w @gymbro/api` | 0 | 18 suites / 218 tests |
| `seed-gyms` integration spec, verbose | 0 | 12 / 12 |
| `npm run build -w @gymbro/api` | 0 | |
| `db:seed:gyms` from `dist`, run 1 | 0 | `9 curated upserted, 9297 OSM inserted, 7 OSM already present.` (4 s) |
| `db:seed:gyms` from `dist`, run 2 | 0 | `0 curated upserted, 0 OSM inserted, 9304 OSM already present.` (3 s) |
| Table after both runs | | curated DE 9, osm DE 8819, osm TH 478; all active, no Wellpass flag |
| Seed with `NODE_ENV=production` and SMTP settings | 0 | same summary line as run 2 |
| Seed without data file | 1 | `OsmGymFileError: The OSM gym file is missing or unreadable.` |
| Seed with invalid JSON | 1 | `... is not valid JSON.`; 0 lines quote file content |
| `extract-osm-gyms.js` with `NODE_ENV=production` | 1 | `ProductionRefusedError` |

## Committed data file

`extractedAt` 2027-01-01T15:32:59.427Z; DE 8826, TH 478, total 9304; dropped: 502 without name,
29 lifecycle, 0 too long. No duplicate `(osmType, osmId)`, no untrimmed name, no row without a city,
303 rows with city `München`, no row with `Bayern` or `Landkreis…` as city, no name containing an
e-mail address or phone number.
