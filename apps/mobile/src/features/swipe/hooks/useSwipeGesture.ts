import { Gesture } from "react-native-gesture-handler";
import {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import type { Decision } from "../api/swipe.api";

const DECIDE_DISTANCE = 120;
const OFF_SCREEN = 500;
const EXIT_MS = 200;
const ROTATION_DEG = 12;
const ACTIVATION_OFFSET = 15;

/** Horizontal drag: right = like, left = skip; short drags spring back. */
export function useSwipeGesture(onDecide: (decision: Decision) => void) {
  const x = useSharedValue(0);

  const pan = Gesture.Pan()
    .activeOffsetX([-ACTIVATION_OFFSET, ACTIVATION_OFFSET])
    .onUpdate((event) => {
      x.value = event.translationX;
    })
    .onEnd((event) => {
      if (Math.abs(event.translationX) < DECIDE_DISTANCE) {
        x.value = withSpring(0);
        return;
      }
      const decision: Decision = event.translationX > 0 ? "like" : "skip";
      const target = decision === "like" ? OFF_SCREEN : -OFF_SCREEN;
      x.value = withTiming(target, { duration: EXIT_MS }, (finished) => {
        if (finished) scheduleOnRN(onDecide, decision);
      });
    });

  const cardStyle = useAnimatedStyle(() => {
    const rotation = interpolate(
      x.value,
      [-OFF_SCREEN, OFF_SCREEN],
      [-ROTATION_DEG, ROTATION_DEG],
    );
    return {
      transform: [{ translateX: x.value }, { rotate: `${rotation}deg` }],
    };
  });
  const likeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [0, DECIDE_DISTANCE], [0, 1], "clamp"),
  }));
  const skipStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [-DECIDE_DISTANCE, 0], [1, 0], "clamp"),
  }));

  return { pan, cardStyle, likeStyle, skipStyle };
}
