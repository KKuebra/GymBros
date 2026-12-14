import type { ReactNode } from "react";
import { StyleSheet, Text } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import Animated from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { color, fontSize, fontWeight, radius, space } from "@/shared/theme";
import type { Decision } from "../api/swipe.api";
import { useSwipeGesture } from "../hooks/useSwipeGesture";

type SwipeableCardProps = {
  readonly children: ReactNode;
  readonly onDecide: (decision: Decision) => void;
};

/** Drag right to like, left to skip. The decision buttons stay as the alternative. */
export function SwipeableCard({ children, onDecide }: SwipeableCardProps) {
  const { t } = useTranslation();
  const { pan, cardStyle, likeStyle, skipStyle } = useSwipeGesture(onDecide);

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={cardStyle}>
        {children}
        <Animated.View style={[styles.stamp, styles.likeStamp, likeStyle]}>
          <Text style={styles.stampText}>{t("swipe.likedStamp")}</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.skipStamp, skipStyle]}>
          <Text style={styles.stampText}>{t("swipe.skippedStamp")}</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

// Stamps are text on a solid panel, never directly on the photo (styleguide §4).
const styles = StyleSheet.create({
  stamp: {
    position: "absolute",
    top: space[4],
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.s,
    backgroundColor: color.surface.raised,
  },
  likeStamp: { left: space[4] },
  skipStamp: { right: space[4] },
  stampText: {
    color: color.accent.default,
    fontSize: fontSize.title3,
    fontWeight: fontWeight.heavy,
  },
});
