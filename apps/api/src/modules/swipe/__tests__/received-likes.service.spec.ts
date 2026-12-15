import type { DeckCard } from "@gymbro/shared";
import type { VisibilityService } from "../../visibility/visibility.service";
import type { DeckCardService } from "../deck-card.service";
import { ReceivedLikesService } from "../received-likes.service";
import type { SwipeRepository } from "../swipe.repository";

const VIEWER = "viewer";

const like = (swiperId: string, minute: number) => ({
  swiperId,
  createdAt: new Date(Date.UTC(2026, 11, 15, 10, minute)),
});

const card = (userId: string): DeckCard => ({
  userId,
  displayName: `Name ${userId}`,
  photo: null,
  gymName: "Studio Nord",
  ratings: [{ sportId: "hyrox", disciplineId: null, level: 2 }],
  goals: ["endurance"],
  strengthText: null,
  seekingFocus: [],
  seekingText: null,
});

interface Setup {
  received: ReturnType<typeof like>[];
  visible: string[];
  decided?: string[];
}

function setup({ received, visible, decided = [] }: Setup) {
  const repository = {
    listLikesReceived: jest.fn().mockResolvedValue(received),
    listDecidedTargetIds: jest.fn().mockResolvedValue(decided),
  };
  const visibility = {
    listVisibleUserIds: jest.fn().mockResolvedValue(visible),
  };
  const cards = {
    getDeckCards: jest.fn((ids: string[]) => Promise.resolve(ids.map(card))),
  };
  return new ReceivedLikesService(
    repository as unknown as SwipeRepository,
    visibility as unknown as VisibilityService,
    cards as unknown as DeckCardService,
  );
}

describe("ReceivedLikesService.list", () => {
  it("lists visible people who liked the viewer, keeping the repository order", async () => {
    const service = setup({
      received: [like("a", 5), like("b", 1)],
      visible: ["a", "b"],
    });

    const { items } = await service.list(VIEWER);

    expect(items.map((item) => item.userId)).toEqual(["a", "b"]);
    expect(items[0]).toMatchObject({
      displayName: "Name a",
      gymName: "Studio Nord",
      likedAt: "2026-12-15T10:05:00.000Z",
    });
  });

  it("carries the whole card, so the app can show sports and goals", async () => {
    const service = setup({ received: [like("a", 5)], visible: ["a"] });

    const { items } = await service.list(VIEWER);

    expect(items[0]).toMatchObject({
      ratings: [{ sportId: "hyrox", disciplineId: null, level: 2 }],
      goals: ["endurance"],
      seekingFocus: [],
    });
  });

  it("leaves out people the viewer already decided on", async () => {
    const service = setup({
      received: [like("a", 5), like("b", 1)],
      visible: ["a", "b"],
      decided: ["a"],
    });

    const { items } = await service.list(VIEWER);

    expect(items.map((item) => item.userId)).toEqual(["b"]);
  });

  it("leaves out people outside the viewer's visibility scope", async () => {
    const service = setup({
      received: [like("a", 5), like("far-away", 1)],
      visible: ["a"],
    });

    const { items } = await service.list(VIEWER);

    expect(items.map((item) => item.userId)).toEqual(["a"]);
  });

  it("is empty when nobody is visible, e.g. an incomplete viewer", async () => {
    const service = setup({ received: [like("a", 5)], visible: [] });

    expect((await service.list(VIEWER)).items).toEqual([]);
  });
});
