import { validateSignUp } from "../model/sign-up-validation";

const valid = {
  password: "geheim123",
  passwordRepeat: "geheim123",
  birthDate: new Date(1998, 2, 5),
  accepted: true,
};

describe("validateSignUp", () => {
  it("accepts matching passwords, a chosen birth date and accepted terms", () => {
    expect(validateSignUp(valid)).toBeUndefined();
  });

  it("reports a repeated password that differs", () => {
    expect(validateSignUp({ ...valid, passwordRepeat: "geheim124" })).toBe(
      "passwordMismatch",
    );
  });

  it("reports a missing birth date", () => {
    expect(validateSignUp({ ...valid, birthDate: undefined })).toBe(
      "birthDate",
    );
  });

  it("reports terms that are not accepted", () => {
    expect(validateSignUp({ ...valid, accepted: false })).toBe("terms");
  });

  it("names the password problem first when several are present", () => {
    expect(
      validateSignUp({ ...valid, passwordRepeat: "", accepted: false }),
    ).toBe("passwordMismatch");
  });
});
