---
blocker: 0   # must be fixed before the tester sees it
note: 6      # worth knowing, does not block
---

# Review: GB-003

> Written by the software-architect in the review phase.

## Verdict
Clean: names, values and shapes match FR-1 to FR-7 and the M1 designs, and the package stays free
of runtime logic and new dependencies; only small follow-ups remain.

This review is static. Build, lint and tests were not run here, so AC-3 to AC-6 still need command
evidence from the tester (the automatic validation covers only `shared`).

## Blockers
- None.

## Notes
- `docs/onboarding.md:19` — The setup runs `npm run lint && npm test` without building `shared`.
  On a fresh clone there is no `dist/`, so `@gymbro/shared` does not resolve. The app already had
  this gap (GB-002); the new API spec extends it to `apps/api`. The plan says onboarding builds it
  first, but that step (line 29) comes later → add `npm run build:shared` directly after
  `npm install` (line 15).
- `docs/onboarding.md:55` — "share a type with the app" points only to `index.ts`. A developer
  would add types there, against the new one-file-per-feature layout → point to
  `packages/shared/README.md`.
- `apps/api/Dockerfile:10` — The image builds only `@gymbro/api` and never copies
  `packages/shared/dist`. The first production import of `@gymbro/shared` (expected in GB-004)
  breaks the image build (plan "Risks") → in that ticket, build `shared` before the API and copy
  its `package.json` and `dist` into the runtime stage. Add this to the GB-004 spec or plan.
- `packages/shared/test/purity.test.js:29` — The AC-7 scan reads only the top level of `src/`. A
  later split into `src/<feature>/*.ts` (allowed by the spec) would be skipped silently, so a
  function there would pass → use `readdirSync(srcDir, { recursive: true })` and exclude
  `__tests__`.
- `packages/shared/test/purity.test.js:20` — A side-effect import (`import "reflect-metadata";`)
  has no `from`, so no pattern catches it → add `/\bimport\s+["'](?!\.\.?\/)/` to `FORBIDDEN` and
  a matching line in the self-check sample.
- `packages/shared/eslint.config.mjs:14` — Rules apply only to `**/*.ts`, so the new
  `test/*.test.js` files are linted without any rule (an unused variable or a floating mistake
  passes) → add a `test/**/*.js` block with `js.configs.recommended` and the Jest globals.

## Checked
- [x] Every acceptance criterion is implemented
- [x] Architecture and layer boundaries respected
- [x] Error handling, input validation, no secrets in code
- [x] Tests cover the change (bug: a failing test came first) — type `feature`; not executed here
- [x] Lint rules (function length, complexity) hold — by reading; lint not executed here
