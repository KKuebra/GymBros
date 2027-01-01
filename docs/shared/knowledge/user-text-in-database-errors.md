# Keeping user text out of logs when a database query fails

> Knowledge entry. Learned in GB-029 (search text and gym names must never be logged).

## Question
We never log request bodies. How can user text still reach the log, and how do we prevent and test
it?

## Answer
- **The leak:** `ProblemDetailsFilter` logs the stack of every `500`. A stack starts with the error
  message, and a Prisma or driver message can repeat query arguments.
- **The fix in GB-029:** wrap the repository call in `withoutQueryData(() => …)`
  (`apps/api/src/modules/gym-list/without-query-data.ts`). A `DomainError` passes through; anything
  else becomes a new `Error("gym_query_failed name=<name> code=<code>")`.
- **Do not set `cause`** and do not copy the original message or stack: each can carry the text.
- **Wrap the whole `$transaction`**, not only single queries inside it.
- **Price:** the log shows neither the original stack nor the database message, and for raw queries
  the Prisma code does not say which database error occurred. If this hampers debugging, review
  note 2 of GB-029 suggests keeping the frame lines or an allowlisted SQLSTATE.
- **Reuse:** the helper is local to `gym-list` and its message says `gym_`. If another module needs
  it (chat messages, report comments), move it to `common/` instead of copying it.
- **Use `POST` for searches** with sensitive text: a query string ends up in URLs and access logs.

**Testing:** set a capturing `LoggerService` with `app.useLogger(logger)` and force the failure with
an error that contains the secret:

```ts
jest.spyOn(prisma, "$queryRaw").mockRejectedValueOnce(new Error(`query failed: ${secret}`));
```

Also assert that an expected line (`gym_query_failed`) **is** in the output. Otherwise the test also
passes when nothing was captured at all. Cover `400`, `429`, malformed JSON and `413` too.

## Where it applies
- Every repository call whose arguments are user text: search, names, messages, comments
- `apps/api/src/common/problem/problem-details.filter.ts`

## Source
- GB-029 plan ("No user text in logs"), review note 2
- `apps/api/test/gym-search.integration-spec.ts` (AC-11), `gym-create.integration-spec.ts` (AC-22),
  `gym-edge-cases.integration-spec.ts` (odd request bodies)

_Last confirmed: 2027-01-01 in GB-029_
