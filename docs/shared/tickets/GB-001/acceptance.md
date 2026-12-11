---
verdict: rejected   # accepted | rejected
---

# Acceptance: GB-001

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Rejected: the fix and docs match the spec on paper, but no test was executed, so there is no
evidence that `npm test` passes on Node 26. The ticket's goal is a green test run.

## Story fit
The "user" of this bug ticket is every developer and every `clan run` that touches `api`: they
need `npm test` to be green on Node 26. AC-1 is read as "2 suites, 8 tests" (see Assumptions).

- AC-1: **not proven.** `test-report.md` has `passed: 0`, `failed: 0`, "Not verified". There is
  no `npm test` output from Node 26 in the worktree. The config change (`NODE_OPTIONS` flag,
  `setupFiles`, `moduleNameMapper` in `apps/api/package.json`) looks right on review, but that
  does not prove the run passes.
- AC-2: **not proven.** The clan container run (`node:26` + `postgres:18`) was not executed, and
  no `validate` log for this branch is available.
- AC-3: **partly proven.** Statically met: no test file imports `reflect-metadata`, and both
  Jest configs list it in `setupFiles`. Not run.
- AC-4: **not proven.** Build, `node dist/main.js` and `GET /v1/health` = 200 were not run. The
  diff leaves `apps/api/src/**`, `tsconfig.build.json` and the Prisma generator unchanged, so a
  regression is unlikely, but it was not shown.
- AC-5: **not proven.** `npm run lint` was not run.
- AC-6: **met.** ADR `docs/shared/decisions/2026-12-11-api-module-format-and-jest.md` names
  option 3 and says why not 1 and 2. `CLAUDE.md:23`, `docs/architecture.md:225` and
  `docs/onboarding.md:32` describe the module format consistently.

Scope: nothing out of scope was built. No package or version change, no test deleted, skipped
or weakened, `packages/shared` untouched, no `npm audit` or `allowScripts` work.

## Documentation checked
- [x] README / onboarding updated (developer): `docs/onboarding.md` explains the flag for
  running Jest outside the npm scripts. README needs no change.
- [x] architecture.md updated if the structure changed (architect): §6, §8 and §9 updated.
  Open review note: the `moduleNameMapper` is missing from the §6 row and the ADR. The ADR also
  still says "Premise to verify in T1". Does not block, should be fixed in the knowledge phase.
- [x] accessibility.md updated (tester): not applicable, no UI.
- [x] styleguide.md consistent with the change (ux-designer): not applicable, no UI.

## Reasons for rejection
- Missing test evidence for AC-1, AC-2, AC-4 and AC-5 (and the run part of AC-3). Needed:
  output with exit codes, on Node 26 or in the clan container, for:
  1. `npm ci` and `npm test` at the root: API shows 2 suites and 8 tests passed,
     `@gymbro/shared` passes, exit 0.
  2. `npm run test:integration -w @gymbro/api` against PostgreSQL 18: 3 tests passed, exit 0
     (or the clan `validate` log of the `api` test command for this branch).
  3. `npm run lint`: exit 0.
  4. `npm run build -w @gymbro/api`, then `node dist/main.js` and `GET /v1/health` = 200.
- The gap is caused by the environment, not by a known defect. The headless run has no
  `node_modules` and Node 25.8.2, and the permission list blocks `npm ci` and `docker`. If the
  developer cannot run the commands either, escalate to Kübra instead of looping.

## Assumptions
- AC-1 is checked against 8 unit tests (5 environment + 3 health), not 5. The 5 in the spec came
  from the broken run (plan, review and test report agree). Kübra should correct the number in
  the spec.
