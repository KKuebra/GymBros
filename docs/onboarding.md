# Onboarding — productive in 30 minutes

## 1. Understand the product (5 min)

- [`backlog.md`](backlog.md): what GymBros is, Must/Should features, Kübra's decisions.
- [`architecture.md`](architecture.md) §1–§3: quality goals, system context, building blocks.
- ADR [`shared/decisions/2026-12-09-tech-stack.md`](shared/decisions/2026-12-09-tech-stack.md):
  why Expo + NestJS + PostgreSQL on one Hetzner server.

## 2. Set up (10 min)

Requirements: Node.js 26 (`nvm use`), Docker with Compose.

```sh
npm install
npm run build:shared        # API and app tests import @gymbro/shared from dist/
cp apps/api/.env.example apps/api/.env
docker compose up -d postgres
npm run db:migrate:deploy -w @gymbro/api
npm run lint && npm test
npm run test:integration -w @gymbro/api
```

All green? Then start the API (`npm run build -w @gymbro/api && npm run start -w @gymbro/api`)
and open <http://localhost:3000/v1/health> and <http://localhost:3000/docs>.

Start the app (Expo Go on a phone, or a simulator / emulator):

```sh
cp apps/mobile/.env.example apps/mobile/.env
cd apps/mobile && npx expo start
```

Details: [`apps/mobile/README.md`](../apps/mobile/README.md).

The integration tests use the database in `DATABASE_URL`. For tests that write data, point them
at a separate database, e.g.
`DATABASE_URL=postgresql://gymbro:gymbro@localhost:5432/gymbro_test npm run test:integration -w @gymbro/api`
(create it once with `docker compose exec postgres createdb -U gymbro gymbro_test` and run
`db:migrate:deploy` against it).

The API Jest scripts set `NODE_OPTIONS=--experimental-vm-modules` (needed to load the ESM-only
NestJS packages). Running Jest outside them (`npx jest`, IDE runner) needs that variable too;
prefer `npm test -w @gymbro/api -- <pattern>`. Error messages and fixes:
[`shared/knowledge/api-jest-esm-nestjs.md`](shared/knowledge/api-jest-esm-nestjs.md).

## 3. Find your way in the code (10 min)

| You want to … | Look at |
|---|---|
| see how a request is set up (helmet, `/v1`, validation) | `apps/api/src/configure-app.ts`, `main.ts` |
| add an environment variable | `apps/api/src/config/environment.ts` + `.env.example` |
| add a feature module | `apps/api/src/modules/health/` as the smallest example; layers in `CLAUDE.md` |
| change the database | `apps/api/src/database/schema.prisma`, then `npm run db:migrate:dev -w @gymbro/api -- --name <change>` |
| share a type or constant with the app | `packages/shared/README.md` (one file per feature slug; contract changes start here), [`shared/knowledge/shared-contract-package.md`](shared/knowledge/shared-contract-package.md) |
| know why a lint rule fails | `eslint/team-rules.mjs` (limits and import boundaries) |
| see what clan validates | `.agentic/workflow.yaml`, `.agentic/docker/compose.yml` |

Tests sit next to the code in `__tests__/` (`*.spec.ts`, unit) and in `apps/api/test/`
(`*.integration-spec.ts`, supertest against PostgreSQL).

## 4. How work flows (5 min)

1. Stage A with Kübra: discovery → HTML preview (UI only) → design, ticket cut and specs.
2. Stage B per ticket: `clan run <ID>` in its own worktree: plan → implement → Docker validation
   → review → test → accept → knowledge → draft MR on GitLab.
3. Kübra reviews and merges. Before asking a question, read the feature's and `docs/shared/`'s
   `knowledge/` and `decisions/`.

Commits follow Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`).
