---
passed: 121
failed: 0
---

# Test report: GB-040

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
All acceptance criteria pass: `npm run test:site` ran 121 tests with 121 passed (108 existing, 13
added by the tester), on the host with Node v25.8.2 at commit `709307d` plus the new test file.

## Acceptance criteria
Tests are in `infra/site-tests/legal.test.mjs` (L) and `legal-acceptance.test.mjs` (T, new). The
tester also read all four pages and `legal-review.md` against the spec and design.

| AC | Test | Result |
|---|---|---|
| AC-1 | L: current version and date | pass |
| AC-2 | L: 18 and over | pass |
| AC-3 | L: community rules with zero tolerance | pass |
| AC-4 | L: report, block, 24 hours, removal | pass |
| AC-5 | L: account deletion and kept reports | pass |
| AC-6 | L: operator, contact, free of charge | pass |
| AC-7 | L: data categories; T: each category is the expected one | pass (note 4) |
| AC-8 | L: reports and safety; T: stored fields, message evidence, mail | pass |
| AC-9 | L: retention; T: deleted users, blocks, hidden items, each value once | pass |
| AC-10 | L: recipients; T: task and location per recipient, no sale | pass |
| AC-11 | L: OpenStreetMap and gym search | pass |
| AC-12 | L: backups, access logs, deletion and rights | pass (note 1) |
| AC-13 | L: Thailand section with open marker; `legal-review.md` row read | pass |
| AC-14 | L: no test wording, noindex, "Likes" or "Matches" | pass |
| AC-15 | L: same sections, numbers, dates; both languages read side by side | pass |
| AC-16 | L: controller, legal bases, date; T: legal basis per purpose | pass |
| AC-17 | L: every item listed; T: rows name page and section | pass (note 5) |

## Coverage
- Function and edge cases:
  - Retention values: once per privacy page, asserted, and listed in `legal-review.md`. Pass.
  - Statements the system does not do yet: `legal-review.md` maps them to tickets. Pass.
  - Version bump rule: in `legal-review.md` section 4; the test compares the page with
    `CURRENT_TERMS_VERSION`. Pass.
  - Very small screen: only the static GB-039 AC-10 checks ran (viewport, wrapping, no tables, no
    fixed widths). **Not checked in a browser.**
- Regression: the GB-039 site checks pass. The ticket changes nothing under `apps/` or `packages/`,
  so API, app and shared suites were not run (`npm test -w @gymbro/shared`: `jest: command not
  found`).
- Integration / E2E: none. Static pages; no Playwright setup in the project. Not checked: delivery
  by Caddy (extensionless URLs, stylesheet, CSP headers).
- Not run: the `site` service in Docker (command needed approval); a mutation check of the new
  tests and a headless Chrome width check (both refused by the permission check).
- Accessibility (frontend): not tested, per the project override in `CLAUDE.md`.
  `docs/accessibility.md` does not exist and was not created.
- Basic security: static files, no input, no auth. Tests confirm no scripts, event handlers or
  external resources, and the CSP in `site.caddy` is unchanged. The only personal data published is
  the operator's contact data, as required.

## Failures
- none

## Notes (no return to the developer)
1. **Check before publishing: access log retention.** Both privacy pages promise deletion after at
   most 7 days, as AC-12 requires. `infra/proxy/site.caddy` rolls by size (10 MiB), and
   `roll_keep_for 168h` is understood to remove only rolled files (not verified). Already open item
   1 in `legal-review.md`.
2. **Access log content is understated.** The pages name IP address, time and path. Design section 2
   says the log holds the full URI including the query string. The user agent is probably logged too
   (not verified). Not in `legal-review.md`.
3. **Backup retention depends on successful runs.** `backup.sh` keeps the newest 7 dumps, not 7
   days. If daily backups fail, older data stays longer than the pages say. Not in
   `legal-review.md`.
4. **"Exactly these categories" (AC-7).** The list is exact, but the "Technical data" paragraph
   below it names more stored data (sessions, codes, times, filters, logs). This keeps the page
   truthful; Kübra should confirm it (`legal-review.md` item 2).
5. **AC-17.** The non-trader and store-label items have no section, since no page makes a statement
   about the first and the second compares the whole policy.
6. **Do not publish yet.** Reports, blocking and gym search have no API module in this branch
   (`legal-review.md` item 4).
7. **Contact mail provider** (`live.de`) is not listed as a recipient (`legal-review.md` item 3).
8. `legal-review.md` is not listed in `docs/index.md`.
9. **Predates this ticket:** `packages/shared/src/constants/__tests__/constants.spec.ts:69` expects
   `"2026-12-draft"`, while the constant is `"2027-01"`. Found by reading; it should fail.
