---
ticket_id: GB-038
feature: app-store-release
type: feature
area: backend
touched_services: [api]
depends_on: [GB-027, GB-029, GB-030, GB-031, GB-034, GB-036, GB-037]
status: approved
---

# GB-038 — App Review demo: `ops:review-demo seed/refresh` with hidden gym; review note draft (`review-notes.md`)

> Sources: `design.md` §12, §3.3 (operator path), §10 ("Review demo reaches real users"); ADR
> `decisions/2026-12-28-app-review-demo-hidden-gym.md`; story AC-54, AC-55, AC-56; Kübra's decision
> 2026-12-28: demo photos are supplied by Kübra outside the repository. Existing dev tooling for
> reference: `apps/api/src/database/seed/demo-*.ts` (refuses production; not reused as is).

## Context

Apple's reviewer needs an account that shows a complete app: a finished profile in a gym with other
people, requests, a chat and community posts. There is one production server, so the demo lives in
production inside a gym with `status = 'hidden'` that nobody can search or join. Real users and demo
users never meet. The operator creates and refreshes the data with a CLI over SSH.

## Scope

- CLI `apps/api/src/database/ops/review-demo.ts` (npm script `ops:review-demo`) with `seed` and `refresh`; service `ReviewDemoService`; fixtures for the demo content (texts, sports, levels, goals) in code, photos from outside the repository.
- Wrapper support in `infra/scripts/ops.sh` for `review-demo` (secret and photo handling, FR-12 to FR-14).
- Review note draft `docs/features/app-store-release/review-notes.md` (English) with an internal runbook section.

## Out of scope

- The dev-only demo seed (`db:seed:demo`) and its refusal in production stay unchanged.
- Photos themselves, App Store Connect entries, entering credentials or the note (Kübra).
- Any endpoint, flag or hidden feature in the app for reviewers; special-casing the demo gym in feature code beyond `status = 'hidden'`.
- Removing demo data (the accounts stay for later reviews).

## Assumptions

- **A1** The demo accounts and the gym follow the naming below. Photo file names are free (design §19 B4a): Kübra supplies 3 to 6 images; the seed distributes them.
- **A2** `seed` is a top-up: it creates what is missing and never deletes real users' data. After the reviewer deleted their account (Apple may test it), running `seed` again rebuilds the reviewer and all links.
- **A3** `refresh` re-dates each demo user's most recent post to today (no new image processing), so it works without the photo directory.
- **A4** Demo users get random passwords (at least 32 characters) that are generated per run, hashed and never shown; only the reviewer account has the password from `REVIEW_DEMO_PASSWORD`.
- **A5** The reviewer and the demo users have locale `en` and the current terms version, so the reviewer sees no re-accept screen and English emails.

## Requirements

### Seed (`review-demo seed --reviewer-email <addr> --demo-domain <domain> --photos <dir>`)

- **FR-1** Inputs: `--reviewer-email` (valid address), `--demo-domain` (valid host name; demo emails are `review-demo-1@<domain>` to `review-demo-3@<domain>`), `--photos` (directory), and the password in the environment variable `REVIEW_DEMO_PASSWORD`. Missing or invalid input, a missing or blank password, or a password that fails the normal password rules → exit 1 before any database or file change, with a message naming the input (never the value).
- **FR-2** Photos: the images are the files at the top level of the `--photos` directory with the extension `jpg`, `jpeg`, `png` or `webp` (case-insensitive); sub-directories, dot files (including macOS `._*` files) and other extensions are ignored. There must be **3 to 6** images; fewer than 3 or more than 6 → exit 1 with a message that states the count found. The images are sorted by file name (byte order) and assigned to the slots in the order `demo-1`, `demo-2`, `demo-3` (profile photos), `reviewer` (profile photo), `post-1`, `post-2` (training posts); with fewer than 6 images the list wraps around (image *i* of *n* serves slot *k* when *i* = *k* mod *n*, counting from 0). Photos go through the normal photo pipeline (same size and format rules as app uploads); a rejected file → exit 1 naming the file.
- **FR-3** The gym: `GymBro Review`, `country_code = 'DE'`, `status = 'hidden'`, `source = 'curated'`, `is_wellpass = false`, `city` NULL, no OSM ids, no creator; created if missing (found by name and status `hidden`), never duplicated.
- **FR-4** The reviewer account: a verified account with the given email, the password of the environment variable, `locale = 'en'`, the current terms version, a member of the demo gym, finished onboarding (level assessments for at least 2 sports, profile with display name and photo `reviewer`, training goals). An existing account with that email gets the current password and the missing parts; a deleted one is created again.
- **FR-5** Three demo users (`demo-1` to `demo-3`), verified, `locale = 'en'`, members of the demo gym, each with a complete profile: display name, photo of the same name, at least 2 level assessments, at least 1 training goal, strength text, seeking focus and text. All created through the normal services, so they obey the same rules as app data.
- **FR-6** Links: demo user 1 has sent a training request (like) to the reviewer, still open; demo user 2 and the reviewer are training partners (match) with exactly 2 messages in the chat (both from demo user 2, the second after the first), unread for the reviewer; demo user 3 is a visible, undecided candidate for the reviewer. If a link already exists it is not duplicated.
- **FR-7** Posts: demo users 1 and 2 each have a training post for today (photos `post-1`, `post-2`, a short caption) in the gym's time zone (GB-031).
- **FR-8** `seed` also removes blocks and personal hides between the reviewer and the three demo users (so a reviewer's earlier test of block or report does not leave the demo empty). It does not touch reports.
- **FR-9** The command is idempotent: a second run changes no existing row except the reviewer's password hash and the removal in FR-8, and creates nothing a second time.
- **FR-10** Output: a short summary of counts (users, links, posts) and the name of the gym. It never prints the password, any email, any hash or any file content; the API logger gets no email, password or name.
- **FR-11** The seed refuses to run when the database already has a gym named `GymBro Review` with a status other than `hidden`.

### Refresh (`review-demo refresh`)

- **FR-12** For each demo user (1 to 3 that have at least one post) without a post for today in the gym's time zone, the most recent post is re-dated to today (`post_day` and `created_at`); users who already posted today are skipped; a demo user without any post is skipped with a notice. If no demo user exists → exit 1 `Run review-demo seed first.` Exit 0 otherwise, with the count of re-dated posts.

### Wrapper

- **FR-13** `ops.sh review-demo seed …` sends password and photos through **one stdin stream** into `ssh netcup docker exec -i gymbro-api-1 sh -c '…'` (design §19 B4): first line the password (written with the shell builtin `printf '%s\n' "$REVIEW_DEMO_PASSWORD"`, so it is in no process argument), then a `tar` archive of the image files of FR-2 (created with `COPYFILE_DISABLE=1`). The remote shell reads the first line into `REVIEW_DEMO_PASSWORD` (exported for the CLI only), creates a temporary directory with `mktemp -d`, removes it on exit with a `trap` (also on error), extracts the archive into it and runs the CLI with `--photos` pointing to that directory. The password appears in no command line (local or remote), file, log or output; no temporary file is written on the Mac.
- **FR-14** `ops.sh review-demo refresh` needs neither password nor photos.

### Reachability (story AC-55)

- **FR-15** The demo gym is never listed, searchable (`POST /v1/gym-searches`), or joinable (`PUT /v1/me/gym-membership` → `UNKNOWN_GYM`, GB-029); no `Gym` response ever shows `hidden` (GB-027 FR-14b). Members of other gyms and Wellpass users never see demo users, posts or photos (existing visibility scope).

### Review note

- **FR-16** `docs/features/app-store-release/review-notes.md` is an English draft, at most 4,000 characters in the part meant for App Store Connect, containing: what GymBro is (training-partner app for members of one gym, not a dating app, 18+ only); how to log in (credentials are entered in the demo account fields, none in the text); where to find the deck, requests, chat and community (posting a photo unlocks today's community feed); how users report and block (menu "..." on people, posts and chats; message long press), that every report reaches the operator by email and is decided within 24 hours, and that content can be hidden at once; how to delete the account (Profile, Settings, delete account) and that the data is removed; terms, privacy and support links; that the gym data comes from OpenStreetMap; that the live API is the production server and demo content is refreshed daily while the build is in review; the available countries (Germany, Thailand).
- **FR-17** A second section "Internal runbook (do not paste into App Store Connect)" lists: the seed command with placeholders, the photo rule (3 to 6 images, any names, assigned in file-name order, FR-2), the daily `refresh` while "In Review", how to rebuild after the reviewer deleted the account (run `seed` again), how to rotate the password (run `seed` with a new `REVIEW_DEMO_PASSWORD`), where the credentials live (App Store Connect only), and that demo accounts stay in production.

## Acceptance criteria

### Seed

- **AC-1** (story AC-54, FR-1) Given missing `--photos`, an invalid email, `--demo-domain "a b"`, a missing password, a blank password and a 3-character password, When `seed` runs, Then each exits 1 with a message naming the input; the database and file system are unchanged.
- **AC-2** (story AC-54, FR-2) Given a photo directory with 2 images, one with 7 images, and one with 3 valid images plus a text file named `x.jpg`, Then each exits 1 (message with count 2; count 7; the rejected file name `x.jpg`); nothing is created. Given a directory with 3 images plus a `._a.jpg` file, a sub-directory and `notes.txt`, Then the extra entries are ignored and the run succeeds.
- **AC-2a** (FR-2) Given 4 images `a.jpg`, `b.jpg`, `c.jpg`, `d.jpg` (distinct bytes), When `seed` runs, Then demo-1, demo-2, demo-3, reviewer get `a`, `b`, `c`, `d`, and post-1, post-2 reuse `a`, `b`; given 3 images, then slots 4 to 6 reuse `a`, `b`, `c`; given 6 images, each slot gets its own image in file-name order.
- **AC-3** (story AC-54, FR-3 to FR-5) Given an empty production-like database and a directory with the 6 images, When `seed` runs with `NODE_ENV=production`, Then one gym `GymBro Review` with `status = 'hidden'`, `country_code = 'DE'`; 4 verified users; the reviewer can sign in through the existing sign-in endpoint with the password; `GET /v1/me` of the reviewer answers `nextOnboardingStep: null` and `termsAcceptanceRequired: false`; each of the four has a profile with a photo and at least 2 level assessments and 1 goal.
- **AC-4** (story AC-54, FR-6) Given AC-3, Then the reviewer's deck contains exactly demo users 1 and 3 (a complete card each with photo, sports, levels, goals and texts); the reviewer's requests (received) contain demo user 1; the reviewer's match list contains one match with demo user 2 and `unreadCount` 2, and the chat has exactly 2 messages, both from demo user 2, ordered; demo user 3 has no decision towards or from the reviewer.
- **AC-5** (story AC-54, FR-7) Given AC-3 and the reviewer posts a photo today, Then the reviewer's community feed contains the posts of demo users 1 and 2 with photo and caption, and their photos can be loaded by the reviewer.
- **AC-6** (FR-9) Given the seed ran twice, Then the counts of gyms, users, profiles, assessments, goals, matches, messages, decisions and posts are identical after the second run; only the reviewer's password hash may differ.
- **AC-7** (A2, FR-4) Given the reviewer deleted the account through `POST /v1/me/deletion`, When `seed` runs again with the same email, Then a new reviewer account exists with the complete state of AC-3 to AC-5, and the demo users and gym were not duplicated.
- **AC-8** (FR-4) Given an existing reviewer account with an old password, When `seed` runs with a new `REVIEW_DEMO_PASSWORD`, Then sign-in works with the new and fails with the old password.
- **AC-9** (FR-8) Given the reviewer blocked demo user 3 and reported demo user 2 (personal hide), When `seed` runs, Then the blocks and personal hides between the reviewer and the demo users are gone, the reports stay, and demo users 2 and 3 are visible to the reviewer again (the chat with demo user 2 may have been deleted by a block and is rebuilt per FR-6).
- **AC-10** (FR-10, privacy) Given the output and the log of `seed` and `refresh`, Then neither contains the password, the reviewer email, a demo email, a hash or image bytes.
- **AC-11** (FR-11) Given a gym named `GymBro Review` with status `active`, Then `seed` exits 1 and changes nothing.
- **AC-12** (A4) Given the demo users, Then none of them can sign in with the reviewer password or with an empty password, and their password hashes differ from each other.

### Refresh

- **AC-13** (FR-12, story AC-54) Given the seed ran yesterday (posts with yesterday's day), When `refresh` runs today, Then demo users 1 and 2 each have exactly one post with today's `post_day` (in `Europe/Berlin`) and a `created_at` of now; the post count per user is unchanged; the image is unchanged; the reviewer (after posting) sees both in the feed.
- **AC-14** (FR-12) Given `refresh` ran already today, Then it re-dates 0 posts and exits 0; given no demo users exist, Then exit 1 `Run review-demo seed first.`; given a demo user without a post, Then a notice and the others are re-dated.
- **AC-15** (FR-12, story AC-51) Given the clock at 2027-03-01T23:30:00Z (00:30 on 2 March in Berlin), Then the re-dated posts have `post_day` 2027-03-02.

### Reachability and real users

- **AC-16** (story AC-55, FR-15) Given the seeded database, Then `POST /v1/gym-searches` for "GymBro Review", "review" and "demo" by a real user returns no demo gym; `PUT /v1/me/gym-membership` with the demo gym id answers `400 UNKNOWN_GYM`; and no gym response of any endpoint contains `hidden`.
- **AC-17** (story AC-55) Given real users in another German gym and a Wellpass user, all with complete profiles and posts today, Then none of their deck, requests, matches, feed, profile or media responses contains a demo user, a demo post or a demo photo; and the reviewer's deck, feed and requests contain no real user.
- **AC-18** (story AC-55) Given the seeded demo, Then `ops gyms export-csv` (GB-030) does not contain the demo gym and `ops gyms pending` does not list it.
- **AC-19** (story AC-56, reports) Given the reviewer reports demo user 2's message, Then the report is created like any other (GB-036) and the moderation mail is sent (GB-037); the reviewer can block demo user 3 and delete the account (GB-034).

### Wrapper

- **AC-20** (FR-13) Given a stub `ssh` that records its arguments and stdin, a directory with 4 images, a `._a.jpg` file and `notes.txt`, When `REVIEW_DEMO_PASSWORD=sekret4711 ops.sh review-demo seed --reviewer-email r@example.org --demo-domain example.org --photos <dir>` runs, Then the string `sekret4711` appears in no recorded argument (local or remote command), in no file written by the script, and not in its stdout or stderr; it appears exactly once in the recorded stdin, as the first line; the rest of stdin is a tar archive that contains exactly the 4 image files (no `._*` file, no `notes.txt`); the remote command text contains `read -r`, `mktemp -d` and a `trap` that removes the directory; and the script leaves no temporary file or directory on the machine (also when the stub `ssh` fails).
- **AC-21** (FR-14) Given `ops.sh review-demo refresh`, Then the stub receives the `refresh` command and no password and no file transfer.
- **AC-22** (FR-1) Given the wrapper without `REVIEW_DEMO_PASSWORD` for `seed`, Then it exits 2 with a message and the stub was not called.

### Review note

- **AC-23** (story AC-56, FR-16) Given `review-notes.md`, Then the App Store Connect part is English, at most 4,000 characters, mentions each item of FR-16 (a checklist test reads the file for the keywords: "training", "18", "report", "block", "24 hours", "delete", "OpenStreetMap", "refreshed") and contains no password, no email address and no demo credentials (contact data is referenced by the support page URL placeholder).
- **AC-24** (FR-17) Given `review-notes.md`, Then the internal section names the commands `ops.sh review-demo seed` and `refresh`, the photo rule (3 to 6 images, any names, assigned in file-name order), the daily refresh rule and the rebuild after deletion.

### Quality

- **AC-25** (quality) Given `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, Then all exit 0; the dev seed still refuses production (existing test unchanged).

## Edge cases

| Case | Expected |
|---|---|
| Reviewer account exists but unverified or half onboarded | `seed` completes it (AC-8 style) |
| Photo larger than the upload limit | Rejected like an app upload (AC-2) |
| Seed runs while a real user signs up | No shared state; no lock needed beyond unique emails |
| `refresh` on a Sunday or any day | Same; no weekday logic |
| Apple re-reviews for a new build | Run `refresh`; credentials unchanged |
| Server clock in another zone | The post day follows the gym's country (GB-031), not the server zone |
| Demo gym name collides with a real gym | Real gyms are never `hidden`; FR-11 guards the reverse case |

## Quality requirements

- **Security:** no endpoint added; the CLI is reachable only by SSH (ADR); the reviewer password never printed, logged, put on a command line or committed (AC-10, AC-20); demo users cannot be signed in to (AC-12).
- **Privacy:** demo data contains no real person: photos supplied by Kübra with rights held by her (not committed, checked in review by the file list); demo emails use her domain.
- **Reliability:** idempotent, re-runnable after deletion (AC-6, AC-7); `refresh` takes under 5 s.
- **Performance:** `seed` on the validation database completes in under 60 s.

## Test notes

- Unit: fixtures completeness, argument validation and photo assignment (AC-1, AC-2, AC-2a).
- Integration (supertest, real PostgreSQL, injected clock, temp `MEDIA_ROOT`, generated test images): AC-3 to AC-19; AC-3 sets `NODE_ENV=production` for the CLI entry.
- Wrapper tests with stub `ssh`: AC-20 to AC-22.
- Doc check: AC-23, AC-24. Command check: AC-25.
