---
verdict: accepted   # accepted | rejected
---

# Acceptance: GB-033

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted: the review found no blocker, and the tests cover every AC, as far as a read-through of the spec, review and test report shows. Nothing out of scope was built. The tester could not run the commands, so the Docker `validate` run is the evidence.

## Story fit
- AC-1 to AC-3: met by the tests (reviewed, not executed). `GET /v1/me` returns `termsAcceptanceRequired`, and `PUT /v1/me/terms-acceptance` stores the version and the clock time and answers `204`.
- AC-4: met by the tests. A repeat answers `204` and keeps the first acceptance time.
- AC-5, AC-6: met by the tests. Wrong versions give `TERMS_VERSION_OUTDATED`, missing or blank values give `REQUIRED`, and unknown fields give `UNKNOWN_FIELD`.
- AC-7: met for the 401 cases and the own-row check. The "route-enumeration test" named in the AC does not exist in the repo. The tester logged this as a note, and under the project override it is not a reason to reject.
- AC-8: met by the tests. Sign-up accepts `2027-01` and the legacy `2026-12-draft`, and legacy users then get `termsAcceptanceRequired: true`.
- AC-9: met by the tests. A legacy user gets no `403` from other endpoints.
- AC-10: met. The constant is `2027-01`, and the grep found the literal only in `packages/shared`.
- AC-11: met by the tests. One atomic `updateMany` handles parallel requests.
- AC-12: met by the tests. No migration touches `users.terms_version`.
- AC-13: met by the tests. One `terms_accepted` event with the user id is logged, with no body.
- AC-14: not evidenced by the tester, because no command could be run in that phase. The project override says to accept if the Docker `validate` run passed, and the review and test report both depend on it. **Kübra should check that the validate run is green before merging.**

Out of scope, not built: no 403 gate, no history table, no app screen, no new column, package or environment variable.

## Documentation checked
- [x] README / onboarding: no change needed. No new command, variable or setup step. The new endpoint is not listed in any README or `docs/*.md`, and I found no place where API endpoints are listed by hand.
- [x] architecture.md: no change needed. No new module, table or layer. The `account` module reaches `users` through the existing exported `AuthService`.
- [x] accessibility.md: not applicable. This ticket has no UI, and accessibility is not a requirement in this project.
- [x] styleguide.md: not applicable. This ticket has no UI.

## Notes (not reasons for rejection)
- Six older integration specs still sign up with the literal `"2026-12-draft"` instead of the constant, so FR-1 is only partly met for fixtures. The legacy rule keeps them valid, and GB-052 removes the legacy version.
- Review note: the controller composes two services with `Promise.all`. Move this into a service if `GET /v1/me` grows.

## Reasons for rejection
none
