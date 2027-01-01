# Jest for `packages/shared` (ESM, ts-jest)

> Knowledge entry. Companion to [api-jest-esm-nestjs.md](api-jest-esm-nestjs.md), which covers
> the CommonJS API. Found in GB-027, the first ticket with a test in `packages/shared`.

## Question
`packages/shared` is `"type": "module"` with `nodenext` `.js` import specifiers. Before GB-027
its `test` script was `jest --passWithNoTests` without a config, so a spec there never ran. What
does a working setup need?

## Answer
Four pieces, all in place since GB-027:

- **`jest.config.cjs`** (`.cjs`, because the package is ESM and a `.js` config would be loaded as
  ESM): `ts-jest` transform with `useESM: true`, `extensionsToTreatAsEsm: [".ts"]`,
  `roots: ["<rootDir>/src"]`, `testRegex: ".*\\.spec\\.ts$"`.
- **`moduleNameMapper` `"^(\\.{1,2}/.*)\\.js$": "$1"`**: source files import each other as
  `./x.js`; without the mapper Jest reports `Cannot find module './x.js'`.
- **`--experimental-vm-modules`** in the `test` script
  (`NODE_OPTIONS="$NODE_OPTIONS --experimental-vm-modules" jest`), same reason as in the API.
- **Jest types only for type-checking, not for the build:** `tsconfig.json` has
  `types: ["jest"]` so specs type-check under `npm run lint` (`tsc --noEmit`);
  `tsconfig.build.json` resets `types: []` so `dist/` never depends on Jest types. Specs live in
  `src/**/__tests__/` and must stay out of `dist/` (excluded by `tsconfig.build.json`).
- `--passWithNoTests` is gone on purpose: a missing or mis-matched spec now fails the run instead
  of passing silently.

`jest` and `ts-jest` are root devDependencies; the package adds no dependency.
Run one spec: `npm test -w @gymbro/shared -- constants`.

## Where it applies
- `packages/shared/jest.config.cjs`, `package.json` (`test`), `tsconfig.json`, `tsconfig.build.json`
- Any ticket that adds a test for shared constants or contract helpers

## Source
- GB-027 `plan.md` (risk "Shared package has no Jest setup", implement notes)
- ADR 2026-12-11 API module format and Jest (same ESM approach)

_Last confirmed: 2026-12-28 in GB-027 (not yet run in a phase with installed dependencies)_
