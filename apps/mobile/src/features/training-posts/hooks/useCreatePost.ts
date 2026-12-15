import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { PickedPhoto } from "@/features/profile";
import { createPost } from "../api/training-posts.api";
import { FEED_KEY } from "./useFeed";
import { OWN_POSTS_KEY } from "./useOwnPosts";

type NewPost = { readonly photo: PickedPhoto; readonly caption: string };

/** Posting unlocks today's feed, so the feed is fetched again. */
export function useCreatePost(onPosted: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ photo, caption }: NewPost) => createPost(photo, caption),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: OWN_POSTS_KEY });
      await queryClient.invalidateQueries({ queryKey: FEED_KEY });
      onPosted();
    },
  });
}
