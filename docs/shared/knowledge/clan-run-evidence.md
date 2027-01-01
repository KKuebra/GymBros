# Run evidence in headless clan phases

> Knowledge entry. Learned in GB-001, where the PO rejected twice for missing run output.

## Question
Why can the test and accept phases not run the checks themselves, and how is run evidence
produced instead?

## Answer
- **Limits of the headless phases (as of 2026-12-11):** the worktree has no installed
  `node_modules` (`node_modules/` and `apps/api/node_modules/` are empty mount points left by
  the validation container). `npm ci` and `docker compose … run` are not on the permission list.
  The machine path has Node 25 / 24, not 26. So `npm test` ends with `jest: command not found`
  (exit 127), and nothing counts as a run.
- **What `validate` covers:** the `api` commands in `.agentic/workflow.yaml` run `lint`,
  `test` and `test:integration` in `node:26` + `postgres:18`. They do **not** build or start the
  API, so an AC like "`node dist/main.js` answers `GET /v1/health` with 200" needs a separate run.
  The test and accept phases do not get the `validate` log.
- **Working way to produce evidence:** run all steps in the validation container with one
  script and record the exit codes, then save the output as `evidence.md` in the ticket folder:

  ```sh
  WORKTREE_PATH=<worktree> TEST_DB_NAME=agentic_test_<ticket> \
  docker compose -f .agentic/docker/compose.yml -p agentic-shared run --rm api sh /evidence.sh
  ```

  Steps in the script, from the repo root: `npm ci`, `npm test`, `npm run lint`,
  `npm run test:integration -w @gymbro/api`, `npm run build -w @gymbro/api`, then start
  `node dist/main.js` in `apps/api` and poll `GET http://localhost:3000/v1/health`. Print
  `node -v` and redact the password in `DATABASE_URL`.
- Name the tested commit hash in `evidence.md`; the PO noted its absence in GB-001.
- **App commands (GB-002):** use the `mobile` service, not `api`: it has its own anonymous
  volumes for `apps/mobile/node_modules` and `packages/shared/node_modules`, so the container
  install does not overwrite the host's. One `sh -c` chain covers AC-style checks:

  ```sh
  export WORKTREE_PATH=$PWD TEST_DB_NAME=ticket_<id>
  docker compose -f .agentic/docker/compose.yml -p agentic-shared run --rm mobile \
    sh -c 'node -v && npm ci && npm run build:shared && npm run lint && npm test && npm run build'
  ```

  `npx expo install --check` and `npx expo config --json` run the same way with
  `cd apps/mobile` in the chain. `npm ls`, `git check-ignore` and `npx expo …` are still refused
  in the headless test and accept phases (GB-002 rounds 5–6), so a developer runs them once and
  records the output in `evidence.md`; another clan round cannot produce it.
- **Stale base:** if the branch lacks a fix already on `main` (GB-002 lacked the GB-001 API fix),
  root `npm test` fails in an untouched workspace. Merge `origin/main` and re-run before
  recording evidence.
- **Mobile timeouts in a full `npm test` (GB-031):** `TextField`, `SearchField` and `SwipeTutorial`
  timed out once in the first container run, on a branch without app changes. Alone with
  `--runInBand` and in two further full runs they passed. Likely cause is load on a cold container
  (not proven). Check whether the branch touches `apps/mobile`, re-run, and report both runs.
- **Before/after performance (GB-031):** compare against a throwaway copy of the branch with only the
  changed modules reverted to `origin/main`, on the same database. Warm up first, alternate the
  rounds and compare the median: single feed p95 rounds differed by up to 24 % while the median
  differed by about 1 %.
- `.agentic/` changes (e.g. the `agentic_prisma_cache` volume) take effect only after merge:
  clan reads `.agentic` from the main checkout.

## Where it applies
- Every ticket whose acceptance criteria need a test run, build or started server
- `.agentic/workflow.yaml` (permission list, `validate` commands)

## Source
- GB-001: `test-report.md` (blocked checks), `review.md` note 5, `acceptance.md`
  (backlog proposals), `evidence.md`
- GB-002: `review.md` (first note), `test-report.md` ("Not run"), `evidence.md`
- GB-031: `test-report.md` (performance table, note 1)

_Last confirmed: 2026-12-14 in GB-002; mobile timeouts and performance added 2027-01-01 in GB-031_
