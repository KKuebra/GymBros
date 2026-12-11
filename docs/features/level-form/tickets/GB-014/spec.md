---
ticket_id: GB-014
feature: level-form
type: feature
area: backend
touched_services: [api]
depends_on: [GB-009]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-014 — Level ratings: table and `/v1/me/level-ratings`

> Sources: `docs/features/level-form/story.md` (AC-5, AC-6, AC-9, AC-10, AC-12 to AC-14 API
> part), `design.md` ("Solution", "Data model", "API contract", "Test strategy"), backlog D2,
> D22. The front-end part is GB-023.
>
> **Dependency note:** the cut listed only GB-006. The table has a foreign key to `users`
> (GB-009), and GB-009 itself depends on GB-006, so `depends_on` is `[GB-009]` (confirmed by
> architect 2026-12-11).

## Goal

A signed-in user can store and change a self-assessment: for each of the four categories one of
three levels, or no rating. At least one category must be rated. Only valid categories and levels
can exist, at most one level per category, enforced by the API and by the database. Other modules
can ask whether a user has ratings and read them.

## Scope

- Migration `level_ratings`; module `modules/level-form/` with repository, service, controller
  `GET` and `PUT /v1/me/level-ratings`.
- Exported `LevelFormService.hasRatings(userId)` and `getRatings(userId)`.

## Assumptions

1. **A1** — Category order in every response is the contract order `bodybuilding`, `boxing`,
   `cardio`, `strength`, independent of the order sent.
2. **A2** — A `PUT` array with more than 4 items answers `400` with `ratings` `TOO_LONG` and no
   per-item checks (bounds the work and the answer).
3. **A3** — Concurrent `PUT`s of one user are serialised per user (for example by a transaction
   scoped advisory lock keyed by the user id); the final state is exactly one of the submitted
   sets.
4. **A4** — A still-valid access token of a deleted user is refused by the guard's session check
   (ADR `2026-12-11-access-token-session-check`): `GET` and `PUT` both answer `401 UNAUTHENTICATED`,
   never `500`.
5. **A5** — No rate limit (story AC-10, GB-004 A7).
6. **A6** — Labels and descriptions are texts of the app (GB-023); the API only knows codes.

## Requirements

- **FR-1** — Migration creates `level_ratings`: `user_id uuid → users(id) ON DELETE CASCADE`,
  `category text`, `level text`, `created_at`, `updated_at`, `PRIMARY KEY (user_id, category)`,
  `CHECK (category IN ('bodybuilding','boxing','cardio','strength'))`,
  `CHECK (level IN ('beginner','intermediate','pro'))`. There is no "not rated" value: a missing
  row means not rated.
- **FR-2** — `GET /v1/me/level-ratings` (bearer) → `200 LevelRatingsResponse {ratings:
  [{category, level}]}` in the order of A1; `[]` when none.
- **FR-3** — `PUT /v1/me/level-ratings` (bearer, `PutLevelRatingsRequest`) validates, collecting
  all errors: `ratings` missing → `REQUIRED`; not an array → `INVALID_VALUE`; empty array →
  `AT_LEAST_ONE_REQUIRED`; more than 4 items → `TOO_LONG` (A2); for each item: `ratings[i].category`
  missing → `REQUIRED`, not one of the four → `INVALID_VALUE`; `ratings[i].level` missing →
  `REQUIRED`, not one of the three → `INVALID_VALUE`; an item with extra keys →
  `ratings[i].<key>` `UNKNOWN_FIELD`; a category that occurs twice → `ratings[i]`
  `DUPLICATE_CATEGORY` for the second and later occurrences; top-level extra keys →
  `UNKNOWN_FIELD`. On valid input: replace the caller's whole set in one transaction (A3) and
  answer `200 LevelRatingsResponse` in the order of A1. A failed request leaves the stored
  ratings unchanged.
- **FR-4** — `PUT` is idempotent: the same body twice gives the same state and response.
- **FR-5** — Exports `LevelFormService.hasRatings(userId): Promise<boolean>` (at least one row)
  and `getRatings(userId): Promise<LevelRating[]>` (order of A1). `LevelFormModule` exports the
  service; no other module touches the table.
- **FR-6** — Both endpoints are protected; user id only from the token; no path with another
  user's id.
- **FR-7** — No log line contains ratings; the module writes no log line in normal operation. No
  new dependency or environment variable.

## Acceptance criteria

### Data (integration)

- **AC-1** — (story AC-12) Given the migration, When raw inserts use category `"swimming"`, level
  `"expert"`, level `"not_rated"`, an empty string, or a second row for the same
  `(user_id, category)`, Then the database rejects them; four rows with the four valid categories
  are accepted.
- **AC-2** — Given a user with ratings, When the user row is deleted, Then the rating rows are
  gone (cascade).

### Read and write

- **AC-3** — (story AC-13) Given a user without ratings, When `GET`, Then `200 {"ratings":[]}`.
- **AC-4** — (story AC-5) Given `PUT {ratings:[{category:"strength",level:"pro"},
  {category:"boxing",level:"beginner"}]}`, Then `200` with `ratings` equal to
  `[{boxing,beginner},{strength,pro}]` (order of A1); a following `GET` is equal; the table has two
  rows for the user.
- **AC-5** — (story AC-5) Given all four categories rated with the same level, and with four
  different levels, Then both are accepted and stored (no plausibility check).
- **AC-6** — (story AC-6, AC-9) Given ratings for boxing and cardio, When `PUT` with only boxing
  (new level), Then cardio is gone, boxing has the new level, one row exists; a category absent
  from the set has no row and is absent from `GET` (story AC-13).
- **AC-7** — (story AC-10) Given 20 `PUT` requests in a row with alternating valid sets, Then all
  answer `200`, no `429`, the last one wins.
- **AC-8** — Given the same `PUT` twice, also in parallel, Then both answer `200` with equal
  bodies.
- **AC-9** — (A3) Given 10 parallel `PUT`s of one user, five with `[{boxing,beginner}]` and five
  with `[{cardio,pro}]`, Then all answer `200` and the final `GET` is exactly one of the two sets
  (never empty, never both rows), without any `500`.

### Validation

- **AC-10** — (story AC-4, AC-12) Given each of the following bodies, Then `400 VALIDATION_ERROR`
  with the listed codes and the stored ratings unchanged (a user with `[{boxing,beginner}]`
  keeps it): `{}` → `ratings` `REQUIRED`; `{"ratings":[]}` → `ratings` `AT_LEAST_ONE_REQUIRED`;
  `{"ratings":"boxing"}` → `INVALID_VALUE`; five valid-looking items → `ratings` `TOO_LONG`;
  `[{category:"swimming",level:"pro"}]` → `ratings[0].category` `INVALID_VALUE`;
  `[{category:"boxing",level:"expert"}]` → `ratings[0].level` `INVALID_VALUE`;
  `[{category:"boxing"}]` → `ratings[0].level` `REQUIRED`;
  `[{level:"pro"}]` → `ratings[0].category` `REQUIRED`;
  `[{category:"boxing",level:"pro"},{category:"boxing",level:"beginner"}]` →
  `ratings[1]` `DUPLICATE_CATEGORY`;
  `[{category:"boxing",level:"pro",note:"x"}]` → `ratings[0].note` `UNKNOWN_FIELD`;
  `{"ratings":[{...}],"userId":"u"}` → `userId` `UNKNOWN_FIELD`; `[null]` and `[1]` → item `INVALID_VALUE`
  without a crash; a level `"Pro"` (capital) → `INVALID_VALUE`.
- **AC-11** — Given a malformed JSON body, Then `400` without echoing the body.

### Authorisation and privacy

- **AC-12** — Given no token, an expired token, a malformed token, Then `401 UNAUTHENTICATED` for
  `GET` and `PUT`; the GB-006 route-enumeration test lists both routes as protected.
- **AC-13** — Given users A and B, When B sends `PUT`, Then only B's rows change and A's `GET`
  is unchanged; a body field `userId` is rejected (AC-10).
- **AC-14** — (story AC-14, data level) Given the response of `GET` and the exported
  `getRatings`, Then they contain only `category` and `level` per item — no user id, no email, no
  timestamps; unrated categories do not appear.
- **AC-15** — Given `hasRatings` and `getRatings(userId)`, Then `false` and `[]` for a user without
  rows, `true` and the ordered list otherwise.
- **AC-16** — (A4) Given a valid token of a deleted user, When `PUT`, Then `401 UNAUTHENTICATED`,
  no row, no `500`; `GET` answers `401 UNAUTHENTICATED` as well.
- **AC-17** — Given `npm run lint -w @gymbro/api` and all tests, Then they exit 0; no file outside
  `modules/level-form/` references the `level_ratings` table; `package.json` gains no
  dependency; the category and level lists used by validation come from `@gymbro/shared`
  (`SPORT_CATEGORIES`, `LEVELS`), not from a second copy (a test imports both and compares them
  with the migration's CHECK values read from the catalog).

## Edge cases

| Case | Expected |
|---|---|
| Nothing rated | `PUT` refused with `AT_LEAST_ONE_REQUIRED`; previous state stays (AC-10) |
| Rating lowered | Allowed, no history (AC-6) |
| Category sent twice | `DUPLICATE_CATEGORY` (AC-10) |
| Case variants (`"Pro"`) | Refused (AC-10) |
| Double tap / parallel | Same result, no `500` (AC-8, AC-9) |
| Replace fails midway (DB error) | Whole set unchanged (transaction) |
| Deleted account with valid token | `401` on read and write (AC-16) |
| 10,000-item array | Refused by length check before item checks (AC-10) |

Not applicable: offline, UI sizes.

## Quality requirements

- **Security:** protected routes, object-level authorisation by design (token user only),
  whitelist validation, DB CHECKs as second line (AC-1, AC-10), parameterised access only through
  the repository.
- **Privacy (GDPR):** ratings are profile data visible to others only under the M2 rule (not
  exposed by any other endpoint now); deleted by cascade (AC-2); nothing logged (FR-7).
- **Performance:** `GET` and `PUT` p95 below 100 ms on the validation container (200 sequential
  requests; pass bound 500 ms for CI stability).
- **Reliability:** set replacement is one transaction (AC-9, edge case).
- **Accessibility:** not applicable.

## Out of scope

- Screen and texts (GB-023), `GET /v1/me` (GB-018), swipe filter and its indexes (M2), viewing
  other users' ratings (M2).
- More categories or levels, free text, computed levels, history, per-category PATCH.

## Test expectations

- Integration (supertest, real PostgreSQL): AC-1 to AC-16; AC-17 partly by command and one
  catalog-comparison test. Each test name contains its AC id. Users come from the GB-009 helper
  `createVerifiedUserWithSession` (a real user and session, needed for the foreign key and the
  session check).
- Unit: validation table of FR-3 (AC-10) where cheaper.

## Changelog

- 2026-12-11: aligned with architect decisions (`depends_on` [GB-009]; GB-009 helper for tests; A4 and AC-16: guard answers 401 for deleted users on GET and PUT).
