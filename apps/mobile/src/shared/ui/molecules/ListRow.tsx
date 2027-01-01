import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text } from "react-native";
import { color, fontSize, fontWeight, radius, size, space } from "@/shared/theme";

/** danger = destructive entry (e.g. "Konto löschen"), styleguide §12.5. */
export type ListRowVariant = "default" | "danger";

type ListRowProps = {
  readonly label: string;
  readonly onPress: () => void;
  /** Optional current value, right-aligned before the chevron. */
  readonly value?: string;
  /** Opens outside the app (browser, mail): shows a marker instead of the chevron. */
  readonly external?: boolean;
  readonly variant?: ListRowVariant;
};

const ICON_SIZE = 20;

/** Pressable list entry of settings-like lists; grows with long labels. */
export function ListRow({
  label,
  onPress,
  value,
  external = false,
  variant = "default",
}: ListRowProps) {
  const danger = variant === "danger";
  const tint = danger ? color.status.error : color.text.primary;
  return (
    <Pressable
      accessibilityRole={external ? "link" : "button"}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        danger && styles.danger,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
      {value !== undefined && <Text style={styles.value}>{value}</Text>}
      <Ionicons
        name={external ? "open-outline" : "chevron-forward"}
        size={ICON_SIZE}
        color={danger ? color.status.error : color.text.secondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
    minHeight: size.touch.min,
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    backgroundColor: color.surface.default,
  },
  danger: {
    borderRadius: radius.m,
    borderWidth: 1.5,
    borderColor: color.status.error,
  },
  pressed: { backgroundColor: color.surface.raised },
  label: {
    flex: 1,
    fontSize: fontSize.body,
    fontWeight: fontWeight.semibold,
  },
  value: {
    flexShrink: 1,
    color: color.text.secondary,
    fontSize: fontSize.body,
    textAlign: "right",
  },
});
