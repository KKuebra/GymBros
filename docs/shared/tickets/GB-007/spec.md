---
ticket_id: GB-007
feature: shared
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-002, GB-003]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-007 — App foundation: API client, session, query provider, route guards

> Shared foundation ticket. Sources: `docs/features/account/design.md` ("Frontend", "API
> contract", "Security and GDPR"), story `account` AC-13, AC-16, AC-17, `docs/architecture.md`
> §6, §7, stack ADR (approved: `@tanstack/react-query`, `expo-secure-store`). Builds against the
> contract of GB-003 with a mocked network; no API ticket must be merged.

## Goal

The app can talk to the API in a uniform way, keeps a session across restarts, and routes the
user to the right place: signed out → sign-in, signed in but onboarding unfinished → the first
unfinished step, complete → the app. Screens of later tickets plug into three route groups and
use one API client that maps problem details into typed errors. A shared test utility lets
every frontend ticket render screens with a mocked API client and a given session.

## Scope

- `src/shared/api/`: `ApiClient`, `ApiError`, `NetworkError`, single-flight refresh, correlation
  id, `getAccessToken` / `ensureAccessToken`.
- `src/shared/session/` (or `providers/`): secure token store, `AuthSessionProvider`, hooks.
- `src/providers/`: `QueryProvider`, composition of providers in the root layout.
- `src/app/`: route groups `(auth)`, `(onboarding)`, `(app)`, layouts with guards, route files
  for all routes named in the account design, each rendering the existing placeholder screen.
- `src/shared/testing/`: `createMockApiClient`, `renderWithProviders`.
- i18n keys for the loading and connection-error views.

## Assumptions

1. **A1** — Routes created (all render the temporary placeholder screen of GB-002 until their
   ticket replaces them): `(auth)/sign-in`, `(auth)/sign-up`, `(auth)/verify-email`,
   `(auth)/forgot-password`, `(auth)/reset-password`, `(onboarding)/gym`, `(onboarding)/levels`,
   `(onboarding)/profile`, `(app)/index`, `(app)/settings`. Other routes named in designs
   (`(app)/gym`, `(app)/levels`, `(app)/profile/edit`) are created by their tickets.
2. **A2** — `src/app/index.tsx` of GB-002 moves to `src/app/(app)/index.tsx` (route `/` stays).
   GB-002's tests that read `src/app/index.tsx` (its AC-15) and render the route (its AC-11) are
   updated in this ticket to the new file path; their other assertions stay. The placeholder
   feature folder is not deleted (GB-025 replaces the home screen).
3. **A3** — Route files contain only an import and a rendered component, no hooks, styles or
   user-visible strings (same rule as GB-002 FR-3). Guards live in layout files and in hooks of
   `src/providers` or `src/features/account/`-independent shared code.
4. **A4** — No UUID or crypto library is approved. The correlation id is generated in the client
   from `Math.random` hex digits (16 to 32 characters, charset `[a-f0-9]`); it is not a secret and
   matches the API rule `^[A-Za-z0-9-]{8,64}$`.
5. **A5** — Request timeout 20 s (no value in the design); on timeout the client throws
   `NetworkError` with reason `timeout`.
6. **A6** — The client refreshes **reactively**: only after a `401 UNAUTHENTICATED` on an
   authenticated request, and once at app start. No timer-based refresh.
7. **A7** — Loading and connection-error views here are minimal, built from React Native
   primitives and theme tokens. `StateView` of GB-008 may replace them in a later ticket; this
   ticket does not depend on GB-008.
8. **A8** — German texts: loading "Wird geladen …"; error "Keine Verbindung. Prüfe dein Netz und
   versuche es erneut."; button "Erneut versuchen".
9. **A9** — New dependencies: `@tanstack/react-query`, `expo-secure-store` and the peer packages
   `npx expo install` requires for them, handled as in GB-002 FR-17 (record the list; any other
   new package is a blocker).

## Requirements

### API client

- **FR-1** — `ApiClient` interface with `request<T>({ method, path, body?, form?, auth? })`
  (`auth` defaults to `true`; `false` for public endpoints), plus `getAccessToken(): string |
  null`, `ensureAccessToken(): Promise<string | null>` (refreshes if no access token is held
  and a refresh token exists) and `refreshAccessToken(): Promise<string | null>` (forces one
  single-flight refresh now, FR-5/FR-6 rules; used by image loading, GB-024). `path` starts with `/` and is relative to the base URL of GB-002
  (`…/v1`). A JSON `body` is sent as `application/json`; `form` (`FormData`) as multipart.
- **FR-2** — Every request carries `x-correlation-id` (A4); authenticated requests carry
  `Authorization: Bearer <accessToken>` when an access token is held.
- **FR-3** — A response with a 2xx status resolves with the parsed JSON body (`undefined` for
  `204`). A non-2xx response with content type `application/problem+json` rejects with
  `ApiError { status, code, fieldErrors, correlationId, retryAfterSeconds? }` taken from the body
  (`errors` → `fieldErrors`) and the `Retry-After` header. A non-2xx response without a parseable
  problem body rejects with `ApiError` of code `INTERNAL_ERROR` and the real status. The error
  never contains the request body or `Authorization` value.
- **FR-4** — No response (network down, DNS, TLS, timeout A5) rejects with `NetworkError` with a
  `reason` of `offline` or `timeout`, distinct from `ApiError`.
- **FR-5** — Single-flight refresh: when an authenticated request gets `401` with code
  `UNAUTHENTICATED`, the client calls `POST /auth/sessions/refresh` with the stored refresh
  token. Parallel `401`s share one refresh call. On success the client stores the new pair and
  replays each failed request once; a second `401` on the replay triggers FR-6. Public
  (`auth: false`) requests never trigger a refresh.
- **FR-6** — Forced sign-out: a refresh answered with `401` (any code), or a `401` on a replay,
  must clear the secure store, the in-memory access token and the query cache, and set the session
  to signed out. A refresh that fails with `NetworkError` or a `5xx` must not sign out and must not
  delete the stored token; the original request rejects with that error.

### Session

- **FR-7** — Token storage: the refresh token only in `expo-secure-store` under the key
  `gymbro.refreshToken`; the access token only in memory. Neither token is written to
  AsyncStorage, logs, query cache or navigation params.
- **FR-8** — `AuthSessionProvider` exposes `status` (`"loading" | "signedOut" | "signedIn" |
  "unavailable"`), `signIn(tokenPair)`, `signOut()`, `retry()`. At start: no stored token →
  `signedOut`; stored token → refresh → `signedIn`, or `signedOut` on `401`, or `unavailable`
  on `NetworkError`/`5xx` (token kept). It also exposes `clearSession()`: clears the secure store,
  the memory token and the query cache and sets `signedOut` **without** any API call (used after
  account deletion, when the session no longer exists on the server).
- **FR-9** — `signOut()` calls `DELETE /auth/sessions/current` once (best effort: its failure
  does not stop the rest), then clears secure store, memory token and query cache and sets
  `signedOut`, even if the call failed.
- **FR-10** — `QueryProvider` creates one `QueryClient`: mutations are not retried; queries are
  not retried on `ApiError` and are retried at most once on `NetworkError`; the cache is
  cleared on sign-out (FR-6, FR-9).

### Routing

- **FR-11** — Guard rules, evaluated in the layouts:
  - `loading` → a loading view (A8) with accessible name and no navigation.
  - `unavailable` → connection-error view with the retry button calling `retry()`.
  - `signedOut` → every route outside `(auth)` redirects to `(auth)/sign-in`.
  - `signedIn` → `GET /me` with query key `["me"]`. While it loads: loading view. On
    `NetworkError`/`5xx`: connection-error view with retry (refetch). On `401` the client's
    forced sign-out applies (FR-6). On success:
    - `nextOnboardingStep` is `"gym" | "levels" | "profile"` → any route other than
      `(onboarding)/<that step>` redirects to it;
    - `null` → routes of `(auth)` and `(onboarding)` redirect to `/`.
  - A refetch of `["me"]` after the first success must not show the loading view (no flicker);
    the redirect follows the new data.
- **FR-12** — The route files of A1 exist in the groups named there. Unknown routes show the
  Expo Router not-found route, which redirects to `/` (guards then decide).

### Test utilities

- **FR-13** — `createMockApiClient()` returns an `ApiClient` whose `request` is a `jest.fn`
  with helpers `onGet(path, response)`, `onPut`, `onPost`, `onPatch`, `onDelete` that return
  either data or an `ApiError`/`NetworkError`; unmatched calls fail the test with the method and
  path. `renderWithProviders(ui, { apiClient, session, queryClient })` renders with the
  providers, a given session status and the mock client. Documented in `apps/mobile/README.md`.
- **FR-14** — i18n: all texts of A8 are keys in the resource file (GB-002 FR-16); no literal in
  `.tsx`.

### Shared links (added so that GB-019, GB-021, GB-022 do not each change the config)

- **FR-15** — `src/shared/config` also exposes `links = { privacyUrl, termsUrl, imprintUrl,
  contactUrl }`, read only there from `EXPO_PUBLIC_PRIVACY_URL`, `EXPO_PUBLIC_TERMS_URL`,
  `EXPO_PUBLIC_IMPRINT_URL`, `EXPO_PUBLIC_CONTACT_URL`, validated like the API base URL (FR-7 of
  GB-002: `https` required, `http` only when `__DEV__`; invalid → `Error` naming the variable,
  not its value). `apps/mobile/.env.example` documents the four variables with comments and
  placeholder values `https://example.invalid/<page>` (no real page exists before B-15/B-17; the
  placeholders never reach a store build, D25). `shared/lib/open-link.ts` exports
  `openLink(url): Promise<boolean>` using React Native `Linking.openURL`; it resolves `false`
  (never throws) when opening fails.

## Acceptance criteria

- **AC-1** — Given a mocked `fetch` answering `200 {"a":1}`, When `request({method:"GET",
  path:"/me"})` runs, Then the URL is `<base>/v1/me`, the header `x-correlation-id` matches
  `^[a-f0-9]{16,32}$`, `Authorization: Bearer <token>` is present when a token is held and
  absent when `auth: false`, and the result is `{a:1}`; a `204` resolves `undefined`.
- **AC-2** — Given `fetch` answering `400` with `application/problem+json` body `{code:
  "VALIDATION_ERROR", errors:[{field:"email",code:"INVALID_EMAIL"}], correlationId:"c1", …}`,
  Then the promise rejects with an `ApiError` having `status 400`, `code "VALIDATION_ERROR"`,
  `fieldErrors` equal to the body's `errors` and `correlationId "c1"`; with `429` and
  `Retry-After: 30`, `retryAfterSeconds` is `30`; with `502` and an HTML body, `code` is
  `INTERNAL_ERROR` and `status` is `502`. The error object's JSON contains neither the request
  body nor the token.
- **AC-3** — Given `fetch` rejecting with a network error, Then `NetworkError` with `reason
  "offline"`; given a request that does not answer within 20 s (fake timers), `reason "timeout"`
  and the request is aborted.
- **AC-4** — Given an expired access token, When one request gets `401 UNAUTHENTICATED`, Then
  exactly one `POST /v1/auth/sessions/refresh` is sent with the stored refresh token, the new
  `TokenPair` is stored (refresh token in secure store, access token in memory), and the original
  request is replayed once with the new token and resolves.
- **AC-5** — Given five parallel requests that all get `401`, Then exactly one refresh call is
  sent, and all five requests are replayed once and resolve.
- **AC-5b** — Given a held access token, When `refreshAccessToken()` is called three times in
  parallel, Then exactly one refresh request is sent, all three calls resolve with the same new
  access token, and the new pair is stored; given the refresh answers `401`, the calls resolve
  `null` and the forced sign-out of AC-6 applies.
- **AC-6** — Given the refresh call answers `401`, Then the original request rejects, the secure
  store key is deleted, the query cache is empty, and the session status is `signedOut`; given the
  replay answers `401` again, the same sign-out happens.
- **AC-7** — Given the refresh call fails with `NetworkError` or `503`, Then the stored refresh
  token is still present, the status is not `signedOut`, and the original request rejects with
  that error.
- **AC-8** — Given a public request (`auth:false`) answering `401 INVALID_CREDENTIALS`, Then no
  refresh call is made and the `ApiError` is returned unchanged.
- **AC-9** — Given the provider at start with no stored token, Then the status goes `loading` →
  `signedOut` and no network request is made; with a stored token and a refresh answering
  `200`, `signedIn`; answering `401`, `signedOut` and the key deleted; failing with
  `NetworkError`, `unavailable` and the key kept; `retry()` then repeats the refresh.
- **AC-10** — Given `signIn(tokenPair)`, Then the refresh token is written under
  `gymbro.refreshToken`, the access token is not written to any storage mock (secure store and
  AsyncStorage mocks record only the refresh token), and the status is `signedIn`.
- **AC-11** — Given a signed-in session with cached query data, When `signOut()` runs while the
  `DELETE` call fails with `NetworkError`, Then the secure store key is deleted, the query cache
  is empty, the status is `signedOut`; when it succeeds, the same.
- **AC-11b** — Given a signed-in session with cached data, When `clearSession()` runs, Then the
  secure store key is deleted, the query cache is empty, the status is `signedOut`, and no request
  was sent (the mocked `fetch` has zero calls).
- **AC-12** — Given status `signedOut`, When the route `(app)/index`, `(onboarding)/gym` or
  `(app)/settings` is opened, Then the user is at `(auth)/sign-in`; when `(auth)/sign-up` is
  opened it stays.
- **AC-13** — Given `signedIn` and `GET /me` answering `nextOnboardingStep: "levels"`, When the
  routes `(app)/index`, `(onboarding)/gym` and `(onboarding)/profile` are opened, Then each ends
  at `(onboarding)/levels`; for `"gym"` and `"profile"` likewise.
- **AC-14** — Given `signedIn` and `nextOnboardingStep: null`, When `(auth)/sign-in`,
  `(onboarding)/gym` are opened, Then the user ends at `/` (`(app)/index`).
- **AC-15** — Given the user is at `(onboarding)/gym` and the mocked `["me"]` is invalidated and
  now answers `"levels"`, Then the user is redirected to `(onboarding)/levels` and the loading
  view was not shown during the refetch.
- **AC-16** — Given `GET /me` pending, Then the loading view is shown with the accessible name
  "Wird geladen …"; given `GET /me` failing with `NetworkError`, the error view shows the text of
  A8 and a button "Erneut versuchen" (found by role `button` and name); pressing it refetches and,
  on success, routes by AC-13/14.
- **AC-17** — Given `GET /me` answering `401` and the refresh answering `401`, Then the user ends
  at `(auth)/sign-in` with an empty cache.
- **AC-18** — Given the route files of A1, Then each exists, contains only an import and a
  default export rendering a component, and has no string literal besides import specifiers
  (file-reading test, like GB-002 AC-15).
- **AC-19** — Given the loading view and the error view, Then: the loading view has role
  `progressbar` or an equivalent labelled element found by name; the error text is announced as
  a live region (`accessibilityLiveRegion="polite"`); the retry button has a hit area of at least
  48×48 (style or `hitSlop`-free `minHeight`/`minWidth` from `size.touch.min`); neither view sets
  a fixed height or `allowFontScaling={false}` on its text or an ancestor; text/background
  contrast from the tokens is at least 4.5 (computed as in GB-002 AC-14).
- **AC-20** — Given `createMockApiClient` and `renderWithProviders`, When a sample test renders a
  component that calls `useApiClient().request` with the mock, Then the mock receives the call;
  an unmatched call fails with a message naming method and path.
- **AC-21** — Given the updated GB-002 tests (A2), Then they pass at the new route path and the
  app still shows the placeholder at `/` for a complete signed-in user.
- **AC-22** — Given the repository, Then the allowlist test of GB-002 AC-20 names the new
  packages (A9) and no other; `npm run lint -w @gymbro/mobile` and `npm test -w @gymbro/mobile`
  exit 0; no `.tsx` file contains a hard-coded user-visible string (lint or file-reading test).
- **AC-23** — Given any test in this ticket, Then no log output, snapshot or thrown message
  contains a token value used in the fixtures.
- **AC-24** — Given the four `EXPO_PUBLIC_*_URL` variables set to `https://example.invalid/x`,
  When the config is loaded, Then `links` has the four URLs; given one of them missing, empty,
  `"not a url"` or `ftp://x`, or `http://x` with `__DEV__ = false`, Then it throws an `Error`
  naming that variable and not containing its value; `http://localhost/x` is accepted with
  `__DEV__ = true`; `.env.example` lists the four variables with a comment each; `openLink`
  resolves `true` when `Linking.openURL` resolves and `false` when it rejects.

## Edge cases

| Case | Expected |
|---|---|
| Offline at start with stored token | `unavailable` view with retry; user is not signed out (AC-9) |
| Offline during onboarding save | The calling screen gets `NetworkError` (handled by its ticket); session unchanged |
| Refresh token rotated but the new one cannot be stored | Session stays in memory; at next start the old token is invalid → sign-in screen; no crash |
| App backgrounded and killed mid-refresh | At next start the stored (old or new) token decides; a reuse-detected token signs the user out (accepted, design risk) |
| Account deleted on another device | Next request `401`, refresh `401` → signed out, sign-in screen, not an error screen |
| Late response arrives after sign-out | Must not write to the cleared cache or navigate (queries cancelled on sign-out) |
| `["me"]` returns a step while the user is on that step's screen after saving | Redirect to the next step (AC-15) |
| Server returns an unknown `nextOnboardingStep` value | Treated as unavailable: error view with retry, no navigation guess |
| Deep link to a protected route while signed out | Redirect to sign-in; the link target is not remembered (out of scope) |
| 200 % font, screen reader, reduce motion | Loading and error views per AC-19; no animation is used (static) |

Not applicable: sign-up form edge cases (GB-019), pagination.

## Quality requirements

- **Accessibility (WCAG 2.1 AA / BFSG):** AC-19 covers 1.1.1/4.1.2 (names and roles), 4.1.3
  (status message by live region), 1.4.3 (contrast), 1.4.4 (200 % text), 2.5.5-equivalent target
  size 48, 2.1.1 (the retry button is operable without touch: it is a `button` role reachable by
  screen reader and switch control). Automated check per component (RNTL queries by role and
  name).
- **Security:** refresh token only in secure storage; access token memory only (FR-7, AC-10);
  no token in errors, logs, snapshots (AC-2, AC-23); no cleartext HTTP outside development is
  inherited from GB-002 FR-7; the sign-out clears local state even if the API call fails (AC-11).
- **Privacy (GDPR):** nothing is cached after sign-out (AC-6, AC-11); no analytics; the client
  never logs request bodies.
- **Reliability:** no sign-out on transient failures (AC-7, AC-9); one refresh per expiry
  (AC-5).
- **Performance:** the guard adds no extra network call beyond `GET /me`; route decision after
  `["me"]` resolves within one render pass (test asserts no intermediate redirect).
- **Compatibility:** iOS and Android per Expo SDK 58 configuration.

## Out of scope

- Screens of any feature, form kit (GB-008), push, sockets.
- Proactive token refresh timers; session or device management; biometric lock.
- Remembering a deep-link target across sign-in.
- `useAuthorizedImageSource` (GB-024) — it will use `ensureAccessToken`.
- The settings screen itself and the link texts (GB-021); only the link configuration is here
  (FR-15).
- Real network tests against the API (the mocked network is enough here).

## Test expectations

- Unit (Jest, mocked `fetch`, secure-store mock, fake timers): AC-1 to AC-11.
- Component / navigation (RNTL with Expo Router test utilities and `renderWithProviders`):
  AC-12 to AC-17, AC-19 to AC-21.
- File and command checks: AC-18, AC-22.
- Every AC id appears in at least one test name, except command-checked ones (architecture §7).
- No manual tests.

## Changelog

- 2026-12-11: aligned with architect decisions (no content change; assumptions A1 to A9 confirmed by architect 2026-12-11).
