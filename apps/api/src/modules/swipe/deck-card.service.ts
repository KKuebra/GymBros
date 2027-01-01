import { Injectable } from "@nestjs/common";
import type { DeckCard } from "@gymbro/shared";
import { PublicCardService } from "../profile/public-card.service";
import { TrainingGoalsService } from "../training-goals/training-goals.service";

/** Builds the deck cards: public card plus training goals. */
@Injectable()
export class DeckCardService {
  constructor(
    private readonly cards: PublicCardService,
    private readonly trainingGoals: TrainingGoalsService,
  ) {}

  /** Cards in the order of `userIds`; people without a profile are left out. */
  async getDeckCards(userIds: readonly string[]): Promise<DeckCard[]> {
    const [cards, goals] = await Promise.all([
      this.cards.getPublicCards(userIds),
      this.trainingGoals.getGoalsFor(userIds),
    ]);
    return userIds.flatMap((id) => {
      const card = cards.get(id);
      if (!card) return [];
      return [
        {
          userId: card.userId,
          displayName: card.displayName,
          gymName: card.gymName,
          ratings: card.ratings,
          goals: goals.get(id) ?? [],
          photo: card.photo,
          strengthText: card.strengthText,
          seekingFocus: card.seekingFocus,
          seekingText: card.seekingText,
        },
      ];
    });
  }
}
