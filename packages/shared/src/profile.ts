// Profile contract: one photo and a display name.
// Source: docs/features/profile/design.md "API contract".

/** Minimum display name length in characters (profile design "API contract", backlog D23). */
export const DISPLAY_NAME_MIN_LENGTH = 1;

/** Maximum display name length in characters (profile design "API contract", backlog D23). */
export const DISPLAY_NAME_MAX_LENGTH = 30;

/** Maximum upload size of a photo, 8 MiB (profile design "API contract", spec GB-003 A2). */
export const PHOTO_MAX_BYTES = 8 * 1024 * 1024;

/** Longest edge of the stored full photo in pixels (profile design "API contract"). */
export const PHOTO_MAX_EDGE_PX = 1080;

/** Longest edge of the stored thumbnail in pixels (profile design "API contract"). */
export const PHOTO_THUMB_EDGE_PX = 320;

/** Paths of the stored photo variants (profile design "API contract"). */
export interface ProfilePhoto {
  mediaId: string;
  fullPath: string;
  thumbPath: string;
}

/** The member's profile (profile design "API contract"). */
export interface Profile {
  displayName: string;
  photo: ProfilePhoto;
}

/** Body of the `/v1/me/profile` endpoints; `null` before the profile exists (profile design "API contract"). */
export interface ProfileResponse {
  profile: Profile | null;
}

/** `PATCH /v1/me/profile` body (profile design "API contract"). */
export interface UpdateDisplayNameRequest {
  displayName: string;
}
