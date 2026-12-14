# 2026-12-11 — API module format with ESM-only NestJS 12, and how Jest loads it

> Architecture Decision Record. Spans all API features, therefore in `docs/shared/decisions/`.
> Origin: bug ticket [GB-001](../tickets/GB-001/spec.md). Amends nothing in
> [2026-12-09-tech-stack.md](2026-12-09-tech-stack.md); no package is added or changed.

## Status
**accepted** — decided by the software-architect in the plan phase of GB-001 (2026-12-11), as
the spec requires. Confirmed by Kübra's merge of the GB-001 MR. The decision rests on one
premise (below), which T1 of GB-001 verifies before anything else is changed. If the premise is
false, this ADR goes back to `proposed` and the ticket escalates. It is not silently replaced
by another option.

## Context
- Every `@nestjs/*` package of version 12 is ESM-only (`"type": "module"`).
- The API is compiled by `tsc` to CommonJS (`module: nodenext`, no `"type"` in
  `apps/api/package.json`), and so is every test file run by ts-jest. Decorators use
  `emitDecoratorMetadata` for Nest DI. The Prisma client is generated as `moduleFormat = "cjs"`.
- **Runtime works:** Node 26 loads ESM through `require()` natively (`require(esm)`, unflagged
  since Node 22.12 / 23). `node dist/main.js` starts.
- **Jest fails:** Jest does not use Node's module loader. `jest-runtime` runs every module in
  its own `vm` context with its own registry. For CommonJS it uses `vm.Script`. For ESM it uses
  `vm.SourceTextModule`, which Node only exposes when started with
  `--experimental-vm-modules`. Jest 30's own `require(esm)` support is built on that API. The
  Node version check in its error message ("Node v24.9+") is necessary but not sufficient.
  Without the flag, `jest-runtime` falls back to "Must use import to load ES Module".
  **Premise to verify in T1:** with `--experimental-vm-modules`, Jest 30.5.2 loads
  `@nestjs/common` from a CommonJS test file on Node 26.
- Separate issue: `reflect-metadata` is only imported in `src/main.ts`, so tests that call
  class-transformer without booting `main.ts` have no `Reflect.getMetadata`.
- Constraints: no new package, no major version change (approved list in the tech-stack ADR).
  Unit and integration tests must use the same approach.

## Options
1. **API as ESM**: `"type": "module"`, `.js` extensions on all relative imports, Prisma
   `moduleFormat = "esm"`, Jest in ESM mode (ts-jest `useESM`).
   - pro: matches how Nest 12 is shipped, so there is no interop layer.
   - contra: Jest ESM mode also needs `--experimental-vm-modules`, so it does not avoid the
     flag; it only adds to it. `jest.mock` does not hoist in ESM (needs
     `jest.unstable_mockModule` and dynamic imports), which affects every future service test
     with mocked repositories. ESM plus `emitDecoratorMetadata` turns circular type references
     between providers into TDZ `ReferenceError`s at load time. The mobile app will share the
     ESLint setup, and every file of the API changes. That is a large blast radius for a
     test-runner problem.
2. **API stays CommonJS, Jest transforms the Nest packages** (`transformIgnorePatterns` plus
   a JS transform of `node_modules/@nestjs/**`, e.g. ts-jest with `allowJs`).
   - pro: no Node flag.
   - contra: this is a workaround. Transitive ESM-only dependencies (e.g. `file-type`,
     `load-esm`, `uid` under `@nestjs/common`) must be added to the pattern one by one, now and
     with every new ESM dependency. The tests then run transformed code that differs from what
     runs in production. Transforming `node_modules` is slower, and a cold Docker cache makes
     the clan validation runs slower too. `babel-jest` would need
     `@babel/plugin-transform-modules-commonjs` (not approved).
3. **API stays CommonJS, Jest uses its native `require(esm)`**, enabled by running Jest with
   `--experimental-vm-modules`. `reflect-metadata` is loaded through Jest `setupFiles`.
   - pro: no code change in `src/` and no new or upgraded package. Tests load the same
     untransformed Nest code that production loads, and new ESM-only dependencies work without
     config. It is the documented Jest switch for ESM support.
   - contra: depends on a Node flag still marked experimental. Node prints an
     `ExperimentalWarning` in test output. It only affects the test process, never the built app.

## Decision
**Option 3.**
- The API stays **CommonJS** (compiled by `tsc`, Prisma client `cjs`). It loads the ESM-only
  NestJS 12 packages through Node's native `require(esm)`.
- Both API Jest configs (unit: `jest` block in `apps/api/package.json`; integration:
  `apps/api/test/jest-integration.json`) run with `--experimental-vm-modules`. The flag is
  passed through `NODE_OPTIONS` in the two npm scripts `test` and `test:integration`, so `npm
  test`, the clan validation and IDE runs that use the scripts behave the same.
- Both configs list `"setupFiles": ["reflect-metadata"]`. The polyfill is loaded once per test
  file through configuration and never imported in a test file. `src/main.ts` keeps its import
  for the runtime.
- `packages/shared` stays ESM and is not touched.

Why not 1: it needs the same flag and costs a rewrite of the whole API, harder mocking and a
known ESM/decorator-metadata pitfall, with no requirement asking for it. Why not 2: it is a
per-dependency workaround that tests different code than production runs and has to be
maintained with every new ESM dependency.

## Consequences
- New API modules keep the current conventions: CommonJS output, extensionless relative imports
  and `jest.mock` hoisting work as before.
- Anyone running Jest for the API directly (`npx jest` without the npm script, IDE plugins) must
  set `NODE_OPTIONS=--experimental-vm-modules`. Documented in `docs/onboarding.md` and
  `CLAUDE.md`.
- `ExperimentalWarning: VM Modules is an experimental feature` appears in test output. It is
  accepted and not suppressed, so other warnings stay visible.
- Watch: Node changes to `vm.SourceTextModule` and Jest changes to its `require(esm)` support.
  When Node unflags vm modules, drop the flag. When the stack moves to ESM for another reason (a
  requirement, Prisma 8, Nest tooling), revisit option 1 by a new ADR.
- If the mobile app (`jest-expo`) ever hits ESM-only packages, this ADR does not apply there.
  Expo's preset has its own transform rules.
