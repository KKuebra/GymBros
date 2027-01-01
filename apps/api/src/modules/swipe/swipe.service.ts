import { Injectable } from "@nestjs/common";
import type {
  MatchCreated,
  SwipeDecisionValue,
  SwipeResponse,
} from "@gymbro/shared";
import {
  ConflictError,
  NotFoundError,
} from "../../common/problem/domain-error";
import type { Transaction } from "../../database/transaction";
import { MatchService } from "../match-chat/match.service";
import { VisibilityService } from "../visibility/visibility.service";
import { OnboardingIncompleteError } from "./onboarding-incomplete.error";
import { SwipeRepository } from "./swipe.repository";

export interface SwipeResult {
  readonly response: SwipeResponse;
  /** `false` for an identical replay of an earlier decision. */
  readonly created: boolean;
}

interface SwipePair {
  readonly viewerId: string;
  readonly targetId: string;
}

@Injectable()
export class SwipeService {
  constructor(
    private readonly repository: SwipeRepository,
    private readonly visibility: VisibilityService,
    private readonly matches: MatchService,
  ) {}

  /**
   * Records like/skip once per pair. An identical replay is answered again, a
   * different decision is a conflict. A like on someone who already liked the
   * viewer creates the match.
   */
  async decide(
    viewerId: string,
    targetId: string,
    decision: SwipeDecisionValue,
  ): Promise<SwipeResult> {
    const pair = { viewerId, targetId };
    const earlier = await this.repository.findDecision(viewerId, targetId);
    if (earlier) return this.replay(pair, decision, earlier);

    if (!(await this.visibility.isComplete(viewerId)))
      throw new OnboardingIncompleteError();
    // Unknown, self, out of scope and incomplete targets all look the same.
    if (!(await this.visibility.canSeeProfile(viewerId, targetId)))
      throw new NotFoundError();

    const stored = await this.repository.insertDecision(
      viewerId,
      targetId,
      decision,
    );
    if (!stored) {
      return this.replay(pair, decision, await this.requireDecision(pair));
    }
    return {
      response: { decision, match: await this.matchIfMutual(pair, decision) },
      created: true,
    };
  }

  /** Deletes the decisions in both directions, so the two are new to each other. */
  forgetDecisionsBetween(
    userA: string,
    userB: string,
    tx?: Transaction,
  ): Promise<void> {
    return this.repository.deleteDecisionsBetween(userA, userB, tx);
  }

  private async replay(
    pair: SwipePair,
    decision: SwipeDecisionValue,
    earlier: string,
  ): Promise<SwipeResult> {
    if (earlier !== decision) {
      throw new ConflictError(
        "ALREADY_DECIDED",
        "You already decided on this person.",
      );
    }
    const match =
      decision === "like"
        ? await this.matches.findMatchBetween(pair.viewerId, pair.targetId)
        : undefined;
    return { response: { decision, match: match ?? null }, created: false };
  }

  private async requireDecision(pair: SwipePair): Promise<string> {
    const decision = await this.repository.findDecision(
      pair.viewerId,
      pair.targetId,
    );
    if (!decision)
      throw new Error("Decision vanished after a unique violation.");
    return decision;
  }

  private async matchIfMutual(
    pair: SwipePair,
    decision: SwipeDecisionValue,
  ): Promise<MatchCreated | null> {
    if (decision !== "like") return null;
    const reverse = await this.repository.findDecision(
      pair.targetId,
      pair.viewerId,
    );
    if (reverse !== "like") return null;
    return this.matches.createMatch(pair.viewerId, pair.targetId);
  }
}
