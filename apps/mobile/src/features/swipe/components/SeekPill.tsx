import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import type { SeekingFocus } from "@/shared/api";
import { color, fontSize, fontWeight, radius } from "@/shared/theme";
import { seekLine } from "../model/card-view";

/** Yellow "Sucht: HYROX · Laufen" pill; the first thing to read on a card. */
export function SeekPill({
  focus,
}: {
  readonly focus: readonly SeekingFocus[];
}) {
  const { t } = useTranslation();
  const line = seekLine(focus);
  if (line === undefined) return null;
  return (
    <View style={styles.pill}>
      <Ionicons name="locate-outline" size={18} color={color.text.onAccent} />
      <Text style={styles.text} numberOfLines={1}>
        {t("swipe.seeks", { focus: line })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    maxWidth: "100%",
    gap: 6,
    paddingVertical: 5,
    paddingLeft: 8,
    paddingRight: 12,
    borderRadius: radius.pill,
    backgroundColor: color.accent.default,
  },
  text: {
    flexShrink: 1,
    color: color.text.onAccent,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.heavy,
  },
});
