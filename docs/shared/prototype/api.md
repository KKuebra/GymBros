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
  `ratings[1].level`), unexpected -> `500 INTERNAL_ERROR`.
- **Common field codes:** `REQUIRED`, `INVALID_VALUE`, `INVALID_FORMAT`, `TOO_SHORT`, `TOO_LONG`,
  `UNKNOWN_FIELD` (unknown request properties are rejected).
- **IDs** are UUIDs. Timestamps ISO 8601 UTC.
- **Realtime:** none. Chat is **REST + polling** (poll `GET /v1/matches` and the open chat every
  2-3 s). See "Deviations".
- The API never returns emails (not even your own), passwords, hashes, codes or other users' ids
  except `userId` inside deck cards (needed to swipe).

Constants (`@gymbro/shared`): categories `bodybuilding | boxing | cardio | strength`, levels
`beginner | intermediate | pro`, `CURRENT_TERMS_VERSION = "2026-12-draft"`.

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

## 3. Level form

| Method | Path                   | Auth   | Request                                                              | Success                                                        | Errors                                                                                                       |
| ------ | ---------------------- | ------ | -------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| GET    | `/v1/me/level-ratings` | bearer | -                                                                    | `200 { ratings: [{ category, level }] }` (empty array if none) | `401`                                                                                                        |
| PUT    | `/v1/me/level-ratings` | bearer | `{ ratings: [{ category, level }] }` (1-4 items, each category once) | `200` same shape (replaces the whole set)                      | `400` `ratings` `AT_LEAST_ONE_REQUIRED`/`DUPLICATE_CATEGORY`; `ratings[i].category`/`.level` `INVALID_VALUE` |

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

Viewer must have gym + level ratings + profile, else `403 ONBOARDING_INCOMPLETE`.
Candidates (D39, symmetric), minus yourself, minus people you already decided on, complete
profiles only. Stable order per viewer:

| Viewer                       | Sees                                      |
| ---------------------------- | ----------------------------------------- |
| Wellpass user                | Wellpass users + members of Wellpass gyms |
| Member of a Wellpass gym     | members of the own gym + Wellpass users   |
| Member of a non-Wellpass gym | members of the own gym only               |

`gymName` on cards (deck, match partner) is the gym name, or `"Wellpass"` for a Wellpass user.

`DeckCard = { userId, displayName, gymName, ratings: [{ category, level }], photo: Photo | null }`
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

## 7. Training posts (community, B-07)

BeReal style: you see the photos of **today** only after you posted your own photo today. The next
day the feed is locked again. Team defaults (not yet confirmed by the product owner):

- A **day** is the calendar day in **Europe/Berlin** (`day` is `YYYY-MM-DD`).
- Feed = today's posts of people in your visibility scope (same D39 rule as the deck, plus your
  own posts), newest first. Others' posts of past days are never shown; your own stay visible
  in "Meine Bilder".
- Photos are instant (the app opens the camera, no gallery), re-encoded like the profile photo
  (JPEG, EXIF removed, full max 1600 px, thumb 320 px). Optional caption, 1-140 chars.
- Several posts per day are allowed. Only the author can delete a post.
- Viewer must be complete (gym or Wellpass + levels + profile), else `403 ONBOARDING_INCOMPLETE`.

`PostPhoto = { thumbPath, fullPath }` (`/v1/training-posts/<id>/image?variant=thumb|full`, fetch with the bearer token)
`OwnTrainingPost = { id, day, caption: string | null, createdAt, photo: PostPhoto }`
`FeedPost = { id, isOwn, author: { displayName, photo: Photo | null, gymName }, caption: string | null, createdAt, photo: PostPhoto }`

| Method | Path                                         | Auth   | Request                                                               | Success                                                   | Errors                                                                                                       |
| ------ | -------------------------------------------- | ------ | --------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| POST   | `/v1/training-posts`                         | bearer | `multipart/form-data`: `photo` (file, required), `caption` (optional) | `201 OwnTrainingPost`                                     | `400` `photo` `REQUIRED`/`UNSUPPORTED_FORMAT`/`TOO_LARGE`, `caption` `TOO_LONG`; `403 ONBOARDING_INCOMPLETE` |
| GET    | `/v1/training-posts/feed?limit=30`           | bearer | `limit` 1-50                                                          | `200 { day, items: FeedPost[] }` newest first             | `403 POST_REQUIRED_TO_SEE_FEED` (locked: you have no post today), `403 ONBOARDING_INCOMPLETE`                |
| GET    | `/v1/training-posts/{postId}/image?variant=` | bearer | `variant` `full` (default) or `thumb`                                 | `200 image/jpeg`                                          | `404 NOT_FOUND` (unknown, not yours and locked, from a past day, or outside your scope)                      |
| DELETE | `/v1/training-posts/{postId}`                | bearer | -                                                                     | `204`                                                     | `404` (unknown or not your post)                                                                             |
| GET    | `/v1/me/training-posts?limit=30`             | bearer | `limit` 1-50                                                          | `200 { items: OwnTrainingPost[] }` all days, newest first | `401`                                                                                                        |

The lock is enforced on the server. A locked feed answers `403` **without any data**, so the app
shows its locked state on that code. Post images are served only here: `/v1/media/{id}` answers
`404` for post media. Deleting your only post of today locks the feed again.

## Not in the prototype (skipped on purpose)

Password reset / change, account deletion, deck filter, reactions and workout tags on posts, paging cursor for the feed, rate limits (throttler), common-password
list, realtime sockets/push, unmatch blocklist (D31), match statistics (D33), "partner deleted"
state.

## Changelog

- 2026-12-14: first version.
- 2026-12-15: section 7 training posts (community).
