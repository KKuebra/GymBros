# 2026-12-28 — Moderation through one email per report and operator scripts over SSH

> Architecture Decision Record. Software-architect, feature `app-store-release`
> ([design.md](../../features/app-store-release/design.md) §3.3). Spans features (reports, blocks,
> gyms, account), so it lives in `docs/shared/decisions/`. Supersedes the line "an admin decides in
> the admin screens of the app (role on the user record)" and the threshold of 3 reporters in
> `docs/architecture.md` §4.

## Status
proposed (2026-12-28), part of the app-store-release batch for Kübra's approval

## Context
Kübra is the only moderator and decides every report within 24 hours (Decision 1). She gets an
email per report without message text or photos (project rule: never log or return message text or
photos). She must see the evidence, then remove content, delete the user or dismiss. No admin app or
web dashboard (story, out of scope). She also approves user-created gyms. The production stack is one
netcup VPS behind a shared Caddy; Kübra reaches it as `kuebra` over the SSH alias `netcup`. An
operator script pattern exists (`ops:delete-user`).

## Options
1. **Admin screens in the GymBro app (role on the user)** — pro: works from the phone / contra:
   excluded by Kübra; every admin screen is new UI, new endpoints and a privileged role in the public
   API.
2. **Signed links in the email to a small server-rendered page** — pro: one tap from the inbox /
   contra: the link is a bearer secret stored in the mailbox and in the proxy access log (URI with
   query); a new public web surface rendering evidence; token expiry, CSRF and replay handling to
   build.
3. **Email notice + CLI commands executed in the API container over SSH** — pro: no new endpoint,
   access limited to the SSH key holder, reuses the existing CLI pattern and the domain services,
   output stays on her terminal / contra: needs a laptop or an SSH app; photos must be fetched to view.

## Decision
Option 3. The API mails `MODERATION_EMAIL` (English) per report with ids, type, reason, counts and the
command to run, never content. Kübra uses `infra/scripts/ops.sh <area> <command>`, which runs
`docker exec gymbro-api-1 node dist/database/ops/<area>.js …` over `ssh netcup`. Commands:
`reports list | show <id> | photo <id> | decide <id> <action> [--confirm]`,
`gyms pending | approve | reject [--merge-into] | wellpass | export-csv`, `review-demo seed | refresh`.
CLIs are thin; the rules live in exported services (`ModerationService`, gym admin service,
`AccountDeletionService`). Destructive commands are dry runs without `--confirm`. `photo` streams the
image to a temporary file on the Mac that is deleted after viewing.

## Consequences
- No privileged HTTP surface; nothing to authenticate beyond SSH.
- Evidence is printed only to the operator's terminal; `docker exec` output is not in `docker logs`.
- Kübra needs SSH access when travelling (iOS SSH app with the key works). Missed 24 h windows are
  mitigated by auto-hide; a second moderator would need a second SSH user (later decision).
- `docs/architecture.md` §4 and §6 are updated by GB-037.
