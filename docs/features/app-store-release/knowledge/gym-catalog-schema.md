# Gym catalog schema and `Gym` contract after GB-027

> Knowledge entry for the follow-up tickets GB-028 to GB-031, GB-038 and GB-052.
> Semantics: ADR `docs/shared/decisions/2026-12-28-gym-country-and-time-zone.md`.

## Question
What does the gym schema now guarantee, what does it no longer guarantee, and where is the one
place that turns a DB row into the shared `Gym`?

## Answer
- **The DB no longer rejects blank names or cities.** GB-027 dropped the prototype CHECKs
  `gyms_name_check` and `gyms_location_label_check` (both `btrim … BETWEEN 1 AND 100`) because
  they rejected 101–120 characters. Now only lengths are checked (`name` 1–120, `city` ≤ 120 or
  NULL). **GB-029 must trim and reject whitespace-only name and city** in its DTO.
- **Two length limits on purpose:** table 120 (OSM names), user input `GYM_NAME_MAX` /
  `GYM_CITY_MAX` = 80 (`packages/shared`). Validate user input against the constants, never
  against 120. `char_length` counts characters, so Thai script and emoji are fine.
- **One mapper:** `apps/api/src/modules/gym-list/domain/gym-mapper.ts` (`toGym`). It maps
  `city ?? ""` to the deprecated `locationLabel`, `hidden` → `"active"` (the contract has no
  `hidden`, FR-14b) and throws on an unknown country code. New gym reads must go through
  `GymListRepository` + `toGym`; do not build `Gym` objects elsewhere.
- **`created_by_user_id` is never selected** by the repository, so it cannot reach a response.
  Keep it that way when adding queries (privacy).
- **`GET /v1/gyms` already filters `status = 'active'`** (plan decision, not in the spec), so
  pending and hidden gyms never leak. Since GB-028 it also filters `source = 'curated'`.
  `findById` has no status filter: a member must see their own pending or hidden gym.
- **No column default for `country_code` and `source`.** Every insert (seeders, importers,
  create endpoint) must set both. `status` defaults to `active`, `id` to `uuidv7()`.
- **Seeder idempotence without the old unique key:** `(name, location_label)` is no longer unique
  (OSM gyms may share it). `GymSeeder` finds curated gyms by `name` + `city` +
  `source: "curated"` and OSM gyms by `(osm_type, osm_id)`. Details and pitfalls:
  [osm-gym-import.md](osm-gym-import.md).
- **Pending dedupe:** `gyms_pending_dedupe_key` is unique on
  `(created_by_user_id, lower(name), lower(city), country_code) WHERE status = 'pending'`.
  A duplicate insert raises `23505`; GB-029 should map it to a clear RFC 9457 conflict.
- **Deleting a gym with members fails** (`gym_memberships.gym_id` is `NO ACTION`, `23503`).
  Admin scripts (GB-030) must move or delete memberships first. Deleting a user removes their
  pending gyms and memberships in one statement.
- **`locationLabel` is deprecated** but still read by the TestFlight build
  (`GymChoiceScreen`); removal is GB-052. `docs/shared/prototype/api.md` still shows the old
  `Gym` shape.

## Where it applies
- `apps/api/src/modules/gym-list/`, `apps/api/src/database/seed/`,
  migration `20261228090000_gym_catalog_country_status`
- `packages/shared/src/contracts/gym.ts`, `src/constants/gym-catalog.ts`, `src/constants/reports.ts`

## Source
- GB-027 spec, plan (decisions and implement notes), review notes 1 and 3
- ADR 2026-12-28 gym-country-and-time-zone

_Last confirmed: 2026-12-28 in GB-027; seeder and list filter updated 2027-01-01 in GB-028_
