---
ticket_id: GB-037
feature: app-store-release
type: feature
area: backend
touched_services: [api]
depends_on: [GB-036, GB-034, GB-030]
status: approved
---

# GB-037 — Moderation: report mail to Kübra, `ops:reports` (list, show, photo, decide), decisions, retention job; architecture.md update

> Sources: `design.md` §3.3 (flow, decision table, operator path), §4.4 (retention), §8 (mail), §10;
> ADRs `docs/shared/decisions/2026-12-28-moderation-email-and-ops-scripts.md` and
> `decisions/2026-12-28-report-storage-hiding-retention.md`; Kübra's decisions 2026-12-28: evidence
> kept 30 days, reports 12 months after the decision; story AC-15, AC-16, AC-17, AC-26. Reuses
> `AccountDeletionService` (GB-034) and `infra/scripts/ops.sh` (GB-030).

## Context

Kübra moderates alone and decides every report within 24 hours. She gets one English email per new
report without any message text, comment or photo, then works on the server over SSH with
`infra/scripts/ops.sh reports …`. Decisions close all open reports of the subject. Evidence and
reports are deleted after fixed periods by a job inside the API.

## Scope

- `ModerationService` (list, show, photo, decide) in the `reports` module; CLI `apps/api/src/database/ops/reports.ts` (+ args parser, npm script `ops:reports`).
- Report notification mail to `MODERATION_EMAIL`, attached to the hook of GB-036.
- `ReportRetentionJob` (start-up and every 24 hours) with a directly testable `purge(now)`.
- New variable `MODERATION_EMAIL` (`environment.ts`, `apps/api/.env.example`, `infra/.env.example`, `infra/docker-compose.prod.yml`).
- `ops.sh reports photo` handling in the wrapper (temp file, viewer, cleanup).
- `docs/architecture.md` §2, §4, §6, §8 updated (moderation by mail and operator scripts instead of admin screens; 2 reporters; retention; no German-only rule where GB-032 changed it).

## Out of scope

- Report creation, hiding and evidence capture (GB-036); gym commands (GB-030); review-demo (GB-038).
- A web dashboard, signed links, digest mails, SMS or push for the moderator.
- Banning by email hash; appeals; messages to the reported person or the reporter.
- The privacy text about retention (GB-040).

## Assumptions

- **A1** Outside production `MODERATION_EMAIL` is optional and defaults to `moderation@gymbros.local` (the file outbox shows it); in production the API refuses to start without a valid address.
- **A2** "Subject group" of a decision: all open reports against the same person (types `user` and `chat`, matched by the reported person; reports whose person is already deleted by their own subject id), or the same post, or the same message.
- **A3** `show` and `photo` print to stdout only; they never use the API logger.
- **A4** `photo` supports types `post` (the post photo, `full` variant), `user` and `chat` (the reported person's profile photo, `full`); for `message` it exits 1 with `This report type has no photo.` Images are JPEG.
- **A5** Decisions are irreversible, so every `decide` action (also `dismiss`) is a dry run without `--confirm` (ADR).
- **A6** If the reported account is already deleted, `delete-user` records the decision without deleting anything.

## Requirements

### Mail (story AC-15)

- **FR-1** After the commit of a new report (`201`, not a replay) one plain-text email in English is sent to `MODERATION_EMAIL` through the existing mailer, in the background (the response does not wait for it). Subject `GymBro report {shortId}: {type}, {reason}` with `shortId` = first 8 characters of the report id. Body exactly as `design.md` §8 "New report": the lines `A new report needs a decision within 24 hours.`, `Report:`, `Received:` (UTC ISO 8601), `Decide by:` (Received + 24 h, UTC), `Type:`, `Reason:`, `Comment: yes|no (text only in the operator tool)`, `Evidence: {n} messages (only in the operator tool)`, `Different reporters on this subject: {count}`, `Hidden for everyone: yes|no` (an `auto_hides` row exists after the report), and `Open it: infra/scripts/ops.sh reports show {reportId}`.
- **FR-2** The mail contains no display name, email address, user id, comment text, message text, caption, gym name or photo. A failed send writes the event `mail_send_failed template=report_notice` (no recipient, no content) and does not change the report or the response.
- **FR-3** `MODERATION_EMAIL` is validated as an email address at start-up (A1).

### Operator CLI `reports` (story AC-16, AC-17)

- **FR-4** `reports list`: open reports, oldest first, one line each with: full report id, age in whole hours, type, reason, number of distinct reporters on the subject (as in GB-036 A2), `auto-hidden yes|no`, `comment yes|no`, evidence count. No open report → `No open reports.`; exit 0.
- **FR-5** `reports show <id>`: prints for the report (open or closed, as long as not deleted): id, type, reason, created time, status, decision and decision time if any, the comment text (or `-`), the evidence messages (position, role, time, text; or `purged` after the 30-day purge), subject facts (reported person's display name, post caption, gym name, gym country, or `deleted` where gone), and the other open reports on the same subject (id, reason, created time). It prints no reporter name, email or id.
- **FR-6** `reports photo <id>`: per A4 writes the image bytes to stdout and the content type to stderr; for a deleted subject or missing photo exit 1 with `No photo available.`
- **FR-7** `reports decide <id> <action> [--confirm]` with the actions of the table below. Without `--confirm` it prints what would happen (action, number of reports that would close, whether an auto-hide would be lifted, which content or account would be removed) and changes nothing; exit 0.

| Action | Allowed for | Effect with `--confirm` |
|---|---|---|
| `dismiss` | all types | decision `dismissed`; the subject's `auto_hides` row is removed; personal hides stay |
| `remove-content` | `post`, `message` | the post (database row and photo files) or the message is deleted; decision `content_removed`; the subject's `auto_hides` row is removed |
| `remove-photo` | `user`, `chat` | the reported person's profile photo is removed (profile keeps its other data, `photo` becomes `null`; media row and files deleted); decision `photo_removed`; the person's `auto_hides` row is removed |
| `delete-user` | all types | the reported person (post author, message sender, chat partner, target user) is deleted through `AccountDeletionService`; decision `user_deleted` (A6) |

- **FR-8** Every action closes **all open reports of the subject group** (A2) in the same step: `status = closed`, the same `decision`, `decided_at` = now (injected clock), `updated_at`. The decision and the change of content, photo or account are applied together: if the removal fails nothing is recorded; the files are removed after the database commit (a failed file removal is printed as a warning and the decision stays).
- **FR-9** Deleting the person's data does not delete the report rows or evidence: they stay with `reported_user_id` NULL until retention applies; `report_messages` are untouched by `decide`.
- **FR-10** Preconditions → exit 1 with a message and no change: unknown report id, id not a UUID (`Invalid report id.`), report already closed (`Report <id> is already closed.`), action not allowed for the type (message lists the allowed actions), unknown action, unknown flag.
- **FR-11** Exit code 0 on success and dry run, 1 on every failure; usage text on missing arguments. The CLI never writes evidence, comments, captions or names through the API logger (A3).
- **FR-12** `infra/scripts/ops.sh reports photo <id>`: runs the CLI over the wrapper without a pseudo-terminal, writes stdout into a temporary file with mode 600 and the suffix `.jpg` in a fresh temporary directory, opens it in the default viewer and waits until the viewer closes, then deletes the file and directory. The cleanup also runs on error, Ctrl-C and termination (`trap`). If the CLI exits non-zero, no viewer opens and the file is deleted. `reports show` and `list` write nothing to files.

### Retention (story AC-26)

- **FR-13** `ReportRetentionJob` runs `purge(now)` once at API start-up and every 24 hours afterwards (`setInterval(...).unref()`), with `now` from the injected clock. A failed run is logged (event only) and retried at the next interval; it never stops the API.
- **FR-14** `purge(now)`: (a) for closed reports with `decided_at + 30 days <= now` and `evidence_purged_at IS NULL`: delete their `report_messages`, set `comment = NULL`, set `evidence_purged_at = now`; (b) delete reports with `decided_at + 12 months <= now` (their evidence goes with them); (c) delete `auto_hides` rows that have no open report on their subject; (d) never touch open reports or their evidence, also when an account of either side is deleted. It is idempotent and logs only counts.
- **FR-15** Account deletion (GB-034, GB-035) leaves the reports of a deleted reporter with `reporter_id` NULL and their evidence unchanged until the periods above; reports against a deleted person stay open until decided.
- **FR-16** No new package. The only new environment variable is `MODERATION_EMAIL`.

## Acceptance criteria

### Mail

- **AC-1** (story AC-15, FR-1) Given a new report of type `chat`, reason `harassment` with a comment and 10 evidence messages, and an auto-hide count of 1, When the report is created at 2027-01-10T09:00:00Z, Then exactly one mail goes to `MODERATION_EMAIL` with subject `GymBro report <8 chars>: chat, harassment` and a body equal to the template: Received `2027-01-10T09:00:00Z`, Decide by `2027-01-11T09:00:00Z`, `Comment: yes (text only in the operator tool)`, `Evidence: 10 messages (only in the operator tool)`, `Different reporters on this subject: 1`, `Hidden for everyone: no`, and the command line with the full report id.
- **AC-2** (story AC-15, FR-1) Given the second distinct reporter of the same person, Then the mail says `Different reporters on this subject: 2` and `Hidden for everyone: yes`; given a report without comment and of type `post`, Then `Comment: no` and `Evidence: 0 messages`.
- **AC-3** (story AC-15, privacy, FR-2) Given reports with comment "geheimkommentar4711", message text "geheimtext4711", a post caption "caption4711", display names and a gym name, Then no mail (subject, body, headers, recipient list) contains any of these strings, an email address of a user, or a user id; no attachment exists.
- **AC-4** (FR-1) Given a replay of the same request (`200`), Then no second mail; given the mailer throws, Then the response of the report is still `201`, the report exists, and one log event `mail_send_failed template=report_notice` exists without recipient or content.
- **AC-5** (FR-3, A1) Given `NODE_ENV=production` and `MODERATION_EMAIL` missing or `not-an-email`, Then the API configuration validation fails at start-up with a message naming the variable; with a valid address it starts; outside production a missing value uses the default.
- **AC-6** (FR-16) Given the repository, Then `MODERATION_EMAIL` appears in `environment.ts`, `apps/api/.env.example`, `infra/.env.example` and `infra/docker-compose.prod.yml`, and no other new variable was added.

### Operator CLI

- **AC-7** (story AC-16, FR-4) Given open reports aged 30 hours (type `chat`, reason `sexual`, 2 distinct reporters, auto-hidden, with comment, 10 evidence) and 2 hours (type `post`, 1 reporter, not hidden, no comment), and a closed report, When `list` runs, Then the output has two lines, the 30-hour report first, with the stated values (`30`, `chat`, `sexual`, `2`, `yes`, `yes`, `10`), and no name, email, text or user id; given no open report, `No open reports.`
- **AC-8** (story AC-16, FR-5) Given the chat report of AC-7, When `show <id>` runs, Then the output contains the comment text, the 10 evidence messages with role, time and text in position order, the reported person's display name, and the other open reports on that person (ids, reasons), and does not contain any reporter name, email or id.
- **AC-9** (FR-5, A3) Given a logger spy while `show` runs, Then no log line and no file contains evidence, comment or names; given a closed report older than 30 days after the purge, `show` prints `purged` for the evidence and `-` for the comment.
- **AC-10** (FR-6, A4) Given a `post` report, When `photo <id>` runs, Then stdout is the byte-identical `full` JPEG of the post photo and stderr names the content type; given a `user` or `chat` report, Then the reported person's profile photo; given a `message` report, Then exit 1 `This report type has no photo.`; given the post already deleted, Then exit 1 `No photo available.`
- **AC-11** (story AC-16, FR-7) Given an open `post` report, When `decide <id> dismiss` runs without `--confirm`, Then the output states the action, the number of reports to close and whether an auto-hide would be lifted, exit 0, and the database is unchanged.
- **AC-12** (story AC-16, AC-17, FR-8) Given an auto-hidden person B with 2 open reports (types `user` and `chat`, two reporters) and a personal hide of A, When `decide <id> dismiss --confirm` runs for one of them, Then both reports are `closed` with decision `dismissed`, the same `decided_at`; B's `auto_hides` row is gone and B is visible again to a third user D; A's personal hide is still in place (B hidden for A).
- **AC-13** (story AC-16, FR-7) Given an open `post` report on an auto-hidden post with photo files, When `remove-content --confirm` runs, Then the post row, its media row and its files are gone, the post is in no feed, the decision is `content_removed`, all open reports on that post are closed, the `auto_hides` row is gone, other posts of the author are unchanged.
- **AC-14** (FR-7) Given an open `message` report, When `remove-content --confirm` runs, Then the message is deleted, the rest of the chat is unchanged, the decision is `content_removed`; the evidence rows of the report still exist.
- **AC-15** (FR-7) Given an open `user` report on B with a profile photo, When `remove-photo --confirm` runs, Then B's profile has `photo: null`, the media row and files are gone, B's other profile data, posts and chats are unchanged, B's `auto_hides` row is gone, decision `photo_removed`, all open reports against B closed; the same for a `chat` report (A2).
- **AC-16** (story AC-16, FR-7, FR-9) Given open reports against B by A (`user`) and C (`chat`), When `delete-user --confirm` runs for one of them, Then B's account and data are gone exactly as by `AccountDeletionService` (GB-034 AC-1 counts), both reports are `closed` with decision `user_deleted`, `reported_user_id` is NULL, and their evidence rows still exist; for a `post` report the post's author is deleted, for a `message` report the sender.
- **AC-17** (A6) Given the reported account was already deleted by the user, When `delete-user --confirm` runs, Then the decision `user_deleted` is recorded without error, exit 0; given `remove-photo` or `remove-content` for gone content, exit 1 with a precondition message and no change.
- **AC-18** (FR-10) Given `decide` for an unknown id, `abc`, a closed report, `remove-content` on a `user` report, `remove-photo` on a `post` report, an unknown action `ban` and an unknown flag, Then each exits 1 with the stated messages and nothing changes.
- **AC-19** (story AC-17, FR-8) Given a failure injected during the decision (database error), Then nothing is closed, no content or account is removed, exit 1; given the file removal fails after commit, Then the decision stays and a warning is printed.
- **AC-20** (FR-8) Given two `decide` runs at the same time for the same report, Then one succeeds and the other exits 1 `already closed`; no partial state.
- **AC-21** (story AC-17) Given every action above, Then each affected report has `decision` and `decided_at` set and `status = closed` (CHECK of the table holds); there is no code path, endpoint or screen for decisions other than the CLI.

### Wrapper

- **AC-22** (FR-12) Given a stub `ssh` that outputs bytes and exit code 0, and a stub viewer command, When `ops.sh reports photo <id>` runs, Then the viewer received a file under a fresh directory, mode 600, suffix `.jpg`, with the stub's bytes; after the viewer exits, the file and its directory no longer exist; the same when the viewer is killed (SIGINT) and when the stub `ssh` exits 1 (no viewer started, nothing left on disk).
- **AC-23** (FR-12) Given `ops.sh reports show <id>` with a stub `ssh`, Then no file is created in the temp directory and stdout equals the stub's output.

### Retention

- **AC-24** (story AC-26, FR-14) Given a report closed at 2027-01-10T09:00:00Z with a comment and 10 evidence rows, When `purge` runs with `now` 2027-02-09T08:59:59Z, Then nothing changes; at 2027-02-09T09:00:00Z the evidence rows are deleted, `comment` is NULL, `evidence_purged_at` = now and the report row (ids, type, reason, decision, times) remains; a second run changes nothing.
- **AC-25** (story AC-26, FR-14) Given the same report, When `purge` runs at 2028-01-10T09:00:00Z, Then the report row is deleted; at 2028-01-10T08:59:59Z it was not.
- **AC-26** (FR-14) Given an open report older than 12 months with evidence, and one whose reporter and reported accounts were both deleted, Then `purge` deletes nothing of them.
- **AC-27** (FR-14) Given an `auto_hides` row with open reports on its subject and one without open reports, Then `purge` deletes only the second.
- **AC-28** (story AC-26, FR-15) Given reporter A deleted their account (via the API), Then A's report stays with `reporter_id` NULL, evidence unchanged and `show` prints it; given reported B deleted their account, Then the open report stays open with `reported_user_id` NULL and `delete-user`, `dismiss` still work (A6); A's `personal_hides` and `blocks` are gone.
- **AC-29** (FR-13) Given the job class, Then it runs `purge` once at start-up (spy), schedules a 24-hour interval that is `unref`ed (the test process exits), a throwing `purge` is caught and logged as an event, and the next run still happens.
- **AC-30** (privacy, FR-14) Given a logger spy during `purge`, Then log lines contain counts only.

### Docs and quality

- **AC-31** (docs) Given `docs/architecture.md`, Then its sections on modules, moderation, security and operations describe moderation by email and operator scripts, 2 reporters, retention (30 days / 12 months), `MODERATION_EMAIL`, and no longer mention admin screens or a 3-reporter threshold.
- **AC-32** (quality) Given `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api`, Then all exit 0.

## Edge cases

| Case | Expected |
|---|---|
| Mail not delivered or Brevo quota (300/day) used up | Report is stored; `list` is the source of truth (design §10); the failure is logged without content |
| Kübra misses 24 h | Auto-hide limits harm; `list` shows the age in hours |
| Report on a post that its author deleted | `show` prints `deleted` facts; `photo` exit 1; `dismiss` works |
| Two reports on one subject, one decision | Both closed (AC-12) |
| New report on a subject after a decision | New open report; for a dismissed person a new 2-reporter auto-hide can happen again |
| Evidence text with emoji, Thai script or very long lines | Printed unchanged (terminal only) |
| SSH down, container restarting | `ssh` exit code passes through; run again |
| API restarted often | `purge` at each start is idempotent |
| Clock moved backwards | `purge` deletes only what is due; no error |

## Quality requirements

- **Security:** no HTTP surface for moderation; access only by SSH (ADR); `--confirm` for every change (AC-11); wrapper passes arguments safely (GB-030 AC-17 still holds); temporary photo file mode 600 and removed (AC-22).
- **Privacy (GDPR):** the mail carries no content (AC-3); evidence and comments leave the database only on the operator's terminal (AC-9); retention 30 days / 12 months after the decision (AC-24, AC-25); reporter anonymised on deletion (AC-28); backups keep purged data up to 7 more days (stated in the privacy page, GB-040).
- **Reliability:** decisions are atomic (AC-19); purge is idempotent and cannot stop the API (AC-29).
- **Performance:** `list` with 500 open reports in under 2 s; `purge` over 50,000 reports in under 10 s on the validation database.

## Test notes

- Unit: mail text builder (AC-1, AC-2), argument parser (AC-18), purge boundaries (AC-24, AC-25).
- Integration (real PostgreSQL, injected clock, mailer spy, logger spy, temp `MEDIA_ROOT`, fault injection): AC-1 to AC-21, AC-24 to AC-30.
- Wrapper tests with stub `ssh` and stub viewer in a child process: AC-22, AC-23.
- Command check: AC-31, AC-32.
