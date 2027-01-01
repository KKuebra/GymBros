---
blocker: 1
note: 3
---

# Review: GB-040

> Written by the software-architect in the review phase.

## Verdict
All acceptance criteria are implemented and `npm run test:site` passes (108/108), but one retention
statement in the privacy policy is untrue and must be corrected.

## Blockers
- `infra/site/datenschutz.html:114` and `infra/site/en/privacy.html:112` — The first retention item
  says chats are kept "at the longest until your account is deleted". This is false for report
  evidence: the snapshot of up to 10 chat messages (or the reported message) survives account
  deletion, while the report is open and for 30 days after the decision (design §4.4, ADR report
  storage). Scenario: A's chat is reported, A deletes the account, A's messages are still stored
  although the page promised otherwise. It contradicts the spec's quality requirement "texts are
  accurate to the design". → Add the exception to that list item in both languages, for example
  DE "… bis dein Konto gelöscht wird. Ausnahme: Nachrichten, die als Beleg an einer Meldung hängen
  (siehe unten)." and EN "… until your account is deleted. Exception: messages attached to a report
  as evidence (see below)." Then update open item 8 in `legal-review.md:74` to match.

## Notes
- `infra/site/datenschutz.html:60` and `infra/site/en/privacy.html:58` — The access log is described
  as IP address, time and path. Caddy's default JSON access log also records the query string and
  request headers such as the user agent (`infra/proxy/site.caddy`, design §2). → Write "IP address,
  time, requested address including parameters, and browser or app identifier (user agent)".
- `docs/index.md:96` — The new document `legal-review.md` is not listed, although the index asks for
  an update in the same change. → Add one line under "Product and scope" or next to the
  app-store-release design entry.
- `packages/shared/src/constants/__tests__/constants.spec.ts:69` — Predates this ticket (plan risk
  7): the spec still expects `"2026-12-draft"`, but the constant is `"2027-01"`, so the shared test
  should fail (read, not run). → Fix the expected value in a separate small ticket.

## Checked
- [x] Every acceptance criterion is implemented (AC-1 to AC-17; legal correctness is Kübra's review)
- [x] Architecture and layer boundaries respected (static files only; checks moved out of the
  published `infra/site/`; no new package; no API, app or contract change)
- [x] Error handling, input validation, no secrets in code (no scripts or external resources)
- [x] Tests cover the change (`npm run test:site`: 108 passed, 0 failed)
- [x] Lint rules (function length, complexity) hold (by reading; ESLint was not run)
