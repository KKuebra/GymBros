---
ticket_id: GB-036
feature: app-store-release
type: feature
area: backend
touched_services: [api, shared]
depends_on: [GB-035]
status: approved
---

# GB-036 — Reports API: four subject types, authorisation, evidence snapshot, personal hide, auto-hide at 2 reporters, idempotency, rate limit; hidden posts/messages in feed and chat

> Sources: `design.md` §3.3 (rules, authorisation, hide, evidence, idempotency), §4.3, §6.2, §10;
> ADR `decisions/2026-12-28-report-storage-hiding-retention.md`; story AC-7, AC-8, AC-10 to AC-14,
> AC-21 (API parts). Tables and `ExclusionsService` come from GB-035.

## Context

Members report a person, a training post, a chat message or a whole chat (Apple 1.2). A report
hides the subject for the reporter at once and for everyone once two different people reported the
same person or post, until Kübra decides (GB-037). Chat and message reports carry the text as
evidence that only the operator can read. This ticket stores and hides; mail, decisions and
retention are GB-037.

## Scope

- `POST /v1/reports` and `ReportsService` in a new `reports` module; shared types `ReportRequest`, `ReportResponse`, `Message.hidden`, `MatchListItem.lastMessage.hidden`.
- Subject authorisation, evidence snapshot, personal hide, auto-hide, idempotency, rate limit.
- Use of `exclusions.postIds` and `exclusions.messageIds` in the community feed, post image delivery and the chat (placeholder message).
- A post-commit hook that GB-037 fills (no mail here).

## Out of scope

- Mail to Kübra, operator CLI, decisions, retention, `dismiss`/`remove-*` effects (GB-037).
- Any endpoint that returns reports, evidence or reporters; notifying the reported person.
- Block creation from the report flow (the app calls the blocks API, GB-049/GB-050).
- Word filters, automatic content checks.

## Assumptions

- **A1** Authorisation of the subject is evaluated as if the reporter's own personal hides did not exist (the reporter saw the subject before hiding it); blocks and auto-hides still apply. So a second report of an already hidden subject is accepted and creates a second report row (story edge case "reporting twice, no error"); it counts once for auto-hide.
- **A2** "Distinct reporters" counts non-null `reporter_id` values among **open** reports. For a person the count covers reports of type `user` and `chat` with that `reported_user_id`; for a post the reports of type `post` with that `subject_id`. Reports of type `message` never count (one possible reporter).
- **A3** Evidence: `position` 1 is the oldest and 10 the newest kept message. `author_role` is `reporter` for the reporter's own messages and `reported` for the partner's.
- **A4** `@UserRateLimit` comes from GB-051 and reaches this ticket through GB-035 (no own `depends_on` entry).
- **A5** `MatchListItem.lastMessage` gets the additive field `hidden: boolean` in `packages/shared`: `true` with `bodyPreview: ""` when the last message is hidden for the viewer, else `false` (design §19 B5). This closes a leak of the hidden text in the match list.

## Requirements

### Request and response

- **FR-1** `POST /v1/reports` (bearer), body `{clientReportId, type, targetId, reason, comment?}`; unknown fields → `UNKNOWN_FIELD`. Field rules (`400 VALIDATION_ERROR`, all invalid fields reported together):
  - `clientReportId`: missing → `REQUIRED`; not a UUID → `INVALID_FORMAT`.
  - `type`: missing → `REQUIRED`; not in `user|post|message|chat` → `INVALID_VALUE`.
  - `targetId`: missing → `REQUIRED`; not a UUID → `INVALID_FORMAT`.
  - `reason`: missing → `REQUIRED`; not in `harassment|sexual|spam_fake|underage|other` → `INVALID_VALUE`.
  - `comment`: optional; not a string → `INVALID_VALUE`; trimmed; blank counts as absent; longer than 300 characters (code points, after trimming) → `TOO_LONG`. Line breaks are allowed.
- **FR-2** Success: `201 {reportId}` for a new report; `200 {reportId}` for an idempotent replay (FR-12).
- **FR-3** Rate limit: 20 requests per hour per user, replays included (`429 RATE_LIMITED`, `Retry-After`).
- **FR-4** Authentication required (`401`). No route returns, lists or changes reports (`GET /v1/reports`, `GET /v1/reports/{id}`, `PUT`, `DELETE` answer `404`).

### Subjects and authorisation (A1)

- **FR-5** `user`: the reporter can see the person by the visibility rules or shares a match with them; reporting oneself → `400` `targetId` `CANNOT_REPORT_OWN`; otherwise `404 NOT_FOUND`.
- **FR-6** `post`: the reporter may view the post (`PostAccess.canView`, including the day lock); own post → `400 CANNOT_REPORT_OWN`; otherwise `404`.
- **FR-7** `message`: the message belongs to one of the reporter's matches, else `404`; sent by the reporter → `400 CANNOT_REPORT_OWN`.
- **FR-8** `chat`: the reporter is a member of the match, else `404`. The report is against the partner (`reported_user_id` = partner).
- **FR-9** Every `404` has the same body as for an unknown id; nothing reveals whether the subject exists.

### Effects

- **FR-10** In one transaction: insert the report (`status = open`, `reported_user_id` as above, `subject_id` = userId / postId / messageId / matchId, `comment`), the evidence, and the reporter's personal hide, then evaluate the auto-hide. Personal hide by type: `user` and `chat` hide the person (`subject_type = 'user'`, the partner's id); `post` the post; `message` the message. If any step fails, nothing is stored.
- **FR-11** Auto-hide: after the insert, if the distinct reporters (A2) for the subject are 2 or more, an `auto_hides` row for the person (`user`) or the post is inserted (`ON CONFLICT DO NOTHING`). One reporter reporting repeatedly never reaches 2.
- **FR-12** Idempotency: a request with an existing `(reporter, clientReportId)` and the same `type`, `targetId`, `reason` and trimmed `comment` (absent equals blank) answers `200` with the stored `reportId` and changes nothing (no second report, evidence or notification), even if the subject is no longer accessible. The same `clientReportId` with any different value → `409` with `code: "IDEMPOTENCY_CONFLICT"`. Two parallel identical requests create one report (one `201`, one `200`).
- **FR-13** Evidence: for `chat`, the last 10 messages of the match (fewer if fewer exist, none for an empty chat) as `report_messages` rows (A3); for `message`, that message only, `position` 1, role `reported`. Bodies are copied as stored. For `user` and `post` there is no evidence.
- **FR-14** Hiding for others: an auto-hidden person is hidden from everyone except themselves (deck, requests, chats, feed, media, profile photos); an auto-hidden post from everyone except its author (feed, post image). The existing visibility and `match-chat` rules from GB-035 apply to `userIds`; this ticket wires `postIds` into the feed and post image delivery, and `messageIds` into the chat.
- **FR-15** Hidden message: in the messages list a message in `exclusions.messageIds` comes back with `hidden: true` and `body: ""` (author, id and time unchanged); all others have `hidden: false`. `Message.hidden` is added to the shared type. In the match list, `lastMessage.hidden` is `true` and `bodyPreview` is `""` when the last message is hidden for the viewer, else `lastMessage.hidden` is `false` (`MatchListItem` in `packages/shared`, A5). A hidden message's text is not sent in any other field.
- **FR-16** After the commit of a new report (`201`) an application-internal notification hook runs with the report id; a failure of the hook does not change the response and is logged without content. A replay (`200`) does not run it. GB-037 attaches the mail to this hook.
- **FR-17** Nothing about the report reaches the reported person: no field, no timing-dependent difference beyond the subject being hidden for them after an auto-hide.
- **FR-18** Logging: at most the event `report_created` with the report id. Never the comment, evidence, message text, subject ids together with reporter ids, emails or display names. No new package or environment variable.

## Acceptance criteria

### Validation, auth, limits

- **AC-1** (story AC-8, FR-1) Given a body with each field missing in turn, Then `400` with `REQUIRED` for that field; given `clientReportId` `abc`, `targetId` `abc`, `type` `thread`, `reason` `rude`, `comment` `5`, a 301-character comment, and an extra field `reporterId`, Then `INVALID_FORMAT`, `INVALID_FORMAT`, `INVALID_VALUE`, `INVALID_VALUE`, `INVALID_VALUE`, `TOO_LONG`, `UNKNOWN_FIELD` respectively; nothing is stored.
- **AC-2** (story AC-8, FR-1) Given a 300-character comment, a comment of spaces only, a comment with line breaks, and a comment with 300 characters after trimming but 303 with spaces, Then each is accepted; the spaces-only comment is stored as `NULL`; the others are stored trimmed.
- **AC-3** (security, FR-4) Given no token, an expired token and a malformed token, Then `401 UNAUTHENTICATED`; the route-enumeration test lists the route as protected; `GET /v1/reports`, `GET /v1/reports/{id}`, `PUT` and `DELETE` on it answer `404`.
- **AC-4** (FR-3) Given 20 valid reports within an hour by user A (different subjects) and a 21st, Then `429` with `Retry-After`; user B is unaffected; after the clock advances an hour A can report again.

### Subjects and authorisation

- **AC-5** (story AC-7, FR-5) Given A sees B in the deck, When A reports `{type:"user", targetId:B}` with reason `harassment`, Then `201 {reportId}`; the report row has `reporter_id` A, `reported_user_id` B, `subject_id` B, `status open`, no decision; no evidence rows.
- **AC-6** (FR-5) Given A reports a user in another gym (not visible and no match), a user in a Thai gym when A is German, an unknown UUID and A's own id, Then `404`, `404`, `404`, `400 CANNOT_REPORT_OWN`; nothing is stored; the `404` bodies are equal to each other.
- **AC-7** (story AC-7, FR-6) Given a post of B in A's feed (A has posted today), When A reports `{type:"post", targetId:P}`, Then `201`; given A has not posted today (day lock), a post of another day, a post of a user outside A's visibility scope, A's own post, Then `404`, `404`, `404`, `400 CANNOT_REPORT_OWN`.
- **AC-8** (story AC-7, FR-7) Given a message M from partner B in A's match, When A reports it, Then `201`, `reported_user_id` B, `subject_id` M, evidence = that message (position 1, role `reported`, body and time as stored); given A's own message, Then `400 CANNOT_REPORT_OWN`; given a message of a match A is not in, and an unknown id, Then `404`.
- **AC-9** (story AC-7, FR-8) Given a match of A and B with 3 messages, When A reports `{type:"chat", targetId:matchId}`, Then `201`, `reported_user_id` B, `subject_id` = match id; given a match without A, Then `404`.

### Hiding for the reporter

- **AC-10** (story AC-10, FR-10) Given the report of AC-5, Then `personal_hides` has (A, `user`, B); B is gone from A's deck, requests, matches and feed and B's post image answers `404` for A; B and a third user C still see each other and A is still visible to B.
- **AC-11** (story AC-10, FR-10) Given the report of AC-7 (post), Then P is absent from A's feed and its image answers `404` for A; B's other posts and C's view of P are unchanged; B still sees P in B's own post list.
- **AC-12** (story AC-10, FR-10, FR-15) Given the report of AC-8 (message M), Then A's messages list still contains M with `hidden: true`, `body: ""` and the same id, author and `createdAt`; all other messages of the chat are unchanged with `hidden: false`; A can still send messages; B's view of the chat is unchanged with M visible and `hidden: false`; no response contains the text of M for A (the whole JSON is searched).
- **AC-13** (story AC-10, A5) Given M was the last message of the chat, Then A's match list shows `lastMessage.hidden: true`, `bodyPreview` `""` and still the message's time and author; B's list shows `hidden: false` and the preview. For a match whose last message is not hidden, `lastMessage.hidden` is `false`.
- **AC-14** (story AC-10, FR-10) Given the report of AC-9 (chat), Then the chat is gone from A's match list, its detail, messages, send and read-marker answer `404`, B is hidden for A everywhere (as in AC-10).
- **AC-15** (story AC-21, A1) Given A already reported B once (B hidden for A) and A now reports B again with a new `clientReportId` (also via `chat` with the same match), Then `201`, two report rows, one personal hide row, no auto-hide, no error.

### Auto-hide

- **AC-16** (story AC-12, FR-11) Given A and C (both seeing B) each report B, Then after A's report there is no `auto_hides` row and B is still visible to everyone else; after C's report `auto_hides` has one row (`user`, B); B is gone from the deck, requests, matches, feed and media of user D who never reported; B still sees themselves, own profile, own posts and own chats' existence as before.
- **AC-17** (story AC-12, A2) Given A reports B five times (new `clientReportId` each time, also by `chat`), Then 5 report rows, one distinct reporter, no auto-hide.
- **AC-18** (story AC-12, A2) Given A reports B by `user` and C reports B by `chat`, Then the auto-hide is written; given instead A and C each report a message of B (type `message`, two different chats), Then no auto-hide is written (message reports do not count).
- **AC-19** (story AC-12, FR-11) Given two different users report the same post, Then an `auto_hides` row (`post`, P) exists; P is gone from every feed and image delivery except its author's own views (own post list, own image).
- **AC-20** (story AC-12) Given user A reported B and then A deletes the account (`reporter_id` NULL) and C reports B, Then no new auto-hide is written (the deleted reporter no longer counts); an auto-hide written earlier stays.
- **AC-21** (FR-11, A2) Given an existing `auto_hides` row for B, When a third user reports B, Then no error and still one row.

### Evidence

- **AC-22** (story AC-13, FR-13) Given a chat with 25 messages from both people, When A reports the chat, Then `report_messages` has 10 rows, `position` 1 to 10 oldest to newest, being messages 16 to 25, with `author_role` `reporter` for A's messages and `reported` for B's, body and `sent_at` as stored.
- **AC-23** (story AC-13, FR-13) Given a chat with 4 messages and a chat with none, Then 4 rows and 0 rows; both reports succeed.
- **AC-24** (story AC-13) Given the evidence of AC-22 and then the chat deleted (unmatch or block) and B's account deleted, Then the evidence rows are unchanged and `reported_user_id` is NULL after the deletion.
- **AC-25** (story AC-13, privacy, FR-18) Given the reports of AC-8, AC-9 and AC-22 and a comment "geheimkommentar4711", Then no API response (the report response, match list, messages, feed, deck, `GET /v1/me*`) of any involved user and no log line contains the evidence text or the comment; the evidence is only in the database.

### Idempotency

- **AC-26** (story AC-14, FR-12) Given the request of AC-5 sent twice with the same `clientReportId` and body, Then `201` then `200`, the same `reportId`, one report row, one personal hide row, and the hook (FR-16) ran once.
- **AC-27** (story AC-14, FR-12) Given the same `clientReportId` with a different `reason`, a different `targetId`, a different `type`, a different `comment`, Then each answers `409 IDEMPOTENCY_CONFLICT` and the stored report is unchanged; a comment that differs only by surrounding spaces, or absent versus blank, is a replay (`200`).
- **AC-28** (FR-12) Given the first request succeeded and the subject became inaccessible (A blocked B), Then the replay with the same `clientReportId` answers `200` with the same `reportId`.
- **AC-29** (FR-12) Given two parallel identical requests, Then one `201`, one `200`, one report row; no `500`.
- **AC-30** (FR-12) Given two users sending the same `clientReportId` for different subjects, Then both succeed (the key is per reporter).

### Reported person and hook

- **AC-31** (story AC-11, FR-17) Given a report of B by A, Then B's responses for match list, deck, feed, `GET /v1/me`, own profile and blocks list are identical to those before the report (only A-specific hiding differs for A); `GET /v1/me/blocks` of B is unchanged.
- **AC-32** (FR-16) Given the hook throws, Then the response is still `201`, the report exists, and one log event without content exists.
- **AC-33** (reliability, FR-10) Given a database error injected after the evidence insert, Then `500 INTERNAL_ERROR` without detail, no report, evidence or hide row exists, and a retry with the same `clientReportId` succeeds with `201`.

### Regression and quality

- **AC-34** (FR-15) Given the existing match-chat tests, Then they pass with `hidden: false` on each message; the contract types `Message` and `MatchListItem.lastMessage` in `packages/shared` have `hidden: boolean`.
- **AC-35** (quality) Given `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, Then all exit 0; lint import boundaries accept the `reports` module dependencies of design §3.1.

## Edge cases

| Case | Expected |
|---|---|
| Report with the offline retry of the app | Same `clientReportId` → replay (AC-26) |
| Both people report each other | Two reports, each hides the other for its reporter; auto-hide only at 2 distinct reporters per subject |
| Reported person deletes the account | Open reports stay, `reported_user_id` NULL (GB-035 AC-2); retention in GB-037 |
| Reporter deletes the account | `reporter_id` NULL; personal hides cascade; the report stays (GB-037 AC) |
| Subject deleted between display and send | `404` |
| Chat with only the reporter's messages | Evidence rows all `reporter`; report accepted |
| Very long chat messages (1000 code points) | Stored as is (CHECK 1000); evidence insert never fails for existing messages |
| Message text with emoji or Thai script | Stored unchanged |
| Reporting a person who is also blocked by the reporter | Blocked people are not visible: `404` unless a match exists, which the block deleted |
| Report flood | 20 per hour per user (AC-4) |

## Quality requirements

- **Security:** authenticated; the subject is authorised on the concrete resource in the service layer (AC-6 to AC-9); uniform `404`; per-user limit (AC-4); no data returned about reports (AC-3, AC-25).
- **Privacy (GDPR):** reports, comments and evidence are personal data; they are stored only in `reports` and `report_messages`, never logged, returned or mailed (AC-25); retention and deletion in GB-037; anonymisation on account deletion by FK (`SET NULL`).
- **Reliability:** all effects in one transaction (AC-33); idempotent (AC-26 to AC-30).
- **Performance:** `POST /v1/reports` of a chat with 10 evidence rows: p95 below 300 ms on the validation database; feed and chat reads with exclusions stay within 20 % of the earlier p95 (measured once, noted in the test report).

## Test notes

- Unit: report input validation, distinct-reporter counting (A2), evidence selection.
- Integration (supertest, real PostgreSQL, injected clock, logger spy, fault injection): AC-1 to AC-33. Responses are searched as JSON text for evidence and comment strings (AC-12, AC-25).
- Command check: AC-34, AC-35.
