# Plan: GB-027

> Written by the software-architect in the plan phase, next to `tasks.md`.
> Spec: [spec.md](spec.md). ADR: `docs/shared/decisions/2026-12-28-gym-country-and-time-zone.md` (no new ADR needed).

## Approach

Schema first, contract second, no new layer. One hand-written Prisma migration
`gym_catalog_country_status` (single transaction) changes `gyms` and the FK of `gym_memberships`.
`schema.prisma` follows the migration for everything Prisma can express; CHECKs and the two partial
indexes live only in the SQL (project rule). The API keeps its layers: `GymListRepository` (only
Prisma/SQL) returns raw rows, a small pure mapper in `gym-list/domain/` turns a row into the shared
`Gym` (city → `locationLabel`, `hidden` → `active`, DB string → `CountryCode`), `GymListService`
calls the mapper, so `GymMembershipService` and `GET /v1/gyms` get the extended `Gym` without
change. `packages/shared` gets constants and the extended type, no logic.

Migration SQL order (all in one transaction):

1. `ALTER TABLE gyms ALTER COLUMN id SET DEFAULT uuidv7()` (PostgreSQL 18 in prod, `.agentic` and
   local compose; no extension needed).
2. `RENAME COLUMN location_label TO city`, `DROP NOT NULL`, **drop the old
   `gyms_location_label_check`** (`btrim BETWEEN 1 AND 100`, prototype migration line 238; it would
   reject NULL-free but also 101–120 and conflicts with FR-2), add `gyms_city_length_check`
   (`city IS NULL OR char_length(city) <= 120`).
3. `gyms_name_length_check` (`char_length(name) BETWEEN 1 AND 120`). Fails loudly on bad data.
4. `country_code` and `source`: `ADD COLUMN … NOT NULL DEFAULT 'DE'` / `'curated'`, then
   `ALTER COLUMN … DROP DEFAULT` (backfill without leaving a default, FR-4/FR-6). Then the CHECKs.
5. `status text NOT NULL DEFAULT 'active'` + CHECK.
6. `osm_type`, `osm_id bigint`, CHECKs (`IN (...)`, both-or-neither), `UNIQUE (osm_type, osm_id)`
   (name `gyms_osm_type_osm_id_key`, what Prisma's `@@unique` generates).
7. `gyms_wellpass_germany_check`, `gyms_user_gym_has_city_check` (`source <> 'user' OR city IS NOT NULL`).
8. `created_by_user_id uuid` + FK `gyms_created_by_user_id_fkey … ON DELETE CASCADE ON UPDATE CASCADE`,
   partial index `gyms_created_by_user_id_idx`.
9. `DROP INDEX gyms_name_location_label_key`; `CREATE UNIQUE INDEX gyms_pending_dedupe_key ON gyms
   (created_by_user_id, lower(name), lower(city), country_code) WHERE status = 'pending'`.
10. `gym_memberships_gym_id_fkey`: drop and re-add with `ON DELETE NO ACTION ON UPDATE CASCADE`.
    Why: `RESTRICT` checks immediately, so deleting a user (cascade to the pending gym and to the
    user's own membership in one statement) would fail; `NO ACTION` checks at statement end (AC-9,
    AC-10: still fails when a membership of another user remains).

Prisma model: `id @default(dbgenerated("uuidv7()"))`, `city String?`, `countryCode`, `status
@default("active")`, `source`, `osmType String?`, `osmId BigInt?`, `createdByUserId String? @db.Uuid`
with relation `createdBy User? @relation(onDelete: Cascade)` (+ `createdGyms Gym[]` on `User`),
`@@unique([osmType, osmId])`, `@@index([createdByUserId])` is **not** declared (it is partial, SQL
only). `GymMembership.gym` gets `onDelete: NoAction`. The old `@@unique([name, locationLabel])` goes.

The mapper (`toGym(row)`) is the one place for FR-14/FR-14b: `status` is `"pending"` only for
`pending`, everything else (`active`, `hidden`) is `"active"`; `locationLabel = city ?? ""`;
`created_by_user_id` is never selected by the repository, so it cannot leak (privacy requirement).

## Reused

- `GymListRepository` / `GymListService.findById` as the single read path for `Gym`
  (membership service already goes through it).
- Existing integration harness (`apps/api/test/integration-env.ts`, `PrismaService`, Nest test app).
- `pg` (already a transitive dependency of `@prisma/adapter-pg`; check it resolves from `apps/api`,
  else use `PrismaService.$executeRawUnsafe` against the scratch DB through a second client) for the
  migration test.
- ADR 2026-12-28 gym-country-and-time-zone for all semantics; no visibility code change.

## Changes

`packages/shared`
- `src/constants/gym-catalog.ts` (new) — `SUPPORTED_COUNTRIES`, `CountryCode`, `COUNTRY_TIME_ZONES`,
  `SUPPORTED_LOCALES`, `AppLocale`, `GYM_SEARCH_QUERY_MIN/MAX/LIMIT`, `GYM_NAME_MAX`, `GYM_CITY_MAX`,
  `MAX_PENDING_GYMS_PER_USER`. Report constants (`REPORT_TYPES`, `REPORT_REASONS`, `REPORT_COMMENT_MAX`,
  `ReportType`, `ReportReason`) in `src/constants/reports.ts` (new). Re-export both from `src/index.ts`.
  `CURRENT_TERMS_VERSION` untouched.
- `src/contracts/gym.ts` — `Gym` gets `city`, `countryCode`, `status: "active" | "pending"`, `locationLabel`
  marked `@deprecated`.
- `src/constants/__tests__/constants.spec.ts` (new) + `jest.config.cjs` and `ts-jest`/ESM setup in
  `packages/shared` (it has `jest --passWithNoTests` but no config today; see risks). Follow the
  ESM approach of ADR 2026-12-11 (`--experimental-vm-modules`, `.js` specifiers).

`apps/api`
- `src/database/migrations/<ts>_gym_catalog_country_status/migration.sql` (new, `--create-only`,
  timestamp after `20261215140000`).
- `src/database/schema.prisma` — `Gym`, `GymMembership.gym`, `User.createdGyms` as above.
- `src/modules/gym-list/gym-list.repository.ts` — `GymRow` = `{id, name, city, countryCode, status,
  isWellpass}` (DB strings); `listAll` selects the new columns, `ORDER BY name, city` (collation
  kept, `city` may be NULL) and adds `WHERE status = 'active'` (see risks); `findById` selects the
  same columns without a status filter (a member must see their own gym, including `hidden` and
  `pending`).
- `src/modules/gym-list/domain/gym-mapper.ts` (new) — `toGym(row): Gym`, `toCountryCode`.
- `src/modules/gym-list/gym-list.service.ts` — map rows through `toGym` in `list` and `findById`.
- `src/database/seed/gyms.production.ts`, `gym-seeder.ts`, `demo-data.ts`, `seed.ts` — `locationLabel`
  → `city`; seeders add `countryCode: "DE"`, `source: "curated"` (required, no DB default). The
  `name_locationLabel` upsert key disappears with the unique index: `GymSeeder` does `findFirst`
  by `name`+`city`+`source: "curated"` then `update`/`create` (keeps idempotence; GB-028 replaces the
  seeder with the OSM loader). `PRODUCTION_GYMS` stay 9 DE curated rows.
- Existing integration specs that create gyms with `locationLabel: "Test"`
  (`prototype-flow`, `profile-discipline`, `swipe-filter-likes`, `training-posts`,
  `wellpass-visibility`, `likes-received`, `seed-gyms`) and `production-seed.spec.ts` — rename to
  `city`, add `countryCode: "DE"`, `source: "curated"`.
- `apps/mobile/src/features/gym-membership/screens/GymChoiceScreen.tsx` is **not** touched: it keeps
  reading the deprecated `locationLabel` (spec: no app changes). Only verify `npm run typecheck`
  still passes there.

## Test strategy

- **Unit (shared):** each constant value (AC-11) and that `COUNTRY_TIME_ZONES` keys equal
  `SUPPORTED_COUNTRIES`.
- **Unit (api):** `toGym` table test (city set, city NULL → `""`, `hidden` → `active`, `pending`
  stays, unknown country throws, no `createdByUserId` key) – AC-12, AC-16 at mapper level.
- **Integration (real PostgreSQL, raw SQL for constraints):**
  - `gym-catalog-constraints.integration-spec.ts` — AC-3 to AC-10, AC-14. Each case inserts via
    `$executeRaw`, asserts the SQLSTATE (`23514` check, `23502` not null, `23505` unique, `23503` FK)
    and cleans up its rows (unique names per test run, like existing specs). AC-10 deletes in a
    transaction and expects `23503` at statement end. AC-9 deletes the user in one statement.
  - `gym-catalog-migration.integration-spec.ts` — AC-1, AC-2. Creates a scratch database from the
    `DATABASE_URL` server, applies all migration SQL files in order **except** the new one, inserts
    the old state (9 gyms, 5 users, memberships, 2 Wellpass users), snapshots old fields, applies the
    new migration, asserts AC-1 column by column, then boots the Nest membership read path against
    the scratch DB and asserts each user's `gym` old fields equal the snapshot (AC-2). Deck/feed
    selects only `gyms.name` through `findGymLabels`; their equality is covered by the unchanged
    deck/feed specs passing (AC-13), noted in the test report. Drops the scratch DB in `afterAll`.
    Also asserts runtime < 10 s (quality) and that a second apply of the same file is not attempted by
    Prisma (`_prisma_migrations` has one row) on the main test DB.
  - `gym-membership-contract.integration-spec.ts` — AC-12 (city set / NULL, no `createdByUserId`
    key in JSON) and AC-16 (`hidden` → `active`, `JSON.stringify` has no `hidden`) through
    `GET /v1/me/gym-membership` with supertest; one `GET /v1/gyms` assertion for the extended shape.
- **Existing specs:** AC-13 = they pass with fixtures renamed and new fields added.
- **Commands:** `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api` (AC-15);
  `npm run typecheck` for mobile.

## Decisions

- none new. Semantics are fixed by ADR 2026-12-28 `gym-country-and-time-zone`.
- Choices inside the spec (recorded here): mapper in `gym-list/domain/`; `NO ACTION` via Prisma
  `onDelete: NoAction`; backfill via temporary column default.

## Risks / open questions

- **Prisma and partial/expression indexes.** `gyms_created_by_user_id_idx` and `gyms_pending_dedupe_key`
  are not expressible in `schema.prisma` (Prisma 7.10 – verify in the docs during T2). A later
  `migrate dev` may propose dropping them. Mitigation: after writing the migration run
  `prisma migrate diff --from-migrations … --to-schema …` (shadow DB) and check the output. If it
  wants to drop them, enable Prisma's partial-index support if it exists in this version, otherwise
  record the finding in `docs/shared/knowledge/` and say so in the review notes. Do not add a
  library. Same applies to the `uuidv7()` default (`dbgenerated`, supported).
- **Shared package has no Jest setup.** `test` is `jest --passWithNoTests`, so a spec would not
  run today. T1 adds a minimal `ts-jest` ESM config (jest and ts-jest are root devDependencies, so
  no new package). If the ESM config fights the `.js` import specifiers, fall back to a
  `moduleNameMapper` for `^(\.{1,2}/.*)\.js$`. Do not move the test into the API as a shortcut.
- **Scratch database needs `CREATE DATABASE`.** The `.agentic` compose user and local dev user are
  superusers; the restricted prod role is not used for tests. If the privilege is missing the spec
  fails visibly. Fallback: a scratch **schema** with `SET search_path` is not safe because migrations
  qualify nothing but Prisma's own tables; keep the database approach.
- **`process.env.DATABASE_URL` switch in the migration spec** must be restored in `afterAll`
  (tests run `--runInBand`, one process).
- **`GET /v1/gyms` filter.** Spec says no behaviour change until GB-029, but FR-14b says `hidden`
  never leaves the API, and the list maps `hidden` to `active`. A `WHERE status = 'active'` on
  `listAll` costs one line, changes nothing today (all rows are active) and prevents a leak of
  pending/hidden gyms in the window between GB-027 and GB-029. Decision: add it; GB-029 narrows
  further to curated. Say so in the review notes.
- **Backfill of the old label check:** the old `btrim BETWEEN 1 AND 100` rule is dropped; an empty
  string `city` is now allowed by the DB (FR-2 only caps length). Input validation (GB-029) rejects
  blank cities for user input. Accepted.
- **Mobile contract drift:** `Gym` gains required fields; the app only reads `locationLabel`, which
  stays. No fixture in the mobile app builds a `Gym` literal (grep found none besides the picker),
  re-checked by `npm run typecheck`.
- **Deploy gap with the old API container** (design §4.5): accepted by the spec, not tested.

## Implement notes (backend developer, 2026-12-28)

- **Also dropped `gyms_name_check`** (prototype: `char_length(btrim(name)) BETWEEN 1 AND 100`). The
  plan only named the label check, but the old name rule rejects 101–120-character names (AC-6)
  and is replaced by `gyms_name_length_check` (FR-3). Consequence: a whitespace-only name is no
  longer rejected by the DB; user input validation (GB-029) must trim.
- Migration is `20261228090000_gym_catalog_country_status`, written by hand (no database in this
  phase, so not generated with `--create-only`) and wrapped in `BEGIN; … COMMIT;`.
- `prisma migrate diff` could not be run here; the expected drift (partial indexes) is recorded
  in `docs/shared/knowledge/prisma-sql-only-constraints.md` as unverified.
- Constraint and migration specs use the `pg` driver directly (hoisted dependency of
  `@prisma/adapter-pg`, no new package) because it exposes SQLSTATE and constraint names and can
  run multi-statement migration files.
- AC-2 is checked through `GymMembershipService.get` against the scratch database (users there
  have no usable password, so no HTTP session); the HTTP shape is covered by
  `gym-membership-contract.integration-spec.ts`. Deck/feed only read `gyms.name`; their equality
  rests on the unchanged deck/feed specs (AC-13).
- `GymSeeder` no longer sets an id (DB default `uuidv7()`); demo `SeedGym` carries `countryCode`
  and `source`.
- `packages/shared`: `tsconfig.json` now has `types: ["jest"]` (reset to `[]` in
  `tsconfig.build.json`); `test` runs with `--experimental-vm-modules` and `jest.config.cjs`.
- Not touched: `docs/shared/prototype/api.md` still shows the old `Gym` shape (knowledge phase).
