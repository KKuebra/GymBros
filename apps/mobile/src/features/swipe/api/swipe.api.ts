import type { DeckResponse, SwipeRequest, SwipeResponse } from "@gymbro/shared";
import { apiRequest } from "@/shared/api";

export type {
  DeckCard,
  DeckEmptyReason as EmptyReason,
  DeckResponse,
  SwipeDecisionValue as Decision,
  SwipeResponse,
} from "@gymbro/shared";

export function fetchDeck(limit: number): Promise<DeckResponse> {
  return apiRequest(`/deck?limit=${limit}`);
}

export function postSwipe(
  targetUserId: SwipeRequest["targetUserId"],
  decision: SwipeRequest["decision"],
): Promise<SwipeResponse> {
  const body: SwipeRequest = { targetUserId, decision };
  return apiRequest("/swipes", { method: "POST", body });
}
