# Integration tests for SQL constraints and data migrations

> Knowledge entry. Pattern introduced in GB-027
> (`gym-catalog-constraints.integration-spec.ts`, `gym-catalog-migration.integration-spec.ts`).

## Question
How do we test CHECKs, partial unique indexes, FK behaviour and "existing data survives the
migration" against the real PostgreSQL, without a new package?

## Answer
**Use the `pg` driver directly** (`import { Client } from "pg"`). It is a hoisted dependency of
`@prisma/adapter-pg`, so no new package. Prisma wraps database errors; `pg` gives the exact
`error.code` (SQLSTATE) and `error.constraint` (constraint name), and runs multi-statement SQL
files in one `query` call.

| SQLSTATE | Meaning |
|---|---|
| `23514` | CHECK violation |
| `23502` | NOT NULL violation |
| `23505` | unique violation (also partial unique indexes) |
| `23503` | foreign-key violation |

Assert both `code` and `constraint`, so a test cannot pass because a *different* rule fired.

**Constraint tests** (migrated schema from `DATABASE_URL`):
- Tag every row with a run-unique prefix (`GB027 <uuid8>`) and delete own rows in `afterAll`;
  the DB is shared with other specs.
- To test "omitted column → default / NOT NULL", build the INSERT from only the fields given
  (`undefined` leaves the column out).
- `ON DELETE NO ACTION` is checked at the **end of the statement**, `RESTRICT` immediately. One
  `DELETE FROM users …` can therefore cascade to rows that reference each other only with
  `NO ACTION`; with `RESTRICT` the same statement fails.

**Data-migration tests** (old state → new migration):
- Create a scratch database on the `DATABASE_URL` server (`CREATE DATABASE gb027_migration_<uuid8>`),
  replace the path in the URL, apply every `migrations/*/migration.sql` whose folder name sorts
  before the new one, insert the old state with raw SQL, snapshot it, apply the new file, compare.
  Drop the scratch database in `afterAll`.
- Needs the `CREATEDB` privilege: the `.agentic` and local compose users are superusers; a
  restricted role makes the spec fail visibly. A scratch **schema** with `search_path` is not an
  alternative: migrations reference tables unqualified, but Prisma's own tables are not.
- To run Nest services against the scratch DB, set `process.env.DATABASE_URL` before building the
  testing module and restore it in `afterAll` (integration tests run `--runInBand`).
- The scratch users have no usable password, so check the read path through the service
  (`GymMembershipService.get`), and the HTTP shape in a separate supertest spec.

**Suites that assert exact result sets** (search, lists; GB-029):
- The shared test database holds rows of other suites and seeders. Use
  `createScratchDatabase(label)` from `apps/api/test/support/scratch-database.ts`: an own, fully
  migrated database. Pass it in with `overrideProvider(PrismaService).useValue(database.prisma)`;
  `DATABASE_URL` stays untouched.
- Give `beforeAll` the exported `SCRATCH_DATABASE_TIMEOUT_MS`; creating and migrating takes longer
  than Jest's default timeout. In `afterAll` call `app.close()` first, then `database.drop()`.
- For bulk rows use `INSERT … SELECT … FROM generate_series(…)`, then `ANALYZE <table>`, so the
  planner has current statistics. Raw inserts must set `updated_at`: Prisma's `@updatedAt` is
  filled by the client, not by a column default.

**TypeScript pitfall:** `client.query<Row>()` requires `Row` to satisfy pg's `QueryResultRow`
(index signature). Declare row shapes as a `type` alias, not an `interface`; an interface fails
type-checking.

## Where it applies
- `apps/api/test/*.integration-spec.ts` for any ticket with a hand-written migration
  (CHECKs, partial indexes, backfills, FK changes) or with exact list results
- See also [prisma-sql-only-constraints.md](prisma-sql-only-constraints.md)

## Source
- GB-027 `plan.md` (test strategy, implement notes), the two specs named above
- PostgreSQL error codes: https://www.postgresql.org/docs/current/errcodes-appendix.html
- GB-029 `plan.md` (test strategy), `test/gym-search.integration-spec.ts`

_Last confirmed: 2027-01-01 in GB-029 (integration run in Docker, see its test report)_
