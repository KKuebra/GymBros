import { deckOrderKey, orderForDeck } from "../domain/deck-order";

const CANDIDATES = ["a", "b", "c", "d", "e", "f"];

describe("deck order", () => {
  it("is stable for the same viewer", () => {
    expect(orderForDeck("viewer-1", CANDIDATES)).toEqual(
      orderForDeck("viewer-1", [...CANDIDATES].reverse()),
    );
  });

  it("differs between viewers", () => {
    expect(orderForDeck("viewer-1", CANDIDATES)).not.toEqual(
      orderForDeck("viewer-2", CANDIDATES),
    );
  });

  it("keeps every candidate exactly once", () => {
    expect([...orderForDeck("viewer-1", CANDIDATES)].sort()).toEqual(
      CANDIDATES,
    );
  });

  it("derives the key from viewer and candidate", () => {
    expect(deckOrderKey("v", "c")).toMatch(/^[0-9a-f]{64}$/);
    expect(deckOrderKey("v", "c")).not.toBe(deckOrderKey("c", "v"));
  });
});
