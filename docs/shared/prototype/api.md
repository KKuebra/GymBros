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
- **Rate limits:** too many requests -> `429 RATE_LIMITED` with header `Retry-After` (whole seconds
  until the window ends). The same rule applies to both limiters: per client IP on public auth
  endpoints and per signed-in user and endpoint on authenticated ones. Each endpoint states its limit.
- **Common field codes:** `REQUIRED`, `INVALID_VALUE`, `INVALID_FORMAT`, `TOO_SHORT`, `TOO_LONG`,
  `UNKNOWN_FIELD` (unknown request properties are rejected).
- **IDs** are UUIDs. Timestamps ISO 8601 UTC.
- **Realtime:** none. Chat is **REST + polling** (poll `GET /v1/matches` and the open chat every
  2-3 s). See "Deviations".
- The API never returns emails (not even your own), passwords, hashes or codes.
- **User ids:** ids of people the viewer may currently see are returned where an action needs them
  (swipe, block, report): deck cards, match partner, feed author. Your own block list also carries the
  ids you need to unblock. You never get the id of a person because they blocked you.

Constants (`@gymbro/shared`): sports, disciplines, questions and answer options of the level
questionnaire (`SPORTS`, `SPORT_IDS`, `SKIP_ANSWER_ID`), levels `1 | 2 | 3` (`TRAINING_LEVELS`),
training goals `muscle_gain | strength | weight_loss | endurance | mobility | competition_prep | general_fitness`
(German labels in the app: Muskelaufbau, Kraft, Abnehmen, Ausdauer, Beweglichkeit, Wettkampfvorbereitung, Allgemeine Fitness),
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

`Gym = { id, name, city: string | null, countryCode: "DE" | "TH", isWellpass, status: "active" | "pending", locationLabel }`
(`pending` = created by you, waiting for approval, visible only to you. `locationLabel` is
**deprecated**: `city` or `""`, removed by GB-052.)

| Method | Path                    | Auth   | Request                                  | Success                                                                                          | Errors                                                                                                                                                                                                                 |
| ------ | ----------------------- | ------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/v1/gym-searches`      | bearer | `{ query: string }` (3-60 characters)    | `200 { items: Gym[] }` (max 20, empty list without a match)                                      | `400` `query` `REQUIRED`/`TOO_SHORT`/`TOO_LONG`/`INVALID_CHARACTERS`; `401`; `429` (60 per minute)                                                                                                                     |
| POST   | `/v1/gyms`              | bearer | `{ name, city, countryCode }`            | `201 { gym: Gym }` with `status: "pending"`; `200` same shape when you already have it pending   | `400` `name`/`city` (1-80 characters) `REQUIRED`/`TOO_LONG`/`INVALID_CHARACTERS`, `countryCode` `REQUIRED`/`INVALID_VALUE`; `401`; `409 PENDING_GYM_LIMIT` (3 pending gyms); `429` (5 per 24 hours)                     |
| GET    | `/v1/gyms`              | bearer | -                                        | `200 { items: Gym[] }` sorted by name. **Deprecated**, see below                                 | `401`                                                                                                                                                                                                                  |
| GET    | `/v1/me/gym-membership` | bearer | -                                        | `200 { membership: { gym: Gym \| null, hasWellpass } \| null }`                                  | `401`                                                                                                                                                                                                                  |
| PUT    | `/v1/me/gym-membership` | bearer | `{ hasWellpass: boolean, gymId?: uuid }` | `200` same shape as GET (idempotent); `gym` is `null` when `hasWellpass`                         | `400` `hasWellpass` `REQUIRED`; `gymId` `INVALID_FORMAT`/`UNKNOWN_GYM` (also hidden gyms and pending gyms of others), `REQUIRED` (no Wellpass, no gym), `NOT_ALLOWED_WITH_WELLPASS` (both given) |

- **Search:** the query is trimmed and split into words; only the first 5 count. Every word must occur
  in the name or the city (case-insensitive; `%`, `_` and `\` are ordinary characters; umlauts are not
  folded). Names starting with the first word come first, then by name and city. It is a `POST` so the
  search text stays out of URLs and logs.
- **Create:** name and city are trimmed. The same name, city and country (case-insensitive) as one of
  your pending gyms returns that gym, so a retry is safe. Creating does not change your membership;
  send the new id with `PUT /v1/me/gym-membership`.
- **Every create request counts for the 5 per 24 hours**, also a duplicate, a `400` with field errors
  and a `409`. Validate in the app first (limits in `@gymbro/shared`).
- **`GET /v1/gyms` is deprecated:** it returns only active curated gyms and stays for the TestFlight
  build in use until GB-052 removes it. New code uses the search.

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
`ProfileResponse = { profile: Profile | null }`,
`Profile = { displayName, photo: Photo | null, strengthText: string | null, seekingFocus: SeekingFocus[], seekingText: string | null }`,
`SeekingFocus = { sportId, disciplineId: string | null }` (`null` = all disciplines of the sport).

| Method | Path                                      | Auth   | Request                                                                     | Success               | Errors                                                                                                    |
| ------ | ----------------------------------------- | ------ | --------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------- |
| GET    | `/v1/me/profile`                          | bearer | -                                                                           | `200 ProfileResponse` | `401`                                                                                                     |
| POST   | `/v1/me/profile`                          | bearer | `multipart/form-data`: `displayName` (1-30 chars), `photo` (file, optional) | `201 ProfileResponse` | `400` `displayName` `REQUIRED`/`TOO_LONG`; `photo` `UNSUPPORTED_FORMAT`/`TOO_LARGE`; `409 PROFILE_EXISTS` |
| PATCH  | `/v1/me/profile`                          | bearer | JSON, all optional: `{ displayName?, strengthText?, seekingFocus?, seekingText? }` (see below)           | `200 ProfileResponse` | `400`, `404 PROFILE_NOT_FOUND`                                                                            |
| PUT    | `/v1/me/profile/photo`                    | bearer | `multipart/form-data`: `photo`                                              | `200 ProfileResponse` | `400` `photo` `REQUIRED`/`UNSUPPORTED_FORMAT`/`TOO_LARGE`, `404 PROFILE_NOT_FOUND`                        |
| GET    | `/v1/media/{mediaId}?variant=full\|thumb` | bearer | -                                                                           | `200 image/jpeg`      | `400` variant, `404 NOT_FOUND` (unknown or not visible to you)                                            |

Photo: JPEG, PNG or WebP up to 8 MB; re-encoded to JPEG (EXIF removed), full max 1600 px, thumb 320 px.

**Profile texts** (all optional; app: onboarding profile step and profile edit; the app creates the
profile with `POST`, then sends the texts with `PATCH`):

- `strengthText` ("Darin bin ich stark", e.g. "Boxen, Technik") and `seekingText` (free text of "Suche
  Partner für", e.g. "Ausdauer für Hyrox aufbauen"): trimmed, max 80 characters (`PROFILE_TEXT_MAX_LENGTH`),
  one line (no control characters). `null` or a blank string clears the text. Errors: `TOO_LONG`,
  `INVALID_CHARACTERS`, `INVALID_VALUE` (not a string).
- `seekingFocus` ("Suche Partner für", multi-select): list of `{ sportId, disciplineId? }` from the level
  questionnaire catalogue, max 10, replaces the stored list (`[]` empties it); returned in catalogue order.
  A missing/`null` `disciplineId` = all disciplines. Errors (field `seekingFocus[i]...`): `sportId`
  `INVALID_VALUE`; `disciplineId` `INVALID_VALUE` (not a discipline of that sport) or `NOT_ALLOWED` (the sport
  has none); `seekingFocus[i]` `DUPLICATE`; `seekingFocus` `TOO_MANY`.
- Absent fields stay unchanged. `displayName` as before (`REQUIRED`/`TOO_LONG`/`INVALID_CHARACTERS`).
- Shown to others on `DeckCard` and `MatchDetail.partner` (`strengthText`, `seekingFocus`, `seekingText`),
  and in the own profile. Contents are never logged.

**Deviation:** the photo is **optional** when creating the profile (design: required). Without a
photo `photo` is `null`; render initials.

## 4a. Training goals

Profile field, multi-select, optional (0-7 goals, no onboarding step depends on it). The app asks after
the profile step of onboarding (skippable) and in the own profile. Goals are shown on deck cards.

| Method | Path                   | Auth   | Request                       | Success                                                         | Errors                                                                       |
| ------ | ---------------------- | ------ | ----------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| GET    | `/v1/me/training-goals` | bearer | -                             | `200 { goals: TrainingGoal[] }` in list order (empty if none)    | `401`                                                                        |
| PUT    | `/v1/me/training-goals` | bearer | `{ goals: TrainingGoal[] }`   | `200` same shape (replaces the whole set; `[]` clears)           | `400` `goals` `INVALID_VALUE`/`DUPLICATE_GOAL`; unknown fields `UNKNOWN_FIELD` |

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

`DeckCard = { userId, displayName, gymName, ratings: [{ sportId, disciplineId, level }], goals: TrainingGoal[], photo: Photo | null, strengthText: string | null, seekingFocus: SeekingFocus[], seekingText: string | null }`
`MatchCreated = { matchId, partner: { displayName, photo: Photo | null } }`

| Method | Path                | Auth   | Request                                              | Success                                                                                                                         | Errors                                                                                                                            |
| ------ | ------------------- | ------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/v1/deck?limit=10` | bearer | `limit` 1-20 (default 10)                            | `200 { items: DeckCard[], emptyReason: null \| "NO_ONE_IN_SCOPE" \| "ALL_DECIDED" \| "NO_ONE_FITS_FILTER" }` (`emptyReason` only when `items` is empty) | `400`, `403 ONBOARDING_INCOMPLETE`                                                                                                |
| POST   | `/v1/swipes`        | bearer | `{ targetUserId: uuid, decision: "like" \| "skip" }` | `201 { decision, match: MatchCreated \| null }`; `200` same shape on an identical replay                                        | `400`, `403 ONBOARDING_INCOMPLETE`, `404 NOT_FOUND` (unknown, self or not visible), `409 ALREADY_DECIDED` (other decision stored) |

A mutual like creates the match and returns `match` in the response of the second liker. The first
liker sees it in `GET /v1/matches`.

### Deck filter

Saved per user, applied by `GET /v1/deck` (the saved filter is always used; no query parameters).
`DeckFilter = { sportIds: SportId[], disciplineIds: string[], levelFrom: 1 | 2 | 3 | null, levelTo: 1 | 2 | 3 | null, goals: TrainingGoal[] }`

- `sportIds` (Sportarten, ids from `SPORTS` of the level questionnaire; empty = all sports): the selected
  sports are combined with **OR**; the candidate must have assessed at least one of them. **Any** sports
  can be chosen (not only the viewer's assessed ones). Unique.
- `disciplineIds` (empty = no discipline narrowing): only disciplines of the **selected** sports (today
  `martial` and `endurance` have some). Per selected sport: no chosen discipline of it = the whole sport
  counts; some chosen = only an assessment of exactly those disciplines counts for that sport. Sports
  without disciplines are never narrowed. Unique; needs `sportIds`.
- `levelFrom`..`levelTo` (inclusive, 1 Anfänger < 2 Mit Trainingserfahrung < 3 Fortgeschritten) is
  **optional** with at least one sport. It matches if **at least one** of the candidate's assessments that
  match the sports/disciplines above is inside the range. Both ends are set together.
- **Open level ("Level noch offen", `level: null`, team decision):** such a person matches a filter with
  only sports and/or goals, but **never** a level range.
- `goals`: the candidate must share at least one selected goal (unchanged).
- Empty parts restrict nothing. A filter with no `sportIds` and no `goals` is not stored (`PUT` answers
  `{ filter: null }`). Deck order stays neutral. Responses return both lists in catalogue order
  (`SPORT_IDS` order; disciplines in catalogue order of their sport).
- Example: `PUT { "sportIds": ["martial", "endurance", "bodybuilding"], "disciplineIds": ["boxing"], "levelFrom": 2, "levelTo": 3 }`
  matches people with an assessment in 2..3 for boxing, any endurance discipline or bodybuilding.
- Decided people stay out of the deck, filter or not. If people are left but the filter removes all of
  them, `emptyReason` is `NO_ONE_FITS_FILTER` (the app shows a hint to widen the filter).

| Method | Path                  | Auth   | Request                                                    | Success                                              | Errors                                                                                                                                                                                       |
| ------ | --------------------- | ------ | ---------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/v1/me/deck-filter`  | bearer | -                                                          | `200 { filter: DeckFilter \| null }`                  | `401`                                                                                                                                                                                        |
| PUT    | `/v1/me/deck-filter`  | bearer | `DeckFilter` (absent = `[]` / `null`)                      | `200 { filter: DeckFilter \| null }`                  | `400` `sportIds`/`disciplineIds`/`levelFrom`/`levelTo`/`goals` `INVALID_VALUE` (`disciplineIds`: unknown id or a discipline of a sport that is not selected); `sportIds`/`disciplineIds` `DUPLICATE_VALUE`; `disciplineIds` `NOT_ALLOWED_WITHOUT_SPORT`; `goals` `DUPLICATE_GOAL`; `levelFrom`/`levelTo` `REQUIRED` (only one end of the range set) or `NOT_ALLOWED_WITHOUT_SPORT`; `levelTo` `RANGE_INVALID`; unknown fields (e.g. the old `sportId`/`disciplineId`/`category`) `UNKNOWN_FIELD` |
| DELETE | `/v1/me/deck-filter`  | bearer | -                                                          | `204` (also when none was set)                       | `401`                                                                                                                                                                                        |

### Likes ("Von mir geliked")

`LikedPerson = DeckCard & { matched: boolean, matchId: string | null, likedAt }`
(the whole deck card: `userId, displayName, gymName, photo, ratings, goals, strengthText, seekingFocus, seekingText`;
`gymName` is `"Wellpass"` for a Wellpass user. The card lets the liked grid show the first sport and the
profile detail open without another request.)

| Method | Path                           | Auth   | Request | Success                                                    | Errors                                                                             |
| ------ | ------------------------------ | ------ | ------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| GET    | `/v1/me/likes`                 | bearer | -       | `200 { items: LikedPerson[] }` newest like first, no paging | `401`                                                                              |
| DELETE | `/v1/me/likes/{targetUserId}`  | bearer | -       | `204` like withdrawn                                       | `400` malformed id, `404 NOT_FOUND` (no like by you on that person, e.g. a skip)   |

Rules:

- The list shows only people you may still see (D39 scope), so their photo stays loadable.
- **Withdrawing a like without a match:** the decision is deleted. The person may appear in your deck
  again (team default) and you may like them again.
- **Withdrawing a like that became a match:** the match ends (same effect as
  `DELETE /v1/matches/{matchId}`: chat deleted for both) and your like becomes a skip. The other
  person's like stays, so the pair never shows up in either deck again and cannot match again (D31).
- The same holds when the match had already been ended with "Match beenden" and the other person
  liked you: such a like is listed with `matched: false`; withdrawing it turns it into a skip.

### Received likes ("Mich geliked")

`ReceivedLike = DeckCard & { likedAt }` (the whole deck card, as for `LikedPerson`)

| Method | Path                    | Auth   | Request | Success                                                              | Errors |
| ------ | ----------------------- | ------ | ------- | -------------------------------------------------------------------- | ------ |
| GET    | `/v1/me/likes-received` | bearer | -       | `200 { items: ReceivedLike[] }` newest like first, no paging         | `401`  |

Rules:

- Lists people who liked you and on whom you have **no decision** yet, within your visibility scope (D39)
  and only complete accounts. An incomplete viewer gets an empty list.
- Answer through `POST /v1/swipes`: `like` creates the match (response carries `match`), `skip` removes the
  entry. Both also drop the person from this list. A like the person withdrew is gone as well.
- Team default: these people also stay in your normal deck.
- Ended pairs (D31) never show up: a pair only ends after you decided on the person.

## 6. Matches and chat

`MatchListItem = { matchId, createdAt, lastActivityAt, status: "active", partner: { userId, displayName, photo: Photo | null }, lastMessage: { author: "me" | "partner", bodyPreview, createdAt } | null, unreadCount }`
(`lastMessage: null` = new match, no messages yet.)
`Message = { id, author: "me" | "partner", body, createdAt, clientMessageId: string | null }`
(`clientMessageId` only on own messages.)

| Method | Path                                              | Auth   | Request                                                                                     | Success                                                                                           | Errors                                                                                                    |
| ------ | ------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| GET    | `/v1/matches?limit=30&cursor=`                    | bearer | `limit` 1-50                                                                                | `200 { items: MatchListItem[], nextCursor: string \| null }` newest activity first                | `400`, `401`                                                                                              |
| GET    | `/v1/matches/{matchId}`                           | bearer | -                                                                                           | `200 { matchId, createdAt, status: "active", partner: { userId, displayName, photo, gymName, ratings, strengthText, seekingFocus, seekingText } }` | `404 NOT_FOUND`                                                                                           |
| DELETE | `/v1/matches/{matchId}`                           | bearer | -                                                                                           | `204` (unmatch for both, messages deleted)                                                        | `404 NOT_FOUND`                                                                                           |
| GET    | `/v1/matches/{matchId}/messages?limit=30&before=` | bearer | `limit` 1-50, `before` = cursor                                                             | `200 { items: Message[] (newest first), nextCursor: string \| null }`                             | `404`, `400`                                                                                              |
| POST   | `/v1/matches/{matchId}/messages`                  | bearer | `{ clientMessageId: string (16-64 chars [A-Za-z0-9_-]), body: string (1-1000 after trim) }` | `201 Message` (also on a replay with the same id and body: you get the stored message again)      | `400` `body` `REQUIRED`/`TOO_LONG`, `clientMessageId` `INVALID_FORMAT`; `404`; `409 IDEMPOTENCY_CONFLICT` |
| PUT    | `/v1/matches/{matchId}/read-marker`               | bearer | `{ lastReadMessageId: uuid }`                                                               | `204`                                                                                             | `404`                                                                                                     |
| GET    | `/v1/me/chat-summary`                             | bearer | -                                                                                           | `200 { matchesWithUnread: number }`                                                               | `401`                                                                                                     |

`clientMessageId`: generate a random id once per message (retry with the same id is safe).

A match whose partner is hidden from you (block in either direction, see section 8, or a hide) is
missing in the list and in `matchesWithUnread`; detail, messages, send and read marker answer the same
`404 NOT_FOUND` as an unknown match.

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
`FeedPost = { id, isOwn, author: { userId, displayName, photo: Photo | null, gymName }, caption: string | null, createdAt, photo: PostPhoto }`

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

## 8. Blocking

`BlockedPerson = { userId, displayName, blockedAt }` (`displayName` is `""` for a person without a profile)

| Method | Path                            | Auth   | Request                                              | Success                                                                      | Errors                                                                                                                                       |
| ------ | ------------------------------- | ------ | ---------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| PUT    | `/v1/me/blocks/{userId}`        | bearer | -                                                    | `204` (idempotent, keeps the first `blockedAt`)                              | `400` `userId` `INVALID_FORMAT`/`CANNOT_BLOCK_SELF`; `404 NOT_FOUND` (no such user); `429 RATE_LIMITED` (30 per hour and user)                |
| DELETE | `/v1/me/blocks/{userId}`        | bearer | -                                                    | `204` (also when not blocked)                                                | `400` `userId` `INVALID_FORMAT`                                                                                                              |
| GET    | `/v1/me/blocks?limit=&cursor=`  | bearer | `limit` 1-100 (default 50), `cursor` = `nextCursor`  | `200 { items: BlockedPerson[], nextCursor: string \| null }` newest first    | `400` `limit` `OUT_OF_RANGE`, `cursor` `INVALID_VALUE`                                                                                       |

Rules:

- A block hides both people from each other everywhere: deck, likes sent and received, matches, feed,
  post images and profile photos. Swiping each other answers `404 NOT_FOUND`.
- It deletes their match with all messages and the swipe decisions in both directions.
- Unblocking removes only your own block. If nothing else hides the two, they show up in each other's
  deck as new people; the old chat does not come back.
- The blocked person is not notified and cannot see who blocked them.

## Not in the prototype (skipped on purpose)

Password reset / change, account deletion, rate limits (throttler), common-password list,
realtime sockets/push, a separate unmatch blocklist (D31 is kept by turning the like into a skip, see
"Likes"), match statistics (D33), "partner deleted" state, paging of `GET /v1/me/likes`, reactions and
workout tags on posts, paging cursor for the feed.

## Changelog

- 2026-12-14: first version.
- 2026-12-15: training goals (`/v1/me/training-goals`, `goals` on deck cards), deck filter
  (`/v1/me/deck-filter`, `NO_ONE_FITS_FILTER`), likes list and withdrawing (`/v1/me/likes`).
- 2026-12-15: section 3 level questionnaire (`/v1/me/level-assessments`, replaces `/v1/me/level-ratings`;
  deck card `ratings` are `{ sportId, disciplineId, level }`).
- 2026-12-15: section 7 training posts (community).
- 2026-12-15: deck filter on the questionnaire model: `sportId` (was `category`), levels `1-3`, level
  range optional with a sport, an open level never fits a level range. Saved filters are migrated.
- 2026-12-15: deck filter `disciplineId`; profile texts `strengthText`, `seekingFocus`, `seekingText`
  (`PATCH /v1/me/profile` is a partial update now) on profile, deck card and match partner.
- 2026-12-15: deck filter with several sports and disciplines: `sportId`/`disciplineId` are replaced by
  `sportIds[]`/`disciplineIds[]` (breaking; saved filters are migrated), OR across sports.
- 2026-12-28: convention "Rate limits" (`429 RATE_LIMITED` + `Retry-After` for per-IP and per-user
  limits, GB-051).
- 2027-01-01: section 8 blocking (`/v1/me/blocks`); `userId` on the match partner (list, detail) and
  the feed author; new rule for user ids (GB-035).
