import type { Photo } from "./common.js";
import type { SportId } from "./level-catalogue.js";

export const DISPLAY_NAME_MAX_LENGTH = 30;
/** Max length of "Darin bin ich stark" and of the free text of "Suche Partner für". */
export const PROFILE_TEXT_MAX_LENGTH = 80;
/** Max number of sports/disciplines in "Suche Partner für". */
export const SEEKING_FOCUS_MAX_COUNT = 10;
export const PHOTO_MAX_BYTES = 8 * 1024 * 1024;

/** One sport (and discipline) a person looks for a training partner in; `disciplineId: null` = all disciplines. */
export interface SeekingFocus {
  readonly sportId: SportId;
  readonly disciplineId: string | null;
}

/** Optional profile texts, shown on the deck card and in profiles. */
export interface ProfileDetails {
  /** "Darin bin ich stark", `null` = not set. */
  readonly strengthText: string | null;
  /** "Suche Partner für": chosen sports/disciplines ... */
  readonly seekingFocus: readonly SeekingFocus[];
  /** ... plus free text, `null` = not set. */
  readonly seekingText: string | null;
}

export interface Profile extends ProfileDetails {
  readonly displayName: string;
  readonly photo: Photo | null;
}

export interface ProfileResponse {
  readonly profile: Profile | null;
}

/** Partial update: absent = unchanged; `null` text = cleared; `seekingFocus` replaces the whole list. */
export interface UpdateProfileRequest {
  readonly displayName?: string;
  readonly strengthText?: string | null;
  readonly seekingFocus?: readonly SeekingFocus[];
  readonly seekingText?: string | null;
}
