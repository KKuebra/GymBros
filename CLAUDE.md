# GymBro — project rules

"Tinder for training partners": members of the same gym swipe, match, chat and post training
photos. React Native app (iOS, Android) + own NestJS API, EU hosting, BFSG / WCAG 2.1 AA.

## Workflow

Every feature and bug runs through **KübrasClan** (`~/.claude/kuebras-clan/docs/concept.md`):
Stage A with Kübra (discovery → preview → refinement, gates 1–3), Stage B per ticket with
`clan run <ID>` (plan → implement → validate → review → test → accept → knowledge → draft MR).
Kübra reviews and merges every MR (gate 4). Bugs: failing test first (TDD).

## Where things are

- Architecture and stack: `docs/architecture.md`, ADR `docs/shared/decisions/2026-12-09-tech-stack.md`
- Scope: `docs/backlog.md`; features in `docs/features/<slug>/`, everything else in `docs/shared/`
- Setup: `README.md`, `docs/onboarding.md`

```
apps/mobile/        Expo app (scaffolded separately by the frontend-developer)
apps/api/           NestJS API
  src/config/       validated env (environment.ts), AppConfigModule
  src/common/       cross-cutting: OpenAPI setup (later: problem-details filter, guards, logger)
  src/database/     PrismaService, schema.prisma, migrations/ (generated/ is gitignored)
  src/modules/<slug>/  controller, dto/, service, repository, domain/, __tests__/
  test/             supertest integration tests against real PostgreSQL (*.integration-spec.ts)
packages/shared/    contract types and constants only (no runtime logic, no framework imports)
eslint/team-rules.mjs  clean-code limits + import boundaries for all workspaces
infra/              production Compose scaffold (Caddy, API, Postgres) — not deployed
.agentic/           clan config and Docker validation (node:26 + postgres:18)
```

## Stack (approved list in the ADR; no other packages without Kübra's approval)

Node.js 26, npm workspaces, TypeScript 6 (strict), NestJS 12, Prisma ORM 7 with
`@prisma/adapter-pg`, PostgreSQL 18, Jest + ts-jest + supertest, ESLint 10 + typescript-eslint,
Prettier (defaults). API modules are CommonJS (decorator metadata, Jest); `packages/shared` is ESM.

## Commands

| What | Command |
|---|---|
| Install | `npm install` (runs `prisma generate` for the API) |
| Lint + types, all workspaces | `npm run lint` |
| Unit tests, all workspaces | `npm test` |
| API integration tests | `npm run test:integration -w @gymbro/api` (needs PostgreSQL, `DATABASE_URL`) |
| Build | `npm run build` |
| Format | `npm run format` / `npm run format:check` |
| New migration | `npm run db:migrate:dev -w @gymbro/api -- --name <change>` (`--create-only` for hand-written SQL) |
| Apply migrations | `npm run db:migrate:deploy -w @gymbro/api` |

## Conventions

- Feature-based folders; slugs identical in `apps/mobile/src/features/`, `apps/api/src/modules/`
  and `docs/features/`.
- Files kebab-case (`database-health.indicator.ts`, Nest suffixes `.module`, `.controller`,
  `.service`, `.repository`); classes and types PascalCase; variables camelCase.
- Named exports only (framework-required defaults excepted); `import type` for types.
- API: thin controllers → services (rules, authorisation on the resource) → repositories
  (only place for Prisma). Modules talk through exported services. Enforced by
  `no-restricted-imports` in `eslint/team-rules.mjs`.
- REST under `/v1` (URI versioning in `configure-app.ts`), camelCase JSON, RFC 9457 errors.
- Config only through `ConfigService<EnvironmentVariables, true>`; new variables go into
  `src/config/environment.ts` and `apps/api/.env.example`.
- Schema changes only via Prisma migrations; CHECK constraints and partial indexes as SQL in
  the migration (`--create-only`).
- Never log or return emails, passwords, hashes, codes, tokens, message text or photos.
- Git: Conventional Commits; branches `feat/`, `fix/`, `chore/`.
- Lint limits: 40 lines per function, complexity 10, depth 3, 3 parameters, no `console`,
  no `any`, no `!`, no floating promises.
