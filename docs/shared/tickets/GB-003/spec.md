---
ticket_id: GB-003
feature: shared
type: feature
area: backend
touched_services: [shared]
depends_on: [GB-002]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-003 — M1 contract in `packages/shared`

> Shared foundation ticket, no feature story. Sources: `docs/features/account/design.md` (API
> contract, rules, ticket cut), `gym-list`, `gym-membership`, `level-form`, `profile` designs,
> backlog D16, D22, D23. Depends on GB-002 only to avoid a merge conflict in
> `packages/shared/src/index.ts` (GB-002 adds `API_VERSION_PREFIX` there; team decision D15,
> 2026-12-11).

## Goal

`@gymbro/shared` is the single source of the M1 API contract for `apps/api` and `apps/mobile`:
request and response types of all five M1 designs, error and field-error codes, the fixed lists
(sport categories, levels, onboarding steps) and the numeric limits. After this ticket no other
M1 ticket defines a contract type or a limit of its own. The package stays free of runtime logic
(CLAUDE.md): types and `as const` constants only.

## Scope

- Types and constants listed in FR-1 to FR-8, exported from `packages/shared/src/index.ts`
  (split into files per feature area is allowed; `index.ts` re-exports).
- A test setup that checks the exported values and the types (AC-1 to AC-9).

## Assumptions

1. **A1** — Names follow the account design exactly where the design names a type; every other
   name is chosen here and is binding for later tickets.
2. **A2** — `PHOTO_MAX_BYTES` is `8 * 1024 * 1024` (8 MiB). The profile design says "≤ 8 MB"; the
   binary reading is chosen because it is the larger and unambiguous value.
3. **A3** — `CURRENT_TERMS_VERSION` is `"2026-12-draft"` until B-15 delivers the real texts (team
   decision D15, 2026-12-11).
4. **A4** — One extra field code `UNKNOWN_FIELD` is added to the design's code list: the global
   validation pipe rejects unknown body fields (`forbidNonWhitelisted`), and the error response
   needs a stable code for it (used by GB-004). Any validation failure without a more specific
   code uses `INVALID_VALUE`.
5. **A5** — The problem `type` URL prefix is `https://gymbros.app/problems/` (account design,
   "Problem details"); the constant holds the prefix only.
6. **A6** — `packages/shared` has no Jest configuration yet (`jest --passWithNoTests`). Value
   tests may live in any workspace whose Jest setup can import the built package after GB-001; type
   tests live in `packages/shared` and run with `tsc`. If no workspace can import the ESM
   package, the developer escalates (does not change the module format).

## Requirements

- **FR-1 Constants (values exact):**
  `CURRENT_TERMS_VERSION = "2026-12-draft"`; `MIN_AGE_YEARS = 18`; `PASSWORD_MIN_LENGTH = 8`;
  `PASSWORD_MAX_LENGTH = 128`; `EMAIL_MAX_LENGTH = 254`; `VERIFICATION_CODE_LENGTH = 6`;
  `DISPLAY_NAME_MIN_LENGTH = 1`; `DISPLAY_NAME_MAX_LENGTH = 30`; `PHOTO_MAX_BYTES = 8388608`;
  `PHOTO_MAX_EDGE_PX = 1080`; `PHOTO_THUMB_EDGE_PX = 320`; `CORRELATION_ID_HEADER = "x-correlation-id"`;
  `PROBLEM_TYPE_BASE_URL = "https://gymbros.app/problems/"`. `API_VERSION_PREFIX` from GB-002
  stays unchanged.
- **FR-2 Fixed lists (order is part of the contract):**
  `SPORT_CATEGORIES = ["bodybuilding","boxing","cardio","strength"]`,
  `LEVELS = ["beginner","intermediate","pro"]`,
  `ONBOARDING_STEPS = ["gym","levels","profile"]`, all `as const`, with derived types
  `SportCategory`, `Level`, `OnboardingStep`.
- **FR-3 Error codes:** `PROBLEM_CODES` (`as const`) with exactly these 11 codes (a single `CODE_INVALID` covers wrong,
  expired and dead codes; there is no `CODE_EXPIRED`): `VALIDATION_ERROR`,
  `UNAUTHENTICATED`, `NOT_FOUND`, `RATE_LIMITED`, `INTERNAL_ERROR`, `CODE_INVALID`,
  `INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `REFRESH_TOKEN_INVALID`,
  `PROFILE_EXISTS`, `PROFILE_NOT_FOUND`; type `ProblemCode`.
- **FR-4 Field-error codes:** `FIELD_ERROR_CODES` with exactly: `REQUIRED`, `INVALID_VALUE`,
  `INVALID_FORMAT`, `UNKNOWN_FIELD`, `INVALID_EMAIL`, `TOO_SHORT`, `TOO_LONG`, `TOO_COMMON`,
  `INVALID_DATE`, `UNDERAGE`, `TERMS_NOT_ACCEPTED`, `TERMS_VERSION_OUTDATED`, `WRONG_PASSWORD`,
  `UNKNOWN_GYM`, `AT_LEAST_ONE_REQUIRED`, `DUPLICATE_CATEGORY`, `INVALID_CHARACTERS`,
  `UNSUPPORTED_FORMAT`, `TOO_LARGE`; type `FieldErrorCode`.
- **FR-5 Problem details:** type `ProblemDetails` = `{ type: string; title: string; status:
  number; detail?: string; instance: string; code: ProblemCode; errors?: FieldError[];
  correlationId: string }` and `FieldError = { field: string; code: FieldErrorCode }`.
- **FR-6 Account and auth types:** `SignUpRequest {email, password, birthDate, acceptedTermsVersion}`,
  `AcceptedResponse {status: "accepted"}`, `VerifyEmailRequest {email, code}`,
  `ResendCodeRequest {email}`, `SignInRequest {email, password}`, `RefreshRequest {refreshToken}`,
  `TokenPair {accessToken, accessTokenExpiresAt, refreshToken, refreshTokenExpiresAt}`,
  `PasswordResetRequest {email}`, `PasswordResetConfirmation {email, code, newPassword}`,
  `ChangePasswordRequest {currentPassword, newPassword}`, `DeleteAccountRequest {password}`,
  `MeResponse {userId, nextOnboardingStep: OnboardingStep | null}`. All fields are `string`
  (`birthDate` is `YYYY-MM-DD` text, the two `…ExpiresAt` fields are ISO 8601 UTC text).
- **FR-7 Feature types:** `Gym {id, name, locationLabel}`, `GymListResponse {items: Gym[]}`,
  `GymMembership {gym: Gym; hasWellpass: boolean}`, `GymMembershipResponse {membership:
  GymMembership | null}`, `PutGymMembershipRequest {gymId: string; hasWellpass: boolean}`,
  `LevelRating {category: SportCategory; level: Level}`, `LevelRatingsResponse {ratings:
  LevelRating[]}`, `PutLevelRatingsRequest {ratings: LevelRating[]}`,
  `ProfilePhoto {mediaId, fullPath, thumbPath}`, `Profile {displayName; photo: ProfilePhoto}`,
  `ProfileResponse {profile: Profile | null}`, `UpdateDisplayNameRequest {displayName}`.
- **FR-8 Purity:** `packages/shared` has no runtime logic: no function, class, import of a
  framework or of another workspace, no dependency added to any `package.json`.
- **FR-9 Doc:** a short section in `packages/shared/README.md` (create if missing) lists the file
  layout and states that every M1 contract change goes through this package first.

## Acceptance criteria

- **AC-1** — Given the built package, When the test imports every constant of FR-1 and FR-2,
  Then each value equals the value in the requirement, the three lists are in the stated order,
  and `API_VERSION_PREFIX` is still `"/v1"`.
- **AC-2** — Given `PROBLEM_CODES` and `FIELD_ERROR_CODES`, When the test compares them with FR-3
  and FR-4, Then the sets are equal (no code missing, none extra), every code appears once, and
  `PROBLEM_CODES` has no `CODE_EXPIRED`.
- **AC-3** — Given the type test file, When `npm run typecheck -w @gymbro/shared` runs, Then it
  exits 0, and a deliberately wrong assignment marked with `@ts-expect-error` for each of:
  a category `"swimming"`, a level `"expert"`, a `nextOnboardingStep` of `"photo"`, an error code
  `"BAD"` and a `TokenPair` without `refreshToken` is rejected by the compiler.
- **AC-4** — Given the type test file, Then `SignUpRequest`, `VerifyEmailRequest`,
  `SignInRequest`, `PasswordResetConfirmation`, `ChangePasswordRequest`, `DeleteAccountRequest`,
  `PutGymMembershipRequest`, `PutLevelRatingsRequest`, `UpdateDisplayNameRequest` each have
  exactly the keys of FR-6 / FR-7 (checked with a type-level key-equality helper).
- **AC-5** — Given a `Profile` and a `GymMembershipResponse` type, Then no type exported from the
  package has a key named `email`, `password`, `passwordHash`, `birthDate` (except in
  `SignUpRequest`), `code` (except in the two request types of FR-6 that carry a code) or
  `hasWellpass` outside `GymMembership` / `PutGymMembershipRequest` (type-level check that
  `ProfileResponse`, `MeResponse`, `GymListResponse`, `LevelRatingsResponse`, `TokenPair` do
  not contain them). This keeps "never return" rules visible in the contract.
- **AC-6** — Given `apps/api` and `apps/mobile` (after GB-002), When `npm run build:shared` and
  then `npm run lint` run from the root, Then both exit 0 and both workspaces can import a
  type and a constant from `@gymbro/shared` (one import line each in a test file; the test
  compiles).
- **AC-7** — Given the package sources, When a Jest or script test scans `packages/shared/src`
  (excluding tests), Then it finds no `function`, `class`, arrow function, `import` from another
  package, or `process.env` (FR-8).
- **AC-8** — Given all `package.json` files, Then none gains a dependency compared with the
  commit before this ticket.
- **AC-9** — Given the repository after this ticket, When the test reads
  `packages/shared/README.md`, Then it mentions "M1 contract" and the file layout.

## Edge cases

| Case | Expected |
|---|---|
| `GB-002` merged first or second | Merge conflict in `index.ts` is avoided by `depends_on`; this ticket keeps `API_VERSION_PREFIX` |
| Value tests cannot import ESM package (A6) | Developer escalates; module format is not changed |
| Contract change needed later (e.g. new error code) | A new ticket edits this package first, then the users |
| Photo limit read as 8 MB decimal elsewhere | Only `PHOTO_MAX_BYTES` is authoritative (A2) |

Not applicable: input, network, auth, lifecycle (no runtime behaviour).

## Quality requirements

- **Accessibility:** not applicable, no UI.
- **Security / privacy (GDPR):** the contract contains no field that would return an email,
  hash, code or token except where the design says so (AC-5); no personal data in the package.
- **Maintainability:** every exported name has a one-line doc comment naming its source (design
  section or decision).

## Out of scope

- Validation functions, i18n texts, label maps (they live in the apps).
- OpenAPI generation, runtime schemas.
- Types for M2 and later features.
- Any API or app behaviour.

## Test expectations

- Tests derive from AC-1 to AC-9; the id appears in each test name (except `tsc`-checked AC-3,
  AC-4, AC-5, AC-6 which are command-checked, per architecture §7).
- Type tests are compile-time only and run in `typecheck`/`lint`.
- No manual tests.

## Changelog

- 2026-12-11: aligned with architect decisions (CODE_EXPIRED removed; A4 `UNKNOWN_FIELD` confirmed by architect).
