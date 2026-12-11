---
ticket_id: GB-016
feature: profile
type: feature
area: backend
touched_services: [api]
depends_on: [GB-015]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-016 — `profile` module: display name and photo

> Sources: `docs/features/profile/story.md` (AC-2, AC-3, AC-8, AC-14, AC-17 to AC-20, AC-22,
> edge cases, security), `design.md` ("Backend", "Data model", "API contract", "Security and
> GDPR", "Test strategy"), backlog D1, D20, D23. Uses `MediaService` (GB-015, two-step storing),
> `TransactionRunner` (GB-009), problem details and throttler (GB-004). The front-end parts are
> GB-024 and GB-025.

## Goal

A signed-in user can create their profile with one display name and one photo, read it, rename
it and replace the photo. A profile exists only with both name and photo. A replaced photo is
deleted. Other modules can ask whether a profile exists and get the public part (name and photo
id only).

## Scope

- Migration `profiles`; module `modules/profile/`: controller, `ProfileService`, repository,
  display-name rules, upload limits.
- Endpoints `GET`, `POST`, `PATCH /v1/me/profile` and `PUT /v1/me/profile/photo`.
- Exports `hasProfile(userId)` and `getPublicProfile(userId)`.

## Assumptions

1. **A1** — Display-name rules: the server trims leading and trailing Unicode whitespace
   (`String.prototype.trim`), then validates: empty → `REQUIRED`; more than 30 Unicode code
   points → `TOO_LONG`; containing a control character (Unicode category Cc, plus U+2028 and
   U+2029) → `INVALID_CHARACTERS`. Emoji, umlauts and other letters are allowed; length counts
   code points (`[...name].length`), the same as PostgreSQL `char_length`. The stored value is the
   trimmed value. Names need not be unique.
2. **A2** — Multipart limits: exactly one file part named `photo` and one text part
   `displayName`; file size at most `PHOTO_MAX_BYTES` (8 MiB, GB-003 A2); text parts at most 1 KiB;
   any other part name → `UNKNOWN_FIELD` on that name; a second `photo` part → `photo`
   `UNKNOWN_FIELD`; a request that is not `multipart/form-data` → `400 VALIDATION_ERROR` with
   `displayName` and `photo` `REQUIRED`.
3. **A3** — The upload rate limit is **30 photo uploads per user per hour**, shared by `POST
   /v1/me/profile` and `PUT /v1/me/profile/photo` (every request that carries a `photo` part
   counts, valid or not). It is a technical abuse limit, not a product limit: it is far above
   normal use, so the story's "no limit or waiting time" for normal use (profile AC-20) holds. The
   PO is asked to confirm this reading (hand-off). Rename (`PATCH`) has no limit.
4. **A4** — The server keeps the aspect ratio of the uploaded image (it never crops, team
   decision D15, 2026-12-11); any crop is the app's decision (GB-024).
5. **A5** — Requests of a user whose row was deleted (still-valid access token) are refused by the
   guard's session check (ADR `2026-12-11-access-token-session-check`): every route answers `401
   UNAUTHENTICATED`, no files are left.
6. **A6** — Photo paths in responses are `/v1/media/<mediaId>?variant=full` and `?variant=thumb`
   (API paths, not URLs).
7. **A7** — Photo content errors reuse GB-015: `UNSUPPORTED_FORMAT`, `TOO_LARGE` (pixels); byte
   size over 8 MiB is `TOO_LARGE` too.

## Requirements

### Data

- **FR-1** — Migration creates `profiles`: `user_id uuid` primary key `→ users(id) ON DELETE
  CASCADE`, `display_name text not null`, `photo_media_id uuid not null → media(id) ON DELETE NO
  ACTION`, `created_at`, `updated_at`; `UNIQUE (photo_media_id)`;
  `CHECK (char_length(display_name) BETWEEN 1 AND 30)`; `CHECK (display_name = btrim(display_name))`.
  A profile row exists only with both values; there is no half state.

### Endpoints

- **FR-2** — `GET /v1/me/profile` (bearer) → `200 ProfileResponse`: `{profile: {displayName, photo:
  {mediaId, fullPath, thumbPath}}}` or `{profile: null}` (A6).
- **FR-3** — `POST /v1/me/profile` (bearer, multipart `displayName` + `photo`): applies A1 and A2
  and the image rules of GB-015 and reports **all** field errors together (`400 VALIDATION_ERROR`:
  `displayName` `REQUIRED` / `TOO_LONG` / `INVALID_CHARACTERS`; `photo` `REQUIRED` /
  `UNSUPPORTED_FORMAT` / `TOO_LARGE`). If the caller already has a profile → `409 PROFILE_EXISTS`
  (checked after validation). Otherwise: store the image (files), then in one transaction insert
  the `media` row (GB-015 `registerMedia`) and the profile; answer `201 ProfileResponse`. If the
  transaction fails (also a parallel second `POST` that loses the primary-key race → `409
  PROFILE_EXISTS`) the stored files are discarded.
- **FR-4** — `PATCH /v1/me/profile` (bearer, `UpdateDisplayNameRequest`): A1 rules on
  `displayName` (`400 VALIDATION_ERROR`; extra fields → `UNKNOWN_FIELD`); no profile → `404
  PROFILE_NOT_FOUND`; success → `200 ProfileResponse` with the new name and the unchanged photo.
- **FR-5** — `PUT /v1/me/profile/photo` (bearer, multipart `photo`): no profile → `404
  PROFILE_NOT_FOUND` (checked before the image is processed); invalid photo → `400
  VALIDATION_ERROR` (`photo` codes), the previous photo stays; success: store the new image, then
  in one transaction (profile row locked `FOR UPDATE`) register the new media row, point the
  profile to it, delete the old media row; after commit the old files are removed; answer `200
  ProfileResponse` with the new `mediaId`. If the transaction fails, the new files are discarded and
  the old photo stays.
- **FR-6** — No endpoint removes the photo or the profile on its own: `DELETE` on
  `/v1/me/profile` and `/v1/me/profile/photo` answer `404 NOT_FOUND`. The profile goes only with the
  account (cascade, GB-017).
- **FR-7** — Limits (A3): 30 uploads per user per hour (`429 RATE_LIMITED`, `Retry-After`);
  per IP 30/min on the two upload routes.
- **FR-8** — Exports of `ProfileService`: `hasProfile(userId): Promise<boolean>` and
  `getPublicProfile(userId): Promise<{displayName: string; photoMediaId: string} | null>`; the
  return value has exactly these keys. `ProfileModule` exports the service; no other module touches
  `profiles`.
- **FR-9** — Responses contain no email, user id, birth date, timestamps, Wellpass, gym or file
  paths other than the two API paths of A6.
- **FR-10** — Logging: no display name, no bytes, no file name; the module writes no log line in
  normal operation. No new dependency (multer comes with `@nestjs/platform-express`).

## Acceptance criteria

### Data

- **AC-1** — Given the migration, When raw inserts use a 31-code-point name, an empty name, a name
  with leading or trailing space, an unknown `user_id` or `photo_media_id`, or the same
  `photo_media_id` for a second profile, Then the database rejects them; a 30-code-point name of
  30 emoji is accepted; deleting the `media` row of an existing profile is refused (`NO
  ACTION`); deleting the user removes the profile and the media row without error.

### Create (story AC-2, AC-3, AC-8, AC-14, AC-22)

- **AC-2** — Given a valid JPEG and the name `"  Jörg 💪  "`, When `POST /v1/me/profile`, Then
  `201`, `profile.displayName` is `"Jörg 💪"`, `photo.mediaId` is a UUID, `fullPath` and
  `thumbPath` equal `/v1/media/<id>?variant=full` and `…thumb`, a `profiles` row and a `media` row
  exist, the files exist, `GET /v1/me/profile` returns the same body, and the media route returns
  the image to the owner.
- **AC-3** — Given names of 1 character, exactly 30 code points (letters), 30 emoji, a name with
  umlauts, a name of only emoji, and a name equal to another user's name, Then each is accepted;
  `"a".repeat(31)` and 31 emoji → `TOO_LONG`; `""`, `"   "`, a tab-only and an NBSP-only name →
  `REQUIRED`; `"A\nB"`, `"A\u0000B"`, a name with U+2028 → `INVALID_CHARACTERS`; a name of 1,100
  characters → `TOO_LONG`; the stored value never has leading or trailing whitespace.
- **AC-4** — Given a request with an invalid name **and** no photo, Then one `400` lists
  `displayName` and `photo` `REQUIRED` together; given an invalid name and a text file as photo,
  the codes are the name's code and `photo` `UNSUPPORTED_FORMAT` together; nothing is stored and no
  file remains.
- **AC-5** — Given: a text file, an empty file part, a GIF, a truncated JPEG, an 8 MiB + 1 byte
  JPEG, and a 48 MP PNG, Then `UNSUPPORTED_FORMAT` (first four), `TOO_LARGE` (last two); a JPEG of
  exactly 8 MiB is accepted (padded test image); each refusal stores nothing and leaves no file;
  the body contains no filename or submitted value.
- **AC-6** — Given a second part named `photo`, a part named `avatar`, and a JSON body instead of
  multipart, Then `400 VALIDATION_ERROR` with `photo` `UNKNOWN_FIELD`, `avatar` `UNKNOWN_FIELD`,
  and `displayName` and `photo` `REQUIRED` respectively.
- **AC-7** — Given a user who already has a profile, When `POST` again with valid data, Then `409
  PROFILE_EXISTS`, the profile, the photo and the files are unchanged, and the new image's files
  were not left behind.
- **AC-8** — Given two parallel `POST`s of one user with valid data, Then exactly one answers `201`
  and the other `409 PROFILE_EXISTS`; one `profiles` row, one `media` row and one file directory
  exist.
- **AC-9** — Given a valid photo with GPS EXIF, Then the stored `full` and `thumb` files have no
  EXIF/GPS (GB-015 check on the actual stored bytes) (story AC-13).
- **AC-10** — (story edge) Given a failure of the database transaction after the files were
  written (fault injected in the repository), Then the response is `500 INTERNAL_ERROR` without
  detail, no profile and no media row exist and no files remain.

### Read, rename, replace (story AC-17 to AC-20)

- **AC-11** — Given no profile, When `GET /v1/me/profile`, Then `200 {"profile":null}`.
- **AC-12** — (story AC-17) Given a profile, When `PATCH {displayName:"Max"}`, Then `200`, the
  name is `"Max"`, the photo `mediaId` is unchanged; invalid names give the codes of AC-3; an
  unknown field (`photo`, `userId`) → `UNKNOWN_FIELD`; with no profile → `404 PROFILE_NOT_FOUND`;
  a rename does not touch the files.
- **AC-13** — (story AC-18) Given a profile with media M1, When `PUT /v1/me/profile/photo` with a
  valid image, Then `200` with a new `mediaId` M2 ≠ M1, M1's row is gone, M1's files are gone, M2's
  files exist, the media route answers `404` for M1 and `200` for M2; the profile row's
  `photo_media_id` is M2 and the user has exactly one `media` row.
- **AC-14** — (story AC-14) Given an invalid photo (text file, 8 MiB + 1 byte, 48 MP PNG) on `PUT`,
  Then `400` with the code, M1 still serves, M1's files still exist, no new row or file exists.
- **AC-15** — Given `PUT /v1/me/profile/photo` without a profile, Then `404 PROFILE_NOT_FOUND`
  before any image processing (an unreadable file is not reported as a 400).
- **AC-16** — (A5 concurrency) Given 5 parallel valid `PUT`s of one user, Then all answer `200`,
  the user has exactly one `media` row, the profile points to it, its files exist, and no other
  directory remains under the user's folder.
- **AC-17** — (story AC-19) Given `DELETE /v1/me/profile` and `DELETE /v1/me/profile/photo`, Then each
  answers `404 NOT_FOUND`; given `PUT /v1/me/profile/photo` without a `photo` part, Then `400`
  with `photo` `REQUIRED`; in all cases the photo stays, and a route list shows no route that
  removes the photo alone.
- **AC-18** — (story AC-20) Given 20 `PATCH`es in a row and 5 `PUT` photo requests in a row, Then
  all answer `200` without `429` or delay.

### Limit (A3)

- **AC-19** — Given 30 upload requests within an hour of one user (any mix of valid and invalid,
  `POST` and `PUT`), When the 31st arrives, Then `429 RATE_LIMITED` with `Retry-After` between 1
  and 3600 and no image is processed; after the injected clock moves one hour it works again;
  another user is unaffected; `PATCH` is not limited.
- **AC-20** — Given the 31st request per minute per IP to the upload routes, Then `429`.

### Public part and privacy (story AC-22, AC-15, security)

- **AC-21** — (story AC-22) Given `getPublicProfile(userId)`, Then the result has exactly the keys
  `displayName` and `photoMediaId`; for a user without a profile `null`; `hasProfile` is `true` and
  `false` accordingly.
- **AC-22** — Given the bodies of all endpoints of this ticket for a user with email, gym and
  Wellpass set, When key-scanned, Then no key `email`, `userId`, `birthDate`, `passwordHash`,
  `hasWellpass`, `gym`, `createdAt`, `updatedAt` exists; and no log line of the tests contains the
  display name, the email, the bytes or a file name.
- **AC-23** — Given no token, an expired token and another user's token, Then every route answers
  `401 UNAUTHENTICATED` without a token; with another user's token every route acts only on that
  user's own profile (the other user's `GET` shows `null`); there is no path parameter with a user
  id; the GB-006 route-enumeration test lists all four routes as protected.
- **AC-24** — Given a valid token of a deleted user, When `POST`, `PUT photo`, `GET` or `PATCH`
  is called, Then each answers `401 UNAUTHENTICATED`; no row and no file remain.
- **AC-25** — Given a user with a profile, When the user row is deleted and
  `MediaService.deleteFilesOfUser(userId)` is called, Then the `profiles` and `media` rows and the
  files are gone (cascade check; account deletion itself is GB-017).
- **AC-26** — Given `npm run lint -w @gymbro/api` and all tests, Then they exit 0, the module
  imports `MediaService` only through its module export, no file outside `modules/profile/`
  references the `profiles` table, and `package.json` gains no dependency.

## Edge cases

| Case | Expected |
|---|---|
| Name with only emoji | Accepted if 1 to 30 code points (AC-3) |
| Name that looks like a full name | Allowed (story edge) |
| Name or photo upload fails halfway (network) | Client retry; server stores nothing partial (AC-10) |
| Double tap on save | `409 PROFILE_EXISTS` for the second `POST`, no duplicate (AC-8) |
| Very large file | Refused at 8 MiB with `TOO_LARGE`, memory bounded by multer limit |
| Portrait, landscape, square | Aspect ratio kept (A4, GB-015) |
| Replace photo while rename in parallel | Independent rows/columns; both succeed |
| Account deleted with valid token | `401` on every route (AC-24) |
| Inappropriate name or photo | No automatic filter (story); reporting is M3 |
| Offline | App side |

## Quality requirements

- **Security:** input validated at the boundary: type by content, size and pixel caps, always
  re-encoded (GB-015); token-only authorisation of own data (AC-23); rate limit against abuse
  (AC-19); no stack or value in errors (AC-4, AC-5); OWASP ASVS V12 (files).
- **Privacy (GDPR):** only display name and photo (D1, D20, D23); no full name, age or birth date;
  photo without metadata; both deleted with the account (AC-1, AC-25); nothing in logs (AC-22);
  public part limited to two keys (AC-21).
- **Performance:** `POST` with a 12 MP JPEG p95 below 3 s on the validation container (measured
  once; pass bound 10 s for CI stability); `GET`/`PATCH` p95 below 100 ms.
- **Reliability:** no half-created profile (AC-8, AC-10), replace is atomic for the database and
  the old files are removed after commit (AC-13, AC-16).
- **Accessibility:** not applicable (no UI).

## Out of scope

- Screens (GB-024, GB-025); permission handling, client resize and crop.
- Viewing other users' profiles, visibility rule, reporting (M2, M3), `GET /v1/me` (GB-018),
  account deletion (GB-017).
- Bio, age, gender, several photos, removing the photo, automatic content checks.
- Display-name uniqueness, name change history, name filters.

## Test expectations

- Unit: display-name rules (AC-3), multipart error mapping where cheaper.
- Integration (supertest multipart, real PostgreSQL, temp `MEDIA_ROOT`, injected clock): AC-1 to
  AC-25, with fault injection for AC-10; fixtures generated at test time.
- Command check: AC-26. Each test name contains its AC id. Users and sessions come from the GB-009
  helper `createVerifiedUserWithSession`.

## Changelog

- 2026-12-11: aligned with architect decisions (A5 and AC-24: guard answers 401 on every route for deleted users). Upload limit wording unchanged (PO confirms separately).
