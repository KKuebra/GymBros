import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { GoalPicker, toggleGoal } from "@/features/training-goals";
import { color, fontSize, fontWeight, space } from "@/shared/theme";
import { BodyText } from "@/shared/ui";
import type { FilterForm } from "../model/filter-form";

type GoalFilterFieldsProps = {
  readonly form: FilterForm;
  readonly onChange: (next: FilterForm) => void;
};

export function GoalFilterFields({ form, onChange }: GoalFilterFieldsProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.goals}>
      <Text style={styles.title}>{t("swipe.filter.goals")}</Text>
      <BodyText tone="secondary">{t("swipe.filter.goalsHint")}</BodyText>
      <GoalPicker
        selected={form.goals}
        onToggle={(goal) =>
          onChange({ ...form, goals: toggleGoal(form.goals, goal) })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  goals: { gap: space[2] },
  title: {
    color: color.text.primary,
    fontSize: fontSize.title3,
    fontWeight: fontWeight.semibold,
  },
});
