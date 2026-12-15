import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Animated, Easing, Modal, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { color, fontSize, fontWeight, radius, space } from "@/shared/theme";
import { Button } from "@/shared/ui";
import type { IconName } from "@/shared/ui";
import { useSwipeTutorial } from "../hooks/useSwipeTutorial";

/** One-time overlay on the first deck visit; dismissing it is remembered on the device. */
export function SwipeTutorial() {
  const { t } = useTranslation();
  const { visible, dismiss } = useSwipeTutorial();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={dismiss}
    >
      <View style={[styles.overlay, { paddingTop: insets.top }]}>
        <View style={styles.halves}>
          <Half side="nope" />
          <Half side="like" />
        </View>
        <SwayingHand />
        <View
          style={[styles.foot, { paddingBottom: insets.bottom + space[4] }]}
        >
          <View style={styles.hint}>
            <Ionicons
              name="information-circle-outline"
              size={20}
              color={color.text.primary}
            />
            <Text style={styles.hintText}>{t("swipe.tutorial.tapHint")}</Text>
          </View>
          <Button
            label={t("swipe.tutorial.dismiss")}
            onPress={dismiss}
            style={styles.dismiss}
          />
        </View>
      </View>
    </Modal>
  );
}

type HalfLook = {
  readonly icon: IconName;
  readonly circle: string;
  readonly fill: string;
  readonly titleColor: string;
};

const HALVES: Record<"nope" | "like", HalfLook> = {
  nope: {
    icon: "close",
    circle: color.onPhoto.text,
    fill: color.tutorial.nope,
    titleColor: color.text.primary,
  },
  like: {
    icon: "checkmark",
    circle: color.accent.default,
    fill: color.tutorial.like,
    titleColor: color.accent.default,
  },
};

function Half({ side }: { readonly side: "nope" | "like" }) {
  const { t } = useTranslation();
  const look = HALVES[side];
  return (
    <View style={[styles.half, { backgroundColor: look.fill }]}>
      <View style={[styles.circle, { backgroundColor: look.circle }]}>
        <Ionicons name={look.icon} size={32} color={color.text.onAccent} />
      </View>
      <Text style={[styles.title, { color: look.titleColor }]}>
        {t(`swipe.tutorial.${side}Title`)}
      </Text>
      <Text style={styles.text}>{t(`swipe.tutorial.${side}Text`)}</Text>
    </View>
  );
}

const SWAY_MS = 1200;

/** Hand that sways left and right (decorative). */
function SwayingHand() {
  const sway = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const step = (toValue: number) =>
      Animated.timing(sway, {
        toValue,
        duration: SWAY_MS,
        easing: Easing.bezier(0.42, 0, 0.58, 1), // ease-in-out
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([step(1), step(-1)]));
    loop.start();
    return () => loop.stop();
  }, [sway]);
  const rotate = sway.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-14deg", "14deg"],
  });
  return (
    <Animated.Text
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.hand, { transform: [{ rotate }] }]}
    >
      👆
    </Animated.Text>
  );
}

const CIRCLE = 64;

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: color.overlay.tutorial },
  halves: { flex: 1, flexDirection: "row" },
  half: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space[3],
    padding: space[4],
  },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: fontSize.tutorial,
    fontWeight: fontWeight.black,
    fontStyle: "italic",
    textAlign: "center",
  },
  text: {
    color: color.text.primary,
    fontSize: fontSize.gymLine,
    textAlign: "center",
  },
  hand: {
    position: "absolute",
    alignSelf: "center",
    top: "62%",
    fontSize: 52,
  },
  foot: { gap: space[3], paddingHorizontal: space[4] },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    gap: space[2],
    paddingVertical: space[2],
    paddingHorizontal: space[4],
    borderRadius: radius.pill,
    backgroundColor: color.overlay.hint,
  },
  hintText: { color: color.text.primary, fontSize: fontSize.gymLine },
  dismiss: { borderRadius: radius.pill },
});
