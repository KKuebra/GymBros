import { countCodePoints, truncateCodePoints } from "../code-points";

describe("countCodePoints", () => {
  it("AC-25 counts an emoji as one code point", () => {
    expect(countCodePoints("💪")).toBe(1);
    expect(countCodePoints("Hi 💪!")).toBe(5);
  });

  it("AC-25 counts an empty text as zero", () => {
    expect(countCodePoints("")).toBe(0);
  });
});

describe("truncateCodePoints", () => {
  it("AC-26 keeps the first 300 code points of a pasted 500-character text", () => {
    const pasted = "a".repeat(500);

    expect(truncateCodePoints(pasted, 300)).toBe("a".repeat(300));
  });

  it("AC-26 never splits an emoji at the limit", () => {
    const text = `${"a".repeat(299)}💪💪`;

    const result = truncateCodePoints(text, 300);

    expect(result).toBe(`${"a".repeat(299)}💪`);
    expect(countCodePoints(result)).toBe(300);
  });

  it("AC-26 returns a text within the limit unchanged", () => {
    expect(truncateCodePoints("kurz 💪", 300)).toBe("kurz 💪");
  });
});
