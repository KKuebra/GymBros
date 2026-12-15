import type { LikesResponse } from "@gymbro/shared";
import { apiRequest } from "@/shared/api";

export type { LikedPerson, LikesResponse } from "@gymbro/shared";

export function fetchLikes(): Promise<LikesResponse> {
  return apiRequest("/me/likes");
}

export function withdrawLike(targetUserId: string): Promise<void> {
  return apiRequest(`/me/likes/${targetUserId}`, { method: "DELETE" });
}
