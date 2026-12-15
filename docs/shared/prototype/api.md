# Prototype API contract

> Fast end-to-end prototype outside the clan pipeline (Kübra, 2026-12-14). Subset of the approved
> feature designs (`docs/features/*/design.md`), same paths, names and shapes unless a "Deviation"
> is listed. Base URL: `http://<host>:3000`. Everything is under `/v1`, JSON camelCase.
> Run it: [README.md](README.md).

## Conventions

- **Auth:** `Authorization: Bearer <accessToken>` on every endpoint except those marked **public**.
  Access token = 15 min JWT. A signed-out / revoked session answers `401 UNAUTHENTICATED` at once.
- **Errors:** `application/problem+json`
  `{ type, title, status, detail?, instance, code, errors?: [{field, code}], correlationId }`.
  Branch on `code`, never on `title`/`detail`. `401` -> `UNAUTHENTICATED`, `404` -> `NOT_FOUND`,
  validation -> `400 VALIDATION_ERROR` with `errors[]` (`field` is the property name, e.g. `password`,
  `answers[1]`), unexpected -> `500 INTERNAL_ERROR`.
- **Common field codes:** `REQUIRED`, `INVALID_VALUE`, `INVALID_FORMAT`, `TOO_SHORT`, `TOO_LONG`,
  `UNKNOWN_FIELD` (unknown request properties are rejected).
- **IDs** are UUIDs. Timestamps ISO 8601 UTC.
- **Realtime:** none. Chat is **REST + polling** (poll `GET /v1/matches` and the open chat every
  2-3 s). See "Deviations".
- The API never returns emails (not even your own), passwords, hashes, codes or other users' ids
  except `userId` inside deck cards (needed to swipe).

Constants (`@gymbro/shared`): sports, disciplines, questions and answer options of the level
questionnaire (`SPORTS`, `SPORT_IDS`, `SKIP_ANSWER_ID`), levels `1 | 2 | 3` (`TRAINING_LEVELS`),
`CURRENT_TERMS_VERSION = "2026-12-draft"`.

## 1. Account and session

`TokenPair = { accessToken, accessTokenExpiresAt, refreshToken, refreshTokenExpiresAt }`

| Method | Path                                   | Auth   | Request                                                                            | Success                                                                      | Errors                                                                                                                                                                                                |
| ------ | -------------------------------------- | ------ | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/v1/accounts`                         | public | `{ email, password (8-128), birthDate: "YYYY-MM-DD" (18+), acceptedTermsVersion }` | `202 { status: "accepted" }` (same for new and existing email)               | `400` field codes: `email` `INVALID_EMAIL`/`TOO_LONG`; `password` `TOO_SHORT`/`TOO_LONG`; `birthDate` `INVALID_DATE`/`UNDERAGE`; `acceptedTermsVersion` `TERMS_NOT_ACCEPTED`/`TERMS_VERSION_OUTDATED` |
| POST   | `/v1/accounts/email-verification`      | public | `{ email, code }` (6 digits)                                                       | `200 TokenPair` (signs the user in)                                          | `400 CODE_INVALID` (wrong, expired, locked after 5 tries, unknown email)                                                                                                                              |
| POST   | `/v1/accounts/email-verification/code` | public | `{ email }`                                                                        | `202 { status: "accepted" }` (new code mail only for an unverified account)  | `400 VALIDATION_ERROR`                                                                                                                                                                                |
| POST   | `/v1/auth/sessions`                    | public | `{ email, password }`                                                              | `200 TokenPair`                                                              | `401 INVALID_CREDENTIALS`, `403 EMAIL_NOT_VERIFIED` (after a correct password)                                                                                                                        |
| POST   | `/v1/auth/sessions/refresh`            | public | `{ refreshToken }`                                                                 | `200 TokenPair` (rotated; the old refresh token is dead)                     | `401 REFRESH_TOKEN_INVALID` (unknown, expired or reused; reuse revokes the session)                                                                                                                   |
| DELETE | `/v1/auth/sessions/current`            | bearer | -                                                                                  | `204` (sign out)                                                             | `401`                                                                                                                                                                                                 |
| GET    | `/v1/me`                               | bearer | -                                                                                  | `200 { userId, nextOnboardingStep: "gym" \| "levels" \| "profile" \| null }` | `401`                                                                                                                                                                                                 |

**Email verification locally:** no mail is sent. The code is written to a file in the mail outbox
(`apps/api/.mail-outbox/*.eml`), see README.md. Demo users are already verified.

Onboarding order enforced by the app: gym -> levels -> profile. `nextOnboardingStep` is the first
missing one; `null` = the user may swipe.

## 2. Gyms and membership

D39: a Wellpass user does **not** choose a gym. Everyone else has exactly one gym. Gyms carry
`isWellpass` (part of Wellpass). The database enforces "gym XOR Wellpass"
(`gym_memberships_gym_xor_wellpass_check`).

| Method | Path                    | Auth   | Request                                  | Success                                                                                             | Errors                                                                                                                                             |
| ------ | ----------------------- | ------ | ---------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/v1/gyms`              | bearer | -                                        | `200 { items: [{ id, name, locationLabel, isWellpass }] }` sorted by name                           | `401`                                                                                                                                              |
| GET    | `/v1/me/gym-membership` | bearer | -                                        | `200 { membership: { gym: { id, name, locationLabel, isWellpass } \| null, hasWellpass } \| null }` | `401`                                                                                                                                              |
| PUT    | `/v1/me/gym-membership` | bearer | `{ hasWellpass: boolean, gymId?: uuid }` | `200` same shape as GET (idempotent); `gym` is `null` when `hasWellpass`                            | `400` `hasWellpass` `REQUIRED`; `gymId` `INVALID_FORMAT`/`UNKNOWN_GYM`, `REQUIRED` (no Wellpass, no gym), `NOT_ALLOWED_WITH_WELLPASS` (both given) |

`membership: null` = the gym step is still open (`nextOnboardingStep: "gym"`). A Wellpass user
without a gym has finished that step.

## 3. Level questionnaire

Source of truth for texts and scoring: `docs/shared/reference/level-assessment.html` (+ `.md`). The
catalogue (stable ids) lives in `@gymbro/shared` (`SPORTS`): sport -> optional discipline (martial
arts, endurance) -> 3 questions with 3 options each (`<questionId>.<1|2|3>` = score) + 1 follow-up
question (`sport.extra`). Martial arts disciplines have their own partner question
(`discipline.questions`). Answer id `"skip"` = "Trifft auf mein Training nicht zu" (missing value).
Levels: `1` Anfaenger, `2` Mit Trainingserfahrung, `3` Fortgeschritten, `null` = Level offen.

`LevelAssessment = { sportId, disciplineId: string | null, answers: string[], followUp: string | null, level: 1 | 2 | 3 | null }`

| Method | Path                       | Auth   | Request                                                                                                     | Success                                                                                                                                                                                                           | Errors                                                                                                                                                                                        |
| ------ | -------------------------- | ------ | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/v1/me/level-assessments` | bearer | -                                                                                                           | `200 { assessments: LevelAssessment[] }` in sport order (empty array if none)                                                                                                                                     | `401`                                                                                                                                                                                         |
| POST   | `/v1/me/level-assessments` | bearer | `{ sportId, disciplineId?, answers: [id, id, id], followUp?: id }` (`answers` in question order, exactly 3) | `200 { status: "assessed", assessment }` stored (replaces the result of the same sport + discipline); or `200 { status: "follow-up-required" }`: nothing stored, ask `sport.extra` and send again with `followUp` | `400` `sportId` `INVALID_VALUE`; `disciplineId` `REQUIRED`/`NOT_ALLOWED`/`INVALID_VALUE`; `answers` `INVALID_COUNT`; `answers[i]`/`followUp` `INVALID_VALUE` (not an option of that question) |

The API computes the level (`assess`, port of the HTML sketch); the app does not score. Sending
`followUp` when it is not needed is ignored. A user has one result per sport; sports with
disciplines (martial arts, endurance) one per discipline. Re-posting replaces it.

## 4. Profile

`Photo = { mediaId, thumbPath, fullPath }` (API paths like `/v1/media/<id>?variant=thumb`; fetch them
with the bearer token).
`ProfileResponse = { profile: { displayName, photo: Photo | null } | null }`

| Method | Path                                      | Auth   | Request                                                                     | Success               | Errors                                                                                                    |
| ------ | ----------------------------------------- | ------ | --------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------- |
| GET    | `/v1/me/profile`                          | bearer | -                                                                           | `200 ProfileResponse` | `401`                                                                                                     |
| POST   | `/v1/me/profile`                          | bearer | `multipart/form-data`: `displayName` (1-30 chars), `photo` (file, optional) | `201 ProfileResponse` | `400` `displayName` `REQUIRED`/`TOO_LONG`; `photo` `UNSUPPORTED_FORMAT`/`TOO_LARGE`; `409 PROFILE_EXISTS` |
| PATCH  | `/v1/me/profile`                          | bearer | JSON `{ displayName }`                                                      | `200 ProfileResponse` | `400`, `404 PROFILE_NOT_FOUND`                                                                            |
| PUT    | `/v1/me/profile/photo`                    | bearer | `multipart/form-data`: `photo`                                              | `200 ProfileResponse` | `400` `photo` `REQUIRED`/`UNSUPPORTED_FORMAT`/`TOO_LARGE`, `404 PROFILE_NOT_FOUND`                        |
| GET    | `/v1/media/{mediaId}?variant=full\|thumb` | bearer | -                                                                           | `200 image/jpeg`      | `400` variant, `404 NOT_FOUND` (unknown or not visible to you)                                            |

Photo: JPEG, PNG or WebP up to 8 MB; re-encoded to JPEG (EXIF removed), full max 1600 px, thumb 320 px.

**Deviation:** the photo is **optional** when creating the profile (design: required). Without a
photo `photo` is `null`; render initials.

## 5. Swipe

Viewer must have gym + at least one level assessment (level may be open) + profile, else `403 ONBOARDING_INCOMPLETE`.
Candidates (D39, symmetric), minus yourself, minus people you already decided on, complete
profiles only. Stable order per viewer:

| Viewer                       | Sees                                      |
| ---------------------------- | ----------------------------------------- |
| Wellpass user                | Wellpass users + members of Wellpass gyms |
| Member of a Wellpass gym     | members of the own gym + Wellpass users   |
| Member of a non-Wellpass gym | members of the own gym only               |

`gymName` on cards (deck, match partner) is the gym name, or `"Wellpass"` for a Wellpass user.

`DeckCard = { userId, displayName, gymName, ratings: [{ sportId, disciplineId, level }], photo: Photo | null }`
`MatchCreated = { matchId, partner: { displayName, photo: Photo | null } }`

| Method | Path                | Auth   | Request                                              | Success                                                                                                                         | Errors                                                                                                                            |
| ------ | ------------------- | ------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/v1/deck?limit=10` | bearer | `limit` 1-20 (default 10)                            | `200 { items: DeckCard[], emptyReason: null \| "NO_ONE_IN_SCOPE" \| "ALL_DECIDED" }` (`emptyReason` only when `items` is empty) | `400`, `403 ONBOARDING_INCOMPLETE`                                                                                                |
| POST   | `/v1/swipes`        | bearer | `{ targetUserId: uuid, decision: "like" \| "skip" }` | `201 { decision, match: MatchCreated \| null }`; `200` same shape on an identical replay                                        | `400`, `403 ONBOARDING_INCOMPLETE`, `404 NOT_FOUND` (unknown, self or not visible), `409 ALREADY_DECIDED` (other decision stored) |

A mutual like creates the match and returns `match` in the response of the second liker. The first
liker sees it in `GET /v1/matches`.

**Not implemented:** deck filter (`/v1/me/deck-filter`), rate limits.

## 6. Matches and chat

`MatchListItem = { matchId, createdAt, lastActivityAt, status: "active", partner: { displayName, photo: Photo | null }, lastMessage: { author: "me" | "partner", bodyPreview, createdAt } | null, unreadCount }`
(`lastMessage: null` = new match, no messages yet.)
`Message = { id, author: "me" | "partner", body, createdAt, clientMessageId: string | null }`
(`clientMessageId` only on own messages.)

| Method | Path                                              | Auth   | Request                                                                                     | Success                                                                                           | Errors                                                                                                    |
| ------ | ------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| GET    | `/v1/matches?limit=30&cursor=`                    | bearer | `limit` 1-50                                                                                | `200 { items: MatchListItem[], nextCursor: string \| null }` newest activity first                | `400`, `401`                                                                                              |
| GET    | `/v1/matches/{matchId}`                           | bearer | -                                                                                           | `200 { matchId, createdAt, status: "active", partner: { displayName, photo, gymName, ratings } }` | `404 NOT_FOUND`                                                                                           |
| DELETE | `/v1/matches/{matchId}`                           | bearer | -                                                                                           | `204` (unmatch for both, messages deleted)                                                        | `404 NOT_FOUND`                                                                                           |
| GET    | `/v1/matches/{matchId}/messages?limit=30&before=` | bearer | `limit` 1-50, `before` = cursor                                                             | `200 { items: Message[] (newest first), nextCursor: string \| null }`                             | `404`, `400`                                                                                              |
| POST   | `/v1/matches/{matchId}/messages`                  | bearer | `{ clientMessageId: string (16-64 chars [A-Za-z0-9_-]), body: string (1-1000 after trim) }` | `201 Message` (also on a replay with the same id and body: you get the stored message again)      | `400` `body` `REQUIRED`/`TOO_LONG`, `clientMessageId` `INVALID_FORMAT`; `404`; `409 IDEMPOTENCY_CONFLICT` |
| PUT    | `/v1/matches/{matchId}/read-marker`               | bearer | `{ lastReadMessageId: uuid }`                                                               | `204`                                                                                             | `404`                                                                                                     |
| GET    | `/v1/me/chat-summary`                             | bearer | -                                                                                           | `200 { matchesWithUnread: number }`                                                               | `401`                                                                                                     |

`clientMessageId`: generate a random id once per message (retry with the same id is safe).

## Not in the prototype (skipped on purpose)

Password reset / change, account deletion, deck filter, rate limits (throttler), common-password
list, realtime sockets/push, unmatch blocklist (D31), match statistics (D33), "partner deleted"
state.

## Changelog

- 2026-12-14: first version.
