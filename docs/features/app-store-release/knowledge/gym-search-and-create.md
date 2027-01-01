# Gym search and create: what follow-up tickets need to know

> Knowledge entry for GB-030, GB-038, GB-046, GB-047 and GB-052. Contract:
> `docs/shared/prototype/api.md`. Table and mapper: [gym-catalog-schema.md](gym-catalog-schema.md).

## Question
How do `POST /v1/gym-searches` and `POST /v1/gyms` behave where the contract table alone is easy to
misread?

## Answer
- **Rejected creates count towards the 5 per 24 hours** (GB-047): field errors, duplicates and
  `409 PENDING_GYM_LIMIT` included. The app must validate before sending, with the same rules: trim,
  then count code points (`[...value].length`, not `value.length`), limits from `packages/shared`.
  Whether field errors should count (wording of FR-14) is open for Kübra at the merge of GB-029.
- **`200` and `201` are both success** (GB-047). `200` means the caller already has this gym pending,
  so a retry after a timeout is safe. Creating never changes the membership: send the returned id
  with `PUT /v1/me/gym-membership`.
- **Dedupe looks only at the caller's own pending gyms.** An active gym with the same name does not
  stop a create, and two users can create the same gym. Merging is GB-030.
- **An unknown body field is reported under its own name**
  (`{field: "limit", code: "UNKNOWN_FIELD"}`), not under `query`.
- **Search misses by design:** umlauts are not folded ("munchen" does not find "München") and
  Unicode is not normalised. Case is ignored, also for umlauts.
- **Names can look blank** (GB-030): invisible format characters such as U+200B are neither trimmed
  nor control characters (category Cc), so a name made only of them passes. Found by reading the
  code, not tested. Such rows can show up in the pending list.
- **A hidden gym cannot be joined, not even again by its own member** (GB-038): `PUT` answers
  `UNKNOWN_GYM`. Create the demo memberships in the database. `GET` still shows the gym.
- **No search index on purpose** (design §4.1). With 10,000 rows the test limits hold (p95 below
  300 ms, local Docker, one client); this was not measured on the production server.
- **A `500` here logs only `gym_query_failed name=… code=…`**, without the database message. Why:
  [user-text-in-database-errors.md](../../../shared/knowledge/user-text-in-database-errors.md).

## Where it applies
- `apps/api/src/modules/gym-list/`, `apps/api/src/modules/gym-membership/gym-membership.service.ts`
- App screens of GB-046 and GB-047, operator CLIs of GB-030 and GB-038

## Source
- GB-029 spec, plan (risks), review notes 1 and 2, test report notes 1 to 4

_Last confirmed: 2027-01-01 in GB-029_
