import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { color, fontSize, fontWeight, radius, space } from "@/shared/theme";
import type { IconName } from "./RoundButton";

/** neutral = outline; warning = needs attention; success = positive (accent fill), styleguide §12.5. */
export type StatusPillTone = "neutral" | "warning" | "success";

type StatusPillProps = {
  readonly label: string;
  readonly tone: StatusPillTone;
  /** Defaults to an icon per tone, so the state is never shown by colour alone. */
  readonly icon?: IconName;
};

type ToneStyle = {
  readonly border: string;
  readonly fill: string | undefined;
  readonly content: string;
  readonly icon: IconName;
};

const TONES: Record<StatusPillTone, ToneStyle> = {
  neutral: {
    border: color.border.control,
    fill: undefined,
    content: color.text.primary,
    icon: "time-outline",
  },
  warning: {
    border: color.status.warning,
    fill: undefined,
    content: color.status.warning,
    icon: "alert-circle-outline",
  },
  success: {
    border: color.accent.default,
    fill: color.accent.default,
    content: color.text.onAccent,
    icon: "checkmark-circle",
  },
};

const ICON_SIZE = 16;

/** Read-only status label with an icon ("Wartet auf Freigabe"); wraps on long text. */
export function StatusPill({ label, tone, icon }: StatusPillProps) {
  const toneStyle = TONES[tone];
  return (
    <View
      style={[
        styles.pill,
        { borderColor: toneStyle.border, backgroundColor: toneStyle.fill },
      ]}
    >
      <Ionicons
        name={icon ?? toneStyle.icon}
        size={ICON_SIZE}
        color={toneStyle.content}
      />
      <Text style={[styles.label, { color: toneStyle.content }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: space[1],
    minHeight: 28,
    paddingHorizontal: space[3],
    paddingVertical: space[1] / 2,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  label: {
    flexShrink: 1,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.bold,
  },
});
