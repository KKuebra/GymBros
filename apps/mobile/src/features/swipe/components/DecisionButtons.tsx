import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { color, space } from "@/shared/theme";

const BUTTON_SIZE = 72;
const ICON_SIZE = 36;

type DecisionButtonsProps = {
  readonly name: string;
  readonly disabled: boolean;
  readonly onLike: () => void;
  readonly onSkip: () => void;
};

type RoundButtonProps = {
  readonly icon: "close" | "checkmark";
  readonly label: string;
  readonly filled: boolean;
  readonly disabled: boolean;
  readonly onPress: () => void;
};

function RoundButton({
  icon,
  label,
  filled,
  disabled,
  onPress,
}: RoundButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        filled ? styles.filled : styles.outlined,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons
        name={icon}
        size={ICON_SIZE}
        color={filled ? color.text.onAccent : color.text.primary}
      />
    </Pressable>
  );
}

/** Round icon buttons: no (x) and yes (check). The text lives only in the accessibility label. */
export function DecisionButtons({
  name,
  disabled,
  onLike,
  onSkip,
}: DecisionButtonsProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <RoundButton
        icon="close"
        label={t("swipe.skip", { name })}
        filled={false}
        disabled={disabled}
        onPress={onSkip}
      />
      <RoundButton
        icon="checkmark"
        label={t("swipe.like", { name })}
        filled
        disabled={disabled}
        onPress={onLike}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "center", gap: space[5] },
  round: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  filled: { backgroundColor: color.accent.default },
  outlined: { borderWidth: 2, borderColor: color.border.strong },
  pressed: { transform: [{ scale: 0.96 }] },
  disabled: { opacity: 0.5 },
});
