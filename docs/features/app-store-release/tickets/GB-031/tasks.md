# Tasks: GB-031

Ordered, each independently testable. Every task ships with its tests. Paths under
`apps/api/src/modules/` are shortened to the module name. See [plan.md](plan.md).

## T1 — Resolve a user's time zone
- **Files**: `gym-membership/domain/time-zone.ts` (new, `timeZoneOf`),
  `gym-membership/gym-membership.repository.ts` (`findCountryCode`),
  `gym-membership/gym-membership.service.ts` (`getTimeZone`)
- **Tests**: `gym-membership/__tests__/time-zone.spec.ts` proving FR-1: DE, TH, `null`
  (Wellpass or no membership → Berlin), and that the service narrows the stored code (AC-6)
- **Depends on**: none

## T2 — Post day and "today" in the user's zone
- **Files**: `training-posts/domain/post-day.ts` (`postDayOf(instant, timeZone)`),
  `training-posts/post-access.ts` (`communityDayOf`, `hasPostedOn`, `requirePostedOn`),
  `training-posts/training-posts.service.ts` (`create` uses the author's day for the same instant
  as `createdAt`), `training-posts/feed.service.ts` (resolve day once per request),
  `training-posts/training-posts.module.ts` (import `GymMembershipModule`)
- **Tests**:
  - `training-posts/__tests__/post-day.spec.ts`: keep the existing instants with `Europe/Berlin`
    (AC-9); add AC-1 to AC-3 and both DST nights of 2027 at 00:30 and 03:30 local
  - `training-posts/__tests__/post-access.spec.ts`: add the membership stub; at one instant a
    Thai and a German viewer get different days for the lock and `canView` (FR-3)
  - `training-posts/__tests__/time-zone-source.spec.ts` (new): no `.ts` file of the module outside
    `__tests__` contains `Europe/Berlin` or `Asia/Bangkok` (AC-11)
- **Depends on**: T1

## T3 — `timeZone` in feed and own-posts responses
- **Files**: `packages/shared/src/contracts/training-posts.ts`, `training-posts/feed.service.ts`,
  `training-posts/training-posts.service.ts` (`listOwn`)
- **Tests**: `apps/api/test/training-posts-time-zone.integration-spec.ts` (new): AC-7 for a Thai,
  a German and a Wellpass user, on both endpoints, including an empty own-posts list and a feed
  of the Wellpass user
- **Depends on**: T2
- **Note**: the feed is locked until the viewer posted, so its smallest possible content is the
  viewer's own post. "Empty feed" (AC-7) can only be shown with a unit test of `FeedService` with
  no rows (`training-posts/__tests__/feed.service.spec.ts`).

## T4 — Country scenarios end to end
- **Files**: `apps/api/test/training-posts-time-zone.integration-spec.ts`
- **Tests**:
  - AC-1, AC-2 (`post_day`, `createdAt`, response `day`)
  - AC-4 (Thai lock, unlock, disappears at 2027-01-16T17:00Z, feed and image)
  - AC-5 (German viewer at 22:59Z `200` and 23:00Z `404` on the image, feed alike)
  - AC-6 (Wellpass post at 2027-01-15T23:30Z → `2027-01-16`)
  - AC-8 (Thai and Wellpass feeds never mix, same post day)
  - AC-10 (German post, change to a Thai gym via `PUT /v1/me/gym-membership`, feed answers
    `403 POST_REQUIRED_TO_SEE_FEED`)
  - AC-9: `apps/api/test/training-posts.integration-spec.ts` runs unchanged
- **Depends on**: T3
- **Note**: sign in near the scenario instant; sessions expire by the injected clock (plan, risks).

## T5 — Comments and final checks
- **Files**: `apps/api/src/database/schema.prisma` (comment on `postDay`: day in the author's
  zone), `apps/api/src/database/seed/demo-post-seeder.ts` (comment)
- **Tests**: `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api` (AC-12);
  `npm run lint -w @gymbro/mobile` once for the shared type change; measure the feed p95 before
  and after and record it in `evidence.md` (temporary script, not committed)
- **Depends on**: T4
