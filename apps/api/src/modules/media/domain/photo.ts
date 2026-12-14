import type { Photo } from "@gymbro/shared";

export type MediaVariant = "full" | "thumb";
export const MEDIA_VARIANTS: readonly MediaVariant[] = ["full", "thumb"];

/** API paths of a stored photo; never public URLs (fetched with the bearer token). */
export function toPhoto(mediaId: string): Photo {
  return {
    mediaId,
    thumbPath: `/v1/media/${mediaId}?variant=thumb`,
    fullPath: `/v1/media/${mediaId}?variant=full`,
  };
}
