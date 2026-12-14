import { Injectable } from "@nestjs/common";
import type { DeckCard, DeckResponse } from "@gymbro/shared";
import { VisibilityService } from "../visibility/visibility.service";
import { PublicCardService } from "../profile/public-card.service";
import { orderForDeck } from "./domain/deck-order";
import { OnboardingIncompleteError } from "./onboarding-incomplete.error";
import { SwipeRepository } from "./swipe.repository";

@Injectable()
export class DeckService {
  constructor(
    private readonly visibility: VisibilityService,
    private readonly cards: PublicCardService,
    private readonly repository: SwipeRepository,
  ) {}

  /** The next undecided people in a stable order, or the reason there are none. */
  async getDeck(viewerId: string, limit: number): Promise<DeckResponse> {
    if (!(await this.visibility.isComplete(viewerId)))
      throw new OnboardingIncompleteError();
    const visible = await this.visibility.listVisibleUserIds(viewerId);
    const decided = new Set(
      await this.repository.listDecidedTargetIds(viewerId),
    );
    const undecided = visible.filter((id) => !decided.has(id));
    if (undecided.length === 0) {
      return {
        items: [],
        emptyReason: visible.length === 0 ? "NO_ONE_IN_SCOPE" : "ALL_DECIDED",
      };
    }
    const nextIds = orderForDeck(viewerId, undecided).slice(0, limit);
    const cards = await this.cards.getPublicCards(nextIds);
    const items = nextIds.flatMap((id) => {
      const card = cards.get(id);
      return card ? [toDeckCard(card)] : [];
    });
    return { items, emptyReason: null };
  }
}

function toDeckCard(card: {
  userId: string;
  displayName: string;
  gymName: string;
  ratings: DeckCard["ratings"];
  photo: DeckCard["photo"];
}): DeckCard {
  return {
    userId: card.userId,
    displayName: card.displayName,
    gymName: card.gymName,
    ratings: card.ratings,
    photo: card.photo,
  };
}
