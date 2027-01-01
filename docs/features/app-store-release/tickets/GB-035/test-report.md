---
passed: 1113
failed: 0
---

# Test report: GB-035

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
All acceptance criteria and listed edge cases pass; one finding outside them (a crafted cursor
answers `500`, note N1) is worth fixing.

Tested commit: `ebc3d68` plus the untracked test file `apps/api/test/blocks-acceptance.integration-spec.ts`.
Environment: validation container (`node:26`, v26.15.1, `postgres:18`), own database, dropped afterwards.

| Command | Result |
|---|---|
| `npm ci` | exit 0 |
| `npm run db:migrate:deploy -w @gymbro/api` | exit 0 |
| `npm test` (all workspaces) | exit 0: api 326, mobile 467, shared 13 |
| `npm run lint` (all workspaces) | exit 0 |
| `npm run test:integration -w @gymbro/api` | exit 0: 24 suites, 307 tests |
| `npm run build` | exit 0 |

`passed` = 326 + 467 + 13 + 307 tests.

## Acceptance criteria
Files are in `apps/api/test/` unless a path is given. `blocks-acceptance` is the file added in this phase.

| AC | Test | Result |
|---|---|---|
| AC-1 | `safety-constraints::creates the five safety tables`, `blocks and hides`, `reports`, `report messages` | pass |
| AC-2 | `safety-constraints::deleting accounts and reports` | pass |
| AC-3 | `safety-migration` (3 tests) | pass |
| AC-4 | `blocks::stores the block and deletes match, messages and decisions` | pass |
| AC-5 | `blocks::hides both from each other everywhere`, `hides requests even if a decision row exists`; `blocks-acceptance::hides a match that exists despite the block`, `hides the profile photos` | pass |
| AC-6 | `blocks::does not tell the blocked person` | pass |
| AC-7 | `blocks::keeps the first block when repeated` | pass |
| AC-8 | `blocks::rejects a malformed, own or unknown id`; `blocks-acceptance::treats ids case-insensitively` | pass |
| AC-9 | `blocks::makes the two new to each other again`, `answers 204 when there is no block` | pass |
| AC-10 | `blocks::keeps both hidden until both unblocked` | pass |
| AC-11 | `blocks::lists the blocked people newest first, in pages`, `pages through blocks of the same instant` | pass |
| AC-12 | `blocks::is empty without blocks` | pass |
| AC-13 | `blocks::rejects %s=%s`, `accepts limit 100`; `blocks-acceptance::rejects ?…` (9 cases) | pass |
| AC-14 | `blocks::never shows who blocked the caller`; `blocks-acceptance::does not show another person's blocks through their cursor` | pass |
| AC-15 | `blocks::shows an empty name for a person without profile` | pass |
| AC-16 | `blocks::answers %s with 401`, `never removes another user's block`; `route-protection`; `blocks-acceptance::ignores a foreign blocker id` | pass |
| AC-17 | `blocks::allows 30 blocks per hour and user` | pass |
| AC-18 | `blocks::changes nothing when deleting the match fails`; `blocks-acceptance::restores the deleted match when the decision deletion fails` | pass |
| AC-19 | `blocks::works together with an earlier or later report` | pass |
| AC-20 | `exclusions::hidden people` | pass |
| AC-21 | `exclusions::collects hidden posts and messages` | pass |
| AC-22 | `exclusions::match with a hidden partner` | pass |
| AC-23 | `blocks::answers a swipe like one toward a person out of scope` | pass |
| AC-24 | `exclusions::returns the user id of match partner and feed author` | pass |
| AC-25 | Full integration run; the diff changes no visibility, swipe, match-chat or training-posts test | pass |
| AC-26 | `blocks::logs no id pair, name, email or message text` | pass |
| AC-27 | Manual check of `docs/architecture.md` (new modules, 2-reporter rule, blocking, operator CLIs, no admin screens or 3-reporter rule left) and `docs/shared/prototype/api.md` (id rule, section 8) | pass |
| AC-28 | Commands above | pass |
| AC-29 | `exclusions::counts unread only in matches the list shows` | pass |

## Coverage
- Function and edge cases: every row of the spec's edge-case table has a test. Added in this phase:
  Wellpass user blocks a gym member; 10 rounds of four parallel mutual and double blocks (no `500`,
  no deadlock); rollback when the third transaction step fails; upper-case ids; invalid `limit`
  and `cursor` variants.
- Regression: full unit and integration suites of all workspaces pass.
- Integration / E2E: API flows through supertest against real PostgreSQL. No app screens in this
  ticket, so no Maestro or Playwright run.
- Accessibility (frontend): not applicable (backend only; project override). `docs/accessibility.md`
  unchanged.
- Basic security: `401` for no, expired and malformed token; own rows only; client-sent blocker id
  has no effect; blockers' ids are not returned; `500` answers carry no detail; AC-26 log check.
- Performance (deck p95, small validation data set): 8.2 ms with / 7.7 ms without exclusions (+6 %);
  second run 8.5 / 7.6 ms (+12 %). Both within 20 %.

## Failures
None.

## Notes (not counted)
- **N1 — crafted cursor answers `500`.** `GET /v1/me/blocks?cursor=<base64url of
  {"t":"-200000-01-01T00:00:00Z","id":"<any uuid>"}>` (with a valid token).
  Expected: `400` `cursor` `INVALID_VALUE` (FR-5, malformed cursor). Actual: `500 INTERNAL_ERROR`;
  PostgreSQL error `22009 time zone displacement out of range`. No data leaks in the response.
  Cause: `decodeCursor` (`match-chat/domain/cursor.ts`) accepts every date JavaScript can parse.
  The function predates this ticket and chat paging uses it too (chat endpoints not probed). The
  app never produces such a cursor. AC-13's case (`%%%`) passes.
- **N2 — replayed swipe toward a hidden person (from code reading, not run).** With a personal or
  auto-hide (not a block, which deletes decisions), repeating an earlier like returns the stored
  decision and, if mutual, the match with the partner's card. The plan treats this as existing
  behaviour (FR-9). Check again in GB-036, which creates these hides.
- **N3 — unmatch of a hidden match** still answers `204` (plan decision; not run).
- **N4 — races named in the plan** (block against an in-flight swipe or message send) were not
  tested.
- **N5 — Prettier:** `prettier --check apps/api/src apps/api/test packages/shared/src` reports 12
  files, among them `blocks.service.spec.ts`, `blocks.integration-spec.ts` and
  `safety-constraints.integration-spec.ts` of this ticket. Not part of `npm run lint` or AC-28.
- **N6 — changes outside the ticket scope** (auth tests, terms fixtures, `SUPPORTED_LOCALES`), as
  listed in the review. Name them in the MR description.
