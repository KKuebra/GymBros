# Static website (`infra/site/`)

> Knowledge entry. Shared because the site carries the landing page, legal pages (legal-pages,
> GB-040) and support/contact (support-contact) for more than one feature.

## Question
How is the public website built, what constraints apply, and how do I add or change a page
without breaking the checks?

## Answer
- **Hand-written HTML, no build, no template.** Each page repeats the same shell (header with
  brand link, language switch, footer with terms · privacy · support). Consistency is enforced
  by `infra/site/site.test.mjs`, not by a generator. Rejected options: static site generator,
  Caddy `templates` directive (proxy change), client-side include (needs a script, see CSP).
- **URL → file mapping** follows Caddy `try_files {path} {path}.html` in `infra/proxy/site.caddy`:
  `/` → `index.html`, `/en/` → `en/index.html`, `/x` → `x.html`, `/en/x` → `en/x.html`.
  Use absolute paths in links (`/style.css`, `/hilfe`, `/en/support`), no `.html` suffix.
- **Page pairs (language switch targets):** `/` ↔ `/en/`, `/hilfe` ↔ `/en/support`,
  `/datenschutz` ↔ `/en/privacy`, `/nutzungsbedingungen` ↔ `/en/terms`. The current language is
  marked with `aria-current="page"` (the test checks it).
- **CSP is `default-src 'none'`** with only `style-src 'self' 'unsafe-inline'` and `img-src 'self'`.
  So: no `<script>`, no `on…=` attributes, no external stylesheet, font or image. External
  *anchors* (`mailto:`, openstreetmap.org, ODbL text) are fine — navigation is not a loaded resource.
- **Adding a page:** add one line to `PAGES` in `site.test.mjs` (file, path, lang, twin, title),
  plus its twin in the other language. The test fails if an HTML file on disk is missing from
  the table, if an internal link does not resolve to a file, or if a forbidden word appears.
- **Forbidden words** (no test-phase wording on the public site): `Testgruppe`, `TestFlight`,
  `private Test-App`, `private test app`, `GymBros`, and no `noindex`.
  `datenschutz.html` is checked only outside `<main>` until GB-040 rewrites its body — the old
  test-group text there is still public until then (release checklist item).
- **Stubs:** `nutzungsbedingungen.html`, `en/terms.html`, `en/privacy.html` carry
  `<!-- STUB: replaced by GB-040 -->`. GB-040 removes the marker and the `STUBS` entry in the test.
- **App Store link** is `href="#"` as a placeholder; the test asserts the element and label, not
  the target, so inserting the real URL keeps it green.
- **Running the check:** `npm run test:site` = `node --test "infra/site/*.test.mjs"`. Keep the glob
  quoted: Node treats positional arguments as globs itself; a bare directory argument
  (`node --test infra/site/`) is not reliable in current Node versions. The Docker `site` service
  runs it **without `npm ci`**, so the test may use Node built-ins only.
  Single AC: `node --test --test-name-pattern="AC-5" "infra/site/*.test.mjs"`.
- **Not covered by the test** (needs a real Caddy/browser, unverified in GB-039):
  `/en` without slash should redirect to `/en/`; pages at 360 px width without horizontal scroll.
  The test only checks prerequisites (viewport meta, `overflow-wrap: anywhere` on `body`, no
  tables, no fixed px widths).

## Where it applies
- `infra/site/*.html`, `infra/site/en/*.html`, `infra/site/style.css`, `infra/site/site.test.mjs`
- `infra/proxy/site.caddy` (CSP and `try_files`; do not change it from a site ticket)
- GB-040 (legal texts), any later support or landing change

## Source
- GB-039 spec, plan, review and test report
- https://nodejs.org/api/test.html#running-tests-from-the-command-line
- https://caddyserver.com/docs/caddyfile/directives/try_files

_Last confirmed: 2026-12-28 in GB-039_
