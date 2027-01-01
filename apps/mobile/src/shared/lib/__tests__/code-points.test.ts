import {
  countCodePoints,
  limitInsertion,
  truncateCodePoints,
} from "../code-points";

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

describe("limitInsertion", () => {
  it("AC-26 returns a change within the limit unchanged", () => {
    expect(limitInsertion("ab", "a💪b", 3)).toBe("a💪b");
  });

  it("AC-26 rejects a character typed in the middle of a full text", () => {
    expect(limitInsertion("abcd", "abxcd", 4)).toBe("abcd");
  });

  it("AC-26 keeps the tail and takes only the part of a paste that fits", () => {
    expect(limitInsertion("abcd", "ab12345cd", 6)).toBe("ab12cd");
  });

  it("AC-26 limits a paste that replaces a selection", () => {
    expect(limitInsertion("abcXYdef", "abc12345def", 8)).toBe("abc12def");
  });

  it("AC-26 does not count repeated characters as both prefix and suffix", () => {
    expect(limitInsertion("aaa", "aaaaa", 4)).toBe("aaaa");
  });

  it("AC-26 never splits an emoji of the inserted part", () => {
    expect(limitInsertion("ab", "a💪💪b", 3)).toBe("a💪b");
  });

  it("AC-26 cuts the end when the previous text is already too long", () => {
    expect(limitInsertion("abcdef", "abcxdef", 4)).toBe("abcx");
  });
});
