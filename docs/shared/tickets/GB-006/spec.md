---
ticket_id: GB-006
feature: shared
type: feature
area: backend
touched_services: [api]
depends_on: [GB-004]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-006 — Access-token guard, deny by default

> Shared foundation ticket. Sources: `docs/architecture.md` §4, §6 (security),
> `docs/features/account/design.md` (access token rules, "Backend" request order, decision
> "Global deny-by-default guard"), security skill (§1, §3).

## Goal

Every route of the API requires a valid access token unless it is explicitly marked public. A
controller reads the signed-in user through one decorator. Developers of later tickets get a
helper that creates test tokens, so no ticket needs the sign-in endpoint to test protected
routes. After this ticket forgetting a guard on a new endpoint is impossible: the endpoint is
protected by default.

## Scope

- `common/auth/`: `AccessTokenGuard` (global), `AccessTokenVerifier`, `@Public()`,
  `@CurrentUser()`, token constants, test token helper, port `SessionStatusReader` with its
  fail-closed default and the always-active test fake.
- JWT module configuration (`@nestjs/jwt`) shared with the token issuer of GB-009.
- Config `JWT_SECRET`; marking the existing health endpoint public.

## Assumptions

1. **A1** — The access token is a JWT, HS256, claims `sub` (user id, UUID text), `sid` (session
   family id, UUID text), `iss`, `aud`, `iat`, `exp` (account design). `iss` is the constant
   `"gymbros-api"` and `aud` the constant `"gymbros-app"`; both are exported constants in
   `common/auth`, not environment variables (no per-environment need).
2. **A2** — The module exports a configured `JwtService` (secret from `JWT_SECRET`, algorithm
   HS256, access-token lifetime 15 minutes as an exported constant) which GB-009's `TokenIssuer`
   reuses.
3. **A3** (replaces the earlier "token only" assumption; ADR
   `docs/shared/decisions/2026-12-11-access-token-session-check.md`) — After the JWT is verified
   (FR-2), the guard calls the port `SessionStatusReader.isActive(userId, sessionId):
   Promise<boolean>` with the `sub` and `sid` of the token. `false` → `401 UNAUTHENTICATED` with
   the same body as an invalid token (FR-3). This ticket delivers the port, a default
   implementation that reports every session inactive (fail closed) and a test-helper fake that
   reports every session active. The real implementation is bound by GB-009. `common/auth`
   imports nothing from `modules/` (ADR). No cache.
4. **A4** — `@CurrentUser()` returns `{ userId: string; sessionId: string }`.
5. **A5** — HTTP only. WebSocket authentication belongs to M2.
6. **A6** — The default `JWT_SECRET` in `.env.example` is an obvious placeholder of at least 32
   characters that is rejected at startup when `NODE_ENV=production` (it is not a secret).
7. **A7** — If `isActive` rejects (for example the database is unreachable), the request is
   answered `500 INTERNAL_ERROR` (GB-004), not `401`: the client must not treat an outage as a
   revoked session. Access is still denied (fail closed).

## Requirements

- **FR-1** — A global guard (registered as `APP_GUARD`) runs before every controller. A route
  without `@Public()` requires `Authorization: Bearer <token>`.
- **FR-2** — The verifier accepts a token only if: algorithm is HS256 (no `none`, no other
  algorithm), the signature matches `JWT_SECRET`, `iss` and `aud` equal the constants of A1,
  `exp` is in the future (no tolerance), and `sub` and `sid` are present and UUID-shaped.
- **FR-3** — Any failure (header missing, scheme not `Bearer`, empty token, malformed, bad
  signature, wrong algorithm, wrong `iss` or `aud`, expired, missing or malformed claims) must
  produce the same response: `401`, problem+json, `code: "UNAUTHENTICATED"`, header
  `WWW-Authenticate: Bearer`. The body and logs do not say which check failed.
- **FR-4** — `@Public()` marks a controller or a route as open. The existing health endpoint is
  marked `@Public()`; no other existing route is.
- **FR-5** — `@CurrentUser()` parameter decorator returns the object of A4. On a public route it
  is `undefined`.
- **FR-6** — Config: `JWT_SECRET` required, at least 32 bytes (UTF-8 length), validated at
  startup like the other variables (`InvalidEnvironmentError` names the variable, not the value).
  Added to `src/config/environment.ts` and `.env.example`; the `api` service of the local
  `compose.yaml` gets a development-only placeholder value (the container would not start
  otherwise). Never logged or returned.
- **FR-7** — Test helper (test folder, not imported by production code):
  `signTestAccessToken({ userId?, sessionId?, expiresInSeconds?, secret?, issuer?, audience?,
  algorithm? })` returning a token string, and `authHeader(token)`; defaults produce a valid
  token. Documented in `apps/api/README.md` or `docs/onboarding.md`.
- **FR-8** — Deny-by-default proof: a test enumerates every route registered by the real
  application module and asserts that each returns `401` without a token unless it is in an
  explicit allowlist in the test (`GET` health route). Adding a public route requires editing the
  allowlist.
- **FR-9** — Dependency: `@nestjs/jwt` (approved). No other new package.
- **FR-10** — Session check: after FR-2 succeeds, the guard must call
  `SessionStatusReader.isActive(sub, sid)` exactly once per request to a protected route; `false`
  must produce the response of FR-3. On a public route the reader is not called.
- **FR-11** — The port `SessionStatusReader` is defined in `common/auth`. The module binds a
  default implementation that returns `false` for every input. If no other implementation is
  bound, every protected route answers `401`.
- **FR-12** — Test helper (test folder, not imported by production code): a fake
  `SessionStatusReader` that returns `true` for every input, and a documented way to bind it in a
  Nest testing module. Documented next to FR-7.

## Acceptance criteria

- **AC-1** — Given the always-active fake (FR-12) is bound, a protected stub route and a valid token, When called with
  `Authorization: Bearer <token>`, Then `200` and `@CurrentUser()` returns the `sub` and `sid`
  of the token.
- **AC-2** — Given the protected stub route, When called without header, with `Basic abc`, with
  `Bearer ` (empty), with `Bearer not.a.jwt`, with a token signed by another secret, with
  `alg: none`, with an HS512 token (right secret), with the wrong `iss`, with the wrong `aud`,
  with `exp` one second in the past, without `sid`, and with `sub: "42"` (not a UUID), Then each
  response is `401` with identical body apart from `instance` and `correlationId`, `code:
  "UNAUTHENTICATED"`, and header `WWW-Authenticate: Bearer`.
- **AC-3** — Given the fake (FR-12) is bound and a token whose `exp` is 5 seconds in the future, Then it is accepted; given a
  token whose `exp` is 1 second in the past, Then it is refused with the uniform `401`.
- **AC-4** — Given a route marked `@Public()`, When called without a token, Then `200`; with an
  invalid token also `200` (public routes ignore the header) and `@CurrentUser()` is `undefined`.
- **AC-5** — Given the real application module, When the route-enumeration test runs, Then
  every route except the health route returns `401` without a token, and the health route
  returns `200` without a token (FR-8).
- **AC-6** — Given the guard rejects a request, Then the response and every log line of the
  request contain neither the token nor the `Authorization` header value.
- **AC-7** — Given environment validation, Then these refuse to start with
  `InvalidEnvironmentError` naming `JWT_SECRET` and not containing its value: unset, empty, 31
  bytes long; and 32 bytes is accepted; `NODE_ENV=production` with the `.env.example`
  placeholder value is refused (A6).
- **AC-8** — Given `signTestAccessToken` with defaults, Then the token verifies with the verifier;
  with `expiresInSeconds: -1` it does not; with `algorithm: "HS512"` it does not.
- **AC-9** — Given the exported `JwtService` and constants, When a test signs a token with the
  configured service using the constants, Then the verifier accepts it (proves GB-009 can issue
  tokens the guard accepts); lifetime constant equals 900 seconds.
- **AC-10** — Given `apps/api/package.json`, Then only `@nestjs/jwt` is new; `npm run lint -w
  @gymbro/api` exits 0.
- **AC-11** — Given a request with two `Authorization` headers or a header over 8 KB, Then `401`
  (no crash, no 500).
- **AC-12** — Given a valid token and a bound `SessionStatusReader` that returns `false`, When
  the protected stub route is called, Then `401`, `code: "UNAUTHENTICATED"`, header
  `WWW-Authenticate: Bearer`, and a body identical to the response for an invalid token apart from
  `instance` and `correlationId`.
- **AC-13** — Given no `SessionStatusReader` implementation was bound by the test (default of
  FR-11), When a valid token is presented to a protected route, Then `401` (default = no access).
- **AC-14** — Given a valid token with `sub = S` and `sid = F` and a spy reader, When the protected
  route is called, Then the reader was called exactly once with `isActive(S, F)`; given an invalid
  token, the reader was not called; given a public route, the reader was not called.
- **AC-15** — Given a reader that rejects with an error, When the protected route is called with a
  valid token, Then `500`, `code: "INTERNAL_ERROR"` (A7), and the response and logs contain
  neither the token nor the error message.
- **AC-16** — Given the always-active fake of FR-12, Then `isActive` returns `true` for any user
  id and session id (test of the helper).

## Edge cases

| Case | Expected |
|---|---|
| Token valid but user was deleted since | `401 UNAUTHENTICATED` from the guard (A3, real reader from GB-009); handlers can rely on the user existing |
| Token valid after sign-out on same session | `401 UNAUTHENTICATED` from the guard (A3, real reader from GB-009) |
| Reader unavailable (error) | `500 INTERNAL_ERROR` (A7) |
| Clock skew between issuer and verifier | None (one process); no tolerance configured |
| `Bearer` in lower case (`bearer x`) | Accepted as scheme (case-insensitive per RFC 9110) |
| Token in query string or cookie | Ignored → `401` |
| Rate limit vs guard order | Guard first, then throttler (so per-user limits can read the user) |
| Secret rotation | Out of scope; all tokens become invalid at restart with a new secret (acceptable, refresh tokens still work) |

Not applicable: UI, offline, concurrent edit.

## Quality requirements

- **Security:** deny by default (FR-8, AC-5, AC-13), revoked sessions refused at once (AC-12),
  algorithm pinned (AC-2), uniform failure (FR-3),
  no secret in repo, logs or responses (AC-6, AC-7). OWASP ASVS V3/V9 token checks.
- **Privacy (GDPR):** the token contains only user and session ids, no email or name.
- **Performance:** token verification with the fake reader adds less than 5 ms p95 per request
  (200 sequential requests in an integration test, pass bound 20 ms for CI stability). The cost of
  the real session query is measured in GB-009.
- **Accessibility:** not applicable.

## Out of scope

- Issuing tokens, refresh, sign-out, password hashing (GB-009).
- The real `SessionStatusReader` implementation and its database query (GB-009).
- WebSocket guard, roles and admin, per-resource authorisation (each module's service).
- Rate limit values (GB-009 and others).

## Test expectations

- Unit: verifier accepts / rejects (AC-2, AC-3, AC-8, AC-9, AC-11), environment validation
  (AC-7), fake (AC-16).
- Integration (supertest, stub controller module + real module for AC-5): AC-1, AC-2, AC-4,
  AC-5, AC-6, AC-12 to AC-15. AC-5 runs with the default (no bound reader) for the 401 part.
- Command check: AC-10. Test names contain their AC id.

## Changelog

- 2026-12-11: aligned with architect decisions (A3 replaced: session check via `SessionStatusReader` port, FR-10 to FR-12, AC-12 to AC-16; A7 added).
