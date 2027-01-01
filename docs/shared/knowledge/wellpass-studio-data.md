# Wellpass studio data and location filter options

> Knowledge entry. Researched 2026-12-16 from official EGYM / Wellpass, OSM and PostgreSQL pages. Not legal advice.
>
> Update 2027-01-01 (GB-028): `gyms.production.ts` (`PRODUCTION_GYMS`) named below no longer exists. The catalog is now `gyms.curated.ts` plus an OSM snapshot, and the seed never sets the Wellpass flag of existing gyms. See [osm-gym-import.md](../../features/app-store-release/knowledge/osm-gym-import.md).

## Question
Can GymBro get the list of Wellpass partner studios from an official source (ideally an API), so users can later filter by studio or by location?

## Answer in short
- **No public API, export or feed of partner studios exists.** The only documented Wellpass interfaces are partner-only and do not list studios.
- **Studio finder is public on the website and in the app, but no reuse licence is offered.** Automated use is a legal grey zone (see Risks).
- **For the test group: keep the hand-maintained list** (`gyms.production.ts`) and filter by gym or city. No device location needed.
- **Later:** ask Wellpass for data access; if they decline, use OpenStreetMap as a base plus manual `isWellpass` curation.

## 1. Official API or feed?

| Interface | Audience | Lists studios? | Source |
|---|---|---|---|
| Pay with Wellpass API (booking codes as payment) | Booking platforms, access after onboarding, keys via EGYM Partner Integration Portal, only France and Belgium | No. Calls need a `clubId` that Wellpass hands out; the response only returns the gym name for one code | [developer.egym.com](https://developer.egym.com/mms-api-v2/tutorials/pay-with-wellpass) |
| MMS / access-system and class-booking interfaces (Magicline, Eversports, bsport, ...) | Studios that are already Wellpass partners, via their software vendor | No. Syncs members, schedules and bookings | [support.egym-wellpass.com](https://support.egym-wellpass.com/en/articles/10945437-partner-integrations-and-interfaces) |

The support page names no public API and no public studio list; it only links a partner contact form. No developer portal for third-party apps was found. Not finding one does not prove none exists: the only way to be sure is to ask Wellpass.

## 2. How the studio finder is fed, and terms
- The Wellpass terms say all usable facilities are shown in the studio finder on the website or in the app ([AGB, stand Dezember 2026](https://de.egym-wellpass.com/de-de/agb-mitgliedschaft-wellpass); finder: egym-wellpass.com/gym-finder, per [support](https://support.egym-wellpass.com/en/articles/10906426-training-start-and-how-to-use-wellpass)). Network size is stated as about 16,000 facilities in Germany.
- The data is maintained by Wellpass with its partners; the finder is public. We found no documented endpoint for it.
- `robots.txt` of de.egym-wellpass.com blocks `/*/egym-explorer/` for all crawlers ([robots.txt](https://de.egym-wellpass.com/robots.txt)). The studio finder path was not confirmed; recheck before any automated access.
- **Terms (AGB, Ziffer 6):** no explicit rule on scraping, crawling or bots, and the website and studio finder are not covered explicitly. Relevant app clauses: copying the app or parts of it is forbidden (6.f(1)(bb)), unauthorised access to systems or databases (6.f(1)(ii)), load and security tests without written consent (6.f(1)(jj)).
- Wellpass terms can change; the current version applies from 2026-12-01.

### Legal risks (to flag, not to judge)
- **Terms of use / app clauses:** reading the app's private API would likely fall under 6.f(1) (unauthorised access, copying parts of the app). Treat app reverse engineering as out.
- **Database right, §§ 87a ff. UrhG:** a database whose creation needed a substantial investment is protected against extraction and reuse of a substantial part. A complete studio list of a network with about 16,000 sites may qualify. Whether it does, and whether scraping it is allowed, is a question for a lawyer.
- **Competition and trust risk:** scraping a partner's data without consent can also harm a later partnership request.
- **Recommendation:** no scraping. Ask first.

## 3. Options

| Option | Pros | Cons | Cost |
|---|---|---|---|
| A. Manual list for launch gyms (today: `gyms.production.ts`) | Already built; exact, no legal risk; fits 3 gyms | Manual upkeep; Wellpass flag is self-declared and can be wrong | 0 |
| B. Ask Wellpass for partnership or data access (partner contact form on the support page above) | Only route to an official, licensed, current list | No promise; may require a business contract; slow; likely partner-only | Unknown |
| C. OpenStreetMap `leisure=fitness_centre` (ODbL) | Free, has coordinates, covers many gyms | No Wellpass flag; incomplete and uneven quality; ODbL needs attribution and share-alike for derived databases | 0 |
| D. Users enter their gym | No upkeep by us | Duplicates, typos, spam; needs moderation; D24 deliberately chose a list | Dev time |
| E. Scrape the Wellpass finder | Complete data | Legal risk (section 2), fragile, trust risk | Dev time |

### OSM usage policies
- **Nominatim (public instance):** max 1 request/second for the whole app, valid User-Agent or Referer, results must be cached, attribution required, bulk and periodic geocoding discouraged ([policy](https://operations.osmfoundation.org/policies/nominatim/)). Fine for a one-time geocode of about 10 gym addresses; not for live user queries.
- **Overpass (public instances):** the main instance is for the OSM community; website and app use is discouraged, commercial use is generally against its policy; other instances have own limits (for example overpass.ch: 10,000 requests/month, 30/minute) ([wiki](https://wiki.openstreetmap.org/wiki/Overpass_API)). Use it once, offline, to build a seed file; never call it from the app or API at runtime.
- **ODbL:** attribution "© OpenStreetMap contributors" is required; a derived database must stay under ODbL. A small seed file of gym names and coordinates is a derived database, so this applies. Check the licence text before shipping ([osm.org/copyright](https://www.openstreetmap.org/copyright)).

## 4. Location-based filtering

### What it needs
- **Device location:** `expo-location` (not approved in `docs/shared/decisions/2026-12-09-tech-stack.md`), plus iOS usage strings and Android permissions, plus store privacy declarations (data safety form, App Privacy). Needs a new ADR and Kübra's approval.
- **No new package needed for a weaker variant:** "city" picker from the existing `locationLabel`.

### Storing vs computing
- **Compute on the fly (recommended if ever built):** the app sends coordinates with the request, the API computes distances and does not store or log them. No new personal data at rest.
- **Store a coarse location in the profile:** needs a purpose, retention and deletion path, and would extend `ops:delete-user`. Only worth it if you want push or matching by region.
- **Gym coordinates** (public business data, not personal) are added as `latitude` / `longitude` columns on `gyms`.

### GDPR
- Device location is personal data (Art. 4(1)). Needs a legal basis: consent (Art. 6(1)(a)) via the OS permission plus a clear text of purpose; data minimisation (Art. 5(1)(c)); not logged, not returned (project rule); must be covered by the privacy policy and store declarations. Request "while using" permission only, and coarse precision is enough for "gyms near me".
- Using location only on the device and sending it per request, without storage, is the lowest-risk design. Still list it in the privacy policy.

### PostgreSQL
- **Plain haversine (or Euclidean bounding box) on `latitude` / `longitude`:** no extension, no new service. With under 100 gyms a sequential scan is trivial. Enough until thousands of gyms.
- **PostGIS:** better for index-backed radius queries and large sets (`geography`, GiST index). Needs an extension on the Postgres image and hosting, and Prisma only supports it via raw SQL or `Unsupported` types. Not justified for under 100 gyms. Revisit if gyms exceed a few thousand.
- **Running cost:** 0 EUR extra for haversine on the existing server (CPX12, 9.99 EUR net, ADR 2026-12-09). Own Nominatim or Overpass hosting is not needed for the foreseeable scale.

### Is gym or city enough for the test group?
Yes. Users belong to one gym (D24) chosen from a list of a few gyms; there are at most about 200 users in 3 gyms (backlog assumptions). "Near me" has no use before several gyms in the same city exist. The backlog already lists geolocation as out of MVP with the trigger "users training in several gyms ask for near me".

## Recommendation

**Now (test group):**
1. Keep the hand-maintained list; fill `PRODUCTION_GYMS` with the real gyms and their city (`locationLabel`) and set `isWellpass` per gym from the studio finder by hand.
2. If filtering is wanted, filter by gym or city from existing data. No `expo-location`, no coordinates.
3. Do not scrape.

**Later (trigger: several gyms per city or "near me" requests):**
1. Ask Wellpass for partner or data access (option B) in parallel, as it is the only licensed source.
2. If declined or slow: add `latitude` / `longitude` to `gyms`, fill them once from OSM and manual checks (option C, with attribution), keep `isWellpass` curated by hand.
3. Distance via haversine in the API, coordinates sent per request, never stored or logged. Add `expo-location` only then, with an ADR.
4. PostGIS only if gyms reach thousands.

## Decisions Kübra must make or approve
- Whether to contact Wellpass (partner contact form) about data access, and who does it.
- Whether to accept legal risk of scraping: recommendation is no. A lawyer is needed before any extraction.
- `expo-location` approval and an ADR, only when "near me" is wanted.
- Whether OSM data may be used (ODbL attribution and share-alike) when coordinates are added.

## Open points
- The studio finder path was not checked against `robots.txt`; the terms were read through a text extraction, not verified word for word. Recheck both before any decision that depends on them.
- The whole no-API result comes from searching and from the pages above. Wellpass may offer private partner data that is not publicly documented.
