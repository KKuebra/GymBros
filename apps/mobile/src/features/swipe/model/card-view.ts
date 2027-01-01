import { sportDisplay } from "@/features/level-form";
import type { SeekingFocus, SportLevel } from "@/shared/api";

/** The deck card shows at most this many sport badges; the profile shows all (styleguide §12). */
export const CARD_BADGE_LIMIT = 2;

/** "HYROX · Laufen": the short names of "Sucht Partner für", or `undefined` when nothing is chosen. */
export function seekLine(focus: readonly SeekingFocus[]): string | undefined {
  if (focus.length === 0) return undefined;
  return focus
    .map(
      ({ sportId, disciplineId }) =>
        sportDisplay(sportId, disciplineId).shortName,
    )
    .join(" · ");
}

/** The sports shown as badges: all of them, or the first `limit` on the deck card. */
export function badgeRatings(
  ratings: readonly SportLevel[],
  limit?: number,
): readonly SportLevel[] {
  return limit === undefined ? ratings : ratings.slice(0, limit);
}

/** Stable React key of a sport level. */
export function ratingKey({ sportId, disciplineId }: SportLevel): string {
  return `${sportId}/${disciplineId ?? ""}`;
}
