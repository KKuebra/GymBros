# Plan: GB-040

> Written by the software-architect in the plan phase, next to `tasks.md`.

## Approach
Same pattern as GB-039: hand-written static HTML, no build, no script, no new package. Only the
`<main>` of the four legal pages is written; the shell (header, language switch, footer) stays. The
`node:test` check guarantees facts, numbers and DE/EN parity. `legal-review.md` is Kübra's checklist.

### Page structure (DE and EN use the same ids in the same order)
Each block is `<section id="…">` with an `<h2>`. Lists are `<ul>`, never `<table>` (360 px, and the
GB-039 no-table check). First line of each file after the doctype:
`<!-- DRAFT: team text, not legal advice, review by Kübra before publishing -->`.

**Terms** (`nutzungsbedingungen.html`, `en/terms.html`): below the `h1` one line
`Version 2027-01 · Stand|Last updated: <time datetime="2027-01-01">…</time>`.

| Section id | Content | AC |
|---|---|---|
| `operator` | Kübra Korkmaz, Tegernseer Landstraße 256, 81549 München, mailto; free of charge | 6 |
| `age` | `web.terms.1` verbatim | 2 |
| `community-rules` | `web.terms.2` verbatim, then the list: harassment, insults, threats, sexual or suggestive content, suggestive profile or training photos, spam, fake profiles | 3 |
| `reporting` | `web.terms.3` verbatim; the operator can remove content and delete accounts for violations | 4 |
| `account` | delete at any time in the app (Settings > Delete account); `del.keep` verbatim | 5 |

**Privacy** (`datenschutz.html`, `en/privacy.html`):

| Section id | Content | AC |
|---|---|---|
| `controller` | controller with address and mailto | 16 |
| `data` | one `<ul>` with exactly the AC-7 categories. After the list: one sentence that the date of birth entered at sign-up is used to check the age and is not stored; one short "technical data" paragraph (see Risks 2) | 7 |
| `purposes` | purpose → legal basis: account, matching, chat, posts = Art. 6(1)(b); safety, moderation, abuse prevention, server logs = (f); photo and camera access in the app = (a), can be withdrawn. Other members see profile and posts | 16 |
| `safety` | heading "Meldungen und Sicherheit" / "Reports and safety": AC-8 facts; 10 messages, 300 characters | 8 |
| `retention` | the AC-9 statements, one list item each; backups 7 days (up to 7 more days after purge or deletion); web server access logs deleted after 7 days at the latest | 9, 12 |
| `recipients` | netcup GmbH (hosting of server, database, photos; Germany), Brevo (Sendinblue SAS; verification codes and report notifications; France/EU), Apple (App Store distribution, own responsibility; locations per Apple). Expo only to build the app; no push notifications; no sale, no advertising | 10 |
| `gyms` | gym list from OpenStreetMap (ODbL, link to openstreetmap.org/copyright); a data source, not a recipient, no user data sent; search text neither stored nor logged | 11 |
| `rights` | delete in the app (immediate) or by email; access, rectification, erasure, restriction, portability, objection, withdrawal of consent; complaint to a supervisory authority | 12 |
| `thailand` | `<!-- OPEN: PDPA wording to be checked by Kübra -->`; names the Thai Personal Data Protection Act (PDPA); operated from Germany, servers in Germany | 13 |

After the last section: `Stand|Last updated: <time datetime="2027-01-01">…</time>` (AC-16). The old
"Zurück" link goes; brand link and footer already cover navigation.

Wording: German uses "du" (as the app, the support page and the verbatim texts). Use the app's
terms "Trainingsanfragen"/"training requests" and "Trainingspartner"/"training partners"; never
"Likes" or "Matches" (also not "matches" as an English verb). The date is the implementation day,
identical in all four files.

### Moving the site check out of the published directory
`infra/scripts/publish-site.sh` copies the whole of `infra/site/`, so `site.test.mjs` is served
publicly, and it contains the forbidden words. AC-14 forbids them in any file of that directory. So
the check moves to `infra/site-tests/` and `test:site` points there. Script name, validate service
and the publish script stay unchanged.

## Reused
- `infra/site/style.css`, the page shell and `CONTACT`, `OSM_COPYRIGHT`, forbidden-word helper of
  the GB-039 check.
- Facts of the current `datenschutz.html` (controller, netcup, Brevo, backups, logs, rights).
- Verbatim `web.terms.1-3`, `del.keep` from `preview/notes.md`.
- `docs/shared/knowledge/static-website.md`, `knowledge/terms-versioning.md`, design §4.4 and §11,
  ADRs "report storage, hiding and retention" and "moderation through email and operator scripts".

## Changes
- `infra/site/nutzungsbedingungen.html`, `infra/site/en/terms.html` — stub replaced (structure above).
- `infra/site/datenschutz.html`, `infra/site/en/privacy.html` — body replaced.
- `infra/site/style.css` — remove the `table`/`th, td` rules (unused afterwards); add `.doc-meta`
  only if the version line needs it.
- `infra/site/site.test.mjs` → `infra/site-tests/site.test.mjs` (`git mv`): `SITE_DIR` =
  `../site`, `CADDY_FILE` = `../proxy/site.caddy`; drop `STUBS` and its test,
  `BODY_CHECKED_ELSEWHERE`, `checkedHtml`, `withoutMain`.
- `infra/site-tests/helpers.mjs` — new: `SITE_DIR`, `read`, `textOf`, `section`, `findForbidden`,
  file listing; used by both test files.
- `infra/site-tests/legal.test.mjs` — new: content checks of this ticket.
- `package.json` — `"test:site": "node --test \"infra/site-tests/*.test.mjs\""`.
- `docs/features/app-store-release/legal-review.md` — new.
- `docs/shared/knowledge/static-website.md` — new test path, stubs and exception gone.
- No change to `infra/proxy/`, API, app or `packages/shared`; `docs/architecture.md` unchanged.

## Test strategy
Static files: `node:test` with built-ins only (the `site` service runs without `npm ci`).
`legal.test.mjs` asserts values inside the section that must carry them, not anywhere on the page.

- AC-1: "2027-01" in the version line, "Stand"/"Last updated" with `<time datetime>`; the version
  also equals `CURRENT_TERMS_VERSION`, read as text from
  `packages/shared/src/contracts/common.ts`.
- AC-2 to AC-6: verbatim sentences per language, rule keywords, contact data, free of charge.
- AC-8 to AC-13: `10`, `300` in `#safety`; `24`, `30 Tage|30 days`, `12 Monate|12 months` in
  `#retention`, `7 Tage|7 days` for backups and logs; netcup, Brevo, Apple, Expo in `#recipients`;
  OpenStreetMap, ODbL in `#gyms`; PDPA and the `OPEN:` comment in `#thailand`.
- AC-7: `#data` has one `<ul>` with 15 items, equal count in DE and EN; every sentence containing
  "Geburtsdatum"/"date of birth" also says "nicht gespeichert"/"not stored". The meaning of the
  items is the tester's checklist.
- AC-14: forbidden words and `noindex` meta over every file in `infra/site/`; `\b(likes|matches)\b`
  (case-insensitive) absent from the four legal pages, comments included.
- AC-15: per pair, equal ordered list of section ids, equal set of numbers in `<main>` text after
  removing `<time>` elements, equal `datetime` values.
- DRAFT comment on all four pages.
- AC-7, 8, 12, 13, 16, 17 wording is also reviewed by the tester; legal correctness is Kübra's.

## Decisions
- none (no ADR). Moving the check is a local change. Rejected: keeping it in `infra/site/` with
  split-up string literals (dodges AC-14, file stays public); excluding it in `publish-site.sh`
  (changes the deploy script and still fails AC-14 literally).

## Risks / open questions
1. **Access log retention may be untrue (needs Kübra before publishing).** `infra/proxy/site.caddy`
   sets `roll_size 10MiB` and `roll_keep_for 168h`. From memory, not verified here (web access was
   not available): Caddy rolls by size and `roll_keep_for` removes only rolled files, so with low
   traffic the active log can keep entries longer than 7 days. The page states 7 days as AC-12
   demands. Put it in `legal-review.md` as a blocker for publishing. Recommendation: a small infra
   ticket (time-based rotation, checked against the server's Caddy version); check the oldest entry
   in `/data/gymbro-access.log` on the server.
2. **Stored data outside the AC-7 list:** hashed session tokens and e-mail codes, timestamps, saved
   deck filter, IP address in memory for rate limiting, API logs with internal user ids (rotated by
   size, not time). "Exactly these categories" keeps them out of the list; the page names them in the
   separate "technical data" paragraph so it stays truthful. Listed in `legal-review.md`.
3. **Mail provider of the contact address:** contact, deletion requests and report notifications go
   to `k_uebra@live.de` (Microsoft), which AC-10 and the design do not list. Not added by the team;
   open item in `legal-review.md`. Recommendation: list it or use an address on the own domain.
4. **Publish order:** the texts describe deletion, blocking, reports, retention, gym search and
   `locale` (GB-029, 032, 034 to 037), partly not built yet. Publish the site only after these are
   deployed; noted in `legal-review.md`.
5. **Not drafted, because no AC asks for it:** liability, licence for user content, governing law,
   changes of the terms, objection against moderation decisions (possibly required by the EU DSA),
   naming the supervisory authority. Listed as open items for Kübra.
6. **Consent as basis for camera and photos** follows AC-16; whether an iOS permission is consent
   under Art. 6(1)(a) is a legal question for Kübra.
7. **Outside this ticket, seen while planning:**
   `packages/shared/src/constants/__tests__/constants.spec.ts` still expects `"2026-12-draft"`
   while the constant is `"2027-01"`, so the shared tests should fail (not run here). Needs its own
   small fix.
