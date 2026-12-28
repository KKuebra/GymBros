---
verdict: accepted   # accepted | rejected
---

# Acceptance: GB-032

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted: all 13 acceptance criteria have code and named tests, and nothing out of scope was built. No test command was executed in the test phase, so this rests on reading and on the project override.

## Story fit
- AC-1 (EN sign-up gets the English mail, stored `en`): met by code and test. The request locale goes into the mail and the user row. Not executed.
- AC-2 (`de` and absent give the German mail, stored `de`): met by code and test. Not executed.
- AC-3 (templates match the table, "GymBro" only): met. The tester compared all four templates with the spec table and they are identical.
- AC-4 (invalid locale gives 400 `INVALID_VALUE`): met by DTO validation and tests. `null` is rejected. Not executed.
- AC-5 / AC-6 (already-registered mail uses the stored locale): met by code and test. The request locale is ignored and the response is unchanged. Not executed.
- AC-7 (resend uses the stored locale): met by code and test. Not executed.
- AC-8 (replacing an unverified account takes the new locale): met by code and test. Not executed.
- AC-9 (migration): met. I read the migration: `locale TEXT NOT NULL DEFAULT 'de'` plus `CHECK (locale IN ('de','en'))`. Existing rows get `de`.
- AC-10 (no enumeration): met by code and test. The locale is read in the existing user query and is never in a response. Not executed.
- AC-11 (`MAIL_FROM` name): met. I checked `environment.ts`, both `.env.example` files and `docker-compose.prod.yml`. All say `GymBro <no-reply@…>`, and the tester's grep found no "GymBros".
- AC-12 (no locale in logs): met by code and test. The review and the test report both note that the log-spy regex could flake.
- AC-13 (lint, unit and integration tests exit 0): **not verified in this run.** Per the project override this is a note, not a rejection, as long as the Docker validation of the clan run passed.
- Out of scope respected: the diff has no app-side `locale` sending, no moderation mail, no `PUT /v1/me/locale` and no Thai mails. The shared type only gained the optional `locale`.

## Documentation checked
- [x] README / onboarding: no change needed. No new command or environment variable, and `.env.example` is updated.
- [x] architecture.md: no structural change. A column and a small `common/locale` helper fit the existing layers, and the ADR `2026-12-28-app-language-and-user-locale` and `design.md` already describe it.
- [x] accessibility.md: not applicable (backend only; project override).
- [x] styleguide.md: not applicable (no UI).

## Reasons for rejection
- None.

## Notes for Kübra
- The Docker validation result must confirm AC-13 (lint, unit, integration) before the merge. The test report has no command evidence.
- If the AC-12 log assertion flakes, narrow it to `locale=de` / `locale=en` (review note 2).
