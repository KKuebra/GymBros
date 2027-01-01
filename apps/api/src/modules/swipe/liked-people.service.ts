import { Injectable } from "@nestjs/common";
import type { DeckCard } from "@gymbro/shared";
import { VisibilityService } from "../visibility/visibility.service";
import { DeckCardService } from "./deck-card.service";
import { SwipeRepository } from "./swipe.repository";
import type { LikeRow } from "./swipe.repository";

export interface LikedPersonParts {
  readonly like: LikeRow;
  readonly card: DeckCard;
}

/** The viewer's likes joined with the card of each person still visible. */
@Injectable()
export class LikedPeopleService {
  constructor(
    private readonly repository: SwipeRepository,
    private readonly visibility: VisibilityService,
    private readonly cards: DeckCardService,
  ) {}

  /** Newest like first; people the viewer may no longer see are left out. */
  async listVisible(viewerId: string): Promise<LikedPersonParts[]> {
    const [likes, visible] = await Promise.all([
      this.repository.listLikes(viewerId),
      this.visibility.listVisibleUserIds(viewerId),
    ]);
    const visibleSet = new Set(visible);
    const shown = likes.filter((like) => visibleSet.has(like.targetId));
    const cards = await this.cards.getDeckCards(
      shown.map((like) => like.targetId),
    );
    const byId = new Map(cards.map((card) => [card.userId, card]));
    return shown.flatMap((like) => {
      const card = byId.get(like.targetId);
      return card ? [{ like, card }] : [];
    });
  }
}
