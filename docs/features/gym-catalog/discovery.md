status: parked (2026-12-17) – resume after the test-group launch

> Note (2026-12-28): the core of this topic (OSM catalog import, gym search, missing gym) is taken
> over by [app-store-release](../app-store-release/discovery.md), decision F (own OSM catalog for
> DE and TH). Decision G there supersedes Q2 below: users may create a missing gym, usable at
> once for the creator and visible to others after Kübra's approval. Wellpass is Germany only
> and visible within the same country (E, H), which replaces the Wellpass part (Q1, option 1D
> stays parked: multi-gym per user). This document stays as background; do not resume it as a
> separate feature.

# Discovery: Germany-wide gym catalog

> Gate 1. Written by the product-owner on 2026-12-17 from Kübra's decisions of that day. Open
> questions for Kübra are at the end, each with a recommendation. Builds on
> [gym-list](../gym-list/discovery.md), [gym-membership](../gym-membership/discovery.md),
> [Wellpass studio data](../../shared/knowledge/wellpass-studio-data.md) and the prototype
> [API contract](../../shared/prototype/api.md) §2 and §5.

## Problem
Today a member picks one gym from a hand-maintained list of a few gyms and sees only people of that
gym. To grow beyond the test group, members anywhere in Germany must find their own gym. Kübra
decided on 2026-12-17 to import all of Germany once from OpenStreetMap (`leisure=fitness_centre`).
That breaks the D39 Wellpass rule: Wellpass users (no gym) see all members of gyms flagged
`isWellpass`. With thousands of gyms nobody can flag about 16,000 Wellpass sites by hand, OSM has no
Wellpass tag, and Wellpass offers no data (knowledge note). Even with perfect flags, a Wellpass user
in Munich would be shown members in Hamburg: the rule has no geographic bound.

## Target users
- New members anywhere in Germany: find their own gym fast among thousands, tell chain branches apart.
- Wellpass users (and other multi-gym members): see and be seen by people at the gyms they really
  train at, not across the country.
- Members of small gyms: few or no other members in the app at first.
- Kübra as operator: keep curation work small; she is the only curator.

## Goal and value
Anyone in Germany can finish onboarding with their real gym, and every deck shows only people one
could actually train with. It worked when (a) new users rarely need the "gym missing" path and
(b) no user sees people from another city because of a Wellpass rule. No target numbers are set
(same approach as D6).

## Scope
### In
- Germany-wide gym catalog from a one-off OSM import per region, curated afterwards; no runtime calls
  to OSM (Kübra, 2026-12-17).
- Gym search by name and city in one field; results show name, street and postcode + city.
- Visibility rule that works without a Wellpass flag (see option 1; open, parked, Q1).
- Missing gym path (see option 2; decided Q2: contact link, Kübra adds the gym).
- Rules for duplicates and closed gyms (option 3).
- Moving existing test-group members and Wellpass users to the new catalog and rule without losing
  matches or chats.
- Attribution "© OpenStreetMap-Mitwirkende" in the app and on the website; the derived gym list stays
  under ODbL (Kübra, 2026-12-17).

### Out
- Device location, `expo-location`, "gyms near me", distance or radius (not approved; knowledge note).
- Maps, opening hours, logos, gym photos.
- Any Wellpass data source: scraping, app API, partner feed (knowledge note: no scraping).
- Verifying gym or Wellpass membership (B-12 stays Could).
- Regular automatic re-imports from OSM; contributing edits back to OSM.
- Countries other than Germany.
- Widening discovery to "same city" in the first slice (option 4; decided Q3).

## Constraints
- Accessibility: not a requirement in this project (Kübra's project override, 2026-12-14).
- Licence: ODbL attribution in the app and the website; the gym table is a derived database and stays
  under ODbL. User data must stay out of that database. How to offer it (share-alike) is for the
  architect to verify against the licence text; not legal advice.
- OSM usage: Overpass or a Geofabrik extract only offline for the import; never from app or API.
- Stack: no new packages beyond the stack ADR; no new paid service; budget stays 20 EUR/month.
- Privacy: gym data is public business data; a user's gym choices are personal data and covered by
  `ops:delete-user`.
- D34–D38 (all features stay, lean process) and D15 (team decides Stage A details) still hold.

## Options and recommendations

### 1. Wellpass visibility at scale
| Option | Pros | Cons |
|---|---|---|
| A. Keep D39, flag gyms by hand | No model change | Impossible at Germany scale; no geographic bound, so Munich sees Hamburg |
| B. Crowd flag ("my gym accepts Wellpass", confirmed by members) | No curation by Kübra | Still no geographic bound; empty until members confirm; easy to fake; extra UI and rules |
| C. Wellpass users choose a city; see Wellpass users and Wellpass-gym members there | Geographic bound | Still needs the gym flag; city is coarse (Berlin); a second visibility concept |
| **D. Every user picks the gyms they train at (1 to 3); you see people who share at least one gym with you** | No Wellpass flag needed; the user's choice is the evidence; naturally local; symmetric; one rule for everyone; also covers members of other networks (e.g. Urban Sports Club) and people with two memberships | Changes D39 (needs Kübra); multi-gym choice in onboarding and settings; Wellpass users who rotate through many studios are limited to 3; self-declared (same accepted risk as today) |

**Recommendation: D.** It removes the special case instead of patching it. The Wellpass checkbox
then no longer drives visibility; whether it stays as a profile label is a detail for the story.
The limit of 3 is an assumption to tune. **Status: open, parked (2026-12-17); Kübra did not decide.**

### 2. Gym selection UX and missing gyms
Selection: one search field matching name and city (e.g. "fitx köln"), results with street and
postcode + city so branches of one chain are distinct. Nameless and private OSM entries
(`access=private`, e.g. hotel or company gyms) are not imported. Assumption: OSM coverage in
Germany is incomplete and uneven (knowledge note), so the missing path matters.

| Option | Pros | Cons |
|---|---|---|
| A. Contact link only (today, D24); Kübra adds the gym by hand | No new feature | User is stuck in onboarding until Kübra acts; does not scale |
| **B. "Gym fehlt": user enters name, street, postcode, city; can use the gym at once; it appears in search for others only after Kübra approves** | User is never blocked; Kübra reviews in batches; spam or offensive names are not shown to others | Small review path for Kübra (script or list, no admin screen); unreviewed duplicates possible |
| C. User-created gyms visible to everyone at once | No review work | Duplicates, typos, spam visible to all; D24 chose a curated list for this reason |

**Recommendation: A (decided by Kübra on 2026-12-17).** Option B is rejected: users do not create
gyms. A missing gym is reported via the contact link, Kübra adds it, and until then the user cannot
start. Users are never shown unreviewed gyms.

### 3. Duplicates and closed gyms (team rule under D15)
- Import: one gym per real site; duplicates within OSM (same site mapped twice) are merged at import.
- Duplicate found later (report or Kübra's review): Kübra merges; members of the removed entry move to
  the kept one, keeping matches and chats.
- Closed gym: Kübra marks it closed; it disappears from search; its members keep their visibility
  and are asked once to pick another gym. No deletion while members exist.
- Re-import of a region: Kübra's manual corrections win over OSM data.
- Reports come through the existing contact link (no in-app report button in this feature).
- Curation is reactive: Kübra acts on reports and on missing-gym requests, not on the whole catalog
  (decided Q4).

### 4. Widen discovery from "same gym" to "same city"
| Option | Pros | Cons |
|---|---|---|
| **A. Keep "shared gym" only; empty deck explains why and suggests inviting gym mates** | Keeps the product promise (people you meet at your gym); no new rule | Members of small gyms see few or no people at first |
| B. Opt-in "also show people from my city", symmetric (only opted-in users see each other) | Fills small decks; user controls it | Second visibility rule; "city" from OSM addresses is coarse (Berlin, Hamburg) and sometimes missing |
| C. Always city-wide | Fullest decks | Breaks the "same gym" promise; partners often not practical |

**Recommendation: A** for the first slice, B as the follow-up. Trigger to revisit: in the first
wider rollout, Kübra sees many users with an empty deck because nobody shares their gym
(`emptyReason: NO_ONE_IN_SCOPE`). Option 1D already widens reach for multi-gym users.

## MVP and cut-first list
- MVP (user-visible): find the own gym among all German gyms by name or city; pick up to 3 gyms
  (Q1 open, parked); a missing gym is reported via the contact link and added by Kübra (Q2); see only
  people who share a gym; OSM attribution visible.
- Cut first if time runs short: 1. merge of duplicates (Kübra fixes by hand in the database instead,
  rare at first); 2. closed-gym prompt (closed gyms only hidden from search); 3. multi-gym for
  non-Wellpass users (Wellpass users only).

## Tensions and decisions
- 2026-12-17 — Germany-wide OSM catalog vs. D39 Wellpass rule based on a hand-set gym flag → flag
  cannot scale and has no geographic bound; recommendation 1D replaces it. Decision: open, parked (2026-12-17); Kübra did not decide.
- 2026-12-17 — D24 "users cannot add gyms" vs. incomplete OSM data → Decision: Kübra (Q2): no user-created
  gyms, D24 stays. A missing gym is reported via the contact link and added by Kübra; until then the
  user cannot start.
- 2026-12-17 — Full decks vs. "same gym" promise → keep shared gym. Decision: Kübra (Q3): no city scope at first; city opt-in only if many decks stay empty.
- 2026-12-17 — Germany-wide data vs. a single curator → Decision: Kübra (Q4): reactive curation only; no full review of the import.
- 2026-12-17 — Data source: OSM, one-off import per region, curated, ODbL, all of Germany (Kübra).

## Assumptions and risks
- Assumption: OSM coverage of gyms in Germany is incomplete and addresses are sometimes missing; no
  numbers were measured. Trigger: the import shows the real share of entries without name or address.
- Assumption: a limit of 3 gyms per user is enough. Trigger: users ask for more.
- Assumption: decisions D39–D44 on branch `docs/m2-specs` say nothing that conflicts with this
  document; the product-owner could not read that branch in this run (no shell access). The
  orchestrator should check this before gate 1.
- Risk: self-declared gyms can be abused (pick many gyms to see more people); limited by the cap of 3,
  accepted as today (D3, B-12).
- Risk: ODbL share-alike obligations are misread. Mitigation: architect checks the licence text before
  shipping; not legal advice.
- Risk: users with a missing gym are blocked until Kübra adds it (Q2); the request backlog grows if
  Kübra is unavailable.
- Risk: migrating test-group users (single gym, Wellpass users without gym) could lose matches or
  chats. Rule: no match or chat is lost; Wellpass users are asked once to pick their gyms.

## Open questions
Answered by Kübra on 2026-12-17. Do not ask these again.

1. **Replace D39** with "1–3 gyms per user, visibility via a shared gym": **open, parked.** She did not decide it.
2. **Missing gym:** **No.** Users do not create gyms. A missing gym is reported via the contact link, and Kübra adds it; until then the user cannot start.
3. **Same city:** **No, gym only at first.** A city opt-in comes only if many decks stay empty.
4. **Curation effort:** **Reactive only** (reports, missing-gym requests, merges). There is no full review of the import.

## Decision
Approved by Kübra on <YYYY-MM-DD>: pending
