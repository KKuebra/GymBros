# Plan: GB-031

> Written by the software-architect in the plan phase, next to `tasks.md`.

## Approach

Replace the one hard-coded zone by a zone resolved per user. Decision and semantics are already
fixed in ADR `docs/shared/decisions/2026-12-28-gym-country-and-time-zone.md` and design §3.5.

**Where the mapping lives** (FR-1): `gym-membership` owns "which country is this member in".

- `gym-membership/domain/time-zone.ts`: pure `timeZoneOf(country: CountryCode | null)` returning
  `COUNTRY_TIME_ZONES[country ?? "DE"]`. This is the only place with the `DE` default.
- `GymMembershipRepository.findCountryCode(userId)`: one `findUnique` on the membership primary key,
  selecting `gym.countryCode`; `null` without a gym or membership.
- `GymMembershipService.getTimeZone(userId)`: narrows the DB string with the existing
  `toCountryCode` (gym-list domain) and calls `timeZoneOf`.

A Wellpass user has `gymId = NULL` (CHECK), so Wellpass and "no membership" need no branch of
their own: both yield `null`, hence Berlin.

**Training posts:**

- `domain/post-day.ts`: `postDayOf(instant, timeZone)`; `POST_DAY_TIME_ZONE` is removed. The
  `Intl.DateTimeFormat` is built per call (two zones, negligible cost, no cache).
- `PostAccess` stays the single place for the day rules. `today()` is replaced by
  `communityDayOf(userId, instant = clock.now())` returning `{ day, timeZone }`;
  `hasPostedOn(userId, day)` and `requirePostedOn(userId, day)` take that day.
  `hasPostedToday(userId)` stays (demo seeder) and resolves the day itself.
- `FeedService.getFeed`: resolve `{ day, timeZone }` **once**, then use it for the lock, the filter
  and the response. This keeps one zone and one day per response; today the clock is read twice
  and a request at midnight can mix two days.
- `TrainingPostsService.create`: `now` → author's `{ day }` for the same instant → `createdAt = now`,
  `post_day = day`.
- `TrainingPostsService.listOwn`: adds the caller's current `timeZone` (A3).
- `PostAccess.canView`: own post → `true` without a query; otherwise resolve the viewer's day and
  compare, as before.

**Contract** (`packages/shared`): `FeedResponse` and `OwnPostsResponse` get
`readonly timeZone: string`. Additive; no app code or app test builds these types, so the app still
type-checks.

No schema change, migration, endpoint or variable (FR-6).

## Reused
- `COUNTRY_TIME_ZONES`, `CountryCode` (GB-027, `packages/shared/src/constants/gym-catalog.ts`)
- `toCountryCode` (`gym-list/domain/gym-mapper.ts`)
- `Clock` injection and the `MutableClock` pattern of `test/training-posts.integration-spec.ts`
- Existing visibility scope (D39 + the Wellpass-DE CHECK): AC-8 needs a test, no code

## Changes
- `apps/api/src/modules/gym-membership/domain/time-zone.ts` — new: country → zone
- `apps/api/src/modules/gym-membership/gym-membership.repository.ts` — `findCountryCode`
- `apps/api/src/modules/gym-membership/gym-membership.service.ts` — `getTimeZone`
- `apps/api/src/modules/training-posts/domain/post-day.ts` — zone parameter
- `apps/api/src/modules/training-posts/post-access.ts` — per-user community day
- `apps/api/src/modules/training-posts/feed.service.ts` — one day per request, `timeZone`
- `apps/api/src/modules/training-posts/training-posts.service.ts` — author day, `timeZone`
- `apps/api/src/modules/training-posts/training-posts.module.ts` — import `GymMembershipModule`
- `packages/shared/src/contracts/training-posts.ts` — `timeZone`; comment of `day`
- `apps/api/src/database/schema.prisma`, `apps/api/src/database/seed/demo-post-seeder.ts` — comments
  that say "Europe/Berlin" (comment only, no migration)
- Tests: see below

## Test strategy
- Unit: `timeZoneOf` (DE, TH, `null`); `getTimeZone`; `postDayOf` (AC-1 to AC-3, DST nights of
  2027-03-28 and 2027-10-31 at 00:30 and 03:30 local); `PostAccess` (viewer's zone decides);
  source guard (AC-11) over `modules/training-posts` without `__tests__`, which rejects both
  `Europe/Berlin` and `Asia/Bangkok`. The 18+ code lives in `modules/account` and is not scanned.
- Integration: new `apps/api/test/training-posts-time-zone.integration-spec.ts` (AC-1, AC-4 to
  AC-8, AC-10) with its own German, Thai and Wellpass people and an injected clock.
- Regression (AC-9): `test/training-posts.integration-spec.ts` stays **unchanged** and green.
- AC-6, "no membership": such a user cannot post (`requireComplete`), so no request reaches that
  case. It is covered by the `timeZoneOf` / `getTimeZone` unit tests.
- AC-12: `lint`, `test`, `test:integration`. Also run `npm run lint -w @gymbro/mobile` once,
  because the shared types change and `mobile` is not in `touched_services`.

## Decisions
- None new; ADR 2026-12-28 gym-country-and-time-zone applies. Module edge
  `training-posts` → `gym-membership` (exported service) fits the existing layering, so
  `docs/architecture.md` does not change.

## Implement notes
- New file `training-posts/community-days.ts` (`CommunityDays`), not in "Changes": `PostAccess`
  would need four constructor parameters (lint `max-params` is 3). `CommunityDays` holds the clock
  and the zone lookup; `PostAccess` keeps the planned methods and delegates to it.
- `training-posts.repository.ts`: comment of `PostRow.day` only ("Berlin day" was no longer true).
- Merge fallout on the base branch, fixed here because it blocks validation (files not in
  "Changes"):
  - GB-027 and GB-032 both exported `SUPPORTED_LOCALES` / `AppLocale`. The copy in
    `packages/shared/src/contracts/account.ts` is gone; `constants/gym-catalog.ts` is the one
    source (design §6.1).
  - `constants.spec.ts` still expected the terms version from before GB-033; now `"2027-01"`.
  - `test/terms-acceptance.integration-spec.ts` created its gym with the `locationLabel` column
    GB-027 removed; it now sets `city`, `countryCode` and `source`.
  - `auth/__tests__/auth.service.spec.ts` still imported `UserCredentials` without using it; the
    import is gone (lint).
- Feed p95 not measured: the implement phase has no database or container.

## Risks / open questions
- **Test clock and sessions:** token and session expiry follow the injected `Clock`. A test that
  signs in at one instant and jumps months ahead gets `401`. Sign in with the clock near the
  scenario instant, or sign in again after a large jump.
- **Shared integration database:** a Wellpass viewer also sees Wellpass users and Wellpass-gym
  members left by other suites. Assert "contains / does not contain", never the exact feed, and
  delete the created users and gyms afterwards.
- **Query count:** `findCountryCode` is one Prisma call on primary keys; Prisma may send a second
  primary-key select for the gym relation. Accepted as "one indexed lookup". `canView` for another
  person's image adds the same lookup.
- **Feed p95 (quality requirement):** measured once with a temporary, uncommitted script (50 feed
  requests, same data, base commit and branch) in the validation container; numbers go to
  `evidence.md`. If the phase cannot run it, that is a note, not a blocker.
- **Decision on A2:** a gym change to another country can show `hasPostedToday = false` on the same
  real day; the user then gets the normal `403 POST_REQUIRED_TO_SEE_FEED`. No special handling.
- The app still formats post times in `Europe/Berlin` until GB-043; Thai users see German times
  until then.
