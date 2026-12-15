import type { Ionicons } from "@expo/vector-icons";
import type { TrainingGoal } from "@/shared/api";

type IconName = keyof typeof Ionicons.glyphMap;

/** Ionicons per goal (styleguide §12.2); always shown next to the goal word. */
export const GOAL_ICONS: Readonly<Record<TrainingGoal, IconName>> = {
  muscle_gain: "barbell-outline",
  strength: "flash-outline",
  weight_loss: "flame-outline",
  endurance: "pulse-outline",
  mobility: "infinite-outline",
  competition_prep: "trophy-outline",
  general_fitness: "sparkles-outline",
};
