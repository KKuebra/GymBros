# Plan: GB-003 — M1 contract in `packages/shared`

## Approach

`packages/shared` gets the M1 contract as plain types and `as const` constants, split by the
feature slugs used in `apps/*` and `docs/features/`. `index.ts` stays the only public entry. No
runtime logic, no new dependency, no config change outside `packages/shared`.

Names, values and shapes come from FR-1 to FR-7. They were checked against the API contracts of
the five M1 designs and match.

```
packages/shared/
  README.md                 M1 contract: layout, change rule
  src/
    index.ts                API_VERSION_PREFIX (unchanged) + re-exports
    problem.ts              PROBLEM_CODES, FIELD_ERROR_CODES, ProblemDetails, FieldError,
                            PROBLEM_TYPE_BASE_URL, CORRELATION_ID_HEADER
    account.ts              account/auth limits, CURRENT_TERMS_VERSION, ONBOARDING_STEPS,
                            request/response types of FR-6
    gym-list.ts             Gym, GymListResponse
    gym-membership.ts       GymMembership, GymMembershipResponse, PutGymMembershipRequest
    level-form.ts           SPORT_CATEGORIES, LEVELS, LevelRating, request/response
    profile.ts              DISPLAY_NAME_*, PHOTO_*, profile types
    __tests__/contract.typecheck.ts   compile-time tests (AC-3, AC-4, AC-5)
  test/
    constants.test.js       AC-1, AC-2
    purity.test.js          AC-7, AC-8, AC-9
```

Relative imports and re-exports use the `.js` extension (`module: nodenext`, ESM package). Every
export has a one-line doc comment naming its source (design section or decision).

### Test setup

Value tests stay in `packages/shared`, because the clan validation for
`touched_services: [shared]` runs only this workspace.

- Tests are plain ESM `.js` files that import `../dist/index.js`, so they test the built package
  (AC-1). No transform, no ts-jest, no new package.
- `package.json`:
  `"test": "npm run build && NODE_OPTIONS=\"$NODE_OPTIONS --experimental-vm-modules\" jest"` and
  `"jest": { "testEnvironment": "node", "roots": ["<rootDir>/test"], "transform": {} }`.
  `--passWithNoTests` is removed. The build is part of the script because the validation command
  `npm ci && npm run test -w @gymbro/shared` does not build first.
- The flag is the same one the API already uses (ADR 2026-12-11).
- Type tests sit under `src/__tests__/`: `tsc --noEmit` (`typecheck`, `lint`) includes them,
  `tsconfig.build.json` already excludes them.

## Reused

- `packages/shared/src/index.ts` with `API_VERSION_PREFIX` (GB-002).
- `typecheck`, `lint` and `build` scripts, `tsconfig.build.json` exclude of `__tests__`,
  `sharedPackageBoundaries` in `eslint/team-rules.mjs`.
- Root dev dependencies `jest` and `typescript`.
- Knowledge `expo-app-setup.md`: `@gymbro/shared` resolves in mobile Jest once built.
- Knowledge `api-jest-esm-nestjs.md`: the `--experimental-vm-modules` pattern.
- Test names with AC ids, as in `apps/mobile/test/`.

## Changes

- `packages/shared/src/{index,problem,account,gym-list,gym-membership,level-form,profile}.ts` —
  the contract.
- `packages/shared/src/__tests__/contract.typecheck.ts` — type tests with `Equals` and `DeepKeys`
  helpers.
- `packages/shared/test/{constants,purity}.test.js` — value, purity, dependency and README tests.
- `packages/shared/package.json` — `test` script and `jest` block only.
- `packages/shared/README.md` — new.
- `apps/api/src/common/__tests__/shared-contract.spec.ts` — consumer import (AC-6).
- `apps/mobile/test/shared-contract.test.ts` — consumer import (AC-6).

## Test strategy

- **Values (Jest, built package):** AC-1, AC-2.
- **Types (`tsc`):** AC-3 (`@ts-expect-error` with a description), AC-4 (exact key equality),
  AC-5 (no forbidden key at any depth of the response types).
- **Script tests (Jest):** AC-7 scans `src` without `__tests__`; comments are removed first (block
  comments and whole-line `//` only, so the `https://` string survives). AC-8 asserts that
  `packages/shared/package.json` declares no dependencies. AC-9 reads the README.
- **AC-8, all other `package.json` files:** command evidence, `git diff main -- '*package.json'`
  shows only the `test`/`jest` change. No test pins the API dependency list, since GB-004 adds
  approved packages and would break it.
- **AC-6:** from the root `npm run build:shared`, `npm run lint`, `npm test`. The developer and
  the tester must run these explicitly: the automatic validation covers only `shared`.
- Evidence counts on Node 26 only.

## Decisions

- No ADR. Choices local to this ticket:
  - Plain JS value tests with native ESM Jest. Rejected: ts-jest ESM config in `shared` (more
    configuration for the same assertions); tests in `apps/api` or `apps/mobile` (not run by the
    `shared` validation); `node --test` (second test runner beside Jest).
  - One file per feature slug. Rejected: one large `index.ts` (all M1 changes collide there);
    a separate `limits.ts` (limits belong to the feature that owns them).

## Risks / open questions

- **AC-5 wording conflicts with FR-5 and FR-6** (`ProblemDetails.code`, `FieldError.code`,
  `password` in request types). Decision: the forbidden-key check applies to the response types:
  `ProfileResponse`, `MeResponse`, `GymListResponse`, `LevelRatingsResponse`, `TokenPair`,
  `AcceptedResponse` and `GymMembershipResponse` (the last one may contain `hasWellpass`).
  Forbidden: `email`, `password`, `passwordHash`, `birthDate`, `code`, `hasWellpass`. Request
  types are fixed by the exact-key checks of AC-4, `birthDate` and `code` only where FR-6 says.
- **First runtime import of `@gymbro/shared` in the API (expected in GB-004).** This ticket only
  imports it in tests. `apps/api/Dockerfile` does not build or copy `packages/shared`, and
  `npm run build` builds `apps/*` before `packages/*`. A production import would break the image
  and a fresh-checkout build. Recommendation: the first ticket with such an import fixes both.
  Not changed here (out of scope).
- API tests now need a built `shared` (`npm run build:shared`), as the app already does.
  `docs/onboarding.md` and the API validation command already build it first.
- AC-6 is not covered by the automatic validation (`touched_services: [shared]`). Mitigation:
  explicit root commands in T6.
- The multipart fields of `POST /v1/me/profile` and the media `variant` values have no contract
  type, as FR-7 does not list them. If GB-016 or GB-024 need one, it is added here first (FR-9).
