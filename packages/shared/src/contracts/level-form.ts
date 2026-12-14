import type { LevelRating } from "./common.js";

export interface LevelRatingsResponse {
  readonly ratings: readonly LevelRating[];
}

/** 1-4 items, each category at most once. */
export interface PutLevelRatingsRequest {
  readonly ratings: readonly LevelRating[];
}
