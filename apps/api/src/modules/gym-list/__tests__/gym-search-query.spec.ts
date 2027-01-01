import { toSearchPatterns } from "../domain/gym-search-query";

describe("toSearchPatterns", () => {
  it("builds one pattern per word, whatever the whitespace between them", () => {
    expect(toSearchPatterns("münchen   laim")).toEqual({
      tokens: ["%münchen%", "%laim%"],
      namePrefix: "münchen%",
    });
  });

  it("ignores every word after the fifth (AC-6)", () => {
    expect(toSearchPatterns("a b c d e f g").tokens).toEqual([
      "%a%",
      "%b%",
      "%c%",
      "%d%",
      "%e%",
    ]);
  });

  it.each([
    ["100%", String.raw`100\%`],
    ["a_b", String.raw`a\_b`],
    [String.raw`\ab`, String.raw`\\ab`],
    ["%%%", String.raw`\%\%\%`],
  ])("escapes the wildcards in %s (AC-3)", (query, escaped) => {
    expect(toSearchPatterns(query)).toEqual({
      tokens: [`%${escaped}%`],
      namePrefix: `${escaped}%`,
    });
  });
});
