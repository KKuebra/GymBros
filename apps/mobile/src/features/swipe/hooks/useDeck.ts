import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "@/shared/ui";
import { fetchDeck, postSwipe } from "../api/swipe.api";
import type { DeckCard, DeckResponse, Decision } from "../api/swipe.api";
import { DECK_PAGE_SIZE, needsRefill, removeCard } from "../model/deck";
import { useOpenMatch } from "./useOpenMatch";
import { RECEIVED_LIKES_KEY } from "./useReceivedLikes";

const DECK_KEY = ["deck"] as const;

type SwipeInput = { readonly card: DeckCard; readonly decision: Decision };

export function useDeck() {
  const { t } = useTranslation();
  const { show } = useToast();
  const queryClient = useQueryClient();
  const openMatch = useOpenMatch();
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
    onSuccess: (result, { card, decision }) => {
      // A match opens its own screen, so only a request without one needs the toast.
      if (decision === "like" && result.match === null) {
        const text = t("swipe.sent", { name: card.displayName });
        show(text, { aboveTabBar: true });
      }
      return openMatch(result);
    },
    onSettled: async (_result, error) => {
      // A person who asked the viewer leaves the received requests once decided here.
      await queryClient.invalidateQueries({ queryKey: RECEIVED_LIKES_KEY });
      const current = queryClient.getQueryData<DeckResponse>(DECK_KEY);
      if (error !== null || current === undefined || needsRefill(current)) {
        await queryClient.invalidateQueries({ queryKey: DECK_KEY });
      }
    },
  });

  return { deck, decide };
}
