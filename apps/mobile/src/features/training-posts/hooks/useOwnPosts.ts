import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deletePost, fetchOwnPosts } from "../api/training-posts.api";
import { FEED_KEY } from "./useFeed";

export const OWN_POSTS_KEY = ["training-posts", "own"] as const;

export function useOwnPosts() {
  return useQuery({ queryKey: OWN_POSTS_KEY, queryFn: fetchOwnPosts });
}

/** Deleting a post may lock the feed again (it was today's only post). */
export function useDeletePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deletePost,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: OWN_POSTS_KEY });
      await queryClient.invalidateQueries({ queryKey: FEED_KEY });
    },
  });
}
