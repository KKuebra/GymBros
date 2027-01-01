---
verdict: accepted
---

# Acceptance: GB-041

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted: the test report shows all 29 acceptance criteria and the five listed edge cases passing (467 tests,
0 failed, lint and type check clean), and the review has no blocker.

## Basis and limits
- Accepted on the test report's command evidence (project override). No command was run in this phase.
- The git diff could not be produced in this phase (no shell). Checked instead: the test report, the review, the
  plan, a sample of the source files, and a search showing that no route or feature uses the new components.
- The evidence comes from local Node 25.8.2 (project: Node 26). The test report says Docker validation was not
  run in the test phase, and no Docker result was available here.
- Nothing was run on a device or simulator. No screen uses the kit yet, so users see no change from this ticket.
  The first screen tickets should check the items under "Not checked" in the test report.

## Story fit
The ticket has no story of its own; it provides building blocks for GB-042 to GB-050. "Met" rests on the
component tests listed in the test report.

- AC-1, AC-2 (IconButton): met.
- AC-3 (StatusPill): met. The default icon also changes with the tone, in addition to the colours. Accepted:
  status is then not told by colour alone, and layout and behaviour stay the same.
- AC-4 to AC-6 (SearchField): met. Keeping the keyboard focus after clearing is not proven on a device.
- AC-7 to AC-9 (ListRow): met.
- AC-10 to AC-12 (ActionSheet): met as specified (`Alert.alert` is called with all buttons). On a real Android
  device only three buttons show; see follow-up 1.
- AC-13, AC-14 (ConfirmDialog): met.
- AC-15 to AC-18 (Toast): met, 3,000 ms as in the spec.
- AC-19, AC-20 (RoundButton caption): met.
- AC-21 to AC-23 (CheckboxField links): met in the test renderer; link press on a device not checked.
- AC-24 to AC-27 (TextField): met; emoji input at the 300 limit on a device not checked.
- AC-28 (Button): met.
- AC-29 (cross-cutting): met. Tests and lint exit 0, no new dependency. `format:check` fails repo-wide and also
  lists files of this ticket; it is not part of the criterion.
- Edge cases: all five covered. Wrapping is shown only by the missing line limits and fixed heights.
- Out of scope: no screen, route or feature uses the new components; nothing out of scope was found.

## Documentation checked
- [x] README / onboarding (developer): no update needed, no new command, variable or setup step
- [x] architecture.md (architect): no update needed, the `shared/ui` levels and `shared/lib` are already listed
- [x] accessibility.md (tester): not required (project override 2026-12-14)
- [ ] styleguide.md consistent with the change (ux-designer): **not consistent**, see follow-up 2. Not a reason
  to reject: the code follows the approved spec, and the developer does not own this file.

## Follow-ups (not blocking)
1. **Before any Android release:** action sheets with three or more items lose the cancel button or items.
   Proposed as a backlog item when Android is planned (B-18: "Android later").
2. **ux-designer, styleguide:** §12.5 says the toast stays 4 s, spec and code say 3 s (recommendation: change
   the styleguide to 3 s). The §12.5 visual rules for ActionSheet and ConfirmDialog describe custom surfaces,
   while the spec uses the native iOS ones (recommendation: mark them as native). §10 still says no shared
   components exist.
3. **Screen tickets (GB-042 to GB-050):** on tab screens the toast covers the tab bar; a toast shown while a
   modal is open is not visible; check long `ListRow` values so the label stays readable.
4. **Developer, next change in these files:** run Prettier on the files of this ticket.

## Reasons for rejection
- None.
