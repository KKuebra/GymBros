import type { Decision } from "../api/swipe.api";

/** Horizontal distance (dp) a drag must reach to count as a decision on release. */
export const DECIDE_DISTANCE = 120;
/** Movement (dp) before a drag is taken over from the surrounding scroll view. */
export const ACTIVATION_DISTANCE = 12;
const HORIZONTAL_DOMINANCE = 1.5;

/** Right = like, left = skip; a short drag decides nothing (the card springs back). */
export function decisionForDrag(dx: number): Decision | undefined {
  if (Math.abs(dx) < DECIDE_DISTANCE) return undefined;
  return dx > 0 ? "like" : "skip";
}

/** Only clearly sideways movement takes the touch; vertical drags still scroll. */
export function isHorizontalDrag(dx: number, dy: number): boolean {
  return (
    Math.abs(dx) > ACTIVATION_DISTANCE &&
    Math.abs(dx) > Math.abs(dy) * HORIZONTAL_DOMINANCE
  );
}
