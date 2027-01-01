import { Injectable } from "@nestjs/common";
import type { Transaction } from "../../database/transaction";
import { MatchService } from "../match-chat/match.service";
import { SwipeService } from "../swipe/swipe.service";

/** Everything two people share: their match with the chat and both swipe decisions. */
@Injectable()
export class PairContactService {
  constructor(
    private readonly matches: MatchService,
    private readonly swipes: SwipeService,
  ) {}

  /** Afterwards the two are new to each other; fine when there was no contact. */
  async erase(userA: string, userB: string, tx: Transaction): Promise<void> {
    await this.matches.endBetween(userA, userB, tx);
    await this.swipes.forgetDecisionsBetween(userA, userB, tx);
  }
}
