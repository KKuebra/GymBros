# 2026-12-10 — No manual tests in tickets; one manual a11y audit before release

> Architecture Decision Record. Spans all features, therefore in `docs/shared/decisions/`.
> Amends the sentence on screen-reader checks in "Consequences" of
> [2026-12-09-tech-stack.md](2026-12-09-tech-stack.md) ("Maestro and screen-reader checks run
> locally on macOS and are recorded in `test-report.md`"). That ADR stays unchanged; this one wins.

## Status
**accepted** — decided by Kübra on 2026-12-10 ("manuelle tests bitte allgemein rausnehmen").

## Context
`clan` runs tickets headless. A manual step in a ticket (screen-reader smoke test, 200 % font check)
cannot run there, stalls the run or gets skipped, and an acceptance criterion nobody can check
automatically is not a reliable gate. BFSG still requires WCAG 2.1 AA conformance, and automated
tools cover only part of it.

## Options
1. Manual a11y checks in every UI ticket (previous rule) — pro: early findings / contra: breaks headless runs, Kübra becomes the bottleneck, easily skipped.
2. No manual tests at all — pro: fully automatable / contra: no evidence for the BFSG conformance statement, real screen-reader problems stay unseen.
3. No manual tests in tickets, one manual audit before the first release — pro: tickets stay headless, conformance statement has real evidence / contra: a11y defects can live on `main` until the audit.

## Decision
Option 3.
- Every acceptance criterion of a `clan` ticket must be verifiable headless: unit, component,
  integration, API or E2E test, automated a11y check, lint, or a command with an exit code.
  Criteria needing a human are rewritten or moved to the audit.
- Once before the first release, a manual a11y audit runs: VoiceOver, TalkBack, 200 % font size,
  landscape, comprehensibility (plus Accessibility Inspector and Accessibility Scanner). Its
  results are the basis of `docs/accessibility.md` (BFSG conformance statement).
- Maestro flows stay as a local regression suite; no criterion depends only on them.

## Consequences
- Specs and tickets are written with automatable criteria; reviewers reject criteria marked "manual".
- UI tickets carry stricter automated a11y tests (roles, names, states, token contrast).
- Residual risk: until the audit, reading order, focus, announcements, large-font and landscape
  layout and comprehensibility are unverified. Recorded in `docs/architecture.md` §9; the audit
  blocks the first release. Findings become bug tickets with an automated regression test.
