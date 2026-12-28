---
passed: 0
failed: 0
---

# Test report: GB-033

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
No test could be executed in this phase (no `node_modules`, Docker/`npm ci` not permitted), so `passed: 0` means "not run", not "nothing works"; a static review of tests and code found no AC or spec-edge-case failure.

## Commands

| Command | Result |
|---|---|
| `docker compose -f .agentic/docker/compose.yml -p agentic-shared run --rm api sh -c "npm ci && npm test && npm run lint && npm run test:integration -w @gymbro/api"` | **not run** (command needs approval, refused in the headless phase) |
| `npm test`, `npm run lint`, `npm run test:integration -w @gymbro/api` on the host | **not run** (`node_modules` empty, host Node 24 instead of 26; see `docs/shared/knowledge/clan-run-evidence.md`) |

Tested commit: `14a0182` (`clan: implement GB-033`). AC-14 therefore rests on the Docker `validate` run (project override: missing command evidence is a note, not a failure).

## Acceptance criteria
Status "reviewed" = the test exists and, read against the spec, asserts the AC; it was **not executed** by me.

| AC | Test | Result |
|---|---|---|
| AC-1 | `terms-acceptance.integration-spec.ts` "AC-1: GET /v1/me reports that acceptance is required" | reviewed, not run |
| AC-2 | `terms-acceptance.integration-spec.ts` "stores the current version with the acceptance time; no acceptance required" | reviewed, not run |
| AC-3 | `terms-acceptance.integration-spec.ts` "AC-3: stores the current version with the clock's time and answers 204" | reviewed, not run |
| AC-4 | `terms-acceptance.integration-spec.ts` "AC-4: a repeat answers 204 and keeps the first acceptance time" | reviewed, not run |
| AC-5 | `terms-acceptance.integration-spec.ts` "AC-5: rejects any version but the current one…"; `terms.service.spec.ts`; `terms-rules.spec.ts` | reviewed, not run |
| AC-6 | `terms-acceptance.integration-spec.ts` "AC-6: requires a non-blank string and rejects unknown fields" | reviewed, not run |
| AC-7 | `terms-acceptance.integration-spec.ts` "answers 401 UNAUTHENTICATED without, with an expired and with a malformed token"; "changes only the caller's row" | reviewed, not run (see note 2) |
| AC-8 | `terms-acceptance.integration-spec.ts` "sign-up terms check (AC-8, AC-2)"; `sign-up-rules.spec.ts`; `terms-rules.spec.ts`; `auth.service.spec.ts` | reviewed, not run |
| AC-9 | `terms-acceptance.integration-spec.ts` "AC-9: a legacy user is served like an up-to-date user (no 403)" | reviewed, not run |
| AC-10 | `terms-rules.spec.ts` "is the 2027-01 release…", "is never written as a literal in API source files"; my grep found `"2027-01"` only in `packages/shared/src/contracts/common.ts` | reviewed + grep ok, not run |
| AC-11 | `terms-acceptance.integration-spec.ts` "AC-11: two parallel accepts…"; implementation is one atomic `updateMany … termsVersion != version` | reviewed, not run |
| AC-12 | `terms-acceptance.integration-spec.ts` "AC-12: no migration rewrites users.terms_version" | reviewed, not run |
| AC-13 | `terms-acceptance.integration-spec.ts` "AC-13: logs one terms_accepted event…"; `terms.service.spec.ts` (log is `terms_accepted userId=…`, no body, no log on rejection or repeat) | reviewed, not run |
| AC-14 | commands above | not run |

## Coverage
- Function and edge cases (static): version rules (`terms-rules.ts`) cover current, legacy, older, newer, blank, whitespace-padded `" 2027-01 "` and non-string (DTO `@IsString` → `REQUIRED`). Rollback case (newer stored version → `true`) is covered by `isTermsAcceptanceRequired("2027-02")`. Response-lost retry = AC-4.
- Regression: not run. Existing sign-up specs were changed consistently (current + legacy accepted, `abc`/`2027-02` outdated, blank not accepted). Other integration specs still sign up with the literal `"2026-12-draft"`; that still passes through the legacy rule.
- Integration / E2E: integration spec written by the developer against real PostgreSQL with an injected clock; not executed by me. No E2E (API ticket, app screen is GB-045).
- Accessibility: not applicable (no UI; a11y is not a requirement in this project).
- Basic security (static): route is behind the global auth guard (no `@Public`), no user parameter, body whitelist handles `UNKNOWN_FIELD`, error body contains only field and code, log holds only the user id, no new column or env variable.

## Notes (not failures)
1. **Not executed.** Everything above must be confirmed by the Docker `validate` run (`npm test`, `npm run lint`, `npm run test:integration -w @gymbro/api`). If that run is red, return the ticket.
2. AC-7 mentions a "route-enumeration test". I found no such test in `apps/api/test` or `src`; protection is proven per route by the 401 test. Not a failure; if the enumeration test is meant to exist, it belongs to another ticket.
3. FR-1 says all fixtures use the constant. Six integration specs (`prototype-flow`, `swipe-filter-likes`, `profile-discipline`, `likes-received`, `level-assessments`, …) still send the literal `"2026-12-draft"` at sign-up. This is valid via the legacy rule and removes itself with GB-052, but those users now have `termsAcceptanceRequired: true`.
4. Review note 1 (controller composes two services with `Promise.all`) stands; no functional effect.

## Failures
none (no test run; nothing found by static review)
