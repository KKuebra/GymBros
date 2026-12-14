import type {
  LevelRatingsResponse,
  PutLevelRatingsRequest,
} from "@gymbro/shared";
import { apiRequest } from "@/shared/api";
import type { Rating } from "@/shared/api";

export type { LevelRatingsResponse } from "@gymbro/shared";

export function fetchRatings(): Promise<LevelRatingsResponse> {
  return apiRequest("/me/level-ratings");
}

export function putRatings(
  ratings: readonly Rating[],
): Promise<LevelRatingsResponse> {
  const body: PutLevelRatingsRequest = { ratings };
  return apiRequest("/me/level-ratings", { method: "PUT", body });
}
