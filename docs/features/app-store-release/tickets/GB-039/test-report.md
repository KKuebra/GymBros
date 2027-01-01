---
passed: 10
failed: 0
---

# Test report: GB-039

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
All ten acceptance criteria hold. `npm run test:site` passes 69/69. I also read the HTML myself and grepped for forbidden words. The `/en` redirect and the 360 px rendering could not be run here and are unverified.

## Acceptance criteria
| AC | Test | Result |
|---|---|---|
| AC-1 | `infra/site/site.test.mjs::AC-1 de landing` / `AC-1 en landing`; read `index.html` and `en/index.html` by hand | pass |
| AC-2 | `site.test.mjs::AC-2 <page>` (8 pages, switch targets, `aria-current`, twin points back) | pass |
| AC-3 | `site.test.mjs::AC-3 <page>` (`lang`, title with GymBro and page name) | pass |
| AC-4 | `site.test.mjs::AC-4 de support` / `AC-4 en support`; read `hilfe.html` and `en/support.html` by hand | pass |
| AC-5 | `site.test.mjs::AC-5 de support` / `AC-5 en support` (`web.osm.1` is the first paragraph, both links, mailto) | pass |
| AC-6 | `site.test.mjs::AC-6 <page>`. My own `grep -ri` finds the forbidden words only in the `datenschutz.html` body (lines 29, 30, 46, 71, 72), which the spec excludes. No `noindex` anywhere. | pass |
| AC-7 | `site.test.mjs::AC-7 <page>` (brand link to the language home, footer links) | pass |
| AC-8 | `site.test.mjs::AC-8 <page>` (every internal href resolves through the Caddy `try_files` mapping) | pass |
| AC-9 | `site.test.mjs::AC-9 <page>`, `AC-9 style.css`, `AC-9 site.caddy`. No `<script>`, no `on*=`, no `img`, and the only `<link>` is `/style.css`. | pass |
| AC-10 | `site.test.mjs::AC-10 <page>` and `AC-10 style.css`. This covers only static prerequisites (viewport meta, `overflow-wrap: anywhere`, no tables, no fixed px widths). The real 360 px rendering is **not measured**. | pass (static only) |

## Coverage
- Function and edge cases:
  - Stub pages carry the `STUB: replaced by GB-040` marker and the "being prepared" line, with no legal claim.
  - The App Store link keeps the target `#`.
  - There is no redirect or script for the browser language.
  - The page table must list every HTML file on disk.
  - The `/en` (no slash) edge case is **unverified**: `caddy` is not installed here, and static analysis cannot prove it. Review note 2 says the same.
- Regression: `npm run test:site` runs 69 tests with 0 failures. The diff touches only `infra/site/`, `package.json` and docs, so I did not run the API and mobile suites. That is not checked.
- Integration / E2E: none. The site is static and has no JavaScript. A local Caddy run is not possible in this environment.
- Accessibility: not a requirement here (project override 2026-12-14), so I wrote no a11y tests.
- Basic security:
  - No scripts, no inline handlers and no external resources.
  - No forms or cookies, and the CSP is unchanged.
  - The only personal data is the contact data the spec already lists as public.
  - There is no input, authentication or error surface.

## Notes (not counted as failures)
- `datenschutz.html` still has the old test-group and TestFlight text in its body (`GymBros`, `Testgruppe`, `TestFlight`). This is intended until GB-040. If GB-040 is not merged before release, this text goes public, so put it on the release checklist.
- Manual checks still open:
  1. Run a local Caddy and open `/en`. It must show `/en/` and not return a 404.
  2. Check all pages at 360 px width for horizontal scrolling.
  3. Kübra reads the German and English wording in the PR. This includes the "within 24 hours" promise, which the spec does not require.
- `eslint` was not run on the `.mjs` test file (as in the review).

## Failures
None.
