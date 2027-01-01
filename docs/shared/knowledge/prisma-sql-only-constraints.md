# Prisma schema and SQL-only constraints (CHECKs, partial and expression indexes)

> Knowledge entry. Found in GB-027 (`gyms` catalog migration). Project rule: CHECKs and partial
> indexes are hand-written in the SQL of a `--create-only` migration.

## Question
Which database objects of the API exist only in migration SQL, and what must a developer watch
for when Prisma generates the next migration?

## Answer
- **CHECK constraints** are invisible to Prisma. `migrate dev` / `migrate diff` neither create nor
  drop them. Renaming a column keeps its CHECKs; drop and re-add them by name if the rule changes
  (GB-027 dropped `gyms_name_check` and `gyms_location_label_check`).
- **A CHECK passes when it evaluates to NULL.** `decision IN (…)` therefore allows `NULL`. If a
  column must be set in some state, say so with `IS NOT NULL` (GB-035
  `reports_status_decision_check`).
- **Partial and expression indexes** are not declared in `schema.prisma` here:
  `gyms_created_by_user_id_idx` (`WHERE created_by_user_id IS NOT NULL`),
  `gyms_pending_dedupe_key` (`lower(name)`, `lower(city)`, `WHERE status = 'pending'`) and, since
  GB-035, `reports_open_created_at_idx` (`WHERE status = 'open'`).
  Prisma treats indexes it does not know as drift, so a generated migration may contain
  `DROP INDEX "gyms_created_by_user_id_idx"` / `DROP INDEX "gyms_pending_dedupe_key"`.
  **Always create migrations with `--create-only`, read the SQL and delete such lines.**
  Not yet verified in GB-027 (the implement phase has no database): whether Prisma 7.10 really
  proposes these drops, and whether it offers native partial-index support. Run
  `npx prisma migrate diff --from-migrations src/database/migrations --to-schema src/database/schema.prisma --script`
  (with a shadow database) once and update this entry.
- **Defaults Prisma can express** stay in both places: `@default(dbgenerated("uuidv7()"))` for
  `gyms.id`, `@default("active")` for `gyms.status`.
- **Backfill without a lasting default:** add the column `NOT NULL DEFAULT '<value>'`, then
  `ALTER COLUMN … DROP DEFAULT` (GB-027 `country_code`, `source`). The Prisma model has no
  `@default`, so the schema and the database agree.
- **FK `NO ACTION` vs `RESTRICT`:** Prisma's `onDelete: NoAction` maps to `ON DELETE NO ACTION`,
  checked at the end of the statement. `gym_memberships.gym_id` uses it so one
  `DELETE FROM users` can cascade to the membership and the user's pending gym.
- **Transactions:** GB-027's migration wraps its statements in `BEGIN; … COMMIT;` so a failure
  leaves nothing behind.

## Where it applies
- `apps/api/src/database/schema.prisma`, `apps/api/src/database/migrations/*/migration.sql`
- Every ticket that runs `npm run db:migrate:dev -w @gymbro/api`

## Source
- GB-027: migration `20261228090000_gym_catalog_country_status`, design §4.1 / §4.5
- GB-035: migration `20270101090000_safety`

_Last confirmed: 2027-01-01 in GB-035 (drop proposal still unverified, see above)_
