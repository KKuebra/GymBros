import { Injectable } from "@nestjs/common";
import { VisibilityService } from "../visibility/visibility.service";
import { OnboardingIncompleteError } from "./onboarding-incomplete.error";
import { SwipeRepository } from "./swipe.repository";

export interface DeckScope {
  /** How many people the viewer may see at all. */
  readonly visibleCount: number;
  /** Visible people the viewer has not decided on yet. */
  readonly undecidedIds: readonly string[];
}

/** Who could be in the viewer's deck, before the saved filter. */
@Injectable()
export class DeckScopeService {
  constructor(
    private readonly visibility: VisibilityService,
    private readonly repository: SwipeRepository,
  ) {}

  async getScope(viewerId: string): Promise<DeckScope> {
    if (!(await this.visibility.isComplete(viewerId)))
      throw new OnboardingIncompleteError();
    const visible = await this.visibility.listVisibleUserIds(viewerId);
    const decided = new Set(
      await this.repository.listDecidedTargetIds(viewerId),
    );
    return {
      visibleCount: visible.length,
      undecidedIds: visible.filter((id) => !decided.has(id)),
    };
  }
}
