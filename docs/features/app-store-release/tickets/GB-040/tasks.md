# Tasks: GB-040

Ordered, each independently testable. Every task ships with its tests; `npm run test:site` is green
after each. Structure, section ids and assertions are in `plan.md`.

## T1 — Move the site check out of the published directory
- **Files**: `infra/site/site.test.mjs` → `infra/site-tests/site.test.mjs` (`git mv`),
  `infra/site-tests/helpers.mjs` (new), `package.json` (`test:site`)
- **Tests**: the existing GB-039 tests pass unchanged in content from the new place (same number of
  tests before and after); `infra/site/` contains no `.mjs` file
- **Depends on**: none

## T2 — Terms of use DE and EN
- **Files**: `infra/site/nutzungsbedingungen.html`, `infra/site/en/terms.html`,
  `infra/site-tests/site.test.mjs` (drop both terms pages from `STUBS`)
- **Tests**: `infra/site-tests/legal.test.mjs` (new) proving AC-1 to AC-6, AC-15 for this pair, the
  DRAFT comment and no "Likes"/"Matches"
- **Depends on**: T1

## T3 — Privacy policy DE and EN
- **Files**: `infra/site/datenschutz.html`, `infra/site/en/privacy.html`, `infra/site/style.css`
  (remove table rules), `infra/site-tests/site.test.mjs` (remove `STUBS`,
  `BODY_CHECKED_ELSEWHERE`, `checkedHtml`, `withoutMain`)
- **Tests**: `infra/site-tests/legal.test.mjs` proving AC-7 to AC-13, AC-15, AC-16 (date at the
  end), DRAFT and `OPEN:` comments; AC-14 over every file in `infra/site/`
- **Depends on**: T2

## T4 — Review checklist and knowledge
- **Files**: `docs/features/app-store-release/legal-review.md` (new),
  `docs/shared/knowledge/static-website.md`
- **Content of `legal-review.md`** (English, not published): table *statement · page and section ·
  source (design/ADR) · implementing ticket · Kübra's check*, covering at least every item of AC-17;
  then open items (plan Risks 1 to 6, access log retention marked as blocker for publishing); rules:
  bump `CURRENT_TERMS_VERSION` and both page headers together; any design change touching data or
  retention updates both privacy pages; publish only after the described features are deployed.
- **Tests**: `infra/site-tests/legal.test.mjs` proving AC-17: the file exists and names the four
  pages, `30 days`, `12 months`, `PDPA`, `ODbL`, `non-trader`, `netcup`, `Brevo`, `tracking`
- **Depends on**: T3
