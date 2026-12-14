---
verdict: accepted
---

# Acceptance: GB-002

> Written by the product-owner in the accept phase (round 7). Kübra gives the final approval on
> the MR.

## Verdict
The ticket delivers what was agreed: all 21 acceptance criteria are met, and the command evidence
that was missing in round 6 is now recorded in `evidence.md`.

Sources: spec (approved, changelog 2026-12-11), test report round 6 (224 passed, 0 failed),
review round 6 (0 blockers, 8 notes), `evidence.md` (commands run by a developer, Docker on Node
26, `test` and `lint` re-run after merging `origin/main`), and the docs listed below. The PO did
not run any command itself and did not inspect the git diff; scope and command results rest on
those documents. There is no `docs/shared/story.md` (infrastructure ticket).

## Story fit
"User" here means the developer who starts B-01 next, plus the end user, who sees only the
placeholder screen.

- AC-1: met. `npm ls -w @gymbro/mobile` exits 0 and lists `expo@58.1.2`.
- AC-2: met. `tsc --noEmit` exits 0 after `build:shared`, and `strict` is `true`.
- AC-3: met. A base URL with or without a trailing slash gives `…/v1`.
- AC-4: met. Invalid values throw at module load; the message names the variable, not the value.
- AC-5: met. `http://localhost:3000` is rejected in production and accepted with `__DEV__`.
- AC-6: met. `git check-ignore apps/mobile/.env` exits 0; `.env.example` is covered by Jest.
- AC-7: met. Colour tokens, spacing, radii and touch size 48 match the styleguide.
- AC-8: met. Colour literals fail lint outside the theme and pass inside it.
- AC-9: met. Lint rejects disabled font scaling and multipliers below 2.
- AC-10: met. `shared/` importing a feature fails with the boundary message.
- AC-11: met. Logo found as image "GymBros", German text shown, language `de`.
- AC-12: met. There is no interactive element.
- AC-13: met. No font-scaling limit, no fixed sizes, no animation.
- AC-14: met. Contrast is 21:1 on `color.bg.default`.
- AC-15: met. The route file is thin; the text exists only in the i18n resource.
- AC-16: met. Dark UI, iOS and Android only, splash with the logo on black, orientation not
  locked; the logo was moved unchanged.
- AC-17: met. Clean `npm ci`, build, lint, test and build exit 0 on Node 26.14.0 after the merge
  (mobile 224/224, api 8/8).
- AC-18: met. All six validation commands (`api`, `mobile`, `shared`; test and lint) exit 0.
- AC-19: met. `expo export` writes ios and android bundles to a git-ignored `dist/`.
- AC-20: met. The allowlist test passes and `npx expo install --check` exits 0.
- AC-21: met. Onboarding and README contents are covered by Jest; `npx expo config --json`
  exits 0.

### Scope
- According to review and test report, nothing from "Out of scope" was built.
- Dependencies stay within FR-17 (allowlist, `setup.md` and stack ADR addendum match).

## Documentation checked
- [x] README / onboarding updated (developer): root `README.md`, `apps/mobile/README.md` and
      `docs/onboarding.md` §2 describe the app and how to start it.
- [x] architecture.md updated if the structure changed (architect): app layout and temporary
      slug `placeholder` are documented.
- [x] accessibility.md updated (tester): not required; the spec puts it out of scope (due with
      the pre-release audit).
- [x] styleguide.md consistent with the change (ux-designer): §0, §8 and point 5 still name
      `apps/Logo.jpeg`. The spec records this as a follow-up outside this ticket (open
      question 1).

## Reasons for rejection
None.

## Notes for the merge request (not blocking)
- Not verified on a device, as agreed in the spec: screen reader output, 200 % font size,
  landscape, splash, status bar and start in Expo Go.
- Mention the `agentic_prisma_cache` volume in `.agentic/docker/compose.yml` (review note); it
  takes effect only after merge.
- `docs/index.md` still labels the GB-002 spec "draft" (it is approved).
- Follow-ups: logo path in the styleguide (ux-designer); host name wording in
  `docs/shared/knowledge/expo-app-setup.md` (knowledge phase); German not-found route with the
  first navigation ticket; move `apiConfig` into `src/shared/config` in B-01.
