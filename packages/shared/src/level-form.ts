// Level form contract: self-assessment per sport category.
// Source: docs/features/level-form/design.md "API contract".

/** Sport categories in display order (level-form design "API contract"). */
export const SPORT_CATEGORIES = [
  "bodybuilding",
  "boxing",
  "cardio",
  "strength",
] as const;

/** One of `SPORT_CATEGORIES` (level-form design "API contract"). */
export type SportCategory = (typeof SPORT_CATEGORIES)[number];

/** Levels from lowest to highest (level-form design "API contract", backlog D22). */
export const LEVELS = ["beginner", "intermediate", "pro"] as const;

/** One of `LEVELS` (level-form design "API contract"). */
export type Level = (typeof LEVELS)[number];

/** The member's level in one category (level-form design "API contract"). */
export interface LevelRating {
  category: SportCategory;
  level: Level;
}

/** `GET`/`PUT /v1/me/level-ratings` body (level-form design "API contract"). */
export interface LevelRatingsResponse {
  ratings: LevelRating[];
}

/** `PUT /v1/me/level-ratings` body (level-form design "API contract"). */
export interface PutLevelRatingsRequest {
  ratings: LevelRating[];
}
