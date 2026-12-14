import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { fetchDeck, postSwipe } from "../api/swipe.api";
import type { DeckCard, DeckResponse, Decision } from "../api/swipe.api";
import { DECK_PAGE_SIZE, needsRefill, removeCard } from "../model/deck";

const DECK_KEY = ["deck"] as const;
const MATCHES_KEY = ["matches"] as const;

type SwipeInput = { readonly card: DeckCard; readonly decision: Decision };

export function useDeck() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const deck = useQuery({
    queryKey: DECK_KEY,
    queryFn: () => fetchDeck(DECK_PAGE_SIZE),
  });

  const decide = useMutation({
    mutationFn: ({ card, decision }: SwipeInput) =>
      postSwipe(card.userId, decision),
    // The card leaves the deck at once; a failed swipe reloads it from the server.
    onMutate: ({ card }) => {
      queryClient.setQueryData<DeckResponse>(DECK_KEY, (current) =>
        current === undefined ? current : removeCard(current, card.userId),
      );
    },
    onSuccess: async (result) => {
      if (result.match === null) return;
      await queryClient.invalidateQueries({ queryKey: MATCHES_KEY });
      router.push({
        pathname: "/match-found",
        params: { matchId: result.match.matchId },
      });
    },
    onSettled: async (_result, error) => {
      const current = queryClient.getQueryData<DeckResponse>(DECK_KEY);
      if (error !== null || current === undefined || needsRefill(current)) {
        await queryClient.invalidateQueries({ queryKey: DECK_KEY });
      }
    },
  });

  return { deck, decide };
}
