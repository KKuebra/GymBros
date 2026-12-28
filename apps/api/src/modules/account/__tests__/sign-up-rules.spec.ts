import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import {
  checkBirthDate,
  checkSignUpRules,
  checkTermsVersion,
} from "../domain/sign-up-rules";

const TODAY = "2026-12-14";

describe("checkBirthDate", () => {
  it("accepts someone who turns 18 today", () => {
    expect(checkBirthDate("2008-12-14", TODAY)).toBeUndefined();
  });

  it("rejects someone who turns 18 tomorrow", () => {
    expect(checkBirthDate("2008-12-15", TODAY)).toBe("UNDERAGE");
  });

  it("accepts an adult born on a leap day", () => {
    expect(checkBirthDate("2000-02-29", TODAY)).toBeUndefined();
  });

  it("rejects a date in the future", () => {
    expect(checkBirthDate("2027-01-01", TODAY)).toBe("INVALID_DATE");
  });

  it.each(["2026-02-30", "1990-13-01", "01.02.1990", "", "1990-1-1"])(
    "rejects the impossible or malformed date %p",
    (value) => {
      expect(checkBirthDate(value, TODAY)).toBe("INVALID_DATE");
    },
  );
});

describe("checkTermsVersion", () => {
  it("accepts the current version", () => {
    expect(checkTermsVersion(CURRENT_TERMS_VERSION)).toBeUndefined();
  });

  it("accepts the legacy version of the TestFlight build", () => {
    expect(checkTermsVersion("2026-12-draft")).toBeUndefined();
  });

  it.each(["2025-01", "abc", "2027-02"])(
    "reports %p as outdated",
    (version) => {
      expect(checkTermsVersion(version)).toBe("TERMS_VERSION_OUTDATED");
    },
  );

  it.each(["", "  "])("reports %p as not accepted", (version) => {
    expect(checkTermsVersion(version)).toBe("TERMS_NOT_ACCEPTED");
  });
});

describe("checkSignUpRules", () => {
  it("names every field that breaks a rule", () => {
    const errors = checkSignUpRules({
      birthDate: "2015-01-01",
      acceptedTermsVersion: "old",
      today: TODAY,
    });

    expect(errors).toEqual([
      { field: "birthDate", code: "UNDERAGE" },
      { field: "acceptedTermsVersion", code: "TERMS_VERSION_OUTDATED" },
    ]);
  });
});
