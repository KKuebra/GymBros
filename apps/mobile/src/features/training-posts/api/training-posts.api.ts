import type {
  FeedResponse,
  OwnPostsResponse,
  OwnTrainingPost,
} from "@gymbro/shared";
import { appendPhoto } from "@/features/profile";
import type { PickedPhoto } from "@/features/profile";
import { apiRequest } from "@/shared/api";

export type {
  FeedPost,
  FeedResponse,
  OwnPostsResponse,
  OwnTrainingPost,
  PostPhoto,
} from "@gymbro/shared";
export { POST_CAPTION_MAX_LENGTH } from "@gymbro/shared";

/** Locked (403 POST_REQUIRED_TO_SEE_FEED) until you posted today. */
export function fetchFeed(): Promise<FeedResponse> {
  return apiRequest("/training-posts/feed");
}

export function fetchOwnPosts(): Promise<OwnPostsResponse> {
  return apiRequest("/me/training-posts");
}

export function deletePost(postId: string): Promise<void> {
  return apiRequest(`/training-posts/${postId}`, { method: "DELETE" });
}

/** The photo goes up as a Blob part, see `appendPhoto` for why. */
export async function createPost(
  photo: PickedPhoto,
  caption: string,
): Promise<OwnTrainingPost> {
  const form = new FormData();
  await appendPhoto(form, photo);
  const text = caption.trim();
  if (text !== "") form.append("caption", text);
  return apiRequest("/training-posts", { method: "POST", body: form });
}
