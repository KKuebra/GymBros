import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { GOAL_ICONS, toggleGoal } from "@/features/training-goals";
import { TRAINING_GOALS } from "@/shared/api";
import { color, fontSize, fontWeight, space } from "@/shared/theme";
import { BodyText, OptionChip } from "@/shared/ui";
import type { FilterForm } from "../model/filter-form";

type GoalFilterFieldsProps = {
  readonly form: FilterForm;
  readonly onChange: (next: FilterForm) => void;
};

/** Goals as multi-select chips with their icons. */
export function GoalFilterFields({ form, onChange }: GoalFilterFieldsProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.goals}>
      <Text style={styles.title}>{t("swipe.filter.goals")}</Text>
      <BodyText tone="secondary">{t("swipe.filter.goalsHint")}</BodyText>
      <View style={styles.chips}>
        {TRAINING_GOALS.map((goal) => (
          <OptionChip
            key={goal}
            label={t(`goals.label.${goal}`)}
            icon={GOAL_ICONS[goal]}
            role="checkbox"
            selected={form.goals.includes(goal)}
            onPress={() =>
              onChange({ ...form, goals: toggleGoal(form.goals, goal) })
            }
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  goals: { gap: space[2] },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
  title: {
    color: color.text.primary,
    fontSize: fontSize.title3,
    fontWeight: fontWeight.semibold,
  },
});
