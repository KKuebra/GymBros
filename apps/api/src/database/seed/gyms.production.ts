// Sources (checked 2026-12-23): https://www.fitnessfirst.de/clubs/muenchen ("9 x in
// München"; club pages https://www.fitnessfirst.de/clubs/muenchen-glockenbach-female and
// .../muenchen-moosach for the two clubs the overview does not name), cross-checked
// with https://www.in-muenchen.de/mhp/561311.html. Wellpass: no Fitness First or Wellpass
// page confirms a partnership, so every club stays `isWellpass: false` until verified.

/** One real gym. Rows are matched by (name, locationLabel), so no id is needed. */
export interface ProductionGym {
  readonly name: string;
  readonly locationLabel: string;
  readonly isWellpass: boolean;
}

/** Marks the template entry used in tests; `db:seed:gyms` refuses it in production. */
export const PLACEHOLDER_GYM_NAME = "PLACEHOLDER - replace with a real gym";

/**
 * The gyms of the test group, seeded by `npm run db:seed:gyms` (every deploy):
 * all Fitness First clubs in Munich. The district is part of the name because the
 * gym picker shows only name and `locationLabel`. Renaming a gym later creates a
 * new row instead of changing the old one.
 */
export const PRODUCTION_GYMS: readonly ProductionGym[] = [
  {
    name: "Fitness First München Am Marienplatz",
    locationLabel: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Der Bogen",
    locationLabel: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Glockenbach Female",
    locationLabel: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Haidhausen",
    locationLabel: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Hofstatt",
    locationLabel: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Laim",
    locationLabel: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Moosach",
    locationLabel: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Schwabing",
    locationLabel: "München",
    isWellpass: false,
  },
  {
    name: "Fitness First München Sendling",
    locationLabel: "München",
    isWellpass: false,
  },
];
