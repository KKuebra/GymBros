import { apiRequest } from "@/shared/api";
import type { Rating } from "@/shared/api";

export type LevelRatingsResponse = { readonly ratings: readonly Rating[] };

export function fetchRatings(): Promise<LevelRatingsResponse> {
  return apiRequest("/me/level-ratings");
}

export function putRatings(
  ratings: readonly Rating[],
): Promise<LevelRatingsResponse> {
  return apiRequest("/me/level-ratings", { method: "PUT", body: { ratings } });
}
