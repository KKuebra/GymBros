import type { ReactNode } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import type { GestureResponderHandlers } from "react-native";
import { useTranslation } from "react-i18next";
import { color, fontSize, fontWeight } from "@/shared/theme";
import type { useSwipeGesture } from "../hooks/useSwipeGesture";

type SwipeableCardProps = {
  readonly children: ReactNode;
  readonly gesture: Pick<
    ReturnType<typeof useSwipeGesture>,
    "cardStyle" | "likeStampStyle" | "skipStampStyle"
  > & { readonly panHandlers: GestureResponderHandlers };
};

/** The top card follows the finger; stamps fade in toward the side it moves to. */
export function SwipeableCard({ children, gesture }: SwipeableCardProps) {
  const { t } = useTranslation();
  return (
    <Animated.View
      style={[styles.card, gesture.cardStyle]}
      {...gesture.panHandlers}
    >
      {children}
      <Stamp
        label={t("swipe.likedStamp")}
        side="like"
        style={gesture.likeStampStyle}
      />
      <Stamp
        label={t("swipe.skippedStamp")}
        side="skip"
        style={gesture.skipStampStyle}
      />
    </Animated.View>
  );
}

type StampProps = {
  readonly label: string;
  readonly side: "like" | "skip";
  readonly style: { readonly opacity: Animated.AnimatedInterpolation<number> };
};

// Black text on a fill with a black inner border, never yellow text on the photo (§12.3).
function Stamp({ label, side, style }: StampProps) {
  const fill = side === "like" ? styles.likeFill : styles.skipFill;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.stamp,
        side === "like" ? styles.like : styles.skip,
        fill,
        style,
      ]}
    >
      <View style={[styles.stampInner, fill]}>
        <Text style={styles.stampText}>{label}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1 },
  stamp: {
    position: "absolute",
    top: 34,
    // A long stamp text wraps instead of leaving the card.
    maxWidth: "75%",
    padding: 3,
    borderRadius: 13,
  },
  like: { left: 18, transform: [{ rotate: "-14deg" }] },
  skip: { right: 18, transform: [{ rotate: "14deg" }] },
  likeFill: { backgroundColor: color.accent.default },
  skipFill: { backgroundColor: color.onPhoto.text },
  stampInner: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: color.text.onAccent,
  },
  stampText: {
    color: color.text.onAccent,
    fontSize: fontSize.stamp,
    fontWeight: fontWeight.black,
    fontStyle: "italic",
    textAlign: "center",
    textTransform: "uppercase",
  },
});
