import { Injectable } from "@nestjs/common";
import type { DeckResponse } from "@gymbro/shared";
import { orderForDeck } from "./domain/deck-order";
import { DeckCardService } from "./deck-card.service";
import { DeckFilterService } from "./deck-filter.service";
import { DeckScopeService } from "./deck-scope.service";

@Injectable()
export class DeckService {
  constructor(
    private readonly scope: DeckScopeService,
    private readonly filters: DeckFilterService,
    private readonly deckCards: DeckCardService,
  ) {}

  /** The next undecided people that pass the saved filter, in a stable order, or the reason there are none. */
  async getDeck(viewerId: string, limit: number): Promise<DeckResponse> {
    const { visibleCount, undecidedIds } = await this.scope.getScope(viewerId);
    const candidates = await this.filters.filterCandidates(
      viewerId,
      undecidedIds,
    );
    if (candidates.length === 0) {
      return {
        items: [],
        emptyReason: emptyReasonFor(visibleCount, undecidedIds.length),
      };
    }
    const nextIds = orderForDeck(viewerId, candidates).slice(0, limit);
    return {
      items: await this.deckCards.getDeckCards(nextIds),
      emptyReason: null,
    };
  }
}

/** If someone is undecided but nobody is left, the filter removed everyone. */
function emptyReasonFor(
  visibleCount: number,
  undecidedCount: number,
): NonNullable<DeckResponse["emptyReason"]> {
  if (visibleCount === 0) return "NO_ONE_IN_SCOPE";
  return undecidedCount === 0 ? "ALL_DECIDED" : "NO_ONE_FITS_FILTER";
}
