import { TRAINING_GOALS } from "@/shared/api";
import type { TrainingGoal } from "@/shared/api";

/** Adds or removes one goal; the result keeps the fixed list order. */
export function toggleGoal(
  selected: readonly TrainingGoal[],
  goal: TrainingGoal,
): TrainingGoal[] {
  const next = selected.includes(goal)
    ? selected.filter((entry) => entry !== goal)
    : [...selected, goal];
  return TRAINING_GOALS.filter((entry) => next.includes(entry));
}
