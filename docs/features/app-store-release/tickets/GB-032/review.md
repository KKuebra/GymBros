---
blocker: 0   # must be fixed before the tester sees it
note: 2      # worth knowing, does not block
---

# Review: GB-032

> Written by the software-architect in the review phase.

## Verdict
Clean: all 13 acceptance criteria have code and tests, layers and the ADR are respected, and the parallel sign-up case is handled without a `500`.

## Blockers
None.

## Notes
- `apps/api/src/modules/auth/auth.service.ts:131-137` — The parallel sign-up fallback (`createUser` returns `undefined` on `P2002`, then re-read and replace) works. The loser of the race overwrites the winner's password and issues a new code, so the winner's mail can carry a code that is no longer valid. This is the existing "replace unverified" rule and the spec accepts "one account, winner's locale", so it is not a defect of this ticket → if it matters later, document it in `docs/features/app-store-release/` knowledge. No code change now.
- `apps/api/test/user-locale.integration-spec.ts:289-300` — The AC-12 check `expect(line).not.toMatch(/\blocale\b|\b(de|en)\b/i)` can fail when an unrelated log line contains the word "en" or "de", for example a Nest or Prisma message. It also depends on running after the other tests of the file → if it flakes, narrow it to the `mail_send_failed` and sign-up lines, or assert on the exact forbidden values `locale=de` and `locale=en`.

## Checked
- [x] Every acceptance criterion is implemented
  - Templates, DTO validation (`null` rejected via `@ValidateIf`), request vs stored locale routing, migration with CHECK and constant default, `MAIL_FROM` in all four places, and the brand-name grep test.
  - The `users.locale` column is read in the existing `findUserByEmail` query, so no extra round trip appears on one branch only (FR-8).
- [x] Architecture and layer boundaries respected
  - Prisma is used only in the repository.
  - `shared` holds constants and types only. `DEFAULT_LOCALE` and `toAppLocale` live in `common/locale`.
  - `account` uses `AuthService`, not the repository.
- [x] Error handling, input validation, no secrets in code
  - The locale is never logged and never returned.
  - The `already-verified` outcome ignores the request locale.
- [x] Tests cover the change
  - Unit: templates, DTO, locale guard, `AccountService`, `AuthService`, config and brand name.
  - Integration: `user-locale.integration-spec.ts` covers AC-1, AC-2, AC-4 to AC-10 and AC-12.
- [ ] Lint rules (function length, complexity) hold
  - **Not run.** The worktree has no `node_modules`, so `eslint`, `jest` and `tsc` are missing.
  - By reading, the functions are short, and the new `common/locale` import in `auth` and `database/seed` should pass the boundary rules. The Docker validation (AC-13) must confirm it.
