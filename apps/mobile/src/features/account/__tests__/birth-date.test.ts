import {
  formatGermanDate,
  latestAdultBirthDate,
  toIsoBirthDate,
  toIsoDate,
} from "../model/birth-date";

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

describe("date picker helpers", () => {
  it("allows exactly adults: the same day 18 years ago is the latest date", () => {
    expect(toIsoDate(latestAdultBirthDate(new Date(2026, 11, 15)))).toBe(
      "2008-12-15",
    );
  });

  it("keeps the picked calendar day without a UTC shift", () => {
    expect(toIsoDate(new Date(1998, 0, 1, 0, 30))).toBe("1998-01-01");
    expect(toIsoDate(new Date(1998, 11, 31, 23, 30))).toBe("1998-12-31");
  });

  it("formats the date for display as TT.MM.JJJJ", () => {
    expect(formatGermanDate(new Date(1998, 2, 5))).toBe("05.03.1998");
  });
});
