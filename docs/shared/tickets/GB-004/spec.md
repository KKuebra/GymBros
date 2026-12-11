---
ticket_id: GB-004
feature: shared
type: feature
area: backend
touched_services: [api]
depends_on: [GB-001, GB-003]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-004 — API foundation: problem details, correlation id, logging, throttling

> Shared foundation ticket. Sources: `docs/architecture.md` §4, §6 (errors, logging, security),
> `docs/features/account/design.md` ("Problem details", rate-limit table), CLAUDE.md
> ("RFC 9457 errors", "never log emails, passwords, hashes, codes, tokens, message text or
> photos"). Every M1 API ticket builds on it.

## Goal

Every API response that is an error is an RFC 9457 `application/problem+json` document in the
contract shape of GB-003. Every request has a correlation id that is returned and logged. Logs
are JSON lines without personal data. Rate limiting is set up so later tickets only declare
limits and get `429` with `Retry-After`. After this ticket a developer can throw a `DomainError`
in a service and get the right status and code without writing HTTP code.

## Scope

- `common/problem/`: `ProblemDetailsFilter`, `DomainError` base class, mapping code → status.
- Mapping of `ValidationPipe` errors to `400 VALIDATION_ERROR` with `errors[]`.
- `common/logging/`: correlation-id middleware, JSON logger, request log line, redaction.
- `common/rate-limit/`: `ThrottlerModule` setup, `429` mapping with `Retry-After`, tracker helpers
  (per IP, per hashed email, per user), injected clock for tests.
- Wiring in `configure-app.ts` so `main.ts` and integration tests use the same pipeline.

## Assumptions

1. **A1** — The correlation id is accepted from the request header only if it matches
   `^[A-Za-z0-9-]{8,64}$`; otherwise a new UUID is generated. This prevents log injection.
2. **A2** — Status per code: `VALIDATION_ERROR` 400, `CODE_INVALID` 400,
   `UNAUTHENTICATED` 401, `INVALID_CREDENTIALS` 401, `REFRESH_TOKEN_INVALID` 401,
   `EMAIL_NOT_VERIFIED` 403, `NOT_FOUND` 404, `PROFILE_NOT_FOUND` 404, `PROFILE_EXISTS` 409,
   `RATE_LIMITED` 429, `INTERNAL_ERROR` 500 (taken from the account and profile designs).
3. **A3** — `title` is a fixed English phrase per code (a table in the code), `detail` is not set
   for `INTERNAL_ERROR` and never contains user input or values.
4. **A4** — Field paths in `errors[].field` use dot and bracket notation of the request body
   (`email`, `ratings[0].level`).
5. **A5** — Unexpected errors are logged with error class name, status and correlation id only,
   never the message or stack (messages of database errors can contain values).
6. **A6** — The tracker helpers are tested with stub requests; real per-user tracking is
   exercised by GB-006 and GB-009 once a user is on the request. The email tracker hashes the
   trimmed, lower-cased email with SHA-256 so that no address is held in memory as a key
   string. The combined email + IP tracker (FR-9) hashes the normalised email together with the IP the
   same way.
7. **A7** — No global rate limit for authenticated endpoints (`/v1/me/*`) is configured by this
   ticket; endpoints declare their own limits (account design). The gym-membership design's "no
   rate limit beyond the global default" therefore means: none.

## Requirements

- **FR-1** — `DomainError` carries a `ProblemCode` and optional `FieldError[]`; the filter maps
  it to the status of A2 and the body of FR-3.
- **FR-2** — Every error response (thrown `DomainError`, `HttpException`, validation failure,
  unknown route, throttling, unexpected error) must have content type `application/problem+json`
  and the body of FR-3.
- **FR-3** — Body: `type` = `PROBLEM_TYPE_BASE_URL` + code in kebab-case lower case
  (`VALIDATION_ERROR` → `.../validation-error`), `title` (A3), `status`, `instance` = request
  path without query string, `code`, `errors` only when present, `correlationId`, `detail` only
  where a code defines one. The type is the `ProblemDetails` of GB-003.
- **FR-4** — Validation failures must produce `400`, code `VALIDATION_ERROR`, and one `errors[]`
  entry per failing field with a code from `FIELD_ERROR_CODES`. A DTO constraint declares its
  code explicitly; a constraint without a declared code yields `INVALID_VALUE`; an unknown body
  property yields `UNKNOWN_FIELD`; a missing required property yields `REQUIRED`. Several
  failures on one field yield the declared code of the first failing constraint (stable order).
  Field values never appear in the response.
- **FR-5** — Unknown route → `404 NOT_FOUND`. Method not allowed → `404 NOT_FOUND` as well (no
  route information is given away). Any unexpected error → `500 INTERNAL_ERROR` without `detail`.
- **FR-6** — Correlation id: middleware reads `x-correlation-id` (A1) or generates a UUID, sets
  it on the response header `x-correlation-id` on every response (success and error) and makes
  it available to the logger and filter.
- **FR-7** — Logger: JSON, one object per line on stdout, with at least `time` (ISO 8601 UTC),
  `level`, `event`, `correlationId`. Request line `request_completed` with `method`, `route`
  (the route pattern, not the raw URL), `status`, `durationMs`. No query strings, headers,
  bodies.
- **FR-8** — Redaction: a logger call whose fields contain a key named (case-insensitive)
  `email`, `password`, `newPassword`, `currentPassword`, `passwordHash`, `code`, `token`,
  `accessToken`, `refreshToken`, `authorization`, `secret`, `text`, `message` (as free user text),
  `photo` or `birthDate` must drop that key and write `redacted: true`. The check also applies
  to nested objects.
- **FR-9** — Throttling: `@nestjs/throttler` with in-memory storage, a decorator or helper for
  endpoints to declare named limits (limit, window), and trackers per IP, per hashed email
  (reads `body.email`, trimmed and lower-cased; counted whether or not the email belongs to an
  account), per hashed email + IP combination (same email normalisation; the key is the SHA-256
  hash of the normalised email and the client IP, so the counter of one IP does not affect the same
  email from another IP) and per user id (reads the authenticated user id from the request). Exceeded limit →
  `429 RATE_LIMITED` with header `Retry-After` in whole seconds (≥ 1) until the window frees.
  A failed request counts like a successful one.
  The email normalisation (trim, lower-case) is one exported function `normalizeEmail` in
  `common/`, reused by GB-009 for storing and finding emails.
- **FR-10** — Each `429` writes the security event `rate_limited` with limit name and correlation
  id, never the address or IP-derived text beyond what the logger already redacts.
- **FR-11** — The time source of throttling and logging is injectable (a `Clock` provider) so
  tests do not sleep.
- **FR-12** — `configure-app.ts` registers filter, middleware and pipe options in one function
  used by `main.ts` and the integration tests; the existing pipe options (`whitelist`,
  `forbidNonWhitelisted`, `transform`) stay.
- **FR-13** — Dependencies: only `@nestjs/throttler` (approved) is added; no logging library.

## Acceptance criteria

- **AC-1** — Given a controller throwing `DomainError(CODE_INVALID)`, When called, Then the
  response is `400`, `Content-Type: application/problem+json`, body `code: "CODE_INVALID"`,
  `type` ending `/code-invalid`, `status: 400`, `instance` equal to the request path,
  `correlationId` equal to the `x-correlation-id` response header.
- **AC-2** — Given each `ProblemCode` of GB-003, When a `DomainError` with it is thrown, Then
  the status equals the table of A2 (one parametrised test; a code without a mapped status fails
  the test).
- **AC-3** — Given a DTO with a required `email` field and a field `password` with declared codes
  `TOO_SHORT` (min 8) and `TOO_LONG` (max 128), When the body is `{"password":"abc"}`, Then the
  response is `400 VALIDATION_ERROR` with `errors` containing `{field:"email",code:"REQUIRED"}`
  and `{field:"password",code:"TOO_SHORT"}`, and the body does not contain `abc`.
- **AC-4** — Given the same DTO, When the body has an extra property `userId`, Then `errors`
  contains `{field:"userId",code:"UNKNOWN_FIELD"}`; a constraint with no declared code yields
  `INVALID_VALUE`.
- **AC-5** — Given a nested array DTO, When `ratings[1].level` is invalid, Then the entry's
  `field` is `ratings[1].level`.
- **AC-6** — Given a request to `GET /v1/does-not-exist`, Then `404`, `code: "NOT_FOUND"`,
  problem+json. Given a service that throws `new Error("secret value 42")`, Then `500`,
  `code: "INTERNAL_ERROR"`, no `detail`, and neither the response nor any log line contains
  `secret value 42`.
- **AC-7** — Given a request with header `x-correlation-id: abc-12345678`, Then the response
  carries the same header value; given none, a UUID is generated; given `x-correlation-id:
  bad value\n{"x":1}` or 65 characters, a new UUID is used instead. It is present on success and
  error responses.
- **AC-8** — Given a request with correlation id `X`, When a log line is written during the
  request, Then it has `correlationId: "X"`; every log line is valid JSON and has `time`,
  `level`, `event`.
- **AC-9** — Given a logger call with fields `{email:"a@b.de", nested:{password:"x"},
  Authorization:"Bearer t"}`, Then the written line contains none of `a@b.de`, `x` as password
  value, `Bearer t`, and has `redacted: true`. The log of a full request with a JSON body that
  contains an email and password (stub endpoint) contains neither value.
- **AC-10** — Given a stub endpoint limited to 3 requests per 60 s per IP, When the 4th request
  arrives, Then `429`, `code: "RATE_LIMITED"`, header `Retry-After` an integer between 1 and 60;
  after the injected clock moves 61 s, the next request is `200`.
- **AC-11** — Given a stub endpoint limited per email with 2 requests per window, When requests
  arrive for `A@X.de ` (trailing space) and `a@x.de`, Then they count together (third → `429`);
  an email that matches no account is limited the same way; a different email is unaffected.
- **AC-16** — Given a stub endpoint limited per email + IP with 2 requests per window, When requests
  arrive for `A@X.de ` and `a@x.de` from IP 1, Then they count together (third → `429`); a request
  for `a@x.de` from IP 2 is answered `200`; a request for another email from IP 1 is answered `200`.
  The tracker key contains neither the email nor the IP in clear text (unit test of the key).
- **AC-12** — Given a stub endpoint limited per user (stub request carries user id `u1`), Then
  user `u1` is limited and user `u2` is not.
- **AC-13** — Given a `429`, Then one log line `rate_limited` with the limit name and
  correlation id exists and contains no email.
- **AC-14** — Given the integration tests, Then they build the app through `configureApp` (one
  function), and a test fails if `main.ts` registers a filter or pipe that `configureApp` does not.
- **AC-15** — Given `npm run lint -w @gymbro/api`, Then it exits 0 and only `@nestjs/throttler`
  is new in `apps/api/package.json` (dependency test or diff check).

## Edge cases

| Case | Expected |
|---|---|
| Body is not JSON / malformed JSON | `400 VALIDATION_ERROR`, no `errors`, no echo of body |
| Very large body | The framework body limit applies; the refusal is answered as `400 VALIDATION_ERROR` problem+json (status `413` is not part of the contract), no echo of the body |
| Two requests at the same instant at the limit | Exactly the limit succeeds, the rest get `429` |
| Process restart | In-memory counters reset (accepted, account design "Risks") |
| Header `Retry-After` when window frees in under 1 s | `1` |
| Logger called outside a request | Line has no `correlationId`, still valid JSON |
| Offline, double submit, permissions, concurrent edit | Not applicable here |

## Quality requirements

- **Security:** no stack trace, SQL, internal id or input value in any error body (ASVS V7,
  API security skill). Throttling cannot be bypassed by case or whitespace changes of the email
  (AC-11). Correlation id header cannot inject log content (AC-7).
- **Privacy (GDPR):** logs contain no email, password, hash, code, token, message text, photo
  or birth date (AC-9); the email key of the throttler is hashed.
- **Performance:** the filter and middleware add less than 2 ms at p95 per request in a local
  integration run of 200 sequential requests (measured in a test with a generous bound of 20 ms
  to avoid flakiness; the bound is the pass criterion).
- **Accessibility:** not applicable (no UI).

## Out of scope

- Concrete limits of sign-in, sign-up, etc. (GB-009, GB-010, GB-011, GB-016, GB-017).
- Authentication guard (GB-006), mail (GB-005).
- Persistent or distributed rate-limit storage; log shipping; metrics.
- OpenAPI error documentation beyond what the existing setup generates.

## Test expectations

- Unit tests: status table, code→type URL, redaction, correlation-id validation, tracker keys
  (AC-2, AC-7, AC-9, AC-11, AC-12, AC-16).
- Integration tests (supertest, stub controller in a test module, real app via `configureApp`):
  AC-1, AC-3 to AC-6, AC-8, AC-10, AC-13, AC-14. Each test name contains its AC id.
- Failure messages never print secrets from the fixtures.

## Changelog

- 2026-12-11: aligned with architect decisions (CODE_EXPIRED removed from A2; email + IP tracker in FR-9, AC-16).
