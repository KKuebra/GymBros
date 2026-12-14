import { contrastRatio } from "./contrast";

describe("contrastRatio", () => {
  it("is 21 for white on black", () => {
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 2);
  });

  it("is about 16.57 for yellow on black (styleguide §3)", () => {
    expect(contrastRatio("#FFE600", "#000000")).toBeCloseTo(16.57, 1);
  });

  it("does not depend on the order of the colours", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 2);
  });

  it("rejects a value that is not #RRGGBB", () => {
    expect(() => contrastRatio("red", "#000000")).toThrow("#RRGGBB");
  });
});
