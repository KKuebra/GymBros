import { Injectable } from "@nestjs/common";
import type { ReceivedLike, ReceivedLikesResponse } from "@gymbro/shared";
import { PublicCardService } from "../profile/public-card.service";
import type { PublicCard } from "../profile/public-card.service";
import { VisibilityService } from "../visibility/visibility.service";
import { SwipeRepository } from "./swipe.repository";
import type { ReceivedLikeRow } from "./swipe.repository";

/** "Mich geliked": people who liked the viewer and are still undecided by the viewer. */
@Injectable()
export class ReceivedLikesService {
  constructor(
    private readonly repository: SwipeRepository,
    private readonly visibility: VisibilityService,
    private readonly cards: PublicCardService,
  ) {}

  /**
   * Newest like first. Only people the viewer may see (D39, which also needs a
   * finished onboarding on both sides) and has not liked or skipped yet. A
   * decision, a match or an ended pair (D31) always leaves a decision of the
   * viewer behind, so those people drop out here.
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
    const cards = await this.cards.getPublicCards(
      open.map((like) => like.swiperId),
    );
    return {
      items: open.flatMap((like) => {
        const card = cards.get(like.swiperId);
        return card ? [toReceivedLike(like, card)] : [];
      }),
    };
  }
}

function toReceivedLike(like: ReceivedLikeRow, card: PublicCard): ReceivedLike {
  return {
    userId: like.swiperId,
    displayName: card.displayName,
    gymName: card.gymName,
    photo: card.photo,
    likedAt: like.createdAt.toISOString(),
  };
}
