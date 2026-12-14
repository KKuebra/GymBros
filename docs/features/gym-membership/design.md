# Design: Gym membership (choose gym, Wellpass checkbox)

> Refinement written by the software-architect on 2026-12-11 under D15. Builds on
> [story.md](story.md), [discovery.md](discovery.md), D3, D19, D24. No HTML preview yet; the UI
> structure follows the story and is adjusted when the preview arrives. Shared conventions
> (problem details, auth, session, UI kit): [account design](../account/design.md); gym data:
> [gym-list design](../gym-list/design.md).

## Starting point

- `gyms` table and `GymListService` from GB-012; auth guard GB-006; problem details GB-004.
- App: route group `(onboarding)` and `nextOnboardingStep` redirect from GB-007; UI kit
  (`ChoiceGroup`, `CheckboxField`, `FormScreen`, `StateView`) from GB-008.

## Solution

**Backend** `apps/api/src/modules/gym-membership/`: controller → `GymMembershipService` →
`GymMembershipRepository`. The service checks the gym through the exported
`GymListService.exists(gymId)` (no access to the `gyms` table from this module) and upserts the
caller's row. It exports `GymMembershipService.hasMembership(userId)` (for `GET /v1/me`, GB-018)
and `getVisibilityInputs(userId) → {gymId, hasWellpass}` (for the M2 visibility rule). The
Wellpass flag is never part of a response about another user (AC-15); M2 profile DTOs take only
the gym name.

**Frontend** `apps/mobile/src/features/gym-membership/`:
- `api/gym-membership.api.ts` (`GET /v1/gyms`, `GET`/`PUT /v1/me/gym-membership`),
  `hooks/useGyms`, `useGymMembership`, `useSaveGymMembership` (invalidates `["me"]` and
  `["gym-membership"]`).
- `screens/GymChoiceScreen` with a `mode` prop: `onboarding` (route `(onboarding)/gym`, primary
  action "Weiter", then the guard moves to `levels`) and `edit` (route `(app)/gym`, primary
  action "Speichern", back without saving discards, AC-13). Preselects the saved membership
  (AC-7).
- `components/WellpassExplanation` (text used in both modes, AC-4, AC-11),
  `components/MissingGymHint` (text + `TextLink` to `EXPO_PUBLIC_CONTACT_URL`, AC-6).
- Entry for change later: the own profile screen (GB-025) shows gym + "Ändern" → `(app)/gym`
  (AC-8; story assumption 3: profile chosen). No confirmation dialog on change; the explanation
  text states the effect (story assumption 2).

## Data model

| Table | Key fields | Relations | Indexes / constraints | Notes |
|---|---|---|---|---|
| `gym_memberships` | `user_id` uuid PK; `gym_id` uuid; `has_wellpass` boolean not null default false; `created_at`; `updated_at` | `user_id` → `users` `ON DELETE CASCADE`; `gym_id` → `gyms` `ON DELETE RESTRICT` | PK on `user_id` = exactly one gym per user (AC-14); index `(gym_id)` | **PD:** gym and Wellpass status (where a person trains). Deleted with the account. |

Migration (GB-013): new table, FKs, index. Indexes for the M2 deck query are added by the M2
design when the query exists.

## API contract

| Method | Path | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| GET | `/v1/me/gym-membership` | bearer | – | `200 GymMembershipResponse {membership: {gym: {id, name, locationLabel}, hasWellpass} \| null}` | `401` |
| PUT | `/v1/me/gym-membership` | bearer | `PutGymMembershipRequest {gymId: uuid, hasWellpass: boolean}` | `200 GymMembershipResponse` (membership not null) | `400 VALIDATION_ERROR` (`gymId` `INVALID_FORMAT` / `UNKNOWN_GYM`; `hasWellpass` `REQUIRED`), `401` |

- `PUT` is idempotent (double tap = same result, AC edge case). No rate limit beyond the global
  default (AC-12: no limit for the user).
- Only `/me` paths exist: a user can read and change only their own membership (AC-16, story
  security). Types in `@gymbro/shared` (GB-003).

## UI structure

| Level | Component | New / reused | Location |
|---|---|---|---|
| template | `FormScreen` | reused (GB-008) | `shared/ui/templates` |
| molecule | `ChoiceGroup` (gyms: label = name, description = location label; selected by icon + text, AC-2, AC-A1, AC-A4) | reused (GB-008) | `shared/ui/molecules` |
| molecule | `CheckboxField` (Wellpass, description = explanation, AC-A2) | reused (GB-008) | `shared/ui/molecules` |
| organism | `StateView` (list loading / error with retry) | reused (GB-008) | `shared/ui/organisms` |
| molecule | `FormError` ("Bitte wähle dein Studio.", "Nicht gespeichert.", AC-3, AC-A5) | reused (GB-008) | `shared/ui/molecules` |
| molecule | `WellpassExplanation`, `MissingGymHint` | new | `features/gym-membership/components` |
| screen | `GymChoiceScreen` (`onboarding` / `edit`) | new | `features/gym-membership/screens` |

## Security and GDPR

- Personal data: `gym_id`, `has_wellpass` (purpose: who sees whom, D3). Not shown publicly; the
  Wellpass status is never returned for other users (AC-15). Deleted by cascade with the account.
- Only the signed-in owner changes it (`/me` only; user id from the token, never from the body).

## Test strategy

- API (supertest, real PostgreSQL): AC-5/9/10 save and change; AC-12 several changes in a row;
  AC-14 one row per user (second PUT updates, CHECK by PK); unknown gym → `400 UNKNOWN_GYM`;
  no token → `401` (AC-16); a user cannot affect another user's row (body has no user id;
  `forbidNonWhitelisted` rejects `userId`); AC-15 data part: response keys of every endpoint
  scanned so `hasWellpass` appears only in `/me` responses; gym deletion is refused by
  `RESTRICT` (integration).
- App (Jest + RNTL): AC-1–7, AC-11, AC-13 with mocked API; single-choice group announces name,
  location and selected state (AC-A1); checkbox state + description (AC-A2); errors announced
  (AC-A5); load error shows retry; double tap sends one request (button disabled while pending).

## Decisions

- Separate `gym_memberships` table owned by this module — rejected: columns on `users` (would
  make `gym-membership` write into `auth`'s table, breaking module ownership).
- `{membership: null}` for "not set" — rejected: `404` (not an error in onboarding; keeps the
  client free of error handling for a normal state).
- Change entry on the own profile — rejected: settings (profile already lists gym and levels
  with edit actions, AC-16 of `profile`; one place is easier to find).

## Risks

- Existing matches when the gym changes (discovery assumption 5) → decided in the M2
  `match-chat` design; this design keeps no history, so nothing blocks either choice.

## Ticket cut

| Ticket | Title | Area | Depends on | Covers |
|---|---|---|---|---|
| GB-013 | `gym_memberships` table, `GET`/`PUT /v1/me/gym-membership`, exported `hasMembership` / `getVisibilityInputs` | backend | GB-009, GB-012 | AC-5, 9, 10, 12, 14–16 (API part) |
| GB-022 | Gym choice screen for onboarding and edit, Wellpass explanation, missing-gym hint | frontend | GB-007, GB-008 | AC-1–13, AC-A1–A5 |
