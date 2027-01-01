# Google Places API (New) and OpenStreetMap: pricing, terms and coverage for a gym picker

> Knowledge entry. Researched 2026-12-28 for `app-store-release` (gym search). Sources are the
> official Google and OSMF pages, accessed 2026-12-28. Prices and terms change, so re-check them
> before building. This is not legal advice. Comparison and recommendation:
> [gym-search-options.md](../../features/app-store-release/gym-search-options.md).

## Question
What does Google Places API (New) cost for a server-side gym search, and what may we store and
show? What are the matching OpenStreetMap rules, and how well do the two sources cover gyms in
Germany and Thailand?

## Answer

### 1. Google pricing (Places API New, tier 0–100k per month)
Google no longer lists a $200 monthly credit. Each SKU has its own **free monthly cap** instead.

| SKU | Free per month | USD per 1,000 after the cap |
|---|---|---|
| Autocomplete Requests | 10,000 | 2.83 |
| Autocomplete Session Usage | unlimited | 0 |
| Place Details Essentials (IDs Only) | unlimited | 0 |
| Place Details Essentials | 10,000 | 5.00 |
| Place Details Pro | 5,000 | 17.00 |
| Place Details Enterprise | 1,000 | 20.00 |
| Place Details Enterprise + Atmosphere | 1,000 | 25.00 |
| Text Search Essentials (IDs Only) | unlimited | 0 |
| Text Search Pro | 5,000 | 32.00 |
| Text Search Enterprise | 1,000 | 35.00 |
| Text Search Enterprise + Atmosphere | 1,000 | 40.00 |

**Field masks decide the SKU.** Place Details (New):
- IDs Only: `id`.
- Essentials: `formattedAddress`, `shortFormattedAddress`, `addressComponents`, `location`, `types`.
- **Pro: `displayName`**, `primaryType`, `businessStatus`, `timeZone`, `utcOffsetMinutes`, `googleMapsUri`.
- Enterprise: `websiteUri`.

Text Search bills `formattedAddress`, `addressComponents`, `location` and `types` as **Pro**.

**Session billing for Autocomplete (New) followed by Place Details (New) with the same `sessionToken`:**
- Session ends with an **Essentials** Details call: the first 12 Autocomplete requests are billed as
  Autocomplete Requests and request 13 onward is free. The Details call is billed as Essentials.
- Session ends with a **Pro or higher** Details call (for example with `displayName`): all
  Autocomplete requests are free. The Details call is billed as **Enterprise + Atmosphere, "regardless
  of the fields requested"** ($25 per 1,000, 1,000 free).
- Session ends with an **IDs Only** Details call: Autocomplete is billed per request.
- An **abandoned** session (no Details call) bills every Autocomplete request at 2.83 per 1,000.

**Autocomplete (New) request options:** `includedPrimaryTypes` takes up to 5 types. Useful ones are
`gym`, `fitness_center`, `sports_club`, `sports_complex`, `sports_coaching`, `sports_school` and
`yoga_studio`. Google has no `martial_arts_studio` or `boxing_gym` type, so Muay Thai camps may sit
under `gym`, `sports_school` or another type. `includedRegionCodes` takes up to 15 codes, for
example `["de","th"]`. Each prediction returns `placeId` and `structuredFormat.mainText` (name)
and `secondaryText` (address).

**Cost control:** Cloud Console lets you set per-API **quotas** (requests per day), which act as a
hard cap. Budget alerts only notify and do not stop billing. Google bills in USD. A private
customer in Germany pays VAT on top (assumption: 19 %, not checked).

### 2. Google terms: customers with a billing address in the EEA
A billing address in Germany means the **EEA Service Specific Terms** apply (in force since
2025-07-08; page last modified 2026-12-16).
- **Permitted uses only.** EEA customers "may only use the Google Maps Content from the Places API"
  for nine listed purposes. The closest ones for GymBro are (1) "facilitate address lookup and
  autocompletion functionalities" and (8) "allow users to tag or share a specific Place in their posts,
  event creations, or shared experiences within a social platform". A "home gym in a profile"
  is not named explicitly, so the fit is an interpretation.
- **Storage:** `place_id` is exempt from the caching restrictions: "You can therefore store place ID
  values indefinitely". Latitude and longitude may be cached for **30 days at most**. Anything else is
  not storable. The general terms forbid to "copy and save business names, addresses". As a result,
  **gym names and addresses from Google may not be stored in our database**. To show them later we
  need a fresh Place Details call, and a `displayName` call is billed as Pro.
- **Maps:** "Other than latitude, longitude, and place_id, Customer must not use Google Maps Content
  from the Places API With any Map." GymBro shows no map, so this does not apply today.
- **Attribution:** Places content shown without a Google map needs the **Google Maps logo**, or the
  text "Google Maps" when space is limited, styled as Google specifies. If Google returns
  third-party attributions, those must be shown as well. Google content must be clearly marked
  apart from our own content.
- **Data protection role:** Google lists the Maps APIs under its **Controller-Controller Data
  Protection Terms**, so Google is an independent controller and not a processor, and there is no
  Art. 28 DPA. This comes from Google's services list, not from a current per-API statement.
  Verify it at business.safety.google/controllerterms before the privacy text is written.

### 3. OpenStreetMap rules
- **Nominatim (public instance):** at most 1 request per second, a valid User-Agent, results must be
  cached, and attribution is required. "Auto-complete search … you must not implement such a service
  … using the API." Bulk geocoding is discouraged. **It cannot back a live search field.**
- **Overpass (public instances):** acceptable for a one-off offline extract. App or API use at
  runtime is discouraged (see [wellpass-studio-data.md](wellpass-studio-data.md)). Geofabrik
  country extracts are the alternative.
- **ODbL:** attribution "© OpenStreetMap" (in German: "© OpenStreetMap-Mitwirkende") linking to
  openstreetmap.org/copyright. A database we "adapt, modify, enhance, correct or extend" from OSM
  is a **Derivative Database** under share-alike, so on request we must offer it under ODbL. Our
  own user data kept in separate tables is arguably a **Collective Database**, and share-alike
  "will not apply to any other data forming part of a Collective Database". The FAQ does not cover
  the case of users linked to OSM gym ids directly. Not legal advice.

### 4. Coverage evidence (measured 2026-12-28, Geofabrik taginfo)
| Region | `leisure=fitness_centre` | Muay Thai tags (`sport=muay_thai` / `muaythai`) |
|---|---|---|
| Germany | 7,861 | – |
| Thailand | 594 | 13 / 22 |
| World | 112,485 | 51 (`muay_thai`), 7 (`thai_boxing`) |

Thailand has far more Muay Thai camps than the roughly 35 tagged in OSM (an unmeasured assumption).
Germany has an estimated 9,000–11,000 fitness facilities (an unverified industry figure), so OSM
looks incomplete but usable there. Google does not publish coverage numbers. Business listings
for small gyms are common on Google Maps, but this is unmeasured. "P.Chai Muay Thai" could not be
found in web search on 2026-12-28. Check it in the Google Maps app and on openstreetmap.org before
deciding.

## Where it applies
- Gym picker (`apps/mobile/src/features/gym-membership/`), API `gym-list` and `gym-membership`
  modules, `Gym` model in `apps/api/src/database/schema.prisma`.
- Privacy page `infra/site/datenschutz.html` (recipients), App Privacy label.
- Any later map or "near me" feature (map rule, 30-day lat/lng limit).

## Source
- Pricing: https://developers.google.com/maps/billing-and-pricing/pricing
- Field to SKU mapping: https://developers.google.com/maps/documentation/places/web-service/data-fields
- Session pricing: https://developers.google.com/maps/documentation/places/web-service/session-pricing
- Autocomplete (New): https://developers.google.com/maps/documentation/places/web-service/place-autocomplete
- Place types: https://developers.google.com/maps/documentation/places/web-service/place-types
- Policies (place ID storage, attribution): https://developers.google.com/maps/documentation/places/web-service/policies
- EEA Service Specific Terms: https://cloud.google.com/terms/maps-platform/eea/maps-service-terms
- EEA Places API Permitted Uses: https://cloud.google.com/terms/maps-platform/eea-places-api-permitted-uses
- Non-EEA Service Specific Terms (for comparison): https://cloud.google.com/maps-platform/terms/maps-service-terms
- Maps GDPR trust centre: https://mapsplatform.google.com/resources/trust-center/gdpr/
- Controller terms: https://business.safety.google/controllerterms/
- Nominatim usage policy: https://operations.osmfoundation.org/policies/nominatim/
- ODbL FAQ: https://osmfoundation.org/wiki/Licence/Licence_and_Legal_FAQ
- Taginfo: https://taginfo.geofabrik.de/europe:germany/ , https://taginfo.geofabrik.de/asia:thailand/ , https://taginfo.openstreetmap.org/

_Last confirmed: 2026-12-28 in app-store-release (gym search options)_
