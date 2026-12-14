---
ticket_id: GB-018
feature: account
type: feature
area: backend
touched_services: [api]
depends_on: [GB-013, GB-014, GB-016]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-018 — `GET /v1/me` with `nextOnboardingStep`

> Sources: `docs/features/account/story.md` (AC-13 API part, AC-16), `design.md` ("Solution",
> "API contract" `GET /v1/me`, decision "nextOnboardingStep computed from the other features"),
> backlog D19. Uses `GymMembershipService.hasMembership` (GB-013),
> `LevelFormService.hasRatings` (GB-014), `ProfileService.hasProfile` (GB-016) and
> `AuthService.userExists` (GB-009). The front end (GB-007) redirects by this answer.

## Goal

The app can ask who it is signed in as and what to do next. The API answers the user id and the
first unfinished onboarding step in the order gym, levels, profile, or `null` when the user is
complete. The answer is computed from the real data, not from a stored step, so it cannot drift.

## Scope

- `GET /v1/me` in the `account` module; no table, no migration.

## Assumptions

1. **A1** — Order of steps (D19): `gym` (membership), then `levels` (at least one rating), then
   `profile` (name and photo). The first step whose data is missing is returned, whatever order the
   user saved things in.
2. **A2** — A valid token of a user who no longer exists answers `401 UNAUTHENTICATED`;
   guaranteed by the guard (session check, ADR `2026-12-11-access-token-session-check`).
3. **A3** — The response is not cacheable (`Cache-Control: no-store`).
4. **A4** — Email, display name and other data are not part of the response (data minimisation;
   the design contract has two fields).

## Requirements

- **FR-1** — `GET /v1/me` (bearer) → `200 MeResponse {userId, nextOnboardingStep}` where `userId`
  is the `sub` of the token and `nextOnboardingStep` is `"gym"`, `"levels"`, `"profile"` or `null`
  by A1. The body has exactly these two keys.
- **FR-2** — The computation uses only the exported services named above (no repository, no
  table of another module).
- **FR-3** — `AuthService.userExists(userId)` false → `401 UNAUTHENTICATED` (A2).
- **FR-4** — Response header `Cache-Control: no-store`.
- **FR-5** — No rate limit; no log line in normal operation; no new dependency, table or
  environment variable.

## Acceptance criteria

- **AC-1** — (story AC-13) Given a verified user without any onboarding data, When `GET /v1/me`,
  Then `200 {"userId":"<sub>","nextOnboardingStep":"gym"}`.
- **AC-2** — Given a gym membership only, Then `nextOnboardingStep` is `"levels"`; given membership
  and ratings, `"profile"`; given membership, ratings and profile, `null`.
- **AC-3** — (A1) Given data saved out of order: ratings only → `"gym"`; profile only → `"gym"`;
  ratings and profile without membership → `"gym"`; membership and profile without ratings →
  `"levels"`; membership and ratings without profile → `"profile"`.
- **AC-4** — (story AC-13, state change) Given a user at `"levels"`, When the user saves ratings
  (through `PUT /v1/me/level-ratings`) and calls `GET /v1/me` again, Then `"profile"`; when the user
  later replaces the ratings by another valid set, the step stays `null` for a complete user;
  `PUT /v1/me/gym-membership` for a complete user never turns the step back to non-null.
- **AC-5** — Given the response body, Then its keys are exactly `userId` and
  `nextOnboardingStep`; no `email`, `displayName`, `hasWellpass`, timestamp or token; the header
  `Cache-Control` is `no-store`.
- **AC-6** — (story AC-16, auth) Given no token, an expired token and a malformed token, Then
  `401 UNAUTHENTICATED`; given a valid token of a deleted user, `401 UNAUTHENTICATED` (A2); the
  GB-006 route-enumeration test lists the route as protected.
- **AC-7** — Given two users with different data, Then each receives only their own step and
  their own `userId`.
- **AC-8** — Given the contract types of GB-003, Then the response is assignable to `MeResponse`
  (type-level test) and `nextOnboardingStep` values are members of `ONBOARDING_STEPS` or `null`.
- **AC-9** — Given the module imports, Then `account` reaches the other features only through the
  exported services (lint boundary or file scan test); `npm run lint -w @gymbro/api` and all tests
  exit 0; no dependency added.
- **AC-10** — Given 100 sequential requests, Then p95 is below 100 ms on the validation container
  (pass bound 500 ms for CI stability).

## Edge cases

| Case | Expected |
|---|---|
| New user right after verification | `"gym"` (AC-1) |
| Account deleted on another device, old access token | `401` (AC-6); the app signs out (GB-007) |
| Data saved in an unexpected order | First missing step in order (AC-3) |
| Two devices of one user | Same answer (computed from data) |
| Ratings removed later | Not possible (at least one required, GB-014); if data were missing the step would be `"levels"` |
| Offline, rate limits | Not applicable |

## Quality requirements

- **Security:** authentication required; only the caller's own data is read; user id from the
  token only; no data of other users (AC-7).
- **Privacy (GDPR):** minimal response (AC-5); no caching (FR-4); no logging of the answer.
- **Performance:** AC-10.
- **Reliability:** if one service call fails, the response is `500 INTERNAL_ERROR`; it never
  returns a guessed step.
- **Accessibility:** not applicable.

## Out of scope

- Storing a step; the redirect logic (GB-007); extra profile fields; onboarding completion events.
- Showing the email or the display name.

## Test expectations

- Integration (supertest, real PostgreSQL, test tokens, real services seeded through their
  endpoints or repositories): AC-1 to AC-8; each test name contains its AC id.
- Command checks: AC-9; performance AC-10 as a loop test.

## Changelog

- 2026-12-11: aligned with architect decisions (A2: rationale "guaranteed by the guard").
