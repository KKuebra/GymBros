import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "@/shared/ui";
import { fetchLikes, withdrawLike } from "../api/likes.api";

export const LIKES_KEY = ["likes"] as const;
const AFFECTED_KEYS = [
  LIKES_KEY,
  ["deck"],
  ["matches"],
  ["chat-summary"],
] as const;

export function useLikes() {
  return useQuery({ queryKey: LIKES_KEY, queryFn: fetchLikes });
}

/** Withdrawing a like can end a match and bring the person back into the deck. */
export function useWithdrawLike() {
  const { t } = useTranslation();
  const { show } = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: withdrawLike,
    onSuccess: () => show(t("likes.withdrawDone"), { aboveTabBar: true }),
    onSettled: async () => {
      await Promise.all(
        AFFECTED_KEYS.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
}
