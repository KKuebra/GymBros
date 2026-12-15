import type { Photo, SportLevel } from "./common.js";
import type { SportId, TrainingLevel } from "./level-catalogue.js";
import type { TrainingGoal } from "./training-goals.js";

export type SwipeDecisionValue = "like" | "skip";
export type DeckEmptyReason =
  "NO_ONE_IN_SCOPE" | "ALL_DECIDED" | "NO_ONE_FITS_FILTER";

export interface DeckCard {
  readonly userId: string;
  readonly displayName: string;
  readonly gymName: string;
  readonly ratings: readonly SportLevel[];
  readonly goals: readonly TrainingGoal[];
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

/**
 * Saved deck filter. Empty parts restrict nothing: no `sportId` = any sport,
 * no `goals` = any goals. A sport alone matches everyone assessed in it (an
 * open level included). The optional level range needs a sport, is set or
 * `null` as a pair, `levelFrom` <= `levelTo`, and never matches an open level.
 */
export interface DeckFilter {
  readonly sportId: SportId | null;
  readonly levelFrom: TrainingLevel | null;
  readonly levelTo: TrainingLevel | null;
  readonly goals: readonly TrainingGoal[];
}

export interface DeckFilterResponse {
  /** `null` = no filter saved. */
  readonly filter: DeckFilter | null;
}

/** A person the viewer liked ("Von mir geliked"). */
export interface LikedPerson {
  readonly userId: string;
  readonly displayName: string;
  /** Gym name, or "Wellpass" for a Wellpass user. */
  readonly gymName: string;
  readonly photo: Photo | null;
  /** `true` while an active match with this person exists. */
  readonly matched: boolean;
  readonly matchId: string | null;
  readonly likedAt: string;
}

export interface LikesResponse {
  readonly items: readonly LikedPerson[];
}
