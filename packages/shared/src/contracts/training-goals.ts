/** Training goals a user can pick on the profile (team default list, fixed display order). */
export const TRAINING_GOALS = [
  "muscle_gain",
  "strength",
  "weight_loss",
  "endurance",
  "mobility",
  "competition_prep",
  "general_fitness",
] as const;
export type TrainingGoal = (typeof TRAINING_GOALS)[number];

export interface TrainingGoalsResponse {
  readonly goals: readonly TrainingGoal[];
}

/** 0-7 goals, each at most once; replaces the whole set. */
export interface PutTrainingGoalsRequest {
  readonly goals: readonly TrainingGoal[];
}
