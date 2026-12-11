---
blocker: 0   # must be fixed before the tester sees it
note: 5      # worth knowing, does not block
---

# Review: GB-002

> Written by the software-architect in the review phase (round 2, after `review_fix`).
> Diff reviewed: `main...feat/GB-002-gb-002-expo-app-skeleton-apps-mobile` (commits `8b5d36d`,
> `f88838b`, `9b4a32d`). Re-run locally during review: `npm run build:shared`,
> `npm test -w @gymbro/mobile` (11 suites, 74 tests, green), `npm run lint -w @gymbro/mobile`
> (ESLint + `tsc --noEmit`, exit 0), `npm run lint -w @gymbro/shared` (exit 0).

## Verdict
Clean. The round-1 blocker is fixed: `src/shared/{ui,api,lib}/.gitkeep` exist and
`apps/mobile/test/layout.test.ts` guards the FR-3 layout. The notes from round 1 still apply and
are carried over; none blocks the tester.

## Blockers
None.

## Notes
- `apps/mobile/src/shared/config/api-config.ts:14` — `BASE_URL_PATTERN` accepts any
  non-whitespace host, so `https://:3000` or `https://..` pass the start check and fail only at the
  first request in B-01; that weakens the fail-fast of FR-7 (React Native's `URL` does not
  validate, see `docs/shared/knowledge/expo-app-setup.md:39-42`). → Require the host to start with
  an alphanumeric character or `[` (IPv6), e.g. `^(https?):\/\/[A-Za-z0-9[][^\s/?#@]*(\/[^\s?#]*)?$`,
  and add `https://:3000` to the AC-4 rejection cases. Not required by the spec matrix, hence a note.
- `apps/mobile/src/providers/AppProviders.tsx:8` — `apiConfig` is exported from `providers/`.
  If B-01 imports it into `src/shared/api`, `shared/` depends on `providers/`, the wrong direction
  of architecture §3. → In B-01, move the module-scope `readApiConfig()` result into
  `src/shared/config` (e.g. `export const apiConfig = readApiConfig()` in `config/index.ts`) and
  keep `AppProviders` importing it only for the fail-fast side effect.
- `docs/architecture.md:68` — says the providers include "safe area", but
  `apps/mobile/src/providers/AppProviders.tsx:12` deliberately relies on Expo Router's root
  `SafeAreaProvider` (knowledge file confirms). A B-01 developer reading §3 may add a second
  `SafeAreaProvider`. → Change to "(i18n init, config check, status bar; safe area comes from
  Expo Router's root; later query client, auth session)".
- `.agentic/docker/compose.yml:10-12,27,47,63` — new `agentic_prisma_cache` volume, outside the
  plan. FR-12 allows touching `.agentic` only where the app validation fails; the comment gives a
  concrete reason (network failures of the API `postinstall` `prisma generate` during `npm ci`
  break `mobile` runs). Harmless for `api`/`shared`. Clan reads the validation config from the
  main checkout, so it only takes effect after merge. → Mention it in the MR description.
- `docs/shared/knowledge/expo-app-setup.md:56-57` — the command checks `npx expo config --json`
  (AC-21) and `npx expo install --check` (AC-20) were not run in the implement phase; AC-1, AC-2,
  AC-6 (`git check-ignore`), AC-17, AC-18 and AC-19 have no recorded exit codes either. → Tester
  runs and records them in `test-report.md`; if `npx expo config --json` rejects the top-level
  `splash` key, that becomes a bug for this ticket (FR-15).

## Done in this review
- Stack ADR addendum (FR-17) is in place from round 1:
  `docs/shared/decisions/2026-12-09-tech-stack.md`, "Addendum 2026-12-11 — installed app
  packages (GB-002)" (14 packages incl. `@types/react` and `eslint-plugin-react-hooks`). It
  matches `apps/mobile/package.json` and the AC-20 allowlist in
  `apps/mobile/test/dependencies.test.ts:16-40` one to one.

## Checked
- [x] Every acceptance criterion is implemented — AC-3 to AC-16, AC-20 (Jest part), AC-21 (Jest
      part) by named tests; FR-3 now covered by `test/layout.test.ts`; command-only ACs are for
      the tester (see notes)
- [x] Architecture and layer boundaries respected — routes thin (`src/app/index.tsx` import +
      render, checked by AC-15), `process.env` read only in `src/shared/config`, colour literals
      only in `src/shared/theme`, `appBoundaries` active, `packages/shared` holds one constant only,
      no new root or shared dependency
- [x] Error handling, input validation, no secrets in code — FR-7 message is a constant without
      the value; https only outside `__DEV__`; credentials, query and fragment rejected; no ATS or
      cleartext exception; `.env` ignored; `.env.example` holds a public dev URL
- [x] Tests cover the change — every Jest-checkable AC id appears in a test name (NFR-6); a11y by
      role and name (AC-11), no interactive element (AC-12), scaling proxies (AC-13), computed
      contrast (AC-14); theme compared row by row with styleguide §2 (16 tokens, the table wins
      over the "15" in the spec, as decided in the plan)
- [x] Lint rules (function length, complexity) hold — `npm run lint -w @gymbro/mobile` exit 0

Open follow-ups (not this ticket): logo path in `docs/styleguide.md` §0 and §8 (ux-designer);
API to import `API_VERSION_PREFIX` instead of hard-coding `v1` (chore).
