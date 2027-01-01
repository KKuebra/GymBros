status: draft (2026-12-28), waiting for Kübra's batch approval (design, ticket cut, specs)

# Design: Public App Store release (Germany and Thailand)

> Refinement (Gate 3). Written by the software-architect on 2026-12-28. Builds on
> [story.md](story.md) (US-1 to US-14, AC-1 to AC-59), [discovery.md](discovery.md) (approved,
> Decisions 1-9 and B-J, "Positioning"), [gym-search-options.md](gym-search-options.md) (Kübra chose
> option B), [preview/notes.md](preview/notes.md) (approved 2026-12-28; UX questions 6 and 7 keep
> their recommendations). Accessibility is not a requirement (project override 2026-12-14). Legal
> and licence statements are not legal advice.

ADRs written with this design:
- [shared: moderation through email and operator scripts](../../shared/decisions/2026-12-28-moderation-email-and-ops-scripts.md)
- [shared: country on the gym, time zone derived, Wellpass Germany only](../../shared/decisions/2026-12-28-gym-country-and-time-zone.md)
- [shared: app language from the device, stored user locale](../../shared/decisions/2026-12-28-app-language-and-user-locale.md)
- [feature: OSM gym catalog, one-off extract loaded by the gym seed](decisions/2026-12-28-osm-gym-catalog-import.md)
- [feature: report storage, hiding and retention](decisions/2026-12-28-report-storage-hiding-retention.md)
- [feature: App Review demo in production via a hidden gym](decisions/2026-12-28-app-review-demo-hidden-gym.md)

## 1. Overview

The release adds four things to the prototype on `feat/prototype`, plus content work:

1. **Safety (Apple 1.2):** report (person, post, message, chat), personal and automatic hiding,
   blocking with a blocked list, one-person moderation by email + operator scripts, in-app account
   deletion (5.1.1(v)), versioned terms with one-time re-accept.
2. **Gym catalog:** a one-off OpenStreetMap extract for DE and TH loaded into `gyms`, a search
   endpoint (POST, text never logged), user-created gyms that only the creator sees until Kübra
   approves them, OSM attribution and ODbL export.
3. **Two countries, two languages:** gyms get a country; the time zone of a post follows the
   country; Wellpass stays Germany only by a database rule; the app follows the device language
   (DE or EN), verification mails follow a stored user locale.
4. **Review readiness:** wording without dating vocabulary, empty deck with invite, a demo account in
   a hidden review gym in production, public DE/EN website (landing, terms, privacy, support).

Shape of the change: **no new service, no new container, no paid service, one new app library
(`expo-localization`, approved 2026-12-28)**. The API gets one low-level module (`safety`) and two
feature modules (`reports`, `blocks`); everything else extends existing modules.

## 2. Starting point (code, `feat/prototype`, checked 2026-12-28)

| Area | Today | File |
|---|---|---|
| Gyms | `Gym {id, name, locationLabel, isWellpass}`, unique `(name, location_label)`, no default id, 9 Fitness First clubs from `gyms.production.ts`, `GET /v1/gyms` returns all (`LIMIT 500`) | `apps/api/src/database/schema.prisma`, `apps/api/src/modules/gym-list/`, `apps/api/src/database/seed/gyms.production.ts`, `seed-gyms.ts` |
| Gym picker | `ChoiceGroup` over the whole list, does not scale | `apps/mobile/src/features/gym-membership/screens/GymChoiceScreen.tsx` |
| Visibility | One service decides who sees whom (D39); used by deck, likes, received likes, feed, post images, media | `apps/api/src/modules/visibility/visibility.service.ts`, `gym-membership/domain/visibility-scope.ts` |
| Matches/chat | Match list and messages do **not** ask visibility; `MatchService` depends only on `profile` | `apps/api/src/modules/match-chat/` |
| Time zone | `Europe/Berlin` fixed in the 18+ check, the post day and the app's post time | `account/domain/sign-up-rules.ts`, `training-posts/domain/post-day.ts`, `apps/mobile/src/features/training-posts/model/post-time.ts` |
| Mails | German only, name "GymBros", no user locale | `apps/api/src/modules/account/mail/templates.ts`, `MAIL_FROM` default in `config/environment.ts` and `infra/docker-compose.prod.yml` |
| Terms | `CURRENT_TERMS_VERSION = "2026-12-draft"`, exact match required at sign-up, checkbox without links | `packages/shared/src/contracts/common.ts`, `account/domain/sign-up-rules.ts` |
| Deletion | Only the operator script `ops:delete-user` (`UserDeleter`, Prisma directly, deletes matches, user, media folder) | `apps/api/src/database/ops/` |
| Rate limits | `@nestjs/throttler`, one per-IP throttler on public auth endpoints | `apps/api/src/common/rate-limit/` |
| Jobs | None in the API | – |
| App i18n | i18next fixed to `de`, one `de.json` (359 lines) | `apps/mobile/src/shared/i18n/` |
| App settings | None; sign-out sits on the profile | `apps/mobile/src/features/profile/screens/OwnProfileScreen.tsx` |
| Website | `index.html`, `datenschutz.html`, German, `noindex`, "Testgruppe" wording | `infra/site/` |
| Proxy | Shared Caddy, access log with full URI incl. query string, 7 days | `infra/proxy/site.caddy` |
| Server | netcup VPS, compose project `gymbro`, ops via `ssh netcup` as `kuebra` (no root) | `infra/README.md` |

Old approved specs GB-017 (deletion API) and GB-021 (settings screen) were never run (the prototype
replaced the clan path). **GB-034 and GB-044 below supersede them**; they should be marked
`superseded` (decided 2026-12-28; the requirements engineer marks the spec files, see "Decisions
(2026-12-28)").

## 3. Solution

### 3.1 Backend modules and dependency direction

```mermaid
flowchart BT
  safety["safety (new, low level)\nblocks, personal_hides, auto_hides, reports tables\nExclusionsService (read)"]
  gymm["gym-membership"] --> gyml["gym-list (+ search, create, admin)"]
  vis["visibility"] --> safety
  vis --> gymm
  mc["match-chat"] --> safety
  tp["training-posts"] --> vis
  tp --> safety
  tp --> gymm
  swipe --> vis
  blocks["blocks (new)"] --> safety
  blocks --> mc
  blocks --> swipe
  reports["reports (new)"] --> safety
  reports --> vis
  reports --> mc
  reports --> tp
  reports --> account
  account --> gymm
```

- **`safety`** (new, `apps/api/src/modules/safety/`): owns the tables `blocks`, `personal_hides`,
  `auto_hides`, `reports`, `report_messages`. Depends on nothing but `database`. Exports
  `ExclusionsService.forViewer(viewerId) → { userIds, postIds, messageIds }` (one query set per
  request, small result) and write primitives used by `blocks` and `reports`. This breaks the cycle
  "visibility needs hides ↔ reports need visibility".
- **`visibility`**: `listVisibleUserIds` subtracts `exclusions.userIds`. Every existing read path
  (deck, likes, received likes, feed authors, media, post images) inherits the rule without change.
- **`match-chat`**: the match list skips matches whose partner is in `exclusions.userIds`; match
  detail, messages, send and read marker answer `404` for such a match; messages in
  `exclusions.messageIds` come back as `{hidden: true, body: ""}`.
- **`training-posts`**: feed and post image exclude `exclusions.postIds` (own posts excepted);
  the post day uses the author's country time zone (§3.5).
- **`blocks`** (new): `PUT/DELETE/GET /v1/me/blocks`. Blocking deletes the pair's match (chat) and
  both swipe decisions in one transaction, through exported methods of `match-chat`
  (`endBetween(a, b)`) and `swipe` (`forgetDecisionsBetween(a, b)`). So after unblocking the two
  are "fresh" for each other (AC-19).
- **`reports`** (new): `POST /v1/reports`, `ModerationService` (decisions), `ReportRetentionJob`,
  the moderation mail. Authorises the subject through `visibility`, `match-chat` and
  `training-posts`; deletes users through `account`'s `AccountDeletionService`.
- **`account`**: `AccountDeletionService` (moved out of `database/ops/user-deleter.ts`, which
  becomes a thin CLI calling it), `POST /v1/me/deletion`, terms re-accept, locale, DE/EN mails.
- **`gym-list`**: search, create, admin (approve, reject, merge, Wellpass flag, CSV export), OSM
  seed loader.
- **`common/rate-limit`**: new decorator `@UserRateLimit(limit, windowSeconds)` = `@Throttle`
  override + a `ThrottlerGuard` subclass whose tracker is the authenticated user id (no new
  package; `@nestjs/throttler` is approved for custom trackers). Built once in the shared ticket
  GB-051 (used by GB-029, GB-034, GB-035, GB-036; §19).
- **Ops CLIs** in `apps/api/src/database/ops/` stay thin: parse args, boot a Nest application
  context, call one exported service method, print a summary. Same pattern as `ops:delete-user`.

### 3.2 Frontend (Expo app) per feature folder

| Folder | Change | Tickets |
|---|---|---|
| `shared/ui/` | New atoms/molecules/organisms from the preview (§7); `RoundButton` caption; `CheckboxField` with inline links; `TextField` multiline + counter | GB-041 |
| `shared/i18n/` | `en.json` complete; language from `expo-localization` (`de` if the first device language is German, else `en`); `formatDate`/`formatTime` helpers with the app language and an optional IANA zone | GB-043 |
| `shared/config/` | `EXPO_PUBLIC_SITE_URL`, `EXPO_PUBLIC_STORE_URL` (optional); `legalLinks(language)` → terms, privacy, support, OSM copyright | GB-043, GB-044 |
| `app/` (routes) | Tab `likes` keeps its route, label "Anfragen"/"Requests", icon `barbell`; new routes `settings`, `settings/blocked`, `settings/delete-account`, `report` (modal, params `type`, `id`, `name`, `userId` = the person behind the subject, for "also block"; §19 F2), `terms-update`, `onboarding/gym-create` and `edit/gym-create` | several |
| `features/account/` | `SettingsScreen`, `DeleteAccountScreen`, `TermsUpdateScreen` (+ declined state), sign-up checkbox with links, `locale` in the sign-up request, re-accept gate in `EntryGate` from `GET /v1/me` | GB-044, GB-045, GB-043 |
| `features/gym-membership/` | `GymSearchScreen` (replaces the list in `GymChoiceScreen`), `GymCreateScreen`, pending badge data, Wellpass hint "Nur in Deutschland", OSM attribution line | GB-046, GB-047 |
| `features/swipe/` | Wording, `⋯` on card and detail (menu from `blocks`/`reports`), `InviteEmptyState` for `NO_ONE_IN_SCOPE` / pending gym / `ALL_DECIDED` with share sheet (React Native `Share`) | GB-042, GB-048, GB-049, GB-050 |
| `features/match-chat/` | Wording, `⋯` menu (report chat, block, remove partner), long press on a partner message → report, hint line, placeholder bubble for `hidden` | GB-042, GB-049, GB-050 |
| `features/training-posts/` | `⋯` on `PostCard` (report post, block author), time shown in the response's `timeZone` | GB-043, GB-049, GB-050 |
| `features/blocks/` (new) | `useBlockPerson` (confirm dialog → `PUT`, invalidates deck, likes, matches, feed), `BlockedPeopleScreen` | GB-049 |
| `features/reports/` (new) | `ReportScreen` (reason, comment, submit, error, success with "also block"), `useSubmitReport` with a `clientReportId` kept across retries | GB-050 |
| `features/profile/` | "Einstellungen" row; sign-out moves to Settings; pending badge next to the gym line | GB-044, GB-047 |

Cross-feature use goes only through `features/<x>/index.ts` (`blocks` exports `useBlockPerson`,
`reports` exports `reportHref(subject)`). Server data stays in TanStack Query; after report and
block the app invalidates `deck`, `likes`, `likes-received`, `matches`, `feed` (the server is the
source of truth for hiding; no client-side hide list).

### 3.3 Reporting, hiding and moderation flow

```mermaid
sequenceDiagram
  participant A as App (reporter)
  participant R as reports
  participant S as safety
  participant M as Mailer
  participant K as Kübra (ssh + ops:reports)
  A->>R: POST /v1/reports {clientReportId, type, targetId, reason, comment?}
  R->>R: authorise subject (visible / own match / viewable post)
  R->>S: tx: insert report (+ evidence snapshot) + personal hide; count distinct reporters on subject; >= 2 → auto_hide
  R-->>A: 201 {reportId}
  R->>M: after commit: English mail to MODERATION_EMAIL (ids, type, reason, counts; no text, no photo)
  K->>R: ops:reports list / show <id> / photo <id>
  K->>R: ops:reports decide <id> dismiss|remove-content|remove-photo|delete-user --confirm
  R->>S: close all open reports of the subject, record decision, lift auto_hide
```

Rules:
- **Subjects.** `user` (target = userId), `post` (postId), `message` (messageId), `chat` (matchId).
  A `chat` report is a report **against the partner** with evidence; for auto-hide it counts on the
  person, like a `user` report.
- **Authorisation (404 when it fails, nothing leaks):** `user`: the reporter can see the person
  (`visibility.canSeeProfile`) or shares a match with them. `post`: `PostAccess.canView`. `message`:
  the message is in one of the reporter's matches and was sent by the partner (own message → `400
  CANNOT_REPORT_OWN`). `chat`: the reporter is a member of the match.
- **Personal hide (AC-10), at once, persistent:** `user` and `chat` → the person;
  `post` → the post; `message` → the message (placeholder line, rest of the chat stays). Stored in
  `personal_hides`, independent of report retention, deleted only with the reporter's account.
- **Auto-hide (AC-12):** when open reports on the same subject come from **2 distinct reporters**,
  one `auto_hides` row is written (person or post). Repeated reports by one user never count twice.
  Messages cannot reach 2 (only the chat partner can report them). An auto-hidden person is hidden
  from everyone but themselves (deck, requests, chats, feed, media); an auto-hidden post from
  everyone but its author.
- **Evidence (AC-13):** `chat` → the last 10 messages of the match (fewer if fewer exist, none for
  an empty chat); `message` → that message. Stored as a **snapshot** in `report_messages`
  (`author_role` reporter/reported, body, sent_at), so it survives deletion of the chat or of
  either account. Text never leaves the database except on Kübra's terminal via `ops:reports show`.
- **Idempotency (AC-14):** `UNIQUE (reporter_id, client_report_id)`; a replay with the same body
  returns `200` and the same `reportId`, with a different body `409 IDEMPOTENCY_CONFLICT`.
- **Anonymity (AC-11):** nothing reaches the reported person; no endpoint returns reports.
- **Decisions (AC-16, AC-17):** a decision closes **all open reports of the subject** at once.

| Action (`decide <id> …`) | Allowed for | Effect |
|---|---|---|
| `dismiss` | all | decision `dismissed`; `auto_hides` row removed (visibility restored); personal hides stay |
| `remove-content` | `post`, `message` | post deleted (photo file too) / message deleted; decision `content_removed` |
| `remove-photo` | `user`, `chat` | the person's profile photo removed (most likely abuse in a profile); hold lifted; decision `photo_removed` |
| `delete-user` | all | `AccountDeletionService.deleteUser(reportedUserId)`; decision `user_deleted` |

Without `--confirm` every `decide` is a dry run that prints what would happen (like
`ops:delete-user`).

**Operator path (ADR "moderation through email and operator scripts").** Kübra gets the mail, then
runs a Mac wrapper `infra/scripts/ops.sh` that executes the CLI in the API container over the
existing SSH alias:

| Command (on the Mac) | What it does |
|---|---|
| `infra/scripts/ops.sh reports list` | open reports, oldest first: id, age in hours, type, reason, distinct reporters on the subject, auto-hidden yes/no, comment yes/no, evidence count |
| `infra/scripts/ops.sh reports show <id>` | one report: the above, plus comment, evidence messages (role, time, text), subject facts (display name, post caption, gym), other open reports on the subject. **Terminal only, nothing written to a file or log** |
| `infra/scripts/ops.sh reports photo <id>` | streams the reported post photo or the reported person's profile photo (full variant) to a temp file on the Mac and opens it; the temp file is deleted when the viewer closes (wrapper `trap`) |
| `infra/scripts/ops.sh reports decide <id> <action> [--confirm]` | see table above |
| `infra/scripts/ops.sh gyms pending` / `approve <id>` / `reject <id> [--merge-into <gymId>]` / `wellpass <id> on|off` / `export-csv` | gym approval and ODbL export (§5.4) |
| `infra/scripts/ops.sh review-demo seed …` / `refresh` | App Review demo (§12) |

`docker exec` output is not part of the container log (only PID 1's stdout is), so evidence shown
by `show` does not end up in `docker logs`. The CLIs never call the API logger with content.

### 3.4 Account deletion (US-5)

`POST /v1/me/deletion {password}` → `AccountDeletionService.deleteUser(userId)` after the password
check (same `PasswordHasher` as sign-in). The service is the former `UserDeleter.delete` logic
(delete the user's matches, then the user, all owned rows by `ON DELETE CASCADE`, then the media
folder after commit) plus the new tables: `blocks`, `personal_hides` cascade; `reports.reporter_id`
and `reports.reported_user_id` become `NULL` (anonymised, AC-26); pending gyms created by the user
are deleted (§4.1). Refresh tokens cascade, so the session check (ADR 2026-12-11) ends access on the
next request. `ops:delete-user` keeps its CLI and calls the same service (one implementation).

Retry semantics (AC-25): after a successful deletion the session is gone, so a retry answers `401`.
The app treats `204` as "deleted"; on a network error it shows the "we do not know" message; a retry
that answers `401` clears the local session and shows the start screen with the neutral line "If
your account was deleted, you can sign up again" (no false claim).

### 3.5 Country, time zone, Wellpass (US-10, US-11)

ADR "country on the gym, time zone derived". Summary:
- `gyms.country_code` (`DE`/`TH`), **no** country column on memberships: a member's country is the
  gym's country, a Wellpass user's country is always `DE` (Decision H).
- `CHECK (NOT is_wellpass OR country_code = 'DE')` on `gyms`. With it the existing D39 scope
  already **is** "same country": Wellpass users (DE) see only Wellpass users and members of
  Wellpass gyms, and every Wellpass gym is German. A Thai gym is never a Wellpass gym, so its members
  see only their own gym (AC-49 is a test, not new visibility code).
- Time zone = constant per country in `packages/shared` (`DE → Europe/Berlin`, `TH → Asia/Bangkok`).
  `post_day` is computed in the **author's** time zone; "today" of the feed and of the day lock in
  the **viewer's** time zone (viewer and visible authors always share a country). Feed and own-posts
  responses carry `timeZone`; the app formats `createdAt` in it (AC-51).
- The 18+ check stays on `Europe/Berlin` (safe direction: Bangkok is ahead, a Thai user is never
  admitted early, at most 6 h late on the birthday).

### 3.6 Languages (US-7)

ADR "app language from the device, stored user locale". The app picks `de` when the first device
language is German, otherwise `en` (no setting, no Thai). The sign-up request sends `locale`; the API
stores it on `users.locale` and chooses the mail template. Existing users get `de` (old builds were
German only). The moderation mail is always English. Website pages exist per language; the app opens
the page of its language.

### 3.7 Terms (US-6)

`CURRENT_TERMS_VERSION` becomes `"2027-01"` (bump again whenever the text changes materially).
Sign-up requires the exact current version; **until GB-052** it also accepts the previous version
`"2026-12-draft"` (API-internal constant, not in `packages/shared`) so the TestFlight build in use
keeps signing up; such a user has `termsAcceptanceRequired = true` and the new build asks once (§19 B2). `GET /v1/me` returns
`termsAcceptanceRequired = users.terms_version <> CURRENT_TERMS_VERSION`; the app shows
`TermsUpdateScreen` before anything else and calls `PUT /v1/me/terms-acceptance`. The gate is in the
app only (decision §9): a server-side block would brick old TestFlight builds that have no re-accept
screen.

## 4. Data model

Personal data is marked **PD**. All timestamps `timestamptz`; ids `uuid` with `uuidv7()`.

### 4.1 Changed: `gyms`

| Column | Type | Rule |
|---|---|---|
| `id` | uuid PK | gets `DEFAULT uuidv7()` (today none) |
| `name` | text NOT NULL | `CHECK (char_length(name) BETWEEN 1 AND 120)`; shown as in the source |
| `city` | text NULL | **renamed** from `location_label`; `CHECK (city IS NULL OR char_length(city) <= 120)`; OSM rows may lack a city |
| `country_code` | text NOT NULL | `CHECK (country_code IN ('DE','TH'))`; backfill `'DE'` |
| `status` | text NOT NULL DEFAULT `'active'` | `CHECK (status IN ('active','pending','hidden'))`; `hidden` = App Review gym (§12) |
| `source` | text NOT NULL | `CHECK (source IN ('curated','osm','user'))`; backfill `'curated'` |
| `osm_type`, `osm_id` | text NULL, bigint NULL | `CHECK (osm_type IN ('node','way','relation'))`, `CHECK ((osm_type IS NULL) = (osm_id IS NULL))`, `UNIQUE (osm_type, osm_id)` (NULLs distinct) |
| `is_wellpass` | boolean | new `CHECK (NOT is_wellpass OR country_code = 'DE')` |
| `created_by_user_id` **PD** | uuid NULL | FK `users(id) ON DELETE CASCADE`; set only while `pending`, **cleared on approval** (data minimisation; cascade then only removes pending gyms of a deleted account) |
| | | `CHECK (source <> 'user' OR city IS NOT NULL)` |

Indexes and constraints:
- **drop** `gyms_name_location_label_key` (OSM has several gyms with the same name in one city).
- `gyms_pending_dedupe_key` unique partial: `(created_by_user_id, lower(name), lower(city), country_code) WHERE status = 'pending'` — idempotent create (AC-47).
- `gyms_created_by_user_id_idx (created_by_user_id) WHERE created_by_user_id IS NOT NULL` (FK index, partial because almost all rows are NULL).
- No search index: about 9-10k rows, `ILIKE` over name and city is a seq scan of a few ms (options
  paper §6). Revisit with `pg_trgm` only if measured slow.
- `gym_memberships.gym_id` FK changes from `ON DELETE RESTRICT` to `NO ACTION`, so a single
  `DELETE FROM users` can cascade both the membership and the user's pending gym (RESTRICT is
  checked immediately and would fail depending on cascade order). Rejecting a gym still deletes the
  membership first, explicitly.

### 4.2 Changed: `users`

| Column | Type | Rule |
|---|---|---|
| `locale` **PD** (low) | text NOT NULL DEFAULT `'de'` | `CHECK (locale IN ('de','en'))`; existing rows `de` |

`terms_version`, `terms_accepted_at` exist and are reused.

### 4.3 New: safety tables (module `safety`)

| Table | Key fields | Relations | Indexes / constraints | Notes |
|---|---|---|---|---|
| `blocks` **PD** | PK `(blocker_id, blocked_id)`, `created_at` | both FK `users ON DELETE CASCADE` | `CHECK (blocker_id <> blocked_id)`; index `(blocked_id)` | kept until unblock or deletion |
| `personal_hides` **PD** | PK `(viewer_id, subject_type, subject_id)`, `created_at` | `viewer_id` FK `users ON DELETE CASCADE`; `subject_id` no FK | `CHECK (subject_type IN ('user','post','message'))` | the reporter's own hide list; stale ids of deleted content are harmless |
| `auto_hides` | PK `id`, `subject_type`, `subject_id`, `created_at` | no FK | `UNIQUE (subject_type, subject_id)`; `CHECK (subject_type IN ('user','post'))` | written at 2 distinct reporters, deleted on decision; purge removes rows without open reports |
| `reports` **PD** | PK `id`; `client_report_id uuid NOT NULL`; `reporter_id` NULL; `type`; `subject_id uuid NOT NULL`; `reported_user_id` NULL; `reason`; `comment` NULL; `status`; `decision` NULL; `decided_at` NULL; `evidence_purged_at` NULL; `created_at`, `updated_at` | `reporter_id`, `reported_user_id` FK `users ON DELETE SET NULL` (anonymised); `subject_id` no FK (immutable reference to user/post/message/match) | `UNIQUE (reporter_id, client_report_id)`; `CHECK (type IN ('user','post','message','chat'))`; `CHECK (reason IN ('harassment','sexual','spam_fake','underage','other'))`; `CHECK (comment IS NULL OR char_length(comment) <= 300)`; `CHECK (status IN ('open','closed'))`; `CHECK ((status = 'open') = (decision IS NULL AND decided_at IS NULL))`; `CHECK (decision IN ('dismissed','content_removed','photo_removed','user_deleted'))`; partial index `(created_at) WHERE status = 'open'`; index `(type, subject_id)`; index `(reported_user_id)`; index `(reporter_id)` | `comment` is free text: treated like message text (never logged, mailed or returned) |
| `report_messages` **PD** | PK `(report_id, position)`; `author_role`; `body`; `sent_at` | `report_id` FK `reports ON DELETE CASCADE` | `CHECK (position BETWEEN 1 AND 10)`; `CHECK (author_role IN ('reporter','reported'))`; `CHECK (char_length(body) <= 1000)` | evidence snapshot; no user ids |

### 4.4 Retention (accepted by Kübra 2026-12-28; the privacy page states it; AC-26)

| Data | Kept | Then |
|---|---|---|
| Open report incl. evidence | until Kübra decides (target 24 h), also if either account is deleted | – |
| Evidence (`report_messages`) and `comment` | 30 days after the decision | deleted / set `NULL`, `evidence_purged_at` set |
| Rest of the report (ids, type, reason, decision, timestamps) | 12 months after the decision (to recognise repeat abuse and answer complaints) | row deleted |
| Reporter of a report after the reporter deletes the account | – | `reporter_id = NULL` at once (anonymised) |
| Reported person after deleting the account | – | `reported_user_id = NULL`; open reports stay for the decision |
| `personal_hides`, `blocks` | until undone or the account is deleted | cascade |
| `auto_hides` | until the decision | deleted |

The purge runs **in the API process** (`ReportRetentionJob`): once at start-up and then every 24 h
with `setInterval(...).unref()`; the purge method takes `now` from `Clock` and is tested directly.
No new scheduler library. Backups (7 daily dumps) keep purged data up to 7 more days; the privacy page
says so.

### 4.5 Migrations (Prisma, hand-written SQL for CHECKs and partial indexes)

| Migration | Ticket | Content | Safe on the running system? |
|---|---|---|---|
| `…_gym_catalog_country_status` | GB-027 | `gyms`: id default, rename `location_label → city`, add `country_code` (add with default `'DE'`, then drop default), `status`, `source` (`'curated'`), `osm_type`, `osm_id`, `created_by_user_id`; CHECKs; drop old unique; new indexes; membership FK to `NO ACTION` | Rename breaks the **old** API container for the seconds between `migrate` and the new `api` start (compose replaces it right after). Accepted: one server, no rolling deploy |
| `…_user_locale` | GB-032 | `users.locale` with default and CHECK | yes (constant default, no rewrite in PG ≥ 11) |
| `…_safety` | GB-035 | `blocks`, `personal_hides`, `auto_hides`, `reports`, `report_messages` | yes (new tables) |

Data migration: no backfill script beyond the defaults; the 9 Fitness First rows become
`country DE, source curated, status active`; OSM ids for them are set by the seed loader (§5.3).
Rollback: forward-only; a faulty migration is fixed by a new migration, restore from the nightly dump
if data is damaged.

## 5. Gym catalog from OpenStreetMap

ADR "OSM gym catalog, one-off extract loaded by the gym seed".

### 5.1 Extract (one-off, offline, developer machine)
- Script `apps/api/src/database/seed/osm/extract-osm-gyms.ts`, run as
  `npm run osm:extract -w @gymbro/api`; refuses `NODE_ENV=production`; uses Node's built-in `fetch`
  against the public Overpass API once (generic User-Agent, no personal data). Not part of runtime,
  not called by tests.
- Query per country (area `ISO3166-1=DE` / `TH`, admin level 2): `nwr[leisure=fitness_centre]`;
  plus `nwr[leisure=sports_centre][sport~"fitness|boxing|kickboxing|muay_thai|muaythai|martial_arts|mma"]`
  and `nwr[amenity=dojo]` (catches Muay Thai camps not tagged as fitness centres). `out center tags`.
- Keep an element only if it has `name` and no lifecycle prefix (`disused:`, `abandoned:`, `was:`).
  City: `addr:city`, else `addr:town`, else `addr:village`, else the enclosing admin area (DE
  municipality `admin_level=8`, TH province `admin_level=4`, its `name`), else `NULL`. Name exactly
  as `name` (no translation, Thai script allowed, AC-39 and UX question 7).
- Output: `apps/api/src/database/seed/osm/gyms.osm.json` (committed), compact rows
  `[osmType, osmId, name, city, countryCode]` plus a header `{source: "OpenStreetMap",
  licence: "ODbL-1.0", attribution: "© OpenStreetMap contributors", extractedAt, counts}`.
  Expected about 9,000-10,000 rows, about 1-1.5 MB (options paper: 7,861 DE + 594 TH fitness
  centres before the extra tags).
- The pure transform (Overpass element → row, filters, city fallback) is unit-tested with fixtures.
  If the clan container has no internet, the developer runs `osm:extract` once outside clan and
  commits the file (same pattern as GB-026's dependency update); the spec says so.

### 5.2 Storage
In `gyms` (§4.1), `source = 'osm'`, `status = 'active'`, `is_wellpass = false` (Wellpass is set by
Kübra per gym, `ops.sh gyms wellpass <id> on`, DE only by CHECK).

### 5.3 Load (every deploy, idempotent)
`db:seed:gyms` (already runs in the `migrate` one-shot) becomes:
1. **Curated rows** (today's 9 clubs, file `gyms.curated.ts`, replaces `gyms.production.ts` and its
   placeholder guard): upsert by `(name, city, source='curated')`; each entry carries the OSM
   `(type, id)` that the developer matched by hand (name + Munich + distance) or `null` when the club
   is not in OSM. The match list is part of GB-028 and reviewed in its PR.
2. **OSM rows:** batched `INSERT … ON CONFLICT (osm_type, osm_id) DO NOTHING` (500 rows per batch).
   Because the curated clubs carry their OSM ids, the import never duplicates them (AC-39), and Kübra's
   later corrections (Wellpass flag, status) are never overwritten.
3. No deletes: an OSM gym that disappears later stays (no re-import is planned).

Runtime: no call to OSM or Google (AC-39).

### 5.4 Attribution and ODbL (AC-40)
- App: "Studiodaten: © OpenStreetMap-Mitwirkende" / "Gym data: © OpenStreetMap contributors" under
  the gym search (every state) and in Settings, linked to `https://www.openstreetmap.org/copyright`.
- Website support page (both languages): source, ODbL 1.0 link, "the gym list is a derivative
  database of OpenStreetMap; we provide it under the ODbL on request", contact address.
- Export on request: `ops.sh gyms export-csv` → CSV of active gyms (`name, city, country_code,
  osm_type, osm_id, is_wellpass, source`), no user data (user tables are a separate collective
  database; `created_by_user_id` is never exported).
- Privacy page: OSM is a data source only, no data goes to OSM.
- Licence reading (ODbL 1.0 §4.3 notice for produced works, §4.4 share-alike for a publicly used
  derivative database): not legal advice; Kübra's legal check list keeps it.

### 5.5 Search and create
- `POST /v1/gym-searches` (§6): trim, 3-60 characters, split on whitespace (max 5 tokens), every
  token must match `name ILIKE %t%` or `city ILIKE %t%` (`%`, `_` and `\` escaped, bound parameters).
  Rows: `status = 'active'` or (`status = 'pending'` and created by the caller). Order: name starts
  with the first token first, then `name COLLATE "und-x-icu"`, then city; `LIMIT 20`.
- **Search text privacy (AC-41):** POST body (Caddy logs only the URI), the API never logs request
  bodies and the service never passes the query to the logger; an API test spies on the logger.
- `POST /v1/gyms` creates `status = 'pending'`, `source = 'user'`. Limit **3 pending gyms per user**
  (AC-46, `409 PENDING_GYM_LIMIT`), rate limit 5 per day per user. Same name, city and country while
  pending → the existing gym, `200` (AC-47).
- `PUT /v1/me/gym-membership` accepts an `active` gym or a `pending` gym of the caller; anything else
  (other users' pending gyms, `hidden`) → `400 UNKNOWN_GYM`.
- **Approve:** `status = 'active'`, `created_by_user_id = NULL` → searchable for everyone (AC-45).
- **Reject:** in one transaction, delete the creator's membership if it points at the gym, then the
  gym. With `--merge-into <gymId>` the membership is moved to that (active) gym instead (duplicate
  of an existing gym, the expected common case). Without a membership the app's `GET /v1/me` returns
  `nextOnboardingStep: "gym"` and the existing entry gate sends the user to the gym search (AC-45
  "moved to choose another gym"). No mail to the user (no new mail type, no address use).

## 6. API contract

Conventions unchanged ([prototype api.md](../../shared/prototype/api.md)): `/v1`, bearer auth,
camelCase, RFC 9457 problems with stable `code`, field errors `{field, code}`, `429 RATE_LIMITED`
with `Retry-After`. Types live in `packages/shared` (contract-first; the FE tickets mock against
them).

### 6.1 Shared constants and types (`packages/shared`)
```ts
export const SUPPORTED_COUNTRIES = ["DE", "TH"] as const;          // CountryCode
export const COUNTRY_TIME_ZONES = { DE: "Europe/Berlin", TH: "Asia/Bangkok" } as const;
export const SUPPORTED_LOCALES = ["de", "en"] as const;            // AppLocale
export const CURRENT_TERMS_VERSION = "2027-01";
export const GYM_SEARCH_QUERY_MIN = 3, GYM_SEARCH_QUERY_MAX = 60, GYM_SEARCH_LIMIT = 20;
export const GYM_NAME_MAX = 80, GYM_CITY_MAX = 80, MAX_PENDING_GYMS_PER_USER = 3;
export const REPORT_TYPES = ["user", "post", "message", "chat"] as const;
export const REPORT_REASONS = ["harassment", "sexual", "spam_fake", "underage", "other"] as const;
export const REPORT_COMMENT_MAX = 300;

export interface Gym {
  id: string; name: string; city: string | null; countryCode: CountryCode;
  isWellpass: boolean; status: "active" | "pending";   // DB `hidden` is sent as "active" (GB-027)
  /** @deprecated = city ?? ""; only for the TestFlight build in use; removed by GB-052. New app code reads `city`. */
  locationLabel: string;
}
```

### 6.2 Endpoints

| Method | Path | Request | Response | Errors | Ticket |
|---|---|---|---|---|---|
| POST | `/v1/gym-searches` | `{ query: string }` | `200 { items: Gym[] }` (max 20; `200` because nothing is created; POST only to keep the text out of URLs) | `400` `query` `TOO_SHORT`/`TOO_LONG`/`INVALID_CHARACTERS`; `401`; `429` (60/min/user) | GB-029 |
| POST | `/v1/gyms` | `{ name, city, countryCode }` | `201 { gym: Gym }` (`status: "pending"`); `200` same body for a duplicate pending gym of the caller | `400` `name`/`city` `REQUIRED`/`TOO_LONG`/`INVALID_CHARACTERS`, `countryCode` `REQUIRED`/`INVALID_VALUE`; `409 PENDING_GYM_LIMIT`; `429` (5/day/user) | GB-029 |
| GET | `/v1/gyms` | – | **deprecated, kept until GB-052**: `200 Gym[]` of `status = 'active' AND source = 'curated'` only (the 9 clubs the TestFlight build in use knows; never OSM, pending or hidden rows), order by name | `401` as today | GB-029 |
| GET | `/v1/me/gym-membership` | – | unchanged shape; `gym` has the new fields | `401` | GB-027 |
| PUT | `/v1/me/gym-membership` | unchanged | unchanged shape | as before; `gymId` `UNKNOWN_GYM` also for others' pending and hidden gyms | GB-029 |
| POST | `/v1/accounts` | + `locale?: "de" \| "en"` (absent = `de`) | unchanged `202` | + `locale` `INVALID_VALUE`; `acceptedTermsVersion` must be `"2027-01"` | GB-032, GB-033 |
| GET | `/v1/me` | – | `200 { userId, nextOnboardingStep, termsAcceptanceRequired: boolean }` | `401` | GB-033 |
| PUT | `/v1/me/terms-acceptance` | `{ version: string }` | `204` (records version + time; idempotent) | `400` `version` `TERMS_VERSION_OUTDATED`; `401` | GB-033 |
| POST | `/v1/me/deletion` | `{ password }` | `204`; account and data gone, session ends | `400 VALIDATION_ERROR` `password` `WRONG_PASSWORD`/`REQUIRED`; `401`; `429` (5 per 15 min/user) | GB-034 |
| PUT | `/v1/me/blocks/{userId}` | – | `204` (idempotent) | `400` `userId` `INVALID_FORMAT`/`CANNOT_BLOCK_SELF`; `404 NOT_FOUND` (no such user); `429` (30/h/user) | GB-035 |
| DELETE | `/v1/me/blocks/{userId}` | – | `204` (also when not blocked) | `400`; `401` | GB-035 |
| GET | `/v1/me/blocks?limit=50&cursor=` | `limit` 1-100 | `200 { items: [{ userId, displayName, blockedAt }], nextCursor }` newest first | `400`; `401` | GB-035 |
| POST | `/v1/reports` | `{ clientReportId: uuid, type: ReportType, targetId: uuid, reason: ReportReason, comment?: string }` (`targetId` = userId / postId / messageId / matchId by `type`; `comment` trimmed, ≤ 300, blank = none) | `201 { reportId }`; replay with the same body `200 { reportId }` | `400` `type`/`reason` `REQUIRED`/`INVALID_VALUE`, `comment` `TOO_LONG`, `targetId` `INVALID_FORMAT`/`CANNOT_REPORT_OWN`; `404 NOT_FOUND` (subject unknown or not accessible); `409 IDEMPOTENCY_CONFLICT`; `429` (20/h/user) | GB-036 |

Changed response shapes (additive):

| Type | Change | Why | Ticket |
|---|---|---|---|
| `MatchListItem.partner`, `MatchDetail.partner` | + `userId` | block/report from the chat | GB-035 |
| `FeedPost.author` | + `userId` | block/report from a post | GB-035 |
| `Message` | + `hidden: boolean`; `body: ""` when hidden | placeholder for a reported message (AC-10); the text is never sent | GB-036 |
| `MatchListItem.lastMessage` | + `hidden: boolean`; `bodyPreview: ""` when hidden | the match list must not leak a hidden message's text (§19 B5) | GB-036 |
| `FeedResponse`, `OwnPostsResponse` | + `timeZone: string` (IANA) | correct local time (AC-51) | GB-031 |

This replaces the prototype rule "the API never returns other users' ids except in deck cards" with:
**ids of people the viewer may currently see are returned where an action needs them (swipe,
block, report)**. They are random UUIDs and carry no data.

Moderation and gym approval have **no HTTP endpoint** (operator CLIs only).

## 7. UI structure (from the preview)

| Level | Component | New / reused | Location |
|---|---|---|---|
| atom | `Button` (primary, secondary, destructive, busy) | reused (check `destructive`, busy) | `shared/ui/atoms/Button` |
| atom | `RoundButton` with visible caption (P6) | extended | `shared/ui/atoms/RoundButton` |
| atom | `IconButton` (⋯, back, close; plain or glass) | new | `shared/ui/atoms/IconButton` |
| atom | `StatusPill` ("Wartet auf Freigabe", …) | new | `shared/ui/atoms/StatusPill` |
| molecule | `CheckboxField` with inline links | extended | `shared/ui/molecules/CheckboxField` |
| molecule | `TextField` multiline + counter | extended | `shared/ui/molecules/TextField` |
| molecule | `SearchField` (label, input, clear) | new | `shared/ui/molecules/SearchField` |
| molecule | `ListRow` (settings row, danger variant, external-link marker) | new | `shared/ui/molecules/ListRow` |
| molecule | `GymRow` (name, city · country, badge) | new | `features/gym-membership/components/` |
| molecule | `RequestRow` | new (wording ticket keeps the grid if unchanged) | `features/swipe/components/` |
| organism | `ActionSheet` (thin wrapper over `ActionSheetIOS`; `Alert` buttons on Android dev builds) | new | `shared/ui/organisms/ActionSheet` |
| organism | `ConfirmDialog` (wrapper over `Alert.alert` with a destructive button) | new (promote feature-local confirms) | `shared/ui/organisms/ConfirmDialog` |
| organism | `Toast` | new | `shared/ui/organisms/Toast` + `providers/ToastProvider` |
| organism | `StateView`, `ErrorView` | reused | `shared/ui/organisms/` |
| organism | `InviteEmptyState` (StateView variant with share action) | new | `features/swipe/components/` |
| organism | `ReportForm`, `ReportConfirmation` | new | `features/reports/components/` |
| organism | `DeckCard`, `PostCard`, `TabBar` | extended (⋯ button, label/icon) | features `swipe`, `training-posts`, `app/(tabs)/_layout.tsx` |
| template | `Screen` | reused | `shared/ui/templates/Screen` |
| screen | `SettingsScreen`, `DeleteAccountScreen`, `TermsUpdateScreen`, `BlockedPeopleScreen`, `ReportScreen`, `GymSearchScreen`, `GymCreateScreen` | new | features `account`, `blocks`, `reports`, `gym-membership` |

Native `ActionSheetIOS` and `Alert` instead of custom sheets/dialogs: fewer components, platform
behaviour for free, Android is out of scope (the wrappers keep a working fallback). The preview's
visual sheet is a mock of exactly that.

i18n: the preview keys are not final; each ticket adds keys to `de.json` **and** `en.json` under its
feature namespace (after GB-043 every FE ticket must keep both files complete; a unit test compares
the key sets).

## 8. Email templates

Plain text (as today). Placeholders in `{}`. The From name becomes **GymBro** (`MAIL_FROM` default in
`environment.ts` and `docker-compose.prod.yml`). Code mails keep their current rules (15 min).

**Verification code — DE** · Subject: `Dein GymBro-Bestätigungscode`
```
Hallo,

dein Bestätigungscode für GymBro lautet: {code}
Er ist 15 Minuten gültig.

Wenn du dich nicht registriert hast, kannst du diese E-Mail ignorieren.
```
**Verification code — EN** · Subject: `Your GymBro verification code`
```
Hi,

your GymBro verification code is: {code}
It is valid for 15 minutes.

If you did not sign up, you can ignore this email.
```
**Already registered — DE** · Subject: `Du hast schon ein GymBro-Konto`
```
Hallo,

für diese E-Mail-Adresse gibt es bereits ein GymBro-Konto.
Bitte melde dich mit deinem Passwort an.
```
**Already registered — EN** · Subject: `You already have a GymBro account`
```
Hi,

there is already a GymBro account for this email address.
Please sign in with your password.
```
Language rule: verification uses the locale of the sign-up request (stored on the new user);
"already registered" and "resend code" use the **stored** locale of the existing account (the
request's locale must not reveal or change anything about an existing account).

**New report — to Kübra, always English** · Subject: `GymBro report {shortId}: {type}, {reason}`
(`shortId` = first 8 characters of the id)
```
A new report needs a decision within 24 hours.

Report:        {reportId}
Received:      {createdAt, UTC, ISO 8601}
Decide by:     {createdAt + 24 h, UTC}
Type:          {user | post | message | chat}
Reason:        {harassment | sexual | spam_fake | underage | other}
Comment:       {yes | no} (text only in the operator tool)
Evidence:      {n} messages (only in the operator tool)
Different reporters on this subject: {count}
Hidden for everyone: {yes | no}

Open it: infra/scripts/ops.sh reports show {reportId}
```
No names, emails, message text, comment text or photos (AC-15, project rule). Mail is sent after
commit; a failed send is logged as an event without content and does not fail the report (the
report is in `ops.sh reports list` anyway). `MODERATION_EMAIL` is a new required variable in
production (`environment.ts`, `.env.example`, compose).

## 9. Decisions

| Decision | Rejected alternative | Reason |
|---|---|---|
| Moderation via email + SSH operator CLIs (ADR shared) | signed links in the mail to a small web view; admin screens in the app (architecture §4) | Kübra excluded an admin app/dashboard; links in mails are bearer secrets that land in mail archives and, as URLs, in the proxy log; a web view of evidence is a new attack surface. The CLI pattern exists (`ops:delete-user`), runs only for `kuebra` over SSH, adds no endpoint |
| Auto-hide at 2 distinct reporters, materialised in `auto_hides` | count on the fly from `reports` | a deleted reporter's report would stop counting (`reporter_id` NULL) and silently un-hide |
| Personal hides in their own table | derive from the reporter's reports | report retention (12 months) would make hidden people reappear |
| Evidence as snapshot rows in `report_messages` | references to `messages` | chats are deleted on unmatch, block and account deletion; the evidence must survive for Kübra |
| `subject_id` without FK on `reports` | one nullable FK per subject type | `ON DELETE SET NULL` would erase what was reported; CHECKs per type would then fail |
| Country only on gyms; Wellpass = DE by CHECK (ADR shared) | `gym_memberships.country_code` (options paper) | Decision H made the Wellpass country fixed, so a membership column would only duplicate data; the CHECK keeps "same country" true without new visibility code |
| Time zone from country constant | `time_zone` column; device time zone | both countries have one zone; the device zone breaks the shared "day" of a gym community |
| One-off Overpass extract committed as JSON, loaded by `db:seed:gyms` (ADR feature) | Geofabrik PBF + osmium (new tools); a migration with 10k INSERTs; live Nominatim | Overpass is enough for ~10k elements once; the seed step already runs every deploy and is idempotent; Nominatim forbids autocomplete |
| Search by `ILIKE` tokens | `pg_trgm` / `unaccent` extensions; full-text search | ~10k rows answer in milliseconds; extensions are new moving parts (risk: "munchen" does not find "München", §13) |
| `POST /v1/gym-searches` | `GET ?query=` + Caddy log filter | POST needs no change to the shared proxy; a log filter could be lost in a proxy change |
| Terms re-accept gate in the app only | server returns `403 TERMS_ACCEPTANCE_REQUIRED` everywhere | old TestFlight builds have no re-accept screen and would be locked out; the store build always shows the gate |
| Block deletes the match and both swipe decisions | keep decisions (D31 "never again") | AC-19 wants the pair to be able to appear again after unblocking |
| Retention job as `setInterval` in the API | `@nestjs/schedule`; purge in the backup container | no new package; the backup container has no app code; one API process |
| Review demo in a `hidden` gym in production (ADR feature) | separate review environment; demo users in a real gym | no budget for a second server; demo profiles in a real gym would mislead real users (AC-55) |
| `expo-localization` for the device language (ADR shared, approved 2026-12-28) | `Intl…resolvedOptions().locale` under Hermes | documented Expo API, returns the iOS preferred language for the app; the Intl variant is not documented for this purpose |
| Native `ActionSheetIOS`/`Alert` for menus and confirms | custom bottom sheet and dialog components | less code, platform behaviour |
| User ids of visible people in match and feed responses | resolve block/report targets by `matchId`/`postId` on the server | one block/report target type, simpler contract; the ids are random and only for people already visible |
| Rejecting a gym removes the creator's membership (or merges) | keep the creator in a rejected gym | a rejected gym must disappear; the existing onboarding gate already routes to the gym step |

## 10. Security and abuse

| Risk | Countermeasure |
|---|---|
| Two accounts hide an innocent person (auto-hide) | hide only until Kübra decides (target 24 h); per-user report limit 20/h; sign-up limits already exist; `ops.sh reports list` shows distinct reporters |
| Report flood fills Kübra's inbox / Brevo's 300 mails per day | per-user limit; the CLI list is the source of truth if mails fail; trigger: > 50 reports/day → mail per subject instead of per report |
| Evidence and comments leak | stored only in `report_messages` / `reports.comment`; never in logs, responses, mails; shown only by the CLI over SSH; purge after 30 days; tests assert no response contains evidence fields |
| Reporter identified by the reported person | no endpoint returns reports; the reported person sees no change except being hidden |
| IDOR on report/block targets | subject authorisation in `ReportsService` (§3.3); block needs only an existing user and has no data effect for the target; every endpoint gets "other user", "no token", "not visible" tests |
| Spam gyms | visible only to the creator until approval; 3 pending per user, 5 creates per day; name/city single line, length limits; Kübra approves |
| Search text in logs (AC-41) | POST body, no body logging, test spies on the logger; Caddy logs URIs only |
| Search abuse / SQL injection | bound parameters, escaped wildcards, 5 tokens max, 60 chars, 60 requests/min/user, max 20 rows |
| Account deletion by someone holding an unlocked phone | password required; 5 tries per 15 min |
| Ops scripts misuse | no HTTP surface; only the `kuebra` SSH user can `docker exec`; destructive actions need `--confirm` |
| Review demo reaches real users | hidden gym (not searchable, not joinable); demo users see only each other; demo password only in App Store Connect |
| Old TestFlight builds during development | `GET /v1/gyms` (curated only) and sign-up with `2026-12-draft` stay until GB-052; GB-052 runs after the store build is live, then the old build stops working (§19 B2) |
| Data in backups after purge/deletion | 7-day dump rotation; stated in the privacy page |

## 11. Privacy page and website changes (GB-039, GB-040)

Pages (static, `infra/site/`, served by the shared Caddy, `try_files {path}.html` already in place;
CSP unchanged, no external resources, **no `noindex`**):

| DE | EN | Content |
|---|---|---|
| `/` | `/en/` | landing: what GymBro is (training partners at your gym, DE and TH, 18+), App Store link placeholder, links to the other pages, language switch |
| `/nutzungsbedingungen` | `/en/terms` | terms with community rules, zero tolerance for objectionable content and abusive users, report/block, review within 24 h, 18+, no suggestive photos, account deletion, version `2027-01` (AC-28) |
| `/datenschutz` | `/en/privacy` | privacy policy (below) |
| `/hilfe` | `/en/support` | support and contact (real contact data as already public), how to report/block/delete, OSM source + ODbL + "export on request" (AC-40, AC-59) |

Privacy page changes (AC-58), both languages, team draft for Kübra's review:
- Remove every "Testgruppe", "TestFlight", "private test app" mention and `noindex` (AC-57).
- Data list matches the schema: email, password hash, age confirmation timestamp (**no birth
  date** stored — remove "Geburtsdatum"), terms version and time, app language (`locale`, for
  emails), gym membership or Wellpass, gyms a user created (creator link only until approval),
  profile, photos, level answers, goals, swipe decisions, matches and messages, training posts,
  blocks, hidden items, reports.
- Reports: who reported whom, reason, optional comment, for chat reports the last 10 messages and
  for message reports the message (visible only to the operator), the decision; retention per §4.4;
  reports of deleted accounts stay anonymised; reports against a deleted account stay until decided.
- Moderation mail contains no content; the operator works on the server.
- OSM is a data source, not a recipient; the gym search text is neither stored nor logged.
- Recipients: hosting netcup (DE), mail Brevo (FR), Apple (App Store distribution). Expo only for
  builds (no push in this release).
- Backups: 7 days.
- Thai users: a short PDPA paragraph drafted for Kübra's legal check (open item on her list).
- Store privacy labels must match (Kübra's B-16 checklist).

## 12. App Review demo (US-13)

ADR "App Review demo in production via a hidden gym".
- `ops.sh review-demo seed --reviewer-email <addr> --demo-domain <domain> --photos <dir>`
  (production allowed; the CLI reads the password from `REVIEW_DEMO_PASSWORD` in its own
  environment, never printed; transport of password and photos see §19 B4):
  creates or updates the gym "GymBro Review" (`status hidden`, `country DE`, `source curated`), the
  verified reviewer account (finished onboarding, profile, goals) and 3 complete demo profiles in that
  gym with **training photos** from `<dir>` (Kübra supplies 3-4 of her own photos in a local directory on
the machine that runs `ops.sh`; the wrapper copies them to the server for the exec call; never
committed, never in the repo; the seed distributes them over the demo profiles and posts),
  sports, levels, goals, profile texts. Seeds one open training request to the reviewer, one existing
  training partnership with 2 messages, and today's posts for 2 demo users.
- `ops.sh review-demo refresh`: re-posts today's demo posts (the feed shows only today). Kübra runs it
  on the submission day and on each day the build is "In Review".
- The reviewer sees only the demo gym; real users never see it (not searchable, not joinable,
  `UNKNOWN_GYM` on PUT). Demo emails use Kübra's domain; demo accounts stay for later reviews.
- The English review note (AC-56) is drafted in `docs/features/app-store-release/review-notes.md`
  (GB-038), including: post a photo to unlock the community feed; report and block are live and
  reach the operator.

## 13. Risks

| Risk | Countermeasure |
|---|---|
| OSM extract cannot run inside clan (no internet) | developer runs `osm:extract` once outside clan and commits the JSON; tests use fixtures |
| Thai coverage poor; many pending gyms | create-gym path; trigger for Google fallback (Decision F) unchanged |
| "munchen"/"Muenchen" do not find "München"; Thai vs. Latin spelling | accepted for launch; trigger: user complaints → `unaccent` + transliteration ADR |
| Column rename during deploy | old API errors for a few seconds between `migrate` and the new `api`; deploy outside peak hours |
| Old TestFlight build breaks while tickets land on `feat/prototype` | compatibility kept (curated `GET /v1/gyms`, legacy sign-up terms version, `locationLabel`) until GB-052, which Kübra starts after the store build is live; then the old build stops working as accepted on 2026-12-28 |
| Kübra is away > 24 h | auto-hide limits harm; review note promises 24 h; trigger: missed SLA → second moderator or holiday notice |
| Kübra moderates from the phone | SSH apps on iOS work with the same alias; `ops.sh` also runs on any machine with the SSH key |
| Kübra cannot read Thai chat evidence | discovery risk unchanged; translation tool on her side (text never leaves the server otherwise) |
| Banned users sign up again with the same email | accepted for launch (deletion ejects); trigger: repeat offender → store a hash of banned emails (ADR) |
| Review demo posts expire daily | `review-demo refresh`, documented in the review runbook |
| Brevo 300 mails/day | report mails + verification mails share the quota; levers in architecture §9 |
| Architecture doc outdated (Hetzner, admin screens, 3 reporters, German only) | GB-035 and GB-037 update `docs/architecture.md` §2, §4, §6, §8; GB-027 and GB-043 the time and i18n rows |

## 14. Rollout order

1. **Contract and schema first:** GB-027 (gym schema + shared constants), GB-051 (per-user rate
   limit), GB-032, GB-033 in parallel, then GB-034, GB-035; GB-041 (UI kit) and GB-039
   (site skeleton) in parallel.
2. **Catalog and safety:** GB-028 (OSM data), GB-029 (search/create), GB-031 (time zone), GB-036
   (reports); FE GB-042 (wording, before screenshots), then GB-043 (EN + language).
3. **Operator tooling and content:** GB-030 (gym ops), GB-037 (moderation), GB-038 (review demo),
   GB-040 (terms and privacy texts → Kübra reviews).
4. **App screens:** GB-044, GB-046, GB-048 in parallel after GB-043; then GB-045, GB-047, GB-049;
   then GB-050.
5. **Release:** deploy the API (all migrations run in order in the `migrate` one-shot; OSM rows load
   there), publish the site, set `MODERATION_EMAIL`; build the app, TestFlight (the old build is left to expire);
   `review-demo seed`; Kübra takes screenshots (after GB-042), fills B-16, submits; `review-demo
   refresh` daily while in review.
6. **After the store build is live:** Kübra starts GB-052 (removes the TestFlight compatibility).

## 15. Ticket cut

IDs continue after GB-026. Each ticket is one area and one clan run. Size: S ≈ half a day, M ≈ one
day, L would be split (none left). FE tickets build against the contract in §6 with a mocked API
client; the contract **types** come from `packages/shared`, so an FE ticket depends on the BE ticket
that adds the types it uses (no local copies, §19 F4). Folder: backend and frontend tickets go to
`docs/features/app-store-release/tickets/<ID>/`; GB-041 (shared UI kit) and GB-051 (per-user rate
limit) go to `docs/shared/tickets/<ID>/`.

| ID | Title | Area | depends_on | Size | Covers (story ACs) |
|---|---|---|---|---|---|
| GB-027 | Gym schema: country, city, status, source, OSM ids, creator; Wellpass-DE CHECK; shared constants (countries, time zones, limits); `Gym` contract fields | backend | – | S | AC-49, AC-50 |
| GB-028 | OSM extract script (DE+TH) and committed data file; `db:seed:gyms` loads curated + OSM rows without duplicates; map the 9 Fitness First clubs | backend | GB-027 | M | AC-39 |
| GB-029 | Gym search (`POST /v1/gym-searches`) and create (`POST /v1/gyms`) with pending limit, dedupe, per-user rate limits (`@UserRateLimit`); membership accepts own pending gym; `GET /v1/gyms` reduced to curated gyms (deprecated) | backend | GB-027, GB-051 | M | AC-37, AC-38, AC-41, AC-42, AC-43, AC-46, AC-47 (API parts) |
| GB-030 | Gym operator CLI: pending list, approve, reject with optional merge, Wellpass flag, ODbL CSV export; `infra/scripts/ops.sh` wrapper | backend | GB-029 | S | AC-44 (visibility rule), AC-45, AC-40 (export) |
| GB-031 | Training-post day and feed "today" in the country time zone; `timeZone` in feed and own-posts responses | backend | GB-027 | S | AC-51 (API) |
| GB-032 | User locale (`users.locale`, sign-up `locale`) and DE/EN mail templates; name "GymBro" in mails and `MAIL_FROM` | backend | – | S | AC-34, AC-5 (mails) |
| GB-033 | Terms version `2027-01`, `termsAcceptanceRequired` in `GET /v1/me`, `PUT /v1/me/terms-acceptance` | backend | – | S | AC-27, AC-29 (API) |
| GB-034 | In-app account deletion `POST /v1/me/deletion`; `AccountDeletionService` shared with `ops:delete-user` | backend | GB-051 | S | AC-24, AC-25 (API) |
| GB-035 | `safety` module + migration (blocks, hides, reports tables); blocks API (block, unblock, list); exclusions in visibility, matches and messages; `userId` on match partner and feed author | backend | GB-051 | M | AC-18, AC-19, AC-20, AC-21 (API) |
| GB-036 | Reports API: four subject types, authorisation, evidence snapshot, personal hide, auto-hide at 2 reporters, idempotency, rate limit; hidden posts/messages in feed and chat | backend | GB-035 | M | AC-7, AC-8, AC-10, AC-11, AC-12, AC-13, AC-14, AC-21 (API) |
| GB-037 | Moderation: report mail to Kübra, `ops:reports` (list, show, photo, decide), decisions, retention job; architecture.md update | backend | GB-036, GB-034, GB-030 | M | AC-15, AC-16, AC-17, AC-26 |
| GB-038 | App Review demo: `ops:review-demo seed/refresh` with hidden gym; review note draft (`review-notes.md`) | backend | GB-027, GB-029, GB-030, GB-031, GB-034, GB-036, GB-037 | S | AC-54, AC-55, AC-56 |
| GB-039 | Website structure DE/EN: landing, support page with contact and OSM/ODbL, language switch; remove test wording and `noindex` | frontend | – | S | AC-35 (landing, support), AC-40 (site), AC-57, AC-59 |
| GB-040 | Website legal texts DE/EN: terms with community rules and zero tolerance; privacy page per §11 (drafts for Kübra) | frontend | GB-039 | M | AC-28, AC-35, AC-36, AC-58, AC-26 (text) |
| GB-041 | Shared UI kit for the release: IconButton, StatusPill, SearchField, ListRow, ActionSheet, ConfirmDialog, Toast; RoundButton caption, CheckboxField links, TextField counter (`docs/shared/tickets/`) | frontend | – | M | enables AC-2, AC-7, AC-9, AC-18, AC-27, AC-37 |
| GB-042 | Wording and positioning: tab "Anfragen" with barbell icon, training-request wording (P1-P3, P6 captions, P10-P12), "GymBro" everywhere incl. `app.json` permission texts | frontend | GB-041 | S | AC-1, AC-2, AC-3, AC-4, AC-5 (app), AC-6 |
| GB-043 | DE/EN by device language (`expo-localization`), complete `en.json`, key-parity test, date/time formatting per language and post `timeZone`, `locale` at sign-up, `legalLinks(language)` | frontend | GB-042, GB-031, GB-032 | M | AC-32, AC-33, AC-34 (app), AC-51 (app), AC-6 |
| GB-044 | Settings screen (blocked people row, legal links in app language, OSM line, sign-out) and delete-account screen | frontend | GB-043, GB-034 | M | AC-22, AC-23, AC-24, AC-25, AC-30, AC-31, AC-40 (settings) |
| GB-045 | Sign-up terms checkbox with links; one-time re-accept gate with declined screen (accept, sign out, delete) | frontend | GB-044, GB-033 | S | AC-27, AC-29, AC-31 |
| GB-046 | Gym search screen in onboarding and gym change: search, results, empty, error, Wellpass "Nur in Deutschland", OSM attribution | frontend | GB-043, GB-029 | M | AC-37, AC-38, AC-40 (search), AC-42, AC-48 |
| GB-047 | Create a gym (name, city, country without default), pending confirmation, "Wartet auf Freigabe" badge on profile, limit message | frontend | GB-046 | S | AC-43, AC-44 (badge), AC-46, AC-47 |
| GB-048 | Empty deck states (few members, pending gym, all seen) with invite share sheet, reload and change gym | frontend | GB-043, GB-027 | S | AC-52, AC-53, AC-44 (deck) |
| GB-049 | Block from deck card, profile detail, chat and post menus; confirm dialog; blocked list with unblock | frontend | GB-044, GB-035 | M | AC-18, AC-19, AC-20, AC-21 |
| GB-050 | Report flows: menus and long press, report screen (reason, comment, error, retry with same id), confirmation with "also block", message placeholder and hint | frontend | GB-049, GB-036 | M | AC-7, AC-8, AC-9, AC-10, AC-13 (confirmation text), AC-14 |
| GB-051 | Per-user rate limit `@UserRateLimit(limit, windowSeconds)` in `common/rate-limit` (`docs/shared/tickets/`) | backend | – | S | enables AC-14, AC-24, AC-41, AC-46 (limits) |
| GB-052 | Remove the TestFlight compatibility: `GET /v1/gyms`, sign-up with `2026-12-draft`, `Gym.locationLabel`. **Kübra starts it only after the store build is live** | backend | GB-029, GB-033, GB-046 | S | – (cleanup, §19 B2) |

Every story AC appears at least once: AC-1-6 (GB-042/043, AC-5 also GB-032/039), AC-7-14 (GB-036,
GB-050), AC-15-17 (GB-037), AC-18-21 (GB-035, GB-049), AC-22-26 (GB-034, GB-044, GB-037, GB-040),
AC-27-31 (GB-033, GB-044, GB-045, GB-039/040), AC-32-36 (GB-032, GB-043, GB-039, GB-040), AC-37-42
(GB-027-030, GB-046), AC-43-47 (GB-029, GB-030, GB-047, GB-048), AC-48-50 (GB-027, GB-046), AC-51
(GB-031, GB-043), AC-52-53 (GB-048), AC-54-56 (GB-038), AC-57-59 (GB-039, GB-040).

Not tickets (Kübra, B-16 list in the story): store texts, screenshots, privacy labels, age rating,
trader declaration, demo photos, store link, legal review.

## 16. Libraries and services

| Item | Where | Why | Status |
|---|---|---|---|
| `expo-localization` (Expo SDK 58, `npx expo install`) | app | read the device language (AC-32), iOS per-app language list via its config plugin (`supportedLocales`) | **approved by Kübra 2026-12-28**; listed in the addendum of the stack ADR. Note: the `Intl` locale under Hermes is no fallback path |

No other new package, service or container. Overpass API is used once by a developer script (no
runtime dependency, no account, no cost).

## 17. Decisions (2026-12-28)

Answers by Kübra, moved here from the open questions:

1. **`expo-localization` approved.** Added to the approved packages (addendum 2026-12-28 in
   [the stack ADR](../../shared/decisions/2026-12-09-tech-stack.md)). The Intl fallback is no primary
   or fallback path any more; the locale ADR keeps it only as a rejected alternative.
2. **Report retention accepted:** evidence and comment 30 days, the report 12 months after the
   decision. The privacy page states this (GB-040, §4.4, §11).
3. **Old TestFlight build stops working** after the release (`GET /v1/gyms` removed, new terms
   version `2027-01`). Accepted; the build is left to expire. Refined 2026-12-28 (§19 B2): because
   every ticket deploys from `feat/prototype`, the build in use keeps working **until** the store
   build is live; the removal is the separate ticket GB-052.
4. **Demo photos:** Kübra supplies 3-4 of her own training photos for the demo account. They never go
   into the repo. They are provided to the seed as a local directory, `ops.sh review-demo seed
   --photos <dir>` (§12); GB-038 must not commit or log them and must fail with a clear message if
   the directory has fewer than 3 images.
5. **GB-017 (deletion API) and GB-021 (settings screen) are superseded** by GB-034 and GB-044. The
   requirements engineer marks the spec files `superseded`.

## 18. Risks / open questions (decided by the architect, for Kübra's review)

- Pending-gym limit 3, gym creates 5/day, reports 20/h, searches 60/min, blocks 30/h: chosen values.
- Terms version string `2027-01`.
- Re-accept enforced in the app only.
- `GET /v1/gyms` kept (curated rows only) until GB-052 removes it after the store build is live.
- No email to a gym creator on approval or rejection.

## 19. Spec alignment (2026-12-28)

Decisions by the architect on the findings of the two requirements engineers while writing the
specs. The requirements engineer applies the "Spec change" column; the ticket table in §15 already
shows the final `depends_on`.

### Backend findings

| # | Finding | Decision | Reason |
|---|---|---|---|
| B1 | `@UserRateLimit` is built in GB-029 but used by GB-034/035/036 without a dependency | New shared backend ticket **GB-051** builds it (`docs/shared/tickets/GB-051/`, S, no deps). GB-029, GB-034, GB-035 depend on it; GB-036 gets it through GB-035 | `depends_on: GB-029` would put GB-034/035 behind GB-027 → GB-029 and lengthen the safety chain (GB-035 → GB-036 → GB-037); a decorator used by four tickets is a shared foundation |
| B2 | Removing `GET /v1/gyms` in GB-029 breaks the TestFlight build in use | **Keep `GET /v1/gyms`, deprecated**, restricted to `status = 'active' AND source = 'curated'` (the 9 clubs the old build knows, ordered by name; never OSM, pending or hidden rows). Same class of break, same fix: sign-up **also accepts `"2026-12-draft"`** until removal (stored as sent → `termsAcceptanceRequired = true`, the new build asks once). New ticket **GB-052** removes both plus `Gym.locationLabel`; Kübra starts it after the store build is live | every ticket deploys from `feat/prototype`, so a "do not deploy before" note in a spec is not enforceable; the curated filter keeps the old picker usable after GB-028 loads ~10k OSM rows; Kübra's 2026-12-28 acceptance ("old build stops working after the release") still holds |
| B3 | `Gym.status` knows only `active\|pending`; the review gym is `hidden` | **Keep the mapping `hidden` → `"active"` in GB-027** (FR-14b, AC-16) | GB-027 introduces `hidden` and the `Gym` response mapper; GB-038 depends on GB-027 for this mapping |
| B4 | GB-038: password and photo transport over `ssh` + `docker exec` | **One stdin stream, nothing on any command line or disk outside the container's temp dir.** The wrapper sends `printf '%s\n' "$REVIEW_DEMO_PASSWORD"` (bash builtin, no process argv) followed by `tar -c` of the image files (top level of `--photos`, extensions `jpg/jpeg/png/webp`) into `ssh netcup docker exec -i gymbro-api-1 sh -c '…'`. The remote `sh` does `read -r REVIEW_DEMO_PASSWORD; export REVIEW_DEMO_PASSWORD`, `d=$(mktemp -d)`, `trap 'rm -rf "$d"' EXIT`, `tar -x -C "$d"`, then runs the CLI with `--photos "$d"`. On the Mac `COPYFILE_DISABLE=1` keeps macOS `._*` files out of the tar; the CLI ignores dot files. The CLI contract stays: password from its environment, photos from a directory | one channel for both; `read` consumes exactly one line from a pipe, `tar` the rest; `tar` is in the `node:26-bookworm-slim` runtime image; no local temp copy exists, the remote one is removed by `trap` also on error |
| B4a | Photo file names `reviewer`, `demo-1..3`, `post-1`, `post-2` (6 named files) | **Rejected**: contradicts §12/§17.4 (Kübra supplies 3-4 photos, seed distributes them). Rule: **3 to 6 images**, any names, sorted by file name, assigned in the order demo-1, demo-2, demo-3, reviewer, post-1, post-2, wrapping around; fewer than 3 or more than 6 → exit 1 with the count; a rejected file → exit 1 naming the file | matches Kübra's decision; with 3 photos the deck never shows the same photo twice |
| B5 | `lastMessage.bodyPreview` may leak a hidden message | **Accepted, and made explicit in the contract:** `MatchListItem.lastMessage` gets `hidden: boolean` (additive, `packages/shared`); when hidden `bodyPreview` is `""` | without the flag the app cannot tell an empty preview from a bug; same shape as `Message.hidden` |
| B6 | `GYM_NAME_MAX` 80 vs. table 120 | Confirmed: 80/80 is user input only (GB-029); the table allows 120 for OSM names | |
| B7 | "Design §13 names an Intl fallback" | **No Intl fallback** for the device language (§16, §17.1, ADR). `Intl.DateTimeFormat` for formatting dates in a zone is unrelated and stays | |
| B8 | Second report by the same person with a new `clientReportId` | Confirmed: allowed, a second row, counts once for auto-hide (GB-036 A1/A2) | |
| B9 | `delete-user` for an already deleted reported account | Confirmed: decision `user_deleted` recorded, nothing deleted, exit 0 (GB-037 A6) | the outcome the operator wanted is reached; the decision closes the subject group |
| B10 | No orphan sweep for media after a failed file removal | Confirmed: `204`, one log event `media_cleanup_failed` with the user id, folder stays (GB-034 A2) | rare; a sweep is a job without a requirement today |
| B11 | `reject` and `decide` dry run without `--confirm`; `approve`, `wellpass` direct | Confirmed | destructive vs. reversible |
| B12 | Curated seed no longer overwrites `is_wellpass` on every deploy | Confirmed (GB-028 A3) | operator corrections must survive deploys |
| B13 | `MODERATION_EMAIL` required only in production | Confirmed (GB-037 A1) | |
| B14 | Demo e-mail addresses need `--demo-domain` | Confirmed (Kübra's domain is not in the repo) | |
| B15 | `refresh` re-dates the latest post of each demo user to today | Confirmed (GB-038 A3) | no photos needed for `refresh` |

### Frontend findings

| # | Finding | Decision | Reason |
|---|---|---|---|
| F1 | `chat.tapHint` says "Tippe …", Kübra decided long press | Confirmed: GB-050 sets DE "Halte eine Nachricht der anderen Person gedrückt, um sie zu melden." / EN "Press and hold a message from the other person to report it." | preview question 5 answer |
| F2 | Route `report` needs the person's id for "also block" | Confirmed: params `type`, `id`, `name`, `userId` (for `user` equal to `id`; `post` author, `message` sender, `chat` partner). No API change | the ids are already in the responses (§6.2) |
| F3 | GB-039/040 have no validate key | **New validate service `site`** in `.agentic/workflow.yaml` (test only: `npm run test:site`, no `npm ci`, `node --test` needs no packages) and service `site` in `.agentic/docker/compose.yml`. GB-039/040: `touched_services: [site]`. GB-039 adds the root script `test:site` | `touched_services: []` means "validate nothing" in clan, so the site tests would never run deterministically. Edited 2026-12-28, not committed; clan reads the file from the main checkout, so it must be committed before GB-039 runs. Until GB-039 lands the command fails (same pattern as `mobile` before its scaffold) |
| F4 | FE tickets use shared types of BE tickets without depending on them | **`depends_on` on the BE ticket that adds the types; no local type copies.** See §15 | local copies diverge silently; the BE tickets are in rollout steps 1-2 while the FE chain needs GB-041 → GB-042 → GB-043 first, so the extra edges cost little waiting |
| F5 | Should GB-040 create `docs/features/app-store-release/legal-review.md`? | Yes: GB-040 creates the checklist (statement → implementing ticket, open legal items incl. PDPA, ODbL, version bump rule) | Kübra's legal review needs one list |

### Alignment 2026-12-28 (second pass)

- **GB-038 `depends_on`:** its ACs test behaviour of other tickets (AC-16: GB-029 `UNKNOWN_GYM`; AC-18: GB-030; AC-19: GB-034, GB-036, GB-037), so it depends on all of them: `[GB-027, GB-029, GB-030, GB-031, GB-034, GB-036, GB-037]`. Moving the checks elsewhere would split the demo's reachability test from the demo. No cycle: nothing depends on GB-038; it runs in the last backend group (§14).
- **Clock wording:** the time source in tests is always the injected `Clock` (`ClockModule`), never Jest fake timers. GB-051 FR-11 and its test notes use `Clock`.

### Spec changes per ticket

| Ticket | Change |
|---|---|
| GB-027 | Keep FR-14b/AC-16. Gym `locationLabel` comment: kept until GB-052 (not "one release") |
| GB-029 | Title and scope: "`GET /v1/gyms` reduced to curated gyms (deprecated)" instead of "remove". Replace FR-16/AC-26: `GET /v1/gyms` (bearer) returns `200` only `active` + `curated` gyms ordered by name, with the new `Gym` fields and `locationLabel`; OSM, pending, hidden and user rows never appear. Drop the "must not be deployed before TestFlight" note. `@UserRateLimit` is used from GB-051 (remove FR-18 and its unit test, keep the per-route limits). `depends_on: [GB-027, GB-051]` |
| GB-033 | FR-6/AC-8: sign-up accepts `2027-01` **and** `2026-12-draft` (API-internal legacy constant, removed by GB-052); `2026-12-draft` is stored as sent and `GET /v1/me` then returns `termsAcceptanceRequired: true`; `abc` and `2027-02` → `TERMS_VERSION_OUTDATED`. `PUT /v1/me/terms-acceptance` stays current-version only (AC-5 unchanged). Edge-case row "old build signs up" → works until GB-052 |
| GB-034 | Remove the "Dependency gap" note in A3; `depends_on: [GB-051]` |
| GB-035 | Same for A4; `depends_on: [GB-051]` |
| GB-036 | A4: decorator from GB-051 (via GB-035, no new entry). A5/FR-15/AC-13: add `lastMessage.hidden: boolean` to `MatchListItem` in `packages/shared`; `true` with `bodyPreview: ""` when the last message is hidden for the viewer, else `false` |
| GB-038 | FR-2/AC-2: 3-6 images, any names, assignment per B4a (drop A1's file names, keep the other A1 names). FR-13/AC-20: transport per B4 (stub `ssh` records argv and stdin: password only on stdin's first line, never in argv/files/output; stdin carries a tar of the images; no local temp file); runbook (FR-17) lists the 3-6 rule instead of file names |
| GB-039 | `touched_services: [site]`; adds root script `test:site` (`node --test infra/site/`) |
| GB-040 | `touched_services: [site]`; creates `legal-review.md` (F5) |
| GB-043 | `depends_on: [GB-042, GB-031, GB-032]`; remove the local-type fallback and the "§13 Intl fallback" sentence (B7) |
| GB-044 | `depends_on: [GB-043, GB-034]` |
| GB-045 | `depends_on: [GB-044, GB-033]`; remove "local until `@gymbro/shared` has them" |
| GB-046 | `depends_on: [GB-043, GB-029]`; remove the local-type fallback; the app reads `city`, never `locationLabel` (GymChoiceScreen is its only reader today) |
| GB-047 | No change (types via GB-046 → GB-029) |
| GB-048 | `depends_on: [GB-043, GB-027]` |
| GB-049 | `depends_on: [GB-044, GB-035]`; remove the local-type fallback |
| GB-050 | `depends_on: [GB-049, GB-036]`; remove the local-type fallback; route param `userId` (F2); hint text per F1; match list shows the hidden-message placeholder text as preview when `lastMessage.hidden` (B5) |
| GB-051 (new, `docs/shared/tickets/GB-051/`) | backend, `touched_services: [api]`, no deps: `@UserRateLimit(limit, windowSeconds)` per authenticated user id, isolated per route, `429 RATE_LIMITED` + `Retry-After`, unauthenticated requests are not counted by it (auth guard runs first); unit test of the tracker, integration test with two users on one IP. Moves GB-029 FR-18 here |
| GB-052 (new) | backend, `touched_services: [api, shared]`, `depends_on: [GB-029, GB-033, GB-046]`: remove `GET /v1/gyms` (`404`), the legacy sign-up terms version and `Gym.locationLabel`; spec states "start only after the store build is live" |
