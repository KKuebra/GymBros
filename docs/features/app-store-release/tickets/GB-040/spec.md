---
ticket_id: GB-040
feature: app-store-release
type: feature
area: frontend
touched_services: [site]
depends_on: [GB-039]
status: approved
---

# GB-040 — Website legal texts DE/EN: terms with community rules, privacy policy (drafts for Kübra)

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `story.md` (US-6, US-14; AC-26
> text, AC-28, AC-35, AC-36, AC-40 privacy part, AC-58), `design.md` §3.7, §4.4, §11, §12 and the ADRs
> "report storage, hiding and retention" and "moderation through email and operator scripts",
> `preview/notes.md` (`web.terms.1-3`, `del.*`). Kübra's decisions 2026-12-28: evidence = last 10
> messages, visible only to Kübra; retention 30 days (evidence) / 12 months (report), both counted
> from the decision. **These texts are team drafts for Kübra's review. They are not legal advice and
> must not be presented as final.**

## Goal
The four legal pages (terms and privacy policy, German and English) exist with the content the App
Store and the app need: community rules with zero tolerance, report/block/24 h promise, 18+, a
privacy policy that matches what the system really stores, and the report retention. Kübra can review
every statement against a checklist.

## Context
- GB-039 created the page shells and stubs: `nutzungsbedingungen.html`, `en/terms.html`,
  `datenschutz.html` (shell only), `en/privacy.html`. This ticket replaces their body text.
- Current terms version is `2027-01` (design §3.7). The app links to these pages (GB-043/044/045).
- The existing German privacy page is the starting point; its facts that are still true are kept
  (controller, netcup, Brevo, 7-day backups, 7-day access logs, rights).

## Scope
- Bodies of `nutzungsbedingungen.html`, `en/terms.html`, `datenschutz.html`, `en/privacy.html`.
- `docs/features/app-store-release/legal-review.md` (English): a checklist for Kübra with every
  proposal and assumption the texts contain (retention values, PDPA paragraph, ODbL reading,
  Apple/Expo wording, trader status left to her) and the sources they come from. Not published.
- HTML comment at the top of each legal page: `DRAFT: team text, not legal advice, review by Kübra
  before publishing`.

## Out of scope
- Imprint (Impressum), cookie banner (no cookies), terms of the Apple store, Android.
- Store privacy labels and store texts (Kübra's B-16 checklist); the texts only have to match them.
- Changing app behaviour; the texts describe the behaviour specified in GB-027 to GB-038.
- A legal check for Thailand (Kübra's open item); this ticket only drafts the paragraph.

## Acceptance criteria

### Terms (DE `/nutzungsbedingungen`, EN `/en/terms`)
- **AC-1** (AC-28) — Given each terms page, Then it shows the version "2027-01" and a date ("Stand" /
  "Last updated") in its language.
- **AC-2** (AC-28) — Given each terms page, Then it states that GymBro is for people aged 18 and over
  (table text `web.terms.1`).
- **AC-3** (AC-28) — Given each terms page, Then a "Community rules" section forbids harassment,
  insults, threats, sexual or suggestive content, suggestive profile or training photos, spam and fake
  profiles, and includes the zero-tolerance sentence of `web.terms.2` ("... We have zero tolerance.").
- **AC-4** (AC-28) — Given each terms page, Then it states that people and content can be reported and
  blocked in the app and that every report is reviewed within 24 hours (`web.terms.3`), and that
  content can be removed and accounts can be deleted by the operator for violations.
- **AC-5** — Given each terms page, Then it states that users can delete their account in the app at
  any time (Settings > Delete account) and what happens to reports they sent (kept anonymised).
- **AC-6** — Given each terms page, Then it names the operator and contact (Kübra Korkmaz, address and
  email as on the support page) and says the service is free of charge.

### Privacy policy (DE `/datenschutz`, EN `/en/privacy`)
- **AC-7** (AC-58) — Given each privacy page, Then the data list contains exactly these categories:
  email address, password (stored only as a hash), confirmation of age 18+ with time (no birth date is
  stored; the word "Geburtsdatum"/"date of birth" appears only in a sentence saying it is not
  stored), terms version and acceptance time, app language (used to choose the email language), gym
  membership or Wellpass choice, gyms the user created (linked to the user only until approved),
  profile (name, photo, texts), level answers, training goals, swipe decisions (training requests),
  training partnerships and chat messages, training posts with photos, blocks, hidden items, reports.
- **AC-8** (AC-58, AC-26) — Given each privacy page, Then a "Reports and safety" section states: a
  report stores who reported, who or what was reported, the reason, the optional comment (up to 300
  characters) and the decision; for a chat report the last 10 messages of that chat, for a message
  report that message, are attached as evidence and are visible only to the operator; the operator is
  notified by an email that contains no message text, comment or photo.
- **AC-9** (AC-58, AC-26) — Given each privacy page, Then retention is stated with these exact values:
  open reports are kept until decided (target 24 hours); evidence and comment are deleted 30 days
  after the decision; the rest of the report (ids, type, reason, decision, times) is deleted 12 months
  after the decision; reports sent by a user who deletes the account stay without any link to that
  user; reports against a user who deletes the account stay until decided and are then handled like
  all others; blocks and hidden items are deleted with the account.
- **AC-10** (AC-58) — Given each privacy page, Then recipients are listed with task and location:
  netcup GmbH (hosting of server, database, photos; Germany), Brevo (Sendinblue SAS; sending of
  emails: verification codes and the notification of reports to the operator; France/EU), Apple
  (distribution of the app through the App Store, own responsibility; locations per Apple). It states
  that Expo is used only to build the app and that no push notifications are sent in this release, and
  that data is not sold or used for advertising.
- **AC-11** (AC-40, AC-58) — Given each privacy page, Then it states that the gym list comes from
  OpenStreetMap (OSM, ODbL), that OSM is a data source and not a recipient (no user data is sent to
  OSM), and that the text typed in the gym search is neither stored nor written to logs.
- **AC-12** (AC-58) — Given each privacy page, Then it states: backups are kept 7 days (purged or
  deleted data can remain in them for up to 7 more days); web server access logs are deleted after 7
  days at the latest; the user can delete the account in the app (Settings > Delete account) with
  immediate effect, alternatively by email to the contact address; the rights of access,
  rectification, erasure, restriction, portability and objection and the right to complain to a
  supervisory authority.
- **AC-13** (AC-58) — Given each privacy page, Then it contains a short section for users in Thailand
  that names the Thai Personal Data Protection Act (PDPA) and states that GymBro is operated from
  Germany with servers in Germany; the section carries an HTML comment `OPEN: PDPA wording to be
  checked by Kübra` and the same item is in `legal-review.md`.
- **AC-14** (AC-57) — Given the four legal pages and the whole directory `infra/site/`, Then no file
  contains "Testgruppe", "TestFlight", "private Test-App", "private test app", "GymBros" or a
  `noindex` robots meta tag, and none of the four legal pages contains the words "Likes" or "Matches"
  (the app calls them training requests and training partners).
- **AC-15** (AC-35, AC-36) — Given the four pages, Then the German and the English page of the same
  document carry the same sections in the same order and the same facts and numbers (24 hours,
  10 messages, 300 characters, 30 days, 12 months, 7 days, version 2027-01).
- **AC-16** (AC-58) — Given the privacy page, Then it names the controller (Kübra Korkmaz, address,
  email), the purposes and the legal basis per purpose (performance of the user agreement for account,
  matching, chat and posts; legitimate interest for safety, moderation and abuse prevention; consent
  for photo and camera access in the app), and ends with a date ("Stand" / "Last updated").

### Review aid
- **AC-17** — Given `legal-review.md`, Then it lists each of the following with the page and section:
  retention values (AC-9), evidence attached to chat reports (AC-8), PDPA paragraph (AC-13), OSM/ODbL
  statement (AC-11 and GB-039 AC-5), operator as non-trader (not decided here), processors and the
  need for data processing agreements with netcup and Brevo, store privacy labels to compare (email,
  photos, messages and posts, user id; linked to the user; no tracking).

## Edge cases
| Case | Expected |
|---|---|
| A retention value changes before release | One place per page and `legal-review.md` list it; tests assert the values of AC-9 so the change is deliberate |
| Page shows a statement the system does not do | The review checklist (AC-17) maps each statement to the ticket that implements it (GB-034 deletion, GB-036/037 reports and retention, GB-029 search, GB-032 locale) |
| Terms text changes materially later | The version string in `packages/shared` and in the page header must be bumped together (stated in `legal-review.md`) |
| Very small screen | Text wraps (GB-039 AC-10 still passes) |

## API calls used
None (static files).

## Texts reference
Verbatim from the wording table: `web.terms.1`, `web.terms.2`, `web.terms.3`, `web.osm.1`,
`web.support.1`, `del.keep`. All other legal text is drafted by the developer from the acceptance
criteria above; German and English have equal content. "GymBro" everywhere.

## Quality requirements
- Privacy: texts are accurate to the design on 2026-12-28; any later design change that touches data or
  retention must update these pages (rule added to `legal-review.md`).
- No JavaScript, no external resources (GB-039 AC-9 still passes for every page).

## Test notes
- Validated by the `site` service. Extend GB-039's `npm run test:site`: required-substring checks per page for AC-1 (version, date),
  AC-3 ("zero tolerance"/"Wir dulden das nicht"), AC-9 (`24`, `30 Tage`/`30 days`, `12 Monate`/`12
  months`, `10`, `300`), AC-10 (`netcup`, `Brevo`, `Apple`), AC-11 (`OpenStreetMap`, `ODbL`), AC-14
  (forbidden words over the whole directory), AC-15 (section count and number set equal for DE and
  EN pairs).
- AC-7, AC-8, AC-12, AC-13, AC-16, AC-17 are reviewed against the text by the tester (checklist in the
  test report); the correctness of the legal wording is Kübra's review, not a test.
