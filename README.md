# GymBro

Find training partners in your own gym: swipe, match, chat and share training photos.
Native app for iOS and Android with an own API, hosted in the EU.

Monorepo (npm workspaces):

| Path | What |
|---|---|
| `apps/mobile` | Expo SDK 58 / React Native app (prototype screens); start guide: [`docs/shared/prototype/README.md`](docs/shared/prototype/README.md); see [`apps/mobile/README.md`](apps/mobile/README.md) |
| `apps/api` | NestJS API, Prisma ORM 7, PostgreSQL 18 |
| `packages/shared` | contract types and constants for app and API |
| `infra` | production Docker Compose scaffold (Caddy, API, PostgreSQL) |
| `docs` | architecture, decisions, backlog, features |

Architecture and stack: [`docs/architecture.md`](docs/architecture.md). Getting started in
30 minutes: [`docs/onboarding.md`](docs/onboarding.md).

## Requirements

- Node.js 26 (`nvm use` reads `.nvmrc`), npm 11
- Docker with Compose (local PostgreSQL 18)

## Setup

```sh
npm install                                   # all workspaces, generates the Prisma client
cp apps/api/.env.example apps/api/.env        # local configuration
docker compose up -d postgres                 # PostgreSQL 18 on localhost:5432
npm run db:migrate:deploy -w @gymbro/api      # apply migrations
```

## Run the API

```sh
npm run build -w @gymbro/api
npm run start -w @gymbro/api
```

- Health: <http://localhost:3000/v1/health>
- OpenAPI UI: <http://localhost:3000/docs> (JSON: `/docs-json`; off when `NODE_ENV=production`)

While developing, run `npm run build:watch -w @gymbro/api` and `npm run start:dev -w @gymbro/api`
in two terminals. Alternative: `docker compose up --build` runs database and API in containers.

## Run the app

```sh
npm run build:shared                          # the app imports @gymbro/shared from dist/
cp apps/mobile/.env.example apps/mobile/.env  # EXPO_PUBLIC_API_BASE_URL
npm run start -w @gymbro/mobile               # Expo dev server (npx expo start)
```

Details, scripts and the environment variable: [`apps/mobile/README.md`](apps/mobile/README.md).

## Level questionnaire

Members rate their training level per sport (and discipline) with the questionnaire from
[`docs/shared/reference/level-assessment.md`](docs/shared/reference/level-assessment.md). Ids and
texts: `packages/shared/src/contracts/level-catalogue.ts`; scoring (`assess`) runs in the API
(`apps/api/src/modules/level-form/domain/assess.ts`), contract in
[`docs/shared/prototype/api.md`](docs/shared/prototype/api.md#3-level-questionnaire).

## Test

```sh
npm run lint                                  # ESLint + tsc --noEmit, all workspaces
npm test                                      # unit tests, all workspaces
npm run test:integration -w @gymbro/api       # API against the real PostgreSQL in DATABASE_URL
npm run test:site                             # static website in infra/site (Node built-ins only)
```

The same checks run per ticket in Docker (`node:26` + `postgres:18`), configured in
`.agentic/workflow.yaml` and `.agentic/docker/compose.yml`.

## Deploy

Not set up yet. The target is one Hetzner Cloud server with Docker Compose; the scaffold and
the open steps are in [`infra/README.md`](infra/README.md). The app ships through EAS Build to
the App Store and Play Store.

## Way of working

Features and bugs run through KübrasClan (stage A with Kübra, stage B per ticket with
`clan run <ID>`). Conventions for code and commits: [`CLAUDE.md`](CLAUDE.md).
