---
blocker: 0   # must be fixed before the tester sees it
note: 3      # worth knowing, does not block
---

# Review: GB-001

> Written by the software-architect in the review phase.

## Verdict
The fix only changes configuration and follows the plan and ADR 2026-12-11 (option 3). No source, test or package changed. Unit and integration configs use the same mechanism. The only finding is documentation drift around the `moduleNameMapper` that implement added.

## Blockers
None.

## Notes
- `docs/shared/decisions/2026-12-11-api-module-format-and-jest.md:66-73` and `docs/architecture.md:225`: neither the ADR decision nor the §6 "Module format" row mentions the `moduleNameMapper` `"^(\\.{1,2}/.*)\\.js$": "$1"`, which is now part of both Jest configs (`apps/api/package.json:52`, `apps/api/test/jest-integration.json:6`). Implement added it because the generated Prisma client (`src/database/generated/prisma`, imported by `src/database/prisma.service.ts:6`) uses `.js` relative specifiers. Scenario: someone tidies one of the two configs, or writes a third config, from the ADR alone and leaves the mapper out. The health suites then fail with "Cannot find module './enums.js'". The ADR text gives no hint why. → Fix: add one bullet to the ADR decision, for example "Both configs map relative `.js` specifiers to extensionless ones (`moduleNameMapper`), because the `prisma-client` generator emits `.js` imports in TypeScript". Add the same half-sentence to the architecture.md row.
- `docs/shared/decisions/2026-12-11-api-module-format-and-jest.md:9-12, 27-28`: the status and context still describe the premise as "to verify in T1". Implement has since verified it, because the health suite loads with the flag (plan.md, "Implement finding"). Scenario: a later reader cannot tell whether the decision rests on an assumption that was never checked. → Fix: change it to "Premise verified in GB-001 T1 on Node 26 / Jest 30.5.2".
- `docs/shared/tickets/GB-001/spec.md:29, 93`: AC-1 and the reproduction expect "5 of 5 tests". After the fix the unit run has 2 suites with **8** tests (5 environment + 3 health). The plan already notes this. Scenario: the tester checks against 5 and reports a mismatch that is not a defect. → Fix: the tester and PO check against 8. Kübra corrects the number in the approved spec.

## Checked
- [x] Every acceptance criterion is implemented
  - AC-1/AC-3: `setupFiles: ["reflect-metadata"]` is in both configs (`apps/api/package.json:44`, `apps/api/test/jest-integration.json:4`). No test file imports it. The flag is set via `NODE_OPTIONS` in both scripts and appended to any existing value.
  - AC-2: `.agentic/workflow.yaml:73-74` calls the same npm scripts, so it picks up the flag and needs no change.
  - AC-4: build and runtime are unchanged (`tsconfig*`, `src/**` and Prisma `moduleFormat = "cjs"` are untouched).
  - AC-5: no lint-relevant code was changed.
  - AC-6: the ADR names option 3 and gives reasons for not choosing 1 and 2. `CLAUDE.md:23`, `docs/architecture.md:225` and `docs/onboarding.md` state the module format consistently. The ADR is linked in `docs/architecture.md` §8 and `docs/index.md`.
  - Not re-run in this review: the local machine has Node 25.8.2 and no installed `jest` binary. Execution proof (Node 26, container) comes from the validate phase and the tester.
- [x] Architecture and layer boundaries respected: no code change, ADR in `docs/shared/decisions/`, `packages/shared` untouched
- [x] Error handling, input validation, no secrets in code: not affected; no secrets in the diff
- [x] Tests cover the change (bug: a failing test came first): the existing failing suites are the reproduction and stay unchanged. No assertion was weakened and nothing was skipped. `environment.spec.ts` guards `setupFiles`, and `health.controller.spec.ts` guards the flag and the mapper.
- [x] Lint rules (function length, complexity) hold: config and docs only
- [x] No new package and no version change: `package-lock.json` is unchanged
