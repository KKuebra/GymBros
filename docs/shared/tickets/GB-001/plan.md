# Plan: GB-001

> Written by the software-architect in the plan phase, next to `tasks.md`.
> Decision: [ADR 2026-12-11 — API module format and Jest](../../decisions/2026-12-11-api-module-format-and-jest.md).

## Approach
Configuration-only fix; no change in `apps/api/src/`, no new or upgraded package.

The API stays **CommonJS** (option 3 of the spec). The runtime already loads the ESM-only
NestJS 12 packages through Node 26's native `require(esm)`. Jest has to do the same inside its
sandbox:

1. **Failure 1 (ESM load):** `jest-runtime` 30 implements `require(esm)` on top of
   `vm.SourceTextModule`. Node only exposes that API when started with
   `--experimental-vm-modules`. Jest therefore runs with that flag, set through `NODE_OPTIONS`
   in the two npm scripts `test` and `test:integration` of `apps/api`. ts-jest stays in CommonJS
   mode, and test and source files keep compiling to CommonJS as before.
2. **Failure 2 (`Reflect.getMetadata`):** both Jest configs get
   `"setupFiles": ["reflect-metadata"]`, which loads the polyfill into every test file's global
   scope before the test runs. No test file imports it. `src/main.ts` keeps its import for the
   runtime.

Unit and integration tests use the identical mechanism (same flag, same `setupFiles`).
`packages/shared` (ESM, own Jest config) is not touched.

Why not options 1 and 2: see the ADR. In short, option 1 also needs the flag and rewrites the
whole API. Option 2 transforms `node_modules` per dependency, which is a workaround and tests
different code than production runs.

## Reused
- Existing tests are the TDD reproduction and stay unchanged:
  `apps/api/src/config/__tests__/environment.spec.ts` (5 tests),
  `apps/api/src/modules/health/__tests__/health.controller.spec.ts` (3 tests),
  `apps/api/test/health.integration-spec.ts` (3 tests).
- Existing ts-jest transform config in both Jest configs (unchanged).
- `reflect-metadata` (already a dependency, approved). Jest's `setupFiles` resolves it as a
  module name, so no new setup file is needed.
- Clan validation command for `api` in `.agentic/workflow.yaml` already calls the two npm
  scripts, so it picks up the flag without a change.

## Changes
- `apps/api/package.json`
  - `scripts.test`: `NODE_OPTIONS=\"$NODE_OPTIONS --experimental-vm-modules\" jest`
  - `scripts.test:integration`:
    `NODE_OPTIONS=\"$NODE_OPTIONS --experimental-vm-modules\" jest --config test/jest-integration.json --runInBand`
  - `jest` block: add `"setupFiles": ["reflect-metadata"]`.
  - Appending to an existing `NODE_OPTIONS` keeps options a developer or container sets. npm
    runs scripts with `sh`, both on macOS and in `node:26`, so this syntax is valid in both.
- `apps/api/test/jest-integration.json`: add `"setupFiles": ["reflect-metadata"]`.
- `apps/api/tsconfig.json`: update the comment above `verbatimModuleSyntax`. "Jest (ts-jest)
  runs CommonJS" stays true; add one line pointing to the ADR. No option changes.
- `CLAUDE.md` (line "Module format"), new text:
  "Module format: the API compiles to CommonJS and loads the ESM-only NestJS 12 packages through
  Node's `require(esm)`; its Jest scripts run with `--experimental-vm-modules` (ADR
  2026-12-11). `packages/shared` is ESM."
- `docs/onboarding.md` (tests section): one line saying that running API Jest outside the npm
  scripts (e.g. `npx jest`, IDE runner) needs `NODE_OPTIONS=--experimental-vm-modules`.
- Already done in the plan phase (architect): ADR file, `docs/architecture.md` (§6 module
  format row, §8 ADR row, §9 risk row) and the ADR entry in `docs/index.md`.

Not changed: `apps/api/src/**`, `tsconfig.base.json`, `tsconfig.build.json`, the Prisma
generator (`moduleFormat = "cjs"`), `.agentic/workflow.yaml`, `packages/shared`,
`package-lock.json`.

## Test strategy
- Bug, TDD: the failing tests already exist (spec, "Bug only: reproduction"). T1 records the
  red state and verifies the ADR premise before any fix. No assertion is changed, and nothing is
  skipped or deleted.
- After the fix (all through the scripts, exit code 0):
  - `npm test` at the root: AC-1, AC-3. The API unit run shows 2 suites and 8 tests passing.
  - `npm run test:integration -w @gymbro/api` against PostgreSQL: AC-2 (locally against
    `docker compose` Postgres; in clan via the `api` validation command).
  - `npm run lint`: AC-5.
  - Built app: `npm run build -w @gymbro/api`, then from `apps/api` start
    `node dist/main.js` in the background with a valid `DATABASE_URL`, poll
    `GET http://localhost:3000/v1/health` until it answers 200 (or a timeout of about 15 s), and
    stop the process. This proves AC-4 with an exit code, as required by the ADR on manual tests.
  - AC-6: the ADR exists. `grep -n "experimental-vm-modules\|CommonJS"` over `CLAUDE.md` and
    `docs/architecture.md` shows the same statement in both.
- Regression guard: AC-3 is guarded by `environment.spec.ts` itself. If `setupFiles` is
  removed, it fails again with `Reflect.getMetadata is not a function`.

## Decisions
- [docs/shared/decisions/2026-12-11-api-module-format-and-jest.md](../../decisions/2026-12-11-api-module-format-and-jest.md):
  the API stays CommonJS; Jest runs with `--experimental-vm-modules` and `setupFiles:
  ["reflect-metadata"]`, for both unit and integration tests.

## Risks / open questions
- **Premise not verified in the plan phase.** No network access and no installed
  `node_modules` were available here, so the claim "Jest 30.5.2 loads ESM via `require` once
  `--experimental-vm-modules` is set" comes from how `jest-runtime` is built, not from a run.
  T1 checks it first, with a one-off run and a look at `node_modules/jest-runtime/build/`.
  **If it fails, the developer stops and escalates** (ADR back to `proposed`) instead of
  switching to option 2 or 1 on their own. Both need a new decision, and option 2 may need an
  unapproved Babel plugin.
- **AC-1 test count is wrong in the spec.** The spec expects "5 of 5 tests". That number comes
  from the failing run, in which only `environment.spec.ts` (5 tests) loaded and
  `health.controller.spec.ts` (3 tests) did not. After the fix the unit run has **2 suites and 8
  tests**. Decision: read AC-1 as "both API suites run, all 8 unit tests pass, exit code 0". The
  tester and the PO should check against 8, not 5. The spec is not edited here because it is
  approved. Kübra may want to correct the number.
- **Experimental Node flag.** `--experimental-vm-modules` is still flagged on Node 26, so its
  behaviour could change in a Node minor. This affects test runs only, never the built app.
  Mitigation: `.nvmrc` and the `node:26` image pin the major; the ADR names the trigger for
  revisiting (Node unflags it, or the stack moves to ESM).
- **`ExperimentalWarning` in test output.** Accepted and not suppressed
  (`--disable-warning=ExperimentalWarning` would also hide unrelated warnings).
- **Running Jest directly.** `npx jest` without the flag fails with the original error. This is
  documented in `CLAUDE.md` and onboarding. The clan permission list allows `npx jest *`, so
  developers in headless runs should use `npm test -w @gymbro/api -- <pattern>` instead.
- **Local Node version.** The machine used for planning runs Node 25.8.2, while `.nvmrc` and
  `engines` require 26. Reproduce and verify on Node 26 (`nvm use`), as the spec says; results on
  25 do not count.
- **Implement finding: `.js` import specifiers in the generated Prisma client.** With the flag
  set, the health suite loaded the Nest packages but then failed in `jest-resolve` with "Cannot
  find module". The Prisma `prisma-client` generator emits TypeScript with relative imports
  ending in `.js` (`./enums.js`, `./internal/class.js`). `tsc` maps them to the `.ts` files,
  Jest's resolver does not. This was hidden before because the suite failed earlier. Fix
  (developer assumption, same files as the plan, no new package, decision unchanged): both
  Jest configs get the standard ts-jest mapper
  `"moduleNameMapper": { "^(\\.{1,2}/.*)\\.js$": "$1" }`. It strips `.js` from relative
  specifiers only; Jest then resolves through `moduleFileExtensions` (`.js` in packages, `.ts`
  in `src/`). The generator config stays unchanged.
- **Rework after PO rejection (missing run evidence).** The rejection names no defect, only
  missing output for AC-1, AC-2, AC-4 and AC-5. The implement environment has the same limits as
  test and accept: Node 25.8.2, no `node_modules`, and `npm ci` and `docker` are not on the
  permission list. So no code change was made in this round. Evidence for AC-1, AC-2 and AC-5
  (Node 26 container) is the `validate` log of this branch. AC-4 (build, start,
  `GET /v1/health`) is not covered by `validate` and needs a run by Kübra or a permission change.
  Escalated to Kübra as the PO asked, so the ticket does not loop.
- **`jest.mock` in CommonJS tests of ESM modules.** Mocking an ESM-only package with
  `jest.mock('@nestjs/…')` from a CommonJS test is not used today and is not needed by the
  current tests. Later service tests mock repositories (own CommonJS code), so this is not
  expected to matter. If a ticket needs to mock a Nest package, check it then.
