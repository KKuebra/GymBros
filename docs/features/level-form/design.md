# Design: Level form (self-assessment per sport category)

> Refinement written by the software-architect on 2026-12-11 under D15. Builds on
> [story.md](story.md), [discovery.md](discovery.md), D2, D19, D22. No HTML preview yet; the UI
> structure follows the story and is adjusted when the preview arrives. Shared conventions:
> [account design](../account/design.md).

## Starting point

- Auth guard GB-006, problem details GB-004, contract package GB-003.
- App: `(onboarding)` group + redirect (GB-007), `ChoiceGroup` and `FormScreen` (GB-008).

## Solution

**Shared constants (GB-003):** `SPORT_CATEGORIES = ["bodybuilding", "boxing", "cardio",
"strength"] as const`, `LEVELS = ["beginner", "intermediate", "pro"] as const` and their types.
Codes only; German labels and descriptions are i18n keys in the app (`levelForm.category.boxing`
→ "Boxen", `levelForm.level.pro.description` → discovery assumption 1 text).

**Backend** `apps/api/src/modules/level-form/`: `GET` and `PUT /v1/me/level-ratings`. `PUT`
replaces the full set in one transaction (delete the caller's rows, insert the new ones). The
service enforces "at least one" (D2); the DB enforces allowed values and one level per category.
"Not rated" is the absence of a row (AC-13). Exports `LevelFormService.hasRatings(userId)` (for
`GET /v1/me`) and `getRatings(userId)` (M2 filter and other users' profile).

**Frontend** `apps/mobile/src/features/level-form/`:
- `api/`, `hooks/useLevelRatings`, `useSaveLevelRatings` (invalidates `["me"]`,
  `["level-ratings"]`).
- `model/level-form.ts`: pure state helpers — form state `Record<Category, Level | "notRated">`
  starting all `notRated` (story assumption 1), mapping to/from the request, `hasAtLeastOne`.
- `screens/LevelFormScreen` with `mode` `onboarding` (route `(onboarding)/levels`) and `edit`
  (route `(app)/levels`, back without saving discards, AC-11).
- `components/CategoryLevelGroup`: one `ChoiceGroup` per category with four options
  (Nicht bewertet, Einsteiger, Fortgeschritten, Profi), each level option shows its description
  as visible text (AC-3, AC-A1, AC-A2).
- `components/LevelSummary` (rated categories with level; reused by the own profile, GB-025,
  through the feature's `index.ts`).

## Data model

| Table | Key fields | Relations | Indexes / constraints | Notes |
|---|---|---|---|---|
| `level_ratings` | `user_id` uuid; `category` text; `level` text; `created_at`; `updated_at` | `user_id` → `users` `ON DELETE CASCADE` | PK `(user_id, category)` = at most one level per category (AC-12); `CHECK (category IN ('bodybuilding','boxing','cardio','strength'))`; `CHECK (level IN ('beginner','intermediate','pro'))` | **PD** (profile data, visible under the visibility rule in M2). "At least one" is a service rule (a row-count constraint needs a trigger; not worth it). Filter index for M2 added by the swipe design. |

Migration (GB-014): new table with CHECKs as SQL.

## API contract

| Method | Path | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| GET | `/v1/me/level-ratings` | bearer | – | `200 LevelRatingsResponse {ratings: [{category, level}]}` (empty array if none; fixed category order) | `401` |
| PUT | `/v1/me/level-ratings` | bearer | `PutLevelRatingsRequest {ratings: [{category, level}]}` (1–4 items, each category at most once) | `200 LevelRatingsResponse` | `400 VALIDATION_ERROR` (`ratings` `AT_LEAST_ONE_REQUIRED` / `DUPLICATE_CATEGORY`; `ratings[i].category` `INVALID_VALUE`; `ratings[i].level` `INVALID_VALUE`), `401` |

`PUT` replaces the whole set and is idempotent (double tap safe). No extra rate limit (AC-10).

## UI structure

| Level | Component | New / reused | Location |
|---|---|---|---|
| template | `FormScreen` | reused (GB-008) | `shared/ui/templates` |
| molecule | `ChoiceGroup` (option with description, "selected" by icon + text) | reused (GB-008) | `shared/ui/molecules` |
| molecule | `FormError` ("Bewerte mindestens eine Sportart.", AC-4, AC-A5) | reused (GB-008) | `shared/ui/molecules` |
| organism | `StateView` | reused (GB-008) | `shared/ui/organisms` |
| organism | `CategoryLevelGroup` | new | `features/level-form/components` |
| molecule | `LevelSummary` | new | `features/level-form/components` (exported) |
| screen | `LevelFormScreen` (`onboarding` / `edit`) | new | `features/level-form/screens` |

## Security and GDPR

Personal data: the ratings (purpose: swipe filter and profile). Only `/me` endpoints; deleted by
cascade with the account; other users see them only under the M2 visibility rule.

## Test strategy

- Unit (API): validation of the set (empty, duplicate category, unknown values).
- API (supertest, real PostgreSQL): AC-5/6/9 save, replace, remove; AC-10 repeated saves; AC-12
  invalid category/level rejected by DTO **and** by DB CHECK (raw insert in an integration test);
  empty set → `400 AT_LEAST_ONE_REQUIRED` and stored ratings unchanged; AC-13 unrated category
  has no row and is absent from the response; no token → `401`.
- App unit: `model/level-form` (start state all not rated, mapping, `hasAtLeastOne`).
- App component (RNTL): AC-1–7, AC-11; each category is a labelled radio group, each option
  announces label + description + selected state (AC-A1, AC-A2); error announced (AC-A5);
  descriptions visible before selection (AC-3).

## Decisions

- Absence of a row = "not rated" — rejected: a `not_rated` level value (would let unrated
  categories leak into filters and profiles, AC-13).
- Full replace via `PUT` — rejected: per-category `PATCH` (the "at least one" rule spans the set;
  checking it on a full set in one transaction is simpler and race-free).
- Category and level codes in English, labels via i18n — rejected: German codes (API returns
  codes, never text; arch §6).

## Risks

- Four groups × four options at 200 % font is long → single scrolling screen, no nested scroll;
  preview may switch to one category per section (component stays the same).

## Ticket cut

| Ticket | Title | Area | Depends on | Covers |
|---|---|---|---|---|
| GB-014 | `level_ratings` table, `GET`/`PUT /v1/me/level-ratings`, exported `hasRatings` / `getRatings` | backend | GB-009 | AC-5, 6, 9, 10, 12–14 (API part) |
| GB-023 | Level form screen for onboarding and edit, `LevelSummary` | frontend | GB-007, GB-008 | AC-1–11, AC-A1–A5 |
