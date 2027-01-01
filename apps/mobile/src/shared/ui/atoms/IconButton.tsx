import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";
import { color, radius, size } from "@/shared/theme";
import type { IconName } from "./RoundButton";

/** plain = no fill (on a surface); glass = translucent fill (on a photo). */
export type IconButtonVariant = "plain" | "glass";

type IconButtonProps = {
  readonly icon: IconName;
  /** Accessible name; the button shows only the icon. */
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: IconButtonVariant;
  readonly disabled?: boolean;
};

const ICON_SIZE = 24;

const ICON_COLOR: Record<IconButtonVariant, string> = {
  plain: color.text.primary,
  glass: color.onPhoto.text,
};

/** Icon-only button with a touch target of at least 48 x 48 (e.g. ⋯ in a header). */
export function IconButton({
  icon,
  label,
  onPress,
  variant = "plain",
  disabled = false,
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons name={icon} size={ICON_SIZE} color={ICON_COLOR[variant]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minWidth: size.touch.min,
    minHeight: size.touch.min,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  plain: {},
  glass: { backgroundColor: color.onPhoto.button },
  pressed: { transform: [{ scale: 0.92 }] },
  disabled: { opacity: 0.5 },
});
