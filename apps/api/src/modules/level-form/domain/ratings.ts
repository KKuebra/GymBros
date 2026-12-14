import { LEVEL_CATEGORIES, LEVELS } from "@gymbro/shared";
import type { LevelCategory, LevelRating } from "@gymbro/shared";

/** First category that appears twice, if any. */
export function findDuplicateCategory(
  ratings: readonly LevelRating[],
): LevelCategory | undefined {
  const seen = new Set<LevelCategory>();
  return ratings
    .map((r) => r.category)
    .find((category) => {
      if (seen.has(category)) return true;
      seen.add(category);
      return false;
    });
}

/** Orders ratings by the fixed category order of the form. */
export function sortByCategoryOrder(
  ratings: readonly LevelRating[],
): LevelRating[] {
  return [...ratings].sort(
    (a, b) =>
      LEVEL_CATEGORIES.indexOf(a.category) -
      LEVEL_CATEGORIES.indexOf(b.category),
  );
}

/** Narrows stored text values (CHECK-constrained in the database) to the contract types. */
export function toLevelRating(
  category: string,
  level: string,
): LevelRating | undefined {
  const knownCategory = LEVEL_CATEGORIES.find((c) => c === category);
  const knownLevel = LEVELS.find((l) => l === level);
  return knownCategory && knownLevel
    ? { category: knownCategory, level: knownLevel }
    : undefined;
}
