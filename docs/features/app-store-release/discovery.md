status: approved (2026-12-28), Gate 1 approved by Kübra on 2026-12-28

# Discovery: Public release in the Apple App Store (Germany and Thailand)

> Gate 1. Written by the product-owner on 2026-12-28 from Kübra's decision of that day ("real App
> Store, publicly findable, not only a TestFlight link"). Updated the same day with Kübra's answers
> to the nine open questions and the Thailand extension (see "Decisions (2026-12-28)"). Builds on the
> [store rules knowledge note](../../shared/knowledge/store-publishing-rules.md) (checked
> 2026-12-10), [deploy-test-group.md](../../shared/prototype/deploy-test-group.md),
> [go-live-steps.md](../../shared/prototype/go-live-steps.md) and backlog B-01, B-08, B-15, B-16, B-17.
> Updated again on 2026-12-28 with Kübra's decisions E to J (Wellpass by country, own OSM gym
> catalog, user-created gyms with approval, Wellpass Germany only, positioning ticket, no seed for
> P.Chai). Basis for E to J: [gym-search-options.md](gym-search-options.md). The two former open
> questions A and B are answered (see "Open questions").

## Problem
GymBro runs as a TestFlight test (public link, tester limit). Kübra wants it in the App Store so
that anyone can find and install it, in Germany and Thailand from day one. The current build would
very likely be rejected by App Review and is not safe for strangers: users can see photos and chat
with each other but cannot report or block anyone, cannot delete their account in the app, and
there are no terms of use. The app, website and emails are German only. The website and privacy
page still describe a private test group. Moderation is a single person (Kübra) with an operator
script.

## Target users
- Gym members in Munich (Fitness First, 9 clubs seeded) who find GymBro in the App Store without
  knowing Kübra — need to feel safe with strangers: report, block, leave for good.
- Gym members in Thailand (for example P.Chai Muay Thai; gyms come from the OSM catalog or are
  created by the user, Decisions F, G) — mostly English-speaking
  or Thai-speaking people on a device in English or Thai (assumption: no data on who they are).
  They get an English app; Thai is not offered.
- Apple App Review — needs a complete, working app with a demo account and the UGC safeguards.
- Kübra as the only operator and moderator — needs a moderation load she can actually carry.
- Existing TestFlight testers — keep using the app (Decision 5).

## Goal and value
GymBro passes App Review and is publicly available in the App Store in Germany and Thailand, and a
stranger who is harassed can report, block and delete the account without contacting Kübra.
It worked when: (a) the build is approved, (b) every report gets a decision by Kübra within 24 h
(Decision 1). No user numbers are set (same approach as D6).

## Decisions (2026-12-28)
Kübra answered the open questions of the first draft on 2026-12-28.

| # | Question | Decision |
|---|---|---|
| 1 | Who moderates, how fast | Kübra alone. Decision on every report within 24 h. Email notification per report (no message text or photos in the mail). |
| 2 | Auto-hide | Reported content is hidden at once for the reporter. For everyone after reports from 2 different users, until Kübra decides. Supersedes backlog assumption 4 (3 users). |
| 3 | Android | Later, not in this release. |
| 4 | Terms at sign-up | Keep the mandatory checkbox (D16); add links and the real text. Team drafts terms with community rules and a zero-tolerance clause; Kübra reviews. |
| 5 | Existing test accounts | Keep them. They confirm the new terms once on next app start. |
| 6 | Gym coverage and storefront | Changed by B to D below: no longer "Germany only, 9 clubs". |
| 7 | EU trader status | Kübra declares non-trader in App Store Connect (free, no revenue), contact by email. Her legal decision, not legal advice. |
| 8 | Price | Free, no in-app purchases, no ads. |
| 9 | App name | "GymBro". |
| B | Storefronts | Launch in Germany and Thailand at the same time: App Store availability DE + TH. |
| C | Languages | German and English. The app follows the device language; English is the fallback for every non-German device. No Thai for now. |
| D | Gyms at launch | The 9 Fitness First clubs in Munich (already seeded) plus one gym in Thailand: "P.Chai Muay Thai". Exact name and location are still to be verified (Kübra wrote "pchai muay thai"). **Superseded by F, G and J:** the launch catalog is the OSM import for DE and TH; P.Chai needs no seed. |
| E | Wellpass visibility | Wellpass users are visible only within the same country. Supersedes D3 (cross-gym visibility worldwide). Because a Wellpass user has no gym, the membership needs its own country (architect's design). |
| F | Gym selection | Option B of [gym-search-options.md](gym-search-options.md): own gym catalog imported once from OpenStreetMap (DE and TH), searchable in the app. No Google at launch. Google as fallback (option C) only later, trigger: many "gym missing" cases from Thailand. OSM attribution and ODbL obligations are in scope. Cost 0 EUR at runtime. |
| G | Missing gym | Users can create a gym themselves (name, city, country). It is usable at once for the creator and visible to others only after Kübra approves. Supersedes D24 and gym-catalog Q2 (2026-12-17, "only via report"). |
| H | Wellpass country | Wellpass is Germany only: Wellpass users are automatically country DE; no country picker for them. (Replaces the "Wellpass users choose a country" idea of the options paper.) |
| I | Positioning | The must-do wording changes P1 to P3 (see "Positioning") become their own small ticket in the release cut, done before the screenshots. "Fitness First" is not used as a store keyword (trademark risk); gym names appear only in the description. |
| J | P.Chai seed | The "P.Chai Muay Thai" seed is no longer required: with G, Kübra or the gym's members can create it. Still verify that it exists in the OSM import (it did not show up in web search, see options paper §1). |

## Code check (2026-12-28, branch `feat/prototype`)
| Gap | Finding | Verified |
|---|---|---|
| Report user / content | No endpoint, no UI, no table (no `report` in API modules or app) | yes |
| Block user | Missing. Only "end match" (`DELETE /v1/matches/:id`) and own-like removal exist; a blocked person is not hidden from deck, feed or likes | yes |
| In-app account deletion | Missing. Only `ops:delete-user` (operator script, deletes account, rows, matches, photos) | yes |
| Terms of use | Sign-up has a mandatory checkbox, but the version is `2026-12-draft`, the label has no link and no terms page exists on the website (`infra/site/` has only `index.html`, `datenschutz.html`) | yes |
| Privacy link in the app | Missing (T11 still open) | yes |
| Website | `index.html` and privacy page say "private test app / Testgruppe / TestFlight", both `noindex`; German only | yes |
| Privacy page content | Lists "Geburtsdatum" as stored; the schema stores no birth date (only `terms_version` etc.) — text is wrong in the safe direction, but must match the privacy labels | yes |
| Moderation process | None; no admin view, no notification of Kübra | yes |
| Forgot password | Missing (workaround: delete and register again) | yes |
| 18+ | Sign-up rejects under 18 (Europe/Berlin date) | yes |
| Sign-in | Own email + password, no third-party login | yes |
| iPad | `app.json` sets no `ios.supportsTablet` | yes (Expo default is iPhone-only — assumption, verify) |
| App language | `apps/mobile/src/shared/i18n/index.ts` initialises i18next with German only (`lng`, `fallbackLng` and `supportedLngs` fixed to `de`); one file `locales/de.json`; all strings already come from keys (architecture §6). Device language is not read | yes |
| Email language | `apps/api/src/modules/account/mail/templates.ts` holds German templates; the API stores no user language | yes (storage of language: not found in schema) |
| Gym data model | `Gym` has `name`, `locationLabel`, `isWellpass` and unique (name, locationLabel). No country, no time zone | yes |
| Time zone | `Europe/Berlin` is fixed in `sign-up-rules.ts` (18+ date), `post-day.ts` (API, day of a training post) and `post-time.ts` (mobile display) | yes |

## Apple rules: verified vs. assumed
Verified = in the knowledge note, checked against Apple's pages on 2026-12-10. Assumed = from my
knowledge, **not re-checked** (no web access in this run); the architect or Kübra must check the
current guideline text before submission.

| Rule | Content | Status |
|---|---|---|
| 1.2 UGC | Filter for objectionable material, report with timely response, block abusive users, published contact info | verified (2026-12-10) |
| 1.2 practice | Reviewers expect accepted terms (EULA) with **zero tolerance** for objectionable content and abusive users, and action on reports within **24 hours** (remove content, eject user) | **assumed** (common rejection wording, not guideline text) |
| 1.2 note | UGC apps used for "hot-or-not" style objectification of real people may be removed | **assumed** |
| 4.3(b) | Saturated categories such as dating need a unique, high-quality experience | **assumed** |
| 5.1.1(v) | Account deletion must be startable in the app, deletes the account and personal data, no email/support flow instead | verified (2026-12-10) |
| 5.1.1(i) | Privacy policy URL in App Store Connect and a link in the app | verified (2026-12-10) |
| 1.5 / support URL | Support URL required, must show real contact data | verified (2026-12-10) |
| 2.1 | Complete app, backend live during review, demo account with full access in the review notes | **assumed** (2.1 wording); live API is already a backlog rule (B-14) |
| 4.8 | Sign in with Apple only required when third-party or social login is offered — not the case | **assumed** |
| Age rating | Questionnaire with newer categories (age tiers 4+/9+/13+/16+/18+; questions on UGC, messaging, in-app controls, age assurance) | **assumed** (introduced 2025, details to verify) |
| App privacy labels | Data types per use, linked to identity, tracking yes/no; must match the privacy policy | verified that the section exists (knowledge note row 3); categories **assumed** |
| Screenshots | Required for the largest iPhone size (6.9" or 6.5"); iPad only if the app supports iPad | **assumed** (sizes to verify in App Store Connect) |
| EU DSA trader status | Must be declared; trader shows address, phone, email on the product page | verified (2026-12-10) |
| Availability in Thailand | No Thailand-specific App Review rule or extra form known; Thailand is a normal storefront selectable per app. Thai storefront needs no Thai-language listing | **assumed**, verify in App Store Connect |
| Localised listing | A second listing language (English) is added in App Store Connect; the screenshots may be reused or localised | **assumed** |

## Scope
### In — (a) Must for App Review approval (team work)
1. **Report** a person and a piece of content (training post, chat message, profile photo) from
   where the user sees it, with a short reason. Reporting also hides the content/person for the
   reporter at once; after reports from 2 different users it is hidden for everyone until Kübra
   decides (Decision 2).
2. **Block** a person: both disappear for each other in deck, likes, matches, chat and feed; an
   existing match ends. Unblock from settings (Should, see (c)).
3. **Moderation for one operator**: Kübra gets an email per report (assumption: no message text or
   photos in the mail per project rule — content is viewed only via her tool) and can remove
   content, delete a user and dismiss a report with a minimal tool (script or list, no admin app;
   backlog assumption 10). Target: decision within 24 h (Decision 1).
4. **In-app account deletion** in settings, confirmed with the password, immediate and final
   (D21), same effect as `ops:delete-user`.
5. **Terms of use with community rules and a zero-tolerance clause** as a web page; sign-up
   checkbox links to terms and privacy; new terms version. Existing test accounts confirm the new
   terms once on next app start (Decisions 4, 5).
6. **Privacy link and support contact in the app** (T11 becomes Must).
7. **Public website**: landing page without "test group" wording, support/contact page, terms page,
   privacy page updated for public use (App Store instead of TestFlight, correct data list,
   moderation and report data, retention of reports). All of these in German and English.
8. **Review readiness**: demo account with finished onboarding in a seeded gym, at least two other
   complete profiles and one post in that gym so the deck and feed are not empty; review note
   (English) explaining training-partner purpose, 18+ gate, report/block/delete, moderation
   within 24 h.
9. **Two languages in the app (Thailand scope)**: the app shows German on German devices and English
   on every other device. Needs: second locale file `en.json` with all keys, language chosen from
   the device setting at start, English as fallback, dates and times formatted for the language.
   The existing i18n setup in `apps/mobile/src/shared/i18n` is the base; today it is fixed to German.
10. **English legal and support pages**: privacy page, terms and support page in English next to
    German; the sign-up checkbox links to the version in the app language. Terms are drafted in
    both languages by the team; Kübra reviews both.
11. **English emails**: the verification-code mail (and any other mail the API sends) is sent in
    the language of the user. Assumption: the app sends its language at sign-up so the API can
    choose the template; the mail to Kübra about reports stays in one language (assumption: English).
12. **Gym catalog from OpenStreetMap (F)**: one-off import of fitness centres in Germany and
    Thailand into the gym table (offline script, no runtime calls to OSM); search by name and city
    in the app instead of the fixed list (the current list screen does not scale to thousands of
    gyms); only active gyms are searchable; the 9 seeded Fitness First clubs stay and are matched
    to the import without duplicates. Gym names stay as written (no translation). Check that
    "P.Chai Muay Thai" is in the import (J); if not, it is created through item 15.
13. **Gym and membership country**: gyms and memberships get a country (DE or TH). Wellpass users
    are country DE automatically (H), no picker. Visibility of Wellpass users is limited to the
    same country (E). Existing rows are migrated as DE. The architect designs the details.
15. **Missing gym created by the user (G)**: from the gym search the user enters name, city and
    country; the gym is usable at once for the creator and invisible to others until Kübra
    approves it (minimal operator script or list, like the report tool; no admin app). Limit
    the number of pending gyms per user (assumption: spam protection, architect sets the value).
16. **OSM attribution and ODbL (F)**: "© OpenStreetMap-Mitwirkende" / "© OpenStreetMap
    contributors" linked to openstreetmap.org/copyright next to the gym search and on the
    website (both languages). The gym table is a derived database: on request the gym columns are
    offered under ODbL (CSV export is enough); user data stays out of it. Privacy page: OSM is a
    data source only, no recipient. Not legal advice; the architect checks the licence text.
17. **Wording ticket (I)**: P1 to P3 from "Positioning" (tab "Anfragen"/"Requests" without heart,
    training-request wording such as "Lass uns trainieren" / "Let's train" and no "like" in
    German or English, name "GymBro" everywhere) as its own small ticket, finished before the
    screenshots are taken. The English locale file is written in this wording from the start.
18. **Search privacy**: the typed gym search text must not appear in logs (no query string in the
    proxy access log, no search text in API logs).
19. **Time zones**: `Europe/Berlin` is fixed for the 18+ date check, the "day" of a training post
    and the time display in the app. Assessment: for Thai users (UTC+7) the day of a post would
    switch at the wrong hour and post times may show wrongly. Whether to use the device or the gym
    time zone is the architect's call; the product need is that a post made in Thailand shows the
    right local day and time.

### In — (b) Store listing tasks for Kübra (B-16)
- App name "GymBro"; check it is free in the store (go-live "Namens-Check").
- Texts in **German and English**: subtitle, description (say clearly: gyms in Germany and
  Thailand, 18+; gym names such as Fitness First only here, never in keywords, Decision I),
  keywords, promotional text; category
  (recommendation: Health & Fitness, assumption). The English text is the one shown in Thailand.
- Screenshots of the release build (iPhone size per App Store Connect; team can produce them from
  the demo account on request); English screenshots if the English app looks different.
- Support URL, privacy policy URL, marketing URL (optional), copyright line — per language.
- Age rating questionnaire: answer UGC and messaging truthfully, result 18+ (assumption).
- App privacy labels: at least email (contact info), photos and messages and posts (user content),
  user ID (identifier), all linked to the user, no tracking (assumption, team drafts the answers).
- Trader declaration: non-trader (Decision 7), price free (Decision 8), availability DE and TH
  (Decision B).
- App Review information: demo account credentials, contact, review notes (team drafts).

### (c) Nice-to-have (Should/Could)
- Should: forgot password (avoids the delete-and-re-register workaround).
- Should: list of blocked people with unblock.
- Could: simple word filter for chat and post captions (strengthens the "filter" point of 1.2).
- Could: in-app notice to existing testers about the release.

### Out
- Google Play release (Decision 3); its extra rules (web deletion page, 12-tester closed test) come later.
- Thai language (app, listing, legal pages) — see trigger under Risks.
- Automatic image or AI moderation (backlog Won't now).
- Admin app or web dashboard.
- A language setting inside the app (the device language decides).
- Google Places or any Google service for gym search (option C only later, trigger in Decision F).
- Regular OSM re-imports, device location, "gyms near me", maps, opening hours.
- Countries other than DE and TH; a country picker for Wellpass users (H).
- Several gyms per user and "same city" visibility (the rest of the parked gym-catalog topic).
- Push notifications, password change, data export, paid features or ads.
- Other storefronts than DE and TH.
- Accessibility work (project override 2026-12-14).

## Constraints
- Accessibility: not a requirement in this project (Kübra's override, 2026-12-14).
- Apple rules above; unverified ones must be checked before submission.
- Never log or return message text or photos — also not in report notifications.
- Budget 20 EUR/month, no new paid service, no packages beyond the stack ADR (the existing i18n
  packages are already in use).
- GDPR: reports are personal data (reporter, reported person, reason); retention and deletion rules
  go into the privacy page. Not legal advice.
- Thailand: GymBro's operator is in the EU and processes data of people in Thailand. The Thai
  Personal Data Protection Act (PDPA) may apply to this (assumption, not verified): points to
  check are the legal basis for processing, the rights of data subjects, transfer of data
  outside Thailand (servers are in the EU), whether a representative or notice in Thailand is
  needed, and whether the English privacy page must name PDPA rights. This is a legal question
  for Kübra to decide or have checked; the team does not give legal advice. See risk below.
- Kübra's personal data on store and website: legal name as seller (Apple), contact data on the
  support page; address and email are already public on the privacy page. With Thailand the same
  data is shown in the Thai storefront.

## MVP and cut-first list
- MVP (user-visible): a stranger in Munich or at P.Chai Muay Thai installs GymBro from the App
  Store, uses it in German or English, accepts terms, can report and block anyone, can delete the
  account in settings, finds privacy and support links in the app; Kübra sees every report and acts
  within 24 h.
- Gym part of the MVP: the person picks the own gym by search in the OSM catalog or creates it.
- Cut first if time runs short: 1. word filter, 2. unblock list, 3. forgot password. Nothing from
  (a) can be cut while the goal is App Store approval in DE and TH. If Thailand has to give,
  the cut is the Thai storefront and the Thai gyms (items 9, 11 to 13 and 19 reduce to English
  emails and pages only if English is still wanted) — Kübra decides.

## Tensions and decisions
- 2026-12-28 — Public App Store vs. no safety features → Kübra decided for the public store;
  consequence: B-08 (safety) and B-01 deletion become prerequisites of the release, not later work.
- 2026-12-28 — Public findability vs. 9 Fitness First clubs in Munich only → first resolved by
  Decisions B to D (10 gyms), then by F and G: own OSM catalog for DE and TH, and users create a
  missing gym themselves (usable at once, visible to others after Kübra's approval). This
  supersedes D24 and gym-catalog Q2 (2026-12-17); the "wait until Kübra adds it" path is gone.
- 2026-12-28 — Wellpass worldwide (D3) vs. a Thai gym → Decisions E and H: Wellpass is Germany
  only and visible only within the same country.
- 2026-12-28 — Google as gym source vs. budget and Google's storage terms → Decision F: OSM at 0
  EUR; Google only later as fallback (trigger in F).
- 2026-12-28 — One-person moderation vs. 24-hour response expectation → resolved: Decisions 1, 2
  (24 h, auto-hide after 2 reports).
- 2026-12-28 — Thailand storefront vs. "German UI only" (backlog assumption 11, "Languages beyond
  German" in Won't now) → Kübra decided German + English (Decision C). Backlog assumption 11 and the
  Won't-now row are superseded for English; Thai stays out.
- 2026-12-28 — Thailand storefront vs. one gym and a German-first product → accepted by Kübra's
  decision; consequence is the thin deck, see risks.
- 2026-12-24 decision "TestFlight public link without report/block" is superseded for the public
  release; it stays valid only for TestFlight.

## Assumptions and risks
- Risk: **rejection under 1.2** because there is no automatic filter. Mitigation: report + block +
  auto-hide + 24 h moderation, explained in the review note; word filter as Could. Trigger: Apple
  rejects citing "filter".
- Risk: **rejection under 4.3(b) or the 1.2 "hot-or-not" note** if the reviewer reads GymBro as a
  dating app. Mitigation: listing and review note stress training partners, level and sport; no
  "hot" wording. Assumption only.
- Risk: **empty app for the reviewer** (2.1, minimum functionality). Mitigation: demo account plus
  seeded real profiles in the same gym (scope (a) 8). Demo seed users must not be used in
  production (G7).
- Risk: **very empty deck in Thailand**: members of one gym see only the few people of that gym.
  With the OSM catalog many gyms exist in Thailand, so members spread over many gyms and each
  deck is even thinner. Wellpass users do not help (Germany only, E/H). Swipe left is never shown
  again (assumption 6), so the deck may be empty after minutes. Bad reviews likely. Mitigation:
  the English store text says plainly that GymBro is new in Thailand. Trigger: Thai installs
  with empty decks or reviews citing an empty app → reconsider the Thai storefront.
- Risk: **poor OSM coverage in Thailand** (594 fitness centres, about 35 Muay Thai tags, per the
  options paper) → in Thailand "create a gym" (G) is the main path, not the exception. Trigger
  for Google as fallback (F): many "gym missing" cases from Thailand.
- Risk: **Kübra's approval queue** for user-created gyms: duplicates, typos and spam; she is the
  only reviewer and also handles reports (24 h). Until approval the creator sees a gym nobody else
  does, so the creator has an empty deck. Mitigation: pending-gym limit per user, same minimal
  tool as the report tool. Trigger: more pending gyms than she clears weekly.
- Risk: **ODbL obligations misread** (share-alike on the gym table; links from user data to OSM
  ids not explicitly covered by the OSM FAQ). Mitigation: architect checks the licence text;
  attribution in app and website. Not legal advice.
- Risk: **gym search text in logs** (the proxy logs query strings with the IP for 7 days).
  Mitigation: scope item 18.
- Risk: **Wellpass user outside Germany**: Wellpass users are DE automatically (H), so a Wellpass
  user in Thailand would be shown in Germany. Accepted; Wellpass exists only in Germany
  (assumption, not verified).
- Risk: **user-created gyms may carry brand names** (e.g. "Fitness First") that are not in the
  catalog; harmless, but Kübra should reject copies of existing OSM gyms.
- Risk: **mixed-language users**: a German user on an English phone sees English; a Thai gym member
  may chat in Thai or English with German speakers. Chat text and training-post captions are not
  translated and the report reviewer (Kübra) may not read Thai. Mitigation: show terms and rules
  in the app language; moderation of Thai text content may need a translation tool or a helper
  (outside the budget?). Trigger: first Thai report that Kübra cannot read.
- Risk: **Thai users cannot use Thai**: users without English may drop out. Trigger for Thai: more
  than a few Thai users or reviews asking for it.
- Risk: **legal basis outside the EU**: Thai PDPA (assumption, see Constraints), different consumer
  law in Thailand, and a possible local moderation or content expectation (e.g. Thai content rules)
  are not checked. Mitigation: Kübra decides whether to get a short legal check before the Thai
  storefront goes live; team gives no legal advice.
- Risk: **moderation load and availability**: Kübra alone; holidays or illness break the 24 h
  promise, and Thailand adds another time zone and language. Auto-hide (Decision 2) limits damage.
  Trigger: reports per week exceed what she handles.
- Risk: **wrong time handling for Thai users** (fixed `Europe/Berlin`): wrong post day and times.
  Mitigation: scope item 19.
- Risk: **unverified rules** (marked "assumed" above) may have changed; verify before submission.
- Risk: **trader declaration** is a legal question; Kübra decided non-trader (Decision 7). If Apple
  or a court sees it as trading (no income today), the declaration must change. Her responsibility.
- Risk: **P.Chai Muay Thai may be missing in OSM** (not found in web search). No longer a blocker
  (J): it is created through item 15. Kübra still checks openstreetmap.org and Google Maps once;
  it is the quickest real coverage test.
- Assumption: an App Store release needs no other legal page beyond privacy, terms and a support
  page with contact; whether an imprint (§ 5 DDG) is required is a legal question (knowledge note row 12).
- Assumption: password reset is not an Apple requirement; it is a usability gap only.
- Assumption: English is understood well enough by the Thai target users; no data.

## Positioning: not a dating app
Added 2026-12-28 by the product-owner. Goal: App Review (4.3(b), 1.2 "hot-or-not" note) and users
read GymBro as a training-partner app within the first 2 minutes. Rules cited here are **assumed**
(see the rules table above), not re-checked. Findings are from the code on `feat/prototype`; the UI
already does a lot right (no age shown, D20; no gender, distance or "relationship" field; gym-scoped
deck; sport, level and goals on the card; "LET'S TRAIN" stamp and match title; chat empty state
"verabrede dich zum Training"). Keep it that way: **never add age, gender, height or "looking for"
in a relationship sense** (Won't).

### Findings
| # | Where | Today | Change (DE / EN) | Priority |
|---|---|---|---|---|
| P1 | Tab "Geliked" (`app/(tabs)/_layout.tsx`, styleguide §12.2, `tabs.likes`) | Heart icon + "Geliked", badge with count of people who liked me. Strongest dating signal on every screen | Label "Anfragen" / "Requests"; icon without heart (e.g. `fitness` or `hand-left`); update styleguide §12.2 | Must |
| P2 | `likes.*`, `swipe.like`, `match.list.empty` in `de.json` (and the new `en.json`) | "liken", "Mich geliked", "Von mir geliked", "Like zurücknehmen", "Like zurück = Match", "Zurück liken" | Training-request wording: "Trainingsanfrage", "Will mit dir trainieren", "Zusagen" / "Accept", "Anfrage zurückziehen" / "Withdraw request". Write `en.json` in this wording from the start (no "like") | Must |
| P3 | App name: `common.appName`, `fieldErrors.birthDate.UNDERAGE`, `account.signUp.birthDateHint`, `app.json` camera/photos permission texts, `infra/site/index.html` title and h1 | "GymBros" — store name is "GymBro" (Decision 9) | "GymBro" everywhere. Mismatch between store name and app is a common metadata rejection reason (assumption) | Must |
| P4 | Store listing, screenshots, website, review notes | Not written yet; internal docs call it "Tinder for training partners" and the design variant "Tinder-close" | Never use "Tinder", "dating", "match-making", "date", "flirt", "single" in any external text; listing per guidance below | Must |
| P5 | Demo account and seed profiles (scope (a) 8) | Not built yet | Seed profiles with training photos (gym, equipment, sport visible), filled sports, levels, goals, "Sucht Partner für" text, and 2–3 training posts. No portrait-only or posed photos | Must |
| P6 | Deck card (`DeckCardView`, `CardInfo`, styleguide §12 Variant A) | Full-bleed person photo fills the first screen; sport badges and goals are small, at the bottom on the scrim | Cheap: visible text "Trainieren" / "Train" under the ✓ button and sport + level as first line above the name. Larger redesign (photo smaller) is out of scope | Should |
| P7 | Profile photo step (`profile.pickPhoto`, `photoNone`) | No guidance what photo to choose | Hint "Am besten ein Foto aus dem Training" / "Best: a photo from your training". Also in terms/community rules: no suggestive photos | Should |
| P8 | Stamp and tutorial (`swipe.skippedStamp`, `swipe.tutorial.nopeTitle`) | "NOPE" (Tinder vocabulary) | "SKIP" / "WEITER"; tutorial text unchanged | Should |
| P9 | Tab "Swipen" (`tabs.swipe`) | Verb "Swipen" as tab name | "Partner finden" / "Find partners" | Should |
| P10 | "Match" wording (`match.list.newMatch`, `match.list.empty`, `match.chat.unmatch`, `likes.matched`) | "Neuer Match", "Noch keine Matches", "Match beenden" | "Neuer Trainingspartner", "Noch keine Trainingspartner", "Partnerschaft beenden" / "Remove partner". Route and code names stay | Should |
| P11 | Match dialog (`MatchFoundScreen`) | Blurred partner photo behind two ringed faces — closest screen to Tinder's "It's a match" | Add the shared sport line ("Ihr trainiert beide: Boxen"); keep "LET'S TRAIN!" | Could |
| P12 | Chat empty state (`match.chat.empty`) | "verabrede dich zum Training" — "verabreden" also reads as "date" in German | "Plant euer erstes Training" / "Plan your first session" | Could |

### Store listing guidance (Kübra, B-16)
- **Primary category:** Health & Fitness. **Secondary:** Sports. Not Social Networking or
  Lifestyle (assumption: both put GymBro next to dating apps in reviewer perception).
- **Subtitle (max 30 characters, assumption):** DE "Trainingspartner im Studio" (26),
  EN "Training partners at your gym" (29).
- **Keywords — do:** Trainingspartner, training partner, Gym, Fitnessstudio, Workout, Krafttraining,
  strength, Boxen, boxing, Muay Thai, Hyrox, Sparring. **Don't:** "Fitness First" or any other gym brand (trademark risk, Decision I), dating, date, flirt, singles, love,
  match, swipe, Tinder or any other app name (assumption: other app names in keywords are not
  allowed), "hot", "sexy", body or appearance words.
- **Description first line:** "Find a training partner at your own gym — by sport, level and
  goal." Then: gym-only, 18+, report/block, which gyms are covered.
- **Screenshot storyline (training-first, 5 screens):** 1. Level form ("Find your level in boxing,
  strength, cardio …"), 2. deck card of a seed profile with a gym photo, caption "Partners at your
  gym, by sport and level", 3. filter by sport and level, 4. "LET'S TRAIN!" + chat "plan your first
  session", 5. Community feed with training photos. No close-up portraits; no heart anywhere.
- **Review notes (English, App Store Connect "Notes"):**
  > GymBro helps adult members of the same gym find a training partner for a specific sport and
  > level, such as strength training, boxing or Muay Thai. Profiles show the gym, sports with a
  > self-assessed level and training goals; there is no age, gender or relationship field, and users
  > only see members of their own gym. When two members both choose "Let's train", they can chat
  > to plan a session, and members can share a photo from today's workout with their gym. Every
  > profile, photo and message can be reported and any user can be blocked; reported content is
  > hidden immediately and reviewed by the operator within 24 hours, and accounts can be deleted in
  > Settings. Sign-up requires age 18+ and acceptance of terms with zero tolerance for
  > objectionable content. Demo account: <email> / <password>.
  (Adjust wording to the final UI labels, e.g. if P6 is not done, say "swipe right".)
- **Age rating (assumptions — verify against the current questionnaire):** user-generated content:
  yes; messaging/chat between users: yes; sexual content, nudity, mature/suggestive themes: none;
  unrestricted web access: no; contests, gambling: no; age assurance: self-declared birth date,
  under 18 rejected; "Made for Kids": no. Expected result 16+ or 18+; set the **18+** tier
  manually if the result is lower, so the store age matches the app's 18+ gate. If the
  questionnaire has a dating or "meeting strangers" question, answer it truthfully ("users can
  contact other adult users of the same gym to train together") and say the same in the review
  notes.

### Cheap product features that strengthen the fitness positioning
Size is a rough PO guess; the architect estimates.

| Feature | Value | Size | Priority |
|---|---|---|---|
| Wording and icon changes P1, P2, P3, P8, P9, P10, P12 (strings, one icon, styleguide) | Removes the dating vocabulary at almost no cost | S | Must (P1–P3), Should (rest) |
| Visible "Trainieren" / "Train" label under the ✓ button | The CTA itself says "train together", not "like" | S | Should |
| Sport + level as the top line of the deck card | Training info read before the face | S–M | Should |
| Photo hint "training photo" at the profile step + community rule | Better first impression for reviewers and users | S | Should |
| Shared sport/goal line in match dialog and chat header | Makes the match about training | S–M | Could |
| Preferred training times (morning / evening / weekend) on profile and as filter | Strong fitness signal, helps planning sessions | M (new field, API, filter) | Could — new backlog item, not this release |
| Suggested first messages ("Wann trainierst du meistens?") in an empty chat | Steers chats to training | S | Could |
| Session proposal in chat (day, time, gym) | Clearest "training, not dating" feature | L | Won't now |

## Open questions
Each changes scope or listing. Recommendation in bold. Owner: Kübra.

No open questions for Kübra remain besides gate 1 itself.

Answered on 2026-12-28 (do not ask again):
A. Wellpass across countries → same country only (E), Wellpass is Germany only (H).
B. Who confirms "P.Chai Muay Thai" → no seed needed (J); creatable by users (G).

For Kübra's own check (not blocking): does "P.Chai Muay Thai" show up on openstreetmap.org and in
Google Maps?

## Decision
Approved by Kübra on 2026-12-28.
