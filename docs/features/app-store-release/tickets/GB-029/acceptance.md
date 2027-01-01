---
verdict: accepted
---

# Acceptance: GB-029

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted: the API parts of gym search and gym creation do what was agreed, backed by the test report's
command evidence (lint, unit and integration tests green, 0 failures); one point on FR-14 needs Kübra's
decision at merge.

## Story fit
API parts only; the screens follow in GB-046 and GB-047.

- AC-1: met — search by name or city finds the expected DE and TH gyms.
- AC-2: met — every word must match, case does not matter.
- AC-3: met — `%`, `_` and `\` are ordinary characters.
- AC-4: met — SQL in the query is treated as text.
- AC-5: met — invalid input gets the agreed error codes. For the extra field the error names
  `limit`, not `query`; this follows FR-1.
- AC-6: met — only the first five words count.
- AC-7: met — own pending gyms are visible; others' pending and hidden gyms are not.
- AC-8: met — at most 20 results, stable order, prefix matches first.
- AC-9: met — no match gives an empty list.
- AC-10: met — 60 searches per minute and user.
- AC-11: met — the search text appears in no captured application log.
- AC-12: met — both new endpoints require sign-in.
- AC-13: met — fast enough with 10,000 gyms (measured locally with one client, not in production).
- AC-14: met — a new gym is pending and the membership stays unchanged.
- AC-15: met — all field errors are reported together, nothing is created.
- AC-16: met — length and character rules hold; Thai script and emoji work.
- AC-17: met — sending the same gym again returns the existing one.
- AC-18: met — another country or another user gets a separate gym.
- AC-19: met — a fourth pending gym is refused with `PENDING_GYM_LIMIT`.
- AC-20: met — parallel double submit creates one gym.
- AC-21: met — 5 creates per 24 hours and user.
- AC-22: met — name and city are not logged.
- AC-23: met — the own pending gym can be chosen.
- AC-24: met — foreign pending, hidden and unknown gyms are refused; the membership stays.
- AC-25: met — changing to a gym found by search works.
- AC-26: met — the old list returns only curated gyms. It keeps the `{ items }` wrapper that the app
  reads (`Gym[]` in the spec means the items).
- AC-27: met — lint, unit tests (API, mobile, shared) and integration tests pass.

Scope: nothing out of scope found (no approval or merge functions, no app screens, no new limiter, old
list and `locationLabel` kept). This rests on the review and on reading the module and its usages; the
raw branch diff could not be produced in this phase (no shell).

## Documentation checked
- [x] README / onboarding: no change needed (no new setup step, command or variable)
- [x] architecture.md: no change needed (same module, no migration)
- [x] accessibility.md: not applicable (no UI; project override 2026-12-14)
- [x] styleguide.md: not applicable (no UI)
- [x] `docs/shared/prototype/api.md` describes both new endpoints, the membership rule and the
  deprecation

## Notes for the merge request
- **FR-14 (decide at merge):** creates rejected with field errors or `409` also count towards the 5 per
  24 hours. FR-14 says "passes authentication and validation of the JSON", which can also be read as
  "field errors do not count". No acceptance criterion covers it. Recommendation: keep the current
  behaviour and correct the wording of FR-14. The app stops empty fields before sending (GB-047 AC-3)
  and limits the length (GB-047 AC-4), so members should rarely hit this; changing it would mean
  changing the shared limiter.
- Open follow-up for the knowledge phase: `knowledge/gym-catalog-schema.md` still tells GB-029 to map
  `23505` to a conflict (review note 5).
- The diff also removes a duplicate `SUPPORTED_LOCALES` / `AppLocale` definition in
  `packages/shared` (review note 4); mention it in the MR description.

## Reasons for rejection
- none
