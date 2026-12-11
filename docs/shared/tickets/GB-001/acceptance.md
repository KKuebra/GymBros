---
verdict: accepted   # accepted | rejected
---

# Acceptance: GB-001

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted (round 3). The fix has not changed since round 2. The test evidence that was missing in
rounds 1 and 2 is now in `evidence.md`: a run in the clan validation container on Node 26 with
exit codes for every acceptance criterion.

## Story fit
The "user" of this bug ticket is every developer and every `clan run` that touches `api`. They
need `npm test` to pass on Node 26 so that API tickets (B-01 and later) can pass `validate`.

Evidence source: `docs/shared/tickets/GB-001/evidence.md` (2026-12-11, `node:26` image,
`node -v` v26.14.0, shared `postgres:18`, test DB `agentic_test_gb_001`). Kübra decided on
2026-12-11 to produce it this way.

- AC-1: **met.** `npm ci` exit 0, then `npm test` exit 0. API: `Test Suites: 2 passed, 2 total`,
  `Tests: 8 passed, 8 total`. `@gymbro/shared` exits 0 with `--passWithNoTests`. The spec now
  says 8 tests (changelog 2026-12-11).
- AC-2: **met.** The run used the clan validation setup (`.agentic/docker/compose.yml`, service
  `api`, `node:26`). The `api` `test` command in `.agentic/workflow.yaml:73-74` runs
  `npm run test` and `npm run test:integration` for `@gymbro/api`. Both exited 0: 8 unit tests,
  and 3 integration tests in 1 suite (`health.integration-spec.ts`).
- AC-3: **met.** `environment.spec.ts` passes in that run. `reflect-metadata` appears only in
  `src/main.ts` and in `setupFiles` of both Jest configs (`apps/api/package.json:44-46`,
  `apps/api/test/jest-integration.json:4`). No test file imports it.
- AC-4: **met.** `npm run build -w @gymbro/api` exit 0, then `node dist/main.js`, then
  `GET http://localhost:3000/v1/health` returned `HTTP 200 OK` with the database `up`.
- AC-5: **met.** `npm run lint` exit 0 for api and shared, with no ESLint or `tsc` findings.
- AC-6: **met.** ADR `docs/shared/decisions/2026-12-11-api-module-format-and-jest.md` picks
  option 3 and explains why 1 and 2 were not chosen. `CLAUDE.md:23`, `docs/architecture.md:225`
  (§6), `:281` (ADR list), `:381` (risks) and `docs/onboarding.md:32` describe the API module
  format the same way.

Non-functional requirements and scope:
- No test was deleted, skipped or weakened. The diff contains no `*.spec.ts` or
  `*.integration-spec.ts` (test report, review).
- No package was added and no version changed. `package-lock.json` is unchanged.
- Unit and integration tests use the same approach: same `setupFiles`, same `moduleNameMapper`,
  and the same flag through `NODE_OPTIONS` in both scripts.
- Nothing out of scope was built. No NestJS or Prisma upgrade, no new tests, no `npm audit` work,
  no `allowScripts` work. `packages/shared` is untouched.

## Documentation checked
- [x] README / onboarding updated (developer): `docs/onboarding.md` explains the
  `--experimental-vm-modules` flag for running Jest outside the npm scripts. README needs no
  change.
- [x] architecture.md updated if the structure changed (architect): §6, the ADR list and §9
  risks are updated. The ADR is linked in `docs/index.md`. Two review notes are still open and
  belong to the knowledge phase (see below).
- [x] accessibility.md updated (tester): not applicable, no UI.
- [x] styleguide.md consistent with the change (ux-designer): not applicable, no UI.

## Reasons for rejection
None.

## Notes, not blocking
- `test-report.md` still says "Not verified" (`passed: 0`). It was written before `evidence.md`
  existed. The run evidence is in `evidence.md`.
- `evidence.md` does not name the commit hash it tested ("`git rev-parse HEAD` at run time").
  It states that no code changed in the worktree, and the code diff has been the same since
  `0b34afd` (review round 2). I accept that.
- Knowledge phase (review notes 1 and 2):
  - The ADR and the §6 row do not mention the `moduleNameMapper` for the `.js` imports of the
    generated Prisma client.
  - The ADR still says "Premise to verify in T1". The premise is now verified by `evidence.md`.

## Assumptions
- `evidence.md` is a true record of the run as Kübra ordered it. I cannot run anything myself in
  this phase.
- AC-2 counts as met because the run used the same container and the same npm scripts as the
  `api` `test` command, even though clan `validate` did not invoke it.

## Proposals for the backlog (not a rejection reason)
- Make headless runs produce evidence themselves: pass the `validate` log to test and accept, or
  allow `npm ci` and the `docker compose … run` call in the permission list. Without this, the
  next API ticket hits the same loop.
- Add `npm run build --workspace @gymbro/api` to the `api` `lint` validation command so build
  breakage is caught in every ticket.
- Remove `Bash(npx jest *)` from the headless allow list. It runs Jest without the flag and
  reproduces failure 1 (review note 4).
- Separate tickets if wanted: the 21 `npm audit` findings and the `allowScripts` approvals
  (both out of scope here).
