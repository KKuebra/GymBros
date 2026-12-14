import { CATEGORIES } from "@/shared/api";
import type { Category, Level, Rating } from "@/shared/api";

/** One level per category; a missing key means "Nicht bewertet". */
export type Selection = Partial<Record<Category, Level>>;

export function selectionFromRatings(ratings: readonly Rating[]): Selection {
  const selection: Selection = {};
  for (const { category, level } of ratings) selection[category] = level;
  return selection;
}

/** Ratings in the fixed category order, only the rated ones. */
export function ratingsFromSelection(selection: Selection): Rating[] {
  return CATEGORIES.flatMap((category) => {
    const level = selection[category];
    return level === undefined ? [] : [{ category, level }];
  });
}

/** The API requires at least one rated category. */
export function hasAtLeastOneRating(selection: Selection): boolean {
  return ratingsFromSelection(selection).length > 0;
}
