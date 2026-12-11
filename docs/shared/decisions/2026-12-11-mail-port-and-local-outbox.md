# 2026-12-11 — Mail port and local file outbox until M5

> Architecture Decision Record. Spans features (account now; any later mail), therefore in
> `docs/shared/decisions/`. Refines the "Mailer adapter" of
> [2026-12-09-tech-stack.md](2026-12-09-tech-stack.md); that ADR stays unchanged.

## Status
proposed — written by the software-architect on 2026-12-11 under D15 (team decision); Kübra
reviews it in the PR.

## Context
Sign-up verification, password reset and security notices need mail (B-01). D25 (Kübra,
2026-12-10): no Brevo account, domain or hosted server before M5; until then the API runs only
locally or in Docker and email verification is tested locally. Developers still need to read a
code to finish sign-up on a simulator or phone (M1 demo). Codes must never be logged
(CLAUDE.md). Only libraries in the stack ADR's approval list may be used.

## Options
1. **Mailer port; dev adapter writes each mail as an `.eml` file to a git-ignored folder
   (nodemailer `streamTransport`); SMTP adapter for production; in-memory fake for tests**
   — pro: no new dependency or service (nodemailer is approved); the same nodemailer message
   building runs in dev and prod; codes never reach a log / contra: the developer opens a file to
   read the code; no web UI.
2. **Mailpit (SMTP sink with web UI) as a container in `compose.yaml`** — pro: realistic SMTP
   path, convenient UI / contra: a new Docker image not in the approval list; one more service in
   local and validation setups.
3. **Log the code in development** — contra: violates "never log codes"; easy to leak into
   production config.
4. **Brevo test account now** — contra: contradicts D25.

## Decision
Option 1. `common/mail` defines `Mailer.send({to, template, locale, variables})`.
`MAIL_TRANSPORT=file|smtp` selects the adapter: `file` (default in development, folder
`MAIL_OUTBOX_DIR`, default `apps/api/.mail-outbox/`), `smtp` (`SMTP_URL`, production from M5).
The API refuses to start with `MAIL_TRANSPORT=file` when `NODE_ENV=production`. Tests bind
`FakeMailer`. Mails are sent after the database commit and not awaited by the request (failure is
logged without recipient). Mailpit stays a possible convenience that needs Kübra's approval.

## Consequences
- M1 can be built and demonstrated without any paid or hosted service (D25).
- Switching to Brevo (or Scaleway TEM) at M5 is configuration only (`SMTP_URL`).
- Deliverability (SPF, DKIM, DMARC) is untested until M5; it is part of B-14.
- `.mail-outbox/` must be in `.gitignore`; codes exist as files on developer machines only.
