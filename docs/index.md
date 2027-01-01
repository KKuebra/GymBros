# Docs index — GymBros

Read this map first, then open only the section you need. Anchors are GitHub-style.
Whoever adds or restructures a document under `docs/` updates this file in the same change.

## Product and scope

**[backlog.md](backlog.md)** — what GymBros is, MVP scope, Kübra's product decisions (PO).
- [Problem and frame](backlog.md#problem-and-frame): concept, platform, EU hosting, 18+, Wellpass rules.
- [Decisions by Kübra](backlog.md#decisions-by-kübra): D1–D15 (display name, levels, Wellpass, success measure, start size, sign-in, push in MVP, posts, operations and publishing items, no estimate, store accounts, store fees, testers, **D15 working mode: no Stage A gates in the MVP**, **D25: no hosted server, domain or Brevo before M5; API local/Docker only until then**).
- [Team decisions under D15](backlog.md#team-decisions-under-d15): D16–D24 (terms at sign-up, operations order, tester count, onboarding order, birth date, account scope, level scale, display name and photo, gym data).
- [Backlog](backlog.md#backlog): B-01..B-17 with priority, status and feature folder.
- [Must share and cut-first order](backlog.md#must-share-and-cut-first-order): what to drop first if time runs short.
- [Budget risks](backlog.md#budget-risks-20-eurmonth): cost drivers for the 20 EUR/month budget.
- [Open questions](backlog.md#open-questions): what is still asked to Kübra (A public personal data; B was answered as D25) and the start-gym names as input.
- [Not in MVP](backlog.md#not-in-mvp-wont-now): out of scope with revisit triggers.
- [Assumptions](backlog.md#assumptions): numbered assumptions 1–17 (unconfirmed unless stated).

**[roadmap.md](roadmap.md)** — milestone overview M0..M2b..M5 (MVP) and M6 (after MVP), plus store-publishing track S: features per milestone, order, demo result; schedule open (PO). Track S carries the store-rule findings (resolved "to verify" points, new dependencies).

## Architecture and decisions

**[architecture.md](architecture.md)** — living architecture, accepted rev. 2, updated 2026-12-10 for backlog v0.6 (architect).
- §1 [Goals and constraints](architecture.md#1-goals-and-constraints): quality goals, budget, platforms.
- §2 [System context](architecture.md#2-system-context): app, API, DB, Brevo, Expo Push; external processors.
- §3 [Building blocks](architecture.md#3-building-blocks): monorepo layout, feature slugs (incl. `operations`, `legal-pages`, `store-listing`, `support-contact`), layer rules.
- §4 [Key runtime flows](architecture.md#4-key-runtime-flows): auth (sign-up, verify, sign-in, reset, rate limits, Argon2id), match/chat, photos, report/auto-hide.
- §5 [Deployment](architecture.md#5-deployment): local, clan validation, nothing hosted before M5 (D25), Hetzner CPX12 from M5, releases, backups and restore test, production API for reviewers.
- §6 [Cross-cutting concepts](architecture.md#6-cross-cutting-concepts): errors, config, logging, security, visibility, i18n, IDs, API, a11y.
- §7 [Test strategy](architecture.md#7-test-strategy): test levels, validation commands, no manual tests in tickets, pre-release a11y audit, BFSG and auth test rules.
- §8 [Decisions](architecture.md#8-decisions): ADR index.
- §9 [Running costs, limits and risks](architecture.md#9-running-costs-limits-and-risks): monthly cost, capacity, levers, risk table (incl. push dependencies, EAS build quota, Google tester rule, public personal data, scaffold deviations).

**[features/app-store-release/design.md](features/app-store-release/design.md)** — App Store release DE+TH: safety (report, block, moderation, deletion, terms), OSM gym catalog, country/time zone, DE/EN, review demo; API contract and ticket cut GB-027..GB-050 (draft 2026-12-28, waiting for Kübra). Feature ADRs in `features/app-store-release/decisions/` (OSM import, report storage and retention, review demo in a hidden gym).

**[features/app-store-release/legal-review.md](features/app-store-release/legal-review.md)** — Kübra's checklist for the terms and privacy pages: each statement with source and implementing ticket, open items before publishing, rules for later changes.

**[shared/decisions/2026-12-28-user-rate-limit-clock-storage.md](shared/decisions/2026-12-28-user-rate-limit-clock-storage.md)** — ADR: `@UserRateLimit` counts per user and route in its own fixed-window storage on the injected `Clock`, separate from `@AuthRateLimit` (proposed, GB-051).

**[shared/decisions/2026-12-28-moderation-email-and-ops-scripts.md](shared/decisions/2026-12-28-moderation-email-and-ops-scripts.md)** — ADR: one email per report to Kübra, decisions via operator CLIs over SSH (`infra/scripts/ops.sh`), no admin app (proposed).

**[shared/decisions/2026-12-28-gym-country-and-time-zone.md](shared/decisions/2026-12-28-gym-country-and-time-zone.md)** — ADR: country only on gyms, time zone from a per-country constant, Wellpass Germany only by CHECK, 18+ stays Berlin (proposed).

**[shared/decisions/2026-12-28-app-language-and-user-locale.md](shared/decisions/2026-12-28-app-language-and-user-locale.md)** — ADR: app language DE/EN from the device (`expo-localization`, approval pending), `users.locale` for emails (proposed).

**[shared/decisions/2026-12-11-mail-port-and-local-outbox.md](shared/decisions/2026-12-11-mail-port-and-local-outbox.md)** — ADR: `Mailer` port, local `.eml` file outbox in development until M5, SMTP (Brevo) from M5, fake mailer in tests (proposed, team under D15).

**[shared/decisions/2026-12-11-access-token-session-check.md](shared/decisions/2026-12-11-access-token-session-check.md)** — ADR: the global auth guard checks the session (`sid`) on every request, so sign-out, password reset/change and deletion end access at once (proposed, team under D15).
**[shared/decisions/2026-12-11-api-module-format-and-jest.md](shared/decisions/2026-12-11-api-module-format-and-jest.md)** — ADR: API stays CommonJS; Jest loads ESM-only NestJS 12 via `--experimental-vm-modules`, `reflect-metadata` via `setupFiles` (accepted, from GB-001).

**[shared/decisions/2026-12-10-no-manual-tests-in-tickets.md](shared/decisions/2026-12-10-no-manual-tests-in-tickets.md)** — ADR: no manual tests in tickets, one manual a11y audit before release (accepted).

**[shared/decisions/2026-12-09-tech-stack.md](shared/decisions/2026-12-09-tech-stack.md)** — ADR: stack, hosting, auth, test strategy (accepted).
- [Options](shared/decisions/2026-12-09-tech-stack.md#options): A app, B backend, C auth, D photos, E hashing, F email.
- [Decision](shared/decisions/2026-12-09-tech-stack.md#decision): Expo SDK 58, NestJS, Node 26, PostgreSQL 18, Prisma 7, Hetzner, Brevo.
- [Consequences](shared/decisions/2026-12-09-tech-stack.md#consequences): ops work, auth scope, photo disk limit, budget.
- [Libraries and tools](shared/decisions/2026-12-09-tech-stack.md#libraries-and-tools-approved-by-kübra-on-2026-12-09): **approved package list** (check before adding any dependency).
- [Addendum](shared/decisions/2026-12-09-tech-stack.md#addendum-2026-12-09--approvals-and-scaffold-deviations): extra approvals, TS/Prisma pins, `tsc` build, shared validation Postgres.
- [Answered questions](shared/decisions/2026-12-09-tech-stack.md#answered-questions-revision-2-answered-by-kübra-on-2026-12-09): breached-password check, staggered launch, Brevo footer.

## Design

**[styleguide.md](styleguide.md)** — visual contract for the app, approved v1.1 (UX).
- §0–§1 [Brand palette](styleguide.md#1-brand-palette-raw-values-never-used-directly-in-components): black, white, yellow `#FFE600` (provisional).
- §2 [Semantic tokens](styleguide.md#2-semantic-tokens-dark-theme-the-only-theme-in-the-mvp): the only colour names components may use.
- §3 [Contrast pairs](styleguide.md#3-contrast-pairs-wcag-21-text-451-large-text-31-ui-components-31): calculated ratios, forbidden pairs.
- §4 [Rule for yellow](styleguide.md#4-rule-for-yellow-approved-by-kübra-2026-12-09): one yellow action per screen, dark theme only.
- §5 [States](styleguide.md#5-states-never-by-colour-alone): pressed, focus, selected, disabled, error, loading.
- §6 [Typography](styleguide.md#6-typography-direction): system font, scale, 200 % scaling, titles.
- §7 [Spacing, shape, motion](styleguide.md#7-spacing-shape-motion): space, radius, 48 touch target, motion.
- §8 [Logo, app icon and splash](styleguide.md#8-logo-app-icon-and-splash-decision-by-kübra): logo unchanged, file `apps/Logo.jpeg`.
- §10 [Component inventory](styleguide.md#10-component-inventory): shared UI components (empty so far).
- §11 [Layout reference](styleguide.md#11-layout-reference-kübras-draft): patterns taken from Kübra's draft and their adaptation.

## Reference material

**[shared/reference/jim-bro.html](shared/reference/jim-bro.html)** — Kübra's clickable draft "Jim Bro". Reference for layout, components and interaction patterns only; colours, fonts, name and scope come from the styleguide and backlog D1 to D7. Inventory and accessibility conflicts: styleguide §11.

## Knowledge

**[shared/knowledge/store-publishing-rules.md](shared/knowledge/store-publishing-rules.md)** — Apple and Google store rules checked against official docs (2026-12-10), one URL per statement.
- Support URL, privacy policy URL, public data of a private-person account, trader status, Google closed-test rule (12 testers, 14 days), account deletion, user-generated content, fees, tester channels, German imprint.

**[shared/knowledge/expo-eas-and-push-limits.md](shared/knowledge/expo-eas-and-push-limits.md)** — EAS free plan (builds, submit), Expo push cost and prerequisites.

**[shared/knowledge/expo-app-setup.md](shared/knowledge/expo-app-setup.md)** — app tooling findings (TypeScript 6 `types`, jest-expo, RNTL 14 async render, React Native `URL`, typed lint on snippets).

**[shared/knowledge/api-jest-esm-nestjs.md](shared/knowledge/api-jest-esm-nestjs.md)** — API Jest with ESM-only NestJS 12: flag, `reflect-metadata` setup, `.js` mapper for the Prisma client, error messages and fixes.

**[shared/knowledge/nestjs-throttler-rate-limits.md](shared/knowledge/nestjs-throttler-rate-limits.md)** — `@AuthRateLimit` vs. `@UserRateLimit`: how to apply it, guard order, `Retry-After` path, default-storage block pitfall, `ThrottlerGuard` subclass gotchas, testing with `Clock` and `trust proxy`.

**[shared/knowledge/prisma-cross-module-transactions.md](shared/knowledge/prisma-cross-module-transactions.md)** — `TransactionRunner`: forgotten `tx`, caught errors inside a transaction, idempotent inserts, pair lock, rollback tests.

**[shared/knowledge/keyset-cursor-paging.md](shared/knowledge/keyset-cursor-paging.md)** — paging with `limit` and `cursor`: timestamp precision, ties, shared helper, open bug with crafted cursors.

**[features/app-store-release/knowledge/safety-exclusions-and-blocks.md](features/app-store-release/knowledge/safety-exclusions-and-blocks.md)** — where blocks and hides take effect, known gaps, schema details for GB-036 and GB-037.

**[shared/knowledge/clan-run-evidence.md](shared/knowledge/clan-run-evidence.md)** — what headless clan phases cannot run, what `validate` covers, how to produce `evidence.md` in the validation container.

**[shared/knowledge/variant-a-in-react-native.md](shared/knowledge/variant-a-in-react-native.md)** — how styleguide §12 variant A is built in the app: gradient scrim, theme tokens, sport/level/goal display helpers, swipe gesture, liked lists.

**[shared/knowledge/shared-ui-kit-pitfalls.md](shared/knowledge/shared-ui-kit-pitfalls.md)** — what screens need to know about the shared UI kit: toast and modals, Android three-button limit, code point counter, open device checks.

**[shared/knowledge/google-places-pricing-and-terms.md](shared/knowledge/google-places-pricing-and-terms.md)** — Google Places API (New) prices, field-mask SKUs, session billing, EEA terms (only `place_id` storable), OSM/Nominatim/ODbL rules, gym coverage counts DE/TH (2026-12-28). Comparison: [features/app-store-release/gym-search-options.md](features/app-store-release/gym-search-options.md).

**[shared/knowledge/static-website.md](shared/knowledge/static-website.md)** — public site in `infra/site/`: Caddy URL→file mapping, CSP limits, DE/EN page pairs, how to add a page, `npm run test:site` and what it does not cover.

**[features/app-store-release/knowledge/osm-gym-import.md](features/app-store-release/knowledge/osm-gym-import.md)** — gym catalog from OSM: Overpass pitfalls, taking a new snapshot, matching curated clubs, seed and build behaviour.

## Getting started

**[onboarding.md](onboarding.md)** — productive in 30 minutes.
- §1 [Understand the product](onboarding.md#1-understand-the-product-5-min): what to read first.
- §2 [Set up](onboarding.md#2-set-up-10-min): install, DB, migrations, tests.
- §3 [Find your way in the code](onboarding.md#3-find-your-way-in-the-code-10-min): "you want to … look at" table.
- §4 [How work flows](onboarding.md#4-how-work-flows-5-min): Stage A/B, gates.

## Features (M1 Identity)

Each folder has `discovery.md`, `story.md` and `design.md` (no Kübra gate, D15; assumptions listed in each file). Previews and specs follow. Ticket IDs GB-003..GB-025; the shared M1 foundation tickets (GB-003..GB-008) are listed in the account design.
- **[features/account/discovery.md](features/account/discovery.md)** — B-01: sign-up, verification, sign-in/out, reset, 18+ gate, terms acceptance, deletion (UI).
- **[features/gym-list/discovery.md](features/gym-list/discovery.md)** — B-09: hand-maintained gym list as seed file, name and location label (no UI).
- **[features/gym-membership/discovery.md](features/gym-membership/discovery.md)** — B-02: choose gym, Wellpass checkbox, change later (UI).
- **[features/level-form/discovery.md](features/level-form/discovery.md)** — B-03: self-assessment in four categories, three described levels (UI).
- **[features/profile/discovery.md](features/profile/discovery.md)** — B-04: one mandatory photo, display name, own profile (UI).
- Designs (contract, data model, ticket cut): [account](features/account/design.md) (incl. shared foundations GB-003..GB-008), [gym-list](features/gym-list/design.md), [gym-membership](features/gym-membership/design.md), [level-form](features/level-form/design.md), [profile](features/profile/design.md) (incl. `media` module).

## Tickets (shared)

**[shared/tickets/GB-001/spec.md](shared/tickets/GB-001/spec.md)** — bug: API unit tests fail (NestJS 12 ESM-only vs. CommonJS Jest); blocks all API tickets.
- [Bug only: reproduction](shared/tickets/GB-001/spec.md#bug-only-reproduction): steps, failure 1 (ESM load), failure 2 (`reflect-metadata`).
- [Requirements](shared/tickets/GB-001/spec.md#requirements): three options to decide by ADR.
- [Acceptance criteria](shared/tickets/GB-001/spec.md#acceptance-criteria): AC-1..AC-6.

**[shared/tickets/GB-002/spec.md](shared/tickets/GB-002/spec.md)** — feature (draft): Expo app skeleton `apps/mobile` (workspace, theme, lint, placeholder screen, clan validation).
- [Assumptions](shared/tickets/GB-002/spec.md#assumptions): A1..A9 (shared constant, `mobile` workflow key, placeholder folder).
- [Requirements](shared/tickets/GB-002/spec.md#requirements): FR-1..FR-17, NFR-1..NFR-7.
- [Acceptance criteria](shared/tickets/GB-002/spec.md#acceptance-criteria): AC-1..AC-21 (all automated, no manual checks).

**M1 ticket specs GB-003..GB-025** — all `approved` under D15 (written 2026-12-11, requirements-engineer; Given/When/Then ACs traced to the story ACs, a11y and GDPR criteria, mocked-API frontend tickets).
- Shared foundations (`shared/tickets/`): [GB-003](shared/tickets/GB-003/spec.md) contract package · [GB-004](shared/tickets/GB-004/spec.md) problem details, correlation id, logging, throttling · [GB-005](shared/tickets/GB-005/spec.md) mail port and file outbox · [GB-006](shared/tickets/GB-006/spec.md) access-token guard · [GB-007](shared/tickets/GB-007/spec.md) app API client, session, guards, links config · [GB-008](shared/tickets/GB-008/spec.md) UI form kit.
- Account (`features/account/tickets/`): [GB-009](features/account/tickets/GB-009/spec.md) auth module · [GB-010](features/account/tickets/GB-010/spec.md) sign-up and verification · [GB-011](features/account/tickets/GB-011/spec.md) password reset and change · [GB-017](features/account/tickets/GB-017/spec.md) deletion · [GB-018](features/account/tickets/GB-018/spec.md) `GET /v1/me` · [GB-019](features/account/tickets/GB-019/spec.md) sign-up and verify screens · [GB-020](features/account/tickets/GB-020/spec.md) sign-in and reset screens · [GB-021](features/account/tickets/GB-021/spec.md) settings.
- Gym list: [GB-012](features/gym-list/tickets/GB-012/spec.md). Gym membership: [GB-013](features/gym-membership/tickets/GB-013/spec.md) API · [GB-022](features/gym-membership/tickets/GB-022/spec.md) screen. Level form: [GB-014](features/level-form/tickets/GB-014/spec.md) API · [GB-023](features/level-form/tickets/GB-023/spec.md) screen. Profile: [GB-015](features/profile/tickets/GB-015/spec.md) media · [GB-016](features/profile/tickets/GB-016/spec.md) profile API · [GB-024](features/profile/tickets/GB-024/spec.md) setup screen · [GB-025](features/profile/tickets/GB-025/spec.md) own profile.

## Not created yet

- `features/<slug>/` for M2 and later (discovery, story, design, tickets, `decisions/`, `knowledge/`) — created per feature at discovery; slugs in architecture §3. More notes go into `shared/knowledge/` (clan `knowledge` phase).
- `accessibility.md` — BFSG conformance statement, due before the first release, based on the manual a11y audit (architecture §7).

Before asking a question: check `knowledge/` and `decisions/` of the feature and of `shared/`.
