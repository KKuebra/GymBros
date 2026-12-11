---
ticket_id: GB-026
feature: shared
type: feature # chore in substance; the clan front matter allows only feature or bug
area: backend
touched_services: [api, mobile, shared]
depends_on: [GB-001, GB-002]
status: approved # approved by Kübra, 2026-12-11
---

# GB-026 — Handle known npm vulnerabilities (`npm audit`)

> Chore, no feature story. `npm ci` reports about 21 to 25 advisories, 3 of them high. Sources:
> ADR `docs/shared/decisions/2026-12-09-tech-stack.md` (approved packages, addenda),
> GB-002 (out of scope: "Fixing `npm audit` findings"), skill `security` §8 ("fix high/critical
> before merge").

## Goal

Every advisory that `npm audit` reports for the repository is classified and either fixed,
or documented with a reason, or listed for Kübra's decision. After this ticket the repository has
no unexplained high or critical advisory in runtime dependencies. The change touches the lockfile
and, where needed, version ranges or `overrides` in `package.json` files; no source file changes.

## Assumptions

1. **A1** — The audit runs on a clean `npm ci` under Node 26 (`.nvmrc`) with the registry state of
   the day. Numbers change over time; the report records the date and the counts.
2. **A2** — "Runtime dependency" means a package that is reachable from a `dependencies` entry of
   `apps/api`, `apps/mobile` or `packages/shared` (`npm audit --omit=dev`). Everything else is
   "dev-only".
3. **A3** — Headless clan runs cannot run `npm install` or `npm audit` (permission policy of
   `.agentic/workflow.yaml` allows only `npm test *` and `npm run *`). The dependency update
   itself is therefore done by a developer outside clan before `clan run`, as with GB-002. The
   clan run then verifies the result (AC-5 to AC-8) and checks the report (AC-9).
4. **A4** — `type: feature` is used in the front matter only because clan accepts `feature` or
   `bug`; the ticket is a chore.
5. **A5** — The Expo SDK 58 dependency tree (React Native, Metro, `expo` CLI packages) is the
   most likely source of advisories that need a major bump. Those are listed, not fixed (FR-5).

## Requirements

### Functional

- **FR-1** — The developer must run `npm ci` on Node 26 and then `npm audit --json` and
  `npm audit --omit=dev --json` from the repository root, and record both counts by severity
  (info, low, moderate, high, critical) in the report.
- **FR-2** — Every advisory (by GHSA id and package name, including transitive packages) must be
  classified in the report with: severity, runtime or dev-only (A2), the dependency path from the
  workspace that pulls it in, whether the vulnerable code is reachable in GymBro (yes, no,
  unknown) with a one-sentence reason, and the decision (fixed, accepted, escalated).
- **FR-3** — A fix must use only: (a) a patch or minor update of a package that the stack ADR
  already approves, within its current major version, or (b) a transitive update through
  `npm update <package>`, or (c) an npm `overrides` entry in the root `package.json` that raises
  a transitive package to a patched version.
- **FR-4** — The developer must not: add a package to any `package.json` (also not as
  `devDependency`); lower any version below the one in the ADR or in the lockfile of commit
  `HEAD` at ticket start; run `npm audit fix --force`; or edit `package-lock.json` by hand.
- **FR-5** — Every advisory whose fix needs a major bump of an approved package, a new package, a
  downgrade, or an Expo SDK change must not be fixed. It must be listed in the report section
  "For Kübra" with: advisory, package, the options (for example: accept with reason, major bump,
  replace package, wait for upstream) and a recommendation.
- **FR-6** — Each `overrides` entry must carry the reason and the advisory id in the report, and
  must be removable: the report names the condition under which the override can be dropped (for
  example "when `expo` ships a version that depends on `x >= 1.2.3`").
- **FR-7** — The change must contain only: `package-lock.json`, `package.json` files (version
  ranges of approved packages, `overrides`), and `docs/`. No file under `src/` or `test/`.
- **FR-8** — The report `docs/shared/tickets/GB-026/audit.md` must contain: audit date, Node and
  npm version, counts before and after (FR-1), the classification table (FR-2), the list of
  overrides (FR-6), the section "For Kübra" (FR-5) and the list of accepted advisories with
  reason.
- **FR-9** — If the update changes a version listed in the stack ADR, the software-architect must
  add a short addendum to the ADR (package, old and new version, advisory id).

### Non-functional

- **NFR-1 Security:** after the ticket no advisory with severity high or critical remains in
  `npm audit --omit=dev` unless it is listed as accepted with a reason (FR-2, FR-8) or escalated
  (FR-5). Reasons such as "probably not reachable" without a dependency path and a code reason
  do not count.
- **NFR-2 Compatibility:** Node 26, Expo SDK 58 (`expo` stays on `58.x`), NestJS 12, Prisma
  `^7.10.1`, TypeScript `~6.0`, Jest 30 stay on their current majors.
- **NFR-3 Reproducibility:** a clean checkout needs `npm ci` only; `npm ci` must exit 0 with an
  unchanged `package-lock.json` (`git diff --exit-code package-lock.json` after `npm ci`).
- **NFR-4 Dependencies:** no new package name appears in any `package.json` or as a direct
  dependency; transitive packages may change version only inside the lockfile.
- **NFR-5 Accessibility / Privacy:** no UI and no personal data are touched; BFSG and GDPR
  criteria do not apply.

## Acceptance criteria

- **AC-1** — Given a clean checkout on Node 26, When the developer runs `npm ci` and
  `npm audit --json`, Then `audit.md` states the counts by severity before the change, the date
  and the Node and npm versions.
- **AC-2** — Given the audit output, When `audit.md` is compared with it, Then every advisory
  (GHSA id plus package) appears exactly once in the classification table with severity, runtime
  or dev-only, dependency path, reachability reason and decision; none is missing.
- **AC-3** — Given the repository after the change, When `npm audit --omit=dev --json` runs, Then
  the number of advisories with severity high or critical is 0, or each remaining one is listed
  in `audit.md` as accepted (with reason) or under "For Kübra".
- **AC-4** — Given the repository after the change, When `npm audit --json` runs, Then the total
  count is not higher than before the change, and no advisory is new compared with the "before"
  list.
- **AC-5** — Given a clean checkout of the branch on Node 26, When `npm ci && npm run build:shared
  && npm run lint && npm test && npm run build` runs from the root, Then every step exits 0 for
  all workspaces, and the number of tests per workspace is not lower than before the change.
- **AC-6** — Given the PostgreSQL test database, When `npm run test:integration -w @gymbro/api`
  runs, Then it exits 0 with the same number of passing tests as before the change.
- **AC-7** — Given the clan validation container (`.agentic/docker/compose.yml`), When the `api`,
  `mobile` and `shared` `test` and `lint` commands from `.agentic/workflow.yaml` run, Then all
  exit 0.
- **AC-8** — Given `git diff --name-only <base>..HEAD`, When the changed files are listed, Then
  each is `package-lock.json`, a `package.json` or a file under `docs/`; no file under `src/` or
  `test/` and no `.agentic/` file is changed.
- **AC-9** — Given `git diff <base>..HEAD` of all `package.json` files, When the dependency
  sections are compared with the base, Then no package name is added, no version range is lowered,
  no major version of an approved package changes, and `expo` still resolves to `58.x` in the
  lockfile.
- **AC-10** — Given the `overrides` entries in the root `package.json`, When `audit.md` is read,
  Then every entry has advisory id, reason and removal condition (FR-6); an entry without them
  fails the check.
- **AC-11** — Given an advisory whose fix needs a major bump, a new package or a downgrade, When
  `audit.md` is read, Then it is under "For Kübra" with at least two options and a recommendation,
  and the corresponding package is unchanged in the lockfile.
- **AC-12** — Given `package-lock.json` after the change, When `npm ci` runs and then
  `git diff --exit-code package-lock.json`, Then `npm ci` exits 0 and the diff is empty.
- **AC-13** — Given a changed version of a package named in the stack ADR, When the ADR is read,
  Then an addendum with package, old version, new version and advisory id exists (FR-9); if no
  such version changed, no addendum is required.

## Edge cases

| Case | Expected behaviour |
|---|---|
| Advisory has no patched version upstream | Not fixed; listed under "For Kübra" with options (AC-11) |
| Fix needs a major bump (for example Expo SDK, Prisma 8, TypeScript 7) | Not done; listed (FR-5); Prisma 8 and TypeScript 7 follow the ADR addendum rules |
| Fix needs a new package | Not done; listed (FR-4, FR-5) |
| `overrides` makes `npm ci`, a test or the build fail | Override is dropped; advisory goes to "For Kübra" with the failure as reason |
| Patch or minor bump breaks a test | Bump is reverted for that package; advisory goes to "For Kübra"; tests are never weakened |
| Advisory only in dev tooling (Jest, ESLint, Metro dev server, `@axe-core/cli`) | Classified dev-only; may be fixed under FR-3 or accepted with reason; does not block NFR-1 |
| Same advisory reachable through several paths | One table row, all paths listed |
| `npm audit` unreachable (registry offline) | Developer retries; the ticket is not delivered with an estimated list |
| New advisories published between the audit and the merge | Out of scope; the report states its date; a follow-up chore handles them |
| Concurrent lockfile change on `main` (GB-003 and later tickets) | Lockfile is rebased and `npm ci` plus AC-5 are repeated before merge |
| `npm audit` finds nothing after `npm ci` on a later date | Report still delivered with the "before" counts; no changes are made |

## API contract

No HTTP API is touched.

## Technical notes

- Existing: `npm ci` ends with the reported advisories; root scripts are `lint`, `test`, `build`,
  `build:shared`; the clan validation commands start with `npm ci` (`.agentic/workflow.yaml`).
- The developer does the dependency update outside clan (A3), then starts `clan run GB-026`; the
  clan run only validates and reviews.
- The ADR addendum of 2026-12-09 already pins TypeScript `~6.0` and Prisma `^7.10.1`; these pins
  stay.

Decided by Kübra (2026-12-11): dev-only high advisories may be accepted without a fix if the dependency path and the reason are documented in `audit.md`. The `npm audit` validation step is a separate later ticket and not part of GB-026.

## Open questions

1. **Kübra must review the draft** before it is approved: version bumps can touch approved
   packages. Recommendation: approve with FR-3 and FR-4 as written (no major bumps, no new
   packages).
2. **Accepting dev-only high advisories without a fix?** Recommendation: yes, if the dependency
   path and the reason are in `audit.md`; fix them only when FR-3 allows it.
3. **Should `npm audit --omit=dev --audit-level=high` become a validation step later?**
   Recommendation: separate ticket after this one, because it needs a change in
   `.agentic/workflow.yaml` and network access in the validation container.

## Out of scope

- Expo SDK upgrade, React Native upgrade, any major bump (Prisma 8, TypeScript 7, NestJS, Jest).
- New libraries, new tools (for example `audit-ci`, Dependabot, Renovate), and the approval of any
  of them.
- Replacing an approved package with another one.
- Changes to `src/`, `test/`, `.agentic/` or CI configuration; automated audits in validation.
- Vulnerabilities in Docker images (`node:26`, `postgres:18`, `caddy`) and in the operating
  system; secrets and code-level findings.
- Advisories published after the audit date of the report.
