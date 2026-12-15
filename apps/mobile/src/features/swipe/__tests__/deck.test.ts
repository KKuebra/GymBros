import type { DeckCard, DeckResponse } from "../api/swipe.api";
import { needsRefill, removeCard } from "../model/deck";

const card = (userId: string): DeckCard => ({
  userId,
  displayName: "Lena",
  gymName: "Studio Nord",
  ratings: [],
  goals: [],
  photo: null,
  strengthText: null,
  seekingFocus: [],
  seekingText: null,
});

const deckOf = (count: number): DeckResponse => ({
  items: Array.from({ length: count }, (_, index) => card(`user-${index}`)),
  emptyReason: null,
});

describe("deck model", () => {
  it("removes only the decided card", () => {
    const result = removeCard(deckOf(3), "user-1");

    expect(result.items.map((c) => c.userId)).toEqual(["user-0", "user-2"]);
  });

  it("asks for a refill at three cards or fewer", () => {
    expect(needsRefill(deckOf(4))).toBe(false);
    expect(needsRefill(deckOf(3))).toBe(true);
    expect(needsRefill(deckOf(0))).toBe(true);
  });
});
