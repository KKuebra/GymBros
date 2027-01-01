import type { OsmReference } from "./osm/osm-gym-dataset";

// Sources (checked 2026-12-23): https://www.fitnessfirst.de/clubs/muenchen ("9 x in
// München"; club pages https://www.fitnessfirst.de/clubs/muenchen-glockenbach-female and
// .../muenchen-moosach for the two clubs the overview does not name), cross-checked
// with https://www.in-muenchen.de/mhp/561311.html. Wellpass: no Fitness First or Wellpass
// page confirms a partnership, so every club starts without the flag; it is changed by
// the operator only, never by the seed.

/** One hand-checked German gym. Rows are matched by (name, city) among curated gyms. */
export interface CuratedGym {
  readonly name: string;
  readonly city: string;
  /**
   * The same club in OpenStreetMap, so the OSM import does not add it twice; `null` = not in
   * OSM. Set it before the OSM row is first loaded: afterwards the id is already taken and the
   * seed fails.
   */
  readonly osm: OsmReference | null;
}

/**
 * The curated gyms, seeded by `npm run db:seed:gyms` (every deploy): all Fitness First
 * clubs in Munich. The district is part of the name because the gym picker shows only
 * name and city. Renaming a gym later creates a new row instead of changing the old one.
 */
// OSM ids matched by name and address against the extract of 2027-01-01.
export const CURATED_GYMS: readonly CuratedGym[] = [
  {
    name: "Fitness First München Am Marienplatz",
    city: "München",
    osm: { type: "node", id: 344966243 },
  },
  {
    name: "Fitness First München Der Bogen",
    city: "München",
    osm: { type: "node", id: 12449540880 },
  },
  {
    name: "Fitness First München Glockenbach Female",
    city: "München",
    osm: null,
  },
  {
    name: "Fitness First München Haidhausen",
    city: "München",
    osm: { type: "node", id: 1768136091 },
  },
  {
    name: "Fitness First München Hofstatt",
    city: "München",
    osm: { type: "node", id: 9254773458 },
  },
  {
    name: "Fitness First München Laim",
    city: "München",
    osm: { type: "node", id: 1572583841 },
  },
  {
    name: "Fitness First München Moosach",
    city: "München",
    osm: { type: "node", id: 9672088551 },
  },
  { name: "Fitness First München Schwabing", city: "München", osm: null },
  {
    name: "Fitness First München Sendling",
    city: "München",
    osm: { type: "node", id: 1135836173 },
  },
];
