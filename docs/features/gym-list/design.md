# Design: Gym list (hand-maintained list of gyms)

> Refinement written by the software-architect on 2026-12-11 under D15. Builds on
> [story.md](story.md), [discovery.md](discovery.md), D5, D24, D25 and the stack ADR ("the gym
> list is a versioned seed file in the repo applied on deploy"). No UI (the list is shown by
> `gym-membership`). Shared conventions (problem details, auth guard, contract package):
> [account design](../account/design.md).

## Starting point

- No models in `apps/api/src/database/schema.prisma`; baseline migration only.
- `infra/docker-compose.prod.yml` has a one-shot `migrate` service (`npm run db:migrate:deploy`);
  its header lists "gym seed" as open. Not deployed before M5 (D25).
- Auth guard and problem details come from GB-006 and GB-004.

## Solution

Backend module `apps/api/src/modules/gym-list/`:
- `seed/gyms.json` — the hand-maintained list. Each entry: `id` (fixed UUID written once, never
  changed), `name`, `locationLabel`. Starts with three placeholders (story assumption 1):
  `[PLACEHOLDER GYM 1..3]`, `[PLACEHOLDER LOCATION]`.
- `domain/gym-seed.ts` — pure validation of the file: valid UUIDs, unique ids, name and label
  1–100 chars after trim, no duplicate `(name, locationLabel)` (AC-8).
- `gym-seeder.ts` + script `src/database/seed.ts` (`npm run db:seed -w @gymbro/api`, runs the
  compiled `dist/database/seed.js`): validates the file, then in one transaction upserts by `id`
  (`INSERT … ON CONFLICT (id) DO UPDATE SET name, location_label`). It **never deletes**. If the
  database holds a gym id that is missing from the file, the seeder fails with exit code 1 and
  names the id (guards the edge case "gym removed by mistake").
- `gym-list.repository.ts`, `gym-list.service.ts` (exports `GymListService.findById`,
  `exists(id)`, `listActive()`), `gym-list.controller.ts` (`GET /v1/gyms`).
- Where the seed runs: after `prisma migrate deploy` everywhere — `migrate` service command in
  `infra/docker-compose.prod.yml` (`db:migrate:deploy && db:seed`), the `api` service of the
  local `compose.yaml`, `docs/onboarding.md` setup step, and the integration-test global setup.

Sorting (AC-1, story assumption 2): `ORDER BY name COLLATE "de-x-icu", location_label COLLATE
"de-x-icu"` (ICU collation shipped with the `postgres:18` image; verify in the ticket, fallback
`"und-x-icu"`).

## Data model

| Table | Key fields | Relations | Indexes / constraints | Notes |
|---|---|---|---|---|
| `gyms` | `id` uuid PK (from the seed file, no DB default); `name` text; `location_label` text; `created_at`; `updated_at` | 1:n `gym_memberships` (`ON DELETE RESTRICT`, see gym-membership) | `UNIQUE (name, location_label)`; `CHECK (char_length(btrim(name)) BETWEEN 1 AND 100)`; same for `location_label` | Public business data, no personal data. No `active` flag: all gyms are active, none is removed in the MVP (D24); add a flag only when removal is decided. |

Migration (GB-012): create `gyms` with the CHECKs as SQL. The data comes from the seeder, not
from the migration, so a rename is a one-line change in `gyms.json`.

## API contract

| Method | Path | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| GET | `/v1/gyms` | bearer | – | `200 GymListResponse {items: [{id, name, locationLabel}]}` sorted as above | `401 UNAUTHENTICATED` (AC-2) |

Not paginated on purpose: the list is curated and tiny (3 gyms, D5); a hard server cap of 500
rows protects against misuse of the file. Types `Gym`, `GymListResponse` in `@gymbro/shared`.

## Security and GDPR

No personal data. Read access only with a valid access token (discovery assumption 3). The
seed file is reviewed by Kübra in the PR (only source of gym data).

## Test strategy

- Unit: `gym-seed` validation (AC-8: empty name, duplicate pair, duplicate id, invalid uuid) and
  a test that loads the real `gyms.json` and asserts it is valid and free of personal data
  patterns such as `@` (AC-7).
- Integration (real PostgreSQL): seeding twice gives the same rows (AC-4); a renamed entry keeps
  its id and a membership row pointing to it (AC-6, uses a raw insert into `gym_memberships`
  once that table exists — until then asserts the id is unchanged); a DB gym missing from the
  file fails the seeder; CHECK constraints reject empty names.
- API: `GET /v1/gyms` with token → sorted list incl. two entries with the same name and different
  labels (AC-1, AC-5); without token → `401` (AC-2).
- AC-3 (fresh environment): integration global setup runs migrations + seeder like the deploy
  does, and a test asserts the start gyms exist.

## Decisions

- Seed file with fixed UUIDs + idempotent upsert after migrations — rejected: data in SQL
  migrations (a rename needs a new migration; the current list is never in one readable file);
  upsert at API startup (the API would write reference data on every boot and race with several
  instances).
- Never delete in the seeder; fail on a missing id — rejected: sync incl. delete (members would
  lose their gym; D24 excludes removal).
- No pagination — rejected: cursor pagination (no value for a curated list of three; cap instead).

## Risks

- Placeholder names reach a stakeholder build → no hosted build before M5 (D25); B-14/M5
  checklist includes "real gym names in `gyms.json`" (story assumption 1).
- ICU collation name differs in the image → ticket verifies, fallback documented.

## Ticket cut

| Ticket | Title | Area | Depends on | Covers |
|---|---|---|---|---|
| GB-012 | `gyms` table, `gyms.json` with placeholders, validated idempotent seeder (`db:seed`, wired into compose, prod `migrate`, onboarding doc, test setup), `GET /v1/gyms` | backend | GB-006 | AC-1–8 |

No frontend ticket: the list is rendered by `gym-membership` (GB-022).
