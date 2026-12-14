---
passed: 269
failed: 0
---

# Test report: GB-003

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
All acceptance criteria and spec edge cases pass on Node 26.14.0; no failures, a few notes below.

Tested commit: `f97c03f` plus the test-only changes listed under "Tests added".
Counts are Jest tests: API 9 unit + 3 integration, app 225, shared 32. Compile-time checks
(`tsc`) are not counted.

## Acceptance criteria
| AC | Test | Result |
|---|---|---|
| AC-1 | `packages/shared/test/constants.test.js::AC-1 …` (values, list order, `API_VERSION_PREFIX`) | pass |
| AC-2 | `constants.test.js::AC-2 …` (equal sets, no duplicates, no `CODE_EXPIRED`) | pass |
| AC-3 | `src/__tests__/contract.typecheck.ts`, `npm run typecheck -w @gymbro/shared` exit 0 | pass |
| AC-4 | `contract.typecheck.ts::AC4Requests`; `shapes.typecheck.ts` (field types) | pass |
| AC-5 | `contract.typecheck.ts::AC5Responses` (response types, see note 4) | pass |
| AC-6 | `npm run build:shared && npm run lint` exit 0; `apps/api/src/common/__tests__/shared-contract.spec.ts`, `apps/mobile/test/shared-contract.test.ts` compile and pass | pass |
| AC-7 | `packages/shared/test/purity.test.js::AC-7 …` | pass |
| AC-8 | `purity.test.js::AC-8 …`; `git diff HEAD~1 -- '*package.json'` shows only `test`/`jest` in `shared`, lockfile unchanged | pass |
| AC-9 | `purity.test.js::AC-9 …` | pass |

## Tests added
- `packages/shared/src/__tests__/shapes.typecheck.ts`: exact shapes of the FR-5 to FR-7 object
  types (field types, `| null`, optional `detail` and `errors`). The existing tests checked only
  keys of the request types.
- `packages/shared/test/purity.test.js`: the AC-7 scan now reads `src/` recursively and detects
  side-effect imports (both gaps were named in the review).

## Coverage
- Function and edge cases:
  - Mutation check (temporary file, removed): all five wrong values of AC-3 are compile errors
    for the intended reason. The shape helper rejects a wrong field type and wrong optionality.
  - `API_VERSION_PREFIX` kept after GB-002: pass.
  - Value tests import the built ESM package (A6): pass, module format unchanged.
  - `PHOTO_MAX_BYTES` = 8388608 (A2): pass.
  - Input, offline, double submit, permissions: not applicable, no runtime behaviour.
- Regression: on Node 26 (`node:26` container), `npm ci`, `npm run build:shared`,
  `npm run lint`, `npm test` and `npm run build` exit 0. API validation chain including
  `test:integration` (3 tests, PostgreSQL) passes. After the final formatting of the new test
  file, `shared` lint and tests were run again and pass.
- Integration / E2E: the AC-6 consumer imports only. No user flow, so no E2E.
- Accessibility (frontend): not applicable (no UI; also not a requirement per project override).
  `docs/accessibility.md` unchanged.
- Basic security: response types carry no `email`, `password`, `passwordHash`, `birthDate` or
  `code` (AC-5). No personal data or secrets in the package. No dependency change.

## Failures
None.

## Notes (not a reason to return the ticket)
1. **`npm test` fails when `shared` is not built** (reproduced). Steps: delete
   `packages/shared/dist`, run `npm test -w @gymbro/api`. Expected: pass. Actual:
   `Cannot find module '@gymbro/shared'` in `shared-contract.spec.ts`. The `validate` commands
   build `shared` first, but `docs/onboarding.md` §2 runs `npm run lint && npm test` without it.
   Fix: add `npm run build:shared` after `npm install`.
2. `docs/onboarding.md:55` still points only to `index.ts` for shared types; point to
   `packages/shared/README.md`.
3. Prettier reports `packages/shared/README.md` and
   `packages/shared/src/__tests__/contract.typecheck.ts` as unformatted (`npm run lint` does not
   check this). Five older files in `apps/mobile/test/` are also unformatted.
4. AC-5 says "no type exported", which contradicts FR-5 (`code`) and FR-6 (`password`). Tested
   on the response types, as the plan decided.
5. From the review, not tested here: `apps/api/Dockerfile` does not build `packages/shared`, so
   the first production import of it would break the image.
6. `npm ci` reports 25 audit findings (22 moderate, 3 high). This ticket changes no dependency;
   see GB-026.

## Not checked
- No manual tests (none required by the spec).
