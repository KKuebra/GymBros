# Story: Public App Store release (Germany and Thailand)

> Preview approved by Kübra on 2026-12-28.
>
> Written by the product-owner on 2026-12-28. Backlog item B-18. Basis: [discovery.md](discovery.md)
> (approved 2026-12-28, Decisions 1-9 and B-J, "Positioning"), [gym-search-options.md](gym-search-options.md),
> [preview/notes.md](preview/notes.md) (incl. "Decisions (2026-12-28)"). The ticket cut is done by the
> software-architect in `design.md`. Accessibility is not a requirement here (project override
> 2026-12-14): no a11y ACs, no a11y tests. Rules marked "assumed" in the discovery must be verified
> before submission. Legal texts are drafted by the team, reviewed by Kübra, and are not legal advice.

## Goal
GymBro passes App Review and is publicly available in the App Store in Germany and Thailand. A
stranger who is harassed can report, block and delete the account without contacting Kübra, and
Kübra decides on every report within 24 hours.

## User roles
| Role | Needs |
|---|---|
| **Member** | Finds the app in the store, uses it in German or English, finds the own gym, feels safe with strangers: report, block, leave for good. |
| **Wellpass member (Germany)** | Uses Wellpass instead of one gym; is visible only to Wellpass members in Germany. |
| **Operator Kübra** (moderator, gym approver) | Learns of every report by email, sees the evidence, decides within 24 h; approves or rejects user-created gyms. Works alone, with scripts or a list (no admin app). |
| **Apple reviewer** | A complete, working app with a demo account, UGC safeguards, account deletion, terms and support contact; reads GymBro as a training-partner app, not a dating app. |

## User stories and acceptance criteria
Priority in brackets: Must / Should / Could. "Hidden" means not shown anywhere to that person.

### A. Positioning and wording
**US-1 (Must)** As a member, I want the app to speak of training requests and training partners, so that it is clearly a training app and not a dating app.
- **AC-1** — Given the tab bar, Then the tab is named "Anfragen" (DE) / "Requests" (EN) with a non-heart icon, and no screen shows a heart or the word "Like"/"liken"/"Match" in German or English.
- **AC-2** — Given the deck card, Then the main action reads "Lass uns trainieren" / "Let's train" with its text visible under the button, and skipping reads "Überspringen" / "Skip".
- **AC-3** — Given a request, When I answer it, Then the action reads "Zusagen" / "Accept"; a sent request can be withdrawn ("Anfrage zurückziehen" / "Withdraw request").
- **AC-4** — Given a mutual request, Then the new connection is called "Trainingspartner" / "training partner" (chat list, chat menu "Partnerschaft beenden" / "Remove partner") and the match screen shows the shared sport.
- **AC-5** — Given any screen, permission text, store-facing page or email, Then the name is "GymBro" (not "GymBros").
- **AC-6** — Given the wording ticket, Then it is finished before the store screenshots are taken, and the English locale is written in this wording from the start.

### B. Reporting, auto-hide and moderation
**US-2 (Must)** As a member, I want to report a person, a training post, a chat message or a whole chat, so that abuse is handled.
- **AC-7** — Given a profile, a deck card, a post or a chat, When I open its "..." menu, Then I can choose "Person melden", "Beitrag melden" or "Chat melden" (EN equivalents). Given a message from the other person, When I long-press it, Then I can choose "Nachricht melden"; a one-line hint below the messages tells me how.
- **AC-8** — Given the report screen, When I pick one of five reasons (harassment, sexual/suggestive, spam/fake, seems under 18, other) and optionally write up to 300 characters, Then "Meldung senden" becomes usable; without a reason it is not.
- **AC-9** — Given I sent a report, Then I see a confirmation that it is reviewed within 24 hours and what is hidden for me, and I can also block the person in the same place.
- **AC-10** — Given I reported, Then the reported person, post or chat is hidden for me at once; a reported message is replaced by a placeholder line "Gemeldete Nachricht ausgeblendet." and the rest of the conversation stays.
- **AC-11** — Given a report, Then the reported person is not told who reported.
- **AC-12** — Given the same content is reported by 2 different users, Then it is hidden for everyone until Kübra decides; reports by one user (also repeated) do not trigger this.
- **AC-13** — Given I reported a chat, Then the last 10 messages of that chat are attached to the report as evidence and are visible only to Kübra in moderation; the confirmation and the privacy page say so. The architect decides storage; message text must stay out of logs, API responses and emails.
- **AC-14** — Given the report cannot be sent (offline, error), Then I am told, my input is kept and I can retry; sending twice creates one report.

**US-3 (Must)** As operator Kübra, I want an email per report and a minimal way to decide, so that I can act within 24 hours alone.
- **AC-15** — Given a new report, Then Kübra receives an email (English) with report id, type and reason, but no message text and no photos.
- **AC-16** — Given an open report, When Kübra uses the operator tool, Then she can see the report with its evidence, and choose: remove the content, delete the user, or dismiss the report (restores visibility if it was auto-hidden).
- **AC-17** — Given Kübra decides, Then every report has a decision recorded; the goal is a decision within 24 h of the report. No admin app or web dashboard.

### C. Blocking
**US-4 (Must)** As a member, I want to block a person and undo it, so that I am safe from them and can fix a mistake.
- **AC-18** — Given a person's menu, When I choose "{Name} blockieren" and confirm in a dialog that names the consequences, Then we are hidden for each other in the deck, requests, chats and community; an existing training partnership and its chat end; the person is not notified; I see "{Name} blockiert."
- **AC-19** — Given Profile > Settings > "Blockierte Personen", Then I see everyone I blocked and can unblock each one; after unblocking we can appear to each other again (the ended chat is not restored).
- **AC-20** — Given nobody is blocked, Then the list says so.
- **AC-21** — Given I block someone I already reported (or the other way round), Then both work without error.

### D. Account deletion
**US-5 (Must)** As a member, I want to delete my account in the app, so that I can leave for good without writing to anyone.
- **AC-22** — Given Profile > Settings, Then "Konto löschen" is a separate red row at the bottom, away from sign-out.
- **AC-23** — Given the delete screen, Then it lists what is deleted (profile with photo, requests and partners, chats and messages, posts, sign-in data) and says reports I sent stay stored without my name.
- **AC-24** — Given I enter my password and confirm, Then the account and its data are deleted at once and for good (same effect as `ops:delete-user`), I see "Dein Konto ist gelöscht" and land on the start screen; I can sign up again with the same email.
- **AC-25** — Given a wrong password, Then nothing is deleted and the field says so. Given a network error, Then the message says we do not know if it was deleted and a retry is safe.
- **AC-26** — Given I deleted my account, Then reports I sent remain, anonymised; reports against me are kept for moderation only as long as needed (architect proposes retention; the privacy page states both).

### E. Terms, re-accept and legal links
**US-6 (Must)** As a member, I want to see and accept clear terms with community rules, so that I know what is allowed and Apple sees zero tolerance.
- **AC-27** — Given sign-up, Then the mandatory checkbox links to the terms and the privacy policy in the app language; ticking is required; the new terms version is recorded.
- **AC-28** — Given the terms page, Then it contains community rules and a zero-tolerance clause for objectionable content and abusive users, the report/block/24 h promise, 18+, and no suggestive photos.
- **AC-29** — Given an existing test account, When it opens the app after the release, Then it sees "Neue Nutzungsbedingungen" once and must accept to continue; "Nicht akzeptieren" leads to a screen explaining it cannot continue, with options to accept after all, sign out or delete the account. Existing accounts are kept.
- **AC-30** — Given Settings, Then I find terms, privacy policy, "Hilfe und Kontakt" and the OpenStreetMap source line; each opens the website page in the browser in the app language.
- **AC-31** — Given the web link fails to open, Then the app does not crash and the checkbox state is kept.

### F. Languages (DE/EN)
**US-7 (Must)** As a member with an English phone (for example in Thailand), I want the app, emails and legal pages in English, so that I can use GymBro.
- **AC-32** — Given a device set to German, Then the app is German; given any other device language, Then the app is English. There is no language setting in the app. Thai is not offered.
- **AC-33** — Given any screen, Then no key is missing in English; dates and times are formatted for the language.
- **AC-34** — Given I sign up, Then the verification email (and every other email to users) arrives in my app language; the report email to Kübra is always English.
- **AC-35** — Given the website, Then landing page, terms, privacy policy and support page exist in German and English, and the in-app links open the version in the app language.
- **AC-36** — Given English terms and privacy page, Then they are drafted by the team in both languages for Kübra's review.

### G. Gym catalog from OpenStreetMap
**US-8 (Must)** As a member, I want to find my gym by searching, so that I can pick it among thousands of gyms in Germany and Thailand.
- **AC-37** — Given the gym step, When I type a name or city (at least 3 characters), Then I see matching active gyms with name, city and country; picking one saves it and I continue.
- **AC-38** — Given no match, Then I am told no gym was found and offered "Studio anlegen" (see US-9); given a search error, Then I am told, can retry, and my text is kept.
- **AC-39** — Given the catalog, Then it is a one-off OSM import of fitness centres in DE and TH; the 9 seeded Fitness First clubs stay without duplicates; gym names are shown as in the source (no translation); no runtime call to OSM or Google.
- **AC-40** — Given the gym search and Settings, Then "© OpenStreetMap-Mitwirkende" / "© OpenStreetMap contributors" is shown and links to openstreetmap.org/copyright; the website names the source and ODbL (both languages) and the gym data is available as an export on request. The privacy page says OSM is a data source, not a recipient.
- **AC-41** — Given I search, Then the typed text appears in no server or proxy log.
- **AC-42** — Given I change my gym later, Then I use the same search.

**US-9 (Must)** As a member whose gym is missing, I want to create it myself, so that I can use GymBro now.
- **AC-43** — Given no search result, When I enter name, city and a country (Germany or Thailand, no default), Then the gym is created and I can use the app at once.
- **AC-44** — Given my gym is not yet approved, Then only I see it, with a badge "Wartet auf Freigabe", and the empty deck explains why and offers to invite friends.
- **AC-45** — Given Kübra approves a pending gym, Then it becomes searchable for everyone; given she rejects it, Then the creator is moved to choose another gym (architect defines the flow).
- **AC-46** — Given I already have 3 pending gyms (value set by the architect), When I try to create another, Then I am told to wait for approval.
- **AC-47** — Given empty required fields, Then I see field errors in text and nothing is created; sending twice creates one gym.

### H. Country, time zone and Wellpass (Germany only)
**US-10 (Must)** As a Wellpass member in Germany, I want to be visible only to Wellpass members in Germany, so that the rule fits where Wellpass exists.
- **AC-48** — Given I tick Wellpass, Then I do not pick a gym or a country; the app says "Nur in Deutschland" and that I see and am seen by Wellpass members in Germany.
- **AC-49** — Given a Wellpass member, Then they see and are seen only by Wellpass members and gym members in their own country (Germany), not by Thai users.
- **AC-50** — Given existing gyms and memberships, Then all are migrated as Germany and nothing changes for current users.

**US-11 (Must)** As a member in Thailand, I want the day and time of my training post to be right, so that my feed is correct.
- **AC-51** — Given I post in a Thai gym, Then the post shows the correct local day and time (Thailand); in a German gym, Germany. The 18+ check stays as it is.

### I. Empty deck and invite
**US-12 (Must)** As one of the first members at my gym, I want to be told plainly that it is quiet and to invite friends, so that I do not think the app is broken.
- **AC-52** — Given a deck with no one to show, Then the title names my gym, the text says I am among the first, and "Freunde einladen" opens the system share sheet with a neutral message and the store link; "Neu laden" and "Studio ändern" are offered.
- **AC-53** — Given the store link is not yet known, Then the invite still works without a link (Kübra supplies the link, B-16).

### J. Review readiness
**US-13 (Must)** As the Apple reviewer, I want a demo account with a full app, so that I can test every feature.
- **AC-54** — Given the demo credentials, Then I land in a finished profile in a gym with at least two other complete profiles (training photos, sports, levels, goals) and at least one training post, so deck, requests, chat and community are not empty.
- **AC-55** — Given the seed data, Then it exists only for review and is not used or reachable in production in a way that misleads real users (architect decides).
- **AC-56** — Given the app, Then the live API is reachable during review; the English review note explains training-partner purpose, 18+, report/block/delete and moderation within 24 h (team drafts, Kübra enters it).

### K. Privacy page and support
**US-14 (Must)** As a member and as Apple, I want a correct public privacy page and a support contact, so that I know what is stored and whom to ask.
- **AC-57** — Given the website, Then no page mentions "Testgruppe", "TestFlight" or "private test app" and no page is `noindex`.
- **AC-58** — Given the privacy page, Then it matches the app and the store privacy labels: correct data list (no birth date stored), reports and their retention, chat evidence attached to reports, reports of deleted accounts kept anonymised, OSM as source, language data for emails, Thai users (PDPA wording checked by Kübra).
- **AC-59** — Given the support page, Then it shows real contact data (as already public on the privacy page) in both languages, and the app links to privacy, terms and support.

## Edge cases and errors
- No network on report, block, delete, gym search or create → message, input kept, retry safe.
- Reporting or blocking the same person twice → no error, one effect.
- Both people block each other, or one reports and the other blocks → both stay hidden.
- Reported person deletes their account → their open reports stay for Kübra's decision (architect's design).
- Chat with fewer than 10 messages reported → all existing messages attached; empty chat → report still possible.
- Very long gym names or city strings (including Thai script) → shown without breaking the layout.
- Device language German but chat partner writes Thai or English → text is not translated; Kübra may not read it (risk in discovery).
- Existing user declines the new terms → cannot use the app; can sign out or delete.
- Under 18 on sign-up → existing neutral rejection, unchanged.

## Quality requirements
- Security and privacy: never log or return emails, passwords, codes, tokens, message text or photos (also not in report emails); reports are personal data and get retention rules; every endpoint checks authorisation; rate-limit report, gym search and gym creation (architect sets values).
- Accessibility: not a requirement (project override). Text labels remain good practice.
- Performance: gym search answers fast for about 8,500 gyms (no extension needed, per options paper); runtime cost stays at 0 EUR.
- Tests: acceptance criteria above get tests in their tickets; the demo flow is tested end to end on the release build.

## Priorities
| Item | Priority | Why |
|---|---|---|
| US-1 wording (P1-P3 minimum) | Must | Before screenshots; positioning for review |
| US-2, US-3 report, auto-hide, moderation, 24 h | Must | Apple 1.2 |
| US-4 block and blocked list | Must | Apple 1.2; list moved up from Should (Kübra, 2026-12-28) |
| US-5 account deletion | Must | Apple 5.1.1(v) |
| US-6 terms, re-accept, links | Must | Apple 1.2 practice, 5.1.1(i) |
| US-7 DE/EN incl. emails and pages | Must | Thailand storefront |
| US-8, US-9 OSM catalog, create gym, attribution | Must | Replaces the 9-club list; ODbL |
| US-10, US-11 Wellpass DE only, time zone | Must | Consequence of the Thailand launch |
| US-12 empty deck and invite | Must | Thin decks are expected |
| US-13, US-14 review readiness, privacy and support | Must | Apple 2.1, 5.1.1, 1.5 |
| Wording P6 (visible CTA label), P10, P12 | Should (already designed in the preview, so effectively included) | Cheap and on touched screens |
| Wording P8 ("NOPE" stamp), P9 (tab "Swipen") | Should | Not in the preview; cut first of the wording items |
| Forgot password | Should | Workaround: delete and re-register; not an Apple rule |
| Word filter for chat and captions | Could | Strengthens Apple 1.2 "filter"; trigger: Apple cites "filter" |
| In-app notice to existing testers | Could | |

Must is clearly above 60 % of the work; this is accepted because the goal is store approval and
nothing in (a) of the discovery can be cut. Cut-first: word filter, forgot password, P8/P9, then the
Thai storefront (Kübra decides).

## Out of scope
- Android / Google Play (later); Thai language; any other country or storefront.
- Google Places or any Google service; regular OSM re-imports; device location, maps, "gyms near me", opening hours.
- Automatic image or AI moderation; admin app or web dashboard.
- A language setting inside the app (device language decides).
- A country picker for Wellpass users; several gyms per user; "same city" visibility.
- Push for new topics, password change, data export, paid features, ads.
- Age, gender, height or "looking for" fields (never add).
- Larger deck redesign, preferred training times, suggested first messages, session proposals in chat.
- Accessibility work and a11y tests (project override).

## Kübra's store-listing tasks (not tickets)
Checklist for B-16; the team drafts texts and answers on request.
- [ ] Check "GymBro" is free in the store (name check).
- [ ] Verify the Apple rules marked "assumed" in the discovery against the current text.
- [ ] Texts in German and English: subtitle, description (gyms in Germany and Thailand, 18+, "new in Thailand"; gym brand names only in the description), keywords (no gym brands, no dating words), promotional text; category Health & Fitness, secondary Sports.
- [ ] Screenshots of the release build (training-first storyline, no heart, no close-up portraits), English set if the UI differs.
- [ ] Support URL, privacy policy URL, optional marketing URL, copyright line, per language.
- [ ] Age rating questionnaire answered truthfully; set 18+ if the result is lower.
- [ ] App privacy labels (email, photos, messages and posts, user ID; linked to the user; no tracking).
- [ ] Trader declaration: non-trader (her legal decision); price free; availability Germany and Thailand.
- [ ] App Review information: demo credentials, contact, English review note.
- [ ] Check "P.Chai Muay Thai" on openstreetmap.org and Google Maps (coverage test; not blocking).
- [ ] Decide on a short legal check for Thailand (PDPA) before the Thai storefront goes live.
- [ ] Review and approve the terms and privacy texts (German and English).
- [ ] Provide the store link for the invite message once it exists.
