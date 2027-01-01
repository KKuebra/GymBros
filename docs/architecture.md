# Architecture — GymBros

Product name: **GymBros** (as in the logo; Kübra, 2026-12-09). The repository folder `GymBro`
and the npm scopes `@gymbro/*` keep their names.

Status: **accepted**, 2026-12-09, revision 2 (approved by Kübra on 2026-12-09). Owner: software-architect.
Decision record: [2026-12-09 — Tech stack](shared/decisions/2026-12-09-tech-stack.md) (accepted).
Product scope: [backlog](backlog.md) (v0.6; v0.5 was the approved MVP, v0.6 adds push, B-14..B-17).

Approval of 2026-12-09 covers: MVP scope (backlog v0.5), the stack of the ADR revision 2,
running costs of ~15.27 EUR gross per month (§9) and all libraries and services in the ADR's
approval list. **Not approved:** the npm package `argon2` (fallback only, see §4). Kübra's
answers to the open questions: no breached-password check in the MVP (revisit after launch);
the three gyms launch on different days; the "Sent with Brevo" footer is acceptable for the MVP.

Additional approval of 2026-12-09 (Kübra, needed for the API scaffold so that Jest and NestJS
run): `ts-jest`, `reflect-metadata`, `rxjs`, `@types/node`, `@types/jest`, `@types/supertest`.
Recorded in the ADR's approval list. Version pins and deviations from the scaffold: §9 risks.

Revision 2 (2026-12-09) applies Kübra's answers: login with email + password (instead of
email one-time code), Expo Push with content-free payloads accepted (DPA under review),
Helsinki / CPX12, budget is 20 EUR **gross** paid privately, start size 3 gyms / ~200 users (D5).

## 1. Goals and constraints

Quality goals, in order:
1. **Privacy and safety** — personal data (photos, chat, 18+ check) stays in the EU, is minimal
   and deletable; gym-only visibility and blocks are enforced on the server.
2. **Accessibility** — BFSG / EN 301 549 / WCAG 2.1 AA on iOS (VoiceOver) and Android (TalkBack).
3. **Simplicity and low running cost** — one server, one language, at most 20 EUR/month gross.

Fixed constraints: React Native app for iOS and Android only; EU hosting; budget 20 EUR/month
**gross** (Kübra pays privately, no VAT deduction) excluding store fees; sizing basis 3 gyms and
~200 users at launch (backlog D5); tests with Jest + RNTL + Maestro (app) and Jest + supertest + real
PostgreSQL (API); every ticket validated in Docker; German UI only (i18n keys from day one).

## 2. System context

```mermaid
flowchart LR
  user([Gym member]) -->|iOS / Android app| app[GymBros app<br/>Expo / React Native]
  admin([Kübra, operator]) -->|SSH, operator CLIs| api
  app -->|HTTPS REST /v1 + WSS Socket.IO| api[GymBros API<br/>NestJS on Hetzner EU]
  api --> db[(PostgreSQL 18)]
  api --> media[(Photo files<br/>server disk)]
  api -->|SMTP: verification, reset,<br/>security notices| brevo[Brevo<br/>EU email]
  api -->|push tickets| expo[Expo Push Service]
  expo --> apns[APNs / FCM]
  apns --> app
  dev([Developers / clan]) -->|EAS Build / Submit| stores[App Store / Play Store]
```

External processors (to list in the privacy policy): Hetzner (hosting, DE; server in Helsinki,
FI), Brevo (email, FR), Expo (push relay and builds, US; content-free payloads accepted by Kübra,
DPA under review), Apple/Google (push delivery, stores). No analytics, no crash
reporting, no external image filter in the MVP.

## 3. Building blocks

Monorepo with npm workspaces:

```
apps/
  mobile/                 # Expo app (Expo Router, TypeScript strict), app.json
    src/app/              #   routes only, thin (_layout.tsx renders providers + Slot)
    src/features/<slug>/  #   screens, components, hooks, api, model, __tests__
    src/shared/           #   ui/{atoms,molecules,organisms,templates}, api, config, i18n, theme, lib
    src/providers/        #   app providers (i18n init, config check, safe area, status bar;
                          #   later query client, auth session)
    assets/               #   logo (splash) and other static images, imported via @assets/*
    test/                 #   repo-level Jest tests: config files, lint rules, dependencies, docs
    e2e/                  #   Maestro flows
  api/                    # NestJS API
    src/main.ts, app.module.ts
    src/config/ common/ database/   # validated config, filters/guards/logger, Prisma + migrations
    src/modules/<slug>/   #   controller, dto, service, repository, domain, __tests__
    test/                 #   supertest API tests (real PostgreSQL)
packages/
  shared/                 # contract types, enums/constants (categories, levels, error codes,
                          # socket event names). No runtime logic from either side.
docs/
infra/                    # docker-compose.prod.yml, proxy/site.caddy, backup script, gym seed file
.agentic/docker/          # validation compose for clan (node:26 + postgres:18)
```

Feature slugs (same names in app `features/`, API `modules/` and `docs/features/`):
`account`, `gym-membership`, `gym-list`, `level-form`, `profile`, `swipe`, `match-chat`,
`training-posts`, `safety`, `notifications`. Cross-cutting API modules: `auth` (part of
`account`), `media` (photo storage and delivery), `health`.

Safety modules (feature `app-store-release`): `safety` is low level and depends only on
`database`; it owns the block, hide and report tables and exports `ExclusionsService` (what a
viewer must not see) and the block write operations. `visibility`, `match-chat` and later
`training-posts` read from it. `blocks` (API for blocking) and `reports` (GB-036/037) sit above
and may use `match-chat`, `swipe` and `visibility`. Writes across modules share one transaction
([ADR 2027-01-01](shared/decisions/2027-01-01-cross-module-transactions.md)).

Temporary app slug `placeholder` (GB-002): holds the start placeholder screen only; no API
module, no `docs/features/` folder. B-01 or the first feature with a start screen deletes it.

App path aliases: `@/*` → `src/*`, `@assets/*` → `assets/*`, `@test/*` → `test/*` (test helpers,
tests only) (tsconfig `paths` and Jest `moduleNameMapper`). The app's ESLint config additionally forbids colour literals outside
`src/shared/theme/`, `allowFontScaling={false}` and `maxFontSizeMultiplier` below 2.

Publishing and operations slugs (backlog B-14..B-17, names as proposed by the PO, kept): 
`operations`, `legal-pages`, `store-listing`, `support-contact`. They exist as `docs/features/<slug>/`
only; the rule "same slug in app and API" applies where code exists, and none of the four
needs an API module or an app feature of its own:
- `operations` (B-14): `infra/` (compose, proxy/site.caddy, backup and restore scripts), no app code.
- `legal-pages` (B-15) and `support-contact` (B-17): one small static website (backlog assumption 16),
  proposed as plain HTML files in `infra/site/`, served by the Caddy that already runs on the
  production server (no new service, no extra cost). The same site carries the
  account-deletion page that Google requires (see
  [knowledge](shared/knowledge/store-publishing-rules.md)). The in-app links (privacy policy,
  contact, terms) are rendered by the `account` settings screens from `EXPO_PUBLIC_*` URLs read in
  `shared/config`; no separate app feature.
- `store-listing` (B-16): texts, screenshots and store form answers as documents under
  `docs/features/store-listing/`, app identity in `apps/mobile/app.config`; no runtime code.

Rules (details in skills `frontend-architecture`, `backend-architecture`, `atomic-design`):
- App layers: route → screen → components; data only via feature hooks (TanStack Query) →
  feature `api/` → `shared/api` client. `shared/` never imports `features/`.
- API layers: controller → service (rules, authorisation on the resource) → repository (Prisma).
  Modules talk only through exported services.
- Boundaries enforced by ESLint `no-restricted-imports` (team config `eslint.config.app.mjs`,
  `eslint.config.api.mjs`).

## 4. Key runtime flows

**Authentication (email + password, built in the API `auth` module)**

Endpoint names below are indicative; the binding contract is written in the `account` design.

1. **Sign-up:** `POST /v1/accounts {email, password, birthDate, consent}` → API checks 18+
   (stores only the confirmation timestamp, final in the `account` design), checks the password
   policy, hashes it (Argon2id, see below), creates the account as *unverified* and mails a
   6-digit verification code. Always `202` with the same body: if the email already exists, the
   existing owner gets a "you already have an account" mail instead (no account enumeration).
2. **Verify email:** `POST /v1/accounts/email-verification {email, code}` → marks the email
   verified and starts a session (access + refresh token). Sign-in is only possible after
   verification. Unverified accounts are deleted after 7 days (data minimisation).
3. **Sign-in:** `POST /v1/auth/sessions {email, password}` → access token (JWT, 15 min) +
   refresh token (opaque, rotating, stored hashed, reuse detection revokes the family).
   Unknown email and wrong password give the same `401` and the same timing (a dummy hash is
   verified for unknown emails). Tokens are kept in `expo-secure-store`.
4. **Forgot password:** `POST /v1/auth/password-resets {email}` → always `202`; for a verified
   account a 6-digit reset code is mailed. `POST /v1/auth/password-resets/confirmation
   {email, code, newPassword}` → sets the new hash, revokes **all** refresh tokens, mails a
   "your password was changed" notice.
5. **Change password (signed in):** requires the current and the new password; same revocation
   and notice as step 4 except the current session.
6. **Refresh / sign-out:** `POST /v1/auth/sessions/refresh`, `DELETE /v1/auth/sessions/current`.
7. **Every authenticated request:** the global guard verifies the JWT and then checks that its
   session (`sid`) is still active, so sign-out, password reset/change and account deletion end
   access at once ([ADR 2026-12-11](shared/decisions/2026-12-11-access-token-session-check.md)).

Failed code confirmations always answer the same `CODE_INVALID` (wrong, expired, used up, no code,
unknown email), so the endpoint does not reveal pending sign-ups or resets.

Codes (verification, reset) are one mechanism with a `purpose`: random 6 digits, stored hashed,
valid 15 min, 5 wrong attempts invalidate the code, a new code invalidates the old one.

Password rules (OWASP ASVS 5.0 V6.2, level 1 plus 6.2.9): at least 8 characters (the UI
recommends 12+), at most 128, any characters, no composition rules, paste and password managers
allowed (`textContentType` / `autoComplete` set in the app), checked against a bundled list of
the 10,000 most common passwords, compared exactly as entered (no trimming or case change).

Password hashing (OWASP Password Storage Cheat Sheet): **Argon2id, m = 19 MiB, t = 2, p = 1**,
16-byte random salt, stored as a PHC string (`$argon2id$v=19$m=19456,t=2,p=1$…`) so parameters
can be raised later and old hashes are rehashed on the next successful sign-in. Implemented with
the built-in `crypto.argon2()` of Node.js 26 behind a `PasswordHasher` interface in the `auth`
module; the comparison uses `crypto.timingSafeEqual`. Parameters are benchmarked once on the
CPX12 (target 100–500 ms per hash). If `crypto.argon2()` fails in the Docker validation, the
ticket stops and escalates: the fallback npm package `argon2` is **not approved** and needs
Kübra's separate approval before it is installed.

No breached-password check (Have I Been Pwned, ASVS 6.2.12 level 2) in the MVP — Kübra's
decision of 2026-12-09; revisited after launch.

Brute-force and abuse protection (ASVS V6.3.1), all with `@nestjs/throttler` (in-memory store,
one API process):
- per IP on every `/v1/auth/*` and `/v1/accounts` endpoint;
- sign-in per email **and** IP (5 per 15 min, 20 per day) plus a high per-email ceiling across
  all IPs (100 per day) instead of an account lockout: one person who knows an email cannot block
  its sign-in; only a distributed attack can (accepted residual risk, logged, re-evaluated after
  launch);
- mail-sending endpoints per email and per IP (e.g. 3 codes per hour), which also protects the
  daily email quota;
- failed sign-ins and rate-limit hits are logged as security events with correlation id, never
  with email or password.

Rate limits in code (`apps/api/src/common/rate-limit/`, global `RateLimitModule`):
- `@AuthRateLimit()` — per client IP and endpoint on public auth endpoints (`AUTH_RATE_LIMIT` per
  `AUTH_RATE_WINDOW_SECONDS`, default throttler storage).
- `@UserRateLimit(limit, windowSeconds)` — per authenticated user id and route (controller class +
  handler) on authenticated endpoints, fixed window from the first counted request. Own storage on
  the injected `Clock`, so tests move time without sleeping; a rejected request never extends the
  window. The global access-token guard runs first: unauthenticated calls answer `401` and are not
  counted. Invalid arguments fail at start-up. A `429` logs one `rate_limited` line (route, user id,
  correlation id). ADR [2026-12-28](shared/decisions/2026-12-28-user-rate-limit-clock-storage.md).
- Both answer `429 RATE_LIMITED` with `Retry-After` and share no state. Counters live in memory of the
  one API process: a restart resets them, and two replicas would count separately (out of scope).

**Match and chat**
1. `POST /v1/swipes` → service checks visibility (same gym or Wellpass, not blocked); a mutual
   right swipe creates a match in the same transaction.
2. After commit: Socket.IO event to both users' rooms; push (Must, block M2b, backlog D8) via Expo without content.
3. Messages are persisted in PostgreSQL first, then emitted to the match room; on reconnect the
   app refetches via REST (the database is the source of truth, the socket only delivers).

**Photo upload and delivery**
1. App resizes with `expo-image-manipulator`, uploads multipart to the API.
2. API checks type/size, re-encodes with `sharp` (strips EXIF/GPS, max edge e.g. 1080 px, plus
   thumbnail), stores via the storage port on disk.
3. Images are served by `GET /v1/media/{id}` only after the same visibility check as the post or
   profile (gym, Wellpass, block, hidden). No public URLs.

**Blocking**
`PUT /v1/me/blocks/{userId}` hides both users from each other everywhere. In one transaction it
stores the block, deletes their match (with the chat) and both swipe decisions. Unblocking only
removes the caller's own block; the chat does not come back. The blocked person is not notified.

**Report, auto-hide and moderation** (reports GB-036, moderation GB-037)
A report hides the subject for the reporter at once. Reports from **2 distinct users** hide a user
or post for everyone else until the operator decides. There are no admin screens and no moderation
endpoints: Kübra gets a mail without content and decides with operator CLIs over SSH
([ADR](shared/decisions/2026-12-28-moderation-email-and-ops-scripts.md),
[storage and retention](features/app-store-release/decisions/2026-12-28-report-storage-hiding-retention.md)).

## 5. Deployment

| Environment | Where | How |
|---|---|---|
| Local dev | developer machine | `docker compose up` (postgres, api); Expo dev build on simulator/device |
| Validation (`clan`) | Docker on the dev machine | `.agentic/docker/compose.yml`: node:26 + postgres:18, database `ticket_<id>` |
| Production | 1 Hetzner Cloud server CPX12, Helsinki (HEL1), decided by Kübra | Docker Compose: Caddy (TLS, Let's Encrypt), api, postgres; backups below |
| App | App Store / Play Store | EAS Build (free plan) + EAS Submit; TestFlight / Play internal track for testing |

- Release API: build image → push to the GitLab container registry → on the server
  `docker compose pull && docker compose up -d`; a one-shot container runs
  `prisma migrate deploy` and the gym seed before the API starts.
- Backups: Hetzner Backups (daily, 7 slots); nightly `pg_dump` to disk before the backup window
  so the database copy is consistent. Restore is tested once before launch (B-14), in two parts:
  (1) the `pg_dump` is loaded into a throw-away PostgreSQL 18 container and checked with a
  row-count script, repeatable at no cost; (2) once, a temporary server is created from a
  Hetzner backup, the API is started on it and then the server is deleted (hourly billing,
  cents; [source](https://docs.hetzner.com/cloud/billing/faq)). Photo files are on the same disk, so the
  Hetzner backup covers them; the `pg_dump` does not.
- **Until M5 nothing is hosted** (Kübra, D25): no Hetzner server, no domain, no Brevo account.
  The API runs only locally or in Docker; the M1–M4 demos run on simulators and developer
  devices against the local API. Mail goes to a local file outbox
  ([ADR 2026-12-11](shared/decisions/2026-12-11-mail-port-and-local-outbox.md)); no real mail
  before M5. There is no hosted stakeholder test build before M5.
- From M5 (B-14): server, domain, Brevo and the production API go live; backups and a tested
  restore come before the first tester enters real data. Store review needs this production API
  (reviewers use a demo account). Test builds for stakeholders use the same production API (no
  staging, see risks), with test accounts that are deleted before launch.
- No staging environment (budget). Risk in §9.
- App updates: store releases; EAS Update only for JS-only fixes compatible with the installed
  runtime (free plan: 1,000 MAU).

## 6. Cross-cutting concepts

| Concept | Rule |
|---|---|
| Errors | API: domain errors, one exception filter → RFC 9457 `application/problem+json` with stable `code`. App: `shared/api` maps codes to typed errors, UI shows i18n text per code |
| Configuration | API: env vars validated at startup (`@nestjs/config`), fail fast; app: `EXPO_PUBLIC_*` read only in `shared/config`, no secrets in the bundle; `.env.example` documents names |
| Logging | Nest logger in JSON mode, correlation id per request (header `x-correlation-id`, generated in the app); never log email, passwords, password hashes, codes, tokens, message text or photos |
| Security | Every endpoint authenticated unless `@Public()`; authorisation on the resource in the service; rate limits on auth, sign-up, password reset, upload, report; helmet; HTTPS only; OWASP ASVS 5.0 level 1 as baseline (plus 6.2.9) / MASVS; passwords only as Argon2id hash (§4); response DTOs never contain hash fields |
| Visibility | One service function decides "may user A see user/post B" (gym or Wellpass, not blocked, not hidden). Every read path uses it, including media. Blocks (both directions), the viewer's personal hides and global auto-hides come from `safety.ExclusionsService`; `match-chat` applies the same set to matches. An excluded person's view of themselves is unchanged |
| User ids | Ids of people the viewer may currently see are returned where an action needs them (swipe, block, report); never the ids of people who blocked the viewer |
| Personal data | Marked in each `design.md`; account deletion hard-deletes rows and photo files; chat partner sees "deleted user" |
| Time | UTC, ISO 8601 in the API, `timestamptz` in the DB; local time only in the UI |
| i18n | `i18next` keys from day one, German only; API returns codes, never text |
| IDs | UUID (PostgreSQL 18 `uuidv7()`); no sequence numbers outside the DB |
| Module format | API compiles to CommonJS (`tsc`, Prisma client `cjs`) and loads the ESM-only NestJS 12 packages through Node's native `require(esm)`. API Jest (unit and integration) runs with `--experimental-vm-modules` via `NODE_OPTIONS` in the npm scripts and loads `reflect-metadata` through `setupFiles` ([ADR](shared/decisions/2026-12-11-api-module-format-and-jest.md)). `packages/shared` is ESM |
| API | REST `/v1`, camelCase JSON, cursor pagination, OpenAPI from `@nestjs/swagger`; shared types in `packages/shared`; Socket.IO events typed in `packages/shared` |
| Accessibility | Swipe always has button alternatives (WCAG 2.5.1); every interactive element has role + label; font scaling never disabled; contrast via theme tokens (`docs/styleguide.md`); verified by automated checks per ticket and one manual audit before the first release (§7) |

## 7. Test strategy

| Level | App (`apps/mobile`) | API (`apps/api`) | Runs in Docker |
|---|---|---|---|
| Unit | Jest (`jest-expo`) for `model/`, hooks with mocked API client | Jest for domain and services with mocked repositories | yes |
| Component | Jest + React Native Testing Library, queries by role and accessible name | – | yes |
| Integration | – | repositories + services against real PostgreSQL 18 (`ticket_<id>`), migrations applied first | yes |
| API / contract | – | Jest + supertest through HTTP: status, problem details, auth ("no token", "other user's resource"), visibility rules; Socket.IO gateway tests with `socket.io-client` | yes |
| E2E | Maestro flows for main journeys (sign-in, onboarding, swipe → match → chat, post, report); regression suite, not an acceptance gate (see below) | – | no, local on macOS (iOS simulator / Android emulator) |

- **Validation commands per ticket** (in `.agentic/workflow.yaml`): `npm ci`, lint, `tsc --noEmit`,
  `jest` for touched workspaces, for `api` also `prisma migrate deploy` + integration/API tests.
- **Bugs: TDD.** A failing reproduction test at the lowest level that shows the bug, then the fix.
- **Features:** every acceptance criterion id appears in a test name.
- **No manual tests in tickets** (Kübra, 2026-12-10, [ADR](shared/decisions/2026-12-10-no-manual-tests-in-tickets.md)).
  Every acceptance criterion must be verifiable headless by the validation commands above:
  unit, component, integration, API or E2E tests, automated a11y checks, lint, or a command with
  an exit code. A criterion that needs a human look, a screen reader or a device is rewritten into
  something automatable or moved to the pre-release audit below; `test-report.md` lists automated
  results only.
- **Accessibility (BFSG) in every UI ticket, automated only:** RNTL queries by role/name only (an
  element not found by role/name is an a11y finding); tests for accessibility state (disabled,
  selected), labels, roles and announced errors; theme-token contrast checked by a unit test
  against the 4.5:1 / 3:1 limits; lint forbids `allowFontScaling={false}`.
- **Once before the first release: manual a11y audit** (not a ticket check). Covers VoiceOver (iOS)
  and TalkBack (Android) on the main journeys, 200 % font size, landscape, dark mode contrast,
  Xcode Accessibility Inspector, Android Accessibility Scanner, and comprehensibility of texts
  and errors. Results and known limitations go into `docs/accessibility.md`, the basis of the
  BFSG conformance statement. Findings become bug tickets (TDD, with an automated test that
  keeps the fix). Repeat the audit only after major UI changes.
- **Residual risk:** automated checks cover only part of WCAG 2.1 AA (roughly the machine-testable
  criteria: names, roles, states, contrast values). Screen-reader reading order and announcements,
  focus behaviour, layout at 200 % font and in landscape, and understandability stay unverified
  until the audit (see §9).
- **E2E (Maestro):** flows are automated but need a simulator or emulator, so they are not part of
  the Docker validation. No acceptance criterion may depend only on a Maestro flow; Maestro serves
  as a regression suite that Kübra can run locally before a release.
- **Security basics** in API tests for every protected endpoint: unauthenticated, other user,
  blocked user, other gym, invalid and oversized input.
- **Auth tests** (account tickets): same response for existing and unknown email (sign-up, sign-in,
  reset); rate limits return `429` with `Retry-After`; expired, reused and 6th-attempt codes are
  rejected; password reset revokes all refresh tokens; refresh-token reuse revokes the family;
  unverified accounts cannot sign in; hash never appears in any response. Mail sending is
  tested through a fake mailer adapter, never against Brevo.
- Test data via factories with realistic German values (umlauts, long names); no real personal data.

## 8. Decisions

| Date | Title | Status | Link |
|---|---|---|---|
| 2026-12-09 | Tech stack, hosting and test strategy | accepted | [ADR](shared/decisions/2026-12-09-tech-stack.md) |
| 2026-12-10 | No manual tests in tickets; one manual a11y audit before release | accepted | [ADR](shared/decisions/2026-12-10-no-manual-tests-in-tickets.md) |
| 2026-12-11 | Mail port and local file outbox until M5 (D25) | proposed (team, D15) | [ADR](shared/decisions/2026-12-11-mail-port-and-local-outbox.md) |
| 2026-12-11 | Access tokens checked against the session on every request | proposed (team, D15) | [ADR](shared/decisions/2026-12-11-access-token-session-check.md) |
| 2026-12-11 | API stays CommonJS; Jest loads ESM-only NestJS 12 via `--experimental-vm-modules` | accepted | [ADR](shared/decisions/2026-12-11-api-module-format-and-jest.md) |
| 2026-12-28 | Per-user rate limit uses its own Clock-based throttler storage | proposed (team) | [ADR](shared/decisions/2026-12-28-user-rate-limit-clock-storage.md) |
| 2026-12-28 | Moderation through email and operator scripts, no admin screens | proposed (team) | [ADR](shared/decisions/2026-12-28-moderation-email-and-ops-scripts.md) |
| 2026-12-28 | Report storage, hiding (2 distinct reporters) and retention | proposed (team) | [ADR](features/app-store-release/decisions/2026-12-28-report-storage-hiding-retention.md) |
| 2027-01-01 | Transactions across API modules through an opaque handle | proposed (team) | [ADR](shared/decisions/2027-01-01-cross-module-transactions.md) |

## 9. Running costs, limits and risks

### Monthly cost (gross, prices checked 2026-12-09; approved by Kübra on 2026-12-09)

Kübra pays privately, so every amount is **gross incl. 19 % German VAT** (Hetzner, a German
company, charges German VAT to private customers). The budget of 20 EUR is gross.

| Item | Choice | Gross EUR / month | Basis | Source |
|---|---|---|---|---|
| Server | Hetzner CPX12, 2 vCPU, 2 GB RAM, 40 GB NVMe, 20 TB traffic, IPv4 incl., Helsinki (HEL1) | 11.89 | 9.99 net × 1.19 | hetzner.com/cloud/regular-performance |
| Backups | Hetzner Backups, 20 % of server price, 7 daily slots | 2.38 | 2.00 net × 1.19 | docs.hetzner.com/cloud/billing/faq |
| Photo storage | server disk (included above) | 0.00 | – | – |
| Email | Brevo free plan, 300 emails/day, transactional (SMTP/API) included | 0.00 | – | brevo.com/features/email-api |
| Push | Expo Push Service ("no cost associated with sending notifications", 600/s per project); needs an FCM credential (Firebase project, no fee) and the paid Apple account (store fee, outside budget) | 0.00 | – | docs.expo.dev/push-notifications/faq, /push-notifications-setup |
| App builds / updates / submit | EAS free plan: 15 iOS + 15 Android builds per month (low-priority queue, 45 min timeout), submit to both stores included, 1,000 update MAU | 0.00 | – | expo.dev/pricing |
| Domain | e.g. `.de`, estimate, not verified. Now carries the API, the mail sender (SPF/DKIM/DMARC) and the legal/support site | ~1.00 | registrar price list | – |
| Legal / support website (B-15, B-17) | static files served by the existing Caddy | 0.00 | – | – |
| **Total** | | **~15.27** | | |
| **Headroom to 20 EUR** | | **~4.73** | | |

Not included: store fees, outside the budget (backlog D13): Apple Developer Program 99 USD per year
([source](https://developer.apple.com/help/account/membership/program-enrollment)), Google Play
Console 25 USD one-time ([source](https://support.google.com/googleplay/android-developer/answer/6112435));
not converted to EUR, rates change. One-off, not in the monthly total: the restore test with a
temporary server (hourly billing rounded up per hour, cents). GitLab assumed already available at
no extra cost.

Check of the 2026-12-10 additions (push, backups, B-14..B-17): push costs nothing at the volume
below, backups are the 2.38 EUR line that is already in the total, the legal site adds no
service. The monthly total stays **~15.27 EUR gross**, headroom ~4.73 EUR. The budget is not
what limits push; the dependencies below are.

Email fallback (only if Brevo is not usable, see risks): **Scaleway Transactional Email**
(Scaleway SAS, FR, EU-owned), Essential plan without monthly fee: 300 emails/month free, then
0.25 EUR net (≈ 0.30 EUR gross) per 1,000 emails, no daily cap. At the volume below this is
≤ 0.30 EUR gross per month; the total stays ~15.3 EUR gross.

### Capacity at the start size (3 gyms, ~200 users, backlog D5; estimates, to be measured)

| Resource | Need at ~200 users | Capacity | Verdict |
|---|---|---|---|
| RAM 2 GB | OS ~200 MB, PostgreSQL ~400 MB (256 MB shared buffers), API ~300 MB, Caddy ~50 MB, Argon2 peak 4 × 19 MiB ≈ 80 MB (libuv thread pool) → ~1.0–1.1 GB | 2 GB | fits, ~45 % free |
| CPU 2 vCPU | sign-ins are rare (refresh token 30 days); a few hashes per minute at peak; chat and feed are light | 2 vCPU | fits; credential stuffing is capped by rate limits |
| Concurrent sockets | at most 200, realistically 20–60 in the evening | thousands per Node process | fits |
| Database | messages: 200 users × ~20/day × ~0.5 KB ≈ 60 MB/month | ~10 GB of the disk reserved | fits for years |
| Photo disk | 200 profile photos ≈ 60 MB; posts: 100 active × 2/week ≈ 870 photos ≈ 260 MB/month; pessimistic 200 × 3/week ≈ 2,600 photos ≈ 780 MB/month | ~25 GB ≈ 80,000 photos at ~300 KB (1080 px + thumbnail) | ~8 years expected, ~32 months pessimistic |
| Traffic | 200 users × 50 images/day × 250 KB ≈ 75 GB/month | 20 TB/month | < 1 % |
| Email | launch: ~200 verification codes + ~20 % resends ≈ 240 once; afterwards new sign-ups, resets and change notices < 200/month | Brevo free 300/day (≈ 9,000/month) | fits; a single-day launch of all 200 users would come close to 300/day, so the gyms launch on different days (decided) |
| Push | a few thousand per month | Expo free, 600/s | fits |
| EAS Update | 200 MAU | 1,000 MAU free | fits |

Where it stops fitting (first limit reached): email at ~250 sign-ups on one day; photo disk at
~80,000 photos; RAM roughly in the low thousands of concurrent users. The start size uses well
under half of every resource; the budget holds with ~4.7 EUR headroom.

### Levers if it does not fit

1. Product: limit posts per user per day; smaller max edge (e.g. 720 px); retention for old posts.
2. Launch: open the gyms on different days (spreads verification mails below 300/day) —
   already decided for the launch (Kübra, 2026-12-09).
3. Email: switch the SMTP adapter to Scaleway TEM (no daily cap, cents per month).
4. Hosting: Hetzner CX23 (4 GB RAM, 5.99 EUR net ≈ 7.13 EUR gross) if it becomes available
   again; with backups ~8.55 instead of ~14.27 EUR gross, saves ~5.7 EUR. Helsinki is already the cheaper EU location.
5. Photos to Hetzner Object Storage (6.49 EUR net ≈ 7.72 EUR gross, 1 TB) only when the disk
   becomes the limit; together with CPX12 + backups this exceeds 20 EUR gross, so only together
   with lever 4.
6. Scope: backlog cut order (posts, then Wellpass cross-gym visibility, then push; push is Must since D8).

### Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Hetzner prices change (VAT rate or net price) | budget breaks | ~4.7 EUR gross headroom; prices rechecked before ordering; Compose setup portable to another EU host (netcup, OVH) |
| Single server, self-operated DB, no staging | outage, data loss | daily backups + `pg_dump`, tested restore, health check, OS auto-updates; staging only if budget allows |
| Own password auth (Kübra's decision against the email-code recommendation) | account takeover, leaked hashes | Argon2id per OWASP, common-password list, no enumeration, progressive rate limits, reset revokes all sessions, change notice by mail, refresh-token rotation with reuse detection; security review on every auth ticket |
| Credential stuffing with passwords reused from other services | account takeover | per-IP and per-email limits; common-password list; breached-password check (ASVS L2) not in MVP (Kübra, 2026-12-09), revisited after launch |
| Password reset by email = whoever controls the mailbox controls the account | account takeover via a hacked mailbox | accepted for the MVP (no MFA); short-lived single-use codes; notice mail after every password change |
| Hash cost on the small server | slow sign-in, CPU spikes | parameters benchmarked on CPX12; thread pool caps parallel hashes; rate limits cap volume |
| `crypto.argon2()` fails in the Docker validation | auth ticket blocked | escalate to Kübra; fallback npm package `argon2` only after her separate approval |
| App Store guideline for user-generated content (filter, report, block) without an automatic filter | rejection | report + block + auto-hide + operator review within 24 h (CLI); document response time; reviewer demo account (a normal verified account with password) |
| Photo EXIF leaks location | privacy breach | server re-encodes every upload with `sharp` |
| Disk fills with posts | outage | disk usage alert; levers above |
| Expo Push is a US processor | GDPR documentation | accepted by Kübra with content-free payloads (no names, no message text); DPA under review; fallback to direct FCM/APNs |
| Email is now required for sign-up and password reset; Brevo free has 300/day and a "Sent with Brevo" footer | no verification or reset mails on a launch-day spike; branding in security mails | gyms launch on different days (decided); footer accepted for the MVP (Kübra, 2026-12-09); per-email/IP limits on mail endpoints; mailer behind an adapter, switch to Scaleway TEM (≤ 0.30 EUR gross/month) if the limit or footer becomes a problem; verify limits in the Brevo account before launch (help-center pages not reachable on 2026-12-09) |
| Email deliverability (codes land in spam) | users cannot verify or reset | own domain with SPF, DKIM and DMARC at the provider; plain-text plus simple HTML mails |
| Prisma does not model CHECK constraints | constraint lost in a later migration | constraints in SQL migrations, covered by repository integration tests |
| Maestro cannot run in Docker | E2E regressions slip through clan validation | no acceptance criterion depends only on Maestro; flows run locally before each release |
| Automated a11y checks cover only part of WCAG 2.1 AA; no manual screen-reader, font-scale or landscape check per ticket (Kübra, 2026-12-10) | a11y defects (reading order, focus, announcements, layout at 200 % font, landscape, comprehensibility) reach `main` unnoticed until the audit; BFSG non-conformance if the audit is skipped | one manual a11y audit before the first release is mandatory and blocks it; its results form `docs/accessibility.md`; strict automated checks in every UI ticket (§7); findings become TDD bug tickets |
| Large Must scope (B-01..B-10, B-14..B-17); no effort estimate (backlog D11) | delay | cut order in the backlog; estimate after the first tickets |
| Push (M2b) needs a development build (no remote push in Expo Go on Android since SDK 53), an FCM credential and the paid Apple account; delivery cannot be tested headless in Docker | M2b slips if accounts or builds are late; a push bug reaches `main` unnoticed | developer accounts in M0 (track S step 1); first dev build with `expo-notifications` right after M2; ticket ACs test token registration, content-free payload and Expo ticket/receipt handling with a fake adapter; real delivery goes into the pre-release audit (question to Kübra, see feature design `notifications`) |
| EAS free plan: 15 builds per platform per month, low-priority queue | test builds for stakeholders, dev builds and the SDK upgrade compete for the quota; a queue wait delays a release | build only when needed (no build per ticket); watch the quota; paid plan only by Kübra's decision |
| No hosted API before M5 (D25, supersedes the earlier split of B-14) | stakeholders and testers cannot use the app before M5; real mail delivery (SPF/DKIM/DMARC, Brevo limits) is untested until then | accepted by Kübra; demos on simulators/developer devices against the local API; mail behind a port with a local file outbox (ADR 2026-12-11), switch to SMTP is configuration only; Google's 14-day closed test therefore starts no earlier than M5 (plan time for it) |
| Google closed test for new personal accounts: at least 12 testers opted in for 14 days in a row; only Android testers with a Google account count | production access blocked; with 15 to 20 testers in total the number may fall below 12 Android users | recruit at least 15 Android testers (20 is safer) in addition to any iOS testers; start right after M2 and keep the 14 days running; plan time for a repeat (question to Kübra) |
| Private-person store accounts publish personal data: Apple shows the legal name as seller; the Apple support URL must show a postal address, email and phone; an EU trader declaration shows address and phone on both stores; the German imprint needs name, address and email | Kübra's name and address become public | decision by Kübra before account creation (backlog D12), see knowledge note; one contact data set used on all pages |
| Google requires a web page where users request account deletion, and acceptance of terms before posting content | rejection in review if missing | one page on the static site (deletion request path, names the app); terms acceptance in the sign-up consent of B-01; terms text in B-15 (question to Kübra) |
| Expo SDK upgrades 3×/year | drift | planned chore ticket per SDK release |
| TypeScript pinned to `~6.0` (deviation, reported by backend-developer 2026-12-09): typescript-eslint and ts-jest do not support TS 7 yet | lagging behind the current major; a later jump is bigger | keep the pin; chore ticket to move to TS 7 once typescript-eslint and ts-jest support it |
| Prisma pinned to `^7.10.1` (deviation, reported by backend-developer 2026-12-09): `latest` on npm is `8.0.0-rc` | an unpinned install would pull a release candidate | keep the pin (matches "Prisma ORM 7" in the ADR); upgrade to 8 only after a stable release, as its own ticket |
| API Jest depends on Node's still-experimental `--experimental-vm-modules` to load ESM-only NestJS 12 ([ADR 2026-12-11](shared/decisions/2026-12-11-api-module-format-and-jest.md)) | a Node minor could change vm-module behaviour and break API tests (never the built app); `npx jest` without the flag fails | Node major pinned (`.nvmrc`, `node:26`); always run tests through the npm scripts; drop the flag when Node unflags vm modules; revisit "API as ESM" by ADR if the stack moves to ESM |
| API build with `tsc`, not the Nest CLI (deviation, reported by backend-developer 2026-12-09) | Nest CLI features (e.g. Swagger CLI plugin, asset copying) are not available automatically | assets and OpenAPI metadata handled explicitly (decorators, build step); revisit only if a requirement needs the Nest CLI, then decide by ADR |
| `clan` validation uses one shared PostgreSQL container for all projects (Compose project `agentic-shared`), not a per-project `postgres:18` as in §5 (deviation, reported by backend-developer 2026-12-09) | a project needing another PostgreSQL major conflicts with the shared container; tests could run against a different version than production (18) | check the shared container's major is 18 before validation; one database per ticket (`ticket_<id>`) keeps data separate; if versions diverge, give GymBros its own validation Postgres in `.agentic/docker/` |
