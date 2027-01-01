# Static website (`infra/site/`)

> Knowledge entry. Shared because the site carries the landing page, legal pages (legal-pages,
> GB-040) and support/contact (support-contact) for more than one feature.

## Question
How is the public website built, what constraints apply, and how do I add or change a page
without breaking the checks?

## Answer
- **Hand-written HTML, no build, no template.** Each page repeats the same shell (header with
  brand link, language switch, footer with terms · privacy · support). Consistency is enforced
  by `infra/site-tests/site.test.mjs`, not by a generator. Rejected options: static site generator,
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
  `private Test-App`, `private test app`, `GymBros`, and no `noindex`. This applies to every file
  in `infra/site/`. The four legal pages must not contain "Likes" or "Matches" either.
- **Tests live in `infra/site-tests/`, never in `infra/site/`:** `publish-site.sh` copies the whole
  of `infra/site/`, so any file there becomes public.
- **Legal pages:** `infra/site-tests/legal.test.mjs` checks facts per `<section id="…">` and that the
  German and English page have the same section ids, numbers and dates. Change both languages
  together. Rules and open legal items: `docs/features/app-store-release/legal-review.md`.
- **Legal page pitfalls** (what makes the tests fail unexpectedly):
  - Numbers are compared as digits over the whole `<main>`: "10" in German and "ten" in English
    fails. Dates are exempt only inside `<time datetime="…">`.
  - "24 Stunden"/"24 hours", "30 Tage"/"30 days" and "12 Monate"/"12 months" may appear only once per
    privacy page. Do not repeat a retention value in another section.
  - "matches" is forbidden in any use, also as a verb and in HTML comments.
  - The `DRAFT` comment (line 2 of each legal page) and the `OPEN: PDPA` comment are asserted and
    visible in the public page source. When Kübra approves the texts, remove the comments and their
    assertions in `legal.test.mjs` together.
- **App Store link** is `href="#"` as a placeholder; the test asserts the element and label, not
  the target, so inserting the real URL keeps it green.
- **Running the check:** `npm run test:site` = `node --test "infra/site-tests/*.test.mjs"`. Keep the
  glob quoted: Node treats positional arguments as globs itself; a bare directory argument
  (`node --test infra/site-tests/`) is not reliable in current Node versions. The Docker `site` service
  runs it **without `npm ci`**, so the test may use Node built-ins only.
  Single AC: `node --test --test-name-pattern="AC-5" "infra/site-tests/*.test.mjs"`.
- **Not covered by the test** (needs a real Caddy/browser, unverified in GB-039):
  `/en` without slash should redirect to `/en/`; pages at 360 px width without horizontal scroll.
  The test only checks prerequisites (viewport meta, `overflow-wrap: anywhere` on `body`, no
  tables, no fixed px widths).

## Where it applies
- `infra/site/*.html`, `infra/site/en/*.html`, `infra/site/style.css`, `infra/site-tests/`
- `infra/proxy/site.caddy` (CSP and `try_files`; do not change it from a site ticket)
- GB-040 (legal texts), any later support or landing change

## Source
- GB-039 and GB-040 spec, plan, review and test report
- https://nodejs.org/api/test.html#running-tests-from-the-command-line
- https://caddyserver.com/docs/caddyfile/directives/try_files

_Last confirmed: 2027-01-01 in GB-040 (`npm run test:site`; delivery by Caddy not checked)_
