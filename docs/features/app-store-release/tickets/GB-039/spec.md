---
ticket_id: GB-039
feature: app-store-release
type: feature
area: frontend
touched_services: [site]
depends_on: []
status: approved
---

# GB-039 — Website structure DE/EN: landing, support, language switch, no test wording

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `story.md` (US-7, US-14;
> AC-35, AC-40 site part, AC-57, AC-59), `design.md` §11 (pages) and §15 (ticket cut),
> `preview/notes.md` (wording rows `web.osm.1`, `web.support.1`), ADR "OSM gym catalog".
> Accessibility is not a requirement (project override 2026-12-14).

## Goal
The public website at the shared Caddy has a German and an English landing page and support page
with real contact data, the OSM/ODbL source statement, a visible language switch, and no test-group
wording or `noindex`. It is the page set that App Store Connect and the app link to. The legal texts
are written in GB-040; this ticket creates the pages they live on.

## Context
- Today `infra/site/` has `index.html` (German, `noindex`, "GymBros ... private Test-App ...
  TestFlight"), `datenschutz.html` (`noindex`, "Testgruppe"), `style.css`. Served by the shared Caddy
  with `try_files {path} {path}.html` and a strict CSP (`default-src 'none'; style-src 'self'
  'unsafe-inline'; img-src 'self'`), so: no scripts, no external resources.
- URL scheme (design §11): DE `/`, `/nutzungsbedingungen`, `/datenschutz`, `/hilfe`; EN `/en/`,
  `/en/terms`, `/en/privacy`, `/en/support`. GB-043 builds the in-app links from this scheme.
- Public contact data already published on the privacy page: Kübra Korkmaz, Tegernseer Landstraße 256,
  81549 München, `k_uebra@live.de`. Use exactly these.

## Scope
- Files in `infra/site/`: `index.html` (DE landing), `en/index.html`, `hilfe.html`,
  `en/support.html`; shared `style.css` extended for header, language switch and footer.
- **Stub pages** so no link is dead until GB-040 fills them: `nutzungsbedingungen.html`,
  `en/terms.html`, `en/privacy.html` (title, header, language switch, footer and one line saying the
  page is being prepared; marked with an HTML comment `STUB: replaced by GB-040`).
- `datenschutz.html`: only the shared shell (head without `noindex`, header, language switch, footer,
  title and `h1` without "Testgruppe"). Its body text is rewritten in GB-040.
- A repeatable check (§Test notes) that the rules below hold.

## Out of scope
- Terms and privacy texts (GB-040); App Store link target (placeholder only); imprint page.
- Changes to the Caddy config, CSP, domains or deploy scripts (expected unnecessary: `/en/` is served
  from `en/index.html` by the file server, `/en/terms` by `try_files {path}.html`). If the check in
  AC-9 fails with the existing config, the developer reports it instead of changing `infra/proxy/`.
- Screenshots, app icon artwork, analytics, cookies, forms, JavaScript.
- Android / Google Play wording.

## Acceptance criteria
- **AC-1** (AC-35) — Given the landing pages `/` and `/en/`, Then each states in its language: GymBro
  helps people find training partners at their gym; available in Germany and Thailand; for people
  aged 18 and over. Each shows an "App Store" link element with placeholder target `#` and the visible
  label "Im App Store laden" / "Download on the App Store" (the real URL is entered later by Kübra), and links to terms, privacy and support in the same language.
- **AC-2** (AC-35) — Given any page of the site, Then it has a language switch in the header with
  "Deutsch" and "English"; on a German page "English" links to the equivalent English page and the
  other way round (`/` ↔ `/en/`, `/hilfe` ↔ `/en/support`, `/datenschutz` ↔ `/en/privacy`,
  `/nutzungsbedingungen` ↔ `/en/terms`); the current language is marked as current.
- **AC-3** (AC-35) — Given any page, Then `<html lang>` is `de` on German and `en` on English pages,
  and the `<title>` contains "GymBro" and the page name in the page language.
- **AC-4** (AC-59) — Given the support pages `/hilfe` and `/en/support`, Then each shows the contact
  data listed in "Context" (name, postal address, mailto link), the sentence that questions, problems
  and deletion requests can be sent there, and short how-to text for: report a person, post or message
  ("..." menu or long press on a message), block a person (Settings > Blocked people), delete the
  account (Settings > Delete account) — the app wording from GB-044/049/050.
- **AC-5** (AC-40 site part) — Given the support pages, Then each names OpenStreetMap as the source of
  the gym data, links to `https://www.openstreetmap.org/copyright`, names the Open Database License
  (ODbL) 1.0 with a link to `https://opendatacommons.org/licenses/odbl/1-0/`, states that the gym list
  is a derivative database that is provided under the ODbL on request, and tells how to request it
  (email to the contact address). The first sentence is the table text `web.osm.1`.
- **AC-6** (AC-57) — Given all pages of `infra/site/` except `datenschutz.html` body text, Then none
  contains "Testgruppe", "TestFlight", "private Test-App", "private test app" or "GymBros", and none
  has a `robots` meta tag with `noindex`. The remaining body text of `datenschutz.html` is checked by
  GB-040 AC-14.
- **AC-7** — Given every page, Then the footer links to terms, privacy and support of its language and
  the title area links to the landing page of its language.
- **AC-8** — Given every internal link and the language switch targets, Then each resolves to an
  existing file of `infra/site/` (no dead internal link).
- **AC-9** — Given the CSP in `infra/proxy/site.caddy`, Then the pages use no script, no external
  stylesheet, font, image or request, and no inline event handler; CSS comes from `/style.css`.
- **AC-10** (story edge) — Given a viewport of 360 px width, Then no page needs horizontal scrolling
  for text content (long email and URL strings wrap).

## Edge cases
| Case | Expected |
|---|---|
| Visitor opens `/en` (no slash) | Served or redirected to `/en/`; not a 404 (file-server behaviour, verified in a local Caddy run or noted as unverified) |
| Visitor opens a DE page with an English browser | No automatic redirect; the switch is the only way (no scripts) |
| App Store URL not yet known | Link element keeps target `#`; the page does not claim the app is available "now" other than the button label |
| Stub page opened before GB-040 is merged | Shows the "being prepared" line, no legal claim |

## API calls used
None (static files).

## Texts reference
New texts for this ticket are drafted by the developer from the content list in AC-1 to AC-5 and are
reviewed by Kübra in the PR; German and English must carry the same facts. Verbatim from the wording
table: `web.support.1`, `web.osm.1` (DE/EN). Name is always "GymBro".

## Quality requirements
- Privacy: the pages set no cookies and load nothing from third parties (AC-9); the only personal data
  shown is the contact data that is already public.
- Compatibility: current Safari (iOS 17+) and a desktop browser; no JavaScript needed.
- Maintainability: one shared `style.css`; page structure (header, nav, footer) identical across pages.

## Test notes
- The validate service `site` (`.agentic/workflow.yaml`, `.agentic/docker/compose.yml`; command
  `npm run test:site`, no `npm ci`) runs the site tests. This ticket adds the root script
  `test:site` = `node --test infra/site/` (Node's built-in runner, no new package) and the test file
  `infra/site/site.test.mjs`. The service's command fails until this ticket lands (same pattern as
  `mobile` before its scaffold). The test parses the HTML files with plain string/regex checks for:
  AC-2 (switch targets), AC-3, AC-6 (forbidden words, `noindex`), AC-7, AC-8 (links resolve to files),
  AC-9 (no `<script>`, no `http(s)://` in `src`/`href` of stylesheets/images/fonts, no `on*=`).
- Contents of AC-1, AC-4, AC-5 are asserted by required-substring checks per page (contact email,
  `openstreetmap.org/copyright`, `odbl`).
- Manual (Kübra, in the PR): read the German and English wording.
