import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { SwipeResponse } from "../api/swipe.api";

/** Opens the "it's a match" dialog when a swipe answered with a new match. */
export function useOpenMatch(): (result: SwipeResponse) => Promise<void> {
  const queryClient = useQueryClient();
  const router = useRouter();
  return async (result) => {
    if (result.match === null) return;
    await queryClient.invalidateQueries({ queryKey: ["matches"] });
    router.push({
      pathname: "/match-found",
      params: { matchId: result.match.matchId },
    });
  };
}
