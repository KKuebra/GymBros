---
verdict: rejected
---

# Acceptance: GB-002

> Written by the product-owner in the accept phase (round 6). `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
Everything that Jest, lint and build can check is delivered, and the root README is now fixed.
Six acceptance criteria still have no command evidence, so the ticket stays rejected. The cause
is the run's permissions, not the code. Another developer round will not change it; this needs
Kübra (see "Escalation").

Sources: spec (approved, changelog 2026-12-11), test report round 6 (224 passed, 0 failed),
review round 6 (0 blockers, 8 notes), ADR `2026-12-10-no-manual-tests-in-tickets.md`, the docs
listed below. There is no `docs/shared/story.md`. This is an infrastructure ticket without a
feature story.

## Story fit
"User" here means the developer who starts B-01 next, plus the end user, who sees only the
placeholder screen.

- AC-1: **evidence incomplete.** Jest shows that the lockfile resolves `expo` to 58.x and that
  the workspace is private under `apps/*`. `npm ls -w @gymbro/mobile` was not run (refused).
- AC-2: met. `tsc --noEmit` exits 0 after `build:shared`, and `strict` is `true`.
- AC-3: met. A base URL with or without a trailing slash gives `…/v1`.
- AC-4: met. Missing, empty, whitespace, malformed and `ftp` values throw at module load. The
  message names the variable and never contains the value.
- AC-5: met. `http://localhost:3000` is rejected in production and accepted with `__DEV__`.
- AC-6: **evidence incomplete.** The `.env.example` part passes in Jest.
  `git check-ignore apps/mobile/.env` was not run (refused).
- AC-7: met. All 15 colour tokens, spacing, radii and touch size 48 match the styleguide.
- AC-8: met. Colour literals fail lint outside the theme and pass inside it.
- AC-9: met. Lint rejects disabled font scaling and multipliers below 2.
- AC-10: met. The boundary message appears when `shared/` imports a feature.
- AC-11: met. The logo is found as the image "GymBros", the German text is shown, the language
  is `de`, and nothing else is readable.
- AC-12: met. There is no interactive element.
- AC-13: met. No font-scaling limit, no fixed sizes, no animation.
- AC-14: met. Contrast is 21:1 on `color.bg.default`.
- AC-15: met. The route file is thin, and the text exists only in the i18n resource.
- AC-16: met. Dark UI, iOS and Android only, splash with the logo on black, orientation not
  locked, name and slug correct. The logo was moved with identical bytes, and `apps/Logo.jpeg`
  is gone.
- AC-17: **evidence incomplete.** Root lint, build and test are green for mobile and shared. The
  API results are unchanged (known GB-001 failures, no diff in `apps/api`). The required clean
  `npm ci` on Node 26 was not run. Tests ran on Node 25.8.2.
- AC-18: **no evidence.** The Docker validation for `mobile`, `api` and `shared` was not run
  (`docker` not permitted).
- AC-19: met. `expo export` writes the ios and android bundles to a git-ignored `dist/` and
  exits 0.
- AC-20: **evidence incomplete.** The allowlist test passes, and the root and `packages/shared`
  dependencies are unchanged. `npx expo install --check` was not run (refused).
- AC-21: **evidence incomplete.** Jest confirms the onboarding and README contents.
  `npx expo config --json` with a copied `.env` was not run (refused).

### Scope
- Nothing from "Out of scope" was built: no navigation beyond one screen, no API calls, no
  reusable UI components, no dev client, no light theme, no web.
- Dependencies stay within FR-17. The AC-20 allowlist, `setup.md` and the stack ADR addendum
  match (review round 6).
- The `agentic_prisma_cache` volume in `.agentic/docker/compose.yml` is outside the plan, but
  the review accepted it with a reason. It is not a reason for rejection. It must be mentioned in
  the MR description.

## Documentation checked
- [x] README / onboarding updated (developer): the root `README.md` line 10 now describes
      `apps/mobile` (Expo SDK 58, placeholder screen) and links `apps/mobile/README.md`. A
      "Run the app" section was added. `apps/mobile/README.md` covers FR-14. `docs/onboarding.md`
      §2 has `cp apps/mobile/.env.example apps/mobile/.env` and `npx expo start`. Rejection
      reason 2 of round 5 is fixed.
- [x] architecture.md updated if the structure changed (architect): the app layout (§3) and the
      temporary slug `placeholder` are documented. The "safe area" wording at line 68 is a
      review note for B-01 and does not block this ticket.
- [x] accessibility.md updated (tester): not required. The spec puts it out of scope, and it is
      due with the pre-release audit (ADR 2026-12-10).
- [x] styleguide.md consistent with the change (ux-designer): §0 and §8 still name
      `apps/Logo.jpeg`. The spec records this as a follow-up for the ux-designer outside this
      ticket (open question 1), so it does not block.

## Reasons for rejection
1. **Missing test evidence for the command parts of AC-1, AC-6, AC-17, AC-18, AC-20 and AC-21.**
   This is unchanged from round 5. These commands were refused again:
   - `npm ls -w @gymbro/mobile` (AC-1)
   - `git check-ignore apps/mobile/.env` (AC-6)
   - a clean `npm ci && npm run build:shared && npm run lint && npm test && npm run build` on
     Node 26 (AC-17)
   - the clan Docker validation for `mobile`, `api` and `shared`, test and lint (AC-18)
   - `npx expo install --check` in `apps/mobile` (AC-20)
   - `npx expo config --json` in `apps/mobile`, with `.env` copied (AC-21)

   Each command must run, and its exit code must be recorded in `test-report.md`.

## Escalation (for Kübra)
The developer cannot fix this, and the code needs no change. A seventh round with the same
permissions will fail the same way. One of these is needed:
- **Recommended:** allow `npm ls`, `npm ci`, `git check-ignore`, `npx expo install --check`,
  `npx expo config --json` and `docker compose` for the tester phase, and provide Node 26. Then
  rerun only test → accept.
- Alternatively, Kübra runs the commands once and pastes the exit codes into `test-report.md`.
  This is a deviation from the ADR "no manual tests in tickets", and only Kübra can approve it.

## Not a reason for rejection (for Kübra / follow-ups)
- **Trailing root dot** (`https://api.example.com.`, `https://192.0.2.1.`) is accepted, and
  FR-7 does not cover it. This is a spec decision for Kübra. Review and tester agree on the
  recommendation: add "one trailing dot is allowed" to FR-7.2.
- `docs/shared/knowledge/expo-app-setup.md:44` still allows `_` in host names. Owner:
  developer, in the knowledge phase.
- Unknown deep links show Expo Router's English "Unmatched Route" screen. This belongs to the
  first ticket with navigation: add a German not-found route with an a11y test.
- Move the `apiConfig` export from `providers/` into `src/shared/config` in B-01 (review note).
