# Evidence: GB-001

Test evidence for the product-owner (decision of Kübra, 2026-12-11: a developer runs the
checks in Docker on Node 26 and attaches the output). No code was changed for this run.

## Setup

- Date: 2026-12-11
- Branch: `fix/GB-001-gb-001-api-unit-tests-fail-nestjs-12-is-esm-only-jest-runs-the-api-as-commonjs`
- Commit under test: `git rev-parse HEAD` at run time (no code changes in the worktree; only ticket docs were modified)
- Environment: clan validation setup, `.agentic/docker/compose.yml`, service `api`
  (image `node:26`, shared `postgres:18` of project `agentic-shared`)
- `node -v` in the container: **v26.14.0** (npm 11.21.3)
- Test database: `agentic_test_gb_001`. `DATABASE_URL` comes from the compose file
  (`postgresql://agentic:<redacted>@postgres:5432/agentic_test_gb_001`).

Invocation (all steps ran in one container, one script, output captured with exit codes):

```
WORKTREE_PATH=<worktree> TEST_DB_NAME=agentic_test_gb_001 \
docker compose -f .agentic/docker/compose.yml -p agentic-shared run --rm api sh /evidence.sh
```

`evidence.sh` runs the steps below in order from the repo root, printing `EXIT n: <code>` after each.

## Results

| # | Command | Exit code | Result |
|---|---|---|---|
| 1 | `npm ci` | 0 | 653 packages added |
| 2 | `npm test` | 0 | API: 2 suites, 8 tests passed. shared: no tests, `--passWithNoTests` exits 0 |
| 3 | `npm run lint` | 0 | ESLint and `tsc --noEmit` clean for api and shared |
| 4 | `npm run test:integration -w @gymbro/api` | 0 | 1 suite, 3 tests passed |
| 5a | `npm run build -w @gymbro/api` | 0 | `tsc -p tsconfig.build.json` clean |
| 5b | `node dist/main.js` (cwd `apps/api`, `PORT=3000`), `GET http://localhost:3000/v1/health` | 0 | `HTTP 200 OK`; server stopped afterwards |

Mapping to the acceptance criteria: AC-1/AC-2 = step 2 and 4, AC-3 = step 2 (Jest runs with
the `reflect-metadata` setup), AC-4 = step 5, AC-5 = step 3.

## Output

### Step 1: `npm ci` (exit 0)

```
added 653 packages, and audited 656 packages in 12s

146 packages are looking for funding
21 vulnerabilities (18 moderate, 3 high)
npm warn install-scripts 4 packages have install scripts not yet covered by allowScripts:
npm warn install-scripts   @parcel/watcher@2.6.0, @prisma/engines@7.10.1, @scarf/scarf@1.4.0, prisma@7.10.1
```

Also two `npm warn deprecated glob@10.5.0 / glob@13.0.7` lines. Not part of this ticket (the
ticket spec excludes `npm audit` and `allowScripts` work); noted for the backlog.

### Step 2: `npm test` (exit 0)

```
> @gymbro/api@0.0.0 test
> NODE_OPTIONS="$NODE_OPTIONS --experimental-vm-modules" jest

PASS src/config/__tests__/environment.spec.ts
(node:211) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
PASS src/modules/health/__tests__/health.controller.spec.ts

Test Suites: 2 passed, 2 total
Tests:       8 passed, 8 total
Snapshots:   0 total
Time:        1.269 s
Ran all test suites.

> @gymbro/shared@0.0.0 test
> jest --passWithNoTests

No tests found, exiting with code 0
```

### Step 3: `npm run lint` (exit 0)

```
> @gymbro/api@0.0.0 lint
> eslint . && tsc --noEmit

> @gymbro/shared@0.0.0 lint
> eslint . && tsc --noEmit
```

No findings, no output from ESLint or tsc.

### Step 4: `npm run test:integration -w @gymbro/api` (exit 0)

```
> NODE_OPTIONS="$NODE_OPTIONS --experimental-vm-modules" jest --config test/jest-integration.json --runInBand

PASS test/health.integration-spec.ts
  GET /v1/health (integration)
    ✓ answers 200 with the database up (140 ms)
    ✓ sends security headers (4 ms)
    ✓ serves the API only under a version prefix (3 ms)

Test Suites: 1 passed, 1 total
Tests:       3 passed, 3 total
```

### Step 5a: `npm run build -w @gymbro/api` (exit 0)

```
> @gymbro/api@0.0.0 build
> tsc -p tsconfig.build.json
```

### Step 5b: start `node dist/main.js`, then health check (exit 0)

```
HTTP 200 OK
{"status":"ok","info":{"database":{"responseTime":2,"status":"up"}},"error":{},"details":{"database":{"responseTime":2,"status":"up"}}}
```

Server log (excerpt): `Mapped {/health, GET} (version: 1) route`,
`Nest application successfully started`. The process was stopped after the check.

## Notes

- `packages/shared` has no tests; `npm test` passes there only through `--passWithNoTests`.
- Every step passed; no failure to record.
