import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";
import { color, size } from "@/shared/theme";

export type IconName = keyof typeof Ionicons.glyphMap;

/** like = yellow fill; nope = dark fill with white ring; onPhoto / onPhotoDark sit on a photo. */
export type RoundButtonVariant = "like" | "nope" | "onPhoto" | "onPhotoDark";
export type RoundButtonSize = keyof typeof size.btn.round;

type RoundButtonProps = {
  readonly icon: IconName;
  /** Accessible name; the button itself shows only the icon (styleguide §12.3). */
  readonly label: string;
  readonly onPress: () => void;
  readonly variant: RoundButtonVariant;
  readonly size?: RoundButtonSize;
  readonly disabled?: boolean;
};

const ICON_SIZE: Record<RoundButtonSize, number> = { l: 32, m: 24, s: 22 };

const ICON_COLOR: Record<RoundButtonVariant, string> = {
  like: color.text.onAccent,
  nope: color.text.primary,
  onPhoto: color.onPhoto.text,
  onPhotoDark: color.onPhoto.text,
};

/** Round icon-only button of variant A (✕, ✓, ⓘ, close). */
export function RoundButton({
  icon,
  label,
  onPress,
  variant,
  size: buttonSize = "l",
  disabled = false,
}: RoundButtonProps) {
  const diameter = size.btn.round[buttonSize];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={buttonSize === "l" ? 0 : 4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        { width: diameter, height: diameter, borderRadius: diameter / 2 },
        styles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons
        name={icon}
        size={ICON_SIZE[buttonSize]}
        color={ICON_COLOR[variant]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  round: { alignItems: "center", justifyContent: "center" },
  like: { backgroundColor: color.accent.default },
  nope: {
    backgroundColor: color.surface.default,
    borderWidth: 2.5,
    borderColor: color.border.strong,
  },
  onPhoto: {
    backgroundColor: color.onPhoto.button,
    borderWidth: 1.5,
    borderColor: color.onPhoto.text,
  },
  onPhotoDark: { backgroundColor: color.onPhoto.buttonDark },
  pressed: { transform: [{ scale: 0.92 }] },
  disabled: { opacity: 0.5 },
});
