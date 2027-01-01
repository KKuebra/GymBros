import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { color, fontSize, fontWeight, radius, space } from "@/shared/theme";

const PLACEHOLDER_COUNT = 2;

/**
 * Shown while the feed is locked. The blurred look is made of empty boxes: the
 * API sends nothing of the others before you posted, so there is nothing to blur.
 */
export function LockedGate() {
  const { t } = useTranslation();
  return (
    <View style={styles.gate}>
      {Array.from({ length: PLACEHOLDER_COUNT }, (_, index) => (
        <View key={index} style={styles.placeholder} />
      ))}
      <View style={styles.message} accessibilityLiveRegion="polite">
        <Text style={styles.title}>{t("community.locked.title")}</Text>
        <Text style={styles.text}>{t("community.locked.text")}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gate: { gap: space[4] },
  placeholder: {
    aspectRatio: 4 / 5,
    borderRadius: radius.l,
    backgroundColor: color.surface.raised,
    opacity: 0.4,
  },
  message: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: space[2],
    padding: space[5],
  },
  title: {
    color: color.text.primary,
    fontSize: fontSize.title2,
    fontWeight: fontWeight.heavy,
    textAlign: "center",
  },
  text: {
    color: color.text.primary,
    fontSize: fontSize.body,
    textAlign: "center",
  },
});
