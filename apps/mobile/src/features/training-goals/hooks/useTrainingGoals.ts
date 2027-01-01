import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { TrainingGoal } from "@/shared/api";
import {
  fetchTrainingGoals,
  putTrainingGoals,
} from "../api/training-goals.api";
import { toggleGoal } from "../model/goals";

export const TRAINING_GOALS_KEY = ["training-goals"] as const;
const DECK_KEY = ["deck"] as const;

export function useTrainingGoals() {
  return useQuery({
    queryKey: TRAINING_GOALS_KEY,
    queryFn: fetchTrainingGoals,
  });
}

/** Pick goals and save them as a whole; the form starts with the stored goals. */
export function useTrainingGoalsForm(onSaved: () => void) {
  const queryClient = useQueryClient();
  const stored = useTrainingGoals();
  const [selected, setSelected] = useState<readonly TrainingGoal[]>([]);

  const storedGoals = stored.data?.goals;
  useEffect(() => {
    if (storedGoals !== undefined) setSelected(storedGoals);
  }, [storedGoals]);

  const save = useMutation({
    mutationFn: () => putTrainingGoals(selected),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: TRAINING_GOALS_KEY });
      await queryClient.invalidateQueries({ queryKey: DECK_KEY });
      onSaved();
    },
  });

  const toggle = (goal: TrainingGoal) =>
    setSelected((current) => toggleGoal(current, goal));

  return { stored, selected, toggle, save };
}
