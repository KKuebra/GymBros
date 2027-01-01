---
verdict: accepted
---

# Acceptance: GB-042

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted: the app speaks of training requests and training partners, shows "Anfragen" with a barbell
icon and captioned deck buttons, and is named "GymBro" in its texts; the logo images are still open.

## Basis
- Test report (commit `0b09d95` plus the tester's new tests, uncommitted at test time): mobile
  71 suites / 569 tests passed, mobile lint exit 0.
- Review: no blockers.
- Own reading of `de.json`, `app.json`, the deck buttons, profile detail and received requests view.
  No git command was available in this phase, so the branch diff itself was not read; the scope
  check relies on the files above, the plan and the review.
- Nothing was run in this phase and nothing was checked on a device.

## Story fit
"Test" means the criterion is accepted on the passing tests named in the test report.

- AC-1: met. Tab labels in `de.json` and barbell icons in the tab layout; badge by test.
- AC-2: met. Test (icon-name scan).
- AC-3: met. No "like", "match" or "Geliked" in any `de.json` value.
- AC-4: met. Both captions are set on the round buttons.
- AC-5: met. Stamp and tutorial title read "Lass uns trainieren"; "NOPE" unchanged.
- AC-6: met. Text in `de.json`; behaviour by test.
- AC-7: met. Text in `de.json`; shown, hidden and several sports by test.
- AC-8: met. Text and test.
- AC-9 to AC-13: met. Texts in `de.json` match the spec; screen states by test.
- AC-14, AC-15: met. Dialog texts and toast text match; dialog, withdraw call and toast by test.
- AC-16: met. Both load-error texts match; retry by test.
- AC-17 to AC-19: met. Texts match; behaviour by test.
- AC-20: met. Permission, under-18 and birth date texts read "GymBro"; scan for "GymBros" by test.
- AC-21: met. `app.json` name and `common.appName` are "GymBro".
- AC-22: met. Mobile lint and tests passed, on Node 25.8.2 instead of the required 26 (note below).

Out of scope: nothing found. The P8 and P9 strings ("NOPE", "Swipen", "Zum Swipen",
"Swipe-Filter", "Weiter swipen") are unchanged.

## Documentation checked
- [x] README / onboarding: no new setup step or command, no update needed (developer)
- [x] architecture.md: no structural change (architect); old product name, see note 4
- [x] accessibility.md: not required (project override of 2026-12-14)
- [x] styleguide.md covers the change in v1.12, section 12 (ux-designer); old passages, see note 4

## Reasons for rejection
- none

## Notes (not reasons for rejection)
1. **Before the store screenshots:** icon, splash and logo images still say "GYMBROS". The spec covers
   text only, but story AC-5 and AC-6 are not fully reached until Kübra supplies "GYMBRO" logo files.
   This belongs to B-16 (store listing, icon) and needs a small follow-up ticket; no new backlog row.
2. **Profile detail of a received request:** its buttons read "Lass uns trainieren" / "Überspringen",
   while the list reads "Zusagen" / "Nicht jetzt". The approved preview also shows "Lass uns
   trainieren" on the profile detail, so this is accepted.
3. **Evidence:** the run used Node 25.8.2 and the Docker run was refused. The test report also records
   one API lint error and one outdated `packages/shared` test, both in files this branch does not
   change. They may turn the MR checks red and should be fixed separately.
4. **Knowledge phase:** `styleguide.md` still has "GymBros", "Geliked" and "liken" in older passages
   (header, components table, tab bar). The headers of `architecture.md` also say "GymBros".
5. **Manual checks for Kübra on a device:** the list in the test report (toast above the tab bar,
   captions and stamp at 320 dp, requests grid, long names, permission texts in a new native build).
