import type { DeckResponse } from "../api/swipe.api";

/** The app asks for new cards when this few are left (swipe design: "refills at <= 3"). */
export const REFILL_THRESHOLD = 3;
export const DECK_PAGE_SIZE = 10;

export function removeCard(deck: DeckResponse, userId: string): DeckResponse {
  return {
    ...deck,
    items: deck.items.filter((card) => card.userId !== userId),
  };
}

export function needsRefill(deck: DeckResponse): boolean {
  return deck.items.length <= REFILL_THRESHOLD;
}
