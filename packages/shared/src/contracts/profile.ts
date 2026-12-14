import type { Photo } from "./common.js";

export const DISPLAY_NAME_MAX_LENGTH = 30;
export const PHOTO_MAX_BYTES = 8 * 1024 * 1024;

export interface Profile {
  readonly displayName: string;
  readonly photo: Photo | null;
}

export interface ProfileResponse {
  readonly profile: Profile | null;
}

export interface UpdateDisplayNameRequest {
  readonly displayName: string;
}
