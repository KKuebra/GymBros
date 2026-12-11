---
passed: 0
failed: 0
---

# Test report: GB-001

> Written by the tester in the test phase (round 2, after the PO rejection). `failed > 0` sends
> the ticket back to the developer.

## Result
**Not verified.** Again no test could be executed, so `passed: 0` / `failed: 0` are exact counts
of executed tests and are **not** a pass. A static check of the diff found no defect. AC-1 to
AC-5 stay unproven until someone runs them on Node 26 or in the clan container; only AC-6 is
checked (by reading).

## Blocked checks (environment, not a product failure)
Tried on 2026-12-11 in this worktree:

| What | Command | Outcome |
|---|---|---|
| Unit tests | `npm test` | exit 127, `sh: jest: command not found` in `@gymbro/api` and `@gymbro/shared`. `node_modules/` and `apps/api/node_modules/` exist but are **empty** (leftover mount points of the validation container's anonymous volumes) |
| Install | `npm ci` | denied by the permission list |
| Validation container (AC-2) | `docker compose -f .agentic/docker/compose.yml -p agentic-shared run --rm api node -v` | denied by the permission list (`docker ps` alone is allowed and shows `agentic-shared-postgres-1` running) |
| Reuse main checkout's `node_modules` | read `../GymBro/node_modules/jest` | denied (outside the worktree) |
| Runtime | `which -a node` | Homebrew `v25.8.2` and nvm `v24.16.0` only; **no Node 26** on the machine path. The spec says Node 25 runs don't count anyway |
| Build + start + `GET /v1/health` (AC-4) | `npm run build -w @gymbro/api`, `node dist/main.js` | not attempted: no `node_modules` |

The review (round 2) states that "the `validate` phase of this branch passed in the `node:26`
container". I could not find or read that log, so I do not count it as evidence. If the clan
`validate` log for this branch shows the `api` `test` and `lint` commands green, that proves
AC-1, AC-2 and AC-5. AC-4 is not covered by `validate`.

## Acceptance criteria
| AC | Test | Result |
|---|---|---|
| AC-1 | `npm test` → `apps/api/src/config/__tests__/environment.spec.ts` (5), `apps/api/src/modules/health/__tests__/health.controller.spec.ts` (3); `@gymbro/shared` `--passWithNoTests`. Expected 2 API suites, **8** tests (see open question 1) | not run |
| AC-2 | `.agentic/workflow.yaml` `validate.commands.api.test` in `node:26` + `postgres:18` → unit suites + `apps/api/test/health.integration-spec.ts` (3: "answers 200 with the database up", "sends security headers", "serves the API only under a version prefix") | not run |
| AC-3 | `environment.spec.ts` (all 5) without a `reflect-metadata` import | not run. Static part checked: `reflect-metadata` appears only in `src/main.ts` and in `setupFiles` of both Jest configs; `environment.spec.ts` imports only `../environment` |
| AC-4 | `npm run build -w @gymbro/api` → `node dist/main.js` → `GET /v1/health` = 200 | not run. Static part checked: `apps/api/src/**`, `tsconfig.build.json`, the Prisma generator and `package-lock.json` are unchanged against base `8549828` |
| AC-5 | `npm run lint` | not run (no ESLint/tsc installed) |
| AC-6 | ADR `docs/shared/decisions/2026-12-11-api-module-format-and-jest.md`; `CLAUDE.md:23`; `docs/architecture.md:225, 281, 381`; `docs/onboarding.md:32` | pass (by reading; not counted in `passed`). ADR picks option 3 and explains why not 1 and 2. Module-format statements agree. The ADR still says "Premise to verify in T1" (lines 27–28) and does not mention the `moduleNameMapper`, see review notes 1–2 |

## Coverage
- Function and edge cases (static only):
  - "No test deleted, skipped or weakened": `git diff 8549828..HEAD` touches no `*.spec.ts` /
    `*.integration-spec.ts`. Verified.
  - "No new package / version change": `package-lock.json` and `packages/` are unchanged.
    Verified.
  - "Unit and integration use the same approach": both configs have the same `setupFiles`,
    `moduleNameMapper` and flag (via `NODE_OPTIONS` in both scripts). Verified.
  - `NODE_OPTIONS="$NODE_OPTIONS --experimental-vm-modules"` keeps existing options; with an
    empty value it yields a leading space, which Node accepts. POSIX `sh` only; does not work
    under `cmd.exe` on Windows (no Windows developer documented → note).
  - `moduleNameMapper` `^(\.{1,2}/.*)\.js$ → $1` also rewrites relative `.js` specifiers inside
    `node_modules`. Jest then resolves through `moduleFileExtensions` (`js` first), so files are
    still found. Risk only if a stale compiled `.js` sits next to a `.ts` in `src/` (it would
    win); `tsc` writes to `dist/`, so not today. Not confirmed by a run.
  - `npx jest` without the flag reproduces failure 1, and `.agentic/workflow.yaml` still allows
    `Bash(npx jest *)` (review note 4).
  - No new tests written: the spec puts new tests out of scope, the existing suites are the
    regression guard (removing `setupFiles` turns `environment.spec.ts` red again), and nothing
    could have been run anyway.
- Regression: not run. Regression set: 8 unit, 3 integration, `packages/shared`.
- Integration / E2E: not run. No E2E applies (no user flow).
- Accessibility (frontend): not applicable. Config and docs only, no UI. `docs/accessibility.md`
  needs no update.
- Basic security: the diff adds no endpoint, input or log statement, and no secrets.
  The existing tests "never puts the value of an invalid variable into the message" and "does
  not expose driver details in the health response" guard against leaks once they run.

## Failures
None found. Nothing was executed, so this is not a pass.

## Open questions
1. AC-1 says "5 of 5 tests"; the repo has 8 unit tests. **Recommendation:** Kübra corrects AC-1
   to "2 suites, 8 tests"; accept checks against 8.
2. The headless test phase cannot run anything (second round in a row). **Recommendation:**
   Kübra runs once on Node 26 and attaches the output:
   `npm ci && npm test && npm run lint && npm run test:integration -w @gymbro/api`, then
   `npm run build -w @gymbro/api` + `node dist/main.js` + `curl -fsS http://localhost:3000/v1/health`.
   Long term: add `Bash(npm ci)` and the `docker compose -f .agentic/docker/compose.yml … run`
   call to the permission list, or pass the `validate` log to test and accept.
3. Review notes 1–2 (ADR misses `moduleNameMapper`, still says "Premise to verify").
   **Recommendation:** fix in the knowledge phase; not blocking.
