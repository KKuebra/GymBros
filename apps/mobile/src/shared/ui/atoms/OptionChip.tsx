import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text } from "react-native";
import { color, fontSize, fontWeight, radius } from "@/shared/theme";
import type { IconName } from "./RoundButton";

type OptionChipProps = {
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
  /** radio for single choice, checkbox for multiple choice. */
  readonly role: "radio" | "checkbox";
  /** Optional leading icon (e.g. a goal icon). */
  readonly icon?: IconName;
};

/** Option of the filter sheet: outlined pill; selected = yellow fill plus a check (§12.3). */
export function OptionChip({
  label,
  selected,
  onPress,
  role,
  icon,
}: OptionChipProps) {
  const tint = selected ? color.text.onAccent : color.text.primary;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={
        role === "radio" ? { selected } : { checked: selected }
      }
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      {selected && <Ionicons name="checkmark" size={16} color={tint} />}
      {icon !== undefined && <Ionicons name={icon} size={16} color={tint} />}
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: color.border.control,
  },
  selected: {
    borderColor: color.accent.default,
    backgroundColor: color.accent.default,
  },
  pressed: { transform: [{ scale: 0.98 }] },
  label: { fontSize: fontSize.caption, fontWeight: fontWeight.semibold },
});
