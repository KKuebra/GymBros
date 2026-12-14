---
ticket_id: GB-013
feature: gym-membership
type: feature
area: backend
touched_services: [api]
depends_on: [GB-012, GB-009]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-013 — Gym membership: table and `/v1/me/gym-membership`

> Sources: `docs/features/gym-membership/story.md` (AC-5, AC-9, AC-10, AC-12, AC-14 to AC-16,
> edge cases, assumption 4), `design.md` ("Solution", "Data model", "API contract", "Security and
> GDPR", "Test strategy"), backlog D3, D24. The front-end part is GB-022.
>
> **Dependency note:** the cut lists only GB-012. The table has a foreign key to `users`, created
> by GB-009, so GB-009 is added to `depends_on` here (confirmed by architect 2026-12-11:
> `depends_on: [GB-009, GB-012]`).

## Goal

A signed-in user has exactly one gym and one Wellpass yes/no. The API lets the user read and change
only their own values, as often as they like. The Wellpass status is never part of a response
about another user. Other modules can ask whether a user has a membership and get the inputs for
the future visibility rule.

## Scope

- Migration `gym_memberships`; module `modules/gym-membership/` with repository, service,
  controller `GET` and `PUT /v1/me/gym-membership`.
- Exported service methods `hasMembership(userId)` and `getVisibilityInputs(userId)`.

## Assumptions

1. **A1** — `getVisibilityInputs(userId)` returns `{ gymId: string, hasWellpass: boolean }` or
   `null` when the user has no membership.
2. **A2** — A valid access token of a deleted account is refused by the guard's session check
   (ADR `2026-12-11-access-token-session-check`): `GET` and `PUT` both answer `401
   UNAUTHENTICATED`, never `500`; the handlers can rely on the user existing.
3. **A3** — A request body must contain exactly `gymId` and `hasWellpass`; strings such as
   `"true"` are not accepted as booleans (no implicit conversion).
4. **A4** — No rate limit is set on these endpoints (story AC-12: no limit for the user; GB-004
   A7: no global limit).
5. **A5** — The gym data in `GET` responses comes from `GymListService.findById` (this module does
   not read the `gyms` table).

## Requirements

- **FR-1** — Migration creates `gym_memberships`: `user_id uuid` primary key,
  `user_id → users(id) ON DELETE CASCADE`, `gym_id uuid not null → gyms(id) ON DELETE RESTRICT`,
  `has_wellpass boolean not null default false`, `created_at`, `updated_at`; index on
  `(gym_id)`.
- **FR-2** — `GET /v1/me/gym-membership` (bearer) → `200 GymMembershipResponse` with
  `membership: { gym: { id, name, locationLabel }, hasWellpass }` or `membership: null`. The
  user id comes only from the token.
- **FR-3** — `PUT /v1/me/gym-membership` (bearer, `PutGymMembershipRequest {gymId, hasWellpass}`)
  validates: `gymId` missing → `REQUIRED`; not a UUID → `INVALID_FORMAT`; a UUID of no gym →
  `UNKNOWN_GYM` (checked with `GymListService.exists`); `hasWellpass` missing → `REQUIRED`;
  not a boolean → `INVALID_VALUE`; any other field → `UNKNOWN_FIELD`; all in `400
  VALIDATION_ERROR`, errors collected together. On success: create or update the caller's row
  (upsert by `user_id`), answer `200 GymMembershipResponse` (membership not null). Repeating the
  same request gives the same result.
- **FR-4** — Exports of `GymMembershipService`: `hasMembership(userId): Promise<boolean>` and
  `getVisibilityInputs(userId)` (A1). `GymMembershipModule` exports the service; no other module
  touches the table.
- **FR-5** — The key `hasWellpass` appears only in responses of `/v1/me/gym-membership`; no
  type or DTO of another endpoint contains it (contract types of GB-003 already comply).
- **FR-6** — Both endpoints are protected (not in GB-006's public allowlist); an invalid or
  missing token → `401 UNAUTHENTICATED`; no path with another user's id exists.
- **FR-7** — No log line contains the gym id together with a user id as a membership record
  (no personal-data log of choices); the module writes no log lines in normal operation.
- **FR-8** — No new dependency or environment variable.

## Acceptance criteria

### Data (integration, real PostgreSQL)

- **AC-1** — (story AC-14) Given the migration, When a second row for the same `user_id` is
  inserted by raw SQL, Then it is rejected (primary key); a row with an unknown `gym_id` or
  unknown `user_id` is rejected; a row without `has_wellpass` gets `false`.
- **AC-2** — Given a membership row and its user, When the user row is deleted, Then the
  membership row is gone; given a gym that has a membership, When a delete of the gym row is
  attempted, Then the database refuses (`RESTRICT`).

### Read and write

- **AC-3** — (story AC-5, AC-16) Given a signed-in user without membership, When `GET`, Then `200
  {"membership":null}`.
- **AC-4** — (story AC-5) Given gym G1 and `hasWellpass: false`, When `PUT {gymId: G1,
  hasWellpass:false}`, Then `200` with `membership.gym` equal to G1's `id`, `name`, `locationLabel`
  and `hasWellpass:false`; a following `GET` returns the same; the table has one row for the user.
- **AC-5** — (story AC-9) Given the user has G1, When `PUT` with G2, Then `GET` shows G2; still
  one row; `updated_at` is later, `created_at` unchanged.
- **AC-6** — (story AC-10) Given `hasWellpass:false`, When `PUT` with `true` and then with `false`,
  Then each `GET` shows the last value and the gym is unchanged when the same `gymId` is sent.
- **AC-7** — (story AC-12) Given 20 `PUT` requests in a row with alternating gyms and values,
  Then all answer `200` (no `429`, no waiting) and the last one wins.
- **AC-8** — Given the same `PUT` sent twice (also in parallel), Then both answer `200` with
  equal bodies and one row exists.
- **AC-9** — (story edge) Given a gym renamed through the seeder (GB-012), When the member calls
  `GET`, Then the new name and label are returned and the membership is intact.

### Validation

- **AC-10** — Given the bodies `{}`, `{"gymId":"x","hasWellpass":true}`,
  `{"gymId":"<uuid of no gym>","hasWellpass":true}`, `{"gymId":"<G1>"}`,
  `{"gymId":"<G1>","hasWellpass":"true"}`, `{"gymId":"<G1>","hasWellpass":1}`,
  `{"gymId":"<G1>","hasWellpass":true,"userId":"<other>"}`, Then each answers `400
  VALIDATION_ERROR` with the codes of FR-3 (`gymId` `REQUIRED` and `hasWellpass` `REQUIRED` for
  `{}`; `INVALID_FORMAT`; `UNKNOWN_GYM`; `REQUIRED`; `INVALID_VALUE`; `INVALID_VALUE`;
  `UNKNOWN_FIELD`), and no row is written or changed.
- **AC-11** — Given a malformed JSON body or a body that is an array, Then `400 VALIDATION_ERROR`
  without echo of the body.

### Authorisation and privacy

- **AC-12** — (story AC-16) Given no token, an expired token and a malformed token, When `GET` or
  `PUT`, Then `401 UNAUTHENTICATED` and no data; the GB-006 route-enumeration test lists both
  routes as protected.
- **AC-13** — (story AC-16, security) Given user A with G1 and user B with G2, When B sends `PUT`
  with a body containing `userId` of A, Then `400 UNKNOWN_FIELD` and A's row is unchanged; when B
  sends a valid `PUT`, only B's row changes; A's `GET` is unaffected.
- **AC-14** — (story AC-15, assumption 4) Given the data of two users, When a test calls every
  M1 `GET` endpoint that exists at merge time with each user's token and scans the JSON keys,
  Then `hasWellpass` appears only in `/v1/me/gym-membership` responses of the caller; the helper
  that does this is reusable for later endpoints (`assertKeyOnlyIn`).
- **AC-15** — (story AC-15) Given `GymMembershipService.getVisibilityInputs(userId)` for a user
  with G1 and Wellpass, Then it returns `{gymId: G1, hasWellpass: true}`; without membership it
  returns `null`; `hasMembership` returns `true` and `false` accordingly; the two values are
  stored in separate columns.
- **AC-16** — (A2) Given a valid access token of a user whose row was deleted, When `PUT` with a
  valid body, Then `401 UNAUTHENTICATED`, no row is created, and no `500` occurs; `GET` answers
  `401 UNAUTHENTICATED` as well.
- **AC-17** — Given the log output of all tests above, Then it contains no gym id, user id and
  Wellpass value together, no token and no email (FR-7).
- **AC-18** — Given `npm run lint -w @gymbro/api` and all tests, Then they exit 0; no file outside
  `modules/gym-membership/` references the `gym_memberships` table; `package.json` gains no
  dependency.

## Edge cases

| Case | Expected |
|---|---|
| No membership yet (onboarding start) | `membership: null`, not an error (AC-3) |
| Unknown gym id | `400 UNKNOWN_GYM` (AC-10) |
| Gym renamed | Member stays, sees new name (AC-9) |
| Gym deleted although members exist | Refused by the database (AC-2); not supported in the MVP |
| Double tap, parallel requests | One row, same result (AC-8) |
| Changed gym while a match exists | No history kept here; M2 decides (design risk) |
| Deleted account with a valid token | `401` on read and write (AC-16) |
| Concurrent change of the same user from two devices | Last write wins; one row |
| Very many changes | No limit (AC-7) |

Not applicable: sizes, offline (client side), pagination.

## Quality requirements

- **Security:** deny by default (AC-12); object-level authorisation by design: only `/me` paths,
  user id from the token, `forbidNonWhitelisted` (AC-13); parameterised access only through the
  repository; no data of other users reachable.
- **Privacy (GDPR):** gym and Wellpass are personal data, not public (AC-14); deleted with the
  account by cascade (AC-2); data minimisation: two columns only; no history.
- **Performance:** `GET` and `PUT` p95 below 100 ms on the validation container with 1 user
  (200 sequential requests; pass bound 500 ms for CI stability).
- **Reliability:** upsert is atomic; no half state (AC-8).
- **Accessibility:** not applicable (no UI).

## Out of scope

- The screen (GB-022), `GET /v1/me` (GB-018), the visibility rule itself and deck queries (M2),
  indexes for those queries.
- Proof of membership, several gyms, Wellpass opt-out, showing Wellpass to others.
- Membership history, change notifications.

## Test expectations

- Integration (supertest, real PostgreSQL, seeded gyms from GB-012): AC-1 to AC-17; AC-18 by
  command. Each test name contains its AC id. Users come from the GB-009 helper
  `createVerifiedUserWithSession` (a real user and session, needed for the foreign key and the
  session check); the GB-006 test tokens alone are not enough here.
- Unit: DTO validation table (AC-10, AC-11) where cheaper than an integration test.

## Changelog

- 2026-12-11: aligned with architect decisions (`depends_on` [GB-009, GB-012] confirmed; GB-009 helper for tests; A2 and AC-16: guard answers 401 for deleted users on GET and PUT).
