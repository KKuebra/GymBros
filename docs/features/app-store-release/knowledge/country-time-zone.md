# Country time zone: post day, "today" and `timeZone`

> Knowledge entry for everything that needs a member's calendar day, e.g. GB-043.
> Decision: ADR `docs/shared/decisions/2026-12-28-gym-country-and-time-zone.md`.

## Question
How do I get a user's time zone or "today", whose zone counts, and what is still fixed to Berlin?

## Answer
**Where to get it:**
- Zone of a user: `GymMembershipService.getTimeZone(userId)`. The fallback to Germany (Wellpass user
  or no membership) exists only in `gym-membership/domain/time-zone.ts`; do not repeat it.
- Day inside training posts: `PostAccess.communityDayOf(userId, instant?)` returns
  `{ day, timeZone }`.

**Whose zone counts:**
- `post_day` is stored in the **author's** zone at creation and never recalculated.
- "Today" (day lock, feed filter, image access) and `timeZone` in responses use the **viewer's**
  current zone. In own posts, `day` can therefore come from a different zone than `timeZone` after a
  move to a gym in another country.

**Pitfalls:**
- Resolve the day **once per request** and pass it on (`requirePostedOn(userId, day)`). Reading the
  clock twice can mix two days in one response at midnight.
- When creating a post, use the same instant for `createdAt` and the day.
- A move to a gym in another country can lock the feed again on the same real day
  (`403 POST_REQUIRED_TO_SEE_FEED`). This is accepted (spec A2), not a bug.
- `time-zone-source.spec.ts` fails if a non-test file in `modules/training-posts` contains
  `Europe/Berlin` or `Asia/Bangkok`, **even in a comment**.
- The feed is locked until the viewer has posted, so an empty feed cannot be produced over HTTP. Test
  it at unit level (`feed.service.spec.ts`).

**Still Berlin:**
- 18+ check (`account/domain/sign-up-rules.ts`): on purpose, see the ADR.
- App display of post times (`apps/mobile/src/features/training-posts/model/post-time.ts`): until
  GB-043, which should use `timeZone` from the response. Thai users see German times until then.

**Outdated docs:** the route for creating a post is `POST /v1/training-posts`; the GB-031 spec names
`POST /v1/me/posts`. `docs/shared/prototype/api.md` still defines a day as Europe/Berlin.

## Where it applies
- `apps/api/src/modules/gym-membership/`, `apps/api/src/modules/training-posts/`
- `packages/shared/src/contracts/training-posts.ts`, `COUNTRY_TIME_ZONES` in
  `packages/shared/src/constants/gym-catalog.ts`

## Source
- GB-031 spec, plan, review note 2 and test report
- Testing with a moved clock:
  [integration-tests-with-clock.md](../../../shared/knowledge/integration-tests-with-clock.md)

_Last confirmed: 2027-01-01 in GB-031_
