# Evidence: GB-002

Command evidence for the acceptance criteria that the PO could not run (acceptance.md, round 6,
"Reasons for rejection"). Run by a developer, same approach as GB-001.

- Date: 2026-12-11
- Branch: `feat/GB-002-gb-002-expo-app-skeleton-apps-mobile` (HEAD before this commit: `e119b02`)
- Host Node (AC-1, AC-6): `v25.8.2`. Docker Node (AC-17 to AC-21): `v26.14.0` (image `node:26`)
- Docker: Engine 29.9.3, compose project `agentic-shared`, file `.agentic/docker/compose.yml`,
  test database `ticket_gb_002` in the `postgres:18` service.
- No application code was changed. `.env` was created and deleted again for AC-21.

| AC | Command | Exit | Result |
|---|---|---|---|
| AC-1 | `npm ls -w @gymbro/mobile` | 0 | pass |
| AC-6 | `git check-ignore apps/mobile/.env` | 0 | pass |
| AC-17 | `npm ci && build:shared && lint && test && build` (Docker, Node 26) | 1 | `npm test` fails in `@gymbro/api` only (branch predates GB-001); mobile and shared pass; build passes when run separately (exit 0) |
| AC-18 | six clan validation commands (Docker) | 0 x5, 1 x1 | `api test` fails for the same pre-GB-001 reason; the other five pass |
| AC-20 | `npx expo install --check` | 0 | pass |
| AC-21 | `npx expo config --json` | 0 | pass |

## AC-1: `npm ls -w @gymbro/mobile` (exit 0)

```
gymbro@ /Users/kuebra.korkmaz/orca/projects/GymBro-worktrees/GB-002
└─┬ @gymbro/mobile@0.0.0 -> ./apps/mobile
  ├── @testing-library/react-native@14.1.1
  ├── @types/react@19.3.3
  ├── eslint-plugin-react-hooks@7.1.1
  ├── expo-constants@58.0.16
  ├── expo-linking@58.0.17
  ├── expo-router@58.0.35
  ├── expo@58.1.2
  ├── i18next@27.2.12
  ├── jest-expo@58.0.16
  ├── react-i18next@18.0.3
  ├── react-native-safe-area-context@5.11.1
  ├── react-native-screens@4.31.0
  ├── react-native@0.88.2
  └── react@19.3.0
```

## AC-6: `git check-ignore apps/mobile/.env` (exit 0)

```
apps/mobile/.env
```

## AC-17: clean run on Node 26

Setup for all Docker runs: `export WORKTREE_PATH=$PWD TEST_DB_NAME=ticket_gb_002`, then
`docker compose -f .agentic/docker/compose.yml -p agentic-shared run --rm <service> sh -c '<cmd>'`.

### Chain as specified: exit 1

Command (service `mobile`):
`node -v && npm ci && npm run build:shared && npm run lint && npm test && npm run build`

- `node -v`: `v26.14.0`
- `npm ci`: `added 1284 packages, and audited 1288 packages in 24s`
- `build:shared` and `lint`: exit 0 (chain continued)
- `npm test` (runs all workspaces):
  - `@gymbro/api`: **fails**, 2 suites, 3 tests failed, 2 passed
  - `@gymbro/mobile`: `Test Suites: 16 passed, 16 total`, `Tests: 224 passed, 224 total`
  - `@gymbro/shared`: `No tests found, exiting with code 0` (`jest --passWithNoTests`)
- The `&&` chain stopped at `npm test`, so `npm run build` did not run in this invocation.

API failure, verbatim (trimmed):

```
FAIL src/modules/health/__tests__/health.controller.spec.ts
  Must use import to load ES Module: /workspace/node_modules/@nestjs/common/index.js
FAIL src/config/__tests__/environment.spec.ts
  TypeError: Reflect.getMetadata is not a function   (3 tests)
Test Suites: 2 failed, 2 total
Tests:       3 failed, 2 passed, 5 total
npm error workspace @gymbro/api@0.0.0
```

**Cause: this branch predates the GB-001 merge.** `origin/main` contains `950fdef Merge pull
request #1 ... gb-001-api-unit-tests-fail-nestjs-12-is-esm-only-jest-runs-the-api-as-commonjs`.
This branch is based on `8549828`, which does not contain it, and `apps/api` is unchanged by
GB-002. The failure is the known GB-001 defect, not a GB-002 defect. It should disappear when the
branch is merged with or rebased onto `origin/main` (not done here, no code changes, so not
verified).

### Build, run separately: exit 0

Command (service `mobile`): `node -v && npm ci && npm run build:shared && npm run build`

```
v26.14.0
... (expo export, ios and android bundles)
Exported: dist
> @gymbro/shared@0.0.0 build
> tsc -p tsconfig.build.json
```

`npm run build` (api, mobile, shared) exits 0.

## AC-18: clan Docker validation (commands from `workflow.yaml`)

| Service | Phase | Exit | Output |
|---|---|---|---|
| mobile | test | 0 | `Test Suites: 16 passed, 16 total`, `Tests: 224 passed, 224 total` |
| mobile | lint | 0 | no findings |
| shared | test | 0 | `No tests found, exiting with code 0` (`--passWithNoTests`) |
| shared | lint | 0 | no findings |
| api | lint | 0 | no findings |
| api | test | 1 | migration `20261209000000_init` applied; then the same API failure as in AC-17 (`Test Suites: 2 failed`, `Tests: 3 failed, 2 passed`); integration tests did not run |

The `api test` failure is caused by the missing GB-001 fix on this branch (see AC-17). It is
not in GB-002 scope.

## AC-20: `npx expo install --check` in `apps/mobile` (Docker, Node 26, exit 0)

```
v26.14.0
Dependencies are up to date
```

## AC-21: `npx expo config --json` in `apps/mobile` (Docker, Node 26, exit 0)

`apps/mobile/.env` was copied from `.env.example` (only the public value
`EXPO_PUBLIC_API_BASE_URL=http://localhost:3000`) and deleted afterwards (`ls` confirms it is
gone). Output, trimmed (`_internal` paths omitted):

```
{"name":"GymBros","slug":"gymbro","scheme":"gymbro","version":"0.0.0",
 "platforms":["ios","android"],"orientation":"default","userInterfaceStyle":"dark",
 "splash":{"image":"./assets/logo.jpeg","resizeMode":"contain","backgroundColor":"#000000"},
 "ios":{"infoPlist":{"CFBundleDevelopmentRegion":"de"}},"plugins":["expo-router"],
 "sdkVersion":"58.0.0","extra":{"router":{"asyncRoutes":{"web":true}}}, ...}
```
