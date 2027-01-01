import { Injectable } from "@nestjs/common";
import type {
  DeckCard,
  ReceivedLike,
  ReceivedLikesResponse,
} from "@gymbro/shared";
import { VisibilityService } from "../visibility/visibility.service";
import { DeckCardService } from "./deck-card.service";
import { SwipeRepository } from "./swipe.repository";
import type { ReceivedLikeRow } from "./swipe.repository";

/** "Mich geliked": people who liked the viewer and are still undecided by the viewer. */
@Injectable()
export class ReceivedLikesService {
  constructor(
    private readonly repository: SwipeRepository,
    private readonly visibility: VisibilityService,
    private readonly cards: DeckCardService,
  ) {}

  /**
   * Newest like first, each with the full card (sports, goals, texts). Only
   * people the viewer may see (D39, which also needs a finished onboarding on
   * both sides) and has not liked or skipped yet. A decision, a match or an
   * ended pair (D31) always leaves a decision of the viewer behind, so those
   * people drop out here.
   */
  async list(viewerId: string): Promise<ReceivedLikesResponse> {
    const [received, visible, decided] = await Promise.all([
      this.repository.listLikesReceived(viewerId),
      this.visibility.listVisibleUserIds(viewerId),
      this.repository.listDecidedTargetIds(viewerId),
    ]);
    const visibleSet = new Set(visible);
    const decidedSet = new Set(decided);
    const open = received.filter(
      (like) => visibleSet.has(like.swiperId) && !decidedSet.has(like.swiperId),
    );
    const cards = await this.cards.getDeckCards(
      open.map((like) => like.swiperId),
    );
    const byId = new Map(cards.map((card) => [card.userId, card]));
    return {
      items: open.flatMap((like) => {
        const card = byId.get(like.swiperId);
        return card ? [toReceivedLike(like, card)] : [];
      }),
    };
  }
}

function toReceivedLike(like: ReceivedLikeRow, card: DeckCard): ReceivedLike {
  return { ...card, likedAt: like.createdAt.toISOString() };
}
