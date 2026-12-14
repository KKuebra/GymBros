---
ticket_id: GB-001
feature: shared
type: bug
area: backend
touched_services: [api]
depends_on: []
status: approved # approved by Kübra, 2026-12-09
---

# GB-001 — API unit tests fail: NestJS 12 is ESM-only, Jest runs the API as CommonJS

> Bug ticket, no Stage A. Found on 2026-12-09 in the first local run after the scaffold commit
> (`fdf5106`). The failing tests already exist in the repo, so the TDD reproduction is given:
> they must turn green without being weakened.

## Goal

`npm test` passes for all workspaces on Node 26, locally and in the clan Docker validation, with
a test setup that fits how NestJS 12 is shipped. Until this is fixed every `clan run` that touches
`api` fails `validate`, so this ticket blocks all API tickets, including B-01.

## Bug only: reproduction

1. Node 26 (`nvm use`, reads `.nvmrc`), clean checkout of `main`.
2. `npm ci`
3. `npm test`

- Expected: both API test suites run, 8 of 8 tests pass, exit code 0.
- Actual: `Test Suites: 2 failed, 2 total`, `Tests: 3 failed, 2 passed, 5 total`, exit code 1.

`npm run lint` (ESLint and `tsc --noEmit`) passes; only Jest fails. Versions from
`package-lock.json`: `@nestjs/*` 12.x, jest 30.5.2, ts-jest 29.4.15, typescript 6.0.3,
reflect-metadata 0.2.2, class-transformer 0.5.1. Local Node v26.15.0.

### Failure 1 — `src/modules/health/__tests__/health.controller.spec.ts` does not load

```
Must use import to load ES Module: …/node_modules/@nestjs/common/index.js
The file contains ESM syntax (import/export) that could not be executed as CommonJS.
```

Finding: every `@nestjs/*` package of version 12 has `"type": "module"` (common, core, testing,
terminus, config checked). The API is compiled and tested as CommonJS (`CLAUDE.md`: "API modules
are CommonJS (decorator metadata, Jest)"). At runtime this works: Node 26 loads ESM through
`require` natively (checked: `require("@nestjs/common")` in `apps/api` returns the module). Jest's
own module loader with ts-jest in CommonJS mode does not. Jest's message names "Node v24.9+ where
Jest supports require(esm) natively", yet it fails on Node 26; the cause of that is open (possibly
ts-jest 29 with Jest 30, or a Jest setting).

### Failure 2 — `src/config/__tests__/environment.spec.ts`, 3 tests

```
TypeError: Reflect.getMetadata is not a function
  at plainToInstance (config/environment.ts:52)
```

Finding: only `src/main.ts` imports `reflect-metadata`. The test calls `validateEnvironment` →
class-transformer directly, without Nest, so the polyfill is never loaded. Affects the
integration tests (`test/jest-integration.json`) the same way, as they have no setup file either.

## Requirements

### Functional

- The architect decides how the API is built and tested with ESM-only NestJS 12, records it as an
  ADR in `docs/shared/decisions/` and updates `docs/architecture.md` and the line on module format
  in `CLAUDE.md`. Options to weigh, not a pre-decision:
  1. **API as ESM**: `"type": "module"`, Jest in ESM mode (ts-jest `useESM`, Node
     `--experimental-vm-modules` or the current Jest way). Check decorator metadata, Prisma 7
     client generation, `import type` and the lint rules for this.
  2. **API stays CommonJS, Jest transforms the Nest packages**: `transformIgnorePatterns` plus a
     JS transform for `node_modules/@nestjs`. Check whether this is a sustainable setup or a
     workaround (slower tests, every new ESM dependency needs to be added).
  3. **API stays CommonJS, Jest uses native `require(esm)`**: find out why it does not apply on
     Node 26 (Jest / ts-jest versions, configuration) and make it work. Only packages on the
     approved list in the ADR `2026-12-09-tech-stack.md`; a version change or new package needs
     Kübra's approval.
- `reflect-metadata` is loaded once for every Jest run (unit and integration) through the
  configuration, not by importing it in single test files.
- Unit and integration tests use the same approach.

### Non-functional

- No test is deleted, skipped or weakened to get green; assertions of the existing tests stay as
  they are.
- `npm run build` and `npm run start` keep working; the built app still starts on Node 26.
- No new package and no major version change without Kübra's approval (ADR approved list).
- Lint limits from `eslint/team-rules.mjs` still apply.

## Acceptance criteria

- **AC-1** — Given a clean checkout on Node 26 after `npm ci`, When `npm test` runs, Then both
  API suites run and all 8 tests pass, exit code 0.
- **AC-2** — Given the clan validation container (`node:26`, `.agentic/docker/compose.yml`), When
  the `api` `test` command from `.agentic/workflow.yaml` runs, Then unit and integration tests pass.
- **AC-3** — Given `environment.spec.ts`, When it runs, Then `Reflect.getMetadata` is available
  without an import of `reflect-metadata` in the test file.
- **AC-4** — Given the build, When `npm run build` and then `node dist/main.js` run with a valid
  `.env` against the local PostgreSQL, Then the API starts and `GET /v1/health` answers 200.
- **AC-5** — Given the fix, When `npm run lint` runs, Then it passes for all workspaces.
- **AC-6** — Given the decision, When the ticket is done, Then an ADR in `docs/shared/decisions/`
  names the chosen option and why the others were not chosen, and `docs/architecture.md` and
  `CLAUDE.md` state the module format of the API consistently.

## API contract

No HTTP API change.

## Technical notes

- Files involved: `apps/api/package.json` (`jest` block), `apps/api/test/jest-integration.json`,
  `apps/api/tsconfig.json`, `tsconfig.base.json` (`module` / `moduleResolution`: `nodenext`).
- `packages/shared` is already ESM and passes (`--passWithNoTests`); keep it unaffected.

## Out of scope

- Upgrades of NestJS, Prisma or other packages beyond what the chosen option strictly needs.
- New tests beyond the existing ones, except a setup file for `reflect-metadata`.
- The 21 `npm audit` findings (18 moderate, 3 high) from `npm ci`; separate ticket if needed.
- Approving install scripts flagged by npm 11 `allowScripts` (`@prisma/engines`, `prisma`,
  `@parcel/watcher`, `@scarf/scarf`); separate topic.

## Changelog

- 2026-12-11: AC-1 test count corrected 5 → 8 (Kübra)
