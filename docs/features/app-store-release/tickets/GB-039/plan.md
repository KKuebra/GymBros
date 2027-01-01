# Plan: GB-039

> Written by the software-architect in the plan phase, next to `tasks.md`.

## Approach
Hand-written static HTML, no build step, no script, no new package. The site is eight small pages
plus one stylesheet; a generator or template engine would be heavier than the duplication it
removes (the shell is ~20 lines). Consistency is enforced by the `node --test` check instead:
the check, not a template, guarantees that header, language switch and footer are the same
everywhere (AC-2, AC-7).

**Shared shell** (identical markup on all pages, only text and links differ per language):

```html
<header class="site-header">
  <a class="site-header__brand" href="/">GymBro</a>          <!-- /en/ on EN pages -->
  <nav class="lang-switch" aria-label="Sprache">             <!-- "Language" on EN -->
    <a href="/" lang="de" aria-current="page">Deutsch</a>     <!-- marks the current language -->
    <a href="/en/" lang="en" hreflang="en">English</a>
  </nav>
</header>
<main>…</main>
<footer class="site-footer"><nav>terms · privacy · support</nav></footer>
```

BEM class names, one `style.css`. Language switch targets per pair come from the spec table
(`/` ↔ `/en/`, `/hilfe` ↔ `/en/support`, `/datenschutz` ↔ `/en/privacy`,
`/nutzungsbedingungen` ↔ `/en/terms`). The current language is marked with `aria-current="page"` and
a CSS style that is not colour-only (bold). No a11y tests (project override).

**URLs and links:** absolute paths (`/style.css`, `/hilfe`, `/en/support`), matching the Caddy
`try_files {path} {path}.html` scheme and the CSP. The test maps a path to a file:
`/` → `index.html`, `/en/` → `en/index.html`, `/x` → `x.html`, `/en/x` → `en/x.html`,
`/style.css` → itself. `mailto:`, `https://www.openstreetmap.org/copyright` and the ODbL URL are
external *anchors* (navigation, not loaded resources, allowed by the CSP); `#` is the App Store
placeholder.

**Test** (`infra/site/site.test.mjs`, `node:test` + `node:assert` + `node:fs`, no dependency):
reads all `*.html` below `infra/site/` (recursive `readdir`) and checks per AC with string/regex
checks. Page pairs and expected substrings live in one table at the top of the file, so adding a
page is one line. Root script `test:site`: `node --test "infra/site/*.test.mjs"` (quoted glob; Node
treats positional arguments as globs, a bare directory argument is not reliable in current Node
versions. Deviation from the spec text `node --test infra/site/`, same effect).

## Reused
- `infra/site/style.css` (extend, keep existing rules) and the existing `datenschutz.html` body.
- Public contact data and the controller wording of the current privacy page (spec "Context").
- `web.support.1` and `web.osm.1` verbatim from `preview/notes.md` (table rows, DE and EN).
- Validate service `site` in `.agentic/workflow.yaml` / `.agentic/docker/compose.yml`: already runs
  `npm run test:site`; nothing to change there.
- No Caddy, CSP or deploy change (spec: out of scope).

## Changes
- `package.json` — add script `"test:site": "node --test \"infra/site/*.test.mjs\""`. No workspace,
  no dependency.
- `infra/site/site.test.mjs` — new, the repeatable check (AC-2, 3, 6, 7, 8, 9 generic; AC-1, 4, 5
  content substrings; AC-10 static part, see Risks).
- `infra/site/style.css` — add header, brand, language switch, current-language marker, footer,
  link list, App Store button-like link, `overflow-wrap: anywhere` on `body` (AC-10: long email and
  URLs wrap). Keep the existing `:root`, `body`, `h1, h2`, `table` rules.
- `infra/site/index.html` — rewrite as DE landing: facts of AC-1, App Store link `href="#"` with
  label "Im App Store laden", links to terms, privacy, support. No `noindex`, no test wording.
- `infra/site/en/index.html` — new EN landing, same facts, "Download on the App Store".
- `infra/site/hilfe.html`, `infra/site/en/support.html` — new: `web.support.1` + mailto, contact
  block (name, address, email), sentence that questions, problems and deletion requests can be sent
  there, how-to for report / block / delete (app wording of GB-044/049/050), OSM section starting
  with `web.osm.1`, links to openstreetmap.org/copyright and the ODbL 1.0 text, derivative database
  provided under the ODbL on request by email.
- `infra/site/nutzungsbedingungen.html`, `infra/site/en/terms.html`, `infra/site/en/privacy.html` —
  stubs: shell + `<!-- STUB: replaced by GB-040 -->` + one "being prepared" line.
- `infra/site/datenschutz.html` — shell only: new head (no `noindex`), header, switch, footer, title
  "Datenschutzerklärung – GymBro", `h1` without "Testgruppe". Body sections stay untouched (GB-040
  rewrites them; AC-6 excludes this body text by design).
- `docs/index.md` — only if it lists the site files: one line for the test file.
- `docs/architecture.md` — no change (no structural change; `infra/site` already exists).

Titles: `GymBro – <page name>` (DE: Startseite, Hilfe und Kontakt, Nutzungsbedingungen,
Datenschutzerklärung; EN: Home, Support, Terms of use, Privacy policy).

## Test strategy
- Feature on static files: one `node:test` file is the only sensible level.
  - Generic, over every `*.html`: `lang` vs. folder and title contains "GymBro" (AC-3); no
    `noindex`; forbidden words "Testgruppe", "TestFlight", "private Test-App", "private test app",
    "GymBros" (AC-6; for `datenschutz.html` only outside `<main>`); footer links and brand link
    (AC-7); language switch target and current marker (AC-2); every internal `href`/`src` resolves
    to a file (AC-8); no `<script`, no `on…=` attribute, no external URL in `<link>`, `<img>`,
    `<source>`, stylesheet is `/style.css` (AC-9); `infra/proxy/site.caddy` still contains
    `default-src 'none'` (AC-9 sanity).
  - Content per page from the table: AC-1 (landing: `href="#"`, store label, 18, Germany and
    Thailand in the page language, links to terms/privacy/support), AC-4 (support: email, address,
    mailto, report/block/delete how-to), AC-5 (support: `openstreetmap.org/copyright`,
    `opendatacommons.org/licenses/odbl/1-0/`, `ODbL`, the exact `web.osm.1` sentence first).
  - Self-test of the forbidden-word helper with a bad fixture string so the check cannot pass
    vacuously.
- Per-task runs: `node --test --test-name-pattern=<ac> "infra/site/*.test.mjs"`. The full suite is
  green after T5.
- Docker: the `site` service runs `npm run test:site` without `npm ci`, so the test uses only Node
  built-ins.
- Manual: Kübra reads the DE and EN wording in the PR (spec).

## Decisions
- none (no ADR: hand-written HTML plus a test is the simplest option and affects no other feature).
  Rejected: a static site generator or template include (new tooling for eight pages), the Caddy
  `templates` directive (proxy change, out of scope), a client-side include (needs a script, which
  the CSP forbids).

## Risks / open questions
- **AC-10 (360 px, no horizontal scroll) cannot be measured with `node --test`.** Decision: the
  test asserts the static prerequisites (viewport meta tag on every page, `overflow-wrap: anywhere`
  in `style.css`, no fixed pixel widths, no tables on new pages). Real rendering is noted as not
  verified in the headless run; Kübra can check it in the PR preview.
- **`/en` without slash (edge case):** expected Caddy behaviour (directory → redirect to `/en/`) is
  not testable in `node --test`; recorded as unverified unless the tester runs a local Caddy. If it
  returns 404, the developer reports it and does not change `infra/proxy/` (spec).
- **`test:site` glob** deviates from the spec wording (see Approach); the outcome is the same.
- **Old text in the `datenschutz.html` body** (Testgruppe, TestFlight, Geburtsdatum) stays until
  GB-040 by design, so AC-6 skips that body. If GB-040 does not land before the release, this text
  would be public: noted for the release checklist.
- **Current-language marker:** `aria-current="page"` is the cheapest testable marker for AC-2. It is
  ordinary markup practice, not an a11y acceptance check.
- **App Store link `#`:** clicking only scrolls to the top; acceptable placeholder. When Kübra
  inserts the real URL, the test still passes (it asserts the element and label, not the target).
- Page text is drafted by the developer from the AC content list; Kübra reviews it in the PR.
