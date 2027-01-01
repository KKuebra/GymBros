import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  color,
  fontSize,
  fontWeight,
  radius,
  size,
  space,
} from "@/shared/theme";

type ToastProps = {
  readonly text: string;
  /** Moves the toast above the tab bar; for screens inside the tabs. */
  readonly aboveTabBar?: boolean;
};

const ICON_SIZE = 20;

/** Short confirmation at the bottom of the screen (styleguide §12.5); not pressable. */
export function Toast({ text, aboveTabBar = false }: ToastProps) {
  const insets = useSafeAreaInsets();
  const tabBar = aboveTabBar ? size.tabBar.height : 0;
  return (
    <View
      style={[styles.anchor, { bottom: insets.bottom + tabBar + space[4] }]}
    >
      <View
        accessible
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={styles.toast}
      >
        <Ionicons
          name="checkmark-circle"
          size={ICON_SIZE}
          color={color.status.success}
        />
        <Text style={styles.text}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: "absolute",
    left: space[4],
    right: space[4],
    alignItems: "center",
    pointerEvents: "none",
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    minHeight: size.touch.min,
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    borderRadius: radius.m,
    borderWidth: 1.5,
    borderColor: color.border.strong,
    backgroundColor: color.surface.raised,
  },
  text: {
    flexShrink: 1,
    color: color.text.primary,
    fontSize: fontSize.body,
    fontWeight: fontWeight.semibold,
  },
});
