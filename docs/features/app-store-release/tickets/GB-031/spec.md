---
ticket_id: GB-031
feature: app-store-release
type: feature
area: backend
touched_services: [api, shared]
depends_on: [GB-027]
status: approved
---

# GB-031 — Training-post day and feed "today" in the country time zone; `timeZone` in feed and own-posts responses

> Sources: `design.md` §3.5, §6.2 (changed response shapes); ADR
> `docs/shared/decisions/2026-12-28-gym-country-and-time-zone.md`; story AC-51 (API), AC-50;
> code `training-posts/domain/post-day.ts`, `post-access.ts`, `training-posts.service.ts`.

## Context

The post day (the unit of the "post first, then see today's community" lock) is the calendar day in
`Europe/Berlin` today. Thailand is 5 to 6 hours ahead, so a Thai post at 02:00 local time would land
on the previous day. The day must follow the country of the author's gym; "today" for the lock and
the feed follows the viewer's country. The 18+ check stays on `Europe/Berlin` (unchanged).

## Scope

- A way to resolve a user's time zone: gym country → zone from `COUNTRY_TIME_ZONES` (GB-027); Wellpass user → `DE` → `Europe/Berlin`; user without membership → `Europe/Berlin`.
- `postDayOf(instant, timeZone)`; creating a post stores the day of the author's zone; day lock, feed and image access use the viewer's zone for "today".
- `FeedResponse` and `OwnPostsResponse` get `timeZone: string` (IANA); type change in `packages/shared`.

## Out of scope

- App formatting of times (GB-043); a time-zone column on gyms; zones other than the two constants.
- Migrating stored `post_day` values (existing posts keep their day).
- The 18+ check (`sign-up-rules.ts`) and any other use of `Europe/Berlin` outside training posts.

## Assumptions

- **A1** A viewer and every author the viewer can see share one country (ADR; Wellpass users are DE and Wellpass gyms are DE by CHECK, GB-027). The feed therefore uses one `timeZone` per response.
- **A2** A user who changes gym to another country mid-day uses the new zone from the next request. The day lock may then count differently for that moment; accepted (rare, no data loss).
- **A3** The `timeZone` in a response is the **viewer's** zone; for the author's own posts it is the author's current zone.

## Requirements

- **FR-1** Zone resolution: member of a gym → `COUNTRY_TIME_ZONES[gym.country_code]`; Wellpass user → `Europe/Berlin`; no membership → `Europe/Berlin`. The mapping lives in one place; no other code hard-codes `Europe/Berlin` or `Asia/Bangkok` for training posts.
- **FR-2** On `POST /v1/me/posts`, `post_day` = the calendar day of the creation instant in the **author's** zone; `createdAt` stays the UTC instant.
- **FR-3** "Today" for the day lock (`hasPostedToday`, post-required checks, `canView`, feed filter) = the calendar day of `Clock.now()` in the **viewer's** zone.
- **FR-4** `GET` feed response and the own-posts response contain `timeZone` (IANA name string).
- **FR-5** Existing behaviour is otherwise unchanged: visibility scope, day lock semantics, error codes, response fields.
- **FR-6** No new endpoint, table or environment variable.

## Acceptance criteria

- **AC-1** (story AC-51) Given a member of a Thai gym and the clock at 2027-01-15T18:30:00Z (01:30 on 16 January in Bangkok, 19:30 on 15 January in Berlin), When the member creates a post, Then `post_day = 2027-01-16`, `createdAt = 2027-01-15T18:30:00.000Z`, and the response `day` is `2027-01-16`.
- **AC-2** (story AC-51) Given a member of a German gym and the same instant, Then `post_day = 2027-01-15`.
- **AC-3** (FR-2, DST) Given a German member and the clock at 2027-07-01T22:30:00Z, Then `post_day = 2027-07-02` (Berlin summer time, UTC+2); given 2027-12-31T22:30:00Z (UTC+1), Then `post_day = 2027-12-31`; a Thai member at 2027-07-01T16:59:00Z gets `2027-07-01`, at 17:00:00Z `2027-07-02`.
- **AC-4** (story AC-51, FR-3) Given Thai members T and U of one gym, T posted at 2027-01-15T18:30Z (`post_day` 2027-01-16) and U has not posted, When U requests the feed at 2027-01-15T19:00Z, Then T's post is not shown (day lock); after U posts at that time (`post_day` 2027-01-16), U sees T's post. When the clock then moves to 2027-01-16T17:00Z (Bangkok 17 January), Then T's post is no longer shown.
- **AC-5** (FR-3) Given a German viewer, a German author with a post of day 2027-01-15, the clock at 2027-01-15T22:59Z (23:59 Berlin) and at 2027-01-15T23:00Z (00:00 on 16 January), Then at the first instant the post is visible (after the viewer posted today) and at the second it is not (the day changed); the image endpoint answers `200` and `404` accordingly.
- **AC-6** (FR-1) Given a Wellpass user (no gym), When posting at 2027-01-15T23:30Z, Then `post_day = 2027-01-16` (Berlin); given a user with no membership who is allowed to post by the existing rules, Then the Berlin zone is used.
- **AC-7** (FR-4, story AC-51) Given a Thai member, Then the feed response and the own-posts response contain `timeZone: "Asia/Bangkok"`; for a German member and a Wellpass user `timeZone: "Europe/Berlin"`; an empty feed also contains `timeZone`.
- **AC-8** (story AC-49, A1) Given a Thai gym, a German non-Wellpass gym and a Wellpass user, Then the Thai members' feed never contains posts of German users and the Wellpass user's feed never contains posts of Thai users (also with posts of the same day and authors that otherwise would match).
- **AC-9** (story AC-50) Given existing posts with `post_day` values and German members, When the new code runs, Then the day, feed content and day lock for them are identical to the behaviour before the change (regression test with the old fixtures).
- **AC-10** (A2) Given a user who posted in a German gym on Berlin day D and then changes to a Thai gym, When the clock is on Bangkok day D+1 and Berlin day D, Then the request answers by Bangkok rules (`hasPostedToday` false) and no error occurs.
- **AC-11** (FR-1) Given the repository, Then the string `Europe/Berlin` appears in training-post code only through `COUNTRY_TIME_ZONES` (a grep-based unit test over `modules/training-posts` fails otherwise); the 18+ code is excluded from this check.
- **AC-12** (quality) Given `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, Then all exit 0.

## Edge cases

| Case | Expected |
|---|---|
| Post exactly at local midnight | Day of the instant in the author's zone (AC-3 boundaries) |
| DST change night (Berlin 2027-03-28, 2027-10-31) | The day is the calendar day in `Europe/Berlin`; no day is skipped or doubled (test at 00:30 and 03:30 local) |
| Two posts in one author's day | Existing day-lock rules unchanged |
| Clock skew between server and phone | Server clock only; the app does not send a day |
| Unknown country code in the database | Cannot occur (CHECK); no fallback needed |

Not applicable: validation, rate limits, pagination.

## Quality requirements

- **Reliability:** the day derives from one zone function; no mixed zones inside one response (A1).
- **Compatibility:** `timeZone` is additive; old app builds ignore it.
- **Performance:** resolving the zone adds at most one indexed query per request; feed p95 on the validation database stays within 20 % of the value before the change (measured once, noted in the test report).
- **Privacy:** no personal data added.

## Test notes

- Unit: `postDayOf(instant, zone)` with the instants of AC-1 to AC-3, DST edges, and the guard of AC-11.
- Integration (supertest, real PostgreSQL, injected `Clock`): AC-1, AC-4 to AC-10.
- Command check: AC-12.
