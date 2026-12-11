---
verdict: rejected
---

# Acceptance: GB-002

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
The app skeleton delivers what the spec asks for in every part that Jest, lint and build check,
but six acceptance criteria lack their command evidence and the root README still says the app
is not scaffolded. The spec requires every criterion to be checked automatically in the clan run
(decision of Kübra, 2026-12-10), so the ticket goes back.

Sources: spec (approved, changelog 2026-12-11), test report round 5 (205 passed, 0 failed),
review round 5 (0 blockers, 7 notes), `setup.md`, `tasks.md`, the docs listed below. There is
no `docs/shared/story.md`; this is an infrastructure ticket without a feature story.

## Story fit
"User" here means the developer who starts B-01 next, plus the end user, who sees only the
placeholder screen.

- AC-1: **evidence incomplete.** Lockfile resolves `expo` to 58.x and the workspace is private
  under `apps/*` (Jest). `npm ls -w @gymbro/mobile` was not run.
- AC-2: met. `tsc --noEmit` exits 0 after `build:shared`, `strict: true`.
- AC-3: met. Base URL with and without a trailing slash gives `…/v1`.
- AC-4: met. Missing, empty, whitespace, malformed and `ftp` values throw; the message names the
  variable and never contains the value. The tester also proved this happens at module load.
- AC-5: met. `http://localhost:3000` is rejected in production and accepted with `__DEV__`.
- AC-6: **evidence incomplete.** The `.env.example` part passes (Jest). `git check-ignore
  apps/mobile/.env` was not run.
- AC-7: met. All 15 colour tokens, spacing, radii and touch size 48 match the styleguide.
- AC-8: met. Colour literals fail lint outside the theme and pass inside it.
- AC-9: met. Lint rejects disabled font scaling and multipliers below 2.
- AC-10: met. The boundary message appears when `shared/` imports a feature.
- AC-11: met. The logo is found as image "GymBros", the German text is shown, language `de`,
  nothing else is readable.
- AC-12: met. No interactive element.
- AC-13: met. No font-scaling limit, no fixed sizes, no animation.
- AC-14: met. Contrast 21:1 on `color.bg.default`.
- AC-15: met. Route file is thin; the text exists only in the i18n resource.
- AC-16: met. Dark UI, iOS and Android only, splash with logo on black, orientation not locked,
  name and slug correct, logo moved with identical bytes, `apps/Logo.jpeg` gone.
- AC-17: **evidence incomplete.** Root lint, build and tests are green for mobile and shared,
  and the API results are unchanged (known GB-001 failures, no diff in `apps/api`). The required
  clean `npm ci` on Node 26 was not run. Tests ran on Node 25.8.2.
- AC-18: **not evidenced.** The Docker validation (`mobile`, `api`, `shared` test and lint in
  the clan container) was not run at all, and there is no validation log in the ticket.
- AC-19: met. `expo export` writes ios and android bundles to a git-ignored `dist/`, exit 0.
- AC-20: **evidence incomplete.** The allowlist test (18 tests) passes, and root and
  `packages/shared` dependencies are unchanged. `npx expo install --check` was not run.
- AC-21: **evidence incomplete.** The onboarding and README contents pass (Jest).
  `npx expo config --json` with a copied `.env` was not run.

### Scope
- Nothing from "Out of scope" was built: no navigation beyond one screen, no API calls, no
  reusable UI components, no dev client, no light theme, no web.
- Dependencies stay within FR-17 (`setup.md`, AC-20 allowlist, stack ADR addendum updated by
  the architect).
- One small addition outside the plan: the `agentic_prisma_cache` volume in
  `.agentic/docker/compose.yml`. FR-12 allows changes there only where the app validation fails.
  The review accepts it with a reason. I do not reject the ticket for it, but it must be
  mentioned in the MR description (review note).

## Documentation checked
- [ ] README / onboarding updated (developer): `apps/mobile/README.md` is complete (FR-14) and
      `docs/onboarding.md` §2 has the copy and start commands. **The root `README.md` line 10
      still says "`apps/mobile` | Expo / React Native app (not scaffolded yet)".** That is wrong
      after this ticket.
- [x] architecture.md updated if the structure changed (architect): the app layout (§3) and the
      temporary slug `placeholder` are documented. The "safe area" wording under providers
      (line 68) is a review note for B-01. It does not block this ticket.
- [x] accessibility.md updated (tester): not required. The spec puts `docs/accessibility.md` out
      of scope, and it is due with the pre-release audit (architecture §7).
- [x] styleguide.md consistent with the change (ux-designer): §0 and §8 still name
      `apps/Logo.jpeg`. The spec records this as a follow-up for the ux-designer outside this
      ticket's file scope (Open question 1), so it does not block this ticket.

## Reasons for rejection
1. **Missing test evidence for the command parts of AC-1, AC-6, AC-17, AC-18, AC-20 and AC-21.**
   The run's permission policy refused these commands:
   - `npm ls -w @gymbro/mobile`
   - `git check-ignore apps/mobile/.env`
   - a clean `npm ci && npm run build:shared && npm run lint && npm test && npm run build` on
     Node 26
   - the clan Docker validation for `mobile`, `api` and `shared` (test and lint)
   - `npx expo install --check` in `apps/mobile`
   - `npx expo config --json` in `apps/mobile` with `.env` copied

   Each must run, and its exit code must be recorded in `test-report.md`. Handing them to Kübra
   as a manual pre-merge step contradicts the spec ("no manual check", decision of 2026-12-10).
   This is mainly an environment problem, not a code problem: the next run needs permission
   for `git`, `npm`, `npx expo` and `docker`, otherwise it will fail the same way.
2. **Root `README.md` is outdated.** It describes `apps/mobile` as "not scaffolded yet". It must
   say what the app is now (Expo SDK 58, placeholder screen) and point to
   `apps/mobile/README.md` (developer).

## Not a reason for rejection (for Kübra / follow-ups)
- **Trailing root dot** (`https://api.example.com.`, `https://192.0.2.1.`) is accepted. FR-7 does
  not cover it. This is a spec decision for Kübra. Recommendation (review and tester agree): add
  "one trailing dot is allowed" to FR-7.2.
- `docs/shared/knowledge/expo-app-setup.md:44` still allows `_` in host names. Owner:
  developer, knowledge phase.
- Unknown deep links show Expo Router's English "Unmatched Route" screen. This belongs to the
  first ticket with navigation. Proposal for the backlog: a German not-found route with an a11y
  test.
- `apiConfig` export from `providers/`: move it into `src/shared/config` in B-01 (review note).
