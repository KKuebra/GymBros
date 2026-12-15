import { Injectable } from "@nestjs/common";
import { PublicCardService } from "../profile/public-card.service";
import type { PublicCard } from "../profile/public-card.service";
import { VisibilityService } from "../visibility/visibility.service";
import { SwipeRepository } from "./swipe.repository";
import type { LikeRow } from "./swipe.repository";

export interface LikedPersonParts {
  readonly like: LikeRow;
  readonly card: PublicCard;
}

/** The viewer's likes joined with the public card of each person still visible. */
@Injectable()
export class LikedPeopleService {
  constructor(
    private readonly repository: SwipeRepository,
    private readonly visibility: VisibilityService,
    private readonly cards: PublicCardService,
  ) {}

  /** Newest like first; people the viewer may no longer see are left out. */
  async listVisible(viewerId: string): Promise<LikedPersonParts[]> {
    const [likes, visible] = await Promise.all([
      this.repository.listLikes(viewerId),
      this.visibility.listVisibleUserIds(viewerId),
    ]);
    const visibleSet = new Set(visible);
    const shown = likes.filter((like) => visibleSet.has(like.targetId));
    const cards = await this.cards.getPublicCards(
      shown.map((like) => like.targetId),
    );
    return shown.flatMap((like) => {
      const card = cards.get(like.targetId);
      return card ? [{ like, card }] : [];
    });
  }
}
