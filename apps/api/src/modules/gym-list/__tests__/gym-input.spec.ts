import {
  checkCountryCode,
  checkGymCity,
  checkGymName,
  checkSearchQuery,
} from "../domain/gym-input";

describe("checkSearchQuery (AC-5)", () => {
  it.each([
    [undefined, "REQUIRED"],
    [null, "REQUIRED"],
    [123, "REQUIRED"],
    ["", "REQUIRED"],
    ["ab", "TOO_SHORT"],
    ["a".repeat(61), "TOO_LONG"],
    ["iron\nbox", "INVALID_CHARACTERS"],
    ["iron\tbox", "INVALID_CHARACTERS"],
    ["iron\u0000box", "INVALID_CHARACTERS"],
  ])("rejects %j with %s", (query, code) => {
    expect(checkSearchQuery(query)).toBe(code);
  });

  it.each([["abc"], ["a".repeat(60)], ["ยิม"], ["💪".repeat(60)], ["%%%"]])(
    "accepts %j",
    (query) => {
      expect(checkSearchQuery(query)).toBeUndefined();
    },
  );

  it("counts characters, not UTF-16 units", () => {
    expect(checkSearchQuery("💪💪")).toBe("TOO_SHORT");
  });
});

describe.each([
  ["checkGymName", checkGymName],
  ["checkGymCity", checkGymCity],
])("%s (AC-15, AC-16)", (_name, check) => {
  it.each([
    [undefined, "REQUIRED"],
    [5, "REQUIRED"],
    ["", "REQUIRED"],
    ["a".repeat(81), "TOO_LONG"],
    ["Iron\nBox", "INVALID_CHARACTERS"],
  ])("rejects %j with %s", (value, code) => {
    expect(check(value)).toBe(code);
  });

  it.each([["A"], ["a".repeat(80)], ["💪".repeat(80)], ["ไทย ยิม"]])(
    "accepts %j",
    (value) => {
      expect(check(value)).toBeUndefined();
    },
  );
});

describe("checkCountryCode (AC-15)", () => {
  it.each([
    [undefined, "REQUIRED"],
    [null, "REQUIRED"],
    ["", "INVALID_VALUE"],
    ["de", "INVALID_VALUE"],
    ["FR", "INVALID_VALUE"],
    [1, "INVALID_VALUE"],
  ])("rejects %j with %s", (value, code) => {
    expect(checkCountryCode(value)).toBe(code);
  });

  it.each([["DE"], ["TH"]])("accepts %s", (value) => {
    expect(checkCountryCode(value)).toBeUndefined();
  });
});
