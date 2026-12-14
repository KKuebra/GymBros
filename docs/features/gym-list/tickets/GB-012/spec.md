---
ticket_id: GB-012
feature: gym-list
type: feature
area: backend
touched_services: [api]
depends_on: [GB-006]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-012 — Gym list: table, seed file, seeder, `GET /v1/gyms`

> Sources: `docs/features/gym-list/story.md` (AC-1 to AC-8, assumptions 1 to 3), `design.md`
> (all sections), backlog D5, D24, D25. Upstream: GB-006 (auth guard), GB-004 (problem details)
> and GB-003 (types) arrive through its dependency chain.

## Goal

The gyms of the MVP exist in every environment without a manual step. The team maintains them
in one reviewed file; a deploy or test run applies it idempotently and never deletes a gym.
A signed-in user can read the list sorted by name with the location label. Renaming a gym keeps
every member in it.

## Scope

- Migration `gyms`; seed file `seed/gyms.json` with three placeholders; validation of the file;
  seeder script `npm run db:seed -w @gymbro/api`; wiring into local compose, production compose
  `migrate`, onboarding doc and integration-test setup.
- Module `modules/gym-list/`: repository, `GymListService` (`findById`, `exists`, `listActive`),
  controller `GET /v1/gyms`.

## Assumptions

1. **A1** — The three placeholder entries are exactly: names `[PLACEHOLDER GYM 1]`,
   `[PLACEHOLDER GYM 2]`, `[PLACEHOLDER GYM 3]`, each with location label `[PLACEHOLDER LOCATION]`
   (gym-list story assumption 1), with three fixed UUIDs generated once by the developer and never
   changed. Kübra replaces the texts (not the ids) in a later PR when she provides the names.
2. **A2** — Duplicate detection in the seed validation compares trimmed values case-insensitively
   (so "Fit X" and "fit x" with the same label are duplicates); the database constraint
   `UNIQUE (name, location_label)` is exact. Stored values are the trimmed values.
3. **A3** — "Plain readable text without abbreviations that only a logo explains" (story AC-7)
   cannot be decided by a machine. The test checks what can be checked (no `@`, no URL, no phone
   number pattern, within length limits); the rest is reviewed by Kübra in the PR.
4. **A4** — `GymListService.listActive()` returns all gyms (there is no `active` flag, design).
5. **A5** — The ICU collation `de-x-icu` of the `postgres:18` image is used for sorting; if the
   name does not exist in the image the developer uses `und-x-icu` and records this in the
   hand-back.
6. **A6** — Local `compose.yaml` currently starts `postgres` and `api` only and applies no
   migration. This ticket adds a one-shot step (or command prefix) so that `docker compose up`
   runs `db:migrate:deploy` and `db:seed` before the API starts.
7. **A7** — Renaming two gyms into each other's names in one change can hit the unique
   constraint (rows are checked one by one); the seeder then fails with exit code 1 and nothing is
   changed. This rare case is not solved here (the team uses two steps).

## Requirements

### Data and seed

- **FR-1** — Migration creates `gyms`: `id uuid` primary key without default, `name text not
  null`, `location_label text not null`, `created_at timestamptz not null default now()`,
  `updated_at timestamptz not null`; `UNIQUE (name, location_label)`;
  `CHECK (char_length(btrim(name)) BETWEEN 1 AND 100)`; the same check for `location_label`. The
  migration inserts no rows.
- **FR-2** — `seed/gyms.json` is an array of objects `{id, name, locationLabel}` and nothing
  else per entry (A1). A short `seed/README.md` explains: ids are written once and never changed,
  gyms are never deleted, how to rename, and that placeholders must be replaced before any
  stakeholder build (M5 checklist).
- **FR-3** — `domain/gym-seed.ts` (pure) validates the parsed file and returns the errors it
  finds: not an array; entry with extra or missing keys; `id` not a UUID; duplicate `id`; `name` or
  `locationLabel` not a string, empty after trim, or longer than 100 characters; duplicate
  `(name, locationLabel)` (A2). An empty array is valid in the validator but the seeder refuses it
  (FR-6).
- **FR-4** — `src/database/seed.ts` and script `db:seed` (runs the compiled
  `dist/database/seed.js` after `build`) read the file, validate it (FR-3), then in one transaction
  upsert each entry by `id` (`INSERT … ON CONFLICT (id) DO UPDATE SET name, location_label,
  updated_at` only when a value differs). It never deletes a row.
- **FR-5** — If the database contains a gym id that is missing from the file, the seeder changes
  nothing, prints the missing id and exits with code 1.
- **FR-6** — The seeder exits with code 1 and changes nothing when: the file is invalid, the file
  is an empty array, the database is unreachable, or an upsert violates a constraint (the
  transaction is rolled back). On success it prints the count of inserted, updated and unchanged
  rows and exits 0. Output contains no personal data.
- **FR-7** — Wiring: local `compose.yaml` (A6), the `migrate` service command in
  `infra/docker-compose.prod.yml` (`db:migrate:deploy` then `db:seed`; the header comment "gym
  seed open" is removed), `docs/onboarding.md` §2 (command after migrating), and the
  integration-test global setup (migrations plus seeder run before the integration tests).

### API

- **FR-8** — `GET /v1/gyms` (bearer): `200 GymListResponse {items: Gym[]}` with `id`, `name`,
  `locationLabel` only, sorted `ORDER BY name COLLATE "de-x-icu", location_label COLLATE
  "de-x-icu"` (A5), at most 500 rows. No pagination, no query parameters. No token →
  `401 UNAUTHENTICATED`.
- **FR-9** — `GymListService` is exported by `GymListModule`; its `exists(id)` and `findById(id)`
  are the only way other modules read gyms (no other module touches the `gyms` table). Only the
  repository uses Prisma.
- **FR-10** — The `GET /v1/gyms` route is protected (not in the public allowlist of GB-006's
  route test). No new dependency.

## Acceptance criteria

### Seed file and validation (unit)

- **AC-1** — Given the real `seed/gyms.json`, When validated, Then there are no errors, it has
  exactly three entries with the names and label of A1, three distinct valid UUIDs, no key other
  than `id`, `name`, `locationLabel`.
- **AC-2** — Given test files with: an empty name, a name of only spaces, a 101-character label,
  a duplicate id, an invalid UUID, a duplicate `(name, label)` ("Fit X"/"Berg" and " fit x "/"berg"),
  an extra key, a missing key, a non-string name, a top-level object, Then each is reported with
  the entry index and reason, and a file with a 100-character name and label is valid; a file
  with the same name and two different labels is valid.
- **AC-3** — (story AC-7) Given the real file, Then no value contains `@`, `://`, `www.`, or a run
  of 7 or more digits (also with spaces or `+`/`-` between them), and every value is within 1 to
  100 characters after trim.

### Migration and seeder (integration, real PostgreSQL)

- **AC-4** — Given the migration, When raw inserts use an empty name, a name of spaces only, a
  101-character label, or a duplicate `(name, location_label)`, Then the database rejects them;
  a gym without id is rejected (no default).
- **AC-5** — (story AC-3) Given an empty database after migrations, When the seeder runs, Then
  exactly the three gyms of the file exist, the exit code is 0, and the output states 3 inserted.
- **AC-6** — (story AC-4) Given the seeder ran, When it runs a second and third time unchanged,
  Then the table still has three rows with the same ids and `updated_at` unchanged, and the output
  states 0 inserted, 0 updated, 3 unchanged.
- **AC-7** — (story AC-6) Given a membership-like reference (a raw row in a test table with a
  foreign key to `gyms.id`, because `gym_memberships` does not exist yet), When the file renames
  gym 1 and corrects its label and the seeder runs, Then the id is unchanged, the reference row
  still points to it, the name and label are the new ones and `updated_at` is later; when
  `gym_memberships` exists (merge order), the test uses it instead.
- **AC-8** — (story AC-4, edge) Given the database holds a gym whose id is not in the file, When
  the seeder runs, Then exit code 1, the output contains that id, no row was added, changed or
  deleted (including entries of the file that would otherwise be new).
- **AC-9** — Given an invalid file, an empty array, an unreachable database and an upsert that
  violates the unique constraint (two entries colliding with existing rows, A7), Then each case
  exits 1, prints a reason without personal data, and leaves the table unchanged.
- **AC-10** — (story AC-8) Given a deliberately invalid file during the build-and-test step, Then
  the unit test of AC-2 fails (the PR check fails), and the seeder refuses to run (AC-9).
- **AC-11** — Given a gym row that a foreign key references, When a test deletes the row, Then
  the database refuses when a `RESTRICT` reference exists (test table with `ON DELETE RESTRICT`);
  the seeder never issues a `DELETE` (a statement log or a spy on the repository proves it).

### API

- **AC-12** — (story AC-1) Given a signed-in user (test token, GB-006, with the always-active
  `SessionStatusReader` fake of GB-006 bound) and gyms named `Zeta`,
  `alpha`, `Äpfel Fit`, `Berg` (all with a label), When `GET /v1/gyms`, Then `200` and the items
  are in the order `alpha`, `Äpfel Fit`, `Berg`, `Zeta`; each item has exactly `id`, `name`,
  `locationLabel` (no other key); the response has no `createdAt`/`updatedAt`.
- **AC-13** — (story AC-5) Given two gyms with the name `Fit Studio` and the labels `Nord` and
  `Süd`, Then both are returned, adjacent, ordered by label, so they can be told apart.
- **AC-14** — (story AC-2) Given no token, an expired token and a malformed token, When
  `GET /v1/gyms`, Then `401`, `code: "UNAUTHENTICATED"` and no list; a `POST`, `PUT` or `DELETE`
  on `/v1/gyms` answers `404 NOT_FOUND` (no write path exists).
- **AC-15** — Given 600 rows inserted by a test, Then the response contains at most 500 items.
- **AC-16** — Given a name of 100 characters and a label of 100 characters, Then both are returned
  unchanged (no truncation).
- **AC-17** — Given an empty `gyms` table, Then `GET /v1/gyms` answers `200 {"items":[]}`.
- **AC-18** — Given the GB-006 route-enumeration test, Then `GET /v1/gyms` is protected.

### Wiring

- **AC-19** — (story AC-3) Given a fresh integration-test environment, When the global setup
  has run, Then the three start gyms exist before the first test (a test asserts it).
- **AC-20** — Given the files `compose.yaml`, `infra/docker-compose.prod.yml` and
  `docs/onboarding.md`, When read by a test, Then the local compose runs both
  `db:migrate:deploy` and `db:seed` before the `api` starts (command text or dependency on a
  one-shot service), the production `migrate` command contains `db:migrate:deploy` followed by
  `db:seed`, the old comment "gym seed" in the header is gone, and the onboarding doc names
  `npm run db:seed -w @gymbro/api`.
- **AC-21** — Given `npm run build -w @gymbro/api` and then `npm run db:seed -w @gymbro/api`
  with a reachable database, Then the seeder finds `gyms.json` in the compiled output and exits
  0.
- **AC-22** — Given `npm run lint -w @gymbro/api` and all tests, Then they exit 0; no module
  other than `gym-list` imports the gym repository or the `gyms` table; `package.json` gains no
  dependency.

## Edge cases

| Case | Expected |
|---|---|
| No gym applied yet (fresh DB, seeder not run) | `GET /v1/gyms` returns an empty list; a failed deploy check, not a user error (AC-17, AC-19) |
| Very long names | Returned unchanged (AC-16) |
| Two branches of one chain | Distinguished by labels (AC-13) |
| Same name and same label | Refused by validator and database (AC-2, AC-4) |
| Gym removed from the file by mistake | Seeder fails with the id (AC-8); no delete ever |
| Rename | Id stable, members stay (AC-7) |
| Seeder run concurrently twice | Upserts are idempotent; the final state is the file (no duplicate row, by primary key) |
| Placeholder names reach a user | Not before M5 (D25); listed in the M5 checklist and `seed/README.md` |
| Collation name unavailable | Developer falls back to `und-x-icu` (A5) |
| Offline app, pagination, concurrent edit by users | Not applicable (read-only, tiny list); offline handled by `gym-membership` |

## Quality requirements

- **Security:** read access only with a valid token (AC-14); no write endpoint; no query
  parameter reaches SQL (none exist); seeder uses parameterised statements only.
- **Privacy (GDPR):** gyms are business data, no personal data (AC-3); nothing logged except
  counts and gym ids.
- **Performance:** `GET /v1/gyms` p95 below 100 ms on the validation container for the three
  seeded gyms (200 sequential requests; pass bound 500 ms for CI stability).
- **Reliability:** seeding is one transaction and idempotent (AC-6, AC-9); safe to run on every
  deploy.
- **Accessibility:** not applicable (no UI); readable names are a PR review item (A3).

## Out of scope

- UI of the list (`gym-membership`, GB-022); membership table (GB-013).
- Admin screen, user-created gyms, removal or merging of gyms, an `active` flag, logos, maps,
  geolocation.
- Real gym names (input from Kübra, D25); deploy to a hosted server (M5).
- Pagination, search or filter parameters.

## Test expectations

- Unit: validator (AC-1 to AC-3).
- Integration (supertest + real PostgreSQL): AC-4 to AC-19, with the seeder invoked as a
  function and, once, as the compiled script (AC-21).
- File and command checks: AC-20, AC-22. Each test name contains its AC id.
- Integration tests that call `GET /v1/gyms` bind the GB-006 fake `SessionStatusReader` that
  reports every session active (this ticket has no user table yet and does not depend on GB-009).

## Changelog

- 2026-12-11: aligned with architect decisions (integration tests use the GB-006 session fake; no new `depends_on`).
