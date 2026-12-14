# Roadmap – GymBros

Status: DRAFT v0.3 (2026-12-10), owner: product-owner. Overview for stakeholders. Scope and priorities live in [backlog.md](backlog.md); this file only orders them. v0.3: hosted server, domain and mail account only from M5, no hosted stakeholder test build before M5 (D25, supersedes D17 in this respect). v0.2: push moved into the MVP as M2b (D8), new items B-14 to B-17, store account, fees and testers decided (D11 to D14).

**Schedule: open.** No dates and no effort figures are given here (D11). An estimate is made only after the first tickets, with real experience values.

## Overview

| Milestone | Features | Demo result |
|---|---|---|
| M0 Foundation | GB-001 API unit tests repaired, GB-002 Expo app skeleton | Tests run green; the empty app starts with the GymBros look |
| M1 Identity | B-01 Account, B-09 Gym list, B-02 Gym and Wellpass, B-03 Level form, B-04 Profile | A new user signs up, verifies email, picks a gym, rates levels and has a profile with photo |
| M2 Connect | B-05 Swipe, B-06 Match and chat | Two users swipe each other, match and exchange chat messages |
| M2b Push | B-10 Push notifications (new match, new chat message) | A user who is not in the app is notified of a new match or message |
| M3 Safety | B-08 Report, block, auto-hide, review | A user reports or blocks someone; content is hidden; Kübra decides |
| M4 Training posts | B-07 Training posts | A user posts a training photo; the own gym (and Wellpass users) see it |
| S Stores (runs alongside M0 to M5) | developer accounts on Kübra as a private person and app identity (early), tester list from M1, hosted test builds for stakeholders (from M5, D25), Google test phase, B-16 store listings, B-15 privacy policy and imprint page, B-17 support contact, submission and review (in M5) | Stakeholders and members of the start gyms test the app on their own phones before launch; the app is published in the Apple App Store and Google Play Store |
| M5 Release | pre-release a11y audit, accessibility statement, B-14 operations (hosted server, domain and mail account ordered here, D25; backups, tested restore, live production API), B-15 legal pages, B-16 store listings, B-17 support contact, store submission and review (track S), staggered gym launch | The app is in the stores and live in 3 gyms |

MVP = M0 to M5 including track S. After the MVP: M6 (B-11 to B-13).

## Milestones in detail

### M0 Foundation
- Goal: a working base so feature work can start.
- Contains: GB-001 (fix failing API unit tests; spec approved; blocks all API tickets), GB-002 (Expo skeleton `apps/mobile`; spec is a draft).
- Depends on: nothing.
- Then: M1 starts. Stage A for M1 (discovery, preview, story, design, specs) runs without Kübra gates under D15; she reviews and merges the PRs.

### M1 Identity
- Goal: a user can create an account and a complete profile.
- Contains: B-01 account (email and password, verification, password reset, 18+ gate, consent, deletion), B-09 gym list (hand-maintained), B-02 gym selection and Wellpass checkbox, B-03 level form, B-04 profile (one photo, display name).
- Depends on: M0. B-09 before B-02 (gyms must exist before a user can pick one); B-01 before the rest.
- Demo: sign-up to finished profile on a real device, against the local API (D25).
- From here on: the tester list is built (D14).

### M2 Connect
- Goal: the core value: find a partner and talk to them.
- Contains: B-05 swipe (deck of own gym plus Wellpass users, filter by sport and level range), B-06 match and 1:1 chat (matches list, unmatch).
- Depends on: M1 (gym, level and profile feed the deck).
- Demo: the full journey swipe, match, first message. From here on the success measure (share of matches with a chat message) can be counted.

### M2b Push
- Goal: people notice new matches and messages, so matches turn into chats (success measure D4).
- Contains: B-10 push notifications for new match and new chat message.
- Depends on: M2 (matches and chat messages must exist), and a real device build (M0 skeleton, test builds from track S).
- Priority: Must (D8). Stays cuttable only if Kübra decides; fallback is an in-app badge on open.

### M3 Safety
- Goal: protect users before anything beyond chat is shown to others.
- Contains: B-08 report and block users and content, auto-hide above the report threshold, minimal review for Kübra.
- Depends on: M2 (users, chat). Must be done before any release with user-generated content.
- Demo: report a profile, see it hidden, decide as Kübra.

### M4 Training posts
- Goal: gym-wide social proof through instant training photos.
- Contains: B-07 training posts and feed (own gym plus Wellpass rules). Reporting of posts is added here on top of M3.
- Depends on: M1 (gym, profile), M3 (report and hide).
- Order M3, M4, M5 is fixed (D9). Largest moderation and storage load; under time pressure M4 moves behind release 1 without rework (see cut order).

### M5 Release
- Goal: a store-ready app that is operated safely.
- Contains: one manual accessibility audit (BFSG, WCAG 2.1 AA) that blocks the release, accessibility statement `docs/accessibility.md`, B-14 operations (production server, backups, tested restore), B-15 privacy policy and imprint page, B-16 store listings, B-17 support contact, store submission and review (steps in track S below, including a reviewer demo account), launch in the 3 gyms on different days.
- Depends on: M1 to M3 and M2b at least; M4 if it is included. Store submission also needs the production API to be running (B-14), because the reviewers use the app against it.
- Rule: in tickets there are no manual tests; the audit happens once, before the first release ([ADR](shared/decisions/2026-12-10-no-manual-tests-in-tickets.md)).

### S Stores (publishing in App Store and Play Store)
- Goal: the app is published in both stores, and stakeholders can try it on real phones before that.
- Why a track of its own: store accounts, review and tests have lead times that do not fit into the last weeks; started late, they delay the launch. Tooling from the [architecture](architecture.md) §5: EAS Build and EAS Submit, TestFlight and Play internal track for testing (decided by the architect; free EAS plan).
- Not a feature in the backlog itself; it has no user story. The items it needs are in the backlog: B-14 operations, B-15 legal pages, B-16 store listings, B-17 support contact.
- Decided (2026-12-10):
  - Accounts: Apple and Google accounts run on Kübra as a private person (D12). Verified (2026-12-10, [knowledge note](shared/knowledge/store-publishing-rules.md)): legal name on both stores; Apple support page needs address, email and phone; EU trader declaration adds address and phone. Kübra to accept (open question 1 in the backlog).
  - Fees: store fees are outside the 20 EUR/month operating budget (D13).
  - Testers: stakeholders plus members of the 3 start gyms, about 15 to 20 people (D14). The list is built from M1 on. Verified: Google needs at least 12 testers opted in for 14 days in a row on the closed test; only Android users count. 15 to 20 in total may not be enough (open question 2 in the backlog).

Steps, in order. "Both" = same on Apple and Google.

| Step | Apple | Google | When |
|---|---|---|---|
| 1 Developer account | Apple Developer Program account, as private person (D12) | Google Play Console account, as private person (D12) | Early, during M0 (verification can take time) |
| 2 App identity | Bundle ID, app name | Package name, app name | Both: fixed before the first test build; treat as unchangeable once the app is published (not verified in the docs). Part of B-16 |
| 3 Build and signing | EAS Build, certificates managed by EAS | EAS Build, upload key managed by EAS | Both: first test build after M1 |
| 4 Test channel for stakeholders | TestFlight (internal testers) | Internal test track | Hosted builds only from M5 (D25; the API is local until then). Tester list from M1 (D14) |
| 5 Google test phase | - | Required for this account (created after 2023-11-13): closed test with at least 12 Android testers opted in for 14 days in a row, then apply for production | Start with the first hosted test build, M5 at the earliest (D25). The 14-day minimum then sits on the release path and may delay launch |
| 6 Store listing | Description, screenshots, icon, category | Description, screenshots, icon, category | B-16. Texts and screenshots from the real app after M2; final in M5 |
| 7 Privacy information | Privacy labels (App Privacy) | Data safety form | Both: after M1 data collection is known; final in M5. Must match the privacy policy and what the app really does |
| 8 Privacy policy URL | Required | Required | Both: published page (B-15), before submission |
| 8b Support / contact URL | Support URL, required, must show address, email and phone | Developer email is shown on the listing; no support URL field found as required | B-17, before submission |
| 9 Age rating | Questionnaire, with 18+ intended | Content rating questionnaire, 18+ intended | Both: in M5 |
| 10 User-generated content | Method to filter objectionable content, report with timely response, block, published contact (B-08, B-17; no automatic filter, see architecture risks) | Report and block in the app (B-08); users accept terms before posting content | Both: B-08 done (M3) before submission |
| 11 Account deletion | Deletion must be possible in the app (B-01) | Deletion in the app plus a web page for deletion requests, link entered in the Data safety form (required) | Both: B-01 done (M1) before submission |
| 12 Reviewer access | Demo account with password in the review notes; production API running (B-14) | Same, for app access in the store form | Both: M5 |
| 13 Submit and review | EAS Submit, App Review | EAS Submit, Google review | M5; planning for one or more rejections and re-submissions |
| 14 Staggered launch | Release in the 3 gyms on different days (the stores publish the app for everyone; the staggering is by communication to the gym) | Same | M5 |

Store rules change. The architect checked the statements above against the official Apple and Google documentation on 2026-12-10 ([knowledge note](shared/knowledge/store-publishing-rules.md), with a URL per statement); re-check before submission. Not covered by the check: age rating questionnaires, bundle ID changeability, review times.

Backlog items that are store prerequisites:
- B-01 (account deletion in the app, age gate, consent) - M1
- B-08 (report, block, hide, review) - M3; no submission without it
- B-04 / B-07 only through B-08: photos and posts are user-generated content
- B-14 operations (live production API for the reviewers) - M5
- B-15 privacy policy and imprint page - before submission
- B-16 store listings - texts and screenshots after M2, final in M5
- B-17 support / contact URL - before submission (Apple requires it, verified)
- Accessibility statement and the a11y audit - M5; not store-mandated as such, but required by BFSG

Resolved in track S (architect, 2026-12-10; sources in the [knowledge note](shared/knowledge/store-publishing-rules.md) and the [EAS note](shared/knowledge/expo-eas-and-push-limits.md)):
- Build and submit: EAS free plan covers both stores (15 builds per platform per month, submit included). The build quota is the limit to watch.
- Public data of a private-person account: legal name on both stores, plus address and phone for traders and on the Apple support page. Kübra to accept.
- Google closed test: required; at least 12 Android testers for 14 days in a row. 15 to 20 testers in total are not guaranteed to be enough.
- Support URL: required by Apple, not by Google. B-17 stays Must.
- Tester invitation: TestFlight internal needs App Store Connect users, so gym members need external TestFlight (email or public link, Beta App Review for the first build); Google internal track up to 100 testers, closed test by email list or Google Group.

New dependencies found:
- Test builds need a reachable API, but a hosted API only comes in M5. Decided D25 (Kübra, 2026-12-10): server, domain and Brevo are ordered from M5; until then the API runs locally or in Docker, email verification is tested locally, and there is no hosted stakeholder build before M5. Backups and tested restore come before the first tester with real data, also at M5. D17 is superseded in this respect.
- Push (M2b) needs a development build, an FCM credential and the paid Apple account; both accounts early in M0 as planned.
- Account deletion needs a public web page for Google, and terms acceptance before posting (backlog question 3).

## After the MVP (M6)

Not part of the first release. Order by priority:
1. B-11 Likes and comments on posts (Could)
2. B-12 Wellpass and membership proof (Could)
3. B-13 Shared workout planning (Could)

## If time runs short

Cut-first order from the backlog (Kübra decides, this is only a proposal). Safety, accessibility and GDPR are never cut. B-14 to B-17 are store and legal prerequisites and are not cut while the app is to be published.
1. B-07 training posts: M4 moves behind the first release (D9)
2. Wellpass cross-gym visibility: fall back to own gym for everyone
3. B-10 push (M2b): fall back to an in-app badge on open. No longer the first candidate, since it supports the success measure (D8)

## Notes

- Must scope (B-01 to B-10, B-14 to B-17) is well above the usual share of the work; whether it fits can be judged only after the first tickets, with experience values (D11).
- Scope, status and decisions are not repeated here; see [backlog.md](backlog.md).
