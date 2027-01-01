import type { CountryCode } from "@gymbro/shared";

const TIMEOUT_SECONDS = 900;
const MAX_MEMORY_BYTES = 1_073_741_824;
const SPORTS = "fitness|boxing|kickboxing|muay_thai|muaythai|martial_arts|mma";

/**
 * Overpass QL for all gyms of one country. The answer first lists the gyms with tags. Then, for
 * every gym without an address city, it lists the gym without tags (a marker) followed by the
 * administrative areas around it; `osm-transform.ts` relies on this order.
 */
export function buildOverpassQuery(country: CountryCode): string {
  return `[out:json][timeout:${TIMEOUT_SECONDS}][maxsize:${MAX_MEMORY_BYTES}];
area["ISO3166-1"="${country}"]["admin_level"="2"]->.country;
(
  nwr["leisure"="fitness_centre"](area.country);
  nwr["leisure"="sports_centre"]["sport"~"${SPORTS}"](area.country);
  nwr["amenity"="dojo"](area.country);
)->.gyms;
.gyms out center tags;
nwr.gyms[!"addr:city"][!"addr:town"][!"addr:village"]->.missing;
foreach.missing->.element(
  .element out ids;
  way(r.element)->.memberWays;
  (node.element; node(w.element); node(r.element); node(w.memberWays);)->.points;
  .points is_in->.areas;
  area.areas["boundary"="administrative"]["admin_level"~"^(4|6|8)$"];
  out tags;
);
`;
}
