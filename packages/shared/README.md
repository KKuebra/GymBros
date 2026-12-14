# @gymbro/shared

Contract types and `as const` constants shared by `apps/api` and `apps/mobile`. No runtime
logic: no functions, classes, framework imports, `process.env` or dependencies.

## M1 contract

This package is the single source of the M1 API contract: request and response types, problem
and field-error codes, fixed lists (sport categories, levels, onboarding steps) and numeric
limits. **Every M1 contract change goes through this package first**, then the API and the app
follow. No other workspace defines a contract type or limit of its own.

### File layout

One file per feature slug (same slug as in `apps/*` and `docs/features/`). `index.ts` is the only
public entry and re-exports all files.

| File | Content |
|---|---|
| `src/index.ts` | `API_VERSION_PREFIX`, re-exports |
| `src/problem.ts` | `PROBLEM_CODES`, `FIELD_ERROR_CODES`, `ProblemDetails`, `FieldError`, `PROBLEM_TYPE_BASE_URL`, `CORRELATION_ID_HEADER` |
| `src/account.ts` | account and auth limits, `CURRENT_TERMS_VERSION`, `ONBOARDING_STEPS`, account and auth request/response types |
| `src/gym-list.ts` | `Gym`, `GymListResponse` |
| `src/gym-membership.ts` | `GymMembership`, `GymMembershipResponse`, `PutGymMembershipRequest` |
| `src/level-form.ts` | `SPORT_CATEGORIES`, `LEVELS`, `LevelRating`, level request/response types |
| `src/profile.ts` | `DISPLAY_NAME_*`, `PHOTO_*` limits, profile types |
| `src/__tests__/contract.typecheck.ts` | compile-time tests (checked by `typecheck` and `lint`) |
| `test/*.test.js` | Jest value, purity and docs tests against the built `dist/` |

Every export has a one-line doc comment naming its source (design section or decision).

## Commands

- `npm run build -w @gymbro/shared` (root: `npm run build:shared`) — writes `dist/`; the API and
  the app import the built package.
- `npm run typecheck -w @gymbro/shared` — includes the compile-time contract tests.
- `npm run lint -w @gymbro/shared`
- `npm test -w @gymbro/shared` — builds, then runs Jest (native ESM, `--experimental-vm-modules`).
