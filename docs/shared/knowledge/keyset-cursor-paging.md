# Keyset paging with the opaque cursor

> Knowledge entry. Learned in GB-035 (`GET /v1/me/blocks`).

## Question
How does a list endpoint page with `limit` and `cursor`, and where can it skip rows or fail?

## Answer
- **Helper:** `encodeCursor` / `decodeCursor(value, field)` in
  `apps/api/src/modules/match-chat/domain/cursor.ts` (base64url of `{t, id}`). Chat and `blocks`
  share it, so a change affects both. The GB-035 review suggests moving it to
  `common/pagination/` when another list needs it.
- **Precision:** the cursor holds milliseconds, `timestamptz` holds microseconds. With a database
  default (`now()`) the cursor is rounded down and rows can be skipped or repeated. Write the sort
  column from the injected `Clock`, which also has millisecond precision.
- **Ties:** sort by time **and** id, and use both in the keyset condition. The comparison must match
  each sort direction. For `created_at DESC, blocked_id ASC` that is "older, or same time and
  greater id"; a row comparison `(a, b) < (…)` fits only if both columns sort the same way.
- **Next page:** fetch `limit + 1` rows; `nextCursor` comes from the last row that is returned, not
  from the extra one.
- **The cursor is client input:** always filter by the caller as well, so a foreign cursor shows
  nothing.
- **Open bug:** `decodeCursor` accepts every date JavaScript can parse. A crafted cursor with the
  year `-200000` passes and PostgreSQL answers `22009`, so the client gets `500` instead of
  `400 INVALID_VALUE`. No data leaks and the app never sends such a cursor. Seen on
  `/v1/me/blocks`; chat uses the same decoder but was not probed. The acceptance report proposes a
  bug ticket. The `probe:` test in `blocks-acceptance.integration-spec.ts` only prints the status
  and does not guard this.

## Where it applies
- `apps/api/src/modules/blocks/block-list.service.ts`, `safety/blocks.repository.ts`
- `apps/api/src/modules/match-chat/` (match list, messages) and every new paged list

## Source
- GB-035 plan, review (note 3), test report (N1), acceptance (follow-up 1)

_Last confirmed: 2027-01-01 in GB-035_
