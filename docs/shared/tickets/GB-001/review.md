---
blocker: 0   # must be fixed before the tester sees it
note: 5      # worth knowing, does not block
---

# Review: GB-001

> Written by the software-architect in the review phase. Round 2, after the PO rejection
> (missing run evidence). The code diff is unchanged since round 1 (`0b34afd`); `43953ca` only
> adds ticket docs.

## Verdict
The fix is configuration-only and matches the plan and ADR 2026-12-11 (option 3). Unit and
integration configs use the same mechanism, no source, test or package changed. Nothing here
blocks. The open point is evidence, not code: AC-4 is not covered by `validate`, and the
review environment (Node 25, no `node_modules`) cannot run it either, so it needs Kübra (note 5).

## Blockers
None.

## Notes
- `docs/shared/decisions/2026-12-11-api-module-format-and-jest.md:62-73` and
  `docs/architecture.md:225` — neither the ADR decision nor the §6 "Module format" row mentions
  the `moduleNameMapper` `"^(\\.{1,2}/.*)\\.js$": "$1"` that is now in both Jest configs
  (`apps/api/package.json:52-54`, `apps/api/test/jest-integration.json:6`). Scenario: someone
  writes a third Jest config, or tidies one, from the ADR alone and drops the mapper. The health
  suites then fail with "Cannot find module './enums.js'" from the generated Prisma client, and
  the ADR gives no hint why. → Add one bullet to the ADR decision: "Both configs map relative
  `.js` specifiers to extensionless ones (`moduleNameMapper`), because the `prisma-client`
  generator emits `.js` imports in TypeScript." Add the same half-sentence to the §6 row.
  (Carried over from round 1, still open; knowledge phase.)
- `docs/shared/decisions/2026-12-11-api-module-format-and-jest.md:8-12, 27-28` — status and
  context still say "Premise to verify in T1". The `validate` phase of this branch passed in the
  `node:26` container, which runs the health suite, so the premise is now verified. Scenario: a
  later reader cannot tell whether the decision rests on an unchecked assumption. → Replace with
  "Premise verified in GB-001 (Node 26, Jest 30.5.2, clan validate)". (Carried over, knowledge
  phase.)
- `docs/shared/tickets/GB-001/spec.md:29` and AC-1 — the spec expects "5 of 5 tests"; after the
  fix the unit run has 2 suites with **8** tests (5 environment + 3 health). Plan, test report
  and acceptance already read AC-1 as 8. Scenario: a later check against 5 reports a
  non-defect. → Kübra corrects the number in the approved spec; until then check against 8.
- `.agentic/workflow.yaml:20` — the headless allow list contains `Bash(npx jest *)`, which runs
  Jest without `--experimental-vm-modules` and reproduces failure 1. Scenario: a developer agent
  in a later API ticket runs `npx jest src/modules/…`, sees "Must use import to load ES
  Module" and "fixes" it with `transformIgnorePatterns` (option 2, rejected in the ADR). → Out of
  scope for this ticket; in a small chore, replace `npx jest *` with nothing (the existing
  `npm test *` / `npm run *` already allow `npm test -w @gymbro/api -- <pattern>`).
- `.agentic/workflow.yaml:65-74` — AC-1, AC-2 and AC-5 are proven by the green `validate` run
  (the same npm scripts in `node:26` + `postgres:18`). AC-4 (`npm run build`, `node
  dist/main.js`, `GET /v1/health` = 200) is not: `validate` neither builds nor starts the API,
  and headless phases cannot run `npm ci` or Docker. Scenario: the PO rejects again for the same
  reason and the ticket loops. → Kübra runs AC-4 once locally on Node 26 before merging (the
  diff does not touch `src/**`, `tsconfig.build.json` or the Prisma generator, so a regression
  is unlikely). Follow-up chore: add `npm run build --workspace @gymbro/api` to the `api` `lint`
  command so build breakage is caught in every run.

## Checked
- [x] Every acceptance criterion is implemented
  - AC-1/AC-3: `setupFiles: ["reflect-metadata"]` in both configs (`apps/api/package.json:44-46`,
    `apps/api/test/jest-integration.json:4`); no test file imports it. Flag set via
    `NODE_OPTIONS` in both scripts (`apps/api/package.json:14-15`), appended to any existing
    value; `sh` syntax works on macOS and in `node:26`.
  - AC-2: `.agentic/workflow.yaml:73-74` calls the same scripts, so it gets the flag unchanged.
  - AC-4: build and runtime inputs unchanged; run evidence missing (note 5).
  - AC-5: no lint-relevant code changed; `validate` lint is green.
  - AC-6: ADR names option 3 and why not 1 and 2. `CLAUDE.md:23`, `docs/architecture.md:225`,
    `docs/onboarding.md:32-34` agree; ADR linked in `docs/architecture.md:281` and
    `docs/index.md:33`. Gaps in notes 1 and 2.
  - Not re-run in this review: the review environment has Node 25 and no `node_modules`.
- [x] Architecture and layer boundaries respected: no code change; ADR in
  `docs/shared/decisions/`; `packages/shared` untouched
- [x] Error handling, input validation, no secrets in code: not affected; no secrets in the diff
- [x] Tests cover the change (bug: a failing test came first): the existing failing suites are
  the reproduction and are unchanged (no `*.spec.ts` / `*.integration-spec.ts` in the diff).
  `environment.spec.ts` guards `setupFiles`; `health.controller.spec.ts` guards flag and mapper.
- [x] Lint rules (function length, complexity) hold: config and docs only
- [x] No new package and no version change: `package-lock.json` unchanged
