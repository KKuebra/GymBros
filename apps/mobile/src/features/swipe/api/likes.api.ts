import type { LikesResponse, ReceivedLikesResponse } from "@gymbro/shared";
import { apiRequest } from "@/shared/api";

export type {
  LikedPerson,
  LikesResponse,
  ReceivedLike,
  ReceivedLikesResponse,
} from "@gymbro/shared";

export function fetchLikes(): Promise<LikesResponse> {
  return apiRequest("/me/likes");
}

export function withdrawLike(targetUserId: string): Promise<void> {
  return apiRequest(`/me/likes/${targetUserId}`, { method: "DELETE" });
}

export function fetchReceivedLikes(): Promise<ReceivedLikesResponse> {
  return apiRequest("/me/likes-received");
}
