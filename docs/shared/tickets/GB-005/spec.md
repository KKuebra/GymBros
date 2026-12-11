---
ticket_id: GB-005
feature: shared
type: feature
area: backend
touched_services: [api]
depends_on: [GB-004]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-005 — Mail port with local file outbox

> Shared foundation ticket. Sources: ADR `docs/shared/decisions/2026-12-11-mail-port-and-local-outbox.md`
> (decision), `docs/features/account/design.md` ("Mail port and local sink (D25)"), backlog D25,
> CLAUDE.md ("never log codes").

## Goal

The API can send mail through one port, `Mailer`, without any hosted service (D25). In
development a mail becomes an `.eml` file in a git-ignored folder, so a developer can read the
verification code. In production (from M5) the same message goes through SMTP. In tests a fake
records mails in memory. After this ticket GB-010 and GB-011 can send mails and assert them
without knowing the adapter.

## Scope

- `common/mail/`: `Mailer` port, template registry, `FileOutboxMailer`, `SmtpMailer`,
  `FakeMailer` (test helper), fire-and-forget dispatch helper, module wiring.
- Environment variables, `.env.example`, `.gitignore`, startup check, docs.

## Assumptions

1. **A1** — A small dispatch helper (`dispatch(message)`) is part of this ticket: it calls
   `Mailer.send` without being awaited and catches errors. On failure it logs `mail_send_failed`
   with the template name and the correlation id, never the address or variables (account design,
   "Mail after commit, not awaited"). Rationale: the rule is cross-cutting, one place enforces it.
2. **A2** (confirmed by architect 2026-12-11) — A sender address is needed and is not named in the design. New variable `MAIL_FROM`
   (display name and address as one string). Default in `file` mode: `GymBros <noreply@localhost>`.
   Required in `smtp` mode (no default).
3. **A3** — A template is a registered pair per locale `de`: functions that return `subject`,
   `text` and `html` from `variables`. Templates are registered by the owning module (account
   registers its own in GB-010/GB-011); this ticket ships one test template only.
4. **A4** — `NODE_ENV=test`: the default adapter is `file` as in development; tests bind
   `FakeMailer` explicitly. `NODE_ENV=production`: no default; the variable must be set to `smtp`.
5. **A5** — Typing of nodemailer: `nodemailer` and `@types/nodemailer` are both approved (Kübra,
   confirmed by the architect 2026-12-11). The developer adds `@types/nodemailer` as
   `devDependency`; no local declaration file is written.

## Requirements

- **FR-1** — Port: `Mailer.send({ to, template, locale, variables })` returns a promise that
  resolves when the adapter accepted the message and rejects on failure. `locale` is the type
  `"de"` only. `to` is one address string.
- **FR-2** — Rendering: the port looks up the registered template by name and locale, renders
  `subject`, `text` and `html`. An unknown template or locale rejects with an error naming the
  template, not the variables. Every variable inserted into `html` is HTML-escaped; `text` is
  not escaped.
- **FR-3** — `FileOutboxMailer` (`MAIL_TRANSPORT=file`): writes one `.eml` file per mail to
  `MAIL_OUTBOX_DIR` (default `apps/api/.mail-outbox/`), using nodemailer `streamTransport`. The
  folder is created if missing. File name: `<UTC timestamp yyyymmddThhmmssSSSZ>-<template>-<uuid>.eml`
  (no recipient in the name). The file contains From, To, Subject, a text part and an html part.
  File mode `0600`.
- **FR-4** — `SmtpMailer` (`MAIL_TRANSPORT=smtp`): nodemailer SMTP transport from `SMTP_URL`,
  same message building as FR-3 (same code path up to the transport).
- **FR-5** — `FakeMailer`: in-memory, exported for tests only (test helper folder, not imported
  by production code). Offers `sent` (array of `{to, template, locale, variables, subject, text}`),
  `lastTo(address)`, `clear()`, and `failNext(error)` to simulate a transport failure. Address
  lookup is case-insensitive.
- **FR-6** — Configuration (`src/config/environment.ts`, `.env.example` with comments):
  `MAIL_TRANSPORT` (`file` | `smtp`, default `file` unless production), `MAIL_OUTBOX_DIR`,
  `SMTP_URL`, `MAIL_FROM`. The API must refuse to start (existing `InvalidEnvironmentError`
  naming the variable, never its value) when: `MAIL_TRANSPORT` is not `file` or `smtp`;
  `NODE_ENV=production` and `MAIL_TRANSPORT` is `file` or unset; `MAIL_TRANSPORT=smtp` and
  `SMTP_URL` is missing or does not start with `smtp://` or `smtps://`; `MAIL_TRANSPORT=smtp`
  and `MAIL_FROM` is missing.
- **FR-7** — `.gitignore` contains `apps/api/.mail-outbox/` (and `.mail-outbox/`). A
  `.gitkeep` is not committed.
- **FR-8** — Dispatch helper (A1) as specified there.
- **FR-9** — Logging: the mail code never logs `to`, `variables`, subject, body, file path with
  address or `SMTP_URL`. Allowed log fields: event, template name, adapter name, correlation id.
- **FR-10** — Documentation: `docs/onboarding.md` §2 (or the API README) gets a short step "read
  the verification code from the newest file in `apps/api/.mail-outbox/`"; the ADR is not
  changed.
- **FR-11** — Dependencies: `nodemailer` (dependency) and `@types/nodemailer` (devDependency) are
  added; no other package (no Mailpit, no template engine).

## Acceptance criteria

- **AC-1** — Given the test template and `FileOutboxMailer` with a temp `MAIL_OUTBOX_DIR`, When
  `send({to:"a@example.com", template:"test", locale:"de", variables:{code:"123456"}})` runs,
  Then exactly one `.eml` file exists in the folder, its name matches the pattern of FR-3 and
  does not contain `a@example.com`, and its content has headers `From`, `To: a@example.com`,
  `Subject`, a `text/plain` part and a `text/html` part containing `123456`.
- **AC-2** — Given the same send twice in the same millisecond, Then two files exist (no
  overwrite).
- **AC-3** — Given an output folder that does not exist yet, Then it is created and the mail is
  written; the file mode is `0600` (checked on POSIX).
- **AC-4** — Given a variable value `<script>alert(1)</script>` in the test template, Then the
  html part contains `&lt;script&gt;` and no `<script>`; the text part contains the raw value.
- **AC-5** — Given an unknown template name, Then `send` rejects and the error message contains
  the template name and none of the variable values; given `locale: "en"` (cast), it rejects.
- **AC-6** — Given `SmtpMailer` with a local in-process SMTP test server (a minimal TCP listener
  in the test, no library), When `send` runs, Then the server receives one message whose
  `To`, `Subject` and `From` equal those of the same mail written by `FileOutboxMailer`; when the
  server refuses the connection, `send` rejects.
- **AC-7** — Given `FakeMailer`, When a mail is sent to `A@Example.com`, Then
  `lastTo("a@example.com")` returns it with the rendered `subject`; `clear()` empties `sent`;
  after `failNext(err)` the next `send` rejects with `err`, the one after succeeds.
- **AC-8** — Given the dispatch helper and a mailer that rejects with an error whose message
  contains `user@example.com`, When `dispatch` is called, Then it returns without throwing and
  without waiting for the send, exactly one log line `mail_send_failed` is written with the
  template name and correlation id, and no log output contains `user@example.com` or any
  variable value.
- **AC-9** — Given the environment validation, Then each of these refuses with
  `InvalidEnvironmentError` naming the variable and not containing the value:
  `MAIL_TRANSPORT=pigeon`; `NODE_ENV=production` with `MAIL_TRANSPORT=file`; `NODE_ENV=production`
  with `MAIL_TRANSPORT` unset; `MAIL_TRANSPORT=smtp` without `SMTP_URL`;
  `MAIL_TRANSPORT=smtp` with `SMTP_URL=http://x`; `MAIL_TRANSPORT=smtp` without `MAIL_FROM`.
  These are accepted: development with nothing set (adapter `file`), production with `smtp`,
  a valid `SMTP_URL` and `MAIL_FROM`.
- **AC-10** — Given the module wiring, When the Nest testing module overrides `Mailer` with
  `FakeMailer`, Then a service that injects `Mailer` receives the fake; and in the default
  development wiring it receives `FileOutboxMailer`; with `smtp` it receives `SmtpMailer`.
- **AC-11** — Given the repository, When `git check-ignore apps/api/.mail-outbox/x.eml` runs,
  Then it exits 0; and `apps/api/.env.example` documents `MAIL_TRANSPORT`, `MAIL_OUTBOX_DIR`,
  `SMTP_URL` and `MAIL_FROM` each with a comment and no real credential (`SMTP_URL` example uses
  placeholder user and password).
- **AC-12** — Given the source of `common/mail` and `SmtpMailer`/`FileOutboxMailer`, When a test
  greps their logger calls, Then no call passes `to`, `variables`, `subject`, `text` or `html`.
- **AC-13** — Given `apps/api/package.json`, Then only `nodemailer` (dependencies) and
  `@types/nodemailer` (devDependencies) are new, no local declaration file for nodemailer exists,
  and `npm run lint -w @gymbro/api` (including `tsc --noEmit`) exits 0.
- **AC-14** — Given `docs/onboarding.md` (or API README), Then it contains the path
  `apps/api/.mail-outbox/` and the words "newest file".

## Edge cases

| Case | Expected |
|---|---|
| Outbox folder not writable | `send` rejects with an error naming the folder variable `MAIL_OUTBOX_DIR`, not the address |
| Disk full | Same as above; no partial `.eml` file is left (written to a temp name and renamed) |
| Very long variable value (10 000 chars) | Mail is built; no crash |
| Address with `\r\n` (header injection) | `send` rejects; no file is written |
| Address with Unicode local part | Passed through unchanged |
| SMTP server slow | `send` rejects after a transport timeout of 10 s (AC-6 variant with a stalled test server); dispatch is unaffected because it is not awaited |
| Request ends before the mail is sent | The mail is still sent or the failure logged (not awaited) |
| Production start with `file` | Refused (AC-9) |

Not applicable: offline UI, permissions, concurrent edit.

## Quality requirements

- **Security:** header injection prevented (edge case); `SMTP_URL` and `MAIL_FROM` come only
  from the environment; secrets never logged; outbox files readable by the owner only.
- **Privacy (GDPR):** the email address is personal data; it is held only in the mail file on a
  developer machine (local only, git-ignored) and in the SMTP transaction; never in logs
  (AC-8, AC-12) and never in file names (AC-1).
- **Reliability:** a failing mail never fails the request that triggered it (AC-8).
- **Accessibility:** not applicable (no UI). Mail templates written later must offer a text part
  (this ticket's port requires one, AC-1).
- **Performance:** writing a file mail takes less than 100 ms p95 on a local run of 50 mails
  (pass bound 500 ms for CI stability).

## Out of scope

- Real mail texts (GB-010, GB-011), Brevo or Scaleway account, SPF/DKIM/DMARC (B-14, M5).
- Mailpit or any web UI for the outbox, a mail queue, retries, bounce handling.
- Locales other than `de`, attachments.
- Any package other than `nodemailer` and `@types/nodemailer`.

## Test expectations

- Unit: rendering and escaping (AC-4, AC-5), environment validation (AC-9), FakeMailer (AC-7),
  dispatch (AC-8), log-call scan (AC-12).
- Integration (temp folder, in-process SMTP stub): AC-1 to AC-3, AC-6, AC-10; edge cases of
  header injection and unwritable folder.
- Command checks: AC-11, AC-13, AC-14. Each test name contains its AC id.

## Changelog

- 2026-12-11: aligned with architect decisions (`@types/nodemailer` approved, local-declaration fallback removed; A2 confirmed).
