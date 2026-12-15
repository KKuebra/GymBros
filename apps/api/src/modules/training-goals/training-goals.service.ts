import { Injectable } from "@nestjs/common";
import type {
  PutTrainingGoalsRequest,
  TrainingGoal,
  TrainingGoalsResponse,
} from "@gymbro/shared";
import { sortByGoalOrder, toTrainingGoal } from "./domain/goals";
import { TrainingGoalsRepository } from "./training-goals.repository";

@Injectable()
export class TrainingGoalsService {
  constructor(private readonly repository: TrainingGoalsRepository) {}

  async get(userId: string): Promise<TrainingGoalsResponse> {
    const goals = (await this.getGoalsFor([userId])).get(userId) ?? [];
    return { goals };
  }

  /** Replaces the user's whole set; idempotent. An empty set clears the goals. */
  async put(
    userId: string,
    request: PutTrainingGoalsRequest,
  ): Promise<TrainingGoalsResponse> {
    await this.repository.replaceAll(userId, request.goals);
    return { goals: sortByGoalOrder(request.goals) };
  }

  /** Goals per user in list order; users without goals are absent. */
  async getGoalsFor(
    userIds: readonly string[],
  ): Promise<Map<string, TrainingGoal[]>> {
    const rows = await this.repository.listByUserIds(userIds);
    const byUser = new Map<string, TrainingGoal[]>();
    for (const row of rows) {
      const goal = toTrainingGoal(row.goal);
      if (goal)
        byUser.set(row.userId, [...(byUser.get(row.userId) ?? []), goal]);
    }
    return new Map(
      [...byUser].map(([id, goals]) => [id, sortByGoalOrder(goals)]),
    );
  }
}
