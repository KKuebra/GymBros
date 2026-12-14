import { toIsoBirthDate } from "../model/birth-date";

describe("toIsoBirthDate", () => {
  it("converts a German date to ISO and pads single digits", () => {
    expect(toIsoBirthDate("5.3.1998")).toBe("1998-03-05");
    expect(toIsoBirthDate("05.03.1998")).toBe("1998-03-05");
  });

  it.each([
    "",
    "1998-03-05",
    "31.02.1998",
    "00.01.2000",
    "12.13.2000",
    "ab.cd.efgh",
  ])("rejects %p", (input) => {
    expect(toIsoBirthDate(input)).toBeUndefined();
  });
});
