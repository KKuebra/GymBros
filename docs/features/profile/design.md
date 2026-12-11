# Design: Profile (one photo, display name)

> Refinement written by the software-architect on 2026-12-11 under D15. Builds on
> [story.md](story.md), [discovery.md](discovery.md), D1, D16, D19, D20, D23, architecture §4
> "Photo upload and delivery" and the stack ADR (photos on local disk behind a storage port,
> `sharp`). No HTML preview yet; crop and layout follow when it arrives. Shared conventions:
> [account design](../account/design.md).

## Starting point

- No media handling in the API yet; `sharp` approved, not installed. `@nestjs/platform-express`
  ships `FileInterceptor` (multer) for multipart.
- App: `expo-image-picker`, `expo-image-manipulator`, `expo-image` approved (installed with
  `npx expo install` in the first ticket that needs them); session and API client from GB-007.
- Gym and levels are shown on the own profile from `gym-membership` (GB-022) and `level-form`
  (GB-023).

## Solution

### Backend

Two modules: `media` (cross-cutting, architecture §3; reused by posts in M4) and `profile`.

`apps/api/src/modules/media/` (GB-015):
- `MediaStorage` port with `DiskMediaStorage` adapter: files at
  `<MEDIA_ROOT>/<ownerUserId>/<mediaId>/{full,thumb}.jpg` (one directory per user, so account
  deletion removes one directory). Swapping to S3 later = one adapter.
- `ImageProcessor` (sharp): detects the format from the bytes (never from file name or
  `Content-Type`); accepts JPEG, PNG, WebP; `limitInputPixels` 40 MP; `.rotate()` (apply EXIF
  orientation), re-encode to JPEG quality 80 without metadata (sharp drops EXIF/GPS unless asked
  to keep it, AC-13); `full` max edge 1080 px, `thumb` max edge 320 px, aspect ratio kept.
- `MediaService` (exported): `storeImage(ownerId, purpose, bytes) → mediaId` (process, write
  files, insert row), `deleteMedia(mediaId)` (row, then files after commit),
  `deleteFilesOfUser(userId)` (used by account deletion), `openForViewer(mediaId, variant,
  viewerId)`.
- `MediaAccessPolicy`: in M1 a viewer may see a media item only if they own it; everything else is
  `404 NOT_FOUND` (AC-15, deny by default). M2 replaces the body with a call to the visibility
  service (gym, Wellpass, block, hidden) — one function, architecture §6.
- Two-step storing (confirmed 2026-12-11): `storeImage` writes files and returns `StoredImage`
  without a row (id from `crypto.randomUUID()`); `registerMedia(stored, tx)` inserts the row in the
  caller's transaction; `discardStoredImage` removes files if that transaction fails;
  `deleteMedia(id, tx)` deletes the row and removes files via `afterCommit`. A crash can therefore
  leave files without a row, never a row without files.
- Orphan sweep (own hourly interval, plain `setInterval` with injected clock, not in tests): removes
  `<MEDIA_ROOT>/<ownerId>/<mediaId>` directories with UUID names, no `media` row and older than
  1 hour (an upload in progress is never touched), then empty owner directories.

`apps/api/src/modules/profile/` (GB-016): controller → `ProfileService` → `ProfileRepository`;
uses `MediaService`. Upload flow: validate name → `storeImage` (CPU work and file write outside
the DB transaction) → transaction: upsert profile with new `photo_media_id`, delete old media
row → after commit delete old files (AC-18). If the transaction fails, the new files are deleted.
Exports `ProfileService.hasProfile(userId)` (for `GET /v1/me`) and `getPublicProfile(userId)`
(M2: display name + photo id only; gym name and levels come from their modules, never the
Wellpass flag, AC-22).

### Frontend `apps/mobile/src/features/profile/`

- `model/display-name.ts`: trim, length 1–30 in Unicode code points (`[...name].length`, same
  as PostgreSQL `char_length`), no control characters; limits from `@gymbro/shared`.
- `hooks/usePickPhoto`: camera (`launchCameraAsync`) or gallery (`launchImageLibraryAsync`) via
  `expo-image-picker`; permission flow (request → denied → explanation + other source +
  `Linking.openSettings()`, AC-10–12); then `expo-image-manipulator` resizes to max edge 1080 px,
  JPEG 0.8 (keeps uploads small on mobile data; the server still re-encodes).
- `api/profile.api.ts`: multipart via `FormData` `{uri, name: "photo.jpg", type: "image/jpeg"}`.
- `hooks/useProfile`, `useCreateProfile`, `useUpdateDisplayName`, `useReplacePhoto` (invalidate
  `["me"]`, `["profile"]`); buttons disabled while pending (no double upload).
- Screens: `ProfileSetupScreen` (route `(onboarding)/profile`, GB-024), `OwnProfileScreen`
  (route `(app)/index`, home of M1, GB-025), `EditProfileScreen` (route `(app)/profile/edit`,
  name + photo, back without saving discards, AC-21, GB-025).
- Photos are loaded with `expo-image` and `source={{ uri, headers: { Authorization } }}`; the
  helper `useAuthorizedImageSource(path)` lives in `shared/api` (M2 cards reuse it). Accessible
  name "Profilfoto von <Name>" (AC-A3).
- Upload progress: indeterminate (`Button` loading state + "Wird hochgeladen …"); `fetch` has no
  upload progress events and no library is approved for it.

## Data model

| Table | Key fields | Relations | Indexes / constraints | Notes |
|---|---|---|---|---|
| `media` (owner: `media`) | `id` uuid PK; `owner_user_id` uuid; `purpose` text; `width` int; `height` int; `created_at` | `owner_user_id` → `users` `ON DELETE CASCADE` | index `(owner_user_id)`; `CHECK (purpose IN ('profile_photo'))` (extended by M4 with `'post_photo'`); `CHECK (width > 0 AND height > 0)` | **PD** (photo of a person; files on disk). No file name or original metadata stored. |
| `profiles` (owner: `profile`) | `user_id` uuid PK; `display_name` text; `photo_media_id` uuid; `created_at`; `updated_at` | `user_id` → `users` `ON DELETE CASCADE`; `photo_media_id` → `media` `ON DELETE NO ACTION` | `UNIQUE (photo_media_id)`; `CHECK (char_length(display_name) BETWEEN 1 AND 30)`; `CHECK (display_name = btrim(display_name))` | **PD**. Row exists ⇔ profile step done ⇔ name and photo both set (no nullable half state). |

`NO ACTION` (not `RESTRICT`) on `photo_media_id` on purpose: on account deletion both `profiles`
and `media` rows go by cascade in the same statement; `NO ACTION` checks at the end of the
statement, `RESTRICT` would fail depending on cascade order. Deleting a media row that a profile
still uses is still refused.

Migrations: GB-015 `media`; GB-016 `profiles`. New tables only.

## API contract

| Method | Path | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| GET | `/v1/me/profile` | bearer | – | `200 ProfileResponse {profile: {displayName, photo: {mediaId, fullPath, thumbPath}} \| null}` | `401` |
| POST | `/v1/me/profile` | bearer | `multipart/form-data`: `displayName` (text), `photo` (file) | `201 ProfileResponse` | `400 VALIDATION_ERROR` (`displayName` `REQUIRED`/`TOO_LONG`/`INVALID_CHARACTERS`; `photo` `REQUIRED`/`UNSUPPORTED_FORMAT`/`TOO_LARGE`), `409 PROFILE_EXISTS`, `401`, `429` |
| PATCH | `/v1/me/profile` | bearer | `UpdateDisplayNameRequest {displayName}` | `200 ProfileResponse` | `400 VALIDATION_ERROR`, `404 PROFILE_NOT_FOUND`, `401` |
| PUT | `/v1/me/profile/photo` | bearer | `multipart/form-data`: `photo` | `200 ProfileResponse` (new `mediaId`) | `400 VALIDATION_ERROR` (`photo` codes), `404 PROFILE_NOT_FOUND`, `401`, `429` |
| GET | `/v1/media/{mediaId}?variant=full\|thumb` | bearer | – | `200 image/jpeg`, `Cache-Control: private, max-age=86400, immutable` (ids change on replace) | `404 NOT_FOUND` (unknown or not visible), `400 VALIDATION_ERROR` (variant), `401` |

- `fullPath` / `thumbPath` are API paths (`/v1/media/<id>?variant=full`), never public URLs.
- Limits: photo upload ≤ 8 MB (multer `limits.fileSize`; the multer error is mapped to
  `photo TOO_LARGE`); display name rules as in the data model; trimming happens on the server
  before validation.
- Rate limit: 30 photo uploads per user per hour (architecture §6 "rate limits on upload"); far
  above normal use, so AC-20 ("no limit or waiting time") holds for real users.
- Types in `@gymbro/shared` (GB-003): `ProfileResponse`, `UpdateDisplayNameRequest`,
  `DISPLAY_NAME_MAX_LENGTH = 30`, `PHOTO_MAX_BYTES`, `PHOTO_MAX_EDGE_PX`.

## UI structure

| Level | Component | New / reused | Location |
|---|---|---|---|
| template | `FormScreen` | reused (GB-008) | `shared/ui/templates` |
| molecule | `TextField` (label, hint "1–30 Zeichen", counter as text, error announced, AC-A1) | reused (GB-008) | `shared/ui/molecules` |
| atom | `Button` (Foto aufnehmen, Aus Galerie wählen, Foto ersetzen; loading state) | reused (GB-008) | `shared/ui/atoms` |
| organism | `StateView` | reused (GB-008) | `shared/ui/organisms` |
| molecule | `PhotoPicker` (preview + two buttons, announces "Foto gewählt" / "Kein Foto", AC-A2) | new | `features/profile/components` |
| molecule | `PermissionHint` (why, alternative source, "Einstellungen öffnen") | new | `features/profile/components` |
| atom | `ProfilePhoto` (`expo-image`, accessible name from display name, AC-A3) | new | `features/profile/components` |
| organism | `ProfileSummary` (photo, name, gym, `LevelSummary` from `level-form`, edit entries) | new | `features/profile/components` |
| screen | `ProfileSetupScreen`, `OwnProfileScreen`, `EditProfileScreen` | new | `features/profile/screens` |

`PhotoPicker` and `ProfilePhoto` move to `shared/ui` when M4 posts reuse them (rule of
reuse), not before.

## Security and GDPR

- Personal data: display name, photo (files + `media` row). Purpose: recognition for swipe (D23).
  No full name, age or birth date (D1, D20). Deleted with the account: rows by cascade, files by
  `deleteFilesOfUser` after commit (account GB-017); old photo deleted on replace (AC-18).
- Upload input is untrusted: type by content, size cap, pixel cap, re-encode always, original
  bytes never stored or served; file names ignored.
- Delivery only through `GET /v1/media/{id}` with token and access policy; no public URL, no
  static file serving of `MEDIA_ROOT` (AC-15).
- Never log photo bytes, display names or media paths with user context beyond ids.
- Terms are accepted at sign-up before any upload (D16); tokens exist only for verified accounts.

## Test strategy

- API unit: `ImageProcessor` with fixture images (JPEG with GPS EXIF → output has no EXIF/GPS,
  AC-13; PNG accepted; text file and truncated JPEG rejected; > 40 MP rejected), display-name
  rules (spaces-only, 30 vs. 31 code points, emoji, umlauts, newline).
- API integration (supertest, real PostgreSQL, temp `MEDIA_ROOT`): AC-8 create; AC-14 invalid or
  oversized file → `400`, nothing stored, previous photo still served; AC-17 rename; AC-18
  replace deletes old row and files; AC-19 no endpoint removes the photo alone; AC-20 repeated
  changes; AC-15 another user's token and no token get `404`/`401` for `/v1/media/{id}`; AC-22
  data part: `getPublicProfile` returns only display name and media id (key scan); double POST →
  one profile + `409`; DB CHECKs reject 31-char and untrimmed names.
- App unit: `model/display-name`; `usePickPhoto` permission branches with mocked
  `expo-image-picker` (AC-10–12).
- App component (RNTL): AC-1–9, AC-16, AC-17, AC-21 with mocked API; labelled buttons and photo
  state announced (AC-A2); photo accessible name (AC-A3); errors announced (AC-A1).

## Decisions

- Generic `media` module now — rejected: photo path column on `profiles` (M4 posts and the
  architecture's single media endpoint with visibility check would need a second mechanism).
- Owner-only media policy in M1 — rejected: implementing the visibility rule now (M2 owns it;
  nobody else can see anyone in M1).
- Profile row only when name **and** photo exist (`POST` multipart with both) — rejected:
  separate photo upload before the name (nullable columns, half-complete profiles to handle in
  M2).
- Client-side resize plus server re-encode — rejected: server only (large uploads on mobile
  data), client only (EXIF and type cannot be trusted).
- JPEG output only — rejected: WebP/AVIF output (JPEG is universally decodable by `expo-image`
  and small enough at 1080 px).

## Risks

- `sharp` native binary must match the Docker image (`node:26`, glibc) → install in the
  validation container; ticket fails fast if it does not load.
- HEIC from iPhone galleries is not accepted by the server → the app always converts to JPEG with
  `expo-image-manipulator` before upload; server rejects anything else with a clear code.
- Permission texts for camera/library need `app.config` plugin entries (German) for development
  and store builds; Expo Go uses its own → GB-024 adds the plugin config.
- Disk growth → architecture §9 levers; M1 volume is tiny (one photo per user).
- No moderation before M3 → only invited developers/testers use the app until then (story).

## Ticket cut

| Ticket | Title | Area | Depends on | Covers |
|---|---|---|---|---|
| GB-015 | `media` module: install `sharp`, `ImageProcessor`, `MediaStorage` disk adapter, `media` table, `GET /v1/media/{id}` with owner-only policy, `MEDIA_ROOT` config and compose volume, orphan sweep | backend | GB-009 | AC-13, 14, 15 (API part) |
| GB-016 | `profile` module: `profiles` table, `GET`/`POST`/`PATCH /v1/me/profile`, `PUT /v1/me/profile/photo`, exported `hasProfile` / `getPublicProfile` | backend | GB-015 | AC-2, 3, 8, 14, 17–20, 22 (API part) |
| GB-024 | Profile setup screen: display name, photo from camera or gallery, permissions, resize, upload | frontend | GB-007, GB-008 | AC-1–12, AC-A1–A4 |
| GB-025 | Own profile screen (home) with gym and levels, edit name and photo | frontend | GB-022, GB-023, GB-024 | AC-16–21, AC-A1–A4 |
