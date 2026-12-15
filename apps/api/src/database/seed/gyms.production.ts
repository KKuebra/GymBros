/** One real gym. Rows are matched by (name, locationLabel), so no id is needed. */
export interface ProductionGym {
  readonly name: string;
  readonly locationLabel: string;
  readonly isWellpass: boolean;
}

/** Marks the template entry below; `db:seed:gyms` refuses it in production. */
export const PLACEHOLDER_GYM_NAME = "PLACEHOLDER - replace with a real gym";

/**
 * The gyms of the test group, seeded by `npm run db:seed:gyms` (every deploy).
 *
 * Replace the placeholder with the real gyms: one entry per gym with its name,
 * the city (`locationLabel`) and whether it takes part in Wellpass. Renaming a
 * gym later creates a new row instead of changing the old one.
 */
export const PRODUCTION_GYMS: readonly ProductionGym[] = [
  {
    name: PLACEHOLDER_GYM_NAME,
    locationLabel: "PLACEHOLDER",
    isWellpass: false,
  },
];
