# Tasks: GB-039

Ordered, each independently testable. Feature ticket: every task ships with its tests.
Run one task's checks with `node --test --test-name-pattern=<pattern> "infra/site/*.test.mjs"`.
The full `npm run test:site` is green after T5.

## T1 — Test harness and root script
- **Files**: `package.json` (script `test:site`), `infra/site/site.test.mjs` (helpers: list html
  files, path-to-file mapping, page-pair table, forbidden-word helper with fixture self-test;
  generic checks for AC-2, AC-3, AC-6, AC-7, AC-8, AC-9, AC-10 static part).
- **Tests**: the file itself. Helper self-tests pass; generic checks are red against the old pages
  (`noindex`, "Testgruppe"), which is the TDD starting point.
- **Depends on**: none

## T2 — Stylesheet for the shell
- **Files**: `infra/site/style.css` (header, brand, `.lang-switch`, current marker, footer, link
  list, store button, `overflow-wrap: anywhere`).
- **Tests**: `site.test.mjs` AC-9 / AC-10 static checks on `style.css` (no `@import`, no
  `url(http`, `overflow-wrap` present).
- **Depends on**: T1

## T3 — Shell pages: `datenschutz.html` and the three stubs
- **Files**: `infra/site/datenschutz.html` (shell only, body untouched),
  `infra/site/nutzungsbedingungen.html`, `infra/site/en/terms.html`, `infra/site/en/privacy.html`
  (comment `STUB: replaced by GB-040` + one "being prepared" line).
- **Tests**: `site.test.mjs` generic AC-2, AC-3, AC-6 (outside `<main>` for `datenschutz.html`),
  AC-7, AC-8 for these four files; stub comment present in the three stubs.
- **Depends on**: T2

## T4 — German landing and support
- **Files**: `infra/site/index.html` (rewrite), `infra/site/hilfe.html`.
- **Tests**: `site.test.mjs` AC-1 (DE), AC-4 (DE: email, address, mailto, report/block/delete),
  AC-5 (DE: OSM and ODbL links, `web.osm.1` DE sentence); generic checks now cover these files.
- **Depends on**: T3

## T5 — English landing and support
- **Files**: `infra/site/en/index.html`, `infra/site/en/support.html`.
- **Tests**: `site.test.mjs` AC-1 (EN), AC-4 (EN), AC-5 (EN, `web.osm.1` EN sentence); the pair table
  now has all four pairs, so AC-2 switch targets are checked in both directions; full
  `npm run test:site` green.
- **Depends on**: T4

## T6 — Docs and final check
- **Files**: `docs/index.md` (only if it lists site files: one line for the test file).
- **Tests**: `npm run test:site`, `npm run lint`, `npm run format:check` (new `.mjs` must pass
  Prettier).
- **Depends on**: T5
