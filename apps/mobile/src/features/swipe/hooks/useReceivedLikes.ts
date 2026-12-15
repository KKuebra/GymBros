import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchReceivedLikes } from "../api/likes.api";
import { postSwipe } from "../api/swipe.api";
import type { Decision } from "../api/swipe.api";
import { useOpenMatch } from "./useOpenMatch";

export const RECEIVED_LIKES_KEY = ["likes-received"] as const;
const AFFECTED_KEYS = [
  RECEIVED_LIKES_KEY,
  ["likes"],
  ["deck"],
  ["chat-summary"],
] as const;

type DecideInput = { readonly userId: string; readonly decision: Decision };

export function useReceivedLikes() {
  return useQuery({
    queryKey: RECEIVED_LIKES_KEY,
    queryFn: fetchReceivedLikes,
  });
}

/** Liking back creates the match (and opens its dialog); skipping just removes the entry. */
export function useDecideReceivedLike() {
  const queryClient = useQueryClient();
  const openMatch = useOpenMatch();
  return useMutation({
    mutationFn: ({ userId, decision }: DecideInput) =>
      postSwipe(userId, decision),
    onSuccess: openMatch,
    onSettled: async () => {
      await Promise.all(
        AFFECTED_KEYS.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
}
