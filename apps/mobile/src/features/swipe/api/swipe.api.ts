import { apiRequest } from "@/shared/api";
import type { Photo, Rating } from "@/shared/api";

export type DeckCard = {
  readonly userId: string;
  readonly displayName: string;
  readonly gymName: string;
  readonly ratings: readonly Rating[];
  readonly photo: Photo | null;
};

export type EmptyReason =
  "NO_ONE_IN_SCOPE" | "ALL_DECIDED" | "NO_ONE_FITS_FILTER";

export type DeckResponse = {
  readonly items: readonly DeckCard[];
  readonly emptyReason: EmptyReason | null;
};

export type Decision = "like" | "skip";

export type SwipeResponse = {
  readonly decision: Decision;
  readonly match: { readonly matchId: string } | null;
};

export function fetchDeck(limit: number): Promise<DeckResponse> {
  return apiRequest(`/deck?limit=${limit}`);
}

export function postSwipe(
  targetUserId: string,
  decision: Decision,
): Promise<SwipeResponse> {
  return apiRequest("/swipes", {
    method: "POST",
    body: { targetUserId, decision },
  });
}
