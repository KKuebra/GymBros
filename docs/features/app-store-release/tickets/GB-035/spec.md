---
ticket_id: GB-035
feature: app-store-release
type: feature
area: backend
touched_services: [api, shared]
depends_on: [GB-051]
status: approved
---

# GB-035 — `safety` module + migration (blocks, hides, reports tables); blocks API (block, unblock, list); exclusions in visibility, matches and messages; `userId` on match partner and feed author

> Sources: `design.md` §3.1, §3.3, §4.3, §4.5 (migration `…_safety`), §6.2 (blocks endpoints, changed
> response shapes), §10; ADR `decisions/2026-12-28-report-storage-hiding-retention.md`; story AC-18 to
> AC-21 (API parts). Code: `modules/visibility`, `modules/match-chat`, `modules/swipe`.

## Context

Apple requires blocking. A block hides two people from each other everywhere and ends their chat.
All hiding (blocks, the reporter's personal hides, the global auto-hide) is read through one new
low-level module, `safety`, so that deck, requests, chats, feed and media inherit it from the existing
visibility service. This ticket creates all safety tables (one migration) and the blocking feature;
the reports API that fills the report and hide tables is GB-036.

## Scope

- Module `apps/api/src/modules/safety/` with tables `blocks`, `personal_hides`, `auto_hides`, `reports`, `report_messages` (migration `safety`, design §4.3, with all CHECKs, indexes and FKs).
- `ExclusionsService.forViewer(viewerId)` returning `{userIds, postIds, messageIds}`; write primitives for blocks.
- Module `blocks`: `PUT`/`DELETE`/`GET /v1/me/blocks…`.
- `visibility` subtracts `exclusions.userIds`; `match-chat` hides matches with excluded partners.
- `match-chat` and `swipe` export `endBetween(a, b)` and `forgetDecisionsBetween(a, b)`.
- Additive fields: `userId` on `MatchListItem.partner`, `MatchDetail.partner` and `FeedPost.author` (+ types in `packages/shared`).
- Docs: `docs/architecture.md` (§2, §4, §6, §8 as far as this ticket changes them: new module, hiding rules, blocking) and the rule on user ids in `docs/shared/prototype/api.md` ("ids of people the viewer may currently see are returned where an action needs them").

## Out of scope

- Reports endpoint, personal and auto-hide creation, `Message.hidden`, post and message exclusions in feed and chat (GB-036); moderation (GB-037).
- App screens and menus (GB-049, GB-050).
- Notifying the blocked person; a block list for the blocked person; blocking across a deleted account (rows cascade).

## Assumptions

- **A1** `userIds` of `forViewer(v)` contains: people `v` blocked; people who blocked `v`; people `v` hid personally (`personal_hides` type `user`); people with an `auto_hides` row of type `user`. It never contains `v` itself, and an auto-hidden person still sees themselves and their own data.
- **A2** `postIds` contains personally hidden posts and auto-hidden posts, except posts authored by `v`. `messageIds` contains the viewer's personally hidden messages. (Both are consumed by GB-036; here only the service result is tested.)
- **A3** `PUT /v1/me/blocks/{userId}` for a user who exists but has not finished onboarding is allowed (block needs only an existing user). `displayName` in the list is `""` if that user has no profile.
- **A4** `@UserRateLimit` comes from GB-051.

## Requirements

### Schema

- **FR-1** The migration creates the five tables exactly as in `design.md` §4.3: `blocks (blocker_id, blocked_id, created_at, PK (blocker_id, blocked_id), both FK users ON DELETE CASCADE, CHECK blocker_id <> blocked_id, index (blocked_id))`; `personal_hides` (PK `(viewer_id, subject_type, subject_id)`, FK `viewer_id` cascade, `CHECK subject_type IN ('user','post','message')`); `auto_hides` (`UNIQUE (subject_type, subject_id)`, `CHECK subject_type IN ('user','post')`); `reports` (all columns, CHECKs and indexes of §4.3, `reporter_id` and `reported_user_id` FK `ON DELETE SET NULL`); `report_messages` (PK `(report_id, position)`, FK `report_id` cascade, CHECKs). Ids `uuid` with `DEFAULT uuidv7()`; timestamps `timestamptz`.

### Blocks API

- **FR-2** `PUT /v1/me/blocks/{userId}` (bearer): `userId` not a UUID → `400 VALIDATION_ERROR` `userId` `INVALID_FORMAT`; equal to the caller → `400` `userId` `CANNOT_BLOCK_SELF`; no such user → `404 NOT_FOUND`; success → `204` without body. Idempotent: blocking again answers `204`, creates no second row and keeps `created_at`. Rate limit 30 per hour per user (`429 RATE_LIMITED`, `Retry-After`).
- **FR-3** In one transaction the block row is inserted, the match between the two users (with its messages) is deleted, and the swipe decisions in both directions between them are deleted. If one step fails, none is applied. A block when there is no match or no decision succeeds.
- **FR-4** `DELETE /v1/me/blocks/{userId}` → `204`, also when no block exists; `INVALID_FORMAT` for a non-UUID. It deletes only the caller's own row (the other person's block of the caller stays). It does not restore the chat or decisions.
- **FR-5** `GET /v1/me/blocks?limit=&cursor=`: `limit` 1 to 100, default 50 (`limit` `OUT_OF_RANGE` otherwise); `cursor` opaque, malformed → `400` `cursor` `INVALID_VALUE`. Response `200 {items: [{userId, displayName, blockedAt}], nextCursor: string | null}`, newest `blockedAt` first, ties by `userId`. Only the caller's own blocks; never who blocked the caller.
- **FR-6** All three endpoints require authentication (`401 UNAUTHENTICATED`).

### Exclusions

- **FR-7** `visibility.listVisibleUserIds` and `canSeeProfile` subtract `exclusions.userIds`; deck, requests (received likes), sent requests, community feed authors, post images, profile photos and every other path that uses them inherit this without further change.
- **FR-8** `match-chat`: the match list skips matches whose partner is in `exclusions.userIds`; match detail, messages list, send message and read marker for such a match answer `404 NOT_FOUND` (same body as an unknown match). The unread summary (`matchesWithUnread`) counts only matches that the list shows.
- **FR-9** `swipe`: a swipe or request toward a user in `exclusions.userIds` answers as for a user who is not visible (existing behaviour for out-of-scope targets).
- **FR-10** An excluded person's own view of themselves is unchanged (A1).
- **FR-11** `MatchListItem.partner`, `MatchDetail.partner` and `FeedPost.author` additionally contain `userId` (UUID of that person). No other field changes. Deck cards already carry the id.
- **FR-12** Unblocking restores visibility in both directions only if no other reason (the other person's block of the caller, a personal hide, an auto-hide) applies.
- **FR-13** Logging: block events are not logged with ids of both people together; at most `block_created` with no user ids. No display names, no message text. No new package or environment variable.

## Acceptance criteria

### Schema

- **AC-1** (FR-1) Given the migrated database, Then the five tables exist; inserts violating each CHECK of §4.3 fail (`blocker_id = blocked_id`; `subject_type = 'chat'` in `personal_hides`; `subject_type = 'message'` in `auto_hides`; `type = 'thread'`; `reason = 'x'`; a 301-character `comment`; `status = 'open'` with a `decision`; `status = 'closed'` without; `position = 11` in `report_messages`; an `author_role = 'other'`); unique violations fail for `(reporter_id, client_report_id)` and `auto_hides (subject_type, subject_id)`.
- **AC-2** (FR-1, story AC-26 prerequisite) Given a report with `reporter_id` A and `reported_user_id` B and a report message, When user A is deleted, Then the report stays with `reporter_id` NULL; when B is deleted the report stays with `reported_user_id` NULL; when the report row is deleted its `report_messages` are deleted; deleting a user deletes their `blocks` rows (as blocker and as blocked) and `personal_hides` rows.
- **AC-3** (FR-1) Given the migration, Then it is forward-only, creates no data and runs on a database with existing data without changing it.

### Blocks API

- **AC-4** (story AC-18, FR-2, FR-3) Given users A and B who are training partners (match with 2 messages) and swiped each other, When A calls `PUT /v1/me/blocks/B`, Then `204`; `blocks` has one row (A, B); the match, its members and messages are gone; both swipe decisions are gone.
- **AC-5** (story AC-18, FR-7) Given the block of AC-4 and a third user C in the same gym, Then B is absent from A's deck, A's requests (received and sent), A's matches and A's community feed; A is absent from B's deck, requests, matches and feed; `GET` of B's post image by A answers `404` and of A's post image by B `404`; C still sees both.
- **AC-6** (story AC-18) Given the block, Then B receives no notification, and no B-facing endpoint shows a changed field other than the disappearance of A (B's `GET /v1/me/blocks` is empty).
- **AC-7** (story AC-21, FR-2) Given A blocks B twice, Then both answer `204`, one row exists, `created_at` is that of the first call.
- **AC-8** (FR-2) Given `userId` `abc`, A's own id, and a random unknown UUID, Then `400 INVALID_FORMAT`, `400 CANNOT_BLOCK_SELF`, `404 NOT_FOUND`; no row is created.
- **AC-9** (story AC-19, FR-4) Given A blocked B, When A calls `DELETE /v1/me/blocks/B`, Then `204`; the row is gone; B appears again in A's deck (as a fresh candidate: no earlier decision, no match, not in requests) and A in B's deck; the old chat is not restored; calling `DELETE` again answers `204`; `DELETE` for a user never blocked answers `204`.
- **AC-10** (story AC-19, FR-12) Given A and B blocked each other and A unblocks B, Then both stay hidden from each other; after B also unblocks A they appear again.
- **AC-11** (story AC-19, AC-20, FR-5) Given A blocked 3 people at different times, When `GET /v1/me/blocks`, Then `items` has 3 entries newest first with `userId`, `displayName`, `blockedAt` (ISO 8601) and `nextCursor: null`; with `limit=2` the first page has 2 items and a `nextCursor`, the second page has the third and `nextCursor: null`; no item and page overlap or skip.
- **AC-12** (story AC-20) Given no blocks, Then `200 {"items":[],"nextCursor":null}`.
- **AC-13** (FR-5) Given `limit=0`, `limit=101`, `limit=abc` and `cursor=%%%`, Then `400` with `limit` `OUT_OF_RANGE` (three times) and `cursor` `INVALID_VALUE`; `limit=100` works.
- **AC-14** (security, FR-5) Given B blocked A (not A blocked B), Then A's `GET /v1/me/blocks` does not contain B.
- **AC-15** (A3) Given a user without a profile blocked by A, Then the list entry has `displayName: ""` and no error.
- **AC-16** (security, FR-6) Given no token, an expired token and a malformed token, Then each of the three endpoints answers `401 UNAUTHENTICATED`; the route-enumeration test lists the routes as protected; a user can neither create nor delete a block row of another user (only own rows are touched).
- **AC-17** (FR-2) Given 30 `PUT` requests for different users within an hour and a 31st, Then `429` with `Retry-After`; another user is unaffected; after the clock advances one hour the call works.
- **AC-18** (reliability, FR-3) Given a database error injected while deleting the match, Then the response is `500 INTERNAL_ERROR` without detail, no block row exists, and the match and decisions are unchanged.
- **AC-19** (story AC-21) Given A reported B earlier (a `personal_hides` row inserted by SQL) and then blocks B, and the reverse order, Then both calls succeed without error and B stays hidden.

### Exclusions

- **AC-20** (A1, FR-7) Given rows inserted by SQL: A personally hid user B (`personal_hides` type `user`); an `auto_hides` row for user D; B and D otherwise visible to A and to C, Then `forViewer(A).userIds` contains B and D; for C it contains D but not B; for D it contains neither D nor B; `visibility.listVisibleUserIds(A)` and the deck of A contain neither B nor D, C's deck contains B but not D, and D still sees C and themselves as before.
- **AC-21** (A2) Given a personal hide of post P1 and of message M1 by A, an `auto_hides` row for post P2 (authored by D) and an `auto_hides` row for post P3 (authored by A), Then `forViewer(A).postIds` contains P1 and P2 and not P3; `forViewer(D).postIds` contains neither P2 (own post) nor P1; `forViewer(C).postIds` contains P2 and P3 but not P1; `forViewer(A).messageIds` contains M1; `forViewer(C).messageIds` is empty.
- **AC-22** (FR-8) Given an existing match of A and B and a personal hide `user` row A→B inserted by SQL, Then A's match list does not contain it, A's match detail, messages list, send message and read marker for it answer `404 NOT_FOUND` with the same body as for an unknown match id; B's own match list still shows the match (a personal hide is one-sided).
- **AC-29** (FR-8) Given A has unread messages in a match with B and in a match with C, and B becomes excluded for A (SQL personal hide), Then A's unread summary counts only the match with C.
- **AC-23** (FR-9) Given A blocked B, When A sends a swipe toward B (or B toward A), Then the answer equals that for a user outside the visibility scope (existing error) and no decision row is written.
- **AC-24** (FR-11) Given a match and a feed post of visible people, Then the matches list and match detail contain `partner.userId`, the feed contains `author.userId`, both equal to the person's id; no other new field and no email appears.
- **AC-25** (regression, story AC-50) Given the existing visibility, swipe, match-chat and training-posts tests, When they run, Then they pass unchanged (apart from the added `userId` fields).
- **AC-26** (FR-13, privacy) Given a logger spy for AC-4 to AC-19, Then no log line contains a user id pair, display name, email or message text.
- **AC-27** (docs) Given the change, Then `docs/architecture.md` describes the `safety` module, the 2-reporter rule, blocking and operator moderation in place of admin screens and a 3-reporter threshold (sections §2, §4, §6, §8 as touched), and `docs/shared/prototype/api.md` carries the new id rule.
- **AC-28** (quality) Given `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, Then all exit 0; the lint import-boundary rules accept `safety` depending only on `database`.

## Edge cases

| Case | Expected |
|---|---|
| Block someone while a request to them is pending | Decisions of both directions are deleted (AC-4) |
| Both people block each other at the same time | Two rows; matches deleted once; no `500`; no deadlock (AC-7 style parallel test) |
| Block a user who is auto-hidden | Allowed; `204` |
| Blocked user deletes the account | Rows cascade; the list no longer contains them |
| Blocker deletes the account | Rows cascade (AC-2) |
| Wellpass user blocks a gym member | Same rules; no country special case |
| Block during an unsent message | The send answers `404` afterwards (AC-22 style) |
| Very many blocks | Pagination (AC-11) |
| Offline, double tap | `PUT`/`DELETE` are idempotent (AC-7, AC-9) |
| Unblock then block again | New row, new `created_at`; match and decisions deleted again |

## Quality requirements

- **Security:** every endpoint authenticated; own rows only (AC-16); `404` for hidden matches leaks nothing (AC-22); no user ids of blockers returned (AC-14); the existence check on `PUT` reveals only random-UUID existence (accepted, design §10).
- **Privacy:** blocks are personal data, kept until unblock or account deletion (cascade, AC-2); never logged (AC-26).
- **Performance:** `forViewer` runs a fixed small number of indexed queries per request; deck p95 stays within 20 % of the pre-change value on the validation database (measured once, in the test report).
- **Reliability:** block, match deletion and decision deletion are atomic (AC-18).

## Test notes

- Unit: cursor encode/decode, `ExclusionsService` merge logic (A1, A2).
- Integration (supertest, real PostgreSQL, injected clock): AC-1 to AC-24, AC-26; rows for hides inserted by SQL until GB-036 exists.
- Command check: AC-25, AC-28.
