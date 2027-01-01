// Sources (checked 2026-12-23): https://www.fitnessfirst.de/clubs/muenchen ("9 x in
// München"; club pages https://www.fitnessfirst.de/clubs/muenchen-glockenbach-female and
// .../muenchen-moosach for the two clubs the overview does not name), cross-checked
// with https://www.in-muenchen.de/mhp/561311.html. Wellpass: no Fitness First or Wellpass
// page confirms a partnership, so every club stays `isWellpass: false` until verified.

/** One real German gym. Rows are matched by (name, city) among curated gyms, so no id is needed. */
export interface ProductionGym {
  readonly name: string;
  readonly city: string;
  readonly isWellpass: boolean;
}

/** Marks the template entry used in tests; `db:seed:gyms` refuses it in production. */
export const PLACEHOLDER_GYM_NAME = "PLACEHOLDER - replace with a real gym";

/**
 * The gyms of the test group, seeded by `npm run db:seed:gyms` (every deploy):
 * all Fitness First clubs in Munich. The district is part of the name because the
 * gym picker shows only name and city. Renaming a gym later creates a
 * new row instead of changing the old one.
 */
export const PRODUCTION_GYMS: readonly ProductionGym[] = [
  {
    name: "Fitness First München Am Marienplatz",
    city: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Der Bogen",
    city: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Glockenbach Female",
    city: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Haidhausen",
    city: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Hofstatt",
    city: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Laim",
    city: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Moosach",
    city: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Schwabing",
    city: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Sendling",
    city: "München",
    isWellpass: false,
  },
];
