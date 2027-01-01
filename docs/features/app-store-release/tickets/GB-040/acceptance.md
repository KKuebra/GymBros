---
verdict: accepted
---

# Acceptance: GB-040

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
The four legal pages and the review checklist deliver what was agreed as drafts for Kübra; they are
**not ready to publish** until the points below are settled.

Evidence: test report (`npm run test:site`, 121 passed, 0 failed, on the host). The tester did not run
the `site` service in Docker; this is a note under the project override. I read the four pages and
`legal-review.md`. I did not run commands or inspect the git diff.

## Story fit
- AC-1: met. Both terms pages show version 2027-01 and a date in their language.
- AC-2: met. Both state 18 and over.
- AC-3: met. "Community rules" forbids every listed item and states zero tolerance.
- AC-4: met. Report, block, 24-hour review, content removal and account deletion are stated.
- AC-5: met. In-app deletion path and kept anonymised reports are stated.
- AC-6: met. Operator, address, email and free of charge are stated.
- AC-7: met. The list has the required categories and says the date of birth is not stored. The
  "Technical data" paragraph names further stored data, which keeps the page truthful (Kübra to
  confirm, `legal-review.md` open item 2).
- AC-8: met. Stored report fields, message evidence, operator-only visibility and the mail without
  content are stated.
- AC-9: met. All retention values and deletion cases are stated. See note 1 on access logs.
- AC-10: met. netcup, Brevo and Apple with task and location; Expo, no push, no sale, no advertising.
- AC-11: met. OSM and ODbL, source and not recipient, search text neither stored nor logged.
- AC-12: met. Backups, access logs, deletion in the app and by email, rights and complaint.
- AC-13: met. PDPA section with the `OPEN:` comment, also in `legal-review.md`.
- AC-14: met, by the automated check over `infra/site/`.
- AC-15: met. German and English carry the same sections, facts and numbers.
- AC-16: met. Controller, purposes with legal basis, date.
- AC-17: met. Every item is listed. The non-trader and store-label items have no page or section
  because no page makes that statement or the comparison covers the whole policy.
- Out of scope: nothing out of scope found in the pages (no imprint, cookie banner or scripts).

## Documentation checked
- [x] README / onboarding (developer): `npm run test:site` and the website change path are already
  described; nothing new to add
- [x] architecture.md (architect): no structural change
- [x] accessibility.md (tester): not required (project override)
- [x] styleguide.md (ux-designer): no visual change seen in the pages

## Before publishing (Kübra)
1. **Access log retention.** The 7-day promise may not hold with size-based rotation
   (`legal-review.md` open item 1, not verified). Suggested: small infra ticket.
2. **Access log content is understated.** The pages name IP address, time and path; the design says
   the full address including the query string is logged, and the user agent is probably logged too
   (not verified). Suggested: correct both privacy pages in that same ticket. This item is not yet in
   `legal-review.md`.
3. **Backup retention.** `backup.sh` keeps the newest 7 dumps, not 7 days; failed backups would keep
   older data longer. Also not yet in `legal-review.md`.
4. Publish only after the described features are deployed (`legal-review.md` section 4).

## Follow-ups (not reasons for rejection)
- `legal-review.md` is not listed in `docs/index.md`.
- `packages/shared` constants spec still expects `2026-12-draft` (predates this ticket, found by
  reading, not run). Suggested: small bug ticket.

## Reasons for rejection
- none
