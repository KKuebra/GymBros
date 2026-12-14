import { ValidationFailedError } from "../../../common/problem/domain-error";
import { decodeCursor, encodeCursor } from "../domain/cursor";

const CURSOR = {
  timestamp: new Date("2026-12-14T10:00:00.123Z"),
  id: "01a273d6-7a59-71a7-8128-54823c4c77ba",
};

describe("cursor", () => {
  it("round-trips a cursor", () => {
    expect(decodeCursor(encodeCursor(CURSOR), "cursor")).toEqual(CURSOR);
  });

  it.each([
    "",
    "not-base64-json",
    Buffer.from("{}").toString("base64url"),
    Buffer.from('{"t":"x","id":"y"}').toString("base64url"),
  ])("rejects the malformed cursor %p as a validation error", (value) => {
    expect(() => decodeCursor(value, "cursor")).toThrow(ValidationFailedError);
  });
});
