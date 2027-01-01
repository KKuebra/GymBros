import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { color, fontSize, fontWeight, size, space } from "@/shared/theme";

export type IconName = keyof typeof Ionicons.glyphMap;

/** like = yellow fill; nope = dark fill with white ring; onPhoto / onPhotoDark sit on a photo. */
export type RoundButtonVariant = "like" | "nope" | "onPhoto" | "onPhotoDark";
export type RoundButtonSize = keyof typeof size.btn.round;

type RoundButtonProps = {
  readonly icon: IconName;
  /** Accessible name; without `caption` the button shows only the icon (styleguide §12.3). */
  readonly label: string;
  readonly onPress: () => void;
  readonly variant: RoundButtonVariant;
  readonly size?: RoundButtonSize;
  readonly disabled?: boolean;
  /** Visible text below the circle; circle and caption are one pressable (§12.5). */
  readonly caption?: string;
};

const ICON_SIZE: Record<RoundButtonSize, number> = { l: 32, m: 24, s: 22 };

const ICON_COLOR: Record<RoundButtonVariant, string> = {
  like: color.text.onAccent,
  nope: color.text.primary,
  onPhoto: color.onPhoto.text,
  onPhotoDark: color.onPhoto.text,
};

const CAPTION_WIDTH = 140;

/** Round icon button of variant A (✕, ✓, ⓘ, close), optionally with a caption. */
export function RoundButton(props: RoundButtonProps) {
  return props.caption === undefined ? (
    <IconOnlyRoundButton {...props} />
  ) : (
    <CaptionedRoundButton {...props} caption={props.caption} />
  );
}

function IconOnlyRoundButton({
  icon,
  label,
  onPress,
  variant,
  size: buttonSize = "l",
  disabled = false,
}: RoundButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={buttonSize === "l" ? 0 : 4}
      onPress={onPress}
      style={({ pressed }) => [
        circleStyles(buttonSize, variant, pressed),
        disabled && styles.disabled,
      ]}
    >
      <RoundIcon icon={icon} variant={variant} buttonSize={buttonSize} />
    </Pressable>
  );
}

function CaptionedRoundButton({
  icon,
  label,
  onPress,
  variant,
  size: buttonSize = "l",
  disabled = false,
  caption,
}: RoundButtonProps & { readonly caption: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.captioned, disabled && styles.disabled]}
    >
      {({ pressed }) => (
        <>
          <View style={circleStyles(buttonSize, variant, pressed)}>
            <RoundIcon icon={icon} variant={variant} buttonSize={buttonSize} />
          </View>
          <Text style={styles.caption}>{caption}</Text>
        </>
      )}
    </Pressable>
  );
}

type RoundIconProps = {
  readonly icon: IconName;
  readonly variant: RoundButtonVariant;
  readonly buttonSize: RoundButtonSize;
};

function RoundIcon({ icon, variant, buttonSize }: RoundIconProps) {
  return (
    <Ionicons
      name={icon}
      size={ICON_SIZE[buttonSize]}
      color={ICON_COLOR[variant]}
    />
  );
}

function circleStyles(
  buttonSize: RoundButtonSize,
  variant: RoundButtonVariant,
  pressed: boolean,
) {
  const diameter = size.btn.round[buttonSize];
  return [
    styles.round,
    { width: diameter, height: diameter, borderRadius: diameter / 2 },
    styles[variant],
    pressed && styles.pressed,
  ];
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
  captioned: { width: CAPTION_WIDTH, alignItems: "center", gap: space[2] },
  caption: {
    color: color.text.primary,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.semibold,
    textAlign: "center",
  },
});
