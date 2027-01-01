import type { Photo, SportLevel } from "./common.js";
import type { SportId, TrainingLevel } from "./level-catalogue.js";
import type { ProfileDetails } from "./profile.js";
import type { TrainingGoal } from "./training-goals.js";

export type SwipeDecisionValue = "like" | "skip";
export type DeckEmptyReason =
  "NO_ONE_IN_SCOPE" | "ALL_DECIDED" | "NO_ONE_FITS_FILTER";

export interface DeckCard extends ProfileDetails {
  readonly userId: string;
  readonly displayName: string;
  /** Gym name, or "Wellpass" for a Wellpass user. */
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
 * Saved deck filter. Empty parts restrict nothing: no `sportIds` = any sport,
 * no `goals` = any goals. A candidate matches when they assessed ANY selected
 * sport (an open level included). `disciplineIds` narrows single sports: for a
 * selected sport with no chosen discipline the whole sport counts, otherwise
 * only the chosen disciplines of it. Every discipline must belong to a selected
 * sport. The optional level range needs at least one sport, is set or `null` as
 * a pair, `levelFrom` <= `levelTo`, and matches when at least one of the
 * candidate's matching assessments is in range (an open level never is).
 * Both lists are unique and returned in catalogue order.
 */
export interface DeckFilter {
  /** Empty = all sports. */
  readonly sportIds: readonly SportId[];
  /** Empty = all disciplines of every selected sport. */
  readonly disciplineIds: readonly string[];
  readonly levelFrom: TrainingLevel | null;
  readonly levelTo: TrainingLevel | null;
  readonly goals: readonly TrainingGoal[];
}

export interface DeckFilterResponse {
  /** `null` = no filter saved. */
  readonly filter: DeckFilter | null;
}

/**
 * A person the viewer liked ("Von mir geliked"). Carries the whole card, so
 * the app can show sports, goals and texts in the liked grid and profile.
 */
export interface LikedPerson extends DeckCard {
  /** `true` while an active match with this person exists. */
  readonly matched: boolean;
  readonly matchId: string | null;
  readonly likedAt: string;
}

export interface LikesResponse {
  readonly items: readonly LikedPerson[];
}

/**
 * Someone who liked the viewer while the viewer has not decided on them yet
 * ("Mich geliked"). Liking back creates the match, skipping removes the entry;
 * both go through `POST /v1/swipes`.
 */
export interface ReceivedLike extends DeckCard {
  readonly likedAt: string;
}

export interface ReceivedLikesResponse {
  readonly items: readonly ReceivedLike[];
}
