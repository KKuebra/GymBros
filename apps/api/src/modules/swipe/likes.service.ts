import { Injectable } from "@nestjs/common";
import type { LikedPerson, LikesResponse } from "@gymbro/shared";
import { NotFoundError } from "../../common/problem/domain-error";
import { MatchService } from "../match-chat/match.service";
import { LikedPeopleService } from "./liked-people.service";
import type { LikedPersonParts } from "./liked-people.service";
import { SwipeRepository } from "./swipe.repository";

/** "Von mir geliked": the viewer's likes and withdrawing them. */
@Injectable()
export class LikesService {
  constructor(
    private readonly repository: SwipeRepository,
    private readonly likedPeople: LikedPeopleService,
    private readonly matches: MatchService,
  ) {}

  async list(viewerId: string): Promise<LikesResponse> {
    const [people, matchIds] = await Promise.all([
      this.likedPeople.listVisible(viewerId),
      this.matches.findMatchIdsByPartner(viewerId),
    ]);
    return {
      items: people.map((parts) =>
        toLikedPerson(parts, matchIds.get(parts.like.targetId) ?? null),
      ),
    };
  }

  /**
   * Withdraws the viewer's like. An active match ends with it. When the match
   * existed or the other person liked the viewer too, the like becomes a skip,
   * so the pair never shows up in a deck again (D31). Otherwise the like is
   * deleted and the person may appear in the deck again.
   */
  async withdraw(viewerId: string, targetId: string): Promise<void> {
    const decision = await this.repository.findDecision(viewerId, targetId);
    if (decision !== "like") throw new NotFoundError();
    const matchIds = await this.matches.findMatchIdsByPartner(viewerId);
    await this.matches.endBetween(viewerId, targetId);
    const likedBack =
      (await this.repository.findDecision(targetId, viewerId)) === "like";
    if (matchIds.has(targetId) || likedBack) {
      await this.repository.turnLikeIntoSkip(viewerId, targetId);
    } else {
      await this.repository.deleteLike(viewerId, targetId);
    }
  }
}

function toLikedPerson(
  { like, card }: LikedPersonParts,
  matchId: string | null,
): LikedPerson {
  return {
    userId: like.targetId,
    displayName: card.displayName,
    gymName: card.gymName,
    photo: card.photo,
    matched: matchId !== null,
    matchId,
    likedAt: like.createdAt.toISOString(),
  };
}
