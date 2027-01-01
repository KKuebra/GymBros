---
passed: 0
failed: 0
---

# Test report: GB-032

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
No test command could be run in this phase: `npm test`, `npm run lint` and `npm run test:integration` were **not executed**, so `passed: 0` counts runs, not a verdict. No failure was found by reading and by grep.

## Not run (not verified)
- The worktree has no `node_modules`. The only way to run the suite is the Docker validation container (`docker compose -f .agentic/docker/compose.yml -p agentic-shared run --rm api …`), and the permission list refused it (see `docs/shared/knowledge/clan-run-evidence.md`).
- Not run: `npm test`, `npm run lint` (function length, complexity, import boundaries), `npm run test:integration -w @gymbro/api` (real PostgreSQL, migration CHECK), `npm run build`.
- Per project override ("Product-owner acceptance"), the missing evidence is a note if the Docker validation of the clan run passed. The reviewer also did not run lint.
- I added no tests of my own: the developer's tests already name every AC (see table), and I could not run new ones.

## Acceptance criteria
Results show what I could check statically. "Read" means: test and code read, not executed.

| AC | Test (developer's, not executed by me) | Result |
|---|---|---|
| AC-1 | `test/user-locale.integration-spec.ts`, `auth.service.spec.ts` | not run |
| AC-2 | `user-locale.integration-spec.ts`, `sign-up-dto.spec.ts` | not run |
| AC-3 | `account/__tests__/templates.spec.ts`; I compared `mail/templates.ts` with the spec table: all four subjects and bodies are identical, `\n` joined | read: matches |
| AC-4 | `sign-up-dto.spec.ts`, `user-locale.integration-spec.ts` | not run |
| AC-5 | `user-locale.integration-spec.ts`, `account.service.spec.ts` | not run |
| AC-6 | `user-locale.integration-spec.ts` | not run |
| AC-7 | `account.service.spec.ts`, `user-locale.integration-spec.ts` | not run |
| AC-8 | `auth.service.spec.ts`, `user-locale.integration-spec.ts` | not run |
| AC-9 | `user-locale.integration-spec.ts`; migration SQL read: `NOT NULL DEFAULT 'de'` plus `CHECK (locale IN ('de','en'))` | read: matches |
| AC-10 | `user-locale.integration-spec.ts` | not run |
| AC-11 | `config/__tests__/brand-name.spec.ts`, `environment.spec.ts`; grep run by me: no "GymBros" in `apps/api/src` (non-test), `apps/api/.env.example`, `infra/docker-compose.prod.yml`, `infra/.env.example`. The default `MAIL_FROM` is `GymBro <no-reply@gymbros.local>`; the prod compose uses `GymBro <no-reply@${DOMAIN}>` | grep: pass |
| AC-12 | `user-locale.integration-spec.ts` (log spy) | not run |
| AC-13 | lint, unit, integration | not run |

## Coverage
- Function and edge cases: the spec's edge cases (missing locale, `" en"`, parallel sign-up, mail failure) have tests by name in the developer's suites; not executed.
- Regression: not run.
- Integration / E2E: no E2E exists for this API-only ticket; integration suite not executed.
- Accessibility: not applicable (backend only; project override: no a11y requirement).
- Basic security (by reading): `locale` is validated by an allow-list; `already-verified` ignores the request locale; the response does not contain `locale`. Not verified by execution.

## Notes (do not count as failures)
- Review note 2 stands: the AC-12 assertion `not.toMatch(/\blocale\b|\b(de|en)\b/i)` in `user-locale.integration-spec.ts` can flake on unrelated log lines containing "de" or "en". If the validation run shows it, narrow it to the exact `locale=de` / `locale=en` values.
- Review note 1 (parallel sign-up loser overwrites the winner's code) is existing behaviour.

## Failures
None found. Nothing was executed (see "Not run").
