import type { Photo } from "./common.js";

export const POST_CAPTION_MAX_LENGTH = 140;

/** Stable code of the 403 that locks the feed until the viewer posted today. */
export const POST_REQUIRED_CODE = "POST_REQUIRED_TO_SEE_FEED";

/** API paths of a post image; fetched with the bearer token, never public. */
export interface PostPhoto {
  readonly thumbPath: string;
  readonly fullPath: string;
}

/** A training post of the signed-in user (any day). */
export interface OwnTrainingPost {
  readonly id: string;
  /** Calendar day in the author's time zone at posting time, `YYYY-MM-DD`. */
  readonly day: string;
  readonly caption: string | null;
  readonly createdAt: string;
  readonly photo: PostPhoto;
}

export interface TrainingPostAuthor {
  readonly userId: string;
  readonly displayName: string;
  /** Profile photo; `null` renders initials. */
  readonly photo: Photo | null;
  /** Gym name, or "Wellpass" for a Wellpass user. */
  readonly gymName: string;
}

/** One entry of today's feed. */
export interface FeedPost {
  readonly id: string;
  readonly isOwn: boolean;
  readonly author: TrainingPostAuthor;
  readonly caption: string | null;
  readonly createdAt: string;
  readonly photo: PostPhoto;
}

export interface FeedResponse {
  /** The viewer's today in `timeZone`, `YYYY-MM-DD`. */
  readonly day: string;
  /** IANA time zone of the viewer, e.g. "Asia/Bangkok". */
  readonly timeZone: string;
  readonly items: readonly FeedPost[];
}

export interface OwnPostsResponse {
  /** The user's current IANA time zone; older posts may have been made in another one. */
  readonly timeZone: string;
  readonly items: readonly OwnTrainingPost[];
}
