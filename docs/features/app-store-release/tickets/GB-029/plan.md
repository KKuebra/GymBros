# Plan: GB-029 — gym search, gym create, membership and deprecated list

> Written by the software-architect in the plan phase, next to `tasks.md`.

## Approach

Everything extends the existing `gym-list` and `gym-membership` modules. No new module, package,
migration or layer. The GB-027 schema (pending dedupe index, creator column, CHECKs) is enough.

```
POST /v1/gym-searches  GymSearchesController → GymListService.search → GymListRepository.search
POST /v1/gyms          GymListController     → GymSubmissionService  → GymSubmissionRepository
PUT  /v1/me/gym-membership  GymMembershipService → GymListService.findSelectableById
GET  /v1/gyms          unchanged path, query additionally filters source = 'curated'
```

Every gym response still goes through `toGym`; `created_by_user_id` is used in `WHERE` clauses and
inserts only, never selected.

### Validation (DTO + pure domain rules)
- Pure functions in `domain/` return one error code or `undefined` per value, so each field reports
  exactly one code. A small `ValidateBy` decorator in `dto/` uses that code as the message, which
  `toValidationFailedError` already turns into `{field, code}`.
- `@Transform` trims strings (non-strings stay unchanged) before the rule runs and before the value
  is used or stored. Lengths count code points (`[...value].length`). Control characters: `/\p{Cc}/u`.
- Text rule order: not a string or blank → `REQUIRED`; control character → `INVALID_CHARACTERS`;
  length → `TOO_SHORT` / `TOO_LONG`.
- `countryCode`: `undefined`/`null` → `REQUIRED`; anything else outside `SUPPORTED_COUNTRIES`
  (including `""` and `"de"`) → `INVALID_VALUE`.
- All DTO fields are required, so no `@IsOptional()`
  (see `docs/shared/knowledge/nestjs-dto-optional-fields.md`).

### Search
- `domain/gym-search-query.ts`: split the trimmed query on `/\s+/u`, take 5 tokens, escape
  `\ % _` with a backslash.
- `GymListRepository.search(patterns, userId)`: `$queryRaw` with `Prisma.sql` / `Prisma.join` only
  (never string concatenation):
  - `WHERE (status = 'active' OR (status = 'pending' AND created_by_user_id = $user::uuid))`
    and, per token, `(name ILIKE $p OR city ILIKE $p)`
  - `ORDER BY (name ILIKE $firstPrefix) DESC, name COLLATE "und-x-icu", city COLLATE "und-x-icu", id`
  - `LIMIT ${GYM_SEARCH_LIMIT}`
- No search index (design §4.1); AC-13 measures it.
- `@HttpCode(200)`, `@UserRateLimit(60, 60)`.

### Create
- `@UserRateLimit(5, 86_400)`. Status 201 or 200 is set with `@Res({ passthrough: true })`
  (`HttpResponse` from `common/http/http-types`).
- `GymSubmissionRepository.withCreatorLock(userId, work)`: one interactive transaction that first
  takes `pg_advisory_xact_lock(hashtextextended(userId, 0))` with **`$executeRaw`** (`$queryRaw`
  cannot read the `void` result), then hands `work` a small store: `findPendingDuplicate`,
  `countPending`, `insertPending`.
- `GymSubmissionService` holds the rules inside that lock: duplicate → return it (`created: false`);
  else count ≥ `MAX_PENDING_GYMS_PER_USER` → `ConflictError("PENDING_GYM_LIMIT")`; else insert.
- The lock makes parallel requests of one user run one after the other. This covers FR-13 (one
  `201`, one `200`) **and** stops parallel different creates from passing the limit of 3.
  `gyms_pending_dedupe_key` stays as the database backstop.
- The duplicate lookup compares `lower(name) = lower($name)` and `lower(city) = lower($city)` in
  SQL, the same expressions as the index (no `ILIKE`, so `%` and `_` stay literal).

### No user text in logs (FR-17)
`ProblemDetailsFilter` logs the stack of every 500, and a Prisma or driver error message can repeat
query arguments. A helper `withoutQueryData(operation)` in `gym-list/` wraps the two operations that
carry user text (search, create transaction): `DomainError` passes through; anything else is
rethrown as a new `Error("gym_query_failed name=<name> code=<code>")` without the original message
or `cause`. The global filter stays unchanged.

### Membership
`GymListService.findSelectableById(gymId, userId)`: `id` and (`status = 'active'` or `pending` with
`created_by_user_id = userId`). `put` uses it; `get` keeps `findById` (any status).

## Reused
- `@UserRateLimit` (GB-051) and its `MutableClock` test pattern
  (`docs/shared/knowledge/nestjs-throttler-rate-limits.md`). No limiter code.
- `toGym`, `GymListRepository`, `GYM_COLUMNS`, shared gym constants (GB-027,
  `knowledge/gym-catalog-schema.md`).
- `ValidationFailedError`, `ConflictError`, global `ValidationPipe` (unknown fields) and
  `ProblemDetailsFilter`.
- Scratch-database technique from `gym-catalog-migration.integration-spec.ts`
  (`docs/shared/knowledge/database-constraint-and-migration-tests.md`).
- Log-capturing logger pattern from `terms-acceptance.integration-spec.ts`.

## Changes

`packages/shared`
- `src/contracts/gym.ts` — `GymSearchRequest {query}`, `GymSearchResponse {items}`,
  `CreateGymRequest {name, city, countryCode}`, `CreateGymResponse {gym}`.
- `src/constants/gym-catalog.ts` — `GYM_ERROR_CODES` (`PENDING_GYM_LIMIT`, `INVALID_CHARACTERS`).
- `src/constants/__tests__/constants.spec.ts` — cover the codes; repair the stale terms assertion.

`apps/api/src/modules/gym-list`
- `domain/gym-input.ts` (new) — text and country rules.
- `domain/gym-search-query.ts` (new) — tokens and escaping.
- `dto/gym-field.decorators.ts`, `dto/search-gyms.dto.ts`, `dto/create-gym.dto.ts` (new).
- `gym-searches.controller.ts` (new); `gym-list.controller.ts` — add `POST`, mark `GET`
  `@deprecated` and `@ApiOperation({ deprecated: true })`.
- `gym-list.service.ts` — `search`, `findSelectableById`.
- `gym-list.repository.ts` — `search`, `findSelectableById`, `listAll` adds `source = 'curated'`.
- `gym-submission.service.ts`, `gym-submission.repository.ts` (new).
- `without-query-data.ts` (new).
- `gym-list.module.ts` — register the new providers and controller; export stays `GymListService`.
- `__tests__/` — unit specs for the domain rules, the submission service and the error helper.

`apps/api/src/modules/gym-membership`
- `gym-membership.service.ts` — `resolveGym` gets `userId` and uses `findSelectableById`.

`apps/api/test`
- `support/scratch-database.ts` (new) — create, migrate and drop an own database per suite.
- `gym-search`, `gym-create`, `gym-selection`, `route-protection` `.integration-spec.ts` (new).
- `gym-membership-contract.integration-spec.ts` — the hidden-gym case (AC-16 of GB-027) does a
  `PUT` on a hidden gym, which FR-15 now rejects. Create that membership through Prisma and keep
  the `GET` assertions.
- `terms-acceptance.integration-spec.ts` — repair the gym insert (see Risks).

`docs/shared/prototype/api.md` — new endpoints, new `Gym` shape, `GET /v1/gyms` deprecated
(removed by GB-052).

`docs/architecture.md` needs no change (no structural change).

## Test strategy
- **Unit:** text and country rules (all AC-5 / AC-15 / AC-16 codes), tokens and escaping,
  submission service (duplicate before limit, limit), error helper.
- **Integration** (supertest, real PostgreSQL, `MutableClock`, capturing logger): AC-1 to AC-26.
- Search and deprecated-list suites use their **own scratch database**. The shared test database
  holds gyms from other suites and seeders, which would break the exact result sets of AC-1, AC-3,
  AC-8, AC-11 and AC-26. Create suites use fresh users and unique names.
- Each test that counts requests uses a fresh user, so rate-limit counters do not leak between tests.
- **AC-12:** enumerate all routes from `SwaggerModule.createDocument(app, …)`, fill path parameters
  with a UUID, call each without token and expect `401`, except an explicit allowlist of the
  `@Public()` routes (health, the three `/v1/accounts` routes, sign-in, refresh). Assert that both
  new routes are in the enumerated list.
- **AC-13:** 10,000 rows with `INSERT … SELECT generate_series`, `ANALYZE`, 50 sequential searches
  by one user (below the 60/min limit).
- **AC-21:** the pending limit is 3, so the test approves gyms through Prisma between creates to get
  5 successful ones.

## Decisions
- none (no ADR). The per-creator advisory lock is local to `GymSubmissionRepository`.
  Rejected: catching `P2002` and re-reading. It handles the duplicate, but not the limit race.
  This also replaces the hint in `knowledge/gym-catalog-schema.md` to map `23505` to a conflict:
  FR-13 requires success for both requests.

## Risks / open questions
- **Base is red (not caused by GB-029, found by reading, not by running):**
  `test/terms-acceptance.integration-spec.ts` still inserts `locationLabel` (removed by GB-027), and
  `packages/shared` `constants.spec.ts` still expects terms version `2026-12-draft` (GB-033 set
  `2027-01`). AC-27 needs both repaired, so T1 does it (test code only).
- **FR-14 reading:** the GB-051 guard runs before the `ValidationPipe`, so a create with field
  errors also counts against 5 per 24 hours. Only unparsable JSON is not counted. This follows
  FR-18 (no own limiter code) and reads "validation of the JSON" as JSON parsing. Consequence:
  five rejected attempts lock a user for a day. GB-047 must validate in the app with the same
  limits.
- **AC-5 vs FR-1:** for an extra field the error is `{field: "limit", code: "UNKNOWN_FIELD"}` (the
  global convention), not `field: "query"` as the AC sentence suggests.
- A member of the hidden review gym cannot re-save that gym (`UNKNOWN_GYM`), as FR-15 says. GB-038
  creates the membership directly.
- `lower()` / `ILIKE` on umlauts depend on a UTF-8 database locale (true for `postgres:18`
  images); AC-1 and AC-17 cover it.
- A malformed or oversized body is handled before the route (existing behaviour). T4 asserts that no
  log line contains its content; if it does, that is a global finding to report, not to patch here.
