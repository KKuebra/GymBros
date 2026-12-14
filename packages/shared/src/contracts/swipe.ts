import type { LevelRating, Photo } from "./common.js";

export type SwipeDecisionValue = "like" | "skip";
export type DeckEmptyReason = "NO_ONE_IN_SCOPE" | "ALL_DECIDED";

export interface DeckCard {
  readonly userId: string;
  readonly displayName: string;
  readonly gymName: string;
  readonly ratings: readonly LevelRating[];
  readonly photo: Photo | null;
}

export interface DeckResponse {
  readonly items: readonly DeckCard[];
  readonly emptyReason: DeckEmptyReason | null;
}

export interface SwipeRequest {
  readonly targetUserId: string;
  readonly decision: SwipeDecisionValue;
}

export interface MatchCreated {
  readonly matchId: string;
  readonly partner: {
    readonly displayName: string;
    readonly photo: Photo | null;
  };
}

export interface SwipeResponse {
  readonly decision: SwipeDecisionValue;
  readonly match: MatchCreated | null;
}
