import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { levelKey, sportDisplay } from "@/features/level-form";
import type { SportLevel } from "@/shared/api";
import { color, fontSize, fontWeight, radius, space } from "@/shared/theme";
import { LevelBars } from "@/shared/ui";

/** Glass pill on the photo: category dot, emoji, short sport name, level bars and short level word. */
export function SportBadge({ rating }: { readonly rating: SportLevel }) {
  const { t } = useTranslation();
  const sport = sportDisplay(rating.sportId, rating.disciplineId);
  const level = t(levelKey(rating.level, "short"));
  return (
    <View
      accessible
      accessibilityLabel={`${sport.shortName}: ${level}`}
      style={styles.badge}
    >
      <View
        style={[styles.dot, { backgroundColor: color.cat[sport.category] }]}
      />
      <Text style={styles.emoji}>{sport.emoji}</Text>
      <Text style={styles.name}>{sport.shortName}</Text>
      <LevelBars level={rating.level} />
      <Text style={styles.level}>{level}</Text>
    </View>
  );
}

const DOT = 8;

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    minHeight: 34,
    paddingLeft: space[2],
    paddingRight: space[3],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.onPhoto.glassBorder,
    backgroundColor: color.onPhoto.glass,
  },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
  emoji: { fontSize: 18 },
  name: {
    color: color.onPhoto.text,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.bold,
  },
  level: {
    color: color.onPhoto.textSoft,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.medium,
  },
});
