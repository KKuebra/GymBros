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

**When this is not enough: use a lock (GB-029).** Catching `P2002` solves only the duplicate. With a
limit on top ("at most 3 pending per user"), two parallel *different* inserts both count 2 and both
pass; the unique index does not stop that. Run check and insert in one interactive transaction that
first takes an advisory lock on the user:

```ts
await this.prisma.$transaction(async (tx) => {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;
  return work(tx); // duplicate lookup, count, insert: all through tx
});
```

- Use `$executeRaw`, not `$queryRaw`: the function returns `void`, which `$queryRaw` cannot read.
- The lock ends with the transaction. Use only `tx` inside; `this.prisma` would run outside it.
- Advisory lock keys are shared by the whole database. Gym creation locks the plain user id, match
  creation `<low>:<high>`. Give a new per-user lock a prefix in its key, otherwise unrelated
  features wait for each other.
- Keep the unique index as a backstop and test both races: identical requests, and different
  requests just below the limit (`test/gym-create.integration-spec.ts`).

## Where it applies
- `apps/api/src/modules/auth/auth.repository.ts` (`createUser`), `auth.service.ts` (`registerUnverified`).
- Any other "check, then insert" path on a unique column.
- Lock variant: `gym-list/gym-submission.repository.ts`, `match-chat/match.repository.ts`.

## Source
- Prisma error reference, code `P2002`: https://www.prisma.io/docs/orm/reference/error-reference#p2002
- GB-032 review, note 1; test `auth/__tests__/auth.service.spec.ts` ("parallel sign-up").
- GB-029 plan ("Create", "Decisions").

_Last confirmed: 2027-01-01 in GB-029_
