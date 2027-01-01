import type {
  PutTrainingGoalsRequest,
  TrainingGoal,
  TrainingGoalsResponse,
} from "@gymbro/shared";
import { apiRequest } from "@/shared/api";

export type { TrainingGoalsResponse } from "@gymbro/shared";

export function fetchTrainingGoals(): Promise<TrainingGoalsResponse> {
  return apiRequest("/me/training-goals");
}

export function putTrainingGoals(
  goals: readonly TrainingGoal[],
): Promise<TrainingGoalsResponse> {
  const body: PutTrainingGoalsRequest = { goals };
  return apiRequest("/me/training-goals", { method: "PUT", body });
}
