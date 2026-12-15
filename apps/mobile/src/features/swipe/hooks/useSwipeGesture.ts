import { useEffect, useMemo, useRef } from "react";
import { Animated, PanResponder } from "react-native";
import type { Decision } from "../api/swipe.api";
import {
  DECIDE_DISTANCE,
  decisionForDrag,
  isHorizontalDrag,
} from "../model/swipe-gesture";

const OFF_SCREEN = 500;
const EXIT_MS = 200;
const ROTATION_DEG = 12;

function flyOut(x: Animated.Value, decision: Decision, onDone: () => void) {
  Animated.timing(x, {
    toValue: decision === "like" ? OFF_SCREEN : -OFF_SCREEN,
    duration: EXIT_MS,
    useNativeDriver: true,
  }).start(({ finished }) => {
    if (finished) onDone();
  });
}

function springBack(x: Animated.Value) {
  Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
}

function createPanHandlers(
  x: Animated.Value,
  decide: (decision: Decision) => void,
) {
  return PanResponder.create({
    onMoveShouldSetPanResponder: (_event, { dx, dy }) =>
      isHorizontalDrag(dx, dy),
    // Once the card is dragged, a scroll view must not take the touch back.
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_event, { dx }) => x.setValue(dx),
    onPanResponderRelease: (_event, { dx }) => {
      const decision = decisionForDrag(dx);
      if (decision === undefined) springBack(x);
      else flyOut(x, decision, () => decide(decision));
    },
    onPanResponderTerminate: () => springBack(x),
  }).panHandlers;
}

function animatedStyles(x: Animated.Value) {
  const rotation = x.interpolate({
    inputRange: [-OFF_SCREEN, OFF_SCREEN],
    outputRange: [`-${ROTATION_DEG}deg`, `${ROTATION_DEG}deg`],
  });
  const fade = (inputRange: number[], outputRange: number[]) => ({
    opacity: x.interpolate({ inputRange, outputRange, extrapolate: "clamp" }),
  });
  return {
    cardStyle: { transform: [{ translateX: x }, { rotate: rotation }] },
    likeStyle: fade([0, DECIDE_DISTANCE], [0, 1]),
    skipStyle: fade([-DECIDE_DISTANCE, 0], [1, 0]),
  };
}

/**
 * Horizontal drag: right = like, left = skip; short drags spring back.
 * Built on React Native's own PanResponder, which needs no native gesture or
 * worklet setup and so behaves the same in Expo Go and in a build.
 */
export function useSwipeGesture(onDecide: (decision: Decision) => void) {
  const x = useRef(new Animated.Value(0)).current;
  const latestOnDecide = useRef(onDecide);
  useEffect(() => {
    latestOnDecide.current = onDecide;
  }, [onDecide]);

  const panHandlers = useMemo(
    () => createPanHandlers(x, (decision) => latestOnDecide.current(decision)),
    [x],
  );
  return { panHandlers, ...animatedStyles(x) };
}
