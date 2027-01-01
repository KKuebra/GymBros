import { useQuery } from "@tanstack/react-query";
import {
  fetchChatSummary,
  fetchMatch,
  fetchMatches,
} from "../api/match-chat.api";

/** No realtime in the prototype API: lists refresh by polling (docs/shared/prototype/api.md). */
export const POLL_INTERVAL_MS = 3000;

export const MATCHES_KEY = ["matches"] as const;
export const CHAT_SUMMARY_KEY = ["chat-summary"] as const;

export function useMatches() {
  return useQuery({
    queryKey: MATCHES_KEY,
    queryFn: fetchMatches,
    refetchInterval: POLL_INTERVAL_MS,
  });
}

export function useChatSummary() {
  return useQuery({
    queryKey: CHAT_SUMMARY_KEY,
    queryFn: fetchChatSummary,
    refetchInterval: POLL_INTERVAL_MS,
  });
}

export function useMatch(matchId: string) {
  return useQuery({
    queryKey: ["match", matchId],
    queryFn: () => fetchMatch(matchId),
  });
}
