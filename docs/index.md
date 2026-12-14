# Docs index — GymBros

Read this map first, then open only the section you need. Anchors are GitHub-style.
Whoever adds or restructures a document under `docs/` updates this file in the same change.

## Product and scope

**[backlog.md](backlog.md)** — what GymBros is, MVP scope, Kübra's product decisions (PO).
- [Problem and frame](backlog.md#problem-and-frame): concept, platform, EU hosting, 18+, Wellpass rules.
- [Decisions by Kübra](backlog.md#decisions-by-kübra): D1–D14 (display name, levels, Wellpass, success measure, start size, sign-in, push in MVP, posts, operations and publishing items, no estimate, store accounts, store fees, testers).
- [Backlog](backlog.md#backlog): B-01..B-17 with priority, status and feature folder.
- [Must share and cut-first order](backlog.md#must-share-and-cut-first-order): what to drop first if time runs short.
- [Budget risks](backlog.md#budget-risks-20-eurmonth): cost drivers for the 20 EUR/month budget.
- [Open questions](backlog.md#open-questions): store-rule findings that need Kübra's answer (public personal data, Google testers, terms text, API before first test build).
- [Not in MVP](backlog.md#not-in-mvp-wont-now): out of scope with revisit triggers.
- [Assumptions](backlog.md#assumptions): numbered assumptions 1–17 (unconfirmed unless stated).

**[roadmap.md](roadmap.md)** — milestone overview M0..M2b..M5 (MVP) and M6 (after MVP), plus store-publishing track S: features per milestone, order, demo result; schedule open (PO). Track S carries the store-rule findings (resolved "to verify" points, new dependencies).

## Architecture and decisions

**[architecture.md](architecture.md)** — living architecture, accepted rev. 2, updated 2026-12-10 for backlog v0.6 (architect).
- §1 [Goals and constraints](architecture.md#1-goals-and-constraints): quality goals, budget, platforms.
- §2 [System context](architecture.md#2-system-context): app, API, DB, Brevo, Expo Push; external processors.
- §3 [Building blocks](architecture.md#3-building-blocks): monorepo layout, feature slugs (incl. `operations`, `legal-pages`, `store-listing`, `support-contact`), layer rules.
- §4 [Key runtime flows](architecture.md#4-key-runtime-flows): auth (sign-up, verify, sign-in, reset, rate limits, Argon2id), match/chat, photos, report/auto-hide.
- §5 [Deployment](architecture.md#5-deployment): local, clan validation, Hetzner CPX12, releases, backups and restore test, production API for reviewers.
- §6 [Cross-cutting concepts](architecture.md#6-cross-cutting-concepts): errors, config, logging, security, visibility, i18n, IDs, API, a11y.
- §7 [Test strategy](architecture.md#7-test-strategy): test levels, validation commands, no manual tests in tickets, pre-release a11y audit, BFSG and auth test rules.
- §8 [Decisions](architecture.md#8-decisions): ADR index.
- §9 [Running costs, limits and risks](architecture.md#9-running-costs-limits-and-risks): monthly cost, capacity, levers, risk table (incl. push dependencies, EAS build quota, Google tester rule, public personal data, scaffold deviations).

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

## Knowledge

**[shared/knowledge/store-publishing-rules.md](shared/knowledge/store-publishing-rules.md)** — Apple and Google store rules checked against official docs (2026-12-10), one URL per statement.
- Support URL, privacy policy URL, public data of a private-person account, trader status, Google closed-test rule (12 testers, 14 days), account deletion, user-generated content, fees, tester channels, German imprint.

**[shared/knowledge/expo-eas-and-push-limits.md](shared/knowledge/expo-eas-and-push-limits.md)** — EAS free plan (builds, submit), Expo push cost and prerequisites.

**[shared/knowledge/expo-app-setup.md](shared/knowledge/expo-app-setup.md)** — app tooling findings (TypeScript 6 `types`, jest-expo, RNTL 14 async render, React Native `URL`, typed lint on snippets).

**[shared/knowledge/api-jest-esm-nestjs.md](shared/knowledge/api-jest-esm-nestjs.md)** — API Jest with ESM-only NestJS 12: flag, `reflect-metadata` setup, `.js` mapper for the Prisma client, error messages and fixes.

**[shared/knowledge/clan-run-evidence.md](shared/knowledge/clan-run-evidence.md)** — what headless clan phases cannot run, what `validate` covers, how to produce `evidence.md` in the validation container.

## Getting started

**[onboarding.md](onboarding.md)** — productive in 30 minutes.
- §1 [Understand the product](onboarding.md#1-understand-the-product-5-min): what to read first.
- §2 [Set up](onboarding.md#2-set-up-10-min): install, DB, migrations, tests.
- §3 [Find your way in the code](onboarding.md#3-find-your-way-in-the-code-10-min): "you want to … look at" table.
- §4 [How work flows](onboarding.md#4-how-work-flows-5-min): Stage A/B, gates.

## Tickets (shared)

**[shared/tickets/GB-001/spec.md](shared/tickets/GB-001/spec.md)** — bug: API unit tests fail (NestJS 12 ESM-only vs. CommonJS Jest); blocks all API tickets.
- [Bug only: reproduction](shared/tickets/GB-001/spec.md#bug-only-reproduction): steps, failure 1 (ESM load), failure 2 (`reflect-metadata`).
- [Requirements](shared/tickets/GB-001/spec.md#requirements): three options to decide by ADR.
- [Acceptance criteria](shared/tickets/GB-001/spec.md#acceptance-criteria): AC-1..AC-6.

**[shared/tickets/GB-002/spec.md](shared/tickets/GB-002/spec.md)** — feature (draft): Expo app skeleton `apps/mobile` (workspace, theme, lint, placeholder screen, clan validation).
- [Assumptions](shared/tickets/GB-002/spec.md#assumptions): A1..A9 (shared constant, `mobile` workflow key, placeholder folder).
- [Requirements](shared/tickets/GB-002/spec.md#requirements): FR-1..FR-17, NFR-1..NFR-7.
- [Acceptance criteria](shared/tickets/GB-002/spec.md#acceptance-criteria): AC-1..AC-21 (all automated, no manual checks).

## Not created yet

- `features/<slug>/` (discovery, story, design, tickets, `decisions/`, `knowledge/`) — created per feature at discovery; slugs in architecture §3. More notes go into `shared/knowledge/` (clan `knowledge` phase).
- `accessibility.md` — BFSG conformance statement, due before the first release, based on the manual a11y audit (architecture §7).

Before asking a question: check `knowledge/` and `decisions/` of the feature and of `shared/`.
