# Working with the `@gymbro/shared` contract package

> Knowledge entry. Learned in GB-003, which put the M1 contract into `packages/shared`.
> Layout and change rule: [`packages/shared/README.md`](../../../packages/shared/README.md).

## Question
How is `packages/shared` built and tested, what do consumers need before they can import it,
and which traps are known?

## Answer

### Consumers need a built `dist/`
- `@gymbro/shared` resolves to `dist/` only. Since GB-003 both the API Jest suite
  (`apps/api/src/common/__tests__/shared-contract.spec.ts`) and the app import it, so
  `npm test` on a fresh clone fails with `Cannot find module '@gymbro/shared'` until
  `npm run build:shared` has run. Run it right after `npm install`.
- Root `npm run build` builds workspaces in declaration order, `apps/*` before `packages/*`.
  It works today only because `dist/` is usually already there. Build `shared` first.
- `apps/api/Dockerfile` neither builds nor copies `packages/shared`. Today the API imports it
  only in tests. **The first production import (expected in GB-004) breaks the image**: that
  ticket must build `shared` before the API and copy `packages/shared/package.json` and `dist/`
  into the runtime stage.

### How the package tests itself
- Value, purity and docs tests are plain ESM `.js` files in `packages/shared/test/` that import
  `../dist/index.js`. No ts-jest and no transform (`"transform": {}`); Jest runs native ESM with
  `NODE_OPTIONS="$NODE_OPTIONS --experimental-vm-modules"`, the same flag as the API
  ([api-jest-esm-nestjs.md](api-jest-esm-nestjs.md)).
- The `test` script runs `npm run build` first, because the clan validation command
  (`npm ci && npm run test -w @gymbro/shared`) does not build.
- Type-level tests live in `src/__tests__/*.typecheck.ts` (`contract.typecheck.ts` with
  `Equals`, `DeepKeys` and `@ts-expect-error`; `shapes.typecheck.ts` for exact field types and
  optionality). They are not Jest files: `typecheck` and `lint` (`tsc --noEmit`) check
  them, `tsconfig.build.json` excludes them from `dist/`.
- The purity scan (`test/purity.test.js`) reads `src/` recursively without `__tests__` and
  rejects `function`, `class`, `=>`, `process.env`, imports from other packages, side-effect
  imports and dynamic `import()`/`require()`. It strips block comments and whole-line `//`
  comments only, so `"https://…"` strings survive. A trailing `// …` after code is **not**
  stripped: a word like "function" there fails the scan.

### Validation gaps
- A ticket with `touched_services: [shared]` validates only this workspace. Consumer effects
  (API and app tests, root `lint`) need explicit root commands:
  `npm run build:shared && npm run lint && npm test`.
- `packages/shared/eslint.config.mjs` applies rules to `**/*.ts` only, so `test/*.test.js` gets
  no lint rules (review note, not fixed in GB-003).
- `npm run lint` does not run Prettier. Run `npm run format` before finishing; GB-003 left
  files unformatted that lint did not flag.

### Contract decisions to know
- "Forbidden keys" (`email`, `password`, `passwordHash`, `birthDate`, `code`; `hasWellpass`
  except in `GymMembershipResponse`) are checked on **response** types only. `ProblemDetails`
  and `FieldError` carry an error `code`, and request types carry `password`, `birthDate` and
  the verification `code` where the spec says so.
- No contract type exists yet for the multipart fields of `POST /v1/me/profile` or the media
  `variant` values. Add them to `shared` first when a ticket needs them (GB-003 FR-9).

## Where it applies
- `packages/shared/` (package.json scripts and `jest` block, `src/`, `test/`)
- Every API or app ticket that imports `@gymbro/shared`, and `apps/api/Dockerfile`
- Fresh-clone setup (`docs/onboarding.md`, root `README.md`)

## Source
- GB-003: `plan.md` (test setup, risks), `review.md` (notes), `test-report.md` (notes 1, 3–5),
  `acceptance.md` (follow-ups)
- ADR 2026-12-11 (API module format and Jest)

_Last confirmed: 2026-12-14 in GB-003_
