---
passed: 1033
failed: 0
---

# Test report: GB-031

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
All acceptance criteria and listed edge cases pass; the last full run is green (1033 tests:
336 API unit, 467 mobile, 13 shared, 217 API integration).

Tested: commit `8ac570d` plus the uncommitted test additions in
`apps/api/test/training-posts-time-zone.integration-spec.ts`.

## Command evidence
Run in the validation containers (`node:26`, v26.15.1; `postgres:18`, own database).

| Command | Exit | Output |
|---|---|---|
| `npm run db:migrate:deploy -w @gymbro/api` | not captured | 11 migrations applied |
| `npm test` (root), run 1 | 1 | API 336/336, shared 13/13, mobile 464/467 (3 timeouts, see notes) |
| `npm test` (root), run 2 | not captured | API 336/336, mobile 467/467, shared 13/13 |
| `npm test` (root), run 3 | 0 | API 336/336, mobile 467/467, shared 13/13 |
| `npm run test:integration -w @gymbro/api` | 0 | 19 suites, 217/217 |
| `npm run lint -w @gymbro/api` | 0 | |
| `npm run lint` (all workspaces, incl. mobile) | 0 | |
| `npm run build -w @gymbro/api` | 0 | |
| `prettier --check` on the changed test file | passed | |

## Acceptance criteria
Unit paths are relative to `apps/api/src/modules/`. `time-zone.int` is
`apps/api/test/training-posts-time-zone.integration-spec.ts`.

| AC | Test | Result |
|---|---|---|
| AC-1 | `time-zone.int::stores the post day of a Thai member` | pass |
| AC-2 | `time-zone.int::stores the post day of a German member` | pass |
| AC-3 | `training-posts/__tests__/post-day.spec.ts::puts … (AC-1 to AC-3)` | pass |
| AC-4 | `time-zone.int::locks, unlocks and ends the day by Bangkok time` | pass |
| AC-5 | `time-zone.int::ends the day at Berlin midnight` | pass |
| AC-6 | `time-zone.int::stores the post day of a Wellpass user`; `::uses the Berlin zone for a user without a membership` (added); `gym-membership/__tests__/time-zone.spec.ts` | pass |
| AC-7 | `time-zone.int::sends the time zone of …`; empty feed: `training-posts/__tests__/feed.service.spec.ts` | pass |
| AC-8 | `time-zone.int::never mixes Thai posts with German or Wellpass posts` | pass |
| AC-9 | `apps/api/test/training-posts.integration-spec.ts` (not modified against `origin/main`) | pass |
| AC-10 | `time-zone.int::answers by Bangkok rules after a change to a Thai gym` (extended) | pass |
| AC-11 | `training-posts/__tests__/time-zone-source.spec.ts` | pass |
| AC-12 | Command evidence above | pass (see note 1) |

## Coverage
- Function and edge cases: local midnight boundaries and both Berlin DST nights of 2027 (00:30
  and 03:30 local) at unit level; existing day-lock rules through the unchanged integration spec;
  server clock only (the post request carries no day). Added: a user without membership over HTTP,
  and posting again after the move to a Thai gym (A2: day D+1, feed unlocks).
- Regression: full root test suite, all API integration suites, lint in all workspaces.
- Integration / E2E: supertest against real PostgreSQL with an injected clock. No app or web flow
  changes, so there is no Maestro or Playwright run.
- Accessibility: not applicable (no UI change; project override). `docs/accessibility.md` not
  updated.
- Basic security: `401` without token on all training-post endpoints (existing spec); out-of-scope
  images answer `404`, including across countries; the locked feed answers `403` with its code. The
  diff adds no input and no log statement; the only new response field is an IANA zone name.
- Performance (feed p95): 30 feed items, 200 measured requests after 50 warm-up requests, three
  alternating rounds on the same database. "Before" is a throwaway copy of the branch with
  `training-posts` and `gym-membership` reverted to `origin/main`.

  | Round | p95 before | p95 after |
  |---|---|---|
  | 1 | 12.99 ms | 11.68 ms |
  | 2 | 11.29 ms | 11.43 ms |
  | 3 | 8.45 ms | 10.47 ms |
  | Median | 11.29 ms | 11.43 ms |

  The median is about 1 % higher, within the 20 % limit. Single rounds vary widely (round 3 alone
  is +24 %), so this shows no visible regression rather than a precise figure. The temporary script
  was removed.
- Not checked: the number of SQL statements the zone lookup issues ("at most one indexed query").

## Failures
None.

## Notes (no reason to return the ticket)
1. In the first `npm test` run, three mobile tests timed out: `TextField` (AC-24), `SearchField`
   (AC-4) and `SwipeTutorial` (first use). This branch changes nothing under `apps/mobile`. The
   three suites passed alone with `--runInBand` (18/18), and two further full runs passed. Likely
   cause: load on a cold container (not proven). These flaky tests deserve their own ticket.
2. The spec (FR-2) names `POST /v1/me/posts`; the route is `POST /v1/training-posts` (also review
   note 2).
3. The app still formats post times in `Europe/Berlin`
   (`apps/mobile/src/features/training-posts/model/post-time.ts`) until GB-043.
