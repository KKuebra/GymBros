# Backlog – GymBro

Status: DRAFT v0.5 (2026-12-09). Updated with Kübra's decisions on the success target (D6) and sign-in (D7). Items marked (A) rest on an assumption, see "Assumptions". Priority is MoSCoW. Most important row on top. Feature folders do not exist yet; they are created at each feature's discovery.

Changes from v0.4: no target value for the success measure, the first weeks are the baseline (D6, confirmed; was an assumption). Sign-in is email and password with email verification and "forgot password" (D7); B-01 and assumption 1 adjusted.

## Problem and frame

- Problem: Gym members want to find training partners of a suitable level for their sport.
- Concept: Tinder-like app. Onboarding with a level form, one-photo profile, swipe on people from the own gym, match when both swipe right, then a 1:1 chat. Instant photo posts from training, visible to the own gym only.
- Platform: native app, React Native, iOS and Android.
- Hosting: EU cloud, GDPR-compliant. Personal data (including photos and birth date) is processed.
- Operating budget: up to about 20 EUR/month. See "Budget risks".
- BFSG / WCAG 2.1 AA is mandatory (part of every Must, never optional).
- Backend stack: open, proposed later by the software-architect.
- Age: 18+ only, self-declared via birth date.
- Gym access: self-declared, no verification. Gym chosen from a hand-maintained list. Wellpass is an unverified checkbox. Wellpass works both ways: Wellpass users see people and posts of all gyms, and are shown to all gyms (swipe deck and post feed). There is no opt-out. Abuse risk is known and accepted by Kübra.
- Privacy of identity: only a display name is shown (first name or nickname, free choice). The full name is never visible to other users.

## Decisions by Kübra (2026-12-09)

| # | Question | Decision |
|---|---|---|
| D1 | Display name | First name or nickname, freely chosen by the user. The full name is never visible. |
| D2 | Level form | Self-assessment per category (Bodybuilding, Boxing, Cardio, Strength) with levels such as Beginner, Intermediate, Pro, each with a clear description. No computation. At least one category must be rated (kept). |
| D3 | Wellpass | Two-sided: Wellpass users see all gyms and appear in all gyms, in swipe deck and post feed. No opt-out. |
| D4 | Success measure | Share of matches with at least one chat message. |
| D5 | Start size | 3 gyms in Kübra's city and about 200 users at the beginning. |
| D6 | Target value for the success measure | No target value. The first weeks after launch are the baseline; a target is set only once real numbers exist. |
| D7 | Sign-in | Email and password, including email verification and "forgot password". No social logins. |

## Backlog

| ID | Feature | Value | Priority | Status | Folder |
|---|---|---|---|---|---|
| B-01 | Account and sign-up with email and password (D7), email verification, "forgot password", minimum personal data, birth date with 18+ gate, GDPR consent, account deletion | Entry point; GDPR requires consent and deletion from day one; age gate is part of the concept | Must | Open | docs/features/account/ |
| B-02 | Gym selection from a hand-maintained list (one gym per user) plus Wellpass checkbox. Wellpass users see all gyms and are shown in all gyms; no opt-out | Scope of everything a user sees and where a user is seen | Must | Open | docs/features/gym-membership/ |
| B-03 | Level form: self-assessment per category (Bodybuilding, Boxing, Cardio, Strength). Levels such as Beginner, Intermediate, Pro with a clear description per level. No calculation. At least one category rated | Gives the swipe filter its input; the differentiator of the app | Must | Open | docs/features/level-form/ |
| B-04 | Profile with exactly one photo and a display name (first name or nickname, free choice; full name never visible) | What a swipe decision is based on | Must | Open | docs/features/profile/ |
| B-05 | Swipe: deck of people from the own gym plus Wellpass users from all gyms (Wellpass users: all gyms), filter by sport and level range, swipe right/left. No sorting by level | The core value: finding a suitable partner | Must | Open | docs/features/swipe/ |
| B-06 | Match and 1:1 chat: match on mutual right swipe, chat opens, matches list, unmatch | Turns a match into contact inside the app; the success measure counts chats per match | Must | Open | docs/features/match-chat/ |
| B-07 | Training posts (instant photos): post a photo from training, feed visible to members of the same gym plus Wellpass users (Wellpass users: all gyms; their posts appear in all gyms). Not ephemeral | Engagement and social proof inside the gym | Must | Open | docs/features/training-posts/ |
| B-08 | Safety and moderation: report and block users and content, automatic hide above a report threshold until Kübra decides, minimal way for Kübra to review and decide | Required for app store review of user-generated content and for user protection | Must | Open | docs/features/safety/ |
| B-09 | Gym list maintenance: a few gyms, created by hand by us, users cannot add gyms | Gyms must exist before users can pick one | Must | Open | docs/features/gym-list/ |
| B-10 | Push notifications for new match and new chat message | Without it chat and matches are missed | Should | Open | docs/features/notifications/ |
| B-11 | Reactions on posts (likes), comments | More interaction on posts | Could | Open | docs/features/post-interaction/ |
| B-12 | Wellpass verification, gym membership proof (code / QR) | Closes the known abuse hole | Could | Open | docs/features/membership-proof/ |
| B-13 | Shared workout planning (propose a session, time and focus) | Turns a match into an appointment | Could | Open | docs/features/session-planning/ |

### Classification of cross-gym matching

Location-based matching across several gyms stays out of the MVP as a feature (no geolocation, no distance, no "gyms near me"). The need is covered in part by Wellpass, which is two-sided: Wellpass users see people and posts of all gyms from the list, and are themselves shown in all gyms, without location logic. Non-Wellpass users see their own gym's members plus all Wellpass users, and are visible only in their own gym. Full location-based matching is revisited when the trigger below hits.

### Must share and cut-first order

Must is now B-01 to B-09. That is clearly above the rule of about 60 % of the planned work, and the Must items alone are a large release. This is a scope risk, not a decision I can fix by prioritizing: Kübra chose chat and posts into the MVP knowingly. The architect's estimate must show whether it fits. If time runs short, proposed cut order, without dropping safety, accessibility or GDPR:
1. B-10 push (already Should; fall back to in-app badge on open).
2. B-07 posts (largest moderation and storage load; can ship in a second release after swipe and chat).
3. Wellpass cross-gym visibility within B-02 / B-05 / B-07 (fall back to own gym for all). Note: since D3 this also affects who is shown in each gym, not only who can see what.
Kübra decides; this is only a proposal.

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

Hints for the architect to check. I make no cost estimate and no technology choice.

| Risk | Why it could break the budget | Related |
|---|---|---|
| Image storage and delivery | Profile photos and, above all, training posts (non-ephemeral, growing without bound) plus bandwidth for the feed. Posts are the main cost driver; their volume has no natural limit. Wellpass users appear in all gyms, so their posts reach every feed | B-04, B-07 |
| Real-time chat | Needs a persistent connection or equivalent; cost and hosting tier depend on concurrent users | B-06 |
| Push notifications | Delivery services may be free at low volume but depend on provider and backend | B-10 |
| Backend and database in the EU | An always-on service plus a managed database may already use most of the budget by itself | all |
| Moderation | No external image filter, so no tool cost, but manual effort by Kübra; auto-hide limits damage, not workload | B-08 |

The question for the architect: does the Must set fit 20 EUR/month at the expected user count, and where is the limit (users, photo size, posts per day)? If not, the cheapest levers from a product view are a limit on post volume or retention, smaller images, and the cut order above. The expected user count is the start size from D5 (about 200 users, 3 gyms).

## Not in MVP (Won't now)

| Item | Reason | Trigger to revisit |
|---|---|---|
| Geolocation / location-based matching beyond the gym list | Wellpass covers part of it; location adds privacy and cost | Users training in several gyms ask for "near me" |
| Ephemeral stories (disappearing posts) | Kübra chose normal posts, not stories | Posts feed shows storage cost or low-quality content as problem |
| External automatic image filter / AI moderation | Decision by Kübra: no external filter; cost and privacy | Reports exceed what Kübra can review by hand |
| Users creating gyms | Decision: curated list by hand | Requests for gyms not on the list exceed what we can add |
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

## Assumptions

Marked (A) above. All are unconfirmed unless stated. Assumptions from v0.2 remain unless Kübra says otherwise.

1. Users sign up and sign in with email and password; the email is verified and a forgotten password can be reset (D7, confirmed). No social logins in MVP.
2. A user belongs to exactly one gym; Wellpass does not add gyms to the profile. It widens visibility in both directions (D3, confirmed).
3. Only the birth date's result (18+) is needed; storing the full date is not required for the product (architect and GDPR to decide).
4. Auto-hide threshold: content or user is hidden after reports from 3 different users (A, to be tuned). Hidden stays hidden until Kübra decides; the reported person sees no detail on who reported.
5. A blocked user disappears for the blocker in swipe, matches, chat and posts, and vice versa. A block ends any match.
6. Swipe left is not shown again; no undo in MVP.
7. A user must rate at least one category (confirmed by D2); categories left empty do not appear in the filter for that user and the user is not shown for them.
8. Training posts are taken or chosen as a photo with an optional short caption; no likes or comments in MVP.
9. The level is a filter on one chosen sport plus a level range; both are chosen by the swiper.
10. Kübra reviews reports with a minimal tool or list; no separate admin product.
11. German UI only.
12. Budget of 20 EUR/month rules out costly third-party services (SMS verification, paid moderation tools).
13. (A) Three levels per category (Beginner, Intermediate, Pro), the same scale for all categories. Kübra said "levels such as"; the final set and the description texts are defined in the level-form discovery.
14. (A) The display name can be changed later by the user; it need not be unique.
15. (A) Wellpass is a profile setting the user can change later (an unverified checkbox). When it is removed, the user is shown in the own gym only again.

## Open questions

Answered: display name, level form, Wellpass, success measure (v0.3), start size (D5), target value (D6), sign-in (D7); see "Decisions by Kübra".

No open product questions at the moment.
