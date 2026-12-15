import { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, PanResponder } from "react-native";
import type { Decision } from "../api/swipe.api";
import {
  DECIDE_DISTANCE,
  decisionForDrag,
  isHorizontalDrag,
} from "../model/swipe-gesture";

// Motion of variant A (styleguide §12.3).
const FLY_X = 520;
const FLY_Y = 40;
const FLY_MS = 320;
const VERTICAL_FOLLOW = 0.3;
const DEG_PER_DP = 1 / 14;
const STAMP_FULL_AT = 90;
const HOT_SCALE = 1.12;
const ROTATE_RANGE = 140;

type Drag = { readonly x: Animated.Value; readonly y: Animated.Value };

function flyOut(drag: Drag, decision: Decision, onDone: () => void) {
  const direction = decision === "like" ? 1 : -1;
  const move = (value: Animated.Value, toValue: number) =>
    Animated.timing(value, {
      toValue,
      duration: FLY_MS,
      easing: Easing.bezier(0.42, 0, 1, 1), // ease-in
      useNativeDriver: true,
    });
  Animated.parallel([
    move(drag.x, direction * FLY_X),
    move(drag.y, FLY_Y),
  ]).start(({ finished }) => {
    if (finished) onDone();
  });
}

function springBack({ x, y }: Drag) {
  Animated.parallel([
    Animated.spring(x, { toValue: 0, useNativeDriver: true }),
    Animated.spring(y, { toValue: 0, useNativeDriver: true }),
  ]).start();
}

function createPanHandlers(drag: Drag, fling: (decision: Decision) => void) {
  return PanResponder.create({
    onMoveShouldSetPanResponder: (_event, { dx, dy }) =>
      isHorizontalDrag(dx, dy),
    // Once the card is dragged, nothing else may take the touch back.
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_event, { dx, dy }) => {
      drag.x.setValue(dx);
      drag.y.setValue(dy * VERTICAL_FOLLOW);
    },
    onPanResponderRelease: (_event, { dx }) => {
      const decision = decisionForDrag(dx);
      if (decision === undefined) springBack(drag);
      else fling(decision);
    },
    onPanResponderTerminate: () => springBack(drag),
  }).panHandlers;
}

function ramp(x: Animated.Value, inputRange: number[], outputRange: number[]) {
  return x.interpolate({ inputRange, outputRange, extrapolate: "clamp" });
}

function animatedStyles({ x, y }: Drag) {
  const rotate = x.interpolate({
    inputRange: [-ROTATE_RANGE, ROTATE_RANGE],
    outputRange: [
      `${-ROTATE_RANGE * DEG_PER_DP}deg`,
      `${ROTATE_RANGE * DEG_PER_DP}deg`,
    ],
  });
  return {
    cardStyle: {
      transform: [{ translateX: x }, { translateY: y }, { rotate }],
    },
    likeStampStyle: { opacity: ramp(x, [0, STAMP_FULL_AT], [0, 1]) },
    skipStampStyle: { opacity: ramp(x, [-STAMP_FULL_AT, 0], [1, 0]) },
    likeButtonStyle: {
      transform: [{ scale: ramp(x, [0, DECIDE_DISTANCE], [1, HOT_SCALE]) }],
    },
    skipButtonStyle: {
      transform: [{ scale: ramp(x, [-DECIDE_DISTANCE, 0], [HOT_SCALE, 1]) }],
    },
  };
}

/**
 * Drag right = like, left = skip; short drags spring back. `fling` lets the
 * buttons and the profile detail fly the card out the same way. Built on
 * React Native's PanResponder, which needs no native gesture or worklet setup
 * and so behaves the same in Expo Go and in a build.
 */
export function useSwipeGesture(onDecide: (decision: Decision) => void) {
  const drag = useRef<Drag>({
    x: new Animated.Value(0),
    y: new Animated.Value(0),
  }).current;
  const latestOnDecide = useRef(onDecide);
  useEffect(() => {
    latestOnDecide.current = onDecide;
  }, [onDecide]);

  return useMemo(() => {
    // One card decides once: a second tap during the fly-out is ignored.
    let flying = false;
    const fling = (decision: Decision) => {
      if (flying) return;
      flying = true;
      flyOut(drag, decision, () => latestOnDecide.current(decision));
    };
    return {
      fling,
      panHandlers: createPanHandlers(drag, fling),
      ...animatedStyles(drag),
    };
  }, [drag]);
}
