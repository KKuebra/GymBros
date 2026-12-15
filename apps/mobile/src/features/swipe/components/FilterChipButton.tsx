import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text } from "react-native";
import { GOAL_ICONS } from "@/features/training-goals";
import { color, fontSize, fontWeight, radius } from "@/shared/theme";
import type { ChipLead, FilterChip } from "../model/filter-summary";

type FilterChipButtonProps = {
  readonly chip: FilterChip;
  readonly disabled: boolean;
  readonly onPress: () => void;
};

/** Active filter as a yellow chip; tapping it removes that part, or opens the filter sheet for the "+N" chip. */
export function FilterChipButton({
  chip,
  disabled,
  onPress,
}: FilterChipButtonProps) {
  const { t } = useTranslation();
  const removes = chip.action === "remove";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        removes
          ? t("swipe.filter.removeChip", { label: chip.label })
          : t("swipe.filter.moreChip", { label: chip.label })
      }
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
    >
      <Lead lead={chip.lead} />
      <Text style={styles.label}>{chip.label}</Text>
      {removes && (
        <Ionicons name="close" size={16} color={color.text.onAccent} />
      )}
    </Pressable>
  );
}

function Lead({ lead }: { readonly lead: ChipLead }) {
  switch (lead.kind) {
    case "emoji":
      return <Text style={styles.emoji}>{lead.emoji}</Text>;
    case "goal":
      return (
        <Ionicons
          name={GOAL_ICONS[lead.goal]}
          size={16}
          color={color.text.onAccent}
        />
      );
    case "none":
      return null;
  }
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 34,
    paddingLeft: 12,
    paddingRight: 10,
    borderRadius: radius.pill,
    backgroundColor: color.accent.default,
  },
  pressed: {
    backgroundColor: color.accent.pressed,
    transform: [{ scale: 0.98 }],
  },
  emoji: { fontSize: fontSize.caption },
  label: {
    color: color.text.onAccent,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.semibold,
  },
});
