import type { Decision } from "../api/swipe.api";

/** Horizontal distance (dp) a drag must reach to count as a decision on release. */
export const DECIDE_DISTANCE = 120;
/** Movement (dp) before a drag counts as sideways or vertical (direction lock). */
export const ACTIVATION_DISTANCE = 10;
const HORIZONTAL_DOMINANCE = 1.2;

/** Right = like, left = skip; a short drag decides nothing (the card springs back). */
export function decisionForDrag(dx: number): Decision | undefined {
  if (Math.abs(dx) < DECIDE_DISTANCE) return undefined;
  return dx > 0 ? "like" : "skip";
}

/** Axis a drag is locked to: sideways swipes the card, vertical scrolls the profile. */
export type DragAxis = "horizontal" | "vertical";

/**
 * Classifies a drag by its total movement. `undefined` while it is too small to
 * tell; anything that is not clearly sideways counts as vertical, so diagonal
 * scrolling never moves the card.
 */
export function dragAxis(dx: number, dy: number): DragAxis | undefined {
  const sideways = Math.abs(dx);
  const upDown = Math.abs(dy);
  if (Math.max(sideways, upDown) < ACTIVATION_DISTANCE) return undefined;
  return sideways > upDown * HORIZONTAL_DOMINANCE ? "horizontal" : "vertical";
}

/** Direction lock: the first axis a touch shows stays for the rest of that touch. */
export function lockAxis(
  locked: DragAxis | undefined,
  dx: number,
  dy: number,
): DragAxis | undefined {
  return locked ?? dragAxis(dx, dy);
}
