# Writing in several modules in one transaction

> Knowledge entry. Learned in GB-035 (blocking). Decision behind it:
> [ADR 2027-01-01](../decisions/2027-01-01-cross-module-transactions.md).

## Question
How do we use `TransactionRunner`, and what goes wrong easily inside a transaction?

## Answer

**Using it:** inject `TransactionRunner` (`DatabaseModule` is global) and pass `tx` on to every
write. Example: `blocks/blocks.service.ts`.

```ts
await this.transactions.run(async (tx) => {
  await this.records.add(blockerId, blockedId, tx);
  await this.contact.erase(blockerId, blockedId, tx);
});
```

**Pitfalls**
- **A forgotten `tx` is silent.** `tx` is optional and repositories use `tx ?? this.prisma`, so a
  call without it compiles, runs outside the transaction and is not rolled back. Only a rollback
  test finds this.
- **A caught database error does not save the transaction.** After a failed statement PostgreSQL
  rejects everything else in that transaction (SQLSTATE `25P02`). A repository may translate
  `P2003` or `P2002` into a neutral value, but the service must then throw, as
  `BlockRecordsService.add` does with `NotFoundError`. "Catch, re-read, continue" from
  [prisma-unique-insert-race.md](prisma-unique-insert-race.md) works only outside a transaction.
- **For idempotent inserts** use `createMany({ data: [row], skipDuplicates: true })`
  (`ON CONFLICT DO NOTHING`): no error, and the existing row stays unchanged. It does not skip
  foreign-key violations; those still raise `P2003`.
- **Pair lock:** creating and deleting a match of two users takes an advisory lock on the sorted,
  colon-joined ids (`MatchRepository.lockPair`). The key is text, so ids must be lower-case.
  `@IsUUID` accepts upper case; lower-case ids from the URL in the service before comparing or
  locking.

**Testing**
- Rollback: `jest.spyOn(app.get(SomeRepository), "method").mockRejectedValueOnce(...)`, then check
  the rows of **all** modules. Inject the error into a late step, otherwise nothing has been
  written yet that could be rolled back. Do it once per later step.
- Concurrency: send the calls with `Promise.all` over several rounds. GB-035 runs 10 rounds of four
  parallel mutual and double blocks.

## Where it applies
- `apps/api/src/database/transaction.ts` and every service that writes through several modules
- `apps/api/test/blocks.integration-spec.ts`, `blocks-acceptance.integration-spec.ts` (AC-18)

## Source
- GB-035 plan and test report
- PostgreSQL error codes: https://www.postgresql.org/docs/current/errcodes-appendix.html

_Last confirmed: 2027-01-01 in GB-035_
