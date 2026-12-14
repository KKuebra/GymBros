# Tasks: GB-001

Ordered, each independently testable. Bug ticket: the failing tests already exist (spec,
"Bug only: reproduction"). T1 records them red and verifies the ADR premise before anything
changes. No existing test is edited, skipped or deleted.

Run everything on Node 26 (`nvm use`).

## T1 — Reproduce red and verify the ADR premise (no file changes)
- **Files**: none (read-only: `node_modules/jest-runtime/build/`)
- **Steps**:
  1. `npm ci`, then `npm test`. Expect the spec's failures: the health suite does not load
     ("Must use import to load ES Module"), and `environment.spec.ts` fails with
     `Reflect.getMetadata is not a function`.
  2. In `node_modules/jest-runtime/build/`, find the branch that throws "Must use import to
     load ES Module" and confirm that it depends on `vm.SourceTextModule` being available (that
     is, on `--experimental-vm-modules`).
  3. One-off check without editing files:
     `NODE_OPTIONS=--experimental-vm-modules npm test -w @gymbro/api`. Expect the health suite to
     load and its 3 tests to pass. `environment.spec.ts` is still red, because that is failure 2.
- **Tests**: existing `health.controller.spec.ts` and `environment.spec.ts`, red as described.
- **Exit rule**: if step 3 still shows "Must use import to load ES Module", stop and escalate.
  Set the ADR status back to `proposed` and note the finding in `plan.md` under Risks. Do not
  switch to option 1 or 2 without a new decision.
- **Depends on**: none

## T2 — Load `reflect-metadata` through the Jest config (failure 2)
- **Files**: `apps/api/package.json` (`jest.setupFiles`), `apps/api/test/jest-integration.json`
  (`setupFiles`)
- **Change**: add `"setupFiles": ["reflect-metadata"]` to both configs. No import of
  `reflect-metadata` in any test file.
- **Tests**: `apps/api/src/config/__tests__/environment.spec.ts` (all 5 green with the flag from
  T1 step 3), proving AC-3.
- **Depends on**: T1

## T3 — Run API Jest with `--experimental-vm-modules` (failure 1)
- **Files**: `apps/api/package.json` (`scripts.test`, `scripts.test:integration`)
- **Change**:
  - `"test": "NODE_OPTIONS=\"$NODE_OPTIONS --experimental-vm-modules\" jest"`
  - `"test:integration": "NODE_OPTIONS=\"$NODE_OPTIONS --experimental-vm-modules\" jest --config test/jest-integration.json --runInBand"`
- **Tests**:
  - `npm test` at the root: exit 0. The API reports 2 suites and **8 tests** passed (5
    environment + 3 health; see plan, "AC-1 test count"). `@gymbro/shared` still passes. This
    proves AC-1 and AC-3.
  - `npm run test:integration -w @gymbro/api` with `DATABASE_URL` pointing at the local
    PostgreSQL 18 (after `npm run db:migrate:deploy -w @gymbro/api`): 3 tests passed, exit 0. This
    proves AC-2 locally. The clan `api` validation proves it in the container.
- **Depends on**: T2

## T4 — Prove build and start still work, and lint passes
- **Files**: none expected. If lint flags something, fix it at the root cause and do not
  disable a rule.
- **Tests**:
  - `npm run lint`: exit 0 (AC-5).
  - `npm run build -w @gymbro/api`. Then, from `apps/api` with a valid `.env` against the local
    PostgreSQL, start `node dist/main.js` in the background and poll `/v1/health` (e.g.
    `curl -fsS --retry 15 --retry-connrefused --retry-delay 1 http://localhost:3000/v1/health`).
    Expect 200 and exit 0, then stop the process (AC-4).
- **Depends on**: T3

## T5 — Make docs and config comments state the same module format
- **Files**:
  - `CLAUDE.md`: replace the "Module format" line with the text in `plan.md` ("Changes").
  - `docs/onboarding.md`: tests section, add one line saying that running API Jest outside the
    npm scripts needs `NODE_OPTIONS=--experimental-vm-modules`, and prefer
    `npm test -w @gymbro/api -- <pattern>`.
  - `apps/api/tsconfig.json`: extend the comment above `verbatimModuleSyntax` with a pointer to
    `docs/shared/decisions/2026-12-11-api-module-format-and-jest.md`. Do not change any option.
- **Already done by the architect** (check only): ADR
  `docs/shared/decisions/2026-12-11-api-module-format-and-jest.md`, `docs/architecture.md` §6,
  §8 and §9, and `docs/index.md`.
- **Tests**: `grep -n "experimental-vm-modules" CLAUDE.md docs/architecture.md docs/onboarding.md`
  finds a consistent statement in each, and `npm run format:check` passes for the touched files
  (AC-6).
- **Depends on**: T3
