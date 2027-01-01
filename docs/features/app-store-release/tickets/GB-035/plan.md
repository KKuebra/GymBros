# Plan: GB-035

> Written by the software-architect in the plan phase, next to `tasks.md`.

## Approach

Three pieces, following design §3.1:

1. **`safety`** (new, depends only on `database`): owns the five tables. Exports
   `ExclusionsService` (read) and `BlockRecordsService` (block rows).
2. **Read side:** only two places filter. `VisibilityService.listVisibleUserIds` subtracts
   `userIds` (deck, likes, received likes, swipes, feed, post images and profile photos inherit
   it), and `match-chat` filters in SQL.
3. **`blocks`** (new): controller and service. One transaction
   ([ADR](../../../../shared/decisions/2027-01-01-cross-module-transactions.md)):

```
TransactionRunner.run(tx):
  records.add(blocker, blocked, clock.now(), tx)   // ON CONFLICT DO NOTHING; FK error -> 404
  matches.endBetween(blocker, blocked, tx)         // pair advisory lock, delete match
  swipes.forgetDecisionsBetween(blocker, blocked, tx)
```

The block row comes first, so the injected match-delete error (AC-18) proves the rollback.

### Schema (migration `<timestamp>_safety`)

Create with `--create-only`; hand-write CHECKs and the partial index; wrap in `BEGIN; … COMMIT;`.
Columns, keys and FKs exactly as design §4.3. No data statements. Timestamps `timestamptz`,
`created_at DEFAULT now()`, `updated_at` NOT NULL (`@updatedAt`). Name every constraint
(`<table>_<column>_check`) so tests can assert the name.

- `reports.status`, `type`, `reason` have no default.
- `reports` status CHECK, tighter than the design text so AC-1 holds in every case:
  `(status='open' AND decision IS NULL AND decided_at IS NULL) OR (status='closed' AND decision IS NOT NULL AND decided_at IS NOT NULL)`.
- `reports_open_created_at_idx (created_at) WHERE status = 'open'` is SQL only. Check later
  generated migrations for a `DROP INDEX` of it (knowledge `prisma-sql-only-constraints.md`).

### Exclusions

`forViewer(viewerId)` returns `{userIds, postIds, messageIds}` as `ReadonlySet<string>`, from
three indexed queries:

- users: `UNION` of blocks (both directions), `personal_hides` type `user`, `auto_hides` type
  `user`; the service removes the viewer.
- posts: `personal_hides` and `auto_hides` type `post`, minus ids in
  `training_posts WHERE author_id = viewer`. This is a read-only join in the `safety` repository;
  there is no module dependency on `training-posts`.
- messages: `personal_hides` type `message`.

### Match-chat

- `queryPage` gets `excludedUserIds` and filters `p.user_id <> ALL(...)` in SQL, so pages stay
  full and `findSummary` (detail) answers 404 by itself.
- `countMatchesWithUnread` joins the partner member and applies the same filter.
- `requirePartnerId` throws `NotFoundError` for an excluded partner (messages, send, read
  marker). Its name stays, so `message.service.spec.ts` passes unchanged.
- `end` (unmatch) calls `repository.findPartnerId` directly and behaves as before.
- `endBetween(a, b, tx?)` → `repository.deleteBetween`, which takes the same pair advisory lock as
  `createOrGet`, in `tx` or in its own transaction.

### Blocks API

- `PUT` / `DELETE /v1/me/blocks/:userId`, 204. Params DTO `@IsUUID` with `INVALID_FORMAT` (not
  `ParseUUIDPipe`, which gives no field error). The service lower-cases the id before the
  `CANNOT_BLOCK_SELF` comparison and the pair lock.
- `@UserRateLimit(30, 3600)` on `PUT` only.
- `GET /v1/me/blocks`: DTO `limit` 1..100, default 50 (`OUT_OF_RANGE`), `cursor` string up to 200
  (`INVALID_VALUE`). Keyset `(created_at DESC, blocked_id ASC)`, fetch `limit + 1`.
- `createdAt` is written from `Clock` (millisecond precision, so the cursor cannot skip rows).
- Display names through a new `ProfileService.getDisplayNames(ids)`; missing → `""`.
- No new log line (FR-13: "at most").

### Response fields

`userId` from `row.partnerId` (list, detail) and `row.authorId` (feed). `MatchCreated` stays
unchanged. The mobile app only consumes these types and builds no fixtures of them.

## Reused

- `VisibilityService` as the single visibility rule; no change in deck, likes, feed or media code.
- `MatchService.endBetween` (exists), the pair advisory lock in `MatchRepository`.
- `match-chat/domain/cursor.ts` for the blocks cursor (imported, not copied).
- `@UserRateLimit` (GB-051), `Clock`, `ValidationFailedError`, `NotFoundError`.
- Scratch-database migration test pattern (knowledge `database-constraint-and-migration-tests.md`).
- `P2003`/`P2002` handling inside the repository (pattern of `prisma-unique-insert-race.md`).

## Changes

### api
- `src/database/schema.prisma`, `src/database/migrations/<ts>_safety/migration.sql` — five tables, `User` back-relations.
- `src/database/transaction.ts` (new), `database.module.ts` — `TransactionRunner`, type `Transaction`.
- `src/modules/safety/` (new) — `safety.module.ts`, `exclusions.service.ts`, `exclusions.repository.ts`, `block-records.service.ts`, `blocks.repository.ts`, `__tests__/`.
- `src/modules/blocks/` (new) — `blocks.module.ts`, `blocks.controller.ts`, `blocks.service.ts`, `dto/blocks.dto.ts`.
- `src/app.module.ts` — import `BlocksModule`.
- `src/modules/visibility/visibility.{module,service}.ts` — subtract `userIds`.
- `src/modules/match-chat/match-chat.module.ts`, `match.service.ts`, `match.repository.ts` — exclusions, `endBetween(tx)`, `partner.userId`.
- `src/modules/swipe/swipe.service.ts`, `swipe.repository.ts` — `forgetDecisionsBetween(a, b, tx?)`.
- `src/modules/profile/profile.service.ts` — `getDisplayNames`.
- `src/modules/training-posts/feed.service.ts` — `author.userId`.
- `test/safety-constraints.integration-spec.ts`, `test/safety-migration.integration-spec.ts`, `test/blocks.integration-spec.ts`, `test/exclusions.integration-spec.ts`, `test/route-protection.integration-spec.ts` (new).

### shared
- `src/contracts/blocks.ts` (new: `BlockedPerson`, `BlockListResponse`), `src/index.ts`.
- `src/contracts/match-chat.ts`, `training-posts.ts` — `userId`.

### docs
- `docs/architecture.md` — updated in the plan phase (§2, §3, §4, §6, §8, §9 risk row).
- `docs/shared/prototype/api.md` — id rule, blocks endpoints, `userId` in the shapes, changelog.

## Test strategy

- **Unit:** `ExclusionsService` merge (deduplication, viewer removed) with a mocked repository;
  `BlocksService` (self, lower-case, page and cursor mapping). Cursor encode/decode is covered by
  the existing `cursor.spec.ts`.
- **Integration** (real PostgreSQL, injected `Clock`): constraints and cascades (AC-1, AC-2),
  migration on existing data (AC-3), blocks API (AC-4 to AC-19, AC-23, AC-26), exclusions with
  SQL-inserted hides (AC-20 to AC-22, AC-24, AC-29). Every AC id appears in a test name.
- **AC-16 route enumeration:** no such test exists yet. The new spec builds the Swagger document
  of `AppModule`, calls every operation without a token and expects 401, except an explicit list of
  public routes; it also asserts that the three block operations are in the enumeration.
- **AC-18:** `jest.spyOn(app.get(MatchRepository), "deleteBetween")` rejects once.
- **AC-26:** collecting logger as in `user-rate-limit.integration-spec.ts`.
- **Deck p95** (quality requirement): in `exclusions.integration-spec.ts`, 100 deck calls with the
  real `ExclusionsService` and 100 with it stubbed to empty sets (the pre-change behaviour). Log
  both p95 values; assert `with <= max(without * 1.2, without + 10 ms)`. The tester copies the
  values into the test report.
- **Regression (AC-25, AC-28):** `lint`, `test`, `test:integration` for api and shared.

## Decisions

- [shared: transactions across API modules](../../../../shared/decisions/2027-01-01-cross-module-transactions.md)

## Risks / open questions

- **Unmatch of a hidden match:** FR-8 lists four operations; `DELETE /v1/matches/{id}` is left
  unchanged. Only a member who already knows the id can call it.
- **Replayed swipe:** an identical replay for a target hidden by a personal or auto-hide still
  answers as before (FR-9 "existing behaviour"). After a block no decision exists, so it is 404.
- **Race block vs. swipe:** a swipe that passed the visibility check just before the block commits
  can leave a decision, or in a mutual like a match, between the pair. Exclusions hide both; it
  could reappear after unblocking. Accepted: tiny window, closing it needs a block check inside the
  match transaction.
- **Race block vs. send:** a message in flight while the match is deleted hits the FK and answers
  500, as with unmatch today. Requests sent after the block answer 404.
- **Status CHECK** deviates from the design text (stricter), see Schema.
- **Performance assertion** can be noisy in Docker; the 10 ms floor limits flakiness.
- `architecture.md` already describes the reports and moderation rules (AC-27) that GB-036 and
  GB-037 implement; they are marked as such.
