---
ticket_id: GB-015
feature: profile
type: feature
area: backend
touched_services: [api]
depends_on: [GB-009]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-015 — `media` module: image processing, storage, delivery

> Sources: `docs/features/profile/story.md` (AC-13 to AC-15, AC-18 data part, edge cases),
> `design.md` ("Backend", "Data model", "API contract" for `GET /v1/media/{mediaId}`, "Security
> and GDPR", "Risks"), `docs/architecture.md` §4 "Photo upload and delivery", stack ADR (`sharp`,
> disk storage behind a port). The upload endpoint is in GB-016; posts reuse this module in M4.
>
> **Dependency note:** the cut listed only GB-006. The table has a foreign key to `users` (GB-009),
> and GB-009 itself depends on GB-006, so `depends_on` is `[GB-009]` (confirmed by architect
> 2026-12-11).

## Goal

The API can turn an uploaded image into safe, small JPEG files, store them on disk under the
owner, and deliver them only to people allowed to see them. After this ticket no original upload
and no photo metadata is ever stored, files are removed with their owner, and no photo has a
public link. GB-016 builds the profile on top; M4 posts reuse it.

## Scope

- Migration `media`; module `modules/media/`: `ImageProcessor`, `MediaStorage` port with
  `DiskMediaStorage`, `MediaService`, `MediaAccessPolicy`, `GET /v1/media/{mediaId}`, orphan
  sweep.
- Config `MEDIA_ROOT`; compose volume; `.gitignore`.
- Install `sharp` (approved).

## Assumptions

1. **A1** — Two-step storing, a refinement of the design's `storeImage` so that a crash cannot
   leave a database row without a profile: `MediaService.storeImage(ownerId, purpose, bytes)`
   processes the image and writes the files, and returns `StoredImage {mediaId, ownerId,
   purpose, width, height}` **without** a database row; `registerMedia(stored, tx)` inserts the
   `media` row inside the caller's transaction (GB-016); `discardStoredImage(stored)` deletes the
   files again. `deleteMedia(mediaId, tx)` deletes the row inside the caller's transaction and
   removes the files after commit. This uses `afterCommit(tx, fn)` on the `TransactionRunner`,
   which GB-009 delivers (GB-009 FR-18). This refinement is confirmed by the architect
   (2026-12-11).
2. **A2** — `mediaId` is generated in the application (`crypto.randomUUID()`), so it is known
   before the row exists.
3. **A3** — Accepted input formats (detected from the bytes): JPEG, PNG, WebP. Anything else
   (GIF, SVG, HEIC, PDF, text, empty) is `UNSUPPORTED_FORMAT`. More than 40,000,000 pixels is
   `TOO_LARGE`. A truncated or corrupt image is `UNSUPPORTED_FORMAT`. For animated WebP only the
   first frame is used.
4. **A4** — Transparent areas are flattened onto white; the colour space is converted to sRGB;
   no ICC profile or any metadata is kept.
5. **A5** — `GET /v1/media/{mediaId}`: a missing `variant` means `full`; `variant` other than
   `full` or `thumb` → `400 VALIDATION_ERROR` (`variant` `INVALID_VALUE`); a `mediaId` that is
   not a UUID → `404 NOT_FOUND` (same as unknown).
6. **A6** — The orphan sweep (hourly, plain `setInterval`, injected clock, not started in
   `NODE_ENV=test`) only removes directories `<MEDIA_ROOT>/<ownerId>/<mediaId>` whose names are
   UUIDs, that have no `media` row **and** are older than 1 hour (so an upload in progress is
   never removed); it then removes owner directories that are empty. It ignores everything else.
7. **A7** — Files are written with mode `0600`, directories with `0700`.
8. **A8** (A6 and A1 confirmed by architect 2026-12-11) — `MEDIA_ROOT` defaults to `apps/api/.media/` outside production and is required
   (absolute path) when `NODE_ENV=production`.

## Requirements

### Data and config

- **FR-1** — Migration creates `media`: `id uuid` primary key (default `uuidv7()`, the app
  supplies the id, A2), `owner_user_id uuid not null → users(id) ON DELETE CASCADE`,
  `purpose text not null`, `width int not null`, `height int not null` (size of the `full`
  file), `created_at`; index `(owner_user_id)`; `CHECK (purpose IN ('profile_photo'))`;
  `CHECK (width > 0 AND height > 0)`. No file name, no original metadata, no path is stored.
- **FR-2** — `MEDIA_ROOT` (A8) in `src/config/environment.ts`, `.env.example` with comment,
  `.gitignore` (`apps/api/.media/`); local `compose.yaml` mounts a named volume for the `api`
  service and sets `MEDIA_ROOT`; `infra/docker-compose.prod.yml` gets the same volume entry.

### Processing

- **FR-3** — `ImageProcessor.process(bytes)` detects the format from the bytes only (never from a
  name or `Content-Type`), rejects per A3, sets `limitInputPixels` to 40,000,000, applies the EXIF
  orientation, and produces two JPEG buffers (quality 80, no metadata, A4): `full` with its longest
  edge at most 1080 px and `thumb` at most 320 px, aspect ratio kept (each edge rounded to the
  nearest pixel, at most 1 px deviation), never enlarged. It returns the two buffers and the size
  of `full`.
- **FR-4** — Output files carry no EXIF, GPS, camera, ICC, XMP or comment data.

### Storage

- **FR-5** — `MediaStorage` port: `write(ownerId, mediaId, {full, thumb})`, `read(ownerId,
  mediaId, variant)` → stream and byte length or `null`, `removeMedia(ownerId, mediaId)`,
  `removeOwner(ownerId)`. `DiskMediaStorage` stores `<MEDIA_ROOT>/<ownerUserId>/<mediaId>/full.jpg`
  and `thumb.jpg` (A7). Ids are checked to be UUIDs before they form a path (no path traversal).
  A failed write removes any partial files.
- **FR-6** — `MediaService` exports: `storeImage`, `registerMedia`, `discardStoredImage`,
  `deleteMedia(mediaId, tx)` (A1), `deleteFilesOfUser(userId)` (removes the owner directory; a
  missing directory is not an error) and `openForViewer(mediaId, variant, viewerId)` →
  `{stream, byteLength}` or throws `NOT_FOUND`.

### Delivery

- **FR-7** — `GET /v1/media/{mediaId}?variant=full|thumb` (bearer): runs
  `MediaAccessPolicy.canView(media, viewerId)`. In M1 it is true only when the viewer owns the
  media; otherwise (and for an unknown id, or when the file is missing) `404 NOT_FOUND` with the
  same body. Success: `200`, `Content-Type: image/jpeg`, `Content-Length`,
  `Cache-Control: private, max-age=86400, immutable`. The policy is one function so M2 replaces
  only its body.
- **FR-8** — No route serves `MEDIA_ROOT` statically; no response contains a file path or a
  public URL.
- **FR-9** — The sweep of A6 runs from a scheduler that is registered outside `NODE_ENV=test`,
  does not keep the process alive and is cleared on module destroy; it logs the event
  `media_orphans_removed` with a count only.
- **FR-10** — Logging: no bytes, file names, paths or display names; media ids and user ids only
  in events `media_file_missing` (a row exists but a file does not) and error events.
- **FR-11** — `sharp` is added to `apps/api/package.json` (approved); no other new dependency.

## Acceptance criteria

### Migration

- **AC-1** — Given the migration, When raw inserts use purpose `"post_photo"`, width `0`, height
  `-1`, or an unknown `owner_user_id`, Then the database rejects them; a valid row is accepted;
  deleting the owner deletes its `media` rows; the index on `owner_user_id` exists.

### Processing (unit, fixture images generated in the test)

- **AC-2** — (story AC-13) Given a JPEG with GPS, camera make and orientation EXIF, When
  processed, Then neither output contains an EXIF segment (no `Exif` byte marker in the bytes),
  `sharp(output).metadata()` reports no `exif`, `icc`, `xmp`, and no orientation, and the
  test's GPS coordinates string does not occur in the bytes.
- **AC-3** — Given a 4000×3000 JPEG, Then `full` is 1080×810 (±1 px) and `thumb` 320×240 (±1 px);
  given a 3000×4000 image, `full` 810×1080 and `thumb` 240×320; given a 500×300 image, `full` is
  500×300 (not enlarged) and `thumb` is 320×192 (±1 px); given a 1080×1080 image, both are
  square; given a 10×10 image, both are 10×10.
- **AC-4** — Given a 200×100 JPEG stored with EXIF orientation 6, Then the output is 100×200 and
  carries no orientation tag.
- **AC-5** — Given a PNG with an alpha channel, a WebP and a CMYK JPEG, Then each is accepted, the
  outputs are JPEG (`sharp(output).metadata().format === "jpeg"`) in sRGB, and transparent pixels
  are white.
- **AC-6** — (story AC-14) Given: a text file sent as `image/jpeg`, an empty buffer, a GIF, an SVG,
  a PDF, a truncated JPEG (first half of a valid file), a JPEG whose bytes were corrupted in the
  middle beyond decoding, Then each is rejected with `UNSUPPORTED_FORMAT`; a PNG with the file name
  `x.txt` and the type `text/plain` is accepted (detection by bytes).
- **AC-7** — Given a PNG of 8,000×6,000 px (48 MP, solid colour), Then it is rejected with
  `TOO_LARGE` without decoding it fully (peak memory below 300 MB, measured by `process.
  memoryUsage()` delta, pass bound 500 MB for CI stability); a 6,000×6,000 px image (36 MP) is
  accepted.
- **AC-8** — Given the same input twice, Then the two `full` buffers are valid JPEGs of equal size
  (no random content other than encoder determinism).

### Storage and service (integration, temp `MEDIA_ROOT`, real PostgreSQL)

- **AC-9** — Given `storeImage` for user U, Then `<root>/<U>/<mediaId>/full.jpg` and `thumb.jpg`
  exist, with file mode `0600` and directories `0700` (POSIX), the returned `width` and `height`
  equal the `full` image, and no `media` row exists yet; after `registerMedia` in a transaction the
  row exists with the purpose and size; a rolled-back transaction leaves no row and
  `discardStoredImage` removes the files.
- **AC-10** — Given a `MediaStorage` whose `write` of `thumb.jpg` throws, Then no partial files
  remain and `storeImage` rejects with an internal error (response `500 INTERNAL_ERROR` without
  detail when it reaches HTTP).
- **AC-11** — Given a registered media, When `deleteMedia(mediaId, tx)` runs in a transaction and
  commits, Then the row is gone and the files are gone after the commit; when the transaction rolls
  back, the row and the files remain.
- **AC-12** — (story AC-26 file part) Given two media of user U and one of user V, When
  `deleteFilesOfUser(U)` runs, Then `<root>/<U>` no longer exists, V's files remain, and calling it
  again for U does not throw; a `userId` that is not a UUID (`../x`) throws before touching the
  disk.
- **AC-13** — Given ids such as `../../etc`, `a/b`, an empty string and a 300-character string
  passed to `read`, `removeMedia`, `removeOwner`, Then each is rejected before any file system
  access (test spies on `fs`).

### Delivery (integration, supertest)

- **AC-14** — (story AC-15) Given user U's media, When U requests `GET /v1/media/<id>?variant=full`
  and `thumb`, Then `200`, `Content-Type: image/jpeg`, `Cache-Control: private, max-age=86400,
  immutable`, `Content-Length` equal to the body length, and the body bytes equal the stored
  file; without `variant` the body equals `full`.
- **AC-15** — (story AC-15) Given user V's token, a request without token, and an unknown id,
  Then V → `404 NOT_FOUND`, no token → `401 UNAUTHENTICATED`, unknown → `404 NOT_FOUND`; the V and
  unknown bodies are equal apart from `instance` and `correlationId`; a non-UUID id → `404`.
- **AC-16** — Given `variant=huge` or `variant=` , Then `400 VALIDATION_ERROR` with `variant`
  `INVALID_VALUE`.
- **AC-17** — Given a row whose files were deleted by hand, Then `404 NOT_FOUND` for the owner and
  one log line `media_file_missing` with the media id; the response and logs contain no path.
- **AC-18** — Given `GET /v1/media-files/…`, `GET /media/…`, `GET /.media/…` and `GET /v1/media`,
  Then each answers `404` or `401`; no route serves `MEDIA_ROOT` (route list contains exactly one
  media route); responses never contain the strings of `MEDIA_ROOT` or `full.jpg`.
- **AC-19** — Given `MediaAccessPolicy`, Then it is a single exported function with one
  unit test per rule (owner → true; other → false) and no other file decides visibility.
- **AC-20** — Given the GB-006 route-enumeration test, Then the media route is protected.

### Sweep and config

- **AC-21** — (A6) Given directories: one with a row, one without a row and 2 h old, one without a
  row and 10 minutes old, one with a non-UUID name, and an empty owner directory, When the sweep
  runs with the injected clock, Then only the 2-h directory (and then-empty owner directories) is
  removed, the log has `media_orphans_removed` with `count: 1`, and nothing else is touched.
- **AC-22** — Given the scheduler outside the test environment, Then one interval of one hour is
  registered, it does not keep the process alive and it is cleared on destroy; in
  `NODE_ENV=test` none is registered.
- **AC-23** — Given environment validation, Then `NODE_ENV=production` without `MEDIA_ROOT` or with
  a relative path fails with `InvalidEnvironmentError` naming `MEDIA_ROOT`; in development the
  default is used.
- **AC-24** — Given the repository files, When read by a test, Then `.gitignore` contains
  `apps/api/.media/`, `compose.yaml` and `infra/docker-compose.prod.yml` define a media volume and
  `.env.example` documents `MEDIA_ROOT`.
- **AC-25** — Given `import("sharp")` in the validation container and a one-pixel image encode,
  Then it works (the test fails fast with a message naming `sharp` when the native binary does not
  load).
- **AC-26** — Given all logs of the tests above, Then no line contains image bytes, a file name,
  a path or a display name; `npm run lint -w @gymbro/api` and all tests exit 0; only `sharp` is
  new in `package.json`; no module other than `media` reads the `media` table or `MEDIA_ROOT`.

## Edge cases

| Case | Expected |
|---|---|
| Image with 0 bytes, text, wrong format | `UNSUPPORTED_FORMAT` (AC-6) |
| Decompression bomb | `TOO_LARGE` by pixel cap (AC-7) |
| HEIC from an iPhone gallery | `UNSUPPORTED_FORMAT`; the app converts to JPEG first (GB-024) |
| Portrait / landscape / square | Aspect ratio kept (AC-3) |
| Disk full or unwritable | Internal error, no partial files (AC-10) |
| Process dies between file write and commit | Files remain without a row; sweep removes them after 1 h (AC-21) |
| Process dies after commit before file deletion | Same sweep rule |
| Upload in progress while the sweep runs | Directory is younger than 1 h; kept (AC-21) |
| Another user guesses an id | `404`, indistinguishable from unknown (AC-15) |
| Account deleted | Rows by cascade; files by `deleteFilesOfUser` (AC-1, AC-12) |
| Concurrent uploads of one user | Separate ids and directories |
| Clock / DST | Not relevant (UTC, durations only) |

## Quality requirements

- **Security:** type by content, pixel cap, always re-encode, original never stored or served
  (AC-2, AC-6, AC-7); no path traversal (AC-13); owner-only policy with deny by default
  (AC-14, AC-15, AC-19); no public URL or static serving (AC-18); restrictive file modes (AC-9);
  helmet headers stay (`X-Content-Type-Options`).
- **Privacy (GDPR):** photos of persons are personal data: no EXIF/GPS (AC-2), deleted with the
  account (AC-1, AC-12), never logged (AC-26), never delivered outside the policy.
- **Performance:** processing a 12 MP JPEG takes less than 1.5 s on the validation container
  (measured once, pass bound 5 s for CI stability); delivery of a `full` file p95 below 100 ms.
- **Reliability:** no half-written media (AC-10), cleanup of orphans (AC-21), rollback-safe
  (AC-9, AC-11).
- **Accessibility:** not applicable (no UI); alternative texts are the screens' job (GB-024).
- **Compatibility:** Node 26 and the `node:26` glibc image (AC-25).

## Out of scope

- The upload endpoint, `profiles` table, display name (GB-016); post photos and their purpose
  (M4); visibility rule beyond owner (M2).
- S3 or other storage adapters, CDN, signed URLs, HEIC/AVIF/GIF support, face or content
  detection, watermarks, thumbnails of other sizes, removal of a single photo through an endpoint.
- Disk-space monitoring (architecture §9).

## Test expectations

- Unit (fixtures generated with `sharp` in the test, no binary fixtures in the repo larger than
  a few KB): AC-2 to AC-8, AC-13, AC-19.
- Integration (temp `MEDIA_ROOT`, real PostgreSQL, supertest): AC-1, AC-9 to AC-12, AC-14 to
  AC-18, AC-20 to AC-23.
- File and command checks: AC-24 to AC-26. Each test name contains its AC id.
- Integration tests that call `GET /v1/media/{mediaId}` use the GB-009 helper
  `createVerifiedUserWithSession` (real user and session, needed for the foreign key and the
  session check).

## Changelog

- 2026-12-11: aligned with architect decisions (`depends_on` [GB-009]; A1: `afterCommit` comes from GB-009; A1 and A6 confirmed).
