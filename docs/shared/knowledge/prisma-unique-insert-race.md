# Parallel inserts on a unique column (Prisma `P2002`)

## Question
Two requests check "does this row exist?" at the same time and both try to insert. How do we avoid
a `500` without a lock?

## Answer
- The losing `create` throws `Prisma.PrismaClientKnownRequestError` with `code === "P2002"`
  (unique violation). Import `Prisma` from the generated client:
  `import { Prisma } from "../../database/generated/prisma/client";`.
- Catch it **in the repository** and return a neutral value (`undefined`). Rethrow every other
  error. Prisma stays in the repository, and the service needs no Prisma types:

  ```ts
  async createUser(user: NewUser): Promise<string | undefined> {
    try { /* prisma.user.create … */ }
    catch (error) {
      if (isUniqueViolation(error)) return undefined;
      throw error;
    }
  }
  ```

- In the service, on `undefined`, re-read the row and continue as if it had existed from the start.
  For sign-up this goes through `registerOverExisting` in `AuthService`. If the re-read finds
  nothing, throw. That is a real inconsistency, so do not paper over it.
- Side effect for sign-up: the loser takes the "replace unverified" branch. It overwrites the
  winner's password, locale and code. The winner's mail can then hold a code that is no longer
  valid. This is the existing replace rule and was accepted in GB-032. Change it only with a
  spec change.

## Where it applies
- `apps/api/src/modules/auth/auth.repository.ts` (`createUser`), `auth.service.ts` (`registerUnverified`).
- Any other "check, then insert" path on a unique column.

## Source
- Prisma error reference, code `P2002`: https://www.prisma.io/docs/orm/reference/error-reference#p2002
- GB-032 review, note 1; test `auth/__tests__/auth.service.spec.ts` ("parallel sign-up").

_Last confirmed: 2026-12-28 in GB-032_
