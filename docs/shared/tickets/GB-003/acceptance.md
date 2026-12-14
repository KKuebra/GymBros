---
verdict: accepted
---

# Acceptance: GB-003

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Accepted: all nine acceptance criteria are met according to the test report's command evidence
(269 passed, 0 failed) and the review (no blockers); two onboarding gaps remain as follow-ups.

## Story fit
The ticket has no feature story (shared foundation). The goal, one M1 contract in
`@gymbro/shared` for the API and the app, is delivered.

- AC-1: met — constant values, list order and `API_VERSION_PREFIX` tested.
- AC-2: met — problem and field-error code sets equal FR-3 and FR-4, no `CODE_EXPIRED`.
- AC-3: met — typecheck exits 0; all five wrong values are compile errors.
- AC-4: met — exact keys of the request types checked at type level.
- AC-5: met — checked on the response types. The wording "no type exported" conflicts with FR-5
  (`code`) and FR-6 (`password`); the response-type reading matches the intent ("never return").
- AC-6: met — `build:shared` and `lint` exit 0; API and app import a type and a constant.
- AC-7: met — purity scan passes, including subfolders and side-effect imports.
- AC-8: met — no dependency added; only the `test` script and Jest config changed in `shared`.
- AC-9: met — `packages/shared/README.md` has the "M1 contract" section and the file layout.

Out of scope: nothing found (no validation functions, texts, runtime schemas, M2 types or
API/app behaviour) in the package file list, review and test report.

Basis: the branch diff was not inspected directly (no shell in this phase).

## Documentation checked
- [ ] README / onboarding updated (developer) — `packages/shared/README.md` is new and the root
  README is still correct. `docs/onboarding.md` was not updated, see follow-ups 1 and 2.
- [x] architecture.md updated if the structure changed (architect) — no change needed; the role of
  `packages/shared` is as described.
- [x] accessibility.md updated (tester) — not applicable (no UI; project override).
- [x] styleguide.md consistent with the change (ux-designer) — no UI change.

## Follow-ups (not blocking)
1. `docs/onboarding.md` §2 (developer): `npm run lint && npm test` runs without
   `npm run build:shared`, so it fails on a fresh clone. Add the build after `npm install`; the
   root README "Setup" / "Test" needs the same step. The gap exists since GB-002 (app); this
   ticket extends it to the API, which is why it does not block here.
2. `docs/onboarding.md` §3 (developer): "share a type with the app" points to `index.ts`; point to
   `packages/shared/README.md`.
3. GB-004: `apps/api/Dockerfile` does not build `packages/shared`; the first production import
   breaks the image. This belongs in the GB-004 spec or plan.

## Reasons for rejection
- None.
