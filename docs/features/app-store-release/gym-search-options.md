status: draft (2026-12-28), decision needed from Kübra

# Gym search: Google Places vs. OpenStreetMap vs. hybrid

> Written by the software architect on 2026-12-28 after Kübra asked for "no list; fetch all fitness
> centers via the Google API and let users pick". Feature `app-store-release`. Related: the parked
> [gym-catalog discovery](../gym-catalog/discovery.md), which recommended OSM. Facts, prices and
> terms come from [google-places-pricing-and-terms.md](../../shared/knowledge/google-places-pricing-and-terms.md)
> and [wellpass-studio-data.md](../../shared/knowledge/wellpass-studio-data.md), both accessed
> 2026-12-28. This document is not legal advice.

## Starting point (code, `feat/prototype`)
- `Gym` (`apps/api/src/database/schema.prisma`) has `id`, `name`, `locationLabel`, `isWellpass`
  and is unique on `(name, locationLabel)`. It has no country, no time zone and no external id.
  The rows are seeded from `apps/api/src/database/seed/gyms.production.ts`: 9 Fitness First clubs
  in Munich.
- `GET /v1/gyms` (`apps/api/src/modules/gym-list/`) returns all gyms (`LIMIT 500`). The app renders
  them as a `ChoiceGroup` in `apps/mobile/src/features/gym-membership/screens/GymChoiceScreen.tsx`,
  so it does **not scale** to thousands of gyms. Every option below needs a search endpoint
  and a search UI.
- Wellpass users have **no gym** (`gym_memberships.gym_id` is null, `MemberPlacement.gymId: null`).
  The rule `visibilityScopeOf` (`gym-membership/domain/visibility-scope.ts`) shows Wellpass users
  to all Wellpass gyms worldwide. Kübra decided on 2026-12-28 to limit it to **the same country**.
  Because a Wellpass user has no gym, **the membership needs its own country**. A country on the
  gym alone does not cover them.
- `Europe/Berlin` is hard-coded in `account/domain/sign-up-rules.ts` (18+ day),
  `training-posts/domain/post-day.ts`, `training_posts.post_day` and the app's `post-time.ts`.
- Caddy writes **full request URIs, query strings included**, to `/data/gymbro-access.log` for
  7 days (`infra/proxy/site.caddy`). A search done with `GET ?query=` would log what the user
  typed next to their IP.

## The options at a glance

| | A. Google live | B. Own catalog from OSM + "gym missing" | C. Hybrid: own catalog first, Google fallback |
|---|---|---|---|
| How it works | The app searches through our API, which calls Google Autocomplete. We store only the `place_id`. The gym name is fetched again from Google whenever it is shown. | One-off OSM import for DE and TH into `gyms`. Search runs in PostgreSQL. A missing gym is reported in the app and Kübra approves it. | Search our `gyms` first. If there is no hit, search Google. A Google pick creates a pending gym with `google_place_id`. Kübra approves it and enters the name herself. |
| Coverage DE | Very good (unmeasured) | Usable: 7,861 OSM fitness centres against an estimated 9–11k facilities | Very good |
| Coverage TH / Muay Thai | Probably good (unmeasured) | **Poor**: 594 fitness centres, about 35 Muay Thai tags | Probably good |
| Cost at 100 / 1k / 10k MAU per month | **$0 / ~$85 / ~$460–1,820** | **$0 / $0 / $0** | **$0 / $0 / ~$40** |
| Terms | EEA permitted-use fit is an interpretation. Names may not be stored. Google Maps logo needed. | ODbL attribution. Share-alike applies to the gym table. | Both sets of rules apply |
| New third party in the privacy page | Google (independent controller) | none | Google (independent controller) |
| Effort | L | M | L+ |
| Kübra's ongoing work | Wellpass flags only | Approving missing gyms, Wellpass flags | Approving Google-sourced gyms and typing their names, Wellpass flags |

## 1. Coverage
- **Google:** business listings are the core of Google Maps, and small gyms and Muay Thai camps
  usually list themselves there because they want tourists. **Unmeasured:** Google publishes no
  numbers. Google has no `martial_arts_studio` or `boxing_gym` type, so a type filter
  (`gym`, `fitness_center`, `sports_club`, `sports_school`, `sports_coaching`; at most 5 allowed)
  may miss camps listed under other types. Mitigation: no type filter, or a test with real searches
  before deciding.
- **OSM:** Germany has 7,861 `leisure=fitness_centre` objects. That is incomplete and some
  addresses are missing, but it is a usable base. Thailand has only 594, with 13 `sport=muay_thai`
  and 22 `sport=muaythai`. Muay Thai camps that are tagged as `leisure=sports_centre` or
  `amenity=dojo` are not counted. In Thailand the "gym missing" path would be the **main path**.
- **"P.Chai Muay Thai"** did not show up in web search (2026-12-28). **Kübra checks it in the
  Google Maps app and on openstreetmap.org.** The result is the quickest real coverage test for
  both sources.

## 2. Cost per month
Assumptions, all marked as such:
- 1.2 pick sessions per MAU per month. This is a worst case where every MAU is new and 20 % change
  their gym; in steady state it is far lower.
- 6 Autocomplete requests per session (debounce 300 ms, at least 3 characters). 10 % of sessions
  are abandoned.
- Option A: 2–10 live name lookups per MAU per month. 2 covers only the own profile and settings;
  10 adds gym labels on cards and posts of Wellpass users.
- Prices from the [knowledge note](../../shared/knowledge/google-places-pricing-and-terms.md), tier
  0–100k, before VAT. Rough conversion 1 USD ≈ 0.9 EUR (assumption).

**A. Google live.** Each session ends with an Essentials Place Details call (`addressComponents`
only; the name comes from the prediction). This is the cheapest way to close a session.
| MAU | Autocomplete (10k free, $2.83/1k) | Details Essentials (10k free, $5/1k) | Name lookups, Pro (5k free, $17/1k) | Total |
|---|---|---|---|---|
| 100 | 790 → $0 | 120 → $0 | 200–1,000 → $0 | **$0** |
| 1,000 | 7,900 → $0 | 1,200 → $0 | 2,000–10,000 → $0–85 | **$0–85** |
| 10,000 | 79,000 → ~$195 | 12,000 → ~$10 | 20,000–100,000 → $255–1,615 | **~$460–1,820** |

Closing the session with `displayName` instead (Pro field) costs $25/1k with 1,000 free for every
pick. That is about $5 at 1k MAU and about $275 at 10k MAU, plus the same name lookups. The name
lookups dominate because Google names **may not be stored** (section 3).

**B. OSM catalog:** $0. The roughly 8,500 rows and the search run on the existing server (current
infra ~€10–15/month). There are no runtime calls to OSM.

**C. Hybrid:** assume 30 % of picks need the Google fallback. That gives 10k MAU → about 23,700
Autocomplete requests, which is about $39. Details Essentials stays under the free cap. Live
name lookups are needed only for pending gyms until Kübra names them, which stays under the free
cap. **$0 / $0 / ~$40.**

For A and C: set **hard per-API daily quotas** in Cloud Console, because budget alerts do not stop
billing, and add a per-user rate limit on the search endpoint. A Google Cloud billing account with
a payment card is required.

## 3. Terms and licensing
**Google (EEA terms apply because Kübra's billing address is in Germany):**
- Only the nine "Permitted Uses" are allowed. GymBro fits (1) "address lookup and autocompletion"
  and (8) "tag or share a specific Place in their posts … within a social platform". A home gym on a
  profile is **not named**, so the fit is an interpretation.
- **Storable:** `place_id` (indefinitely) and lat/lng (30 days). **Not storable:** name and
  address ("copy and save business names, addresses" is forbidden). We may show a Google name only
  from a fresh API response. Keeping Google names in `gyms.name` or a seed file is a terms breach.
- **Attribution:** show the Google Maps logo, or the text "Google Maps" when space is short,
  wherever Google content appears: the search results and every live-fetched gym name. Mark Google
  content apart from our own.
- Maps: Places content may not be shown with any map. GymBro has no map today; keep this in mind
  for any later map feature.

**OpenStreetMap:**
- Attribution "© OpenStreetMap-Mitwirkende" (de) or "© OpenStreetMap contributors" (en), linked
  to openstreetmap.org/copyright. Put it next to the gym search and on the website.
- The `gyms` table built from OSM and corrected by Kübra is a **Derivative Database**. On request
  we offer it under ODbL; a CSV export of the gym columns is enough. User tables are separate data
  (Collective Database). The FAQ does not address linking users to OSM ids explicitly. Low risk,
  but an interpretation.
- Nominatim **forbids autocomplete** on the public instance (1 request per second). Overpass is
  for a one-off offline extract only. So option B means a **local copy**, never live OSM calls.

## 4. Privacy
- **A and C:** our API calls Google, never the app. Google receives the search text, our server
  IP, a random session token and the region filter. It does **not** receive the user's IP,
  account id or device id. The API key stays in `ConfigService` (`GOOGLE_PLACES_API_KEY` in
  `environment.ts` and `.env.example`) and is never in the bundle. Google treats the Maps APIs
  under **Controller-Controller terms**, so there is no Art. 28 DPA to sign. The privacy page
  lists Google Ireland Limited as an independent recipient ("Suche nach Fitnessstudios;
  übermittelt wird nur der Suchtext, nicht Ihre IP-Adresse oder Ihr Konto"), with a possible
  transfer to Google LLC (USA). Verify the transfer basis (EU-US Data Privacy Framework) when
  writing the text. App Privacy label: declare "Search History, not linked to you, App
  Functionality" to be safe, because Google may keep the text.
- **All options:** the search text must stay out of logs. Use `POST /v1/gym-searches` with a JSON
  body, or strip the query from the Caddy log. The current Caddy log would keep `?query=` together
  with the IP for 7 days. Do not log the search text in the API. Limit it to 3–60 characters.
- **B:** no new recipient. OSM is a data source and receives no data at runtime.
- **Thailand:** the PDPA is listed as a constraint in the discovery. No option changes it.

## 5. Data model impact
Common to all options (expand-only migration, existing rows are backfilled):
- `gyms.country_code text NOT NULL CHECK (country_code IN ('DE','TH'))`, backfilled with `'DE'`.
  Supported countries and their time zones live as a constant in `packages/shared`
  (`DE → Europe/Berlin`, `TH → Asia/Bangkok`). Both countries have a single time zone, so no
  `time_zone` column is needed yet. One will be needed for the first multi-zone country.
- `gym_memberships.country_code` (NOT NULL; equals the gym's country, or is chosen by a Wellpass
  user without a gym). The Wellpass rule becomes "same country". Without this column Wellpass
  users cannot be placed in a country.
- Time zones: post day and post time use the gym's or membership's country. The 18+ check runs at
  sign-up, before a gym exists, so it stays on `Europe/Berlin`. That is the safe direction:
  Bangkok is ahead of Berlin, so a Thai user is never let in early, only up to 6 hours late on
  their birthday.
- `gyms.status text CHECK (status IN ('active','pending','closed'))`. Only `active` gyms appear in
  search. A pending gym is visible to its creator only.
- `isWellpass` stays **manual** in every option. No source offers it (knowledge note). Kübra sets
  it per gym, and only German gyms are relevant.
- Uniqueness `(name, locationLabel)` is replaced by the external id below plus Kübra's review.

| | A | B | C |
|---|---|---|---|
| Identity | `google_place_id text UNIQUE NOT NULL`. A gym row holds **no name** (not storable). | `osm_type` + `osm_id` (unique when present). Manual gyms have none. | `google_place_id` (unique when present) and OSM ids, both nullable |
| Name shown | Live Place Details per display | Own column | Own column; live from Google only while pending |
| Duplicates | Solved by Google: same place → same `place_id`. Google merges can change ids, so plan a yearly refresh. | Merged at import; later duplicates are merged by Kübra | Same `place_id` → one pending gym; Kübra merges OSM/Google duplicates |
| Odd entries | Any Google place can be picked (bars, closed gyms); limited by type and region filters | Kübra approves missing gyms | Kübra approves Google-sourced gyms |

Moderation: the gym-catalog decision Q2 of 2026-12-17 ("users do not create gyms") conflicts with
"users pick from all". A drops it fully. B and C replace it with "a user may request a gym, it is
usable at once **for that user**, others see it after approval". **This is a change of D24/Q2 and
Kübra must confirm it.**

## 6. Effort, risk, App Review
- **A (L):** Google adapter with timeout and quota errors in the `gym-list` module, two search
  endpoints, a live name lookup in every place that shows a gym label (cards, posts, profile,
  settings), migration of the 10 seeded gyms to `place_id`s, attribution UI, privacy page and label.
  Risks: cost grows with every screen that shows a gym name; the EEA permitted-use fit is an
  interpretation; the app depends on Google at runtime (an outage means no onboarding); the gym
  label is lost if a `place_id` expires.
- **B (M):** one-off import script (Overpass or Geofabrik extract to a seed file, run offline),
  migration with country, status and OSM ids, a search endpoint (`ILIKE` on name and city is enough
  for about 8.5k rows; no extension), search UI, "gym missing" form, an operator script to approve,
  attribution. Risks: poor Thai coverage and stale data (no re-import planned).
- **C (L+):** B plus the Google adapter, pending-gym naming by Kübra and both attributions. Risks:
  those of A on a smaller scale, plus Kübra's naming work.
- **App Review:** no option needs location permission, because there is no `locationBias` from the
  device. Expected impact is low. A and C need Google attribution and possibly the Search History
  item in App Privacy. Before the review, the demo account must sit in a gym that exists in the
  chosen source.

## Recommendation
**Option B for the launch**, with C as the planned next step if needed. Reasons:
1. Under the EEA terms Google cannot be our catalog: names are not storable, so "all gyms from
   Google" means paying for a live lookup whenever a gym name appears. That fits neither a
   €20/month budget nor the simplicity goal.
2. The launch scope is 10 known gyms in two countries. B covers Germany reasonably at €0, with no
   new third party and no new privacy text.
3. B builds the parts C needs anyway (country, status, search endpoint, missing-gym review). Adding
   the Google fallback later is an extension, not a rewrite.

Trigger for C: many "gym missing" requests from Thailand, or Kübra finds that the Thai gyms of
her target users are missing from OSM.

## Decision for Kübra
| Option | Monthly cost (100 / 1k / 10k MAU) | Effort |
|---|---|---|
| **A. Google live**: only `place_id` stored, names fetched live | $0 / ~$85 / ~$460–1,820 plus VAT | L |
| **B. OSM catalog (DE + TH) + "gym missing" with approval** (recommended) | €0 / €0 / €0 | M |
| **C. Hybrid**: own catalog first, Google fallback, Kübra names new gyms | $0 / $0 / ~$40 plus VAT | L+ |

Decide together with the option:
- Change D24/Q2 so that users may request a missing gym, usable at once for themselves (B, C).
- Wellpass users choose a country (needed for the "same country" rule).

## Risks / open questions
- Google coverage of small Thai camps is unmeasured. Kübra's check of "P.Chai Muay Thai" in Google
  Maps and OSM settles it for the launch gym.
- Whether "home gym in a profile" is a Permitted Use under the EEA terms is an interpretation (A, C).
  If in doubt, ask Google sales or support in writing.
- Google's controller role for Places comes from Google's services list. Verify it at
  business.safety.google/controllerterms before the privacy text.
- The ODbL status of user tables that link to OSM ids is not covered explicitly by the FAQ (B, C).
- The cost model assumptions (sessions, lookups per MAU) are estimates. Measure after launch.
