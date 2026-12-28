---
ticket_id: GB-033
feature: app-store-release
type: feature
area: backend
touched_services: [api, shared]
depends_on: []
status: approved
---

# GB-033 — Terms version `2027-01`, `termsAcceptanceRequired` in `GET /v1/me`, `PUT /v1/me/terms-acceptance`

> Sources: `design.md` §3.7, §6.1, §6.2, §9 (decision "re-accept gate in the app only"), §17; story
> AC-27, AC-29 (API parts); code `account/domain/sign-up-rules.ts`, `account/onboarding.service.ts`,
> `packages/shared/src/contracts/common.ts`.

## Context

The terms get community rules and a zero-tolerance clause (GB-040). Every account must accept them
once. Today the version is `2026-12-draft`, checked for exact equality at sign-up, with the accepted
version and time stored on the user. Existing test accounts keep their old version; the API tells the
app that acceptance is required, and the app shows the screen (GB-045). The API does **not** block
other endpoints (old TestFlight builds have no re-accept screen).

## Scope

- `CURRENT_TERMS_VERSION = "2027-01"` in `packages/shared`.
- `GET /v1/me` returns `termsAcceptanceRequired`.
- `PUT /v1/me/terms-acceptance`.
- Types `MeResponse` (+ `termsAcceptanceRequired`) and `AcceptTermsRequest`.

## Out of scope

- The re-accept screen, the declined screen and the sign-up checkbox links (GB-045); the terms text (GB-040).
- A server-side block (`403`) for users who have not accepted; a history table of accepted versions.
- Changes to the sign-up validation logic other than the new constant value and the legacy version. Removal of the legacy version (GB-052).

## Requirements

- **FR-1** `CURRENT_TERMS_VERSION` is `"2027-01"`. The demo seed and all fixtures use the constant, not a literal.
- **FR-2** `GET /v1/me` answers `200 {userId, nextOnboardingStep, termsAcceptanceRequired}`; `termsAcceptanceRequired` is `true` exactly when `users.terms_version` is not equal to `CURRENT_TERMS_VERSION`. Auth as today (`401 UNAUTHENTICATED`).
- **FR-3** `PUT /v1/me/terms-acceptance` (bearer), body `{version: string}`; unknown fields → `UNKNOWN_FIELD`. Behaviour:
  - missing, not a string or blank → `400 VALIDATION_ERROR`, `field: "version"`, `REQUIRED`;
  - any value other than `CURRENT_TERMS_VERSION` (older, newer, other text) → `400 VALIDATION_ERROR`, `field: "version"`, `TERMS_VERSION_OUTDATED`; nothing changes;
  - the current version: stores `terms_version = "2027-01"` and `terms_accepted_at = now` (injected `Clock`), answers `204` without a body.
- **FR-4** Idempotent: if the stored version already equals the current one, the request answers `204` and does not change `terms_accepted_at`.
- **FR-5** The endpoint touches only the caller's row; there is no user parameter.
- **FR-6** Sign-up accepts exactly two versions: `2027-01` and the legacy `2026-12-draft` (an API-internal constant, not in `packages/shared`; GB-052 removes it). Any other non-blank value (e.g. `abc`, `2027-02`) → `acceptedTermsVersion` `TERMS_VERSION_OUTDATED`; blank → `TERMS_NOT_ACCEPTED` (existing codes). The version is stored as sent, with the acceptance time, so a user who signed up with `2026-12-draft` gets `termsAcceptanceRequired: true` from `GET /v1/me`. This keeps the TestFlight build in use able to sign up until GB-052.
- **FR-7** No other endpoint rejects a user because of an outdated terms version.
- **FR-8** Logging: no body logging; the accepted version is not personal data and may be logged as an event `terms_accepted` with the user id only.
- **FR-9** No new column, table, package or environment variable.

## Acceptance criteria

- **AC-1** (story AC-29, FR-2) Given a user with `terms_version = "2026-12-draft"`, When `GET /v1/me` is called, Then `termsAcceptanceRequired` is `true` and `userId` and `nextOnboardingStep` are as before.
- **AC-2** (story AC-27, FR-2) Given a user who signed up with `2027-01`, Then `termsAcceptanceRequired` is `false`.
- **AC-3** (story AC-29, FR-3) Given the user of AC-1 and the clock at 2027-01-10T09:00:00Z, When `PUT /v1/me/terms-acceptance` with `{"version":"2027-01"}`, Then `204` with no body; the row has `terms_version = "2027-01"`, `terms_accepted_at = 2027-01-10T09:00:00Z`; a following `GET /v1/me` has `termsAcceptanceRequired: false`.
- **AC-4** (FR-4) Given the user of AC-3 and the clock at 2027-01-12, When the same request is sent again, Then `204` and `terms_accepted_at` is still `2027-01-10T09:00:00Z`.
- **AC-5** (FR-3) Given bodies `{"version":"2026-12-draft"}`, `{"version":"2027-02"}`, `{"version":"abc"}`, Then each answers `400` with `field: "version"`, `TERMS_VERSION_OUTDATED`; the stored version and time are unchanged.
- **AC-6** (FR-3) Given bodies `{}`, `{"version":""}`, `{"version":"   "}`, `{"version":5}`, Then each answers `400` with `REQUIRED`; given `{"version":"2027-01","userId":"x"}`, Then `UNKNOWN_FIELD` and nothing changes.
- **AC-7** (security, FR-5) Given no token, an expired token and a malformed token, Then `401 UNAUTHENTICATED` for `PUT /v1/me/terms-acceptance` and `GET /v1/me`; the route-enumeration test lists the new route as protected; user A's call never changes user B's row.
- **AC-8** (FR-6, story AC-27) Given a sign-up with `acceptedTermsVersion` `2027-01`, Then it passes the terms check and the user row stores `2027-01` and the acceptance time; with `2026-12-draft` it also passes, the row stores `2026-12-draft`, and after verification `GET /v1/me` returns `termsAcceptanceRequired: true`; with `abc` and `2027-02` the error is `TERMS_VERSION_OUTDATED`; with `""` it is `TERMS_NOT_ACCEPTED`.
- **AC-9** (FR-7, compatibility) Given a user with `terms_version = "2026-12-draft"` and a valid session, When calling profile, gym membership, deck, feed and matches endpoints, Then they answer as for an up-to-date user (no `403`).
- **AC-10** (FR-1) Given `packages/shared`, Then `CURRENT_TERMS_VERSION` equals `"2027-01"` (unit test), and no non-test source file in `apps/api` contains the literal `"2027-01"`.
- **AC-11** (FR-4, concurrency) Given two parallel valid accept requests, Then both answer `204`, one row state results, no `500`.
- **AC-12** (existing accounts, story AC-29) Given the existing test accounts migrated as they are, Then no migration changes `users.terms_version`; the accounts and their data are unchanged.
- **AC-13** (FR-8, privacy) Given a logger spy, Then no log line during AC-3 to AC-6 contains the request body or an email; one `terms_accepted` event with the user id exists for AC-3.
- **AC-14** (quality) Given `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, Then all exit 0.

## Edge cases

| Case | Expected |
|---|---|
| New release bumps the version again | Every user (including those on `2027-01`) gets `termsAcceptanceRequired: true` until accepting; no code change except the constant |
| User with a version newer than the server's (rollback) | `termsAcceptanceRequired: true` (not equal); accepting writes the current version |
| User accepts in the app, the response is lost | Retry is safe (AC-4) |
| Declining | The app only; the API stores nothing |
| Old TestFlight build signs up with `2026-12-draft` | Works until GB-052 removes the legacy version; the user then has `termsAcceptanceRequired: true` (design §19 B2) |
| Offline | Client concern |

Not applicable: pagination, rate limits beyond the global defaults.

## Quality requirements

- **Security:** authentication required; own row only (AC-7); strict validation (AC-5, AC-6).
- **Privacy:** the version and time are personal data (consent record); kept for the life of the account; deleted with it.
- **Compatibility:** additive response field; no behaviour change for old builds (sign-up with `2026-12-draft` keeps working until GB-052).
- **Reliability:** idempotent (AC-4, AC-11).

## Test notes

- Unit: shared constant (AC-10), version check function.
- Integration (supertest, real PostgreSQL, injected clock): AC-1 to AC-9, AC-11 to AC-13.
- Command check: AC-14.
