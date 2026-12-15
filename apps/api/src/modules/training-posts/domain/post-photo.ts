import type { PostPhoto } from "@gymbro/shared";

/** API paths of a post image; served only by the training-posts module. */
export function toPostPhoto(postId: string): PostPhoto {
  const base = `/v1/training-posts/${postId}/image`;
  return {
    thumbPath: `${base}?variant=thumb`,
    fullPath: `${base}?variant=full`,
  };
}
