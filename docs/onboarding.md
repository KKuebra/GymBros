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
npm run build:shared
cp apps/mobile/.env.example apps/mobile/.env
cd apps/mobile && npx expo start
```

Details: [`apps/mobile/README.md`](../apps/mobile/README.md).

The integration tests use the database in `DATABASE_URL`. For tests that write data, point them
at a separate database, e.g.
`DATABASE_URL=postgresql://gymbro:gymbro@localhost:5432/gymbro_test npm run test:integration -w @gymbro/api`
(create it once with `docker compose exec postgres createdb -U gymbro gymbro_test` and run
`db:migrate:deploy` against it). The database user needs the `CREATEDB` privilege: migration and
gym specs build a temporary scratch database on the same server (the compose user `gymbro` is a
superuser). Pattern: [`shared/knowledge/database-constraint-and-migration-tests.md`](shared/knowledge/database-constraint-and-migration-tests.md).

The API Jest scripts set `NODE_OPTIONS=--experimental-vm-modules` (needed to load the ESM-only
NestJS packages). Running Jest outside them (`npx jest`, IDE runner) needs that variable too;
prefer `npm test -w @gymbro/api -- <pattern>`. Error messages and fixes:
[`shared/knowledge/api-jest-esm-nestjs.md`](shared/knowledge/api-jest-esm-nestjs.md).
`packages/shared` has its own ESM Jest setup (`npm test -w @gymbro/shared`):
[`shared/knowledge/shared-package-jest.md`](shared/knowledge/shared-package-jest.md).

### Restart local dev after pulling new changes

Assumes the first-time setup above is done. Root `.env` sets `COMPOSE_PROJECT_NAME=proto-mobile`
and `POSTGRES_PORT=5433`.

```sh
cd ~/orca/projects/GymBro                       # repo root
docker start proto-mobile-postgres-1            # dev database
npm install                                     # picks up new packages (e.g. @nestjs/throttler, nodemailer)
npm run build -w @gymbro/api                    # prebuild also builds @gymbro/shared
npm run db:migrate:deploy -w @gymbro/api        # safe; "No pending migrations" is fine
npm run start:dev -w @gymbro/api                # node --watch dist/main.js; keep this terminal open
```

`start:dev` restarts on changes in `dist/`, so rebuild after code changes. Never delete the
volume `proto-mobile_gymbro_pgdata` (it holds the dev data).

In a new terminal, update the LAN IP when the Wi-Fi changed, then start the app and scan the QR
code with Expo Go:

```sh
NEW_IP=$(ipconfig getifaddr en0); sed -i '' -E "s#//[0-9.]+:#//$NEW_IP:#" apps/mobile/.env
cd apps/mobile && npx expo start -c
```

Troubleshooting:

- `EADDRINUSE :::3000` on API start: an older API instance (old code) is still running. Check
  `lsof -i :3000`. If the process is `node`, stop it with Ctrl+C in its terminal or
  `kill <PID>`, then start again. Do not kill processes you do not recognise.
- `npm warn EBADENGINE required node >=26, current v24`: the project targets Node 26. Node 24 has
  worked locally so far; install Node 26 when convenient.
- Prisma "Update available 7.x -> 8.0.0-rc" banner: ignore it. Upgrades only via ADR.

## 3. Find your way in the code (10 min)

| You want to … | Look at |
|---|---|
| see how a request is set up (helmet, `/v1`, validation) | `apps/api/src/configure-app.ts`, `main.ts` |
| add an environment variable | `apps/api/src/config/environment.ts` + `.env.example` |
| add a feature module | `apps/api/src/modules/health/` as the smallest example; layers in `CLAUDE.md` |
| add an endpoint without sign-in | `@Public()` on the handler **and** `PUBLIC_ROUTES` in `apps/api/test/route-protection.integration-spec.ts`; that test fails if an unlisted route does not answer 401 without a token |
| change the database | `apps/api/src/database/schema.prisma`, then `npm run db:migrate:dev -w @gymbro/api -- --name <change>` |
| change the gym catalog | `apps/api/src/database/seed/gyms.curated.ts` and `osm/gyms.osm.json`; load with `npm run build -w @gymbro/api && npm run db:seed:gyms -w @gymbro/api`; pitfalls in `docs/features/app-store-release/knowledge/osm-gym-import.md` |
| share a type with the app | `packages/shared/src/index.ts` |
| know why a lint rule fails | `eslint/team-rules.mjs` (limits and import boundaries) |
| change the public website | `infra/site/`, then `npm run test:site`; rules in `docs/shared/knowledge/static-website.md` |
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
