import { Injectable } from "@nestjs/common";
import type { FeedPost, FeedResponse } from "@gymbro/shared";
import { PublicCardService } from "../profile/public-card.service";
import type { PublicCard } from "../profile/public-card.service";
import { toPostPhoto } from "./domain/post-photo";
import { PostAccess } from "./post-access";
import { TrainingPostsRepository } from "./training-posts.repository";
import type { PostRow } from "./training-posts.repository";

function toFeedPost(
  row: PostRow,
  card: PublicCard,
  viewerId: string,
): FeedPost {
  return {
    id: row.id,
    isOwn: row.authorId === viewerId,
    author: {
      userId: row.authorId,
      displayName: card.displayName,
      photo: card.photo,
      gymName: card.gymName,
    },
    caption: row.caption,
    createdAt: row.createdAt.toISOString(),
    photo: toPostPhoto(row.id),
  };
}

/** Today's community feed. */
@Injectable()
export class FeedService {
  constructor(
    private readonly repository: TrainingPostsRepository,
    private readonly access: PostAccess,
    private readonly cards: PublicCardService,
  ) {}

  /** Locked (403) until the viewer posted today; nothing of the others leaves before. */
  async getFeed(viewerId: string, limit: number): Promise<FeedResponse> {
    await this.access.requireComplete(viewerId);
    const { day, timeZone } = await this.access.communityDayOf(viewerId);
    await this.access.requirePostedOn(viewerId, day);
    const authorIds = await this.access.visibleAuthorIds(viewerId);
    const rows = await this.repository.listForDay(day, authorIds, limit);
    const cards = await this.cards.getPublicCards(
      rows.map((row) => row.authorId),
    );
    const items = rows.flatMap((row) => {
      const card = cards.get(row.authorId);
      return card ? [toFeedPost(row, card, viewerId)] : [];
    });
    return { day, timeZone, items };
  }
}
