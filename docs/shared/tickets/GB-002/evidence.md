# Evidence: GB-002

Command evidence for the acceptance criteria that the PO could not run (acceptance.md, round 6,
"Reasons for rejection"). Run by a developer, same approach as GB-001.

- Date: 2026-12-11
- Branch: `feat/GB-002-gb-002-expo-app-skeleton-apps-mobile` (re-run on 2026-12-14 after merging `origin/main`, merge commit `06fcc90`)
- Host Node (AC-1, AC-6): `v25.8.2`. Docker Node (AC-17 to AC-21): `v26.14.0` (image `node:26`)
- Docker: Engine 29.9.3, compose project `agentic-shared`, file `.agentic/docker/compose.yml`,
  test database `ticket_gb_002` in the `postgres:18` service.
- No application code was changed (merge of `origin/main` only). `.env` was created and deleted again for AC-21.

| AC | Command | Exit | Result |
|---|---|---|---|
| AC-1 | `npm ls -w @gymbro/mobile` | 0 | pass |
| AC-6 | `git check-ignore apps/mobile/.env` | 0 | pass |
| AC-17 | `npm ci && build:shared && lint && test && build` (Docker, Node 26) | 0 | pass (re-run after merging `origin/main`; earlier run failed only because GB-001 was missing) |
| AC-18 | six clan validation commands (Docker) | 0 x6 | pass (re-run after merging `origin/main`) |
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

## AC-17: clean run on Node 26 (re-run after merge, exit 0)

Merged `origin/main` (contains the GB-001 API fix) into the ticket branch on 2026-12-14; one
conflict in `docs/index.md` (both knowledge entries kept). `package-lock.json` unchanged by the merge.

Setup: `export WORKTREE_PATH=$PWD TEST_DB_NAME=ticket_gb_002`, then
`docker compose -f .agentic/docker/compose.yml -p agentic-shared run --rm mobile sh -c '<cmd>'`.

Command: `node -v && npm ci && npm run build:shared && npm run lint && npm test && npm run build`
Exit code: **0** (whole chain). Trimmed output:

```
v26.14.0
added 1284 packages, and audited 1288 packages in 39s
@gymbro/api:    Test Suites: 2 passed, 2 total   Tests: 8 passed, 8 total
@gymbro/mobile: Test Suites: 16 passed, 16 total Tests: 224 passed, 224 total
(expo export, ios and android bundles) Exported: dist
```

The previous run (2026-12-11, before the merge) failed in `@gymbro/api` tests because the branch
lacked the GB-001 fix; that failure is gone.

## AC-18: clan Docker validation (commands from `workflow.yaml`, after merge)

| Service | Phase | Exit | Output |
|---|---|---|---|
| api | test | 0 | migrations deployed; unit `Test Suites: 2 passed`, `Tests: 8 passed`; integration `Test Suites: 1 passed`, `Tests: 3 passed` |
| api | lint | 0 | no findings |
| mobile | test | 0 | `Test Suites: 16 passed, 16 total`, `Tests: 224 passed, 224 total` |
| mobile | lint | 0 | no findings |
| shared | test | 0 | `No tests found, exiting with code 0` (`--passWithNoTests`) |
| shared | lint | 0 | no findings |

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
