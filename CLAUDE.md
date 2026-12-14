# GymBro – project rules

"Tinder for training partners": members of the same gym swipe, match, chat and post training photos. React Native app (iOS, Android) + own NestJS API, EU hosting.

**Read** `docs/index.md` **first** – it maps backlog, architecture, ADRs, styleguide and onboarding.

## Layout

- `apps/mobile/` – Expo app · `apps/api/` – NestJS API · `packages/shared/` – contract types and constants only (no runtime logic, no framework imports)
- API module: `src/modules/<slug>/` with controller, dto/, service, repository, domain/, `__tests__/`
- Integration tests: `apps/api/test/*.integration-spec.ts` (supertest, real PostgreSQL)
- `.agentic/` – clan config and Docker validation · `infra/` – not deployed

## Commands

- `npm install` · `npm run lint` · `npm test` · `npm run build` · `npm run format`
- Integration tests: `npm run test:integration -w @gymbro/api` (needs `DATABASE_URL`)
- New migration: `npm run db:migrate:dev -w @gymbro/api -- --name <change>` (`--create-only` for hand-written SQL)

## Rules

- Stack and packages: only what the ADR in `docs/shared/decisions/` approves.
- Module format: the API compiles to CommonJS and loads the ESM-only NestJS 12 packages through Node's `require(esm)`; its Jest scripts run with `--experimental-vm-modules` (ADR 2026-12-11). `packages/shared` is ESM.
- Same feature slug in `apps/mobile/src/features/`, `apps/api/src/modules/` and `docs/features/`.
- Named exports only (framework defaults excepted); `import type` for types.
- API layers: thin controllers → services (rules, authorisation) → repositories (only place for Prisma). Modules talk via exported services.
- REST under `/v1`, camelCase JSON, RFC 9457 errors.
- Config only via `ConfigService`; new variables go into `src/config/environment.ts` and `.env.example`.
- Schema changes only via Prisma migrations; CHECK constraints and partial indexes as SQL in the migration.
- **Never log or return** emails, passwords, hashes, codes, tokens, message text or photos.
- `eslint/team-rules.mjs` enforces clean-code limits and import boundaries – run `npm run lint` before finishing.

## Project overrides (Kübra, 2026-12-14)

- **Accessibility (BFSG/WCAG) is not a requirement here** and overrides any global accessibility rule. Write no a11y tests or a11y acceptance checks; ignore a11y ACs still in older specs. Normal good practice (e.g. text labels) is fine but never a reason to return a ticket.
- **Tester scope:** test the spec's acceptance criteria and its listed edge cases. Additional findings go into the test report as notes and are not a reason to return the ticket; `failed` counts only AC/spec-edge-case failures.
- **Product-owner acceptance:** accept on the test report's command evidence. Missing evidence for commands the phase cannot run is a note, not a rejection, if Docker validation passed.
