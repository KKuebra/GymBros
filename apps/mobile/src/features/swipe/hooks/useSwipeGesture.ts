import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, PanResponder } from "react-native";
import type { Decision } from "../api/swipe.api";
import {
  DECIDE_DISTANCE,
  decisionForDrag,
  lockAxis,
} from "../model/swipe-gesture";
import type { DragAxis } from "../model/swipe-gesture";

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

type SwipeCallbacks = {
  readonly fling: (decision: Decision) => void;
  /** True while the card follows the finger; the card's scroll view stops meanwhile. */
  readonly setSwiping: (swiping: boolean) => void;
};

/**
 * The card sits around a vertical ScrollView. It claims a touch in the
 * capture phase as soon as the touch is locked to the horizontal axis, so it
 * wins before the scroll view or a button inside it; a touch locked to the
 * vertical axis is never claimed and stays a scroll.
 */
function createPanHandlers(drag: Drag, { fling, setSwiping }: SwipeCallbacks) {
  let axis: DragAxis | undefined;
  const stop = () => setSwiping(false);
  return PanResponder.create({
    // Never takes a fresh touch (taps reach the ⓘ); a new touch starts a new lock.
    onStartShouldSetPanResponderCapture: () => {
      axis = undefined;
      return false;
    },
    onMoveShouldSetPanResponderCapture: (_event, { dx, dy }) => {
      axis = lockAxis(axis, dx, dy);
      return axis === "horizontal";
    },
    // iOS scrolls natively even while JS owns the touch: stop the scroll view.
    onPanResponderGrant: () => setSwiping(true),
    // Once the card is dragged, the scroll view may not take the touch back.
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_event, { dx, dy }) => {
      drag.x.setValue(dx);
      drag.y.setValue(dy * VERTICAL_FOLLOW);
    },
    onPanResponderRelease: (_event, { dx }) => {
      stop();
      const decision = decisionForDrag(dx);
      if (decision === undefined) springBack(drag);
      else fling(decision);
    },
    onPanResponderTerminate: () => {
      stop();
      springBack(drag);
    },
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
 * buttons fly the card out the same way. `scrollEnabled` belongs on the card's
 * scroll view. Built on React Native's PanResponder, which needs no native
 * gesture or worklet setup and so behaves the same in Expo Go and in a build.
 */
export function useSwipeGesture(onDecide: (decision: Decision) => void) {
  const drag = useRef<Drag>({
    x: new Animated.Value(0),
    y: new Animated.Value(0),
  }).current;
  const [swiping, setSwiping] = useState(false);
  const latestOnDecide = useRef(onDecide);
  useEffect(() => {
    latestOnDecide.current = onDecide;
  }, [onDecide]);

  const gesture = useMemo(() => {
    // One card decides once: a second tap during the fly-out is ignored.
    let flying = false;
    const fling = (decision: Decision) => {
      if (flying) return;
      flying = true;
      flyOut(drag, decision, () => latestOnDecide.current(decision));
    };
    return {
      fling,
      panHandlers: createPanHandlers(drag, { fling, setSwiping }),
      ...animatedStyles(drag),
    };
  }, [drag]);
  return { ...gesture, scrollEnabled: !swiping };
}
