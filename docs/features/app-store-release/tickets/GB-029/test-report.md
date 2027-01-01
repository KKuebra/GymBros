---
passed: 1146
failed: 0
---

# Test report: GB-029

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
All acceptance criteria and spec edge cases in scope pass; no product failure was found.

## Commands run
| Command | Where | Result |
|---|---|---|
| `npm run lint` | host, after `npm ci` | exit 0 (includes the new test file) |
| `npm test` | host | API 364/364, mobile 467/467, shared 14/14 |
| `npm run test:integration -w @gymbro/api` | Docker (`node:26`, `postgres:18`), own compose project, removed afterwards | 23 suites, 301/301 |

`passed` is the sum of these tests (364 + 467 + 14 + 301). The gym suites (`-- gym-`, 132 tests)
also passed a second time.

## Acceptance criteria
Files are in `apps/api/test/`.

| AC | Test | Result |
|---|---|---|
| AC-1 | `gym-search`::finds exactly the expected gym for … | pass |
| AC-2 | `gym-search`::needs every word and ignores case | pass |
| AC-3 | `gym-search`::takes wildcards in … literally | pass |
| AC-4 | `gym-search`::treats SQL in the query as text | pass |
| AC-5 | `gym-search`::validation (reject and accept tables) | pass (see note 2) |
| AC-6 | `gym-search`::uses only the first five words | pass |
| AC-7 | `gym-search`::shows own pending gyms, never foreign pending or hidden ones | pass |
| AC-8 | `gym-search`::sorts prefix matches first …; `gym-edge-cases`::sorts umlauts by ICU rules … | pass |
| AC-9 | `gym-search`::answers an empty list without a match and on an empty table | pass |
| AC-10 | `gym-search`::limits searches to 60 per minute and user | pass |
| AC-11 | `gym-search`::never logs the search text; `gym-edge-cases`::odd request bodies, hides internals in the body of a 500 | pass |
| AC-12 | `gym-search`, `gym-create`::answers 401 …; `route-protection` | pass |
| AC-13 | `gym-search`::stays fast with 10,000 gyms | pass (see note 3) |
| AC-14 | `gym-create`::creates a pending gym and leaves the membership alone | pass |
| AC-15 | `gym-create`::reports all invalid fields together; rejects … | pass |
| AC-16 | `gym-create`::rejects …, accepts the name …, stores name and city trimmed | pass |
| AC-17 | `gym-create`::returns the existing gym, ignoring case, even at the limit | pass |
| AC-18 | `gym-create`::keeps another country and another user apart | pass |
| AC-19 | `gym-create`::pending limit | pass |
| AC-20 | `gym-create`::creates one gym for two parallel identical requests | pass |
| AC-21 | `gym-create`::rate limit | pass |
| AC-22 | `gym-create`::never logs name or city | pass |
| AC-23 | `gym-selection`::accepts the caller's own pending gym | pass |
| AC-24 | `gym-selection`::rejects foreign pending, hidden and unknown gyms … | pass |
| AC-25 | `gym-selection`::changes the membership to an active gym found by search | pass |
| AC-26 | `gym-selection`::deprecated `GET /v1/gyms` | pass |
| AC-27 | command runs above | pass |

## Coverage
- Function and edge cases: added `gym-edge-cases.integration-spec.ts` (31 tests, own database):
  missing body, `text/plain`, array body, malformed JSON and 413 on both routes; null, array, tab,
  NUL, DEL and unpaired surrogate input; SQL and wildcard text in a new gym; umlaut matching,
  ordering and dedupe; separate counters for search and create; create limit across two sessions;
  five parallel identical creates; OpenAPI deprecation mark.
- Spec edge cases: empty table, active plus own pending gym of the same name, dedupe per creator and
  double submit are covered by tests. Decomposed Unicode is accepted behaviour and was not tested.
  Cascade on user deletion belongs to GB-027 AC-9; its suites passed.
- Regression: full API, mobile and shared suites pass.
- Integration / E2E: API flow empty search → create → search → join → read membership, with a second
  user who sees neither the gym in search nor in the old list. No app E2E: the screens are out of
  scope (GB-046, GB-047).
- Accessibility (frontend): not applicable, no UI change; project override (2026-12-14).
  `docs/accessibility.md` was not changed.
- Basic security: `401` without, with an expired and with a malformed token; no access to another
  user's pending gym by search or membership; `created_by_user_id` not in responses; no search text
  or gym fields in captured application logs; the `500` body carries no internal detail.

## Failures
- none

## Notes (no reason to return the ticket)
1. **Decision for the MR (FR-14):** by reading the code, the rate-limit guard runs before
   validation, so a create with field errors or a `409` also counts. Five rejected attempts block
   creating for 24 hours. The plan and `api.md` document this; review note 1 raises it too. The
   tests here cover duplicates counting, not the `400` or `409` case.
2. AC-5: for the extra field `limit` the error is `field: "limit"`, not `field: "query"`. This
   follows FR-1 and the global `UNKNOWN_FIELD` convention.
3. AC-13 was measured on a local Docker database with one client, not on production hardware.
4. By reading the code only (not tested): a name made of invisible format characters such as U+200B
   passes, because they are neither trimmed nor category Cc. The spec allows it; such a gym would
   show up blank in the approval list (GB-030).
5. `npm ci` reports 32 audit findings (21 moderate, 11 high). This branch changes no dependency.
6. Prettier was not checked separately on the new test file (command needed approval).

## Open manual checks
- None for this ticket.
