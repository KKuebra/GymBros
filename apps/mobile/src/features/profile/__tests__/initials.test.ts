import { initialsOf } from "../model/initials";

describe("initialsOf", () => {
  it("takes the first letters of two words", () => {
    expect(initialsOf("lena müller")).toBe("LM");
  });

  it("uses one letter for a single word and ignores extra spaces", () => {
    expect(initialsOf("  Deniz ")).toBe("D");
  });

  it("returns nothing for an empty name", () => {
    expect(initialsOf("   ")).toBe("");
  });
});
