# 2026-12-09 — Tech stack, hosting and test strategy for the GymBros MVP

> Product name **GymBros** (as in the logo; Kübra, 2026-12-09). Repository folder `GymBro` and
> npm scopes `@gymbro/*` are unchanged.

> Architecture Decision Record. Spans all features, therefore in `docs/shared/decisions/`.
> File name follows the date convention of KübrasClan (the brief suggested `0001-tech-stack.md`;
> date-based names avoid number clashes between parallel `clan` runs).

## Status
**accepted** — approved by Kübra on 2026-12-09 (revision 2). Approved together: the MVP scope
(`docs/backlog.md` v0.5), this stack, running costs of ~15.27 EUR gross per month and all
libraries and services in the approval list below, **except** the npm package `argon2` (fallback
only, needs its own approval if ever used). From now on this ADR is immutable; changes need a new
ADR that supersedes it.

Revision 2 applies Kübra's answers to the first proposal (not yet accepted, so edited in place):
1. Login with **email + password** (C4) instead of the recommended email one-time code (C1);
   Kübra knows the extra work (hashing, reset, brute-force protection).
2. **Expo Push** with content-free payloads accepted; the DPA is under review.
3. Hosting location **Helsinki**, server CPX12 (9.99 EUR net).
4. Kübra pays privately: the **budget of 20 EUR is gross**.
5. Start size 3 gyms, ~200 users (backlog D5) as the sizing basis.

## Context

GymBros is a "Tinder for training partners": members of the same gym swipe each other, match,
chat 1:1 in real time and post training photos visible to their own gym only (Wellpass users
see all gyms and are shown in all gyms). Source: `docs/backlog.md` (v0.4 when proposed; v0.5
approved together with this ADR).

Fixed constraints:
- Native app for iOS and Android with **React Native**; no web app.
- **EU hosting, GDPR**: photos, chat, birth date / 18+ check are personal data.
- **Operating budget 20 EUR/month gross** (paid privately, no VAT deduction) without app-store
  fees; sized for **3 gyms and ~200 users** at launch.
- **BFSG / EN 301 549 / WCAG 2.1 AA** mandatory.
- Tests: Jest + React Native Testing Library + Maestro for the app; Jest + supertest against a
  real PostgreSQL for an own API. Bugs always TDD.
- Every `clan` ticket is validated in **Docker** (lint, types, tests).
- Kübra knows Node.js, Python, Go, Java/Spring. A BaaS is allowed if lock-in and EU region are assessed.
- Must features: account with 18+ gate and deletion, gym from a list + Wellpass flag, level
  self-assessment in 4 categories, profile with one photo, swipe with sport/level filter,
  match + real-time 1:1 chat, photo posts per gym, report/block/auto-hide at 3 reporters with
  manual decision by Kübra, hand-maintained gym list. Should: push on match and message.
- Out of MVP: external image filter, geolocation, web app, payments.

All facts below were checked against official docs and price pages on 2026-12-09 (sources at the end).

## Options

### A. App: React Native with or without Expo

1. **Expo (managed workflow, Continuous Native Generation, Expo Router, EAS Build)**
   — pro: officially recommended by React Native for new apps ("we recommend using a Framework",
   Expo named); file-based routing; SDK modules for camera/picker, secure storage, notifications,
   image; iOS builds in the cloud without own build Mac setup (free tier 15 iOS + 15 Android
   builds); `jest-expo` preset for Jest. / contra: SDK upgrade cadence (3 per year) must be
   followed; some native libraries need a development build (`expo-dev-client`).
2. **Bare React Native CLI** — pro: full control of native projects. / contra: the React Native
   docs say you then "write your own solutions" or piece together a framework skeleton yourself;
   native projects must be maintained by hand; more work, no requirement needs it.

### B. Backend

1. **Own API: Node.js + NestJS + PostgreSQL + Socket.IO, self-hosted on one EU VPS (Hetzner) with Docker Compose**
   — pro: same language (TypeScript) in app and API, shared types in one monorepo; matches
   Kübra's test rules exactly (Jest + supertest + real PostgreSQL); NestJS has first-class
   WebSocket gateways (Socket.IO) for the chat; full data control in a German company's EU data
   centre; no vendor lock-in (Postgres, Docker, S3-compatible later); fits the budget.
   / contra: we operate the server, database, backups and TLS ourselves; auth flows are built by us.
2. **Supabase (BaaS: Postgres, Auth, Storage, Realtime) in eu-central-1 Frankfurt**
   — pro: auth, storage and realtime included; Postgres underneath (medium lock-in, open source,
   self-hostable). / contra: free plan pauses after 1 week of inactivity and has **no backups**,
   so not fit for production; **Pro costs from $25/month incl. one Micro compute**, already above
   the 20 EUR budget; runs on AWS (US parent company, CLOUD Act exposure); authorisation logic
   moves into Row Level Security policies, which do not fit the Jest + supertest test rule.
3. **Firebase** — pro: mature auth, push, storage. / contra: highest lock-in (Firestore is
   proprietary NoSQL, no relational constraints for match/block/report rules); Google as US
   processor for all data; does not fit "real PostgreSQL" tests.
4. **Appwrite Cloud** — not assessed in depth: the pricing page did not show plan limits or EU
   regions on 2026-12-09; same structural contra as Supabase (logic in the BaaS, not testable
   with supertest).
5. **Other own-API languages (Go, Python, Spring)** — pro: Kübra knows them. / contra: second
   language next to the TypeScript app, no shared contract types; Spring needs more RAM, which
   costs money on the small server.

### C. Authentication

1. **Email one-time code (passwordless), built in the NestJS API**, short-lived JWT access token
   plus rotating refresh token, tokens in `expo-secure-store` — pro: no password storage, no
   reset flow, small attack surface, cheap (email via EU provider free tier); UX common in
   mobile apps. / contra: we own the auth code (must follow OWASP ASVS strictly); deviates from
   the team default "use a proven OIDC provider"; every sign-in needs an email round trip.
   (Architect's recommendation in revision 1; not chosen by Kübra.)
2. **Managed OIDC provider (Zitadel Cloud, EU data residency)** — pro: proven IdP, PKCE flow per
   `security` skill. / contra: free plan capped at 100 daily active users, next plan $100/month
   (budget cliff); custom domain only on the paid plan (login page on a foreign domain).
3. **Self-hosted Keycloak/Zitadel on the VPS** — pro: proven IdP, no cliff. / contra: needs
   more RAM than the budget server offers; one more service to operate and theme accessibly.
4. **Email + password, own implementation in the NestJS API** (same token handling as option 1)
   — pro: familiar sign-in without waiting for a mail; works with password managers; mail is
   only needed for verification and reset, so far fewer mails than option 1. / contra: password
   hashing, email verification, reset flow and credential-stuffing protection on top of
   everything in option 1; passwords reused from other services are a takeover risk; deviates
   from the "proven IdP" default. **Chosen by Kübra.**

### D. Photo storage

1. **Local disk of the VPS behind a storage port, delivered through the API with an auth check**
   — pro: no extra cost; gym-only visibility enforced by the API on every image request;
   included in server backups. / contra: limited by disk (40 GB); one server.
2. **Hetzner Object Storage (S3)** — pro: 1 TB included, scales. / contra: 6.49 EUR/month net
   base price; with server and backups the total exceeds 20 EUR gross today.

### E. Password hashing (follows from C4)

OWASP Password Storage Cheat Sheet: Argon2id first choice (minimum m = 19 MiB, t = 2, p = 1,
or equivalent pairs), scrypt if Argon2id is unavailable, bcrypt only for legacy systems
(72-byte limit), PBKDF2 only for FIPS-140.

1. **Argon2id via built-in `node:crypto` (`crypto.argon2()`, Node.js 26)** — pro: no extra
   dependency or native build in Docker; OpenSSL-based; optional `secret` parameter for a
   pepper. / contra: returns raw bytes, so we write ~30 lines to encode/parse the PHC string and
   compare with `timingSafeEqual`; added in v24.7.0 as experimental (stability 1), the v26 docs
   carry no separate marker (module stability 2 "Stable").
2. **Argon2id via the npm package `argon2`** — pro: widely used, PHC encode/verify built in. /
   contra: one more native dependency (prebuilt binaries, must match the Docker base image).
3. **bcrypt** — contra: OWASP lists it for legacy systems only; 72-byte input limit.

### F. Transactional email (now required for sign-up and reset)

1. **Brevo free plan** (Sendinblue SAS, FR) — pro: transactional via SMTP relay and API
   included, 300 emails/day (≈ 9,000/month), 0 EUR. / contra: "Sent with Brevo" footer on free
   plan mails; daily cap; help-center pages could not be fetched on 2026-12-09 (limits taken from
   Brevo's product pages and secondary sources), to verify in the account.
2. **Scaleway Transactional Email** (Scaleway SAS, FR) — pro: EU-owned; Essential plan without
   monthly fee, 300 emails/month free, then 0.25 EUR net per 1,000 (≈ 0.30 EUR gross); no daily
   cap; no branding found. / contra: a few cents per month; another Scaleway account.
3. **Mailgun / SendGrid / Postmark** — contra: US companies (CLOUD Act), no advantage at this volume.

## Decision

- **App: Expo** (SDK 58, React Native 0.88, released 2026-10-15) with Expo Router, TypeScript
  strict, development builds via `expo-dev-client`, EAS Build/Submit on the free plan. Web
  platform not configured.
- **Backend: own API in TypeScript with NestJS** (current major per docs.nestjs.com) on
  **Node.js 26 LTS**, **PostgreSQL 18** (18.7; 19.0 only three weeks old), **Prisma ORM 7**
  (NestJS-documented; CHECK constraints and partial indexes via hand-edited SQL in
  `prisma migrate dev --create-only`), **Socket.IO** via `@nestjs/platform-socket.io` for the
  chat, REST + OpenAPI (`@nestjs/swagger`) for everything else.
- **Monorepo with npm workspaces**: `apps/mobile`, `apps/api`, `packages/shared` (contract types
  and constants only).
- **Auth: email + password (C4), decided by Kübra**, built in the API `auth` module; this ADR
  explicitly accepts the deviation from the "proven IdP" default because of budget and RAM (C2,
  C3). Scope: sign-up with email verification by 6-digit code, sign-in, forgot password by
  6-digit code, change password, refresh-token rotation, sign-out. Baseline OWASP ASVS 5.0
  level 1 for V6 plus 6.2.9 (64+ characters allowed). Flow and rules: `docs/architecture.md` §4.
- **Password hashing: Argon2id (E1)** with m = 19 MiB, t = 2, p = 1 (OWASP minimum), PHC string
  in the database, rehash on sign-in when parameters change, built-in `node:crypto` behind a
  `PasswordHasher` interface. If `crypto.argon2()` fails in the Docker validation or turns out
  to be experimental in Node 26, the adapter switches to the npm package `argon2` (E2) without
  changing callers. `argon2` is **not approved**: the switch needs Kübra's separate library
  approval first; until then a failure blocks the ticket and is escalated.
- **No breached-password check in the MVP** (Kübra, 2026-12-09): no Have I Been Pwned lookup;
  the bundled common-password list covers ASVS level 1. Revisited after launch.
- **Brute-force protection:** `@nestjs/throttler` (in-memory, one API process) per IP and per
  email, progressive limits instead of hard lockout, same response and timing for unknown
  emails, bundled list of the 10,000 most common passwords (data file in the repo, MIT-licensed
  source such as SecLists, no library).
- **Hosting: one Hetzner Cloud server CPX12 in Helsinki (HEL1)**, decided by Kübra, 9.99 EUR net
  = 11.89 EUR gross; Docker Compose with Caddy (TLS), API, PostgreSQL. Hetzner Backups (daily,
  7 slots) plus a nightly `pg_dump` before the backup window. CX23 stays only a cost lever.
- **Photos: local disk (D1)** behind a storage interface, so moving to S3 later is one adapter.
  The API re-encodes every upload with `sharp` (strips EXIF incl. GPS, fixed max size, thumbnail).
- **Email: Brevo free plan (F1)** via SMTP for verification codes, reset codes and security
  notices, behind a `Mailer` adapter. The "Sent with Brevo" footer is accepted for the MVP
  (Kübra, 2026-12-09). Fallback without code changes outside the adapter: Scaleway
  Transactional Email (F2), ≤ 0.30 EUR gross per month at the start size.
- **Launch: staggered** (Kübra, 2026-12-09): the three gyms open on different days so
  verification mails stay below Brevo's 300 per day.
- **Push (Should): Expo Push Service** (free), accepted by Kübra with content-free payloads (no
  names, no message text); DPA under review. Switch to direct FCM/APNs is possible with
  `getDevicePushTokenAsync` if the DPA is not acceptable.
- **Moderation and gym list:** no separate admin product. Admin role on the user; admin screens
  inside the app for reports/hidden content; the gym list is a versioned seed file in the repo
  applied on deploy.
- **Test strategy:** see `docs/architecture.md` §7. Docker validation covers lint, type check,
  Jest (app and API) and API integration tests against PostgreSQL 18; Maestro and screen-reader
  checks run locally on macOS and are recorded in `test-report.md`.

Why: option B1 is the only one that meets the budget, the EU requirement with an EU-owned
provider, and Kübra's test rules at the same time, with one language across the stack and no
lock-in. Expo is the path the React Native docs recommend and removes native build work that no
requirement needs.

## Consequences

- Easier: one language and shared types; every rule (gym visibility, blocks, auto-hide) lives in
  one service layer and is tested with supertest against real Postgres; moving hosts is a Docker
  Compose move.
- Harder: we operate the server (OS updates, Docker, Postgres upgrades, backup restores). One
  server is a single point of failure; no staging environment in the budget.
- Auth is our code and larger than in revision 1: password hashing, email verification, reset,
  change password, rate limits per email and IP, no account enumeration, refresh-token rotation
  with reuse detection, sign-out revokes, reset revokes all sessions. Expect roughly two more
  backend tickets and two more app screens (forgot/reset password, change password) in the
  `account` feature. Security review on every auth ticket.
- The account is only as safe as the user's mailbox (reset by email) and the user's password
  choice (reuse); no MFA in the MVP. Accepted for the MVP.
- Email becomes critical for sign-up and reset: deliverability needs an own domain with SPF,
  DKIM and DMARC; the mail-sending endpoints are rate-limited so nobody can burn the daily quota.
- App Store review: the demo account is a normal verified account with a password; the
  special fixed-code reviewer account from revision 1 is no longer needed. Sign in with Apple
  is not required because no third-party login is offered (App Store Review Guideline 4.8).
- Photos are capped by disk: ~25 GB usable for media ≈ 80,000 photos at ~300 KB (full + thumbnail).
  At ~200 users that is ~8 years (expected) or ~32 months (pessimistic). Disk usage is
  monitored; levers in `architecture.md` §9.
- Budget: ~15.27 EUR/month gross (server 11.89, backups 2.38, domain ~1.00), ~4.7 EUR headroom
  to 20 EUR gross; see `architecture.md` §9. The start size uses well under half of every
  resource.
- Push via Expo adds a US processor (Expo) next to Apple/Google; payloads carry no message text
  or names; the DPA review is a precondition for releasing B-10.
- Expo SDK upgrades three times a year are planned work (chore tickets).
- Prisma does not model CHECK constraints in its schema; they live in SQL migrations and must be
  covered by repository integration tests.

## Libraries and tools (approved by Kübra on 2026-12-09)

Everything in this list is approved, **except** the npm package `argon2`, which is listed as a
fallback only and needs a separate approval before it is installed. Changes in revision 2 are marked **[changed]** or **[new]**; everything else is unchanged.

App (`apps/mobile`, installed with `npx expo install`) — no change; password fields use React
Native's `TextInput` with `secureTextEntry`, `textContentType` and `autoComplete`:
- `expo` (SDK 58), `expo-router`, `react-native-safe-area-context` — framework and routing
- `expo-dev-client` — development builds (push on Android, native modules)
- `@tanstack/react-query` — server state
- `expo-secure-store` — tokens
- `expo-image-picker`, `expo-image-manipulator`, `expo-image` — photo capture, resize, cached display
- `expo-notifications` — push (Should)
- `socket.io-client` — real-time chat
- `react-native-gesture-handler`, `react-native-reanimated` — swipe gesture (with button alternatives)
- `i18next`, `react-i18next` — i18n keys
- Dev: `jest-expo`, `@testing-library/react-native`; tool: Maestro CLI

API (`apps/api`):
- `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/config`, `@nestjs/swagger`,
  `@nestjs/terminus`, `@nestjs/jwt`, `@nestjs/websockets`, `@nestjs/platform-socket.io`
- `@nestjs/throttler` — **[changed: purpose]** rate limits now also per email on sign-in,
  sign-up, verification and password reset (custom tracker), not only per IP
- `class-validator`, `class-transformer` — DTO validation
- `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg` — database access and migrations
- `helmet` — security headers
- `sharp` — image re-encoding, EXIF removal
- `nodemailer` — **[changed: purpose]** SMTP for verification codes, reset codes and security
  notices (no longer login codes); provider-neutral, also works with Scaleway TEM
- `expo-server-sdk` — push
- **[new, no package]** password hashing with the built-in `node:crypto` `argon2()` (Node.js 26).
  Fallback only if it fails validation: npm package `argon2` (**not approved**; needs separate
  approval)
- **[new, data file, no package]** list of the 10,000 most common passwords (e.g. from SecLists,
  MIT licence), checked into `apps/api` as a static file
- Dev: `@nestjs/testing`, `supertest`, `socket.io-client` (gateway tests)
- **[added 2026-12-09, approved by Kübra]** runtime peers of NestJS: `reflect-metadata`, `rxjs`
- **[added 2026-12-09, approved by Kübra]** Dev: `ts-jest` (Jest transform for the API),
  `@types/node`, `@types/jest`, `@types/supertest` — needed by the API scaffold so that Jest and
  NestJS run

Infrastructure: Docker images `node:26`, `postgres:18`, `caddy`; services Hetzner Cloud
(**[changed]** fixed to CPX12 in Helsinki), Brevo (**[changed: purpose]** now required for
sign-up and reset), Expo (EAS, Push). **[new, fallback only]** Scaleway Transactional Email, used
only if Brevo's limits or footer are not acceptable.

Already part of the approved team setup: TypeScript, ESLint (+ typescript-eslint, react-hooks),
Prettier, Jest.

## Addendum 2026-12-09 — approvals and scaffold deviations

Recorded after acceptance; the decision itself is unchanged.

- **Additional libraries approved by Kübra:** `ts-jest`, `reflect-metadata`, `rxjs`,
  `@types/node`, `@types/jest`, `@types/supertest` (listed above).
- **Open risks / deviations reported by the backend-developer (API scaffold):**
  1. TypeScript pinned to `~6.0`, because typescript-eslint and ts-jest do not support TS 7 yet.
     Upgrade as a chore ticket once both support it.
  2. Prisma pinned to `^7.10.1` (`latest` on npm is `8.0.0-rc`); consistent with "Prisma ORM 7"
     above. Upgrade to 8 only after a stable release, as its own ticket.
  3. The API is built with `tsc`, not the Nest CLI. Nest CLI features (Swagger CLI plugin,
     asset copying) are not used implicitly; a switch needs a requirement and a new ADR.
  4. `clan` validation uses one PostgreSQL container shared by all projects (Compose project
     `agentic-shared`) instead of a per-project `postgres:18`. Other projects needing a different
     PostgreSQL major can conflict, and tests may run against a version other than production
     (18). Mitigation: verify the shared container runs PostgreSQL 18; if not, give this project
     its own validation database in `.agentic/docker/`.

Details and mitigations: `docs/architecture.md` §9 risks.

## Addendum 2026-12-11 — @types/nodemailer

Recorded after acceptance; the decision itself is unchanged.

- **Additional library approved by Kübra on 2026-12-11:** `@types/nodemailer` (devDependency,
  types only) for the `Mailer` port, see `docs/shared/decisions/2026-12-11-mail-port-and-local-outbox.md`.

## Addendum 2026-12-11 — @axe-core/cli

Recorded after acceptance; the decision itself is unchanged.

- **Additional dev-only tool approved by Kübra on 2026-12-11:** `@axe-core/cli` (devDependency)
  for automated accessibility checks of the HTML previews under `docs/features/*/preview/`. It is
  never shipped in the app.
## Addendum 2026-12-11 — installed app packages (GB-002)

Recorded by the software-architect in the GB-002 review (spec FR-17, A10); the decision itself
is unchanged. Source: `docs/shared/tickets/GB-002/setup.md` and the AC-20 allowlist in
`apps/mobile/test/dependencies.test.ts`. Versions as installed (`package-lock.json`).

| Package | Version | Basis |
|---|---|---|
| `expo` | 58.1.2 | approved list (app) |
| `expo-router` | 58.0.35 | approved list (app) |
| `react-native-safe-area-context` | 5.11.1 | approved list (app) |
| `i18next` | 27.2.12 | approved list (app) |
| `react-i18next` | 18.0.3 | approved list (app) |
| `react` | 19.3.0 | required peer of `expo` / `react-native` (React Native with Expo) |
| `react-native` | 0.88.2 | required peer of `expo` (React Native with Expo) |
| `expo-constants` | 58.0.16 | required (non-optional) peer of `expo-router` |
| `expo-linking` | 58.0.17 | required (non-optional) peer of `expo-router` |
| `react-native-screens` | 4.31.0 | required (non-optional) peer of `expo-router` |
| `jest-expo` (dev) | 58.0.16 | approved list (app, dev) |
| `@testing-library/react-native` (dev) | 14.1.1 | approved list (app, dev) |
| `@types/react` (dev) | 19.3.3 | explicit approval by Kübra, 2026-12-10 (GB-002 spec A10) |
| `eslint-plugin-react-hooks` (dev) | 7.1.1 | approved team setup "ESLint (+ typescript-eslint, react-hooks)" |

Optional peers of `expo-router` (`react-native-gesture-handler`, `react-native-reanimated`,
`react-dom`, `react-native-web`, `@expo/ui`, …) are **not** installed. No root or
`packages/shared` dependency was added.

## Addendum 2026-12-15 — @expo/vector-icons, datetimepicker, expo-linear-gradient

Recorded after acceptance; the decision itself is unchanged.

- **Additional libraries approved by Kübra on 2026-12-15** (app, `apps/mobile`):
  - `@expo/vector-icons` — tab bar and UI icons. Ships with Expo and works in Expo Go.
  - `@react-native-community/datetimepicker` — native date picker for the birth date in
    registration. Works in Expo Go; install via `npx expo install`.
  - `expo-linear-gradient` — dark photo scrim for text on photos (styleguide §12, variant A).
    Official Expo package, works in Expo Go; install via `npx expo install`.

## Addendum 2026-12-28 — expo-localization

Recorded after acceptance; the decision itself is unchanged.

- **Additional library approved by Kübra on 2026-12-28** (app, `apps/mobile`): `expo-localization`
  — read the device language for the DE/EN app language. Official Expo package; install via
  `npx expo install`. See [app language and user locale](2026-12-28-app-language-and-user-locale.md).

## Answered questions (revision 2, answered by Kübra on 2026-12-09)

1. **Breached-password check (ASVS 5.0 6.2.12, level 2)** against Have I Been Pwned:
   **not in the MVP.** The local common-password list covers level 1. Revisited after launch.
2. **Launch plan:** **staggered** — the three gyms start on different days, so verification
   mails stay under Brevo's 300 per day.
3. **"Sent with Brevo" footer in security mails:** **acceptable for the MVP.** Scaleway TEM
   (≤ 0.30 EUR gross/month) remains the fallback.

## Sources (checked 2026-12-09)

- React Native, "Get started" (framework recommendation): https://reactnative.dev/docs/environment-setup
- Expo SDK 58 changelog (RN 0.88, Node 22.13+/24.3+/26+): https://expo.dev/changelog/sdk-58
- Expo pricing (free: 15 Android + 15 iOS builds, 1,000 update MAU): https://expo.dev/pricing
- Expo push FAQ (free, 600/s, content not stored): https://docs.expo.dev/push-notifications/faq/
- Node.js releases (v26 LTS): https://nodejs.org/en/about/previous-releases
- PostgreSQL versioning (18.7, 19.0): https://www.postgresql.org/support/versioning/
- NestJS WebSocket gateways: https://docs.nestjs.com/websockets/gateways
- NestJS data integrations (TypeORM, Prisma, MikroORM, Sequelize, Drizzle): https://docs.nestjs.com/recipes/sql-typeorm
- Prisma customizing migrations (v7): https://www.prisma.io/docs/orm/prisma-migrate/workflows/customizing-migrations
- Drizzle constraints (v1.0.0-beta): https://orm.drizzle.team/docs/indexes-constraints
- Hetzner Cloud regular performance: https://www.hetzner.com/cloud/regular-performance
- Hetzner Cloud cost-optimized: https://www.hetzner.com/cloud/cost-optimized
- Hetzner billing FAQ (backups 20 % of server price): https://docs.hetzner.com/cloud/billing/faq/
- Hetzner Object Storage: https://www.hetzner.com/storage/object-storage
- Supabase pricing: https://supabase.com/pricing ; regions: https://supabase.com/docs/guides/platform/regions
- Zitadel pricing: https://zitadel.com/pricing
- Brevo free plan (300 emails/day): https://help.brevo.com/hc/en-us/articles/208589409 (HTTP 403
  on 2026-12-09, content via search snippets) and free-plan limits / "Sent with Brevo" footer:
  https://help.brevo.com/hc/en-us/articles/208580669
- Brevo email API, transactional on the free plan ("300 emails/day to start"): https://www.brevo.com/features/email-api/
- Scaleway Transactional Email pricing (Essential: 300 free/month, 0.25 EUR per 1,000):
  https://www.scaleway.com/en/transactional-email-tem/ and https://www.scaleway.com/en/pricing/managed-services/
- OWASP Password Storage Cheat Sheet (Argon2id m=19 MiB, t=2, p=1):
  https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- OWASP ASVS 5.0, V6 Authentication: https://github.com/OWASP/ASVS/blob/master/5.0/en/0x15-V6-Authentication.md
- Node.js `crypto.argon2()` (added v24.7.0): https://nodejs.org/api/crypto.html
- Hetzner CPX12 HEL1 (9.99 EUR excl. VAT, IPv4 incl., 20 TB): https://www.hetzner.com/cloud/regular-performance
- App Store Review Guideline 4.8 (Sign in with Apple only with third-party login): https://developer.apple.com/app-store/review/guidelines/#login-services
