import {
  DECIDE_DISTANCE,
  decisionForDrag,
  isHorizontalDrag,
} from "../model/swipe-gesture";

describe("decisionForDrag", () => {
  it("likes when dragged right past the threshold", () => {
    expect(decisionForDrag(DECIDE_DISTANCE)).toBe("like");
  });

  it("skips when dragged left past the threshold", () => {
    expect(decisionForDrag(-DECIDE_DISTANCE - 1)).toBe("skip");
  });

  it("decides nothing for a short drag", () => {
    expect(decisionForDrag(DECIDE_DISTANCE - 1)).toBeUndefined();
    expect(decisionForDrag(-(DECIDE_DISTANCE - 1))).toBeUndefined();
  });
});

describe("isHorizontalDrag", () => {
  it("takes a clearly sideways drag", () => {
    expect(isHorizontalDrag(30, 5)).toBe(true);
    expect(isHorizontalDrag(-30, 5)).toBe(true);
  });

  it("leaves vertical and tiny movements to the scroll view", () => {
    expect(isHorizontalDrag(5, 40)).toBe(false);
    expect(isHorizontalDrag(8, 0)).toBe(false);
    expect(isHorizontalDrag(30, 28)).toBe(false);
  });
});
