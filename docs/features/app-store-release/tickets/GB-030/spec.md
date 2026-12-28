---
ticket_id: GB-030
feature: app-store-release
type: feature
area: backend
touched_services: [api]
depends_on: [GB-029]
status: approved
---

# GB-030 — Gym operator CLI: pending list, approve, reject with optional merge, Wellpass flag, ODbL CSV export; `infra/scripts/ops.sh` wrapper

> Sources: `design.md` §3.3 (operator path table), §5.4, §5.5 (approve, reject), §10;
> ADR `docs/shared/decisions/2026-12-28-moderation-email-and-ops-scripts.md`; story AC-44
> (visibility rule), AC-45, AC-40 (export). Pattern: `apps/api/src/database/ops/delete-user.ts`.

## Context

Kübra is the only gym approver. There is no admin app and no HTTP endpoint for this. She works from
her Mac through `infra/scripts/ops.sh`, which runs a thin CLI in the API container over `ssh netcup`.
The rules live in an exported service of the `gym-list` module so that they are tested without the
shell.

## Scope

- Exported `GymAdminService` in `gym-list` (pending, approve, reject, merge, wellpass, export).
- CLI `apps/api/src/database/ops/gyms.ts` (+ args parser, npm script `ops:gyms`): parse args, boot a Nest application context, call one service method, print a summary, exit.
- `infra/scripts/ops.sh`: generic wrapper for the areas `gyms`, `reports`, `review-demo` (the last two are filled by GB-037 and GB-038).

## Out of scope

- Reports, moderation and review-demo commands (GB-037, GB-038); the `photo` temp-file handling of the wrapper (GB-037).
- Any HTTP endpoint, mail or notification to the gym creator; undoing an approval or a rejection.
- Editing a gym's name or city; changing the `hidden` status; Wellpass outside Germany.
- Deploying or installing the script (Kübra runs it from the repo).

## Assumptions

- **A1** `approve` and `wellpass` run directly (design table has no `--confirm`); `reject` deletes data and is a dry run without `--confirm`, like `ops:delete-user` (ADR: destructive commands need `--confirm`).
- **A2** The container name and path follow the ADR: `docker exec gymbro-api-1 node dist/database/ops/<area>.js <args>` over `ssh netcup`.

## Requirements

### Commands (CLI `gyms`)

| Command | Behaviour |
|---|---|
| `gyms pending` | Lists pending gyms, oldest first |
| `gyms approve <gymId>` | Pending gym becomes active, creator link cleared |
| `gyms reject <gymId> [--merge-into <gymId>] [--confirm]` | Dry run without `--confirm`; with it: deletes the gym |
| `gyms wellpass <gymId> on|off` | Sets `is_wellpass` |
| `gyms export-csv` | Prints active gyms as CSV to stdout |

- **FR-1** `pending` prints one row per pending gym with: id, name, city, country, age in hours, number of members, and the ids of active gyms with the same name (case-insensitive) in the same country (possible duplicates). Oldest first, then id. Without pending gyms it prints `No pending gyms.` and exits 0. It never prints the creator's id, email or name.
- **FR-2** `approve`: sets `status = 'active'` and `created_by_user_id = NULL` in one statement; the gym is then searchable for everyone (GB-029). A gym that is not `pending` (active, hidden) or does not exist → exit 1, message `Gym <id> is not pending.` / `Gym <id> not found.`, nothing changed.
- **FR-3** `reject` without `--confirm` prints what would happen (gym id, name, city, number of memberships that would be removed or moved, target gym) and changes nothing; exit 0.
- **FR-4** `reject --confirm` in one transaction: if the creator's membership points at the gym, it is deleted (without `--merge-into`) or moved to the target gym (`--merge-into <gymId>`); then the gym is deleted. A gym that is not `pending` → exit 1, nothing changed.
- **FR-5** `--merge-into` requires an existing `active` gym; otherwise exit 1 and nothing changed. Merging into the gym itself → exit 1.
- **FR-6** After rejection without merge, the former creator's `GET /v1/me` answers `nextOnboardingStep: "gym"`; after a merge the creator's `GET /v1/me/gym-membership` returns the target gym.
- **FR-7** `wellpass <gymId> on` is allowed only for gyms with `country_code = 'DE'`; for a Thai gym exit 1 with `Wellpass is only possible for gyms in Germany.` and no database error leaks. `off` is allowed for every gym. Output states the new value and the number of members affected. Setting the same value again exits 0 and says `unchanged`.
- **FR-8** `export-csv` prints to stdout a UTF-8 CSV (RFC 4180: fields with comma, quote or newline are quoted, quotes doubled, line ending CRLF) with the header `name,city,country_code,osm_type,osm_id,is_wellpass,source` and one row per gym with `status = 'active'`, ordered by `country_code`, `name`, `id`. NULL becomes an empty field; booleans are `true`/`false`. Nothing else is written to stdout (summary and logs go to stderr). Pending, hidden gyms and `created_by_user_id` are never exported.
- **FR-9** Every command ends with exit code 0 on success and 1 on usage error, unknown command or failed precondition; usage text lists the commands. Unknown or extra flags → exit 1. A gym id that is not a UUID → exit 1 `Invalid gym id.`
- **FR-10** The CLI writes no gym names, user ids or emails through the API logger; results go to stdout/stderr only.
- **FR-11** No new package, endpoint, table or environment variable.

### Wrapper `infra/scripts/ops.sh`

- **FR-12** Usage `infra/scripts/ops.sh <area> <command> [args…]`; `area` must be one of `gyms`, `reports`, `review-demo`, otherwise it prints usage and exits 2 without calling `ssh`.
- **FR-13** It runs `ssh <host> docker exec gymbro-api-1 node dist/database/ops/<area>.js <command> [args…]`; `<host>` is `netcup` unless `OPS_SSH_HOST` is set. Arguments are passed through unchanged, quoted safely (an argument with spaces or `;` stays one argument and is not interpreted by the remote shell). stdout and stderr of the remote process are passed through; the exit code of the remote process is the script's exit code.
- **FR-14** The script is executable (`chmod +x` in git mode), uses `set -euo pipefail`, contains no secret, and `shellcheck`-clean if `shellcheck` is available (not required in CI).
- **FR-15** `infra/README.md` documents the gym commands and the wrapper (a short section with the five commands).

## Acceptance criteria

- **AC-1** (story AC-45, FR-1) Given pending gyms "A" (3 days old), "B" (1 day old, creator is a member), an active gym "A" in the same country, an active gym "A" in another country, When `pending` runs, Then the output lists A before B with ages 72 and 24 (±1), shows `members 0` and `members 1`, lists the active same-country gym as possible duplicate for A and not the other-country one, and contains no email, user id or display name.
- **AC-2** (FR-1) Given no pending gym, Then output `No pending gyms.` and exit 0.
- **AC-3** (story AC-45, FR-2) Given user U's pending gym G, When `approve G` runs, Then G is `active`, `created_by_user_id` is NULL, and another user V finds G by `POST /v1/gym-searches` and may join it with `PUT /v1/me/gym-membership`; U's membership stays.
- **AC-4** (FR-2) Given an active gym, a hidden gym and an unknown id, When `approve` runs for each, Then exit 1 with the stated messages and no row changed; `approve not-a-uuid` exits 1 `Invalid gym id.`
- **AC-5** (FR-3) Given a pending gym with the creator as member, When `reject G` runs without `--confirm`, Then the output names the gym and says one membership would be removed, exit 0, and the gym and membership still exist.
- **AC-6** (story AC-45, FR-4, FR-6) Given the same state, When `reject G --confirm` runs, Then the gym and the creator's membership are gone; the creator's `GET /v1/me` answers `nextOnboardingStep: "gym"`; other users' data is unchanged.
- **AC-7** (FR-4, FR-6) Given a pending gym G (creator U is a member) and an active gym T, When `reject G --merge-into T --confirm` runs, Then G is gone, U's membership points at T, and U's `GET /v1/me/gym-membership` returns T.
- **AC-8** (FR-4) Given a pending gym with no membership, When rejected with `--confirm`, Then the gym is deleted and nothing else changes.
- **AC-9** (FR-5) Given `--merge-into` with a pending gym, a hidden gym, an unknown id and the gym itself, Then each exits 1 and nothing changes; also with `--confirm` absent the precondition is checked and reported.
- **AC-10** (FR-4) Given an active gym, When `reject <id> --confirm` runs, Then exit 1, the gym and its memberships are unchanged.
- **AC-11** (story AC-49, FR-7) Given a German gym, When `wellpass G on` runs, Then `is_wellpass` is true, the output states the number of members, and a second call reports `unchanged`; `wellpass G off` sets false. Given a Thai gym, `on` exits 1 with the stated message and no row changes; `off` exits 0.
- **AC-12** (story AC-40, FR-8) Given active gyms (curated, OSM with a name containing a comma and a double quote, one with NULL city, one Wellpass), a pending gym and a hidden gym, When `export-csv` runs, Then stdout is exactly the header plus one correctly quoted row per active gym in the stated order, CRLF line endings, NULLs empty, booleans `true`/`false`; the pending and hidden gyms and any creator column are absent; a CSV parser reads the same values back.
- **AC-13** (FR-8) Given `export-csv`, Then stdout contains no summary or log line (stdout equals the CSV only) and the exit code is 0.
- **AC-14** (FR-9) Given no command, an unknown command, an unknown flag and a missing argument, Then each exits 1 and prints the usage on stderr.
- **AC-15** (FR-10, privacy) Given a logger spy during all commands above, Then no log line contains a gym name, user id or email.
- **AC-16** (FR-12, FR-13) Given a stub `ssh` first in `PATH` that records its arguments and exits with code 7, When `ops.sh gyms reject <id> --merge-into <id2> --confirm` runs, Then the stub received the host `netcup`, `docker exec gymbro-api-1 node dist/database/ops/gyms.js reject <id> --merge-into <id2> --confirm`, and `ops.sh` exits with 7; with `OPS_SSH_HOST=other` the host is `other`.
- **AC-17** (FR-13) Given an argument `a b;touch x`, Then the stub receives it as one argument that survives remote shell parsing unchanged (the recorded remote command string quotes it) and no file `x` is created by the test.
- **AC-18** (FR-12) Given an unknown area `users`, Then usage and exit 2, and the stub was not called; the same for no arguments.
- **AC-19** (FR-14, FR-15) Given the repository, Then `infra/scripts/ops.sh` is executable and `infra/README.md` mentions `ops.sh gyms pending`, `approve`, `reject`, `wellpass`, `export-csv`.
- **AC-20** (quality) Given `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, Then all exit 0.

## Edge cases

| Case | Expected |
|---|---|
| Creator deleted their account before approval | The pending gym is already gone (cascade, GB-027); `approve` answers `not found` |
| Creator changed to another gym before rejection | No membership points at G; reject deletes only the gym; the creator is not moved |
| Creator is Wellpass now (no membership) | Same as above |
| Approve and reject run at the same time | One transaction wins; the other exits 1 (`not pending` / `not found`); no partial state |
| Reject where the merge target is the creator's current gym | Allowed; membership stays on the target |
| Duplicate pending gyms by two users | Operator rejects one with `--merge-into` the approved one |
| SSH or container down | `ssh` exit code passes through; message from ssh; nothing to retry safely beyond running the command again (commands are idempotent or fail on precondition) |
| Very long gym name | Printed in full; CSV quoting handles it |

Not applicable: pagination (pending list is small; no limit applied), authentication (SSH is the access control, ADR).

## Quality requirements

- **Security:** no HTTP surface; destructive command needs `--confirm` (AC-5); no personal data in output (AC-1) or logs (AC-15); wrapper passes arguments without shell injection (AC-17).
- **Privacy:** creator ids are removed on approval and never exported (AC-3, AC-12). The export contains no user data.
- **Reliability:** reject and merge are one transaction (AC-6, AC-7); the CLI exits non-zero on every failure.
- **Performance:** `export-csv` of 10,000 gyms finishes in under 10 s on the validation database.

## Test notes

- Unit: argument parser (AC-14), CSV formatter (AC-12), wrapper with a stub `ssh` run as a child process from a Jest test (AC-16 to AC-19).
- Integration (real PostgreSQL): `GymAdminService` and the CLI entry through the Nest application context, using supertest for the effects on the API (AC-3, AC-6, AC-7).
- Command check: AC-20.
