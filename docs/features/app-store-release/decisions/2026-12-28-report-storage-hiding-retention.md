# 2026-12-28 — Report storage, hiding and retention

> Architecture Decision Record, feature `app-store-release` ([design.md](../design.md) §3.3, §4.3,
> §4.4).

## Status
proposed (2026-12-28), part of the app-store-release batch for Kübra's approval. Retention (evidence
30 days, report 12 months after the decision) accepted by Kübra on 2026-12-28.

## Context
Reports on persons, posts, messages and chats hide the subject for the reporter at once and for
everyone after reports from 2 distinct users until Kübra decides (Decision 2). A chat report carries
the last 10 messages, visible only to Kübra (AC-13); message text must never reach logs, API responses
or emails. Reports of a deleted reporter remain anonymised; reports against a deleted user remain
until decided (AC-26). The architect proposes retention. Chats disappear on unmatch, block and
account deletion.

## Options
1. **Derive all hiding from `reports` rows** — pro: one table / contra: anonymising the reporter
   (`NULL`) silently drops a reporter from the 2-reporter count; report retention would un-hide people
   for the reporter after 12 months.
2. **Separate tables: `reports` (moderation record), `report_messages` (evidence snapshot),
   `personal_hides` (reporter's preference), `auto_hides` (global hold)** — pro: each has its own
   lifecycle; holds survive anonymisation; evidence survives chat deletion / contra: four tables.
3. **Evidence as references to `messages`** — contra: the messages are deleted with the chat.

## Decision
Option 2. `reports.subject_id` is an immutable uuid without FK (the reported user, post, message or
match); `reporter_id` and `reported_user_id` are FKs with `ON DELETE SET NULL`. Evidence is a snapshot
with `author_role` (reporter/reported) and no user ids. Retention: open reports until decided;
evidence and comment 30 days after the decision; the rest 12 months after the decision; purged by a
daily in-process job. Decisions close all open reports of the same subject.

## Consequences
- Text of evidence and comments exists only in two columns, read only by the operator CLI.
- The privacy page states the retention, the snapshot and the anonymisation.
- Purged data remains in the 7 daily backups for up to 7 days.
