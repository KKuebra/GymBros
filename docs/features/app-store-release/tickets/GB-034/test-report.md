---
passed: 1054
failed: 0
---

# Test report: GB-034

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
All acceptance criteria pass; 1054 tests green (331 API unit, 467 mobile unit, 13 shared, 243 API
integration), with two findings outside the ACs listed as notes.

Run evidence: [evidence.md](evidence.md).

## Acceptance criteria
Files are in `apps/api/test/` unless a path is given. "errors" = `account-deletion-errors.integration-spec.ts`,
"data" = `account-deletion.integration-spec.ts`, "tester" = `account-deletion-tester.integration-spec.ts` (new).

| AC | Test | Result |
|---|---|---|
| AC-1 | data::"AC-1: …" (3 tests: fixture complete, `204` with no rows and files, shared match gone) | pass |
| AC-2 | data::"AC-2: …" (2 tests); tester::"AC-2: the member leaves the deck and matches that showed it before" | pass |
| AC-3 | data::"AC-3: the email can sign up again and starts empty" | pass |
| AC-4 | errors::"AC-4: refuses a wrong password and deletes nothing" | pass |
| AC-5 | errors::"AC-5: …"; `src/modules/account/__tests__/delete-account-dto.spec.ts`; tester::"AC-5: …" (128/129 code points over HTTP, malformed JSON) | pass |
| AC-6 | errors::"AC-6: authentication" (2 tests, incl. route enumeration) | pass |
| AC-7 | data::"AC-7: the same request again answers 401" | pass |
| AC-8 | data::"AC-8: two parallel requests answer one 204 and one 401" | pass |
| AC-9 | errors::"AC-9: limits to 5 requests …"; tester::"AC-9: still limits shortly before the window ends" | pass |
| AC-10 | errors::"AC-10: answers 204 and logs the event when the files cannot be removed" | pass |
| AC-11 | errors::"AC-11: a database error during the transaction" (real trigger, rollback checked) | pass |
| AC-12 | `user-foreign-keys.integration-spec.ts`::"AC-12: …" (prints 14 constraint names); tester::"AC-12/AC-13: the catalog guard reports a real unsafe foreign key" | pass |
| AC-13 | `user-foreign-keys.integration-spec.ts`::"AC-13: …" (GB-035 not merged); tester::"AC-12/AC-13 …" (real `reports` table inside a rolled-back transaction) | pass |
| AC-14 | data::"AC-14: …"; errors::"AC-14: …"; tester::"AC-14: …" | pass |
| AC-15 | `ops-user-deletion.integration-spec.ts`::"AC-15: …"; `src/database/ops/__tests__/delete-user-args.spec.ts`; tester::"AC-15: --confirm on a fully populated account equals AC-1"; real CLI run (evidence.md) | pass |
| AC-16 | data::"AC-16: ends the sessions on other devices too" | pass |
| AC-17 | data::"AC-17: keeps every other row and file of the partner unchanged" | pass |
| AC-18 | `npm run lint`, `npm test`, `npm run test:integration -w @gymbro/api` all exit 0; the implement commit adds no dependency, migration or environment variable | pass |

## Coverage
- Function and edge cases: every row of the spec's edge-case table that belongs to this ticket is
  covered. The report case is GB-035/GB-037. "User is in a Wellpass state" has no dedicated test;
  the deletion has no branch on it and the membership row goes by cascade.
  Performance: 52–65 ms per deletion in four runs (bound 5 s); this is not a p95 measurement.
- **Accepted limitation (spec):** if the process dies between the commit and the file removal,
  `<MEDIA_ROOT>/<userId>` stays and needs a one-off manual cleanup. Not tested.
- Regression: full API, mobile and shared suites green; `lint` green. The website checks
  (`test:site`) were not run (untouched by this ticket, not part of AC-18).
- Integration / E2E: supertest against real PostgreSQL covers the flow. The built CLI was run for
  dry run, confirm, unknown e-mail and missing flag. The deletion specs ran three extra times
  without a failure. No app E2E: the screens are GB-044.
- Accessibility (frontend): not applicable, no UI change. `docs/accessibility.md` unchanged.
- Basic security: no token, expired and malformed token give `401`; `userId` in the body is
  refused; rate limit holds; `500` carries no detail; responses and captured log lines contain no
  e-mail, password, hash, token, name or message text.

## Failures
- None.

## Notes (outside the ACs, not a reason to return)
1. **`500` when someone swipes on an account while it is being deleted.** Reproduce: A sends
   `POST /v1/me/deletion`; 20–60 ms later C sends `POST /v1/swipes {targetUserId: A,
   decision: "like"}`. Expected `404` (or `201` before the delete). Seen in six rounds: swipe
   `201` twice, `404` three times, `500` once. Likely cause (inferred, stack not inspected): the
   insert hits the foreign key after the user row is gone. No data is left over from the deletion
   (`204` in all rounds). Messages sent in the same window answered `201` or `404`.
2. **Deletion fails with `500` if another member's membership points at the deleted user's pending
   gym.** Reproduce: A has a pending gym (inserted by SQL); B sends
   `PUT /v1/me/gym-membership {gymId}` with it (`200` today); A deletes the account: `500`.
   No API creates pending gyms yet, and GB-029 FR-15 restricts them to their creator, so this is
   not reachable now. It stays reachable if a pending gym gets a foreign member another way.
3. The developer's deck assertion for AC-2 could not fail: the partner had already swiped on A.
   The new tester test uses an undecided third member.
4. Review note on the 5 s transaction timeout: not reproduced. One account with 200,000 short
   messages was deleted with `204` in 248 ms on the local container.
5. The review note on a photo upload running during the deletion was not tested.
