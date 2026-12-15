import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { TRAINING_GOALS } from "@/shared/api";
import type { TrainingGoal } from "@/shared/api";
import { CheckboxField } from "@/shared/ui";

type GoalPickerProps = {
  readonly selected: readonly TrainingGoal[];
  readonly onToggle: (goal: TrainingGoal) => void;
};

/** Multi-select list of the training goals. */
export function GoalPicker({ selected, onToggle }: GoalPickerProps) {
  const { t } = useTranslation();
  return (
    <View>
      {TRAINING_GOALS.map((goal) => (
        <CheckboxField
          key={goal}
          label={t(`goals.label.${goal}`)}
          checked={selected.includes(goal)}
          onChange={() => onToggle(goal)}
        />
      ))}
    </View>
  );
}
