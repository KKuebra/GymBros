# Running API Jest tests with ESM-only NestJS 12

> Knowledge entry. Decision behind it: ADR
> [2026-12-11 — API module format and Jest](../decisions/2026-12-11-api-module-format-and-jest.md).
> This file collects the pitfalls found while fixing GB-001.

## Question
The API compiles to CommonJS, but every `@nestjs/*` 12 package is ESM-only. How do Jest tests
load them, and what breaks if one piece of the setup is missing?

## Answer
Three settings work together. Each one fixes a different error message:

| Missing piece | Error you see | Fix (already in place) |
|---|---|---|
| `--experimental-vm-modules` | `Must use import to load ES Module` (Jest also mentions "Node v24.9+", which is necessary but not enough) | `NODE_OPTIONS="$NODE_OPTIONS --experimental-vm-modules"` in the `test` and `test:integration` scripts of `apps/api/package.json` |
| `setupFiles: ["reflect-metadata"]` | `Reflect.getMetadata is not a function` (class-transformer in `environment.spec.ts`) | `setupFiles` in both Jest configs; never import it in a test file |
| `moduleNameMapper` for `.js` | `Cannot find module './enums.js'` (or `./internal/class.js`) from the generated Prisma client | `"^(\\.{1,2}/.*)\\.js$": "$1"` in both Jest configs |

Details:
- **Why the flag:** Jest does not use Node's loader. `jest-runtime` runs ESM through
  `vm.SourceTextModule`, which Node only exposes with `--experimental-vm-modules`. Node's own
  `require(esm)` (used by `node dist/main.js`) needs no flag. So the built app runs while Jest
  fails, which is why the bug was invisible at runtime.
- **Why the mapper:** the Prisma `prisma-client` generator writes TypeScript with relative
  imports ending in `.js`. `tsc` maps them to `.ts`; Jest's resolver does not. The mapper strips
  `.js` from relative specifiers only, then Jest resolves through `moduleFileExtensions`
  (`js`, `json`, `ts`). This error only shows up after the flag is set, because the suite failed
  earlier before.
- **Both configs must match:** unit (`jest` block in `apps/api/package.json`) and integration
  (`apps/api/test/jest-integration.json`). A new Jest config needs all three pieces.
- **Run single tests through the script:** `npm test -w @gymbro/api -- <pattern>`. Plain
  `npx jest` or an IDE runner without `NODE_OPTIONS=--experimental-vm-modules` reproduces the
  first error. Do not "fix" that with `transformIgnorePatterns`; the ADR rejected that option.
- **Expected noise:** `ExperimentalWarning: VM Modules is an experimental feature` appears in
  the test output. It is accepted and deliberately not suppressed.
- **Node version:** verify on Node 26 (`.nvmrc`, `node:26` image). Results on Node 25 or 24 do
  not count.
- **Shell:** the script syntax needs a POSIX `sh` (macOS, Linux, `node:26`). It does not work
  under Windows `cmd.exe`.
- **Not checked yet:** `jest.mock('@nestjs/…')` of an ESM-only package from a CommonJS test.
  Today's tests do not need it; mocking own repositories works as before. Check it when a
  ticket needs it, then extend this entry.
- **Stale build output:** the mapper prefers a `.js` file over a `.ts` file with the same name.
  `tsc` writes to `dist/`, so this does not happen today. Keep compiled files out of `src/`.

## Where it applies
- `apps/api/package.json` (scripts `test`, `test:integration`, `jest` block)
- `apps/api/test/jest-integration.json`
- Every API ticket that adds tests, a Jest config or an ESM-only dependency
- Not `packages/shared` (ESM, own Jest config, see [shared-package-jest.md](shared-package-jest.md))
  and not the mobile app (`jest-expo`)

## Source
- GB-001: `plan.md` (implement finding on `.js` specifiers), `evidence.md` (Node v26.14.0,
  Jest 30: 2 suites / 8 unit tests and 3 integration tests green)
- ADR 2026-12-11 (option 3)

_Last confirmed: 2026-12-11 in GB-001_
