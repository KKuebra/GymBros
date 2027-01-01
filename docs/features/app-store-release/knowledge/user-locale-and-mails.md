# User locale and localized mails

## Question
Which locale does each mail use, where does the locale live in the API, and what must change to
add a language?

## Answer
**Which locale a mail uses (enumeration-safe):**

| Situation | Locale used |
|---|---|
| Sign-up, new or replaced unverified account | locale of the **request** (`de` if absent); stored on the user |
| Sign-up with the email of a **verified** account ("already registered") | **stored** locale; the request's locale is dropped and stored nowhere |
| Resend code | **stored** locale |
| Accounts from before GB-032 | `de` (migration default) |

- The stored locale is read in the existing `findUserByEmail` query. The "already registered"
  branch therefore makes no extra DB round trip, and its timing stays the same as for new emails
  (FR-8). Keep it that way when you touch this path.
- The locale is never logged and never returned. Logs stay `mail_send_failed template=<name>`.

**Where it lives:**
- `packages/shared/src/constants/gym-catalog.ts`: `SUPPORTED_LOCALES`, `AppLocale` (contract only).
  Until GB-042, `contracts/account.ts` exported the same names. `src/index.ts` re-exports both files with
  `export *`, which makes duplicate names ambiguous. Search `packages/shared/src` before adding a name.
- `apps/api/src/common/locale/app-locale.ts`: `DEFAULT_LOCALE` and `toAppLocale()`. It sits in
  `common/` because `auth` (repository) and `account` both need it. The default is an API rule,
  so it is not in `shared`.
- `apps/api/src/modules/account/mail/templates.ts`: one `Record<AppLocale, …>` per mail.

**Adding a language (for example `th`):**
1. Add it to `SUPPORTED_LOCALES`. The `Record<AppLocale, …>` in `templates.ts` then fails to
   compile until every mail has the text. This is intended.
2. Write a migration that replaces the CHECK constraint `users_locale_check`. The constraint is
   hand-written SQL in `20261228090000_user_locale` and not in `schema.prisma`, so Prisma will not
   generate the change.
3. Extend the tests: `templates.spec.ts`, `sign-up-dto.spec.ts`, `app-locale.spec.ts`.

**Test pitfall:** the AC-12 log check in `apps/api/test/user-locale.integration-spec.ts`
matches `/\blocale\b|\b(de|en)\b/i` on every captured log line. An unrelated Nest or Prisma
line with the word "de" or "en" makes it fail. If it flakes, narrow it to the exact values
`locale=de` / `locale=en`. Do not delete it.

## Where it applies
- `account.service.ts`, `verification.service.ts`, `auth.service.ts`, `auth.repository.ts`, mail templates.
- GB-043 (app sends `locale`), GB-037 (moderation mail is always English and does not use this column).

## Source
- ADR `docs/shared/decisions/2026-12-28-app-language-and-user-locale.md`; `design.md` §3.6, §6.2, §8.
- GB-032 spec FR-3 to FR-5, review note 2.
- GB-042 `review.md` (duplicate export in `packages/shared`).

_Last confirmed: 2026-12-28 in GB-032; location of `SUPPORTED_LOCALES` 2027-01-01 in GB-042_
