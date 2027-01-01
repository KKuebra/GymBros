import { sportDisplay } from "@/features/level-form";
import type { LevelAssessment, SportLevel } from "@/shared/api";

/**
 * Names of the sports both people have level answers for, each once and in the
 * partner's order. Disciplines do not matter, and an open level counts as well.
 */
export function sharedSports(
  partnerRatings: readonly SportLevel[],
  ownAssessments: readonly LevelAssessment[],
): string[] {
  const ownSports = new Set(ownAssessments.map(({ sportId }) => sportId));
  const shared = new Set(
    partnerRatings
      .map(({ sportId }) => sportId)
      .filter((sportId) => ownSports.has(sportId)),
  );
  return [...shared].map((sportId) => sportDisplay(sportId, null).fullName);
}
