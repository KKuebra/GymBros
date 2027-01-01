import {
  ACTIVATION_DISTANCE,
  DECIDE_DISTANCE,
  decisionForDrag,
  dragAxis,
  lockAxis,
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

describe("dragAxis", () => {
  it("cannot tell yet while the finger barely moved", () => {
    expect(dragAxis(ACTIVATION_DISTANCE - 1, 0)).toBeUndefined();
    expect(dragAxis(0, -(ACTIVATION_DISTANCE - 1))).toBeUndefined();
  });

  it("counts a clearly sideways drag as horizontal in both directions", () => {
    expect(dragAxis(30, 5)).toBe("horizontal");
    expect(dragAxis(-30, -5)).toBe("horizontal");
  });

  it("counts an up or down drag as vertical", () => {
    expect(dragAxis(2, 40)).toBe("vertical");
    expect(dragAxis(-2, -40)).toBe("vertical");
  });

  it("counts a diagonal drag as vertical, so scrolling never moves the card", () => {
    expect(dragAxis(30, 28)).toBe("vertical");
  });
});

describe("lockAxis", () => {
  it("locks to the first axis the touch shows", () => {
    expect(lockAxis(undefined, 30, 5)).toBe("horizontal");
  });

  it("keeps a vertical lock when the scroll later turns sideways", () => {
    expect(lockAxis("vertical", 200, 20)).toBe("vertical");
  });

  it("keeps a horizontal lock when the swipe later drifts up or down", () => {
    expect(lockAxis("horizontal", 40, 120)).toBe("horizontal");
  });

  it("stays open while the movement is too small", () => {
    expect(lockAxis(undefined, 3, 4)).toBeUndefined();
  });
});
