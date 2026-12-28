# Backlog – GymBro

Status: DRAFT v0.8 (2026-12-10). v0.8: Kübra's decision D25 on question B (hosted server, domain and mail account only from M5; D17 superseded in this respect); question A still open. v0.7: Kübra's working-mode decision D15 (no Stage A gates in the MVP); team decisions D16 to D24 from the M1 discoveries; open questions 2 to 4 resolved by the team, question 1 stays with Kübra; M1 feature folders created (`account`, `gym-list`, `gym-membership`, `level-form`, `profile`), each with `discovery.md`.

v0.6 (2026-12-10): Store rules verified by the architect against the official Apple and Google documentation (2026-12-10, see [knowledge note](shared/knowledge/store-publishing-rules.md)); the "to verify" points are resolved, see the notes at D12, B-17 and "Open questions". Updated with Kübra's decisions of 2026-12-10 (D8 to D14): push in the MVP, new items B-14 to B-17, no effort estimate yet, store accounts, store fees, testers. Items marked (A) rest on an assumption, see "Assumptions". Priority is MoSCoW. Most important row on top. Feature folders are created at each feature's discovery; the M1 folders exist since v0.7.

Changes from v0.5: B-10 push raised from Should to Must and moved into the MVP as block M2b (D8). Posts (B-07) stay in the MVP (D9). New items B-14 operations, B-15 legal pages, B-16 store listings, B-17 support contact (D10). No effort estimate for now (D11). Store accounts run on Kübra as a private person (D12), store fees are outside the 20 EUR/month budget (D13), testers are stakeholders plus members of the 3 start gyms (D14). Cut-first order adjusted.

## Problem and frame

- Problem: Gym members want to find training partners of a suitable level for their sport.
- Concept: Tinder-like app. Onboarding with a level form, one-photo profile, swipe on people from the own gym, match when both swipe right, then a 1:1 chat. Instant photo posts from training, visible to the own gym only.
- Platform: native app, React Native, iOS and Android.
- Hosting: EU cloud, GDPR-compliant. Personal data (including photos and birth date) is processed.
- Operating budget: up to about 20 EUR/month. Store fees are not part of it (D13). See "Budget risks".
- BFSG / WCAG 2.1 AA is mandatory (part of every Must, never optional).
- Backend stack: open, proposed later by the software-architect.
- Age: 18+ only, self-declared via birth date.
- Gym access: self-declared, no verification. Gym chosen from a hand-maintained list. Wellpass is an unverified checkbox. Wellpass works both ways: Wellpass users see people and posts of all gyms, and are shown to all gyms (swipe deck and post feed). There is no opt-out. Abuse risk is known and accepted by Kübra.
- Privacy of identity: only a display name is shown (first name or nickname, free choice). The full name is never visible to other users.
- Schedule: open. No effort estimate now; it follows after the first tickets, with real experience values (D11).

## Decisions by Kübra

| # | Question | Decision |
|---|---|---|
| D1 | Display name | First name or nickname, freely chosen by the user. The full name is never visible. (2026-12-09) |
| D2 | Level form | Self-assessment per category (Bodybuilding, Boxing, Cardio, Strength) with levels such as Beginner, Intermediate, Pro, each with a clear description. No computation. At least one category must be rated (kept). (2026-12-09) |
| D3 | Wellpass | Two-sided: Wellpass users see all gyms and appear in all gyms, in swipe deck and post feed. No opt-out. (2026-12-09) |
| D4 | Success measure | Share of matches with at least one chat message. (2026-12-09) |
| D5 | Start size | 3 gyms in Kübra's city and about 200 users at the beginning. (2026-12-09) |
| D6 | Target value for the success measure | No target value. The first weeks after launch are the baseline; a target is set only once real numbers exist. (2026-12-09) |
| D7 | Sign-in | Email and password, including email verification and "forgot password". No social logins. (2026-12-09) |
| D8 | Push notifications | B-10 is part of the MVP as its own block M2b directly after M2 (swipe, match, chat). Priority raised to Must. Reason: success measure D4 (matches with chat) needs people to notice new matches and messages. B-10 stays cuttable if Kübra decides so. (2026-12-10) |
| D9 | Training posts | B-07 stays in the MVP. Order: M3 Safety, M4 Posts, M5 Release. Under time pressure M4 can move behind release 1 without rework. (2026-12-10) |
| D10 | Items for operation and publishing | New Must items: B-14 operations (production server, backups, tested restore, running production API for store review), B-15 privacy policy and imprint as a published web page, B-16 store listings. B-17 support / contact URL is added too. (2026-12-10) |
| D11 | Effort estimate | None now. "Schedule: open" stays. An estimate is made only after the first tickets, with real experience values. (2026-12-10) |
| D12 | Store accounts | Apple and Google accounts run on Kübra as a private person. Verified 2026-12-10 ([knowledge note](shared/knowledge/store-publishing-rules.md)): Apple shows the legal name as seller; Google shows the legal name, country and developer email; the Apple support URL must show address, email and phone; an EU trader declaration additionally shows address and phone on both stores. Kübra to accept, see "Open questions". (2026-12-10) |
| D13 | Store fees | Apple and Google fees are outside the operating budget of 20 EUR/month (same as architecture §9). (2026-12-10) |
| D14 | Testers | Stakeholders plus members of the 3 start gyms, together about 15 to 20 people. The list is built from M1 on. Verified: Google needs at least 12 Android testers opted in for 14 days in a row, so the Android share matters, see "Open questions". (2026-12-10) |
| D15 | Working mode for the MVP | For the MVP, Stage A gates are skipped. The team decides discovery, preview, story, design, ticket cut and specs itself, based on backlog decisions, ADRs and docs/architecture.md, and records every assumption in the feature docs. Kübra only reviews and merges the PRs. Still asked to Kübra: costs and accounts, publishing her personal data (stores, imprint), clan escalations. Non-negotiables stay: WCAG 2.1 AA/BFSG, GDPR, safety, tests from acceptance criteria. (2026-12-10) |
| D25 | Hosted services and test builds (question B) | Hetzner server, domain and Brevo are ordered only from M5, not before the first test build after M1. Until M5 the API runs only locally or in Docker; there is no hosted stakeholder test build before M5. Email verification is tested locally, no real Brevo mails before M5. Supersedes D17 in this respect. Backups and tested restore still come before real tester data, now at M5. Starter-gym names stay placeholders until Kübra provides them. (2026-12-10) |

## Team decisions under D15

Taken by the product-owner without a Kübra gate (D15). Kübra can change any of them in the PR review. Details and reasons are in the linked feature discoveries.

| # | Question | Decision |
|---|---|---|
| D16 | Terms of use at sign-up (was open question 3) | Sign-up has one mandatory, not pre-ticked confirmation: accept the terms of use incl. community rules and acknowledge the privacy policy, with links to both. Date and text version are recorded. No optional consents (no analytics, newsletter or marketing). The terms text is a page on the B-15 website. Reason: Google requires acceptance before users create content; the first content (profile photo) follows right after sign-up. Legal texts drafted by the team, reviewed by Kübra in the PR. [account](features/account/discovery.md) (2026-12-10) |
| D17 | Order of operations work (was open question 4) | Partly superseded by D25: the hosted server, domain and mail account are ordered from M5, not before the first test build. Still valid: backups and a tested restore before the first tester enters real data (now M5). (2026-12-10) |
| D18 | Number of testers (was open question 2) | Target at least 15 Android testers (20 safer) in addition to any iOS testers, so that 12 Android testers stay opted in for 14 days on Google's closed test. Tester list built from M1 (D14), closed test starts after M2. (2026-12-10) |
| D19 | Onboarding order | Verify email → choose gym and Wellpass → rate levels → display name and photo. All steps are mandatory before a user counts as complete (and before M2 shows the user to others). A user who leaves continues at the first unfinished step. [account](features/account/discovery.md) (2026-12-10) |
| D20 | Birth date and age | The birth date is used only for the 18+ check and is not kept; only "check passed" and its time are stored. Age is never shown. Under 18: neutral message, no account, no stored data, no lockout (self-declared age). Confirms assumption 3. [account](features/account/discovery.md) (2026-12-10) |
| D21 | Account management scope | Must: sign-out, forgot password, in-app deletion. Deletion is in settings, confirmed with the current password, immediate and final, no grace period. Should: change password. Won't now: change email, in-app data export (access requests are answered by hand via the support contact). [account](features/account/discovery.md) (2026-12-10) |
| D22 | Level scale | Three levels for all four categories: Einsteiger, Fortgeschritten, Profi, one generic description per level (draft texts in the discovery). "Not rated" per category; at least one rated (D2). Changeable any time. Other users see the rated categories and levels on the profile. Confirms assumption 13. [level-form](features/level-form/discovery.md) (2026-12-10) |
| D23 | Display name and photo | Display name 1 to 30 characters, not unique, changeable any time (confirms assumption 14). Exactly one photo, mandatory, from camera or gallery, replace only. No bio, age or other attributes in the MVP. [profile](features/profile/discovery.md) (2026-12-10) |
| D24 | Gym data and membership | Each gym has a name and a location label; no admin screen (seed file, ADR); no gym removal in the MVP. Gym and Wellpass can be changed any time without a limit (confirms assumption 15). Wellpass unticked by default, its two-sided effect explained in text next to the checkbox. Missing gym: hint with contact link, no request form. Others see the gym name on a profile, not the Wellpass status. [gym-list](features/gym-list/discovery.md), [gym-membership](features/gym-membership/discovery.md) (2026-12-10) |

## Backlog

| ID | Feature | Value | Priority | Status | Folder |
|---|---|---|---|---|---|
| B-01 | Account and sign-up with email and password (D7), email verification, "forgot password", minimum personal data, birth date with 18+ gate (D20), acceptance of terms of use and privacy policy (D16), account deletion (D21) | Entry point; GDPR requires consent and deletion from day one; age gate is part of the concept | Must | Open | docs/features/account/ |
| B-02 | Gym selection from a hand-maintained list (one gym per user) plus Wellpass checkbox. Wellpass users see all gyms and are shown in all gyms; no opt-out | Scope of everything a user sees and where a user is seen | Must | Open | docs/features/gym-membership/ |
| B-03 | Level form: self-assessment per category (Bodybuilding, Boxing, Cardio, Strength). Levels such as Beginner, Intermediate, Pro with a clear description per level. No calculation. At least one category rated | Gives the swipe filter its input; the differentiator of the app | Must | Open | docs/features/level-form/ |
| B-04 | Profile with exactly one photo and a display name (first name or nickname, free choice; full name never visible) | What a swipe decision is based on | Must | Open | docs/features/profile/ |
| B-05 | Swipe: deck of people from the own gym plus Wellpass users from all gyms (Wellpass users: all gyms), filter by sport and level range, swipe right/left. No sorting by level | The core value: finding a suitable partner | Must | Open | docs/features/swipe/ |
| B-06 | Match and 1:1 chat: match on mutual right swipe, chat opens, matches list, unmatch | Turns a match into contact inside the app; the success measure counts chats per match | Must | Open | docs/features/match-chat/ |
| B-10 | Push notifications for new match and new chat message (D8, MVP block M2b) | Without it chat and matches are missed; the success measure (matches with chat) depends on people noticing them | Must | Open | docs/features/notifications/ |
| B-07 | Training posts (instant photos): post a photo from training, feed visible to members of the same gym plus Wellpass users (Wellpass users: all gyms; their posts appear in all gyms). Not ephemeral | Engagement and social proof inside the gym | Must | Open | docs/features/training-posts/ |
| B-08 | Safety and moderation: report and block users and content, automatic hide above a report threshold until Kübra decides, minimal way for Kübra to review and decide | Required for app store review of user-generated content and for user protection | Must | Open | docs/features/safety/ |
| B-09 | Gym list maintenance: a few gyms, created by hand by us, users cannot add gyms | Gyms must exist before users can pick one | Must | Open | docs/features/gym-list/ |
| B-14 | Operations: production server, backups, a restore that has been tested, and a running production API that store reviewers can use. Timing per D25: server, domain and API from M5; backups and tested restore before real tester data, also M5 | Without a live API the app cannot be reviewed or used; without a tested restore, data loss is a risk | Must | Open | docs/features/operations/ |
| B-15 | Privacy policy, imprint and terms of use incl. community rules (D16) as published web pages (public URLs) | Both stores require a privacy policy URL; GDPR and German law require the imprint; Google requires accepted terms before users post content | Must | Open | docs/features/legal-pages/ |
| B-16 | Store listings for the Apple App Store and Google Play: texts, screenshots, icon, app identity (name, bundle ID / package name) | No listing, no publication | Must | Open | docs/features/store-listing/ |
| B-17 | Support / contact URL (a public page where users reach us; carries the account-deletion request page that Google requires) | Apple requires a support URL that shows contact data; Apple's rules for user content ask for a published contact; users need a way to reach us; Google needs a web page for account deletion requests (same site) | Must (verified: Apple requires a support URL with real contact data) | Open | docs/features/support-contact/ |
| B-18 | App Store release in Germany and Thailand: public App Store listing (free, DE + TH, German and English), app in German and English by device language, English legal/support pages and emails, own gym catalog from OpenStreetMap for DE and TH with in-app search (replaces the hand-made list; takes over the parked gym-catalog topic, `docs/features/gym-catalog/`, no Google), users can create a missing gym (usable at once for them, visible to others after Kübra approves; supersedes D24 and gym-catalog Q2), Wellpass Germany only and visible within the same country (supersedes D3 worldwide visibility), OSM attribution and ODbL, wording ticket (P1 to P3: requests instead of likes) before the screenshots, in-app terms links, review readiness. Prerequisites: B-08 (report, block, auto-hide after 2 reports, moderation within 24 h) and the account-deletion part of B-01 (in-app deletion). Supersedes assumption 11 (German only) for English. Android later | Real public availability for strangers in two countries; App Review requires the safety and deletion features | Must | Open | docs/features/app-store-release/ |
| B-11 | Reactions on posts (likes), comments | More interaction on posts | Could | Open | docs/features/post-interaction/ |
| B-12 | Wellpass verification, gym membership proof (code / QR) | Closes the known abuse hole | Could | Open | docs/features/membership-proof/ |
| B-13 | Shared workout planning (propose a session, time and focus) | Turns a match into an appointment | Could | Open | docs/features/session-planning/ |

### Classification of cross-gym matching

Location-based matching across several gyms stays out of the MVP as a feature (no geolocation, no distance, no "gyms near me"). The need is covered in part by Wellpass, which is two-sided: Wellpass users see people and posts of all gyms from the list, and are themselves shown in all gyms, without location logic. Non-Wellpass users see their own gym's members plus all Wellpass users, and are visible only in their own gym. Full location-based matching is revisited when the trigger below hits.

### Must share and cut-first order

Must is now B-01 to B-10 and B-14 to B-17. That is clearly above the rule of about 60 % of the planned work, and the Must items alone are a large release. This is a scope risk, not a decision I can fix by prioritizing: Kübra chose chat, posts and push into the MVP knowingly (D8, D9). There is no effort estimate yet (D11); whether it fits can only be judged once the first tickets give experience values. B-14 to B-17 are mostly small or operational; B-14 is the larger one. If time runs short, proposed cut order, without dropping safety, accessibility or GDPR:
1. B-07 posts (largest moderation and storage load; M4 moves behind release 1 without rework, D9).
2. Wellpass cross-gym visibility within B-02 / B-05 / B-07 (fall back to own gym for all). Note: since D3 this also affects who is shown in each gym, not only who can see what.
3. B-10 push (fall back to in-app badge on open). It is no longer the first candidate, because it supports the success measure (D8).
Kübra decides; this is only a proposal. B-14 to B-17 are store and legal prerequisites and cannot be cut while the app is to be published.

## Success measure

- Measure (D4): share of matches that have at least one chat message.
- Reading: a match without any message means the match did not turn into contact; the measure tests whether swipe and level filter produce partners people actually talk to.
- Target value (D6): no target is set. The first weeks after launch are the baseline; a target is set only once real numbers exist.
- Start size (D5): 3 gyms in Kübra's city, about 200 users. It sets the basis for the architect's budget check.

### Start size assessment

My product judgment, not data; all figures below are derived from D5 and not measured.

- Average is about 65 users per gym (200 / 3), plus Wellpass users who appear in every gym's deck. A deck for one person is therefore roughly 65 people minus the swiper, before filters; the sport and level filter shrinks it further. Usable for a start, but small: a deck can run out within a few sessions, and since swipe left is never shown again (assumption 6), it stays empty until new users arrive.
- Spread is uneven: one gym may have far fewer than 65. Wellpass users soften this, but only for those who tick the box.
- Not all 200 will be active. Matches will be few, so the success measure is readable only as a rough trend and a baseline, not as a precise share; a handful of matches moves it a lot. Do not judge the idea by single weeks.
- Consequence: the size is enough to learn whether swiping and chatting work in one city, not to judge the level filter finely. Growth in users per gym matters more than adding gyms. Revisit when decks regularly run empty.
- Budget: 200 users is a fixed, small basis for the architect's check of the 20 EUR/month budget.

## Budget risks (20 EUR/month)

Hints for the architect to check. I make no cost estimate and no technology choice. Store fees (Apple, Google) are outside this budget (D13).

| Risk | Why it could break the budget | Related |
|---|---|---|
| Image storage and delivery | Profile photos and, above all, training posts (non-ephemeral, growing without bound) plus bandwidth for the feed. Posts are the main cost driver; their volume has no natural limit. Wellpass users appear in all gyms, so their posts reach every feed | B-04, B-07 |
| Real-time chat | Needs a persistent connection or equivalent; cost and hosting tier depend on concurrent users | B-06 |
| Push notifications | Now part of the MVP (D8). Delivery services may be free at low volume but depend on provider and backend | B-10 |
| Backend and database in the EU | An always-on service plus a managed database may already use most of the budget by itself. Backups and a tested restore (B-14) belong to this | all, B-14 |
| Moderation | No external image filter, so no tool cost, but manual effort by Kübra; auto-hide limits damage, not workload | B-08 |

The question for the architect: does the Must set fit 20 EUR/month at the expected user count, and where is the limit (users, photo size, posts per day)? If not, the cheapest levers from a product view are a limit on post volume or retention, smaller images, and the cut order above. The expected user count is the start size from D5 (about 200 users, 3 gyms).

## Not in MVP (Won't now)

| Item | Reason | Trigger to revisit |
|---|---|---|
| Geolocation / location-based matching beyond the gym list | Wellpass covers part of it; location adds privacy and cost | Users training in several gyms ask for "near me" |
| Ephemeral stories (disappearing posts) | Kübra chose normal posts, not stories | Posts feed shows storage cost or low-quality content as problem |
| External automatic image filter / AI moderation | Decision by Kübra: no external filter; cost and privacy | Reports exceed what Kübra can review by hand |
| Users creating gyms | Decision: curated list by hand. **Superseded 2026-12-28 by B-18 (decision G): users may create a gym, visible to others after Kübra's approval** | Done as part of B-18 |
| Verification of gym or Wellpass membership | Decision: self-declared; risk accepted | Observed abuse (fake Wellpass, outsiders in gyms) |
| Wellpass opt-out (hide from other gyms) | Decision D3: no opt-out | Users complain about being shown in gyms they do not train in |
| Computed level (questions with a calculated result) | Decision D2: self-assessment only | Self-rated levels cause poor matches |
| Showing the full name | Decision D1: only first name or nickname | Not planned |
| Sorting or ranking of swipe deck by level | Decision: level is a filter only | Matching quality complaints |
| Smart matching (ML, goals, training times) | Filter and swipe are enough to learn from | Matching quality complaints |
| Likes and comments on posts | Not requested; extra moderation | B-11 after posts are used |
| Group training / group finder | Different problem | Pair matching works and users ask for groups |
| Workout tracking, exercise logging, progress stats | Different product | Not planned |
| Payments, subscriptions, ads | No business model decided | Business model decision |
| Gym-side admin dashboard / B2B features | Users first | A gym asks for it |
| Integration with gym or Wellpass systems | Cost and partner dependency | B-12 proves needed and a partner offers an interface |
| Web app / other platforms | Decision: native iOS and Android only | Explicit request |
| Languages beyond German (A) | Smallest scope | Users outside German-speaking market |
| Users under 18 | Decision: 18+ only | Not planned |
| Showing age or birth date | D20: data minimisation, only 18+ is needed | Testers say age is needed to decide |
| Bio or other profile attributes | D23: smaller scope, less moderation | Testers say photo, name, gym and levels are not enough |
| Changing the email address | D21: smallest account scope | Users ask for it via support |
| In-app data export | D21: access requests answered by hand via support | More than occasional requests |

## Assumptions

Marked (A) above. All are unconfirmed unless stated. Assumptions from v0.2 remain unless Kübra says otherwise.

1. Users sign up and sign in with email and password; the email is verified and a forgotten password can be reset (D7, confirmed). No social logins in MVP.
2. A user belongs to exactly one gym; Wellpass does not add gyms to the profile. It widens visibility in both directions (D3, confirmed).
3. Only the birth date's result (18+) is needed; storing the full date is not required for the product. Decided by the team: D20.
4. Auto-hide threshold: content or user is hidden after reports from 3 different users (A, to be tuned). Hidden stays hidden until Kübra decides; the reported person sees no detail on who reported.
5. A blocked user disappears for the blocker in swipe, matches, chat and posts, and vice versa. A block ends any match.
6. Swipe left is not shown again; no undo in MVP.
7. A user must rate at least one category (confirmed by D2); categories left empty do not appear in the filter for that user and the user is not shown for them.
8. Training posts are taken or chosen as a photo with an optional short caption; no likes or comments in MVP.
9. The level is a filter on one chosen sport plus a level range; both are chosen by the swiper.
10. Kübra reviews reports with a minimal tool or list; no separate admin product.
11. German UI only.
12. Budget of 20 EUR/month rules out costly third-party services (SMS verification, paid moderation tools).
13. Three levels per category (Beginner, Intermediate, Pro), the same scale for all categories. Decided by the team: D22; description texts in the level-form discovery.
14. The display name can be changed later by the user; it need not be unique. Decided by the team: D23.
15. Wellpass is a profile setting the user can change later (an unverified checkbox). When it is removed, the user is shown in the own gym only again. Decided by the team: D24.
16. (A) The privacy policy, the imprint and the support contact (B-15, B-17) can live on one small public website; they do not need to be separate products.
17. (A) Push (B-10) covers new match and new chat message only, as in the item text; no other notification types in the MVP.

## Open questions

Answered: display name, level form, Wellpass, success measure (v0.3), start size (D5), target value (D6), sign-in (D7), push, posts, new items, estimate, store accounts, store fees, testers (D8 to D14), working mode (D15), hosted services and test builds (D25, question B); see "Decisions by Kübra". Team decisions D16 to D24: see "Team decisions under D15".

The two "to verify" points are resolved (architect, 2026-12-10, [knowledge note](shared/knowledge/store-publishing-rules.md)):
- Support / contact URL: Apple requires it and it must show real contact data; Google has no such required field. B-17 stays Must.
- Data shown for a private-person account (D12): see D12. Needs Kübra's acceptance (question 1 below).

Resolved by the team under D15 (2026-12-10): former question 2 testers → D18; former question 3 terms acceptance → D16; former question 4 order of operations → D17, cost part decided by Kübra as D25 (former question B).

Still asked to Kübra (D15 categories: her personal data). Does not block M1 to M4; blocks store accounts, the imprint (B-15) and the support page (B-17), so it must be closed before store submission.
- A (former question 1, personal data). Accept that her legal name (both stores) and a postal address, email and phone (Apple support page; imprint; stores if she declares trader status) become public? Also: her trader declaration. Blocks: store accounts (track S step 1), imprint (B-15), support page (B-17). Recommendation (PO): accept, use one contact data set on all pages; the trader question is legal and hers. Kübra deferred this on 2026-12-10; still open.

Input needed from Kübra (data, not a decision; does not block implementation): the names and location labels of the 3 start gyms, entered or confirmed in the `gym-list` PR when she provides them (see [gym-list](features/gym-list/discovery.md)). Until then they stay placeholders (D25).
