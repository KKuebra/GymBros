import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { GOAL_ICONS } from "@/features/training-goals";
import type { TrainingGoal } from "@/shared/api";
import { color, fontSize, fontWeight, space } from "@/shared/theme";

const ICON_SIZE = 18;

/** Goals on the photo: yellow Ionicon plus the goal word, wrapping. */
export function GoalRow({
  goals,
}: {
  readonly goals: readonly TrainingGoal[];
}) {
  const { t } = useTranslation();
  if (goals.length === 0) return null;
  return (
    <View style={styles.row}>
      {goals.map((goal) => (
        <View key={goal} style={styles.goal}>
          <Ionicons
            name={GOAL_ICONS[goal]}
            size={ICON_SIZE}
            color={color.accent.default}
          />
          <Text style={styles.word}>{t(`goals.label.${goal}`)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 14,
    rowGap: space[1],
  },
  goal: { flexDirection: "row", alignItems: "center", gap: 5 },
  word: {
    color: color.onPhoto.text,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.semibold,
  },
});
