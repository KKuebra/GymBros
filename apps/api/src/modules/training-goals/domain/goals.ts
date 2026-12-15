import { TRAINING_GOALS } from "@gymbro/shared";
import type { TrainingGoal } from "@gymbro/shared";

/** Narrows a stored text value (CHECK-constrained in the database) to a goal. */
export function toTrainingGoal(value: string): TrainingGoal | undefined {
  return TRAINING_GOALS.find((goal) => goal === value);
}

/** Orders goals by the fixed order of the list. */
export function sortByGoalOrder(
  goals: readonly TrainingGoal[],
): TrainingGoal[] {
  return [...goals].sort(
    (a, b) => TRAINING_GOALS.indexOf(a) - TRAINING_GOALS.indexOf(b),
  );
}
