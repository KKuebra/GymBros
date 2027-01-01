---
ticket_id: GB-052
feature: app-store-release
type: feature
area: backend
touched_services: [api, shared]
depends_on: [GB-029, GB-033, GB-046]
status: approved
---

# GB-052 — Remove the TestFlight compatibility: `GET /v1/gyms`, sign-up with `2026-12-draft`, `Gym.locationLabel`

> **Start only after the App Store build is live (Kübra triggers it).** Do not run this ticket with
> the other tickets of the feature. After it is deployed, the old TestFlight build stops working
> (accepted by Kübra on 2026-12-28, `design.md` §17.3).

> Gate 3. Sources: `design.md` §3.7, §6.1 (`Gym.locationLabel` deprecated), §6.2 (`GET /v1/gyms`
> deprecated), §10 (old TestFlight builds), §13, §14 step 6, §19 B2; GB-027 FR-14, GB-029 FR-16,
> GB-033 FR-6. No story AC: this is a cleanup of compatibility code that earlier tickets kept on
> purpose. Code: `apps/api/src/modules/gym-list/`, `account/domain/sign-up-rules.ts`,
> `packages/shared/src/contracts/`.

## Context

Because every ticket deploys from `feat/prototype`, the TestFlight build in use must keep working
while the new tickets land. Three things were kept for it: the old gym list endpoint (reduced to the
9 curated clubs), sign-up with the old terms version `2026-12-draft`, and the deprecated
`locationLabel` on `Gym`. The store build (GB-046 gym search, GB-045 terms) needs none of them. When
the store build is live, Kübra starts this ticket to remove the three leftovers.

## Scope

- Remove the route `GET /v1/gyms`, its controller, list service and repository method (module `gym-list` keeps search, create and admin).
- Remove the legacy terms version `2026-12-draft` from sign-up validation (the API-internal constant from GB-033).
- Remove `locationLabel` from the `Gym` type in `packages/shared` and from every API response that returns a `Gym`.
- Update docs: `docs/shared/prototype/api.md`, the `Gym` and terms descriptions in `docs/architecture.md` if they mention the removed items, and the ticket notes in GB-027/GB-029/GB-033 are not edited (history).

## Out of scope

- Any app change: GB-046 already reads `city` only; the app has no use of `GET /v1/gyms` or `locationLabel` after GB-046 (this ticket checks it, FR-5).
- Changing stored data: users whose `terms_version` is `2026-12-draft` keep it and keep `termsAcceptanceRequired: true` until they accept (GB-033/GB-045 unchanged).
- Database changes (no migration), new endpoints, changes to the `status` mapping of `hidden` gyms.
- Keeping the old TestFlight build working by any other means; a forced-update mechanism.

## Requirements

- **FR-1** `GET /v1/gyms` answers `404` with the problem body of an unknown route (`code: "NOT_FOUND"`), with a valid token, with an invalid token and without a token (the route does not exist, so authentication does not run first). No other method or path of the `gym-list` module changes.
- **FR-2** The list service method and the repository method of `GET /v1/gyms` no longer exist; no other module calls them.
- **FR-3** Sign-up (`POST /v1/accounts`) accepts only `CURRENT_TERMS_VERSION` (`"2027-01"`) as `acceptedTermsVersion`. `"2026-12-draft"` and any other non-blank value → `400 VALIDATION_ERROR`, `field: "acceptedTermsVersion"`, `TERMS_VERSION_OUTDATED`; blank → `TERMS_NOT_ACCEPTED` (unchanged codes). The legacy constant does not exist in the source any more.
- **FR-4** The type `Gym` in `packages/shared` has no `locationLabel`; no response of `GET`/`PUT /v1/me/gym-membership`, `POST /v1/gym-searches` or `POST /v1/gyms` contains the key `locationLabel` (also not for gyms with `city` NULL).
- **FR-5** A repository search shows no remaining reference: no occurrence of `locationLabel` in `apps/api/src`, `apps/mobile/src` and `packages/shared/src` (test files included), and no call of `GET /v1/gyms` / `/gyms` in `apps/mobile/src`. If a reference remains in the app, this ticket must not be merged and the finding goes into the test report (the fix belongs to the app ticket GB-046).
- **FR-6** Existing users, memberships, gyms and sign-up of the current build are unaffected: `PUT /v1/me/terms-acceptance`, `GET /v1/me`, search and create behave as before.
- **FR-7** No new package, environment variable, table or migration.

## Acceptance criteria

- **AC-1** (FR-1) Given 9 curated gyms and a valid user token, When `GET /v1/gyms` is called with the token, with a malformed token and without a token, Then each answers `404`, `code: "NOT_FOUND"`, `application/problem+json`; `POST /v1/gym-searches` still answers `200`.
- **AC-2** (FR-2) Given the source tree, Then no class, method or test refers to the removed list service or repository method; the old list tests are deleted; `npm run lint` passes.
- **AC-3** (FR-3) Given a sign-up body with `acceptedTermsVersion` `"2026-12-draft"`, `"abc"` and `"2027-02"`, Then each answers `400` with `acceptedTermsVersion` `TERMS_VERSION_OUTDATED` and no user or code row is created; given `"2027-01"`, Then sign-up passes the terms check; given `""` and `"   "`, Then `TERMS_NOT_ACCEPTED`.
- **AC-4** (FR-3) Given the source of `apps/api/src`, Then the string `2026-12-draft` occurs in no non-test file; a test fixture that needs an old-version user inserts it directly into `users.terms_version`.
- **AC-5** (FR-6, GB-033 AC-1 and AC-3) Given a user row with `terms_version = "2026-12-draft"` and a valid session, Then `GET /v1/me` returns `termsAcceptanceRequired: true`, and `PUT /v1/me/terms-acceptance {"version":"2027-01"}` answers `204` and sets the version; other endpoints answer as for an up-to-date user.
- **AC-6** (FR-4) Given the membership of a user in a gym with city "München" and one with `city` NULL, When `GET /v1/me/gym-membership`, `PUT /v1/me/gym-membership`, a search hit and a create response are read, Then each `gym` has `id`, `name`, `city`, `countryCode`, `isWellpass`, `status` and no `locationLabel` key (the whole JSON is searched for the substring).
- **AC-7** (FR-4) Given `packages/shared`, Then the `Gym` type has exactly the fields `id`, `name`, `city`, `countryCode`, `isWellpass`, `status`; a type test (`expectTypeOf` or a compile-only fixture) fails if `locationLabel` is added back.
- **AC-8** (FR-5) Given a repository search for `locationLabel` in `apps/api/src`, `apps/mobile/src` and `packages/shared/src`, Then there is no match, and a search for `/gyms"` / `"/v1/gyms"` calls in `apps/mobile/src` finds none; the test report lists the commands and their empty result.
- **AC-9** (FR-6) Given the existing integration tests of membership, search, create, sign-up, terms and `GET /v1/me`, Then they pass after updating only the expected `Gym` objects (no `locationLabel`) and the removed legacy cases.
- **AC-10** (docs) Given `docs/shared/prototype/api.md`, Then `GET /v1/gyms` is listed as removed (with the date of this ticket) and `Gym` has no `locationLabel`; the sign-up terms rule names `2027-01` only.
- **AC-11** (quality, FR-7) Given `npm run lint`, `npm test`, `npm run build`, `npm run test:integration -w @gymbro/api`, Then all exit 0; no dependency, environment variable, migration or endpoint was added.

## Edge cases

| Case | Expected |
|---|---|
| Old TestFlight build opens the gym step after deploy | Its list call answers `404` and it shows its error state; accepted by Kübra (2026-12-28) |
| Old TestFlight build signs up after deploy | `400 TERMS_VERSION_OUTDATED` on the checkbox; accepted |
| Old build already signed in | Keeps working except the removed calls; the user must install the store build |
| User signed up with `2026-12-draft` before this ticket | Unchanged: asked once to accept `2027-01` (AC-5) |
| Ticket started before the store build is live | Not allowed; nothing in the code enforces it, Kübra triggers the run (see the note at the top) |
| A third-party script or the site calls `GET /v1/gyms` | None exist (FR-5 search over the repository); `infra/` is checked as well |

## Quality requirements

- **Security:** the removal reduces the surface; the `404` of FR-1 does not reveal anything about the former route; no behaviour of authentication or authorisation changes (AC-5, AC-9).
- **Compatibility:** the only intended break is for the old TestFlight build (accepted); the store build is unaffected (AC-6 reads `city`, no removed call is used, FR-5).
- **Reliability:** no data change (FR-7); users with the old terms version are not locked out (AC-5).
- **Documentation:** api.md matches the code on the day of removal (AC-10).

## Test notes

- Integration (supertest, real PostgreSQL): AC-1, AC-3, AC-5, AC-6, AC-9.
- Unit/type tests: AC-7. Repository checks (grep commands recorded in the test report): AC-2, AC-4, AC-8.
- Doc check: AC-10. Command check: AC-11.
