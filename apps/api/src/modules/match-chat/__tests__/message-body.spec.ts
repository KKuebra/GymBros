import { checkMessageBody, toPreview } from "../domain/message-body";

describe("checkMessageBody", () => {
  it("accepts a normal message", () => {
    expect(checkMessageBody("Training heute?")).toBeUndefined();
  });

  it("requires text", () => {
    expect(checkMessageBody("")).toEqual({ field: "body", code: "REQUIRED" });
  });

  it("counts code points, so 1000 emoji fit and 1001 do not", () => {
    expect(checkMessageBody("💪".repeat(1000))).toBeUndefined();
    expect(checkMessageBody("💪".repeat(1001))).toEqual({
      field: "body",
      code: "TOO_LONG",
    });
  });
});

describe("toPreview", () => {
  it("cuts after 120 code points without splitting an emoji", () => {
    expect([...toPreview("💪".repeat(130))]).toHaveLength(120);
  });

  it("keeps a short body as it is", () => {
    expect(toPreview("Hi")).toBe("Hi");
  });
});
